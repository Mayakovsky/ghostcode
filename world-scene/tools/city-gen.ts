// c34 Map 4 "Inner Lake": the city generator (Desk's brief GHOSTCODE-WORLD-BUILD-BRIEF-MAP4.md). Build-time: reads the layout JSON and writes
//   models/terrain/t_<i>_<j>.png the painted ground (4 x 4 tiles of 128 m, 1024 px each: 0.125 m a pixel): districts, paving, parks, plazas,
//   models/terrain/t_<i>_<j>.glb the terrain under it (c34: Desk's terrace plan as a height field, its own collider),
//                                 the boulevard, main and local streets with their sidewalks and markings; the lake is transparent (the water shows through)
//   src/citydata.ts              what the scene places: the ground colliders, the lake, the props (Genesis City GLBs), the spawn
//   tools/out/map4-preview.png   the whole field at 0.5 m a pixel, to check against Desk's map
// usage (from world-scene): node tools/city-gen.ts
// Layout coordinates: x east, y north, metres from the field's south-west corner. Scene coordinates: x = lx - 256, z = ly - 256 (base parcel 0,0
// at the middle of the 32 x 32 parcels -16..15).
import fs from 'node:fs'
import zlib from 'node:zlib'
import path from 'node:path'
import { readPng } from './pngread.ts'
import { makeBuildings, H as STOREY, type Building } from './buildings.ts'
import { glbBounds } from './glbbox.ts'
import { mergeGlbs } from './merge.ts'
import { Terrain } from './terrain.ts'
import { shrinkGlb } from './shrink.ts'
import { fit } from './buildings.ts'

const L = JSON.parse(fs.readFileSync('data/map4-inner-lake-layout.json', 'utf8'))
// c34 terraces (Desk, 27 Nov: map4-terrace-plan.json): ground_height_cm is the final ground (pads, terraces; the lake at -0.3), rows from the south
const TP = JSON.parse(fs.readFileSync('data/map4-terrace-plan.json', 'utf8'))
const F = 512, HALF = 256, CELL = 2, NC = F / CELL // 256 x 256 cells of 2 m
export const GROUND = 0.3 // the plan's height 0 (the lake shore datum) is scene y 0.3: the lake bed (the plan's -0.3) is scene y 0
// the lake: the plan raises 344 of the layout's 607 water cells to about 1 m (a band along main street 2's old line, which we stop at the lake
// park, 27 Nov; Desk confirmed lowering it). Every layout water cell is lake bed: no more than 0.9 m under any neighbour, down to the plan's
// -0.3 m, so no 2 m block of bank and bed drops more than 1 m (0.9 m at most from any neighbour): the banks are one smooth surface (no terrace edge, no wall) and one can walk
// out of the water anywhere
let lakeCells = 0
{
  const G = TP.ground_height_cm as number[][], wet = new Uint8Array(256 * 256)
  for (const row of L.lake.water_cells[0].rows_y_x0_x1_m as number[][]) for (let k = 1; k + 1 < row.length; k += 2) for (let x = row[k]!; x < row[k + 1]!; x += 2) wet[Math.floor(row[0]! / 2) * 256 + Math.floor(x / 2)] = 1
  for (let i = 0; i < 65536; i++) if (wet[i]) { G[Math.floor(i / 256)]![i % 256] = -30; lakeCells++ }
  // raise the bed (never above where it must be) until no neighbour stands more than 0.9 m over it: every 2 x 2 block of bank and bed then
  // spans under 1 m, so the terrain keeps it one smooth surface
  for (let changed = true; changed; ) {
    changed = false
    for (let r = 0; r < 256; r++) for (let q = 0; q < 256; q++) {
      if (!wet[r * 256 + q]) continue
      let hi = -Infinity
      for (let dr = -1; dr <= 1; dr++) for (let dq = -1; dq <= 1; dq++) { const rr = r + dr, qq = q + dq; if ((dr || dq) && rr >= 0 && qq >= 0 && rr < 256 && qq < 256) hi = Math.max(hi, G[rr]![qq]!) }
      const bed = Math.max(-30, hi - 90)
      if (bed > G[r]![q]!) { G[r]![q] = bed; changed = true }
    }
  }
}
// the plan's pads do not quite cover every footprint (its 2 m raster): every building's footprint (plus 1.5 m) is flattened to its pad here, so no
// building hangs over a lower terrace or has ground rising through its floor; any new edge this makes becomes a step (and so a retaining wall)
let padCells = 0
const padLock: number[] = []
// two passes: the 1.5 m margins first (a rotated footprint's edge can sit in a cell whose centre is 1.41 m out), then the footprints (+0.75 m), so a footprint always wins over a neighbour's margin
for (const margin of [1.5, 0.75]) (L.buildings as { centre_m: [number, number]; width_m: number; depth_m: number; rotation_deg: number }[]).forEach((b, i) => {
  const pad = Math.round(TP.building_pads_m[i] * 100), th = (b.rotation_deg * Math.PI) / 180, c = Math.cos(th), sn = Math.sin(th)
  const hw = b.width_m / 2 + margin, hd = b.depth_m / 2 + margin, R = Math.hypot(hw, hd) + 1.5
  for (let r = Math.floor((b.centre_m[1] - R) / 2); r <= Math.ceil((b.centre_m[1] + R) / 2); r++) for (let q = Math.floor((b.centre_m[0] - R) / 2); q <= Math.ceil((b.centre_m[0] + R) / 2); q++) {
    if (r < 0 || q < 0 || r >= 256 || q >= 256) continue
    const dx = q * 2 + 1 - b.centre_m[0], dy = r * 2 + 1 - b.centre_m[1], a = dx * c + dy * sn, e = -dx * sn + dy * c
    if (Math.abs(a) <= hw && Math.abs(e) <= hd) { if (TP.ground_height_cm[r][q] !== pad) { TP.ground_height_cm[r][q] = pad; padCells++ } padLock.push(r * 256 + q) }
  }
})
const TER = new Terrain(TP.ground_height_cm, 2, GROUND)
for (const i of padLock) TER.locked[i] = 1
fs.mkdirSync('tools/out', { recursive: true })
fs.writeFileSync('tools/out/ground-final.json', JSON.stringify(TP.ground_height_cm)) // the grid the terrain is built from (for checks)
fs.writeFileSync('tools/out/pad-lock.json', JSON.stringify(padLock))
/** the ground's scene y at layout metres (x east, y north) */
const hAt = (x: number, y: number) => TER.heightAt(x, y)
const WATER_Y = 0.6 // the water's surface: 0.6 m over the deepest bed (the plan's 0.3 m); the bed rises to meet the banks

