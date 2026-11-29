import fs from 'node:fs'
import { Terrain } from '../terrain.ts'
import { readPng } from '../pngread.ts'
const TP = JSON.parse(fs.readFileSync('data/map4-terrace-plan.json', 'utf8')), L = JSON.parse(fs.readFileSync('data/map4-inner-lake-layout.json', 'utf8'))
const T = new Terrain(JSON.parse(fs.readFileSync('tools/out/ground-final.json', 'utf8')), 2, 0.3)
for (const i of JSON.parse(fs.readFileSync('tools/out/pad-lock.json', 'utf8'))) T.locked[i] = 1
// 1. every building's pad vs the terrain at its centre and corners
let worst = 0, off = 0
L.buildings.forEach((b: any, i: number) => {
  const pad = TP.building_pads_m[i] + 0.3, th = (b.rotation_deg * Math.PI) / 180
  for (const [a, e] of [[0, 0], [-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]]) {
    const lx = a! * b.width_m, lz = e! * b.depth_m
    const x = b.centre_m[0] + lx * Math.cos(th) - lz * Math.sin(th), y = b.centre_m[1] + lx * Math.sin(th) + lz * Math.cos(th)
    const d = Math.abs(T.heightAt(x, y) - pad); worst = Math.max(worst, d); if (d > 0.3) off++
  }
})
console.log(`pads: worst gap between a building's floor and the ground under it ${worst.toFixed(2)} m; samples over 0.3 m: ${off} of ${487 * 5}`)
// 2. texture vs height: the lake's cells (y < 0.1) should fall on the texture's transparent (water) pixels, using the GLB's UV rule
let wetLow = 0, low = 0
for (let tj = 0; tj < 4; tj++) for (let ti = 0; ti < 4; ti++) {
  const img = readPng(`models/terrain/t_${ti}_${tj}.png`)
  for (let r = tj * 64; r < tj * 64 + 64; r++) for (let q = ti * 64; q < ti * 64 + 64; q++) {
    if (T.cellH(q, r) > 0.1) continue
    low++
    const x = q * 2 + 1, y = r * 2 + 1, u = (x - ti * 128) / 128, v = 1 - (y - tj * 128) / 128
    const px = Math.min(img.w - 1, Math.floor(u * img.w)), py = Math.min(img.h - 1, Math.floor(v * img.h))
    if (img.rgba[(py * img.w + px) * 4 + 3]! < 128) wetLow++
  }
}
console.log(`texture: lake cells ${low}, of them on the water pixels ${wetLow} (${((wetLow / low) * 100).toFixed(1)} %)`)
let below = 0, above = 0, bBelow = new Set<number>(), bAbove = new Set<number>()
L.buildings.forEach((b: any, i: number) => {
  const pad = TP.building_pads_m[i] + 0.3, th = (b.rotation_deg * Math.PI) / 180
  for (let a = -0.5; a <= 0.5; a += 0.125) for (let e = -0.5; e <= 0.5; e += 0.125) {
    const lx = a * b.width_m, lz = e * b.depth_m
    const x = b.centre_m[0] + lx * Math.cos(th) - lz * Math.sin(th), y = b.centre_m[1] + lx * Math.sin(th) + lz * Math.cos(th)
    const d = T.heightAt(x, y) - pad
    if (d < -0.3) { below++; bBelow.add(i) } else if (d > 0.3) { above++; bAbove.add(i) }
  }
})
console.log(`footprints (9x9 samples each): ground lower than the floor by >0.3 m at ${below} samples in ${bBelow.size} buildings; higher at ${above} samples in ${bAbove.size} buildings (${[...bAbove].filter((i) => L.buildings[i].interior).length} of them with interiors)`)
const bad: string[] = []
L.buildings.forEach((b: any, i: number) => {
  const pad = TP.building_pads_m[i] + 0.3, th = (b.rotation_deg * Math.PI) / 180
  let worst = 0
  for (let a = -0.5; a <= 0.5; a += 0.125) for (let e = -0.5; e <= 0.5; e += 0.125) {
    const lx = a * b.width_m, lz = e * b.depth_m
    const x = b.centre_m[0] + lx * Math.cos(th) - lz * Math.sin(th), y = b.centre_m[1] + lx * Math.sin(th) + lz * Math.cos(th)
    worst = Math.max(worst, Math.abs(T.heightAt(x, y) - pad))
  }
  if (worst > 0.3) bad.push(`b${i} pad ${pad - 0.3} worst ${worst.toFixed(2)}`)
})
console.log('still off:', bad.length, bad.slice(0, 6).join('; '))
