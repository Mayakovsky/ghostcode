// c32 (Forces, World run 26 Nov: "it needs a sense of its surrounding architecture"): the cover map of a World arena, for the Synth brain.
// The World scene's standing cover (blocks, walls, platform pillars) as rotated boxes on the ground, from world-scene/tools/export-cover.ts.
// Pure functions, unit-tested. Without a cover map (Genesis) nothing here is used and the brain behaves as before.
import fs from 'node:fs'

// centre, size along the box's own x / z, top height, yaw (degrees); y0: the bottom (0 when left out: standing on the ground). c33: the town's
// floors, roofs and upper walls have a bottom above the ground, so a view can pass under or over them
export interface CoverBox { x: number; z: number; w: number; d: number; h: number; rotY: number; y0?: number }
// c34: an optional height grid (a World with terraces): cell metres, n x n cells from the south-west corner (-half, -half), row r = north, y in scene
// metres. Without it the ground is y 0 everywhere (the flat Worlds before c34)
export interface CoverGround { cell: number; n: number; y: number[] }
export interface CoverMap { half: number; boxes: CoverBox[]; ground?: CoverGround }

/** the ground's height at a point: the height grid, bilinear between cells within 1 m of each other (a terrace step stays sharp); 0 without a grid */
export function groundAt(map: CoverMap, p: { x: number; z: number }): number {
  const g = map.ground
  if (!g) return 0
  const fx = (p.x + map.half) / g.cell - 0.5, fz = (p.z + map.half) / g.cell - 0.5
  const q0 = Math.floor(fx), r0 = Math.floor(fz), cq = Math.max(0, Math.min(g.n - 1, Math.round(fx))), cr = Math.max(0, Math.min(g.n - 1, Math.round(fz)))
  const at = (q: number, r: number) => g.y[Math.max(0, Math.min(g.n - 1, r)) * g.n + Math.max(0, Math.min(g.n - 1, q))]!
  const own = at(cq, cr) // the cell the point is in
  const u = fx - q0, v = fz - r0
  let s = 0, w = 0
  for (const [q, r, k] of [[q0, r0, (1 - u) * (1 - v)], [q0 + 1, r0, u * (1 - v)], [q0, r0 + 1, (1 - u) * v], [q0 + 1, r0 + 1, u * v]] as const) {
    const h = at(q, r)
    if (Math.abs(h - own) <= 1) { s += h * k; w += k }
  }
  return w > 0 ? s / w : own
}
type P = { x: number; y?: number; z: number }

/** a point in the box's own frame (the scene's yaw: local +x = (cos, -sin), local +z = (sin, cos)) */
function toLocal(b: CoverBox, p: { x: number; z: number }) {
  const r = (b.rotY * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r)
  const dx = p.x - b.x, dz = p.z - b.z
  return { x: dx * c - dz * s, z: dx * s + dz * c }
}

/** the part of the segment a-b (as t from 0 to 1) inside the box's footprint grown by `pad` metres, or null */
export function segmentSpan(b: CoverBox, a: { x: number; z: number }, c: { x: number; z: number }, pad = 0): [number, number] | null {
  const p = toLocal(b, a), q = toLocal(b, c)
  const hx = b.w / 2 + pad, hz = b.d / 2 + pad
  let t0 = 0, t1 = 1
  const dx = q.x - p.x, dz = q.z - p.z
  for (const [d, lo, hi] of [[dx, -hx - p.x, hx - p.x], [dz, -hz - p.z, hz - p.z]] as const) {
    if (Math.abs(d) < 1e-9) { if (lo > 0 || hi < 0) return null; continue }
    let u = lo / d, v = hi / d
    if (u > v) [u, v] = [v, u]
    t0 = Math.max(t0, u); t1 = Math.min(t1, v)
    if (t0 > t1) return null
  }
  return [t0, t1]
}

/** does the segment a-b cross the box's footprint (grown by `pad` metres)? */
export function segmentHitsBox(b: CoverBox, a: { x: number; z: number }, c: { x: number; z: number }, pad = 0): boolean {
  return segmentSpan(b, a, c, pad) !== null
}

export function insideBox(b: CoverBox, p: { x: number; z: number }, pad = 0): boolean {
  const l = toLocal(b, p)
  return Math.abs(l.x) <= b.w / 2 + pad && Math.abs(l.z) <= b.d / 2 + pad
}

/** is the line of sight from `viewer` to `target` blocked by cover? The line runs eye to eye (feet y plus 1.5 m) and a box blocks it when the
 *  line passes through the box's height range (y0..h) where it crosses the box's footprint. A box either one stands in or on (inside its
 *  footprint, feet within its height range) does not count: their own doorway, the floor or roof under them. */
