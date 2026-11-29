// Ghostcode World (hiddenforces.dcl.eth): the arena's static layout as plain data, with no SDK imports, so the scene (world.ts) and the
// game server (the Synth's cover map, made by tools/export-cover.ts) read the SAME pieces. Changing anything here changes the scene: run
// tools/export-cover.ts again and copy the result to the World server (EMANATE_COVER_FILE).
//
// c33 (Forces, 26 Nov): a section of a multi-storey town replaces the generated blocks. Two parallel main streets run north-south
// (x = -36..-26 and 26..36), with back alleys and cross streets between the blocks. Every building has three storeys with enterable
// interiors: doors on every street side, windows, an inside ramp from each floor to the next, and a partition wall to duck behind.
// Six outside stairs climb from an alley to the 2nd floor, the 3rd floor and a walled roof lookout. In the middle, a small sunken plaza
// steps up in terraces, like a kiva, to the 2nd floors of the buildings around it; it opens to the north and south through narrow passages.
// Everything is an axis-aligned box (ramps are tilted boxes) with a collider, so the Synth's route finder and cover map see the same town.

export const HALF = 96 // m: the World runs from -96 to 96 on x and z (12 x 12 parcels, base parcel 0,0)

export type PieceKind = 'floor' | 'rim' | 'street' | 'plaza' | 'wall' | 'slab' | 'roof' | 'ramp' | 'stair' | 'terrace' | 'rail' | 'glow'
export interface Piece {
  kind: PieceKind
  x: number; y: number; z: number // centre
  sx: number; sy: number; sz: number // full size
  rotY: number; rotX: number // degrees
  emissive: number
  tone: number // colour variant (buildings)
}

const H = 3.5 // storey height: floors at 0, 3.5, 7; the roof's top at 10.5
const STOREYS = 3
const T = 0.4 // wall thickness
const SLAB = 0.3
const WALL_TOP = STOREYS * H - SLAB // 10.2: the roof slab sits on the walls
const ROOF = STOREYS * H // 10.5
const DOOR: Opening = [0, 2.6]
const WIN: Opening = [1.0, 2.4]
const DOOR_W = 2.0, WIN_W = 1.6
const RAMP_RUN = 7.5 // m along the floor for one storey (about 25 degrees)
const RAMP_W = 1.6
const STEP_RISE = 0.25, STEP_RUN = 0.4, STEPS = Math.round(H / STEP_RISE) // 14 steps a storey
const STAIR_W = 1.6, LANDING = 2.0, TOP_LANDING = 1.5
const FLIGHT = STEPS * STEP_RUN // 5.6 m

type Opening = [number, number] // bottom and top above the storey's floor
type Side = 'n' | 's' | 'e' | 'w'
interface Col { c: number; w: number; open: (Opening | null)[] } // a column of openings at `c` along a side, one entry per storey
interface Stair { side: Side; s0: number; dir: 1 | -1 } // an outside stair along a side, starting at s0 (along the side) and climbing toward dir
interface RampDef { side: Side; storey: number; u0: number; u1: number }
interface BDef { x0: number; x1: number; z0: number; z1: number; tone: number; plaza?: Side; balcony?: Side[]; stair?: Stair; blind?: Side }

export function stairDoors(st: Stair) {
  return { d1: st.s0 + st.dir * (FLIGHT + LANDING / 2), d2: st.s0 + st.dir * (2 * (FLIGHT + LANDING) + 0 - LANDING / 2), roof: st.s0 + st.dir * (2 * (FLIGHT + LANDING) + FLIGHT + TOP_LANDING / 2), end: st.s0 + st.dir * (2 * (FLIGHT + LANDING) + FLIGHT + TOP_LANDING) }
}