// ---------------------------------------------------------------- the 2 m cell grid
const K = { Open: 0, Built: 1, Park: 2, LakePark: 3, Plaza: 4, Water: 5, Street: 6 } as const
const kind = new Uint8Array(NC * NC) // a K value
const dist = new Uint8Array(NC * NC) // 0 west 1 gen 2 hyb 3 pig
const parkId = new Int8Array(NC * NC).fill(-1)
type Rows = { rows_y_x0_x1_m: [number, number, number][] }
function paint(cells: Rows[], fn: (i: number) => void) {
  for (const c of cells) for (const [y, x0, x1] of c.rows_y_x0_x1_m) {
    const r = Math.round(y / CELL)
    if (r < 0 || r >= NC) continue
    for (let q = Math.max(0, Math.round(x0 / CELL)); q < Math.min(NC, Math.round(x1 / CELL)); q++) fn(r * NC + q)
  }
}
const DN = ['west', 'gen', 'hyb', 'pig'] as const
DN.forEach((d, n) => paint(L.districts.cells[d], (i) => (dist[i] = n)))
paint(L.density_cells.medium, (i) => (kind[i] = K.Built))
paint(L.density_cells.high, (i) => (kind[i] = K.Built))
L.parks.forEach((p: any, n: number) => paint(p.cells, (i) => { kind[i] = K.Park; parkId[i] = n }))
paint(L.lake.park_cells, (i) => { kind[i] = K.LakePark; parkId[i] = 9 })
L.plazas.forEach((p: any) => paint(p.cells, (i) => (kind[i] = K.Plaza)))
// the local streets: the JSON's local_street_cells hold one span per row (the row's first to last street cell, gaps lost: 221 buildings stand
// inside them), so the local streets and their sidewalks come from Desk's map image instead (pink = road, warm grey = sidewalk), sampled below
const MAP = readPng('data/map4-inner-lake.png'), MS_PX = 1845 / 512 // the field is image pixels 22..1867 x 86..1931
function mapClass(x: number, y: number): 'road' | 'walk' | null {
  const ix = Math.round(22 + x * MS_PX), iy = Math.round(1931 - y * MS_PX), o = (iy * MAP.w + ix) * 4
  const r = MAP.rgba[o]!, g = MAP.rgba[o + 1]!, b = MAP.rgba[o + 2]!
  if (Math.abs(r - 247) + Math.abs(g - 198) + Math.abs(b - 217) < 24) return 'road'
  if (Math.abs(r - 233) + Math.abs(g - 228) + Math.abs(b - 224) < 10) return 'walk'
  return null
}
paint(L.lake.water_cells, (i) => (kind[i] = K.Water))
const cellAt = (x: number, y: number) => { const q = Math.floor(x / CELL), r = Math.floor(y / CELL); return q < 0 || r < 0 || q >= NC || r >= NC ? -1 : r * NC + q }

// the water edge, smoothed: bilinear over the cell centres of the water indicator (the 2 m staircase becomes a curve)
function waterAt(x: number, y: number): number {
  const fx = x / CELL - 0.5, fy = y / CELL - 0.5, q = Math.floor(fx), r = Math.floor(fy), u = fx - q, v = fy - r
  const w = (qq: number, rr: number) => (qq < 0 || rr < 0 || qq >= NC || rr >= NC ? 0 : kind[rr * NC + qq] === K.Water ? 1 : 0)
  return (w(q, r) * (1 - u) + w(q + 1, r) * u) * (1 - v) + (w(q, r + 1) * (1 - u) + w(q + 1, r + 1) * u) * v
}
// metres to the nearest water cell (cell resolution, Euclidean between cell centres; for paths and tree spacing)
const wDist = new Float32Array(NC * NC).fill(1e9)
{
  const water: [number, number][] = []
  for (let i = 0; i < NC * NC; i++) if (kind[i] === K.Water) water.push([i % NC, Math.floor(i / NC)])
  for (let i = 0; i < NC * NC; i++) {
    const q = i % NC, r = Math.floor(i / NC)
    if (q < 100 || q > 175 || r < 95 || r > 170) continue // only near the lake (cells 117..150 x 113..142)
    let b = 1e9
    for (const [a, c] of water) b = Math.min(b, (a - q) ** 2 + (c - r) ** 2)
    wDist[i] = Math.sqrt(b) * CELL
  }
}

/** the distance to the water, bilinear between the cell centres (a smooth ring path, not a 2 m staircase) */
function wDistAt(x: number, y: number): number {
  const fx = x / CELL - 0.5, fy = y / CELL - 0.5, q = Math.max(0, Math.min(NC - 2, Math.floor(fx))), r = Math.max(0, Math.min(NC - 2, Math.floor(fy))), u = fx - q, v = fy - r
  const w = (qq: number, rr: number) => wDist[rr * NC + qq]!
  return (w(q, r) * (1 - u) + w(q + 1, r) * u) * (1 - v) + (w(q, r + 1) * (1 - u) + w(q + 1, r + 1) * u) * v
}

// ---------------------------------------------------------------- roads (polylines)
type Pt = [number, number]
interface Road { pts: Pt[]; cum: number[]; half: number; near: number[][] }
const BLK = 8, NB = F / BLK // a coarse 8 m grid: which segments can be within reach of each block
const mkRoad = (pts: Pt[], width: number): Road => {
  const p = pts.filter((q, i) => i === 0 || q[0] !== pts[i - 1]![0] || q[1] !== pts[i - 1]![1])
  const cum = [0]
  for (let i = 1; i < p.length; i++) cum.push(cum[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]))
  const reach = width / 2 + 16 + BLK
  const near: number[][] = Array.from({ length: NB * NB }, () => [])
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1]!, [bx, by] = p[i]!
    for (let r = Math.max(0, Math.floor((Math.min(ay, by) - reach) / BLK)); r <= Math.min(NB - 1, Math.floor((Math.max(ay, by) + reach) / BLK)); r++)
      for (let q = Math.max(0, Math.floor((Math.min(ax, bx) - reach) / BLK)); q <= Math.min(NB - 1, Math.floor((Math.max(ax, bx) + reach) / BLK)); q++) near[r * NB + q]!.push(i)
  }
  return { pts: p, cum, half: width / 2, near }
}
const BLVD = mkRoad(L.roads.boulevard.centreline_m, L.roads.boulevard.width_m)
const MAINS = L.roads.main_streets.map((m: any) => mkRoad(m.centreline_m, m.width_m)) as Road[]
/** nearest point on the road: signed offset (left of travel +), distance along, absolute distance */
function onRoad(r: Road, x: number, y: number) {
  let best = { d: Infinity, off: 0, s: 0 }
  const bq = Math.floor(x / BLK), br = Math.floor(y / BLK)
  const segs = bq >= 0 && br >= 0 && bq < NB && br < NB ? r.near[br * NB + bq]! : r.pts.map((_, i) => i).slice(1)
  for (const i of segs) {
    const [ax, ay] = r.pts[i - 1]!, [bx, by] = r.pts[i]!
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2))
    const px = ax + dx * t, py = ay + dy * t, d = Math.hypot(x - px, y - py)
    if (d < best.d) best = { d, off: (dx * (y - ay) - dy * (x - ax)) / Math.sqrt(l2), s: r.cum[i - 1]! + t * Math.sqrt(l2) }
  }
  return best
}
/** the point and heading (radians, of travel in layout x/y) at distance s along the road */
function along(r: Road, s: number): { x: number; y: number; h: number } {
  let i = 1
  while (i < r.pts.length - 1 && r.cum[i]! < s) i++
  const [ax, ay] = r.pts[i - 1]!, [bx, by] = r.pts[i]!, seg = r.cum[i]! - r.cum[i - 1]!
  const t = seg > 0 ? (s - r.cum[i - 1]!) / seg : 0
  return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, h: Math.atan2(by - ay, bx - ax) }
}
const BV = { median: L.roads.boulevard.median_m / 2, carriage: 13.5, outer: BLVD.half } // 3 m median half, lanes to 13.5, 3 m sidewalk to 16.5
const MS = { carriage: 5, outer: 8 }
const BORDER = L.roads.border_road_m as number

// park paths: a ring round the lake 4.5..6.5 m from the water, and two crossing paths through each park's centre
const PATH_W = 2.4
function onPath(x: number, y: number): boolean {
  const i = cellAt(x, y)
  if (i < 0) return false
  const k = kind[i]
  if (k === K.LakePark) { const d = wDistAt(x, y); return d >= 4.5 && d <= 6.5 }
  if (k === K.Park) {
    const p = L.parks[parkId[i]!]
    const [cx, cy] = p.centre_m
    for (const a of [0.35, 0.35 + Math.PI / 2]) if (Math.abs(-(x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)) < PATH_W / 2) return true
  }
  return false
}

