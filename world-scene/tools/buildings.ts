// c34 Map 4: the buildings, from the layout JSON's `buildings` (used by tools/city-gen.ts). Every building one sees is made of PACK MODELS from
// ONE structural pool for the whole city (Desk, GHOSTCODE-WORLD-STRUCTURAL-POOL.md; districts show only in the props city-gen places):
//   5-8 storeys: High Building 2 or Factory Building 2 on a small square plot, 1-3 High Building 1 slabs side by side, or Fantasy wall rows
//                (4 m a storey) under a Fantasy Tower Roof
//   1-4 storeys: a Western house (2 storeys), a house on a Fantasy wall row (3), or Fantasy wall rows with a flat Gallery floor roof
//   interiors:   Fantasy wall rows with a Stone Brick Threshold doorway on two sides, a Gallery floor per storey, Gallery Stairs Full Height
//   outside stairs: Gallery Fire Escape units on towers, Gallery U-Shape stairs on low-rise
// Out, pure data:
//   boxes  [0, scene x, y, z, sx, sy, sz, rotY]  HIDDEN colliders (the walkable floors, the walls, the shells); never drawn
//   glbs   [model, scene x, y, z, rotY, scale x, scale y, scale z]  every visible piece (the packs' own colliders too); owner[i] = its building
//   cover  the Synth's cover boxes (scene x, z, w, d, y0, h, rotY)
import type { Box3 } from './glbbox.ts'

export const H = 4 // storey: the packs' module (Fantasy walls, Gallery stairs, Cyberpunk towers 20-28 m)
const T = 0.3 // wall thickness
const SLAB = 0.3
const DOOR_W = 2.2
const DOOR_H = 2.8
// how the explorer turns glTF (right-handed) into its own frame: true = it mirrors x (glTF -z stays -z), false = it mirrors z. Checked in the
// app with the Stage 2 block (see the c34 report). The Gallery stairs: "Full Height" spans glTF x 0..2, "Fire Escape" x -2..2.
const GLTF_FLIP_X = true
const STAIR_LAT = GLTF_FLIP_X ? -1 : 1 // the Full Height stair's across-centre on its local x
const FIRE_LAT = 0
const U_LAT = GLTF_FLIP_X ? -2 : 2 // the U-Shape stairs span glTF x 0..4

export type District = 'west' | 'gen' | 'hyb' | 'pig'
export interface Building { centre_m: [number, number]; width_m: number; depth_m: number; rotation_deg: number; storeys: number; interior: boolean; exterior_stairs: boolean; stairs_side: 'n' | 's' | 'e' | 'w' | null; district: District }
/** a pack model: its index in MODELS and its glTF bounds */
export interface Mod { i: number; bb: Box3 }
export type Resolve = (pack: string, asset: string) => Mod

/** groundOf(i): the scene y of building i's ground floor (c34 terraces: its pad) */
/** a pack model scaled to fill a box in a frame (centre cx, cz in the scene, yaw rotY, base y ground): the box is lx0..lx1 along the frame's
 *  local x, y0..y1 up from ground, lz0..lz1 along its local z; the model turned q (0/90/180/270) in the frame. A flat model (a floor tile)
 *  keeps its height and sits with its top at y1. Returns the prop [model, x, y, z, rotY, sx, sy, sz] or null when the box is too thin. */
export function fit(m: Mod, cx: number, cz: number, rotY: number, ground: number, lx0: number, lx1: number, y0: number, y1: number, lz0: number, lz1: number, q = 0): number[] | null {
  const r2 = (v: number) => +v.toFixed(2), r3 = (v: number) => +v.toFixed(3)
  const r = (rotY * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r)
  const at = (lx: number, lz: number) => ({ x: cx + lx * c + lz * s, z: cz - lx * s + lz * c })
  const bb = m.bb
  const mx0 = GLTF_FLIP_X ? -bb.max[0] : bb.min[0], mx1 = GLTF_FLIP_X ? -bb.min[0] : bb.max[0]
  const mz0 = GLTF_FLIP_X ? bb.min[2] : -bb.max[2], mz1 = GLTF_FLIP_X ? bb.max[2] : -bb.min[2]
  const odd = Math.round(q / 90) % 2 !== 0
  const ex = odd ? lz1 - lz0 : lx1 - lx0, ez = odd ? lx1 - lx0 : lz1 - lz0
  if (ex < 0.05 || ez < 0.05) return null
  const sx = ex / (mx1 - mx0), sz = ez / (mz1 - mz0), hy = bb.max[1] - bb.min[1], flat = hy < 0.1, sy = flat ? 1 : (y1 - y0) / hy
  const cxm = ((mx0 + mx1) / 2) * sx, czm = ((mz0 + mz1) / 2) * sz, qr = (q * Math.PI) / 180
  const rx = cxm * Math.cos(qr) + czm * Math.sin(qr), rz = -cxm * Math.sin(qr) + czm * Math.cos(qr)
  const p = at((lx0 + lx1) / 2 - rx, (lz0 + lz1) / 2 - rz)
  return [m.i, r2(p.x), r2(ground + (flat ? y1 - bb.max[1] : y0 - bb.min[1] * sy)), r2(p.z), r2(rotY + q), r3(sx), r3(sy), r3(sz)]
}

