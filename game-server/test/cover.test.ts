// c32: the World cover map (cover.ts) and the Synth brain's use of it
import test from 'node:test'
import assert from 'node:assert/strict'
import { segmentHitsBox, lineBlocked, nearestCover, edgeRoom, coverTerms, loadCover, solidAt, freeSpot, groundAt, type CoverMap } from '../src/cover.ts'
import { SynthBrain, SYNTH_CONFIG } from '../src/synthai.ts'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const wall = { x: 0, z: 0, w: 10, d: 1, h: 5, rotY: 0 } // 10 m along x, 1 m thick, 5 m tall
const map: CoverMap = { half: 96, boxes: [wall] }

test('a segment through a wall hits it; one beside it does not', () => {
  assert.equal(segmentHitsBox(wall, { x: 0, z: -5 }, { x: 0, z: 5 }), true)
  assert.equal(segmentHitsBox(wall, { x: 8, z: -5 }, { x: 8, z: 5 }), false)
  assert.equal(segmentHitsBox(wall, { x: 0, z: 2 }, { x: 0, z: 5 }), false) // both on one side
})

test('the yaw follows the scene: a wall turned 90 degrees runs along z', () => {
  const turned = { ...wall, rotY: 90 }
  assert.equal(segmentHitsBox(turned, { x: -5, z: 0 }, { x: 5, z: 0 }), true) // crosses it now
  assert.equal(segmentHitsBox(turned, { x: -5, z: 8 }, { x: 5, z: 8 }), false) // past its end (it reaches z = 5)
  assert.equal(segmentHitsBox(turned, { x: -5, z: 4 }, { x: 5, z: 4 }), true)
})

test('line of sight: blocked behind the wall, clear beside it; a low box does not hide a standing avatar', () => {
  assert.equal(lineBlocked(map, { x: 0, y: 0, z: -20 }, { x: 0, y: 0, z: 3 }), true)
  assert.equal(lineBlocked(map, { x: 0, y: 0, z: -20 }, { x: 12, y: 0, z: 3 }), false)
  const low: CoverMap = { half: 96, boxes: [{ ...wall, h: 1 }] }
  assert.equal(lineBlocked(low, { x: 0, y: 0, z: -20 }, { x: 0, y: 0, z: 3 }), false)
  // a viewer on a 6 m platform sees over a 5 m wall
  assert.equal(lineBlocked(map, { x: 0, y: 6, z: -20 }, { x: 0, y: 6, z: 3 }), false)
})

test('distance to cover and to the edge', () => {
  assert.equal(nearestCover(map, { x: 0, z: 2.5 }), 2)
  assert.equal(nearestCover(map, { x: 0, z: 0 }), 0)
  assert.equal(edgeRoom(map, { x: 90, z: 0 }), 6)
  assert.equal(edgeRoom(map, { x: -10, z: 20 }), 76)
})

test('cover terms: hidden and tucked in beats open; a corner loses', () => {
  const cfg = SYNTH_CONFIG
  const chaser = { x: 0, y: 0, z: -20 }
  const behind = coverTerms(map, { x: 0, y: 0, z: 1.5 }, chaser, cfg)
  const open = coverTerms(map, { x: 30, y: 0, z: 30 }, chaser, cfg)
  const corner = coverTerms(map, { x: 92, y: 0, z: 92 }, chaser, cfg)
  assert.equal(behind.hidden, true)
  assert.equal(open.hidden, false)
  assert.ok(behind.score > open.score)
  assert.ok(open.score > corner.score)
})

test('loadCover reads the exported file and refuses a bad one', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-'))
  const good = path.join(dir, 'c.json'), bad = path.join(dir, 'b.json')
  fs.writeFileSync(good, JSON.stringify({ v: 1, half: 96, boxes: [wall, { x: 'no' }] }))
  fs.writeFileSync(bad, JSON.stringify({ v: 1, boxes: [] }))
  assert.equal(loadCover(good)?.boxes.length, 1)
  assert.equal(loadCover(bad), null)
  assert.equal(loadCover(undefined), null)
  assert.equal(loadCover(path.join(dir, 'missing.json')), null)
})

