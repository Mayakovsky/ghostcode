// c34 (Map 4, Desk's brief s.4): the Halo's blast never plans a landing in the lake or past the World's edge. sync-halo.py patches the Halo's
// blast planner (src/halo/blastplan.ts) to pass its planned landing through worldLanding. Roofs are fine (one lands on top); walls are not a
// case here (a falling body stops on top of one). The lake mask comes from the generator (citydata WET, 4 m cells).
import { CITY_HALF, WET, WET_M } from './citydata'

const EDGE = 250 // the landing stays inside +-250 m (the World is +-256; the rim is at the very edge)
const MARGIN = 2 // cells of dry ground kept between a landing and the water (8 m)

function wet(x: number, z: number): boolean {
  const q = Math.floor((x + CITY_HALF) / WET_M), r = Math.floor((z + CITY_HALF) / WET_M)
  for (let dr = -MARGIN; dr <= MARGIN; dr++) for (let dq = -MARGIN; dq <= MARGIN; dq++) {
    const row = WET[r + dr], c = q + dq
    if (!row || c < 0) continue
    const nib = parseInt(row[c >> 2] ?? '0', 16)
    if ((nib >> (c & 3)) & 1) return true
  }
  return false
}

/** the planned landing, moved to the nearest dry spot inside the World's edge (unchanged when it already is one) */
export function worldLanding<T extends { x: number; y: number; z: number }>(p: T): T {
  const lim = (v: number) => Math.max(-EDGE, Math.min(EDGE, v))
  const a = { ...p, x: lim(p.x), z: lim(p.z) }
  if (!wet(a.x, a.z)) return a
  for (let r = 4; r <= 200; r += 4) for (let k = 0; k < 24; k++) {
    const t = (k / 24) * Math.PI * 2, x = lim(a.x + Math.cos(t) * r), z = lim(a.z + Math.sin(t) * r)
    if (!wet(x, z)) return { ...a, x, z }
  }
  return a
}