export function makeBuildings(list: Building[], half: number, groundOf: (i: number) => number, models: { stair: number; fire: number; ushape: number }, res: Resolve) {
  const boxes: number[][] = [], glbs: number[][] = [], owner: number[] = [], cover: { x: number; z: number; w: number; d: number; y0: number; h: number; rotY: number }[] = []
  const r2 = (v: number) => +v.toFixed(2), r3 = (v: number) => +v.toFixed(3)
  // the structural pool (Desk, GHOSTCODE-WORLD-STRUCTURAL-POOL.md s.2): only these models, everywhere
  const M = {
    wall: res('fantasy', 'stone_brick_wall'), wallWin: res('fantasy', 'stone_brick_wall_with_window_frame'), wallGlass: res('fantasy', 'stone_brick_window_with_stained_glass'),
    threshold: res('fantasy', 'stone_brick_threshold'), towerRoof: res('fantasy', 'tower_roof'),
    hb1: res('cyberpunk', 'high_building_1'), hb2: res('cyberpunk', 'high_building_2'), factory: res('cyberpunk', 'factory_building_2'),
    houses: ['house_5_m_brown', 'house_6_m_blue', 'house_7_m_gray', 'house_8_m_green'].map((a) => res('western', a)),
    floor: res('gallery', 'floor_concrete')
  }

  list.forEach((b, bi) => {
    const ground = groundOf(bi)
    const n = Math.max(1, b.storeys), top = n * H, W = b.width_m, D = b.depth_m
    const cx = b.centre_m[0] - half, cz = b.centre_m[1] - half
    const rotY = -b.rotation_deg, r = (rotY * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r)
    // building-local (lx along the width, lz along the depth) to scene: local +x = (cos, -sin), local +z = (sin, cos)
    const at = (lx: number, lz: number) => ({ x: cx + lx * c + lz * s, z: cz - lx * s + lz * c })
    const hash = (k: number) => { let h = (bi * 73856093) ^ (k * 19349663); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
    /** a hidden collider (and a cover box) */
    const box = (_m: number, lx0: number, lx1: number, y0: number, y1: number, lz0: number, lz1: number, coverIt = true) => {
      const sx = Math.abs(lx1 - lx0), sy = y1 - y0, sz = Math.abs(lz1 - lz0)
      if (sx < 0.02 || sy < 0.02 || sz < 0.02) return
      const p = at((lx0 + lx1) / 2, (lz0 + lz1) / 2)
      boxes.push([0, r2(p.x), r2(ground + (y0 + y1) / 2), r2(p.z), r2(sx), r2(sy), r2(sz), r2(rotY)])
      if (coverIt) cover.push({ x: r2(p.x), z: r2(p.z), w: r2(sx), d: r2(sz), y0: r2(ground + y0), h: r2(ground + y1), rotY: r2(rotY) })
    }
    /** a pack model scaled to fill a building-local box, turned q (0/90/180/270) in the building; a flat model (a floor tile) keeps its height and sits with its top at y1 */
    const vis = (m: Mod, lx0: number, lx1: number, y0: number, y1: number, lz0: number, lz1: number, q = 0) => {
      const g = fit(m, cx, cz, rotY, ground, lx0, lx1, y0, y1, lz0, lz1, q)
      if (g) { owner.push(bi); glbs.push(g) }
    }
    const hx = W / 2, hz = D / 2
    /** a row of Fantasy wall panels (about 4 m each) along a wall: alongX = an n/s wall at lz = f, else an e/w wall at lx = f */
    const panelRow = (alongX: boolean, f: number, u0: number, u1: number, y0: number, y1: number, k: number) => {
      const len = u1 - u0
      if (len < 0.1) return
      const np = Math.max(1, Math.round(len / 4)), pw = len / np
      for (let j = 0; j < np; j++) {
        const h = hash(k * 31 + j), a = u0 + j * pw, z = a + pw
        const m = y0 < 0.5 ? (h < 0.6 ? M.wall : M.wallWin) : h < 0.15 ? M.wallGlass : h < 0.75 ? M.wallWin : M.wall // one mix citywide
        if (alongX) vis(m, a, z, y0, y1, f - T / 2, f + T / 2, 0)
        else vis(m, f - T / 2, f + T / 2, y0, y1, a, z, 90)
      }
    }
    /** the four walls as panel rows, every storey (no doorway): n/s rows the full width, e/w rows between them */
    const shellRows = (rows = n) => {
      for (let k = 0; k < rows; k++) for (const side of ['n', 's', 'e', 'w'] as const) {
        const alongX = side === 'n' || side === 's', len = alongX ? W : D - 2 * T
        const f = side === 'n' ? hz - T / 2 : side === 's' ? -hz + T / 2 : side === 'e' ? hx - T / 2 : -hx + T / 2
        panelRow(alongX, f, -len / 2, len / 2, k * H, (k + 1) * H, k * 4 + ['n', 's', 'e', 'w'].indexOf(side))
      }
    }
    const flatRoof = () => vis(M.floor, -hx, hx, top, top + SLAB, -hz, hz, 0)
    const longX = W >= D
    /** a Western house (its depth along the long side) filling y0..y1 */
    const house = (y0: number, y1: number) => {
      const m = M.houses[Math.floor(hash(900) * M.houses.length)]!
      vis(m, -hx, hx, y0, y1, -hz, hz, longX ? 90 : 0)
    }

    if (!b.interior) {
      // the hidden shell, then a recipe from the ONE citywide structural pool (Desk, 27 Nov: districts show only in the props round the
      // buildings): picked by the building's size and storeys and a per-building draw, never by its district
      box(0, -hx, hx, 0, top, -hz, hz)
      const tall = n >= 5, ratio = Math.max(W, D) / Math.min(W, D), v = hash(77)
      if (tall) {
        // 5-8 storeys: a tower (High Building 2 or Factory Building 2 on a small square plot), 2-3 High Building 1 slabs side by side on a
        // wide one, or Fantasy wall rows stacked (4 m a storey) under a Tower Roof
        if (ratio < 1.4 && Math.max(W, D) <= 10 && v < 0.7) vis(hash(7) < 0.5 ? M.hb2 : M.factory, -hx, hx, 0, top, -hz, hz, 0)
        else if (v < 0.6) {
          const short = Math.min(W, D), k = Math.max(1, Math.min(3, Math.round(short / 5.5))), w = short / k
          for (let j = 0; j < k; j++) { const a = -short / 2 + j * w; if (longX) vis(M.hb1, -hx, hx, 0, top, a, a + w, 90); else vis(M.hb1, a, a + w, 0, top, -hz, hz, 0) }
        } else { shellRows(); vis(M.towerRoof, -hx - 0.3, hx + 0.3, top, top + Math.min(W, D) * 0.8, -hz - 0.3, hz + 0.3, 0) }
      } else if (n === 2 && v < 0.45) house(0, top) // a Western house (2 storeys)
      else if (n === 3 && v < 0.45) { shellRows(1); house(H, top) } // a house on a Fantasy wall row
      else { shellRows(); flatRoof() } // wall rows, 1-4 storeys
    } else {
      // walls: the doorways go in the two long sides (or all four when the building is near square), in the middle
      const doorSides = new Set<string>(longX ? ['n', 's'] : ['e', 'w'])
      if (Math.abs(W - D) < 2) { doorSides.add('e'); doorSides.add('w'); doorSides.add('n'); doorSides.add('s') }
      for (const side of ['n', 's', 'e', 'w'] as const) {
        const alongX = side === 'n' || side === 's'
        const len = alongX ? W : D - 2 * T // n/s walls run the full width; e/w walls fit between them
        const f = side === 'n' ? hz - T / 2 : side === 's' ? -hz + T / 2 : side === 'e' ? hx - T / 2 : -hx + T / 2
        const seg = (u0: number, u1: number, y0: number, y1: number) => {
          if (alongX) box(0, u0, u1, y0, y1, f - T / 2, f + T / 2)
          else box(0, f - T / 2, f + T / 2, y0, y1, u0, u1)
        }
        const si = ['n', 's', 'e', 'w'].indexOf(side), a0 = -len / 2
        if (doorSides.has(side) && len > DOOR_W + 0.6) {
          const g0 = -DOOR_W / 2, g1 = DOOR_W / 2
          seg(a0, g0, 0, top); seg(g1, -a0, 0, top); seg(g0, g1, DOOR_H, top)
          // the doorway: a Fantasy Stone Brick Threshold (a 4 m wall with its door opening) centred on the gap, wall panels either side
          const t0 = Math.max(a0, -2), t1 = Math.min(-a0, 2)
          panelRow(alongX, f, a0, t0, 0, H, si * 2); panelRow(alongX, f, t1, -a0, 0, H, si * 2 + 1)
          if (alongX) vis(M.threshold, t0, t1, 0, H, f - T / 2, f + T / 2, 0)
          else vis(M.threshold, f - T / 2, f + T / 2, 0, H, t0, t1, 90)
        } else { seg(a0, -a0, 0, top); panelRow(alongX, f, a0, -a0, 0, H, si * 2) }
        for (let k = 1; k < n; k++) panelRow(alongX, f, a0, -a0, k * H, (k + 1) * H, 10 + k * 4 + si)
      }
      box(0, -hx, hx, top - 0.02, top + SLAB, -hz, hz)
      flatRoof()
      // floors and stairs: the stair runs along the long axis; storey k's stair stands on floor k and climbs to floor k+1 through a hole
      const ix = hx - T, iz = hz - T // the inside half extents
      const L = longX ? ix : iz, S = longX ? iz : ix // half lengths along / across the stair
      const RUN = 4.2, SW = 2.0
      const sides = S * 2 >= 2 * SW + 0.4 ? 2 : 0 // room for two stair lanes side by side
      const ends = L * 2 >= 2 * RUN + 1.2 ? 2 : 0 // or room for two stairs end to end
      const canClimb = L * 2 >= RUN + 1.0 && S * 2 >= SW + 0.2 && (sides || ends || n === 2)
      const fl = M.floor
      /** a floor piece: hidden collider + a Gallery floor tile on top */
      const slab = (u0: number, u1: number, y: number, v0: number, v1: number) => {
        boxL(longX, box, 0, u0, u1, y - SLAB, y, v0, v1)
        boxL(longX, (_m, a0, a1, _y0, y1, c0, c1) => vis(fl, a0, a1, y1 - 0.05, y1, c0, c1, 0), 0, u0, u1, y - SLAB, y, v0, v1)
      }
      for (let k = 1; k < n; k++) {
        const y = k * H
        if (!canClimb) { slab(-L, L, y, -S, S); continue }
        // the stair from floor k-1 arrives at floor k: its hole is at the far end of its lane
        const lane = laneOf(k - 1, sides, ends, L, S, RUN, SW)
        const [hu0, hu1] = lane.holeU, [hv0, hv1] = lane.v
        slab(-L, L, y, -S, hv0)
        slab(-L, L, y, hv1, S)
        slab(-L, hu0, y, hv0, hv1)
        slab(hu1, L, y, hv0, hv1)
      }
      if (canClimb) for (let k = 0; k < n - 1; k++) {
        const lane = laneOf(k, sides, ends, L, S, RUN, SW)
        const footU = lane.dir > 0 ? lane.u0 : lane.u1, vMid = (lane.v[0] + lane.v[1]) / 2
        const foot = longX ? at(footU, vMid) : at(vMid, footU)
        const ahead = longX ? at(footU + lane.dir, vMid) : at(vMid, footU + lane.dir)
        placeAway(models.stair, foot, { x: ahead.x - foot.x, z: ahead.z - foot.z }, ground + k * H, 1, STAIR_LAT)
        const q = longX ? at((lane.u0 + lane.u1) / 2, vMid) : at(vMid, (lane.u0 + lane.u1) / 2)
        cover.push({ x: r2(q.x), z: r2(q.z), w: longX ? RUN : SW, d: longX ? SW : RUN, y0: r2(ground + k * H), h: r2(ground + (k + 0.5) * H), rotY: r2(rotY) })
      }
    }

    /** place a GLB whose glTF -z runs "away" (a stair's climb, a fire escape's landings) from `foot`, centred across on foot */
    function placeAway(model: number, foot: { x: number; z: number }, dir: { x: number; z: number }, y: number, sy: number, lat: number) {
      const l = Math.hypot(dir.x, dir.z) || 1, dx = dir.x / l, dz = dir.z / l
      const g = GLTF_FLIP_X ? -1 : 1 // the model's DCL axis that carries glTF -z: -z when the explorer mirrors x, +z when it mirrors z
      const psi = Math.atan2(g * dx, g * dz) // DCL yaw: local +z -> (sin, cos)
      const mx = { x: Math.cos(psi), z: -Math.sin(psi) } // the model's local +x in the scene
      const ox = foot.x - lat * mx.x, oz = foot.z - lat * mx.z // its across-centre sits at local x = lat
      owner.push(bi)
      glbs.push([model, r2(ox), r2(y), r2(oz), r2((psi * 180) / Math.PI), 1, r2(sy), 1])
    }

    // exterior stairs: fire-escape units chained up the side to the roof, set against the wall's middle
    if (b.exterior_stairs && b.stairs_side) {
      const side = b.stairs_side
      const out = side === 'n' ? { lx: 0, lz: hz } : side === 's' ? { lx: 0, lz: -hz } : side === 'e' ? { lx: hx, lz: 0 } : { lx: -hx, lz: 0 }
      const p = at(out.lx, out.lz), o2 = at(out.lx * 2, out.lz * 2), away = { x: o2.x - p.x, z: o2.z - p.z } // outward from the wall
      // towers (5+ storeys): Fire Escape units; low-rise: Gallery U-Shape stairs (4 m a unit, spanning glTF x 0..4)
      for (let k = 0; k < n; k++) { if (n >= 5) placeAway(models.fire, p, away, ground + k * H, H / 5.17, FIRE_LAT); else placeAway(models.ushape, p, away, ground + k * H, 1, U_LAT) }
      const q = at(out.lx + (side === 'e' ? 2.1 : side === 'w' ? -2.1 : 0), out.lz + (side === 'n' ? 2.1 : side === 's' ? -2.1 : 0))
      const along = side === 'n' || side === 's'
      cover.push({ x: r2(q.x), z: r2(q.z), w: along ? 4 : 4.2, d: along ? 4.2 : 4, y0: ground, h: r2(ground + top), rotY: r2(rotY) })
    }
  })
  return { boxes, glbs, owner, cover }
}

/** the stair lane for storey k: an along-range (u0..u1, climbing in dir), an across-range v, and the hole it arrives through */
function laneOf(k: number, sides: number, ends: number, L: number, S: number, RUN: number, SW: number) {
  if (sides) {
    // two lanes against the two long walls, both climbing the same way; alternate lanes
    const v: [number, number] = k % 2 === 0 ? [-S, -S + SW] : [S - SW, S]
    const u0 = -RUN / 2, u1 = RUN / 2
    return { u0, u1, dir: 1, v, holeU: [u1 - RUN + 0.3, u1 + 0.6] as [number, number] }
  }
  if (ends) {
    // one lane against a long wall; the stairs alternate ends and climb toward the middle
    const v: [number, number] = [-S, -S + SW]
    if (k % 2 === 0) return { u0: -L, u1: -L + RUN, dir: 1, v, holeU: [-L + 0.3, -L + RUN + 0.6] as [number, number] }
    return { u0: L - RUN, u1: L, dir: -1, v, holeU: [L - RUN - 0.6, L - 0.3] as [number, number] }
  }
  // a single lane (two-storey buildings): one stair
  const v: [number, number] = [-S, -S + SW]
  return { u0: -RUN / 2, u1: RUN / 2, dir: 1, v, holeU: [-RUN / 2 + 0.3, RUN / 2 + 0.6] as [number, number] }
}

/** a box given along-the-stair (u) and across (v) ranges, in the building's local frame */
function boxL(longX: boolean, box: (m: number, lx0: number, lx1: number, y0: number, y1: number, lz0: number, lz1: number) => void, m: number, u0: number, u1: number, y0: number, y1: number, v0: number, v1: number) {
  if (longX) box(m, u0, u1, y0, y1, v0, v1)
  else box(m, v0, v1, y0, y1, u0, u1)
}