export function layout(): Piece[] {
  const out: Piece[] = []
  const add = (kind: PieceKind, x: number, y: number, z: number, sx: number, sy: number, sz: number, rotY = 0, rotX = 0, emissive = 0, tone = 0) =>
    out.push({ kind, x, y, z, sx, sy, sz, rotY, rotX, emissive, tone })
  /** an axis-aligned box from its ranges (any order) */
  const box = (kind: PieceKind, xa: number, xb: number, ya: number, yb: number, za: number, zb: number, tone = 0, emissive = 0) => {
    const [x0, x1] = xa < xb ? [xa, xb] : [xb, xa], [y0, y1] = ya < yb ? [ya, yb] : [yb, ya], [z0, z1] = za < zb ? [za, zb] : [zb, za]
    if (x1 - x0 < 0.02 || y1 - y0 < 0.02 || z1 - z0 < 0.02) return
    add(kind, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, 0, 0, emissive, tone)
  }

  add('floor', 0, -0.25, 0, 2 * HALF, 0.5, 2 * HALF)
  // a low glowing rim on the edge: shows where the World ends (and stops a walk off the edge)
  for (const [x, z, sx, sz] of [[0, HALF, 2 * HALF, 0.6], [0, -HALF, 2 * HALF, 0.6], [HALF, 0, 0.6, 2 * HALF], [-HALF, 0, 0.6, 2 * HALF]] as const) add('rim', x, 0.6, z, sx, 1.2, sz, 0, 0, 1.2)
  // the two main streets (paved strips) and the plaza floor
  box('street', -36, -26, 0, 0.02, -HALF + 1, HALF - 1)
  box('street', 26, 36, 0, 0.02, -HALF + 1, HALF - 1)
  box('plaza', -8, 8, 0, 0.02, -8, 8)

  // ---- buildings ----
  const sideOf = (b: BDef, s: Side) => {
    // along: the axis the side runs along; a0..a1 its extent; f0..f1 the wall's thickness range; face: the outer face; out: outward sign
    if (s === 'n') return { along: 'x' as const, a0: b.x0, a1: b.x1, f0: b.z1 - T, f1: b.z1, face: b.z1, out: 1, in0: b.x0 + T, in1: b.x1 - T }
    if (s === 's') return { along: 'x' as const, a0: b.x0, a1: b.x1, f0: b.z0, f1: b.z0 + T, face: b.z0, out: -1, in0: b.x0 + T, in1: b.x1 - T }
    if (s === 'e') return { along: 'z' as const, a0: b.z0 + T, a1: b.z1 - T, f0: b.x1 - T, f1: b.x1, face: b.x1, out: 1, in0: b.z0 + T, in1: b.z1 - T }
    return { along: 'z' as const, a0: b.z0 + T, a1: b.z1 - T, f0: b.x0, f1: b.x0 + T, face: b.x0, out: -1, in0: b.z0 + T, in1: b.z1 - T }
  }
  /** a box given along-side and across-side ranges */
  const sbox = (kind: PieceKind, along: 'x' | 'z', u0: number, u1: number, y0: number, y1: number, f0: number, f1: number, tone = 0) =>
    along === 'x' ? box(kind, u0, u1, y0, y1, f0, f1, tone) : box(kind, f0, f1, y0, y1, u0, u1, tone)

  const building = (b: BDef) => {
    const tone = b.tone
    const alongX = b.x1 - b.x0 >= b.z1 - b.z0
    // the ramps run along the long sides, or along the sides across from an outside stair
    const rampOnX = b.stair ? sideOf(b, b.stair.side).along === 'z' : alongX
    const r1: Side = rampOnX ? 's' : 'w', r2: Side = rampOnX ? 'n' : 'e'
    const ri = sideOf(b, r1) // interior extent along the ramp sides
    const ramp1: RampDef = { side: r1, storey: 0, u0: ri.in0, u1: ri.in0 + 0.6 + RAMP_RUN + 0.4 }
    const ramp2: RampDef = { side: r2, storey: 1, u0: ri.in1 - 0.6 - RAMP_RUN - 0.4, u1: ri.in1 }
    const rampAt = (s: Side, storey: number, lo: number, hi: number) => [ramp1, ramp2].some((r) => r.side === s && r.storey === storey && hi > r.u0 && lo < r.u1)
    const st = b.stair, sd = st && stairDoors(st)

    for (const s of ['n', 's', 'e', 'w'] as Side[]) {
      const g = sideOf(b, s)
      const len = g.a1 - g.a0
      if (b.blind === s) { sbox('wall', g.along, g.a0, g.a1, 0, WALL_TOP, g.f0, g.f1, tone); continue } // against a neighbour: no openings
      const n = Math.max(1, Math.round(len / 12))
      let cols: Col[] = []
      for (let i = 0; i < n; i++) {
        const c = g.a0 + (len * (i + 0.5)) / n
        const open: (Opening | null)[] = []
        for (let k = 0; k < STOREYS; k++) {
          if (k === 0) open.push(b.plaza === s ? null : i % 2 === 0 ? DOOR : WIN)
          else if (b.plaza === s && k === 1) open.push(DOOR)
          else if (b.balcony?.includes(s) && i === Math.floor(n / 2)) open.push(DOOR)
          else open.push(WIN)
        }
        cols.push({ c, w: open.some((o) => o === DOOR) ? DOOR_W : WIN_W, open })
      }
      if (st && st.side === s && sd) {
        const lo = Math.min(st.s0, sd.end) - 1.5, hi = Math.max(st.s0, sd.end) + 1.5
        cols = cols.filter((c) => c.c < lo || c.c > hi)
        cols.push({ c: sd.d1, w: DOOR_W, open: [null, DOOR, null] }, { c: sd.d2, w: DOOR_W, open: [null, null, DOOR] })
      }
      for (const c of cols) c.open = c.open.map((o, k) => (o && rampAt(s, k, c.c - c.w / 2 - 0.3, c.c + c.w / 2 + 0.3) ? null : o))
      cols.sort((p, q) => p.c - q.c)
      // piers between the columns, full height; each column: the solid parts between its openings
      let cur = g.a0
      for (const c of cols) {
        if (c.c - c.w / 2 > cur) sbox('wall', g.along, cur, c.c - c.w / 2, 0, WALL_TOP, g.f0, g.f1, tone)
        const holes = c.open.flatMap((o, k) => (o ? [[k * H + o[0], k * H + o[1]] as [number, number]] : [])).sort((p, q) => p[0] - q[0])
        let y = 0
        for (const [h0, h1] of holes) { sbox('wall', g.along, c.c - c.w / 2, c.c + c.w / 2, y, h0, g.f0, g.f1, tone); y = h1 }
        sbox('wall', g.along, c.c - c.w / 2, c.c + c.w / 2, y, WALL_TOP, g.f0, g.f1, tone)
        cur = c.c + c.w / 2
        // a balcony outside an upper-storey door on a main-street side
        if (b.balcony?.includes(s)) for (let k = 1; k < STOREYS; k++) if (c.open[k] === DOOR) {
          const fy = k * H
          sbox('slab', g.along, c.c - 1.6, c.c + 1.6, fy - SLAB, fy, g.face, g.face + g.out * 1.4, tone)
          sbox('rail', g.along, c.c - 1.6, c.c + 1.6, fy, fy + 1.0, g.face + g.out * 1.25, g.face + g.out * 1.4)
        }
      }
      if (g.a1 > cur) sbox('wall', g.along, cur, g.a1, 0, WALL_TOP, g.f0, g.f1, tone)
    }

    // floors: the 2nd and 3rd floor slabs, each with the hole its ramp comes up through; the roof
    const slabWithHole = (top: number, r: RampDef) => {
      const g = sideOf(b, r.side)
      const bandIn = g.face - g.out * T, bandOut = bandIn - g.out * RAMP_W // the ramp's band, inside the wall
      const holeLo = r === ramp1 ? g.in0 : r.u0 + 0.4, holeHi = r === ramp1 ? r.u1 - 0.4 : g.in1
      // the slab minus the band, then the band minus the hole
      const other = sideOf(b, r.side === 'n' ? 's' : r.side === 's' ? 'n' : r.side === 'e' ? 'w' : 'e')
      sbox('slab', g.along, g.in0, g.in1, top - SLAB, top, bandOut, other.face - other.out * T, tone)
      sbox('slab', g.along, g.in0, holeLo, top - SLAB, top, bandIn, bandOut, tone)
      sbox('slab', g.along, holeHi, g.in1, top - SLAB, top, bandIn, bandOut, tone)
    }
    slabWithHole(H, ramp1)
    slabWithHole(2 * H, ramp2)
    box('roof', b.x0, b.x1, WALL_TOP, ROOF, b.z0, b.z1, tone)
    // the ramps: ramp 1 climbs from the ground to the 2nd floor, ramp 2 from the 2nd to the 3rd, against the walls
    for (const r of [ramp1, ramp2]) {
      const g = sideOf(b, r.side)
      const up = r === ramp1 ? 1 : -1 // ramp 1 climbs toward +along, ramp 2 toward -along
      const lo = r === ramp1 ? r.u0 + 0.6 : r.u1 - 0.6 - RAMP_RUN, hi = lo + RAMP_RUN
      const base = r.storey * H
      const slope = Math.atan2(H, RAMP_RUN), len = Math.hypot(H, RAMP_RUN)
      const across = g.face - g.out * (T + RAMP_W / 2)
      const mid = (lo + hi) / 2, y = base + H / 2 - 0.125 / Math.cos(slope)
      // rotY so the ramp's local +z points down the slope (see world.ts: local +z = (sin, cos), a positive rotX lowers the +z end)
      const rotY = g.along === 'x' ? (up === 1 ? -90 : 90) : (up === 1 ? 180 : 0)
      if (g.along === 'x') add('ramp', mid, y, across, RAMP_W, 0.25, len, rotY, (slope * 180) / Math.PI, 0, tone)
      else add('ramp', across, y, mid, RAMP_W, 0.25, len, rotY, (slope * 180) / Math.PI, 0, tone)
    }
    // partition walls across the building (with a door on every storey), clear of the ramp holes: cover inside
    {
      const g = sideOf(b, r1)
      const span = g.in1 - g.in0
      const n = Math.max(1, Math.floor(span / 12))
      const across0 = sideOf(b, r1).face - sideOf(b, r1).out * T, across1 = sideOf(b, r2).face - sideOf(b, r2).out * T
      const mid = (across0 + across1) / 2
      const lo = ramp1.u1 + 1, hi = ramp2.u0 - 1 // clear of both ramp holes
      const at = Array.from({ length: n }, (_, i) => g.in0 + (span * (i + 1)) / (n + 1)).filter((p) => p >= lo && p <= hi)
      if (!at.length && hi >= lo) at.push((lo + hi) / 2)
      for (const p of at) {
        const along = g.along === 'x' ? 'z' : 'x' // the partition runs across
        sbox('wall', along, across0, mid - 1.2, 0, WALL_TOP, p - 0.15, p + 0.15, tone)
        sbox('wall', along, mid + 1.2, across1, 0, WALL_TOP, p - 0.15, p + 0.15, tone)
        for (let k = 0; k < STOREYS; k++) sbox('wall', along, mid - 1.2, mid + 1.2, k * H + 2.4, Math.min(WALL_TOP, (k + 1) * H - SLAB), p - 0.15, p + 0.15, tone)
      }
    }
    // an outside stair: three flights with landings at the 2nd-floor and 3rd-floor doors, up to the roof; a low wall round that roof
    if (st && sd) {
      const g = sideOf(b, st.side)
      const f0 = g.face, f1 = g.face + g.out * STAIR_W
      let u = st.s0
      for (let fl = 0; fl < STOREYS; fl++) {
        for (let k = 0; k < STEPS; k++) {
          const top = fl * H + (k + 1) * STEP_RISE
          sbox('stair', g.along, u, u + st.dir * STEP_RUN, 0, top, f0, f1)
          u += st.dir * STEP_RUN
        }
        const l = fl < STOREYS - 1 ? LANDING : TOP_LANDING
        sbox('stair', g.along, u, u + st.dir * l, 0, (fl + 1) * H, f0, f1)
        u += st.dir * l
      }
      for (const s of ['n', 's', 'e', 'w'] as Side[]) {
        const q = sideOf(b, s)
        const a0 = q.along === 'x' ? b.x0 : b.z0, a1 = q.along === 'x' ? b.x1 : b.z1
        const r0 = q.face - q.out * 0.3, r1 = q.face
        if (s === st.side) {
          sbox('rail', q.along, a0, sd.roof - 1.2, ROOF, ROOF + 1.0, r0, r1)
          sbox('rail', q.along, sd.roof + 1.2, a1, ROOF, ROOF + 1.0, r0, r1)
        } else sbox('rail', q.along, a0, a1, ROOF, ROOF + 1.0, r0, r1)
      }
    }
  }

  // the street grid: x columns of blocks and the z rows between the alleys and cross streets
  const SIDE_ROWS: [number, number][] = [[-88, -60], [-56, -34], [-26, -2], [2, 26], [34, 56], [60, 88]]
  const SIDE_COLS: { x0: number; x1: number; balcony?: Side[] }[] = [{ x0: -88, x1: -62 }, { x0: -58, x1: -36, balcony: ['e'] }, { x0: 36, x1: 58, balcony: ['w'] }, { x0: 62, x1: 88 }]
  const stairs: { x0: number; z0: number; st: Stair }[] = [
    { x0: -88, z0: 2, st: { side: 'e', s0: 3, dir: 1 } }, // in the west back alley
    { x0: 62, z0: -26, st: { side: 'w', s0: -25, dir: 1 } }, // in the east back alley
    { x0: -88, z0: -56, st: { side: 's', s0: -87, dir: 1 } }, // in a west cross alley
    { x0: 62, z0: 34, st: { side: 'n', s0: 87, dir: -1 } }, // in an east cross alley
    { x0: 2, z0: 60, st: { side: 'w', s0: 61, dir: 1 } }, // in the north lane
    { x0: -26, z0: -88, st: { side: 'e', s0: -87, dir: 1 } } // in the south lane
  ]
  const stairFor = (x0: number, z0: number) => stairs.find((s) => s.x0 === x0 && s.z0 === z0)?.st
  let tone = 0
  for (const c of SIDE_COLS) for (const [z0, z1] of SIDE_ROWS) building({ x0: c.x0, x1: c.x1, z0, z1, tone: tone++ % 5, balcony: c.balcony, stair: stairFor(c.x0, z0) })
  // the central blocks north and south of the plaza, split by a lane (x = -2..2) that continues the plaza's passages
  for (const [z0, z1] of [[-88, -60], [-56, -34], [34, 56], [60, 88]] as const) {
    building({ x0: -26, x1: -2, z0, z1, tone: tone++ % 5, balcony: ['w'], stair: stairFor(-26, z0) })
    building({ x0: 2, x1: 26, z0, z1, tone: tone++ % 5, balcony: ['e'], stair: stairFor(2, z0) })
  }

  // ---- the plaza (the kiva): 16 x 16 m, sunk among terraces that step up 0.25 m at a time to a ledge at the 2nd floors of the
  // buildings round it. Passages 4 m wide cut through the terraces to the north and south.
  const P = 8, RING = 0.6, RINGS = STEPS - 1 // 13 steps to 3.25 m, then a 1.2 m ledge at 3.5 m
  for (let i = 0; i <= RINGS; i++) {
    const a = P + i * RING, b2 = i < RINGS ? a + RING : 17, top = i < RINGS ? (i + 1) * STEP_RISE : H
    box('terrace', -b2, -a, 0, top, -b2, b2) // west
    box('terrace', a, b2, 0, top, -b2, b2) // east
    for (const sgn of [1, -1]) { box('terrace', -a, -2, 0, top, sgn * a, sgn * b2); box('terrace', 2, a, 0, top, sgn * a, sgn * b2) } // north and south, either side of the passage
  }
  // the buildings round the plaza: their 2nd floors open onto the ledge
  building({ x0: -26, x1: -17, z0: -26, z1: 26, tone: 1, plaza: 'e', balcony: ['w'] })
  building({ x0: 17, x1: 26, z0: -26, z1: 26, tone: 3, plaza: 'w', balcony: ['e'] })
  building({ x0: -17, x1: -2, z0: 17, z1: 26, tone: 4, plaza: 's', blind: 'w' })
  building({ x0: 2, x1: 17, z0: 17, z1: 26, tone: 2, plaza: 's', blind: 'e' })
  building({ x0: -17, x1: -2, z0: -26, z1: -17, tone: 0, plaza: 'n', blind: 'w' })
  building({ x0: 2, x1: 17, z0: -26, z1: -17, tone: 2, plaza: 'n', blind: 'e' })

  // glowing posts at the crossings and the outer road: landmarks, so a player knows where they are after a blast
  for (const [x, z] of [[-31, 30], [31, 30], [-31, -30], [31, -30], [0, 92], [0, -92], [92, 0], [-92, 0]] as const) add('glow', x, 4, z, 0.6, 8, 0.6, 0, 0, 2)
  return out
}

/** the pieces that hide an avatar or block a view (for the Synth's cover map): walls, floors, roofs, stairs, terraces and low walls,
 *  each with its bottom (y0) and top (h). Ramps are thin and tilted: left out. */
export function coverBoxes(pieces: Piece[] = layout()) {
  return pieces
    .filter((p) => p.kind === 'wall' || p.kind === 'slab' || p.kind === 'roof' || p.kind === 'stair' || p.kind === 'terrace' || p.kind === 'rail')
    .map((p) => ({ x: +p.x.toFixed(2), z: +p.z.toFixed(2), w: +p.sx.toFixed(2), d: +p.sz.toFixed(2), y0: +(p.y - p.sy / 2).toFixed(2), h: +(p.y + p.sy / 2).toFixed(2), rotY: +p.rotY.toFixed(2) }))
}
