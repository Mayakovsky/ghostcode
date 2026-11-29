// V0 World mode (hiddenforces.dcl.eth): `bounds` keeps every server-chosen spot inside the World; EMANATE_CONFIG merges settings safely. bounds null = Genesis City, unchanged.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/match.ts'
import { CONFIG, applyConfigJson } from '../src/config.ts'

const B = { minX: -90, maxX: 90, minZ: -90, maxZ: 90 }
const WORLD = { bounds: B, synthStartDistance: 40, teleportOnFailRadius: 40, coopSynthMin: 30, coopSynthMax: 60, dropSpawnMinMax: [15, 60] as [number, number], blastRadius: 60 }
function mk(extra: Partial<typeof CONFIG> = {}, rngSeed = 7) {
  let t = 1_000_000
  const clock = { now: () => t, adv: (s: number) => (t += s * 1000) }
  let seed = rngSeed
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const m = new Match({ now: clock.now, rng, cfg: { ...CONFIG, cinematics: true, lobbyEnabled: true, lobbySeconds: 30, ...extra } })
  return { m, clock }
}
const at = (x: number, z: number) => ({ x, y: 0, z })
const inside = (p: { x: number; z: number }) => p.x >= B.minX && p.x <= B.maxX && p.z >= B.minZ && p.z <= B.maxZ
function run(m: Match, clock: { adv: (s: number) => number }, seconds: number, pos: Record<string, { x: number; z: number }>) {
  for (let s = 0; s < seconds; s++) { clock.adv(1); for (const [id, p] of Object.entries(pos)) m.upsertPlayer(id, { pos: at(p.x, p.z) }); m.advance() }
}

test('clampPos is the identity with bounds null (Genesis City)', () => {
  const { m } = mk()
  assert.equal(CONFIG.bounds, null)
  const p = { x: 5000, y: 3, z: -7000 }
  assert.deepEqual(m.clampPos(p), p)
})

test('World bounds: Synth placements near a corner player stay inside, over many seeds', () => {
  for (let seed = 1; seed < 60; seed++) {
    const { m } = mk(WORLD, seed)
    m.placeSynthNear(at(85, 85), 300)
    assert.ok(inside(m.synth), 'placeSynthNear ' + JSON.stringify(m.synth))
    m.teleportSynthWithin(500, at(-89, 0))
    assert.ok(inside(m.synth), 'teleportSynthWithin')
    m.upsertPlayer('a', { pos: at(88, -88) }); m.upsertPlayer('b', { pos: at(80, -85) })
    m.placeSynthAroundGroup()
    assert.ok(inside(m.synth), 'placeSynthAroundGroup')
    for (const t of m.synthTeleports) assert.ok(inside(t), 'teleport sent to the Synth')
  }
})

test('World bounds: a full solo start puts the Synth, every drop and every world trap inside', () => {
  for (let seed = 1; seed < 25; seed++) {
    const { m, clock } = mk(WORLD, seed)
    m.setSynth(at(80, 80))
    m.upsertPlayer('a', { pos: at(82, 80) })
    run(m, clock, 40, { a: { x: 82, z: 80 } })
    assert.equal(m.state, 'playing')
    assert.ok(inside(m.synth), 'synth ' + JSON.stringify(m.synth))
    assert.ok(m.drops.length > 0, 'drops made')
    for (const d of m.drops) assert.ok(inside(d.pos), 'drop ' + JSON.stringify(d.pos))
    for (const t of m.traps) assert.ok(inside(t.pos), 'trap ' + JSON.stringify(t.pos))
  }
})

test('World bounds: group teleports land inside', () => {
  const { m } = mk({ ...WORLD, teleportStart: true, teleportMinMetres: 300, teleportMaxMetres: 800 })
  m.upsertPlayer('a', { pos: at(0, 0) }); m.upsertPlayer('b', { pos: at(3, 0) })
  m.teleportGroup([...m.players.values()])
  for (const p of m.players.values()) assert.ok(inside(p.pos), 'player ' + JSON.stringify(p.pos))
})