// ---------------------------------------------------------------- the painter
type RGB = [number, number, number]
const OPEN: RGB[] = [[196, 172, 132], [156, 168, 112], [152, 150, 142], [172, 134, 124]] // open ground, by district (west gen hyb pig)
const BUILT: RGB[] = [[176, 160, 136], [178, 175, 168], [138, 139, 145], [166, 142, 142]]
const C = {
  park: [86, 138, 68] as RGB, lakePark: [96, 150, 74] as RGB, plaza: [172, 150, 118] as RGB, asphalt: [50, 52, 57] as RGB, sidewalk: [186, 183, 176] as RGB,
  median: [78, 122, 60] as RGB, curb: [205, 203, 196] as RGB, line: [232, 232, 226] as RGB, yellow: [222, 182, 60] as RGB, path: [192, 176, 140] as RGB, joint: 0.86
}
const shade = (c: RGB, f: number): RGB => [c[0] * f, c[1] * f, c[2] * f]
const fr = (v: number, m: number) => ((v % m) + m) % m

/** the colour at a layout point (alpha 0 = water) */
function colour(x: number, y: number): [number, number, number, number] {
  if (waterAt(x, y) > 0.5) return [40, 80, 110, 0]
  const i = cellAt(x, y)
  const k = i < 0 ? K.Open : kind[i]!, d = i < 0 ? 0 : dist[i]!
  let c: RGB
  const joint = (m: number, w = 0.06) => fr(x, m) < w || fr(y, m) < w
  switch (k) {
    case K.Built: c = joint(4) ? shade(BUILT[d]!, C.joint) : BUILT[d]!; break
    case K.Park: c = C.park; break
    case K.LakePark: c = C.lakePark; break
    case K.Plaza: c = joint(1, 0.05) ? shade(C.plaza, 0.82) : C.plaza; break
    case K.Street: {
      // a sidewalk is a street cell beside a non-street cell (2 m each side); the rest is the carriageway
      const q = i % NC, r = Math.floor(i / NC)
      const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const qq = q + a!, rr = r + b!; return qq >= 0 && rr >= 0 && qq < NC && rr < NC && kind[rr * NC + qq] !== K.Street })
      c = edge ? (joint(2, 0.05) ? shade(C.sidewalk, C.joint) : C.sidewalk) : C.asphalt
      break
    }
    default: c = OPEN[d]!
  }
  if (k === K.Built || k === K.Open) {
    const mc = mapClass(x, y)
    if (mc === 'road') c = C.asphalt
    else if (mc === 'walk') c = joint(2, 0.05) ? shade(C.sidewalk, C.joint) : C.sidewalk
  }
  if ((k === K.Park || k === K.LakePark) && onPath(x, y)) c = C.path

  // the border road (6 m: 4 m carriageway at the edge, a 2 m sidewalk inside it)
  const e = Math.min(x, y, F - x, F - y)
  if (e < BORDER) c = e < BORDER - 2 ? C.asphalt : joint(2, 0.05) ? shade(C.sidewalk, C.joint) : C.sidewalk

  // the main streets
  let m = { d: Infinity, off: 0, s: 0 }
  for (const r of MAINS) { const o = onRoad(r, x, y); if (o.d < m.d) m = o }
  if (m.d < MS.outer && k !== K.Park && k !== K.LakePark) { // a main street ends at a park (it does at the lake park)
    if (m.d >= MS.carriage) c = joint(2, 0.05) ? shade(C.sidewalk, C.joint) : C.sidewalk
    else if (Math.abs(m.off) < 0.08 && fr(m.s, 6) < 3) c = C.yellow
    else if (m.d > MS.carriage - 0.3 && m.d < MS.carriage - 0.15) c = C.line
    else c = C.asphalt
  }
  // the boulevard (over the main streets, except the crossing itself)
  const b = onRoad(BLVD, x, y)
  if (b.d < BV.outer) {
    const crossing = m.d < MS.carriage + 0.5
    if (b.d >= BV.carriage) c = joint(2, 0.05) ? shade(C.sidewalk, C.joint) : C.sidewalk
    else if (crossing) c = C.asphalt
    else if (b.d < BV.median) c = b.d > BV.median - 0.3 ? C.curb : C.median
    else if (m.d < MS.carriage + 4.5) c = fr(b.off, 1.2) < 0.6 ? C.line : C.asphalt // the zebra crossings, either side of the main street
    else if ((Math.abs(b.d - 6.5) < 0.08 || Math.abs(b.d - 10) < 0.08) && fr(b.s, 9) < 4) c = C.line // lane lines
    else if (Math.abs(b.d - (BV.median + 0.25)) < 0.08 || Math.abs(b.d - (BV.carriage - 0.25)) < 0.08) c = C.line // edge lines
    else c = C.asphalt
  }
  return [c[0], c[1], c[2], 255]
}

// ---------------------------------------------------------------- PNG
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c })
const crc = (b: Buffer) => { let c = -1; for (const v of b) c = CRC[(c ^ v) & 255]! ^ (c >>> 8); return (c ^ -1) >>> 0 }
function png(w: number, h: number, rgba: Uint8Array): Buffer {
  const raw = Buffer.alloc((w * 4 + 1) * h)
  for (let r = 0; r < h; r++) { raw[r * (w * 4 + 1)] = 0; Buffer.from(rgba.buffer, rgba.byteOffset + r * w * 4, w * 4).copy(raw, r * (w * 4 + 1) + 1) }
  const chunk = (t: string, d: Buffer) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
}

const TILES = 4, TPX = 1024, TM = F / TILES // 128 m a tile
fs.rmSync('images/ground', { recursive: true, force: true })
fs.rmSync('models/terrain', { recursive: true, force: true })
fs.mkdirSync('models/terrain', { recursive: true })
fs.mkdirSync('tools/out', { recursive: true })
const PV = 1024, prev = new Uint8Array(PV * PV * 4) // the preview, 0.5 m a pixel
let bytes = 0
for (let tj = 0; tj < TILES; tj++) for (let ti = 0; ti < TILES; ti++) {
  const img = new Uint8Array(TPX * TPX * 4)
  for (let r = 0; r < TPX; r++) for (let q = 0; q < TPX; q++) {
    // image row 0 is the tile's north edge (the DCL plane laid flat with rotX 90 shows it so: checked in the app 27 Nov, the lake hole lands on the lake)
    const x = ti * TM + (q + 0.5) * (TM / TPX), y = tj * TM + TM - (r + 0.5) * (TM / TPX)
    const c = colour(x, y), o = (r * TPX + q) * 4
    img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2]; img[o + 3] = c[3]
    if (q % 4 === 0 && r % 4 === 0) {
      const pq = ti * (PV / TILES) + q / 4, pr = (TILES - 1 - tj) * (PV / TILES) + r / 4, po = (pr * PV + pq) * 4
      prev[po] = c[3] ? c[0] : 90; prev[po + 1] = c[3] ? c[1] : 160; prev[po + 2] = c[3] ? c[2] : 210; prev[po + 3] = 255
    }
  }
  const b = png(TPX, TPX, img)
  bytes += b.length
  fs.writeFileSync(`models/terrain/t_${ti}_${tj}.png`, b)
}
let terrainVerts = 0, terrainBytes = 0 // (the terrain GLBs are written after the terraces: the ramps are part of them)