function mk() {
  let t = 1_000_000, seed = 5
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const b = new SynthBrain(() => t, rng, { ...SYNTH_CONFIG })
  b.navUse = true
  return { b, adv: (s: number) => (t += s * 1000) }
}
const at = (x: number, z: number, y = 0) => ({ x, y, z })

test('with a cover map the flee picks the spot behind the wall over an equally far open one', () => {
  const { b } = mk()
  b.cover = { half: 96, boxes: [{ x: 0, z: 40, w: 14, d: 1, h: 5, rotY: 0 }] } // a wall between the chaser (south) and z = 42
  // two reachable spots the same distance from the Synth: one behind the wall, one out in the open to the side
  b.setNavSpots([{ x: 0, y: 0, z: 42, cost: 42 }, { x: 42, y: 0, z: 0, cost: 42 }, { x: 0, y: 0, z: 0, cost: 0 }])
  const c = b.step(at(0, 0), [at(0, -30)], 'free') as any
  assert.equal(c?.cmd, 'nav_to')
  assert.deepEqual([c.x, c.z], [0, 42])
})

test('without a cover map the brain scores as before (no cover terms)', () => {
  const { b } = mk()
  b.setNavSpots([{ x: 0, y: 0, z: 42, cost: 42 }, { x: 42, y: 0, z: 0, cost: 42 }, { x: 0, y: 0, z: 0, cost: 0 }])
  const c = b.step(at(0, 0), [at(0, -30)], 'free') as any
  assert.equal(c?.cmd, 'run_to') // as before: both ground spots are under 80 % of the run budget, so the old brain runs plainly (the cover map lets a hidden spot be nearer)
})

test('hiding: a chaser with a clear line of sight within exposedRadius moves the Synth on; one behind the wall does not', () => {
  const { b, adv } = mk()
  b.cover = { half: 96, boxes: [{ x: 0, z: 5, w: 14, d: 1, h: 5, rotY: 0 }] }
  b.state = 'hide'
  b.hiddenSince = 1_000_000
  b.hideUntil = 1_000_000 + 60_000
  b.setNavSpots([{ x: 0, y: 0, z: 50, cost: 50 }, { x: 0, y: 0, z: 0, cost: 0 }])
  adv(3)
  b.step(at(0, 10), [at(0, -15)], 'free') // the wall at z = 5 stands between them
  assert.equal(b.state, 'hide')
  b.step(at(0, 10), [at(20, 10)], 'free') // same distance band, clear view from the side
  assert.equal(b.state, 'flee')
  assert.ok(b.glideLog.some((g) => g.what === 'exposed'))
})

test('the plain run in a World stays off the edge', () => {
  const { b } = mk()
  b.navUse = false
  b.cover = { half: 96, boxes: [] }
  for (let i = 0; i < 20; i++) {
    b.state = 'wander'; b.target = null
    const c = b.step(at(85, 85), [at(60, 60)], 'free') as any // chased into the corner
    assert.ok(Math.abs(c.x) <= 92 && Math.abs(c.z) <= 92, `target ${c.x},${c.z} stays inside the World`)
  }
})

// c33: the town has floors, roofs and walls above the ground: heights matter
test('a floor between two storeys blocks the view from the street to the room above; a window-height wall does not hide a roof', () => {
  const slab = { x: 0, z: 0, w: 20, d: 20, h: 3.5, y0: 3.2, rotY: 0 }
  const town: CoverMap = { half: 96, boxes: [slab] }
  assert.equal(lineBlocked(town, { x: -5, y: 0, z: -5 }, { x: 5, y: 3.5, z: 5 }), false, 'standing on the slab does not count')
  assert.equal(lineBlocked(town, { x: -5, y: 0, z: -5 }, { x: 5, y: 7, z: 5 }), true, 'the line climbs through the slab')
  assert.equal(lineBlocked(town, { x: -5, y: 0, z: -5 }, { x: 5, y: 0, z: 5 }), false, 'under it, both on the ground floor')
})