test('applyConfigJson: World settings merge; unknown keys, wrong types and bad bounds are refused', () => {
  const cfg = { ...CONFIG }
  assert.deepEqual(applyConfigJson(cfg, JSON.stringify(WORLD)).sort(), Object.keys(WORLD).sort())
  assert.deepEqual(cfg.bounds, B)
  assert.equal(cfg.synthStartDistance, 40)
  assert.deepEqual(cfg.dropSpawnMinMax, [15, 60])
  assert.equal(CONFIG.bounds, null, 'the shared defaults are untouched')
  assert.throws(() => applyConfigJson({ ...CONFIG }, '{"boundz":null}'), /unknown/)
  assert.throws(() => applyConfigJson({ ...CONFIG }, '{"blastRadius":"60"}'), /wrong type/)
  assert.throws(() => applyConfigJson({ ...CONFIG }, '{"bounds":{"minX":5,"maxX":1,"minZ":0,"maxZ":1}}'), /bounds/)
  assert.throws(() => applyConfigJson({ ...CONFIG }, '{"playersNeededCoop":1}'), /cannot/)
  assert.throws(() => applyConfigJson({ ...CONFIG }, '[1]'), /object/)
  const c2 = { ...CONFIG }; applyConfigJson(c2, '{"bounds":null}'); assert.equal(c2.bounds, null)
})

test('c32 countdown: with countdownSeconds 3 every blast comes 3 s after a countdown event; with 0 (Genesis) there is none', () => {
  for (const n of [3, 0]) {
    const { m, clock } = mk({ ...WORLD, countdownSeconds: n })
    m.setSynth(at(0, 0))
    const seen: { ev: string; t: number }[] = []
    let t = 0
    for (let s = 0; s < 60; s++) {
      clock.adv(1); t++
      m.upsertPlayer('a', { pos: at(2, 0) }); m.advance()
      const p = m.players.get('a') ?? m.waiting.get('a')
      for (const e of p?.queue.splice(0) ?? []) if (e.ev === 'countdown' || e.ev === 'blast') seen.push({ ev: e.ev, t })
    }
    const blast = seen.find((e) => e.ev === 'blast')
    assert.ok(blast, 'the game started with a blast')
    const cd = seen.find((e) => e.ev === 'countdown')
    if (n === 0) { assert.equal(cd, undefined); continue }
    assert.ok(cd && cd.t < blast.t, 'the countdown comes first')
    assert.ok(blast.t - cd.t >= 3 && blast.t - cd.t <= 4, `blast ${blast.t - cd.t} s after the countdown`)
  }
})

test('c34 terraces: with groundAt set, every server-chosen spot stands on the ground (teleports keep their drop height above it)', () => {
  const ground = (p: { x: number; z: number }) => (p.x > 0 ? 8 : 2) // a terrace 6 m above the west half
  for (let seed = 1; seed < 15; seed++) {
    const { m, clock } = mk(WORLD, seed)
    m.groundAt = ground
    m.setSynth(at(40, 40))
    m.upsertPlayer('a', { pos: at(42, 40) })
    run(m, clock, 40, { a: { x: 42, z: 40 } })
    assert.equal(m.state, 'playing')
    assert.equal(m.synth.y, ground(m.synth), 'synth ' + JSON.stringify(m.synth))
    for (const d of m.drops) assert.equal(d.pos.y, ground(d.pos), 'drop ' + JSON.stringify(d.pos))
    for (const t of m.traps) assert.equal(t.pos.y, ground(t.pos), 'trap ' + JSON.stringify(t.pos))
  }
  const { m } = mk({ ...WORLD, teleportStart: true, teleportMinMetres: 30, teleportMaxMetres: 60 })
  m.groundAt = ground
  assert.equal(m.clampPos({ x: 10, y: 0, z: 0 }, 5).y, 13)
  assert.equal(m.clampPos({ x: -10, y: 99, z: 0 }).y, 2)
  const g = mk(); g.m.groundAt = ground // Genesis (bounds null): untouched, whatever groundAt says
  assert.deepEqual(g.m.clampPos({ x: 10, y: 0, z: 0 }), { x: 10, y: 0, z: 0 })
})
