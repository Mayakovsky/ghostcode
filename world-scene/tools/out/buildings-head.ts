// c34 Map 4: the buildings, from the layout JSON's `buildings` (used by tools/city-gen.ts). Every building one sees is made of PACK MODELS
// (Desk, 27 Nov: "buildings must be pack models, not boxes; boxes only as hidden colliders"), per the brief's s.3 recipes:
//   pig      Fantasy stone wall rows (4 x 4 m a panel: plain, window, stained glass), a Fantasy Tower Roof on top
//   hyb, gen tall: Cyberpunk High Buildings 1/3 side by side along the long side, High Building 2 or Factory Building 2 on small squares
//   hyb low  Sci-Fi hallway levels (a hallway module a storey, closed doors on its open ends); 1-2 storeys a Western house
//   gen low  the Genesis Small Street Theater on long small plots, otherwise Fantasy wall rows; a Gallery floor as the flat roof
//   west     a Western house (2 storeys); taller: Sci-Fi hallway levels under it (tall: an Enclosed Hall Junction base and a Spaceship
//            Platform under the house)
//   interior (any district): Fantasy wall rows with a doorway gap, a Gallery floor tile per storey round the stair hole, Gallery stairs
// Out, pure data:
//   boxes  [0, scene x, y, z, sx, sy, sz, rotY]  HIDDEN colliders (the walkable floors, the walls, the shells); never drawn
//   glbs   [model, scene x, y, z, rotY, scale x, scale y, scale z]  every visible piece (the packs' own colliders too)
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

export type District = 'west' | 'gen' | 'hyb' | 'pig'
export interface Building { centre_m: [number, number]; width_m: number; depth_m: number; rotation_deg: number; storeys: number; interior: boolean; exterior_stairs: boolean; stairs_side: 'n' | 's' | 'e' | 'w' | null; district: District }
/** a pack model: its index in MODELS and its glTF bounds */
export interface Mod { i: number; bb: Box3 }
export type Resolve = (pack: string, asset: string) => Mod

