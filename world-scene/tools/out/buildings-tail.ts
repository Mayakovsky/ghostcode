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