// ---------------------------------------------------------------- props
// the Genesis City models (copied with their shared atlas into models/gc by this script)
const PACK = '../../vendor/asset-packs/packs/genesis_city/assets'
// the common street layer (Desk's structural pool s.2): Green Poplars, Traditional and Classic lamp posts, Green Sycamore, Palm, Urban Trash Can
const MODELS: Record<string, string> = {
  poplarG: 'green_poplars/TreeFir_02/TreeFir_02.glb',
  lampT: 'traditional_lamp_post/LampPost_02/LampPost_02.glb', lampC: 'classic_lamp_post/LampPost_03/LampPost_03.glb',
  sycamore: 'green_sycamore_tree/TreeSycamore_03/TreeSycamore_03.glb', palm: 'palm_tree/PalmTree_01/PalmTree_01.glb',
  trash: 'urban_trash_can/TrashCan_01/TrashCan_01.glb'
}
// the Gallery stairs (their textures are inside the GLB)
const GALLERY = '../../vendor/asset-packs/packs/gallery/assets'
const GLB2: Record<string, string> = { stair: 'stairs_full_height/fullHeightStairs.glb', fire: 'stairs_fire_escape/fireEscapeStairs.glb', ushape: 'stairs_u-shape/UShapeStairs.glb' }
// every model folder is rebuilt from scratch each run, so nothing outside the pool ships
for (const d of ['models/gc', 'models/gl', 'models/p']) fs.rmSync(d, { recursive: true, force: true })
fs.mkdirSync('models/gl', { recursive: true })
for (const n in GLB2) fs.copyFileSync(path.join(GALLERY, GLB2[n]!), `models/gl/${path.basename(GLB2[n]!)}`)
const names = [...Object.keys(MODELS), ...Object.keys(GLB2)]
const extra: Record<string, string> = {} // name -> scene path, for the Stage 3 dressing (asset())
const modelPath = (n: string) => (MODELS[n] ? 'models/gc/' + path.basename(MODELS[n]!) : GLB2[n] ? 'models/gl/' + path.basename(GLB2[n]!) : extra[n]!)
/** a pack asset: copies its GLB and the textures beside it into ONE folder per pack (models/p/<pack>/), so the pack's models share their
 *  texture files (the pool: one texture set a pack in view); a name clash with different bytes keeps the asset in its own subfolder */
const PACKS = '../../vendor/asset-packs/packs'
function asset(pack: string, a: string): string {
  const n = `${pack}:${a}`
  if (extra[n]) return n
  const dir = path.join(PACKS, pack, 'assets', a)
  const src = /\{assetPath\}\/([^"]+)/.exec(fs.readFileSync(path.join(dir, 'composite.json'), 'utf8'))![1]!
  const files: string[] = []
  const walk = (d: string) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (!/(thumbnail\.png|data\.json|composite\.json)$/.test(f)) files.push(p) } }
  walk(dir)
  const flat = `models/p/${pack}`
  fs.mkdirSync(flat, { recursive: true })
  const clash = files.some((f) => { const d = path.join(flat, path.basename(f)); return fs.existsSync(d) && !fs.readFileSync(d).equals(fs.readFileSync(f)) })
  // a GLB that names its texture with a sub-path cannot move: it keeps its folder
  const glbUris = (() => { const b = fs.readFileSync(path.join(dir, src)), jl = b.readUInt32LE(12); return ((JSON.parse(b.toString('utf8', 20, 20 + jl)).images ?? []) as { uri?: string }[]).map((i) => i.uri).filter(Boolean) as string[] })()
  if (clash || glbUris.some((u) => u.includes('/'))) {
    fs.cpSync(dir, `models/p/${pack}/${a}`, { recursive: true, filter: (f) => !/(thumbnail\.png|data\.json|composite\.json)$/.test(f) })
    extra[n] = `models/p/${pack}/${a}/${src}`
  } else {
    for (const f of files) { const d = path.join(flat, path.basename(f)); if (!fs.existsSync(d)) fs.copyFileSync(f, d) }
    extra[n] = `${flat}/${path.basename(src)}`
  }
  names.push(n)
  return n
}
fs.mkdirSync('models/gc', { recursive: true })
for (const n of Object.keys(MODELS)) {
  const src = path.join(PACK, MODELS[n]!)
  fs.copyFileSync(src, `models/gc/${path.basename(src)}`)
  const tex = path.join(path.dirname(src), 'file1.png')
  if (fs.existsSync(tex)) {
    const dst = 'models/gc/file1.png'
    if (!fs.existsSync(dst)) fs.copyFileSync(tex, dst)
    else if (!fs.readFileSync(dst).equals(fs.readFileSync(tex))) throw new Error(`${n}: a different atlas than the others; give it its own folder`)
  }
}