export function lineBlocked(map: CoverMap, viewer: P, target: P): boolean {
  const vy = viewer.y ?? groundAt(map, viewer), ty = target.y ?? groundAt(map, target) // c34: a point without a height stands on the ground
  const ev = vy + 1.5, et = ty + 1.5
  const minX = Math.min(viewer.x, target.x), maxX = Math.max(viewer.x, target.x), minZ = Math.min(viewer.z, target.z), maxZ = Math.max(viewer.z, target.z)
  const own = (b: CoverBox, p: P, y: number) => insideBox(b, p, 0.3) && y >= (b.y0 ?? 0) - 0.5 && y <= b.h + 0.5
  for (const b of map.boxes) {
    const r = (b.w + b.d) / 2 // a cheap bound before the exact test
    if (b.x + r < minX || b.x - r > maxX || b.z + r < minZ || b.z - r > maxZ) continue
    if (b.h < Math.min(ev, et)) continue
    if ((b.y0 ?? 0) > Math.max(ev, et)) continue
    const span = segmentSpan(b, viewer, target)
    if (!span) continue
    const y0 = ev + (et - ev) * span[0], y1 = ev + (et - ev) * span[1]
    if (Math.max(y0, y1) < (b.y0 ?? 0) || Math.min(y0, y1) > b.h) continue
    if (own(b, viewer, vy) || own(b, target, ty)) continue
    return true
  }
  return false
}

/** metres from the point to the nearest box face (0 inside); only boxes beside a standing avatar there (overlapping feet to feet + 2 m)
 *  count, so the floor under it or a roof above it does not; Infinity with no boxes */
export function nearestCover(map: CoverMap, p: P): number {
  let best = Infinity
  const y = p.y ?? groundAt(map, p)
  for (const b of map.boxes) {
    if (b.h <= y + 0.3 || (b.y0 ?? 0) >= y + 2) continue
    const l = toLocal(b, p)
    const ex = Math.max(0, Math.abs(l.x) - b.w / 2), ez = Math.max(0, Math.abs(l.z) - b.d / 2)
    best = Math.min(best, Math.hypot(ex, ez))
  }
  return best
}

/** is there something solid at ground level here (a wall, a stair, a terrace)? A spot the server places the Synth or a pickup on must not be.
 *  c34: "ground level" is the height grid's ground at the point when the map has one */
export function solidAt(map: CoverMap, p: { x: number; z: number }, pad = 0.6): boolean {
  const g = groundAt(map, p) // c34: measured from the ground there (terraces), not from y 0
  return map.boxes.some((b) => (b.y0 ?? 0) < g + 1.8 && b.h > g + 0.3 && insideBox(b, p, pad))
}

/** the nearest spot to p that is not solid at ground level and stays inside the World (p itself when it is free) */
export function freeSpot(map: CoverMap, p: { x: number; z: number }, maxR = 16): { x: number; z: number } {
  if (!solidAt(map, p)) return p
  const lim = map.half - 3
  for (let r = 1.5; r <= maxR; r += 1.5) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2
      const q = { x: Math.max(-lim, Math.min(lim, p.x + Math.cos(a) * r)), z: Math.max(-lim, Math.min(lim, p.z + Math.sin(a) * r)) }
      if (!solidAt(map, q)) return q
    }
  }
  return p
}

/** metres to the World's edge */
export function edgeRoom(map: CoverMap, p: { x: number; z: number }): number {
  return Math.min(map.half - Math.abs(p.x), map.half - Math.abs(p.z))
}

export interface CoverCfg { coverWeight: number; coverHugWeight: number; coverHugMetres: number; edgeWeight: number; edgeMetres: number }
/** the cover terms of a hiding spot's score: hidden from the chaser, tucked against cover, away from the edge (a corner is a trap) */
export function coverTerms(map: CoverMap, spot: P, chaser: P, cfg: CoverCfg): { score: number; hidden: boolean } {
  const hidden = lineBlocked(map, chaser, spot)
  const hug = Math.max(0, 1 - nearestCover(map, spot) / Math.max(0.1, cfg.coverHugMetres))
  const edge = Math.max(0, 1 - edgeRoom(map, spot) / Math.max(0.1, cfg.edgeMetres))
  return { score: (hidden ? cfg.coverWeight : 0) + hug * cfg.coverHugWeight - edge * cfg.edgeWeight, hidden }
}

export function loadCover(file: string | undefined): CoverMap | null {
  if (!file) return null
  try {
    const j = JSON.parse(fs.readFileSync(file, 'utf8'))
    const boxes = (Array.isArray(j.boxes) ? j.boxes : []).filter((b: any) => ['x', 'z', 'w', 'd', 'h', 'rotY'].every((k) => typeof b?.[k] === 'number' && Number.isFinite(b[k])) && (b.y0 === undefined || (typeof b.y0 === 'number' && Number.isFinite(b.y0))))
    if (!(typeof j.half === 'number' && j.half > 0) || !boxes.length) return null
    const g = j.ground // c34: the optional height grid; a malformed one is dropped (flat ground), never half-used
    const ground = g && typeof g.cell === 'number' && g.cell > 0 && Number.isInteger(g.n) && g.n > 0 && Array.isArray(g.y) && g.y.length === g.n * g.n && g.y.every((v: unknown) => typeof v === 'number' && Number.isFinite(v)) ? { cell: g.cell, n: g.n, y: g.y } : undefined
    return { half: j.half, boxes, ...(ground ? { ground } : {}) }
  } catch { return null }
}
