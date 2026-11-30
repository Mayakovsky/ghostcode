// FILM MODE (video shot 6, Desk 73604f97): the Synth stands still with no bubble; a player within 5 m sets off the Charge effect; the bubble opens
// around both; the 3-2-1 starts as soon as a player is inside (no timer, no E); Go! = bubble gone + blast together, landing within the film radius.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/match.ts'
import { CONFIG } from '../src/config.ts'

function mk() {
  let t = 1_000_000
  const clock = { now: () => t, adv: (s: number) => (t += s * 1000) }
  let seed = 5
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const m = new Match({ now: clock.now, rng, cfg: { ...CONFIG, cinematics: true, lobbyEnabled: true, lobbySeconds: 20, countdownSeconds: 3, blastRadius: 150 } })
  m.setSynth({ x: 100, y: 0, z: 30 })
  return { m, clock }
}
const at = (x: number, z: number) => ({ x, y: 0, z })
const evs = (m: Match) => m.players.get('a')!.queue.splice(0)

test('film mode: no bubble until the approach; charge FX at 5 m, then the bubble, then the 3-2-1 at once, then burst + blast (film radius)', () => {
  const { m, clock } = mk()
  m.armFilm({})
  assert.equal(m.state, 'lobby')
  assert.equal(m.bubble, null)
  assert.deepEqual(m.filmPublic(), { phase: 'armed', x: 100, y: 0, z: 30, r: 5 })
  // the player walks in from 30 m: nothing happens until 5 m, and no lobby timer ends it
  for (let d = 30; d > 5.5; d -= 1) { clock.adv(0.5); m.upsertPlayer('a', { pos: at(100 - d, 30) }) }
  clock.adv(60); m.upsertPlayer('a', { pos: at(94, 30) }) // 6 m away for a minute: still waiting
  assert.equal(m.film!.phase, 'armed')
  assert.equal(m.bubble, null)
  assert.ok(!evs(m).some((e) => e.ev === 'contact' || e.ev === 'countdown' || e.ev === 'lobby'))
  clock.adv(0.5); m.upsertPlayer('a', { pos: at(95.5, 30) }) // 4.5 m
  const c = evs(m).find((e) => e.ev === 'contact')
  assert.ok(c, 'the Charge effect fires on the Synth')
  assert.deepEqual([c!.x, c!.z, c!.seconds], [100, 30, 2.5])
  assert.equal(m.bubble, null, 'the bubble opens after the effect, not with it')
  clock.adv(1.1); m.upsertPlayer('a', { pos: at(96, 30) })
  assert.ok(m.bubble, 'the bubble is up')
  const q = evs(m).map((e) => e.ev)
  assert.ok(q.includes('countdown'), 'the 3-2-1 starts at once with the player inside: ' + q.join(','))
  assert.equal(m.preBlast, true)
  assert.equal(m.charge.stage, 'free', 'standing at the Synth is not a touch')
  clock.adv(3.1); m.upsertPlayer('a', { pos: at(96, 30) })
  const q2 = evs(m)
  const b = q2.find((e) => e.ev === 'blast')
  assert.ok(b, 'Go!: the blast')
  assert.equal(b!.radius, 40, 'the film blast lands within 40 m')
  assert.equal(m.bubble, null)
  assert.equal(m.film, null, 'film mode ends with its blast')
  assert.equal(m.filmPublic(), null)
  assert.equal(m.state, 'playing')
})

test('film mode off: a reset lobby has none; startLobby clears it; a normal blast keeps the config radius', () => {
  const { m } = mk()
  assert.equal(m.film, null)
  m.armFilm({ radius: 99, blastRadius: 1 })
  assert.equal(m.film!.radius, 20, 'clamped')
  assert.equal(m.film!.blastRadius, 5, 'clamped')
  m.startLobby()
  assert.equal(m.film, null)
  assert.ok(m.bubble)
})