test('nearestCover ignores the floor under the spot; solidAt and freeSpot keep server spots out of walls', () => {
  const wallB = { x: 0, z: 0, w: 10, d: 1, h: 10, rotY: 0 }
  const floorB = { x: 0, z: 10, w: 20, d: 20, h: 3.5, y0: 3.2, rotY: 0 }
  const town: CoverMap = { half: 96, boxes: [wallB, floorB] }
  assert.equal(nearestCover(town, { x: 0, y: 3.5, z: 10 }), 9.5) // on the floor: the wall 9.5 m away counts, the floor itself does not
  assert.equal(solidAt(town, { x: 0, z: 0 }), true)
  assert.equal(solidAt(town, { x: 0, z: 10 }), false) // under a raised floor is open ground
  const f = freeSpot(town, { x: 0, z: 0 })
  assert.equal(solidAt(town, f), false)
  assert.ok(Math.hypot(f.x, f.z) <= 3)
})

test('c34 Map 4: the lake is in the cover as low boxes: solid for server spots (48 m reach gets out), never blocking a view', () => {
  // a 70 x 62 m lake as 4 m bands 0.35 m high, like the generator writes them
  const boxes = []
  for (let z = -31; z < 31; z += 4) boxes.push({ x: 0, z: z + 2, w: 70, d: 4, y0: 0, h: 0.8, rotY: 0 })
  const lake: CoverMap = { half: 256, boxes }
  assert.equal(solidAt(lake, { x: 0, z: 0 }), true)
  assert.equal(solidAt(lake, freeSpot(lake, { x: 0, z: 0 })), true) // the default 16 m reach stays in the water
  const f = freeSpot(lake, { x: 0, z: 0 }, 48)
  assert.equal(solidAt(lake, f), false)
  assert.equal(lineBlocked(lake, { x: -60, y: 0.3, z: 0 }, { x: 60, y: 0.3, z: 0 }), false)
})

test('c34 terraces: the cover map height grid: groundAt, solidAt from the ground, malformed grids dropped', () => {
  // a 4 x 4 grid of 2 m cells (an 8 m World, half 4): the west half at 0, the east half a 6 m terrace
  const y = [0, 0, 6, 6, 0, 0, 6, 6, 0, 0, 6, 6, 0, 0, 6, 6]
  const m: CoverMap = { half: 4, boxes: [{ x: 3, z: 0, w: 1, d: 1, y0: 6, h: 10, rotY: 0 }], ground: { cell: 2, n: 4, y } }
  assert.equal(groundAt(m, { x: -3, z: 0 }), 0)
  assert.equal(groundAt(m, { x: 3, z: 0 }), 6)
  assert.equal(groundAt(m, { x: 0.9, z: 0 }), 6) // just east of the step: the terrace, not a blend across the 6 m wall
  assert.equal(groundAt(m, { x: -0.9, z: 0 }), 0)
  assert.equal(solidAt(m, { x: 3, z: 0 }), true) // the building on the terrace starts at its ground, 6 m up
  assert.equal(solidAt({ half: 4, boxes: m.boxes }, { x: 3, z: 0 }), false) // without the grid the same box reads as raised (the pre-c34 rule)
  const file = path.join(os.tmpdir(), 'cover-ground-test.json')
  fs.writeFileSync(file, JSON.stringify({ v: 1, half: 4, boxes: m.boxes, ground: { cell: 2, n: 4, y } }))
  assert.equal(loadCover(file)!.ground!.n, 4)
  fs.writeFileSync(file, JSON.stringify({ v: 1, half: 4, boxes: m.boxes, ground: { cell: 2, n: 4, y: y.slice(1) } }))
  assert.equal(loadCover(file)!.ground, undefined) // a short grid is dropped whole
  fs.rmSync(file)
})