let seed = 34
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
// [model, scene x, y, scene z, rotY (degrees), scale x, y, z]
const props: number[][] = []
// the terrain tiles first: each GLB holds scene coordinates, so it sits at the origin
for (let tj = 0; tj < TILES; tj++) for (let ti = 0; ti < TILES; ti++) { const n = `terrain:t_${ti}_${tj}`; extra[n] = `models/terrain/t_${ti}_${tj}.glb`; names.push(n); props.push([names.length - 1, 0, 0, 0, 0, 1, 1, 1]) }
const toDeg = (h: number) => 90 - (h * 180) / Math.PI // layout heading (from +x, anticlockwise) to a DCL yaw (from +z, clockwise)
const add = (m: string, x: number, y: number, rot: number, sc = 1) => { if (x > 1 && y > 1 && x < F - 1 && y < F - 1) props.push([names.indexOf(m), +(x - HALF).toFixed(2), +hAt(x, y).toFixed(2), +(y - HALF).toFixed(2), +rot.toFixed(1), +sc.toFixed(2), +sc.toFixed(2), +sc.toFixed(2)]) }
const nearMain = (x: number, y: number, m: number) => MAINS.some((r) => onRoad(r, x, y).d < m)
// the boulevard: poplars on the median every 9 m, lamp posts every 18 m both sides
for (let s = 4.5; s < BLVD.cum.at(-1)!; s += 9) {
  const p = along(BLVD, s)
  if (!nearMain(p.x, p.y, MS.carriage + 6)) add('poplarG', p.x, p.y, rnd() * 360, 0.9 + rnd() * 0.25)
  if (fr(s - 4.5, 18) < 1) for (const side of [1, -1]) {
    const x = p.x - Math.sin(p.h) * 14.1 * side, y = p.y + Math.cos(p.h) * 14.1 * side
    if (!nearMain(x, y, MS.outer + 2)) add('lampT', x, y, toDeg(p.h) + (side > 0 ? 90 : -90))
  }
}
// the main streets: lamp posts every 20 m both sides, not inside the boulevard
for (const r of MAINS) for (let s = 10; s < r.cum.at(-1)!; s += 20) {
  const p = along(r, s)
  for (const side of [1, -1]) {
    const x = p.x - Math.sin(p.h) * 5.6 * side, y = p.y + Math.cos(p.h) * 5.6 * side
    const i = cellAt(x, y), k = i < 0 ? -1 : kind[i]
    if (onRoad(BLVD, x, y).d > BV.outer + 2 && k !== K.Park && k !== K.LakePark && k !== K.Water && waterAt(x, y) < 0.05) { add('lampC', x, y, toDeg(p.h) + (side > 0 ? 90 : -90)); if (Math.round(s / 20) % 2 === 0) add('trash', x + Math.cos(p.h) * 1.4, y + Math.sin(p.h) * 1.4, toDeg(p.h)) } // not where the street stops at a park
  }
}
// the parks: one tree per 40 m2 (a jittered 6.3 m grid), off the paths and the water's edge; benches along the lake path
const TREES = ['sycamore', 'sycamore', 'poplarG', 'palm']
const sp = Math.sqrt(40)
let parkTrees = 0
for (let y = sp / 2; y < F; y += sp) for (let x = sp / 2; x < F; x += sp) {
  const tx = x + (rnd() - 0.5) * sp * 0.7, ty = y + (rnd() - 0.5) * sp * 0.7
  const i = cellAt(tx, ty)
  if (i < 0 || (kind[i] !== K.Park && kind[i] !== K.LakePark)) continue
  if (waterAt(tx, ty) > 0.05 || wDist[i]! < 3.5) continue
  if ([[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => onPath(tx + a!, ty + b!))) continue
  if ([[3, 0], [-3, 0], [0, 3], [0, -3]].some(([a, b]) => { const j = cellAt(tx + a!, ty + b!); return j < 0 || (kind[j] !== K.Park && kind[j] !== K.LakePark) })) continue // not at the park's edge (the road)
  add(TREES[Math.floor(rnd() * TREES.length)]!, tx, ty, rnd() * 360, 0.85 + rnd() * 0.35)
  parkTrees++
}
let benches = 0
for (let i = 0; i < NC * NC; i += 1) {
  if (kind[i] !== K.LakePark || Math.abs(wDist[i]! - 8) > 0.6) continue
  const q = i % NC, r = Math.floor(i / NC)
  if ((q * 7 + r * 13) % 11) continue // spread them out
  const x = q * CELL + 1, y = r * CELL + 1
  // face the water: the nearest water cell
  let bq = 0, br = 0, bd = 1e9
  for (let j = 0; j < NC * NC; j++) if (kind[j] === K.Water) { const d = (j % NC - q) ** 2 + (Math.floor(j / NC) - r) ** 2; if (d < bd) { bd = d; bq = j % NC; br = Math.floor(j / NC) } }
  add(benches % 3 === 0 ? asset('genesis_city', 'rounded_pergola') : 'trash', x, y, toDeg(Math.atan2(br - r, bq - q)), 1) // the lake path: a pergola, then trash cans (no bench in the pool)
  benches++
}

// (c34 terraces: the ground's colliders are the terrain GLBs' own; the flat collider boxes are gone)
// the lake: one water plane over its bounding box (the ground tiles hide all of it but the lake) and the bed under it
const wb = L.lake.water_cells[0].bbox_m as [number, number, number, number]
const lake = { x: (wb[0] + wb[2]) / 2 - HALF, z: (wb[1] + wb[3]) / 2 - HALF, w: wb[2] - wb[0] + 4, d: wb[3] - wb[1] + 4 }

// the spawn: on the lake park's south shore, on the path ring, facing the water
let spawn = { x: 0, y: 0, z: 0 }
{
  let bd = 1e9
  for (let i = 0; i < NC * NC; i++) {
    if (kind[i] !== K.LakePark || Math.abs(wDist[i]! - 5.5) > 1) continue
    const x = (i % NC) * CELL + 1, y = Math.floor(i / NC) * CELL + 1
    const d = Math.hypot(x - 262, y - 205)
    if (d < bd) { bd = d; spawn = { x: x - HALF, y: +hAt(x, y).toFixed(2), z: y - HALF } }
  }
}

// ---------------------------------------------------------------- the buildings
// C34_ONLY=cluster1 builds only the buildings of tall cluster 1 (Stage 2: one tall block, measured first)
const only = process.env.C34_ONLY
const tc = L.tall_clusters[0]
const blist = (L.buildings as Building[]).filter((b) => only !== 'cluster1' || Math.hypot(b.centre_m[0] - tc.centre_m[0], b.centre_m[1] - tc.centre_m[1]) < tc.radius_m + 10)
const B = makeBuildings(blist, HALF, (i) => GROUND + TP.building_pads_m[(L.buildings as Building[]).indexOf(blist[i]!)], { stair: names.indexOf('stair'), fire: names.indexOf('fire'), ushape: names.indexOf('ushape') }, (pack, a) => { const n = asset(pack, a); return { i: names.indexOf(n), bb: glbBounds(extra[n]!) } })
// the merge pass (brief s.4), behind a flag: C34_MERGE=1 bakes each building's repeated pieces (Fantasy walls and roofs, Sci-Fi hallways and
// doors, Gallery floors) into one GLB per building (models/m/), their own colliders merged too; stairs, towers and houses stay separate
// C34_MERGE=1 merges every building, C34_MERGE=tall only the 5-8 storey ones (the full city merged is ~390 MB of geometry against ~7 MB instanced)
const MERGE = process.env.C34_MERGE === '1' || process.env.C34_MERGE === 'tall', MERGE_TALL = process.env.C34_MERGE === 'tall'
fs.rmSync('models/m', { recursive: true, force: true })
let merged = 0, mergedFrom = 0
if (MERGE) {
  const mergeable = (i: number) => /models\/p\/(fantasy|sci-fi|gallery)\//.test(modelPath(names[i]!))
  const per = new Map<number, number[]>()
  B.glbs.forEach((g, k) => { if (mergeable(g[0]!)) { const b = B.owner[k]!; let a = per.get(b); if (!a) per.set(b, (a = [])); a.push(k) } else props.push(g) })
  for (const [b, ks] of per) {
    if (ks.length < 2 || (MERGE_TALL && blist[b]!.storeys < 5)) { for (const k of ks) props.push(B.glbs[k]!); continue }
    const ox = +(blist[b]!.centre_m[0] - HALF).toFixed(2), oz = +(blist[b]!.centre_m[1] - HALF).toFixed(2)
    const file = `models/m/b${b}.glb`
    mergeGlbs(ks.map((k) => { const g = B.glbs[k]!; return { file: modelPath(names[g[0]!]!), x: g[1]!, y: g[2]!, z: g[3]!, rotY: g[4]!, sx: g[5]!, sy: g[6]!, sz: g[7]! } }), ox, 0, oz, file)
    const n = `merged:b${b}`
    extra[n] = file; names.push(n)
    props.push([names.length - 1, ox, 0, oz, 0, 1, 1, 1])
    merged++; mergedFrom += ks.length
  }
} else for (const g of B.glbs) props.push(g)

// ---------------------------------------------------------------- Stage 3 dressing: the plazas and the empty lots
const put = (n: string, x: number, y: number, rot: number, sc = 1) => props.push([names.indexOf(n), +(x - HALF).toFixed(2), +hAt(x, y).toFixed(2), +(y - HALF).toFixed(2), +rot.toFixed(1), sc, sc, sc])
if (only !== 'cluster1') {
  // the High Plaza (the Year of the Pig / Fantasy quarter's dressing): the Temple, the Archway of Kindness on three sides, the lions, Stone
  // Lamp Posts, Red Round Gauze Lanterns, two Round Pavilions; the Fantasy Stone Archway and The Fountain of Broken Dreams
  const [hx, hy] = L.plazas[0].centre_m as [number, number]
  put(asset('year_of_the_pig', 'temple'), hx, hy + 6, 180)
  put(asset('year_of_the_pig', 'archway_of_kindness'), hx, hy - 19, 0)
  put(asset('year_of_the_pig', 'archway_of_kindness'), hx - 25, hy, 90)
  put(asset('year_of_the_pig', 'archway_of_kindness'), hx + 25, hy, 90)
  for (const dx of [-5, 5]) put(asset('year_of_the_pig', 'imperial_guardian_lion_statue'), hx + dx, hy - 3, 180)
  for (const [dx, dy] of [[-12, -12], [12, -12], [-12, 4], [12, 4]] as const) put(asset('year_of_the_pig', 'stone_lamp_post'), hx + dx, hy + dy, 0)
  for (const [dx, dy] of [[-4, -15], [4, -15], [-8, -6], [8, -6]] as const) put(asset('year_of_the_pig', 'red_round_gauze_lantern'), hx + dx, hy + dy, 0)
  put(asset('year_of_the_pig', 'traditional_round_pavilion'), hx - 17, hy + 12, 0)
  put(asset('year_of_the_pig', 'traditional_round_pavilion'), hx + 17, hy + 12, 0)
  put(asset('fantasy', 'the_fountain_of_broken_dreams'), hx, hy - 10, 0)
  put(asset('fantasy', 'stone_archway'), hx - 9, hy + 18, 0)
  // the Western Plaza (the Western quarter's dressing and the street layer): Street Entry arches, a Deck, Fence Wood entries, a Fair Kiosk, a
  // Rectangular Canopy, a Rounded Pergola, trash cans
  const [wx, wy] = L.plazas[1].centre_m as [number, number]
  put(asset('western', 'street_entry'), wx, wy - 17, 0)
  put(asset('western', 'street_entry'), wx, wy + 17, 0)
  put(asset('western', 'deck_6m_v05'), wx - 12, wy + 9, 90)
  for (const [dx, dy, r] of [[-15, 0, 90], [15, 0, 90]] as const) put(asset('western', 'fence_wood_v1_entry'), wx + dx, wy + dy, r)
  put(asset('genesis_city', 'fair_kiosk'), wx + 13, wy + 9, 180)
  put(asset('genesis_city', 'rectangular_canopy'), wx + 12, wy - 9, 0)
  put(asset('genesis_city', 'rounded_pergola'), wx, wy, 0)
  for (const [dx, dy] of [[-6, 6], [6, -6]] as const) put('trash', wx + dx, wy + dy, 0)
  // the empty lots: a low wall of Fantasy Stone Brick Wall panels (the structural pool's) round three sides, a trash can inside
  const lotWall = { i: names.indexOf(asset('fantasy', 'stone_brick_wall')), bb: glbBounds(extra['fantasy:stone_brick_wall']!) }
  L.empty_lots.forEach((lot: any, li: number) => {
    const th = (lot.rotation_deg * Math.PI) / 180, c = Math.cos(th), sn = Math.sin(th)
    const at = (a: number, e: number) => [lot.centre_m[0] + a * c - e * sn, lot.centre_m[1] + a * sn + e * c] as const
    const w2 = lot.width_m / 2, d2 = lot.depth_m / 2
    // sides: [mid a, mid e, length, rot (DCL yaw of a wall that runs along the side)]; the model runs along its z (3.06 m)
    const sides: [number, number, number, number][] = [[0, d2, lot.width_m, 90 - lot.rotation_deg], [0, -d2, lot.width_m, 90 - lot.rotation_deg], [w2, 0, lot.depth_m, -lot.rotation_deg], [-w2, 0, lot.depth_m, -lot.rotation_deg]]
    sides.forEach(([a, e, len, rot], si) => {
      if (si === li % 4) return // the way in
      const [x, y] = at(a, e)
      // rot is the yaw of a model running along its z: the wall panel runs along its x, so its frame turns 90 less
      const g = fit(lotWall, x - HALF, y - HALF, rot - 90, hAt(x, y), -len / 2, len / 2, -0.1, 1.1, -0.15, 0.15, 0)
      if (g) props.push(g)
    })
    const [x1, y1] = at(-w2 * 0.4, d2 * 0.3)
    put('trash', x1, y1, -lot.rotation_deg + 15)
  })
}
// ---------------------------------------------------------------- the district dressing (the pool: districts show only in props)
// in front of each building (its local -z side, 1.6 m out), on open ground on the building's own terrace: Year of the Pig a Stone Lamp Post and
// a Red Round Gauze Lantern; Western a Fence Wood V1 Entry (now and then a Deck 6M v05); Hybrid a Cyberpunk Street Light at every other one;
// Genesis nothing extra
let dressed = 0
if (only !== 'cluster1') {
  const fp = (L.buildings as Building[]).map((b) => ({ cx: b.centre_m[0], cy: b.centre_m[1], th: (b.rotation_deg * Math.PI) / 180, hw: b.width_m / 2, hd: b.depth_m / 2 }))
  const inAny = (x: number, y: number) => fp.some((f) => { const dx = x - f.cx, dy = y - f.cy, a = dx * Math.cos(f.th) + dy * Math.sin(f.th), e = -dx * Math.sin(f.th) + dy * Math.cos(f.th); return Math.abs(a) < f.hw + 0.6 && Math.abs(e) < f.hd + 0.6 })
  const DRESS: Record<string, string[]> = {
    pig: [asset('year_of_the_pig', 'stone_lamp_post'), asset('year_of_the_pig', 'red_round_gauze_lantern')],
    west: [asset('western', 'fence_wood_v1_entry')], westAlt: [asset('western', 'deck_6m_v05')],
    hyb: [asset('cyberpunk', 'street_light')]
  }
  blist.forEach((b, i) => {
    const key = b.district === 'west' ? (i % 4 === 0 ? 'westAlt' : 'west') : b.district === 'hyb' ? (i % 2 === 0 ? 'hyb' : '') : b.district === 'pig' ? 'pig' : ''
    const list = DRESS[key]
    if (!list) return
    const th = (b.rotation_deg * Math.PI) / 180, base = GROUND + TP.building_pads_m[(L.buildings as Building[]).indexOf(b)]
    list.forEach((m, k) => {
      const lx = list.length > 1 ? (k === 0 ? -1.6 : 1.6) : 0, lz = -b.depth_m / 2 - 1.6
      const x = b.centre_m[0] + lx * Math.cos(th) - lz * Math.sin(th), y = b.centre_m[1] + lx * Math.sin(th) + lz * Math.cos(th)
      if (x < 2 || y < 2 || x > F - 2 || y > F - 2 || inAny(x, y) || waterAt(x, y) > 0.05 || Math.abs(hAt(x, y) - base) > 0.4) return
      put(m, x, y, -b.rotation_deg)
      dressed++
    })
  })
}

// ---------------------------------------------------------------- c34 terraces: retaining walls, terrace crossings, building access ramps
// every ground step over 1 m (WALL_STEP) gets a retaining wall face on its low side, in runs of up to 4 m: Fantasy stone wall panels (Western:
// the same in every district: the structural pool). The crossings and access ramps from the plan stand on the low side against a step: a
// plain 12 % ramp built into the terrain mesh, or the Fantasy Double Stone Stairs for steps over 2.2 m.
const terraceCover: { x: number; z: number; w: number; d: number; y0: number; h: number; rotY: number }[] = []
const TT = { walls: 0, crossRamps: 0, crossStairs: 0, accessRamps: 0, accessLevel: 0, unplaced: 0 }
const modOf = (pack: string, a: string) => { const n = asset(pack, a); return { i: names.indexOf(n), bb: glbBounds(extra[n]!) } }
const TM_ = { stone: modOf('fantasy', 'stone_brick_wall'), stairs: modOf('fantasy', 'double_stone_stairs') }
const putFit = (g: number[] | null) => { if (g) props.push(g) }
const steps = TER.steps()
{
  // group the step edges into runs along their line: same axis, same line, same low side, the same heights, consecutive, at most 2 edges (4 m)
  type E = { q: number; r: number; axis: 0 | 1; lo: number; hi: number; lowPlus: boolean }
  const es: E[] = steps.map(([q, r, axis, lo, hi]) => ({ q, r, axis, lo, hi, lowPlus: axis === 0 ? TER.cellH(q + 1, r) < TER.cellH(q, r) : TER.cellH(q, r + 1) < TER.cellH(q, r) }))
  const key = (e: E) => `${e.axis}|${e.axis === 0 ? e.q : e.r}|${e.lowPlus}`
  const groups = new Map<string, E[]>()
  for (const e of es) { const k = key(e); let g = groups.get(k); if (!g) groups.set(k, (g = [])); g.push(e) }
  for (const g of groups.values()) {
    g.sort((a, b) => (a.axis === 0 ? a.r - b.r : a.q - b.q))
    let i = 0
    while (i < g.length) {
      const run = [g[i]!]
      while (run.length < 2 && i + run.length < g.length) {
        const nx = g[i + run.length]!, last = run[run.length - 1]!
        const along = nx.axis === 0 ? nx.r - last.r : nx.q - last.q
        if (along !== 1 || Math.abs(nx.lo - last.lo) > 0.05 || Math.abs(nx.hi - last.hi) > 0.05) break
        run.push(nx)
      }
      i += run.length
      const e0 = run[0]!, len = run.length * CELL, lo = Math.min(...run.map((e) => e.lo)), hi = Math.max(...run.map((e) => e.hi))
      // the line's mid point (layout metres) and the frame: local x along the line, local +z toward the low side
      const mx = e0.axis === 0 ? (e0.q + 1) * CELL : e0.q * CELL + len / 2, my = e0.axis === 0 ? e0.r * CELL + len / 2 : (e0.r + 1) * CELL
      const rotY = e0.axis === 0 ? (e0.lowPlus ? 90 : -90) : e0.lowPlus ? 0 : 180
      // the district of the high side's cell
      const hq = e0.axis === 0 ? (e0.lowPlus ? e0.q : e0.q + 1) : e0.q, hr = e0.axis === 0 ? e0.r : e0.lowPlus ? e0.r : e0.r + 1
      void hq; void hr // (the pool: the walls are the same Fantasy Stone Brick Wall in every district)
      const sx = mx - HALF, sz = my - HALF
      putFit(fit(TM_.stone, sx, sz, rotY, 0, -len / 2, len / 2, lo - 0.1, hi + 0.05, -0.35, 0, 0))
      TT.walls++
      const r = (rotY * Math.PI) / 180, ox = -Math.sin(r) * 0.17, oz = -Math.cos(r) * 0.17 // the wall's body, just inside the high side
      terraceCover.push({ x: +(sx + ox).toFixed(2), z: +(sz + oz).toFixed(2), w: len, d: 0.35, y0: +lo.toFixed(2), h: +hi.toFixed(2), rotY })
    }
  }
}
/** the step edge nearest a point (layout metres), within `maxD`: its mid point, lo, hi and the unit direction into the low side */
const nearestStep = (x: number, y: number, maxD: number, min = 1.0) => {
  let best: { mx: number; my: number; lo: number; hi: number; dx: number; dy: number } | null = null, bd = maxD
  for (const [q, r, axis, lo, hi] of steps) {
    if (hi - lo < min) continue
    const mx = axis === 0 ? (q + 1) * CELL : q * CELL + CELL / 2, my = axis === 0 ? r * CELL + CELL / 2 : (r + 1) * CELL
    const dd = Math.hypot(mx - x, my - y)
    if (dd >= bd) continue
    const lowPlus = axis === 0 ? TER.cellH(q + 1, r) < TER.cellH(q, r) : TER.cellH(q, r + 1) < TER.cellH(q, r)
    bd = dd
    best = { mx, my, lo, hi, dx: axis === 0 ? (lowPlus ? 1 : -1) : 0, dy: axis === 1 ? (lowPlus ? 1 : -1) : 0 }
  }
  return best
}
/** a ramp (12 %) or a stair flight against a step, on its low side, its top at the step */
const climb = (st: NonNullable<ReturnType<typeof nearestStep>>, kind: 'ramp' | 'stairs', width: number) => {
  const rise = st.hi - st.lo, rotY = (Math.atan2(st.dx, st.dy) * 180) / Math.PI // local +z = into the low side
  const sx = st.mx - HALF, sz = st.my - HALF
  if (kind === 'ramp') {
    // the pool: a plain sloped plane with the terrain's own texture, built into the terrain mesh (and so its collider)
    const run = Math.min(30, rise / 0.12)
    TER.addRamp(st.mx, st.my, st.dx, st.dy, width, run, st.lo, st.hi + 0.02)
    terraceCover.push({ x: +(sx + st.dx * run / 2).toFixed(2), z: +(sz + st.dy * run / 2).toFixed(2), w: width, d: +run.toFixed(2), y0: +st.lo.toFixed(2), h: +(st.lo + rise / 2).toFixed(2), rotY: +rotY.toFixed(1) })
  } else {
    // the Fantasy Double Stone Stairs (a 5 x 2 m switchback, 4 m rise, both ends on one short side): its back lane (glTF z -2..-1, where it
    // tops out) against the wall, along the wall, scaled to the step's height
    putFit(fit(TM_.stairs, sx, sz, rotY, 0, -2.5, 2.5, st.lo, st.hi, 0, 2, 0))
    const run = 2
    terraceCover.push({ x: +(sx + st.dx * run / 2).toFixed(2), z: +(sz + st.dy * run / 2).toFixed(2), w: 5, d: +run.toFixed(2), y0: +st.lo.toFixed(2), h: +(st.lo + rise / 2).toFixed(2), rotY: +rotY.toFixed(1) })
  }
}
for (const c of TP.terrace_crossings as { at_m: [number, number]; kind: 'ramp' | 'stairs' }[]) {
  const st = nearestStep(c.at_m[0], c.at_m[1], 8)
  if (!st) { TT.unplaced++; continue }
  climb(st, st.hi - st.lo > 2.2 ? 'stairs' : c.kind, 3)
  if (st.hi - st.lo > 2.2 || c.kind === 'stairs') TT.crossStairs++; else TT.crossRamps++
}
for (const a of TP.access as { at_m: [number, number]; toward_road_m: [number, number] }[]) {
  // the step between the pad and its street, along the line from the pad edge toward the road
  const [x0, y0] = a.at_m, [x1, y1] = a.toward_road_m, L_ = Math.hypot(x1 - x0, y1 - y0) || 1
  let st: ReturnType<typeof nearestStep> = null
  for (let t = 0; t <= L_ + 2 && !st; t += 1) st = nearestStep(x0 + ((x1 - x0) * t) / L_, y0 + ((y1 - y0) * t) / L_, 1.6)
  if (!st) { TT.accessLevel++; continue } // the pad meets its street within a metre: the ground's own slope is the way in
  climb(st, st.hi - st.lo > 2.2 ? 'stairs' : 'ramp', 2.5)
  TT.accessRamps++
}

// the terrain: one GLB a tile (the height field, the painted tile as its texture, the same mesh as its collider)
for (let tj = 0; tj < TILES; tj++) for (let ti = 0; ti < TILES; ti++) {
  const f = `models/terrain/t_${ti}_${tj}.glb`, n = TM / 2
  terrainVerts += TER.writeTile(ti * n, tj * n, n, HALF, `t_${ti}_${tj}.png`, f).verts
  terrainBytes += fs.statSync(f).size
}

// (c34: the facade textures are gone: every building is pack models now)
fs.rmSync('images/facade', { recursive: true, force: true })
// the footprints on the preview (to check the rotation against the streets)
for (const b of blist) {
  const th = (b.rotation_deg * Math.PI) / 180, c = Math.cos(th), sn = Math.sin(th)
  for (let a = -b.width_m / 2; a <= b.width_m / 2; a += 0.25) for (let e = -b.depth_m / 2; e <= b.depth_m / 2; e += 0.25) {
    const edge = Math.abs(Math.abs(a) - b.width_m / 2) < 0.3 || Math.abs(Math.abs(e) - b.depth_m / 2) < 0.3
    const x = b.centre_m[0] + a * c - e * sn, y = b.centre_m[1] + a * sn + e * c
    const pq = Math.floor(x * 2), pr = PV - 1 - Math.floor(y * 2)
    if (pq < 0 || pr < 0 || pq >= PV || pr >= PV) continue
    const o = (pr * PV + pq) * 4, col: RGB = edge ? [30, 60, 160] : b.interior ? [150, 190, 235] : [235, 240, 250]
    prev[o] = col[0]; prev[o + 1] = col[1]; prev[o + 2] = col[2]
  }
}
// the Synth's cover map: the buildings, and the trunks of the trees and lamp posts
const trunk = new Set(['poplarG', 'lampT', 'lampC', 'sycamore', 'palm'])
const coverBoxes = [...B.cover, ...terraceCover, ...props.filter((p) => trunk.has(names[p[0]!]!)).map((p) => ({ x: p[1]!, z: p[3]!, w: 0.6, d: 0.6, y0: p[2]!, h: p[2]! + 3, rotY: 0 }))]
// the lake in the cover map: low boxes (to 0.8 m: under every eye line, so they never block a view) over each 4 m band's water runs, so the
// server's free-spot search (solidAt: h > 0.3) never puts the Synth, a drop, a trap or a portal in the water
for (let r = 0; r < NC; r += 2) {
  const wetAt = (qq: number) => kind[r * NC + qq] === K.Water || (r + 1 < NC && kind[(r + 1) * NC + qq] === K.Water)
  let q = 0
  while (q < NC) {
    if (!wetAt(q)) { q++; continue }
    let e = q
    while (e < NC && wetAt(e)) e++
    coverBoxes.push({ x: +(((q + e) * CELL) / 2 - HALF).toFixed(2), z: +((r + 1) * CELL - HALF).toFixed(2), w: (e - q) * CELL, d: 2 * CELL, y0: 0, h: 0.8, rotY: 0 }) // c34: 0.35 m over the water (0.45): the bed rises to 0.4 near the shore
    q = e
  }
}
// c34: the height grid for the server (game-server cover.ts groundAt): every server-chosen spot stands on the ground, solidAt measures from it
const coverGround = { cell: CELL, n: NC, y: Array.from(TER.h, (v) => +v.toFixed(2)) }
fs.writeFileSync('world-cover.json', JSON.stringify({ v: 1, half: HALF, boxes: coverBoxes, ground: coverGround }) + '\n')

// the lake as a 4 m mask (a cell is wet when any of its 2 m cells is water): the Halo's blast never plans a landing in it (src/landing.ts)
const WET_M = 4, WN = F / WET_M, wetRows: string[] = []
for (let r = 0; r < WN; r++) {
  let row = ''
  for (let q = 0; q < WN; q += 4) {
    let nib = 0
    for (let b = 0; b < 4; b++) { let wet = 0; for (let a = 0; a < 2; a++) for (let c = 0; c < 2; c++) if (kind[(r * 2 + a) * NC + (q + b) * 2 + c] === K.Water) wet = 1; nib |= wet << b }
    row += nib.toString(16)
  }
  wetRows.push(row)
}
// the pack models over 300 KB: their big embedded textures re-encoded smaller (Desk, 27 Nov; tools/shrink.ts, needs ffmpeg on the PATH)
const shrunk: string[] = []
{
  const walk = (d: string): string[] => fs.readdirSync(d).flatMap((f) => { const p = path.join(d, f); return fs.statSync(p).isDirectory() ? walk(p) : p.endsWith('.glb') ? [p] : [] })
  for (const f of walk('models/p')) if (fs.statSync(f).size > 300_000) { const r = shrinkGlb(f); shrunk.push(`${path.basename(f)} ${(r.before / 1024).toFixed(0)} -> ${(r.after / 1024).toFixed(0)} KB`) }
}
// the small models for light culling: the street layer and the district dressing (never the buildings, walls, stairs, terrain or the plaza
// landmarks: Temple, Archway of Kindness, Fountain of Broken Dreams, Stone Archway, Street Entry, Pavilion)
const CULL_NAMES = new Set(['poplarG', 'lampT', 'lampC', 'sycamore', 'palm', 'trash', 'genesis_city:rounded_pergola', 'genesis_city:fair_kiosk', 'genesis_city:rectangular_canopy',
  'year_of_the_pig:red_round_gauze_lantern', 'year_of_the_pig:stone_lamp_post', 'year_of_the_pig:imperial_guardian_lion_statue', 'western:fence_wood_v1_entry', 'western:deck_6m_v05', 'cyberpunk:street_light'])
const cullIdx = names.map((n, i) => (CULL_NAMES.has(n) ? i : -1)).filter((i) => i >= 0)
const out = `// GENERATED by tools/city-gen.ts from data/map4-inner-lake-layout.json: do not edit by hand. c34 Map 4 "Inner Lake".
export const CITY_HALF = ${HALF}
export const GROUND = ${GROUND}
export const MODELS = ${JSON.stringify(names.map(modelPath))}
export const STOREY = ${STOREY}
/** [0, scene x, y, z, sx, sy, sz, rotY]: the buildings' HIDDEN colliders (floors, walls, shells); every visible piece is a pack model in PROPS */
export const BOXES: number[][] = ${JSON.stringify(B.boxes)}
/** the water's surface (scene y); the lake bed is the terrain at y 0 */
export const WATER_Y = ${WATER_Y}
/** c34 light culling (Desk's pool doc s.1.5): the small street and dressing models the scene hides beyond CULL_M from the player */
export const CULL: number[] = ${JSON.stringify(cullIdx)}
export const CULL_M = 120
export const LAKE = ${JSON.stringify(lake)}
/** [model, scene x, y, scene z, rotY, scale x, y, z] */
export const PROPS: number[][] = ${JSON.stringify(props)}
/** the lake mask: WET[row][col] for 4 m cells from the World's south-west corner (row = north), one hex digit = 4 cells (bit 0 = the westmost) */
export const WET_M = ${WET_M}
export const WET: string[] = ${JSON.stringify(wetRows)}
export const SPAWN = ${JSON.stringify(spawn)}
`
fs.writeFileSync('src/citydata.ts', out)
fs.writeFileSync('tools/out/map4-preview.png', png(PV, PV, prev))
// the spawn's height in scene.json (the x / z ranges stay as set there)
{
  const sj = JSON.parse(fs.readFileSync('scene.json', 'utf8'))
  const sp0 = sj.spawnPoints[0]
  const sy = +(spawn.y + 0.1).toFixed(2)
  sp0.position.y = Array.isArray(sp0.position.x) ? [sy, sy] : sy // a range when x / z are ranges (the schema's oneOf)
  if (sp0.cameraTarget) sp0.cameraTarget.y = +(spawn.y + 2).toFixed(2)
  fs.writeFileSync('scene.json', JSON.stringify(sj, null, 2) + '\n')
}
console.log(`terrain: ${lakeCells} lake cells lowered to the bed; ${padCells} cells flattened to their building's pad; ${TILES * TILES} tiles, ${terrainVerts} vertices, ${(terrainBytes / 1048576).toFixed(1)} MB; heights ${Math.min(...TER.h).toFixed(1)}..${Math.max(...TER.h).toFixed(1)} m; steps ${steps.length}; walls ${TT.walls}; district props ${dressed}; crossings ${TT.crossRamps} ramps, ${TT.crossStairs} stairs, ${TT.unplaced} unplaced; access ${TT.accessRamps} ramps or stairs, ${TT.accessLevel} level`)
console.log(`shrunk: ${shrunk.join('; ') || 'none'}`)
console.log(`ground: ${TILES * TILES} textures, ${(bytes / 1024).toFixed(0)} KB; buildings ${blist.length}: ${B.boxes.length} hidden colliders, ${B.glbs.length} pack models${MERGE ? ` (merge pass: ${mergedFrom} pieces into ${merged} building meshes)` : ''}; cover ${coverBoxes.length}; props ${props.length} (park trees ${parkTrees}, benches ${benches}); spawn ${JSON.stringify(spawn)}; citydata ${(out.length / 1024).toFixed(0)} KB`)