export function makeBuildings(list: Building[], half: number, ground: number, models: { stair: number; fire: number }, res: Resolve) {
  const boxes: number[][] = [], glbs: number[][] = [], cover: { x: number; z: number; w: number; d: number; y0: number; h: number; rotY: number }[] = []
  const r2 = (v: number) => +v.toFixed(2), r3 = (v: number) => +v.toFixed(3)
  const M = {
    wall: res('fantasy', 'stone_brick_wall'), wallWin: res('fantasy', 'stone_brick_wall_with_window_frame'), wallGlass: res('fantasy', 'stone_brick_window_with_stained_glass'),
    towerRoof: res('fantasy', 'tower_roof'),
    hb1: res('cyberpunk', 'high_building_1'), hb2: res('cyberpunk', 'high_building_2'), hb3: res('cyberpunk', 'high_building_3'), factory: res('cyberpunk', 'factory_building_2'),
    houses: ['house_5_m_blue', 'house_6_m_brown', 'house_7_m_gray', 'house_8_m_green', 'house_7_m_yellow', 'house_6_m_yellow', 'house_5_m_green', 'house_8_m_brown'].map((a) => res('western', a)),
    hall: [res('sci-fi', 'component_hallway'), res('sci-fi', 'short_hallway')], hallDoor: res('sci-fi', 'hallway_door_closed'),
    junction: res('sci-fi', 'enclosed_hall_junction'), platform: res('sci-fi', 'spaceship_platform'),
    theater: res('genesis_city', 'small_street_theater'),
    floor: { west: res('gallery', 'floor_wood'), gen: res('gallery', 'floor_concrete'), hyb: res('gallery', 'floor_concrete'), pig: res('gallery', 'floor_stone') } as Record<District, Mod>
  }

  list.forEach((b, bi) => {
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
      const bb = m.bb
      const mx0 = GLTF_FLIP_X ? -bb.max[0] : bb.min[0], mx1 = GLTF_FLIP_X ? -bb.min[0] : bb.max[0]
      const mz0 = GLTF_FLIP_X ? bb.min[2] : -bb.max[2], mz1 = GLTF_FLIP_X ? bb.max[2] : -bb.min[2]
      const odd = Math.round(q / 90) % 2 !== 0
      const ex = odd ? lz1 - lz0 : lx1 - lx0, ez = odd ? lx1 - lx0 : lz1 - lz0
      if (ex < 0.05 || ez < 0.05) return
      const sx = ex / (mx1 - mx0), sz = ez / (mz1 - mz0), hy = bb.max[1] - bb.min[1], flat = hy < 0.1, sy = flat ? 1 : (y1 - y0) / hy
      const cxm = ((mx0 + mx1) / 2) * sx, czm = ((mz0 + mz1) / 2) * sz, qr = (q * Math.PI) / 180
      const rx = cxm * Math.cos(qr) + czm * Math.sin(qr), rz = -cxm * Math.sin(qr) + czm * Math.cos(qr)
      const p = at((lx0 + lx1) / 2 - rx, (lz0 + lz1) / 2 - rz)
      glbs.push([m.i, r2(p.x), r2(ground + (flat ? y1 - bb.max[1] : y0 - bb.min[1] * sy)), r2(p.z), r2(rotY + q), r3(sx), r3(sy), r3(sz)])
    }
    const hx = W / 2, hz = D / 2
    /** a row of Fantasy wall panels (about 4 m each) along a wall: alongX = an n/s wall at lz = f, else an e/w wall at lx = f */
    const panelRow = (alongX: boolean, f: number, u0: number, u1: number, y0: number, y1: number, k: number) => {
      const len = u1 - u0
      if (len < 0.1) return
      const np = Math.max(1, Math.round(len / 4)), pw = len / np
      for (let j = 0; j < np; j++) {
        const h = hash(k * 31 + j), a = u0 + j * pw, z = a + pw
        const m = y0 < 0.5 ? (h < 0.6 ? M.wall : M.wallWin) : b.district === 'pig' ? (h < 0.35 ? M.wallGlass : h < 0.8 ? M.wallWin : M.wall) : (h < 0.75 ? M.wallWin : M.wall)
        if (alongX) vis(m, a, z, y0, y1, f - T / 2, f + T / 2, 0)
        else vis(m, f - T / 2, f + T / 2, y0, y1, a, z, 90)
      }
    }
    /** the four walls as panel rows, every storey (no doorway): n/s rows the full width, e/w rows between them */
    const shellRows = () => {
      for (let k = 0; k < n; k++) for (const side of ['n', 's', 'e', 'w'] as const) {
        const alongX = side === 'n' || side === 's', len = alongX ? W : D - 2 * T
        const f = side === 'n' ? hz - T / 2 : side === 's' ? -hz + T / 2 : side === 'e' ? hx - T / 2 : -hx + T / 2
        panelRow(alongX, f, -len / 2, len / 2, k * H, (k + 1) * H, k * 4 + ['n', 's', 'e', 'w'].indexOf(side))
      }
    }
    const flatRoof = () => vis(M.floor[b.district], -hx, hx, top, top + SLAB, -hz, hz, 0)
    const longX = W >= D
    /** a Sci-Fi hallway level: the module along the long side, a closed hallway door on each open end */
    const hallLevel = (y0: number, k: number) => {
      const m = M.hall[Math.floor(hash(500 + k) * M.hall.length)]!
      if (longX) { vis(m, -hx, hx, y0, y0 + H, -hz, hz, 90); vis(M.hallDoor, -hx, -hx + 0.2, y0, y0 + H, -hz, hz, 90); vis(M.hallDoor, hx - 0.2, hx, y0, y0 + H, -hz, hz, 90) }
      else { vis(m, -hx, hx, y0, y0 + H, -hz, hz, 0); vis(M.hallDoor, -hx, hx, y0, y0 + H, -hz, -hz + 0.2, 0); vis(M.hallDoor, -hx, hx, y0, y0 + H, hz - 0.2, hz, 0) }
    }
    /** a Western house (its depth along the long side) filling y0..y1 */
    const house = (y0: number, y1: number) => {
      const m = M.houses[Math.floor(hash(900) * M.houses.length)]!
      vis(m, -hx, hx, y0, y1, -hz, hz, longX ? 90 : 0)
    }

    if (!b.interior) {
      // the hidden shell, then the district's recipe
      box(0, -hx, hx, 0, top, -hz, hz)
      const tall = n >= 5, ratio = Math.max(W, D) / Math.min(W, D)
      if (b.district === 'pig') {
        shellRows()
        vis(M.towerRoof, -hx - 0.3, hx + 0.3, top, top + Math.min(W, D) * (tall ? 0.8 : 0.6), -hz - 0.3, hz + 0.3, 0)
      } else if (tall && (b.district === 'hyb' || b.district === 'gen')) {
        if (ratio < 1.4 && Math.max(W, D) <= 10) vis(hash(7) < 0.5 ? M.hb2 : M.factory, -hx, hx, 0, top, -hz, hz, 0)
        else {
          // High Buildings 1 / 3 side by side: their long side (glTF z) along the footprint's long side
          const short = Math.min(W, D), k = Math.max(1, Math.round(short / 5.5)), w = short / k
          for (let j = 0; j < k; j++) {
            const m = hash(20 + j) < 0.5 ? M.hb1 : M.hb3, a = -short / 2 + j * w
            if (longX) vis(m, -hx, hx, 0, top, a, a + w, 90)
            else vis(m, a, a + w, 0, top, -hz, hz, 0)
          }
        }
      } else if (b.district === 'west') {
        if (tall) {
          vis(M.junction, -hx, hx, 0, H, -hz, hz, 0)
          for (let k = 1; k < n - 2; k++) hallLevel(k * H, k)
          vis(M.platform, -hx - 0.5, hx + 0.5, (n - 2) * H - 0.5, (n - 2) * H, -hz - 0.5, hz + 0.5, 0)
          house((n - 2) * H, top)
        } else if (n <= 2) house(0, Math.max(top, 5))
        else { for (let k = 0; k < n - 2; k++) hallLevel(k * H, k); house((n - 2) * H, top) }
      } else if (b.district === 'hyb') {
        if (n <= 2 && hash(3) < 0.5) house(0, Math.max(top, 5))
        else { for (let k = 0; k < n; k++) hallLevel(k * H, k); flatRoof() }
      } else {
        // gen low: the Street Theater on a long small plot, otherwise Fantasy wall rows with a flat roof
        if (n <= 2 && ratio >= 1.3 && Math.min(W, D) >= 3.5) vis(M.theater, -hx, hx, 0, Math.max(top, 5), -hz, hz, longX ? 90 : 0)
        else { shellRows(); flatRoof() }
      }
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
          panelRow(alongX, f, a0, g0, 0, H, si * 2); panelRow(alongX, f, g1, -a0, 0, H, si * 2 + 1)
          // over the doorway: a plain panel squeezed into the lintel
          if (alongX) vis(M.wall, g0, g1, DOOR_H, H, f - T / 2, f + T / 2, 0)
          else vis(M.wall, f - T / 2, f + T / 2, DOOR_H, H, g0, g1, 90)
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
      const fl = M.floor[b.district]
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
      glbs.push([model, r2(ox), r2(y), r2(oz), r2((psi * 180) / Math.PI), 1, r2(sy), 1])
    }

    // exterior stairs: fire-escape units chained up the side to the roof, set against the wall's middle
    if (b.exterior_stairs && b.stairs_side) {
      const side = b.stairs_side
      const out = side === 'n' ? { lx: 0, lz: hz } : side === 's' ? { lx: 0, lz: -hz } : side === 'e' ? { lx: hx, lz: 0 } : { lx: -hx, lz: 0 }
      const p = at(out.lx, out.lz), o2 = at(out.lx * 2, out.lz * 2), away = { x: o2.x - p.x, z: o2.z - p.z } // outward from the wall
      for (let k = 0; k < n; k++) placeAway(models.fire, p, away, ground + k * H, H / 5.17, FIRE_LAT)
      const q = at(out.lx + (side === 'e' ? 2.1 : side === 'w' ? -2.1 : 0), out.lz + (side === 'n' ? 2.1 : side === 's' ? -2.1 : 0))
      const along = side === 'n' || side === 's'
      cover.push({ x: r2(q.x), z: r2(q.z), w: along ? 4 : 4.2, d: along ? 4.2 : 4, y0: ground, h: r2(ground + top), rotY: r2(rotY) })
    }
  })
  return { boxes, glbs, cover }
}

