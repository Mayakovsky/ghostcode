// c35 (Forces, video review 28 Nov): the World's lobby-to-blast order. Bubble up with the Synth inside -> 3-2-1 with the bubble still up ->
// on "Go!" the bubble goes and the blast fires in the same instant -> only then PP1 opens and the Synth leaves. Genesis (no countdown) keeps the c30 order.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/match.ts'
import { CONFIG } from '../src/config.ts'

function mk(extra: Partial<typeof CONFIG> = {}) {
  let t = 1_000_000
  const clock = { now: () => t, adv: (s: number) => (t += s * 1000) }
  let seed = 5
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const m = new Match({ now: clock.now, rng, cfg: { ...CONFIG, cinematics: true, lobbyEnabled: true, lobbySeconds: 30, ...extra } })
  m.setSynth({ x: 10, y: 0, z: 10 })
  return { m, clock }
}
const at = (x: number, z: number) => ({ x, y: 0, z })
function tick(m: Match, clock: { adv: (s: number) => number }, seconds: number, step = 0.5) {
  for (let s = 0; s < seconds; s += step) { clock.adv(step); m.upsertPlayer('a', { pos: at(11, 10) }); m.advance() }
}
const drain = (m: Match) => m.players.get('a')!.queue.splice(0).map((e) => e.ev)

test('World (countdown 3): lobby end -> countdown with the bubble up, the Synth held, no touch; then bubble gone + blast together; then PP1', () => {
  const { m, clock } = mk({ countdownSeconds: 3 })
  tick(m, clock, 30.5) // the join timer ends with the player inside, standing next to the Synth
  const q = drain(m)
  assert.ok(q.includes('lobby-end') && q.includes('countdown'), q.join(','))
  assert.ok(!q.includes('blast') && !q.includes('portal'), 'no blast or PP1 before the 3-2-1: ' + q.join(','))
  assert.equal(m.preBlast, true)
  assert.ok(m.bubble, 'the bubble stays up through the countdown')
  assert.deepEqual([m.bubble!.x, m.bubble!.z], [10, 10])
  assert.equal(m.rifts.length, 0, 'the Synth does not walk into a portal yet')
  tick(m, clock, 2) // inside the 3-2-1, next to the Synth: not a touch
  assert.equal(m.charge.stage, 'free')
  assert.ok(m.bubble)
  tick(m, clock, 1.5) // "Go!"
  const q2 = drain(m)
  const bi = q2.indexOf('blast'), pi = q2.indexOf('portal')
  assert.ok(bi >= 0 && pi > bi, 'blast, then PP1: ' + q2.join(','))
  assert.equal(m.bubble, null, 'the bubble is gone with the blast')
  assert.equal(m.preBlast, false)
  assert.equal(m.rifts.length, 1, 'PP1 opens at the Synth after the blast')
  assert.equal(m.state, 'playing')
})

test('Genesis (no countdown): the c30 order is unchanged: PP1 at the lobby end, then the blast', () => {
  const { m, clock } = mk({ countdownSeconds: 0 })
  tick(m, clock, 30.5)
  const q = drain(m)
  assert.ok(q.includes('lobby-end') && q.includes('portal') && !q.includes('blast'), q.join(','))
  assert.equal(m.preBlast, false)
  tick(m, clock, 4.5)
  assert.ok(drain(m).includes('blast'))
})
