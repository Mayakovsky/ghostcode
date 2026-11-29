// c34 Map 4 terraces (Desk's map4-terrace-plan.json): the ground as a height field of 2 m cells, turned into one GLB a 128 m tile with the
// painted ground as its texture and the same mesh as its collider (a node named terrain_collider). Each cell is its own quad: a corner's
// height is the mean of the cells round it that are within WALL_STEP of this cell, so gentle ground is one smooth surface and a terrace
// step (a retaining wall, > 1 m) stays a sharp edge; a vertical skirt closes any gap between neighbouring cells (the wall faces).
// heightAt() gives the exact surface height anywhere, for placing everything that stands on the ground.
import fs from 'node:fs'

export const WALL_STEP = 1.0

export class Terrain {
  readonly N: number
  readonly cell: number
  readonly h: Float32Array // absolute scene y of each cell (row r = north from the south edge, column q = east)
  private cornerCache = new Map<number, number>()
  /** locked cells (building pads): flat, and a corner touching one takes its height, so the ground round it slopes to meet it */
  readonly locked: Uint8Array
  /** ramps built into the terrain mesh (the pool: "plain sloped planes with the terrain material"): each a sloped top and two side faces */
  readonly ramps: { cx: number; cy: number; quads: [number, number, number][][] }[] = []
  constructor(grid: number[][], cell: number, y0: number, scale = 0.01) {
    this.N = grid.length
    this.cell = cell
    this.h = new Float32Array(this.N * this.N)
    this.locked = new Uint8Array(this.N * this.N)
    for (let r = 0; r < this.N; r++) for (let q = 0; q < this.N; q++) this.h[r * this.N + q] = grid[r]![q]! * scale + y0
  }
  cellH(q: number, r: number) { q = Math.max(0, Math.min(this.N - 1, q)); r = Math.max(0, Math.min(this.N - 1, r)); return this.h[r * this.N + q]! }
  /** the height of corner (cq, cr) as cell (q, r) sees it */
  corner(q: number, r: number, cq: number, cr: number): number {
    const key = ((r * this.N + q) * 4) + (cq - q) * 2 + (cr - r)
    const c = this.cornerCache.get(key)
    if (c !== undefined) return c
    const hc = this.cellH(q, r)
    let s = 0, n = 0, ls = 0, ln = 0
    for (const [a, b] of [[cq - 1, cr - 1], [cq, cr - 1], [cq - 1, cr], [cq, cr]] as const) {
      if (a < 0 || b < 0 || a >= this.N || b >= this.N) continue
      const v = this.h[b * this.N + a]!
      if (Math.abs(v - hc) <= WALL_STEP) { s += v; n++; if (this.locked[b * this.N + a]) { ls += v; ln++ } }
    }
    const v = ln ? ls / ln : n ? s / n : hc
    this.cornerCache.set(key, v)
    return v
  }
  /** the surface height at layout metres (x east, y north) */
  heightAt(x: number, y: number): number {
    const fx = x / this.cell, fy = y / this.cell
    const q = Math.max(0, Math.min(this.N - 1, Math.floor(fx))), r = Math.max(0, Math.min(this.N - 1, Math.floor(fy)))
    const u = Math.max(0, Math.min(1, fx - q)), v = Math.max(0, Math.min(1, fy - r))
    const a = this.corner(q, r, q, r), b = this.corner(q, r, q + 1, r), c = this.corner(q, r, q, r + 1), d = this.corner(q, r, q + 1, r + 1)
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v
  }
  /** the step edges higher than `min` metres: [q, r, axis (0 = the east edge of cell q,r; 1 = its north edge), lower cell height, higher cell height] */
  steps(min = WALL_STEP): [number, number, 0 | 1, number, number][] {
    const out: [number, number, 0 | 1, number, number][] = []
    for (let r = 0; r < this.N; r++) for (let q = 0; q < this.N; q++) {
      const h = this.h[r * this.N + q]!
      if (q + 1 < this.N) { const e = this.h[r * this.N + q + 1]!; if (Math.abs(e - h) > min) out.push([q, r, 0, Math.min(h, e), Math.max(h, e)]) }
      if (r + 1 < this.N) { const e = this.h[(r + 1) * this.N + q]!; if (Math.abs(e - h) > min) out.push([q, r, 1, Math.min(h, e), Math.max(h, e)]) }
    }
    return out
  }

  /** a ramp: its top edge on a step's line at (mx, my) (layout metres) at height hi, running `run` metres along (dx, dy) (a unit vector into the
   *  low side) down to lo, `width` wide. Its colliders are the terrain's own (the same mesh) */
  addRamp(mx: number, my: number, dx: number, dy: number, width: number, run: number, lo: number, hi: number) {
    const px = -dy, py = dx, hw = width / 2 // across
    const P = (u: number, a: number, h: number): [number, number, number] => [mx + dx * u + px * a, my + dy * u + py * a, h]
    const top = [P(0, -hw, hi), P(0, hw, hi), P(run, hw, lo), P(run, -hw, lo)]
    const sideL = [P(0, -hw, hi), P(run, -hw, lo), P(run, -hw, lo - 0.05), P(0, -hw, lo - 0.05)]
    const sideR = [P(0, hw, hi), P(0, hw, lo - 0.05), P(run, hw, lo - 0.05), P(run, hw, lo)]
    this.ramps.push({ cx: mx + dx * run / 2, cy: my + dy * run / 2, quads: [top, sideL, sideR] })
  }
  /** one tile (cells q0..q0+n-1, r0..r0+n-1) as a GLB: the scene's origin is the World's centre (half metres from the south-west corner);
   *  glTF x = -scene x (the explorer mirrors x), z = scene z; the texture covers the tile, image row 0 = its north edge */
  writeTile(q0: number, r0: number, n: number, half: number, texUri: string, file: string) {
    const C = this.cell, pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = []
    const x0 = q0 * C, y0 = r0 * C, span = n * C
    // the ground's own corners are shared between the cells that agree on them (smooth ground is one surface, its normals averaged), so the
    // mesh is about a quarter the size of one with 4 corners a cell; skirts and ramps keep their own vertices
    const shared = new Map<string, number>(), smooth: number[] = []
    const vertTop = (x: number, y: number, h: number, nx: number, ny: number, nz: number) => {
      const k = `${x},${y},${h.toFixed(3)}`
      const i = shared.get(k)
      if (i !== undefined) { nor[i * 3] -= nx; nor[i * 3 + 1] += ny; nor[i * 3 + 2] += nz; return i }
      const j = vert(x, y, h, nx, ny, nz)
      shared.set(k, j); smooth.push(j)
      return j
    }
    const vert = (x: number, y: number, h: number, nx: number, ny: number, nz: number) => {
      pos.push(-(x - half), h, y - half); nor.push(-nx, ny, nz)
      uv.push((x - x0) / span, 1 - (y - y0) / span)
      return pos.length / 3 - 1
    }
    /** a quad a-b-c-d (in order round it), wound so its face points along `want` (scene frame) */
    const quad = (a: number, b: number, c: number, d: number, want: [number, number, number]) => {
      const P = (i: number) => [pos[i * 3]!, pos[i * 3 + 1]!, pos[i * 3 + 2]!]
      const [A, B, Cc] = [P(a), P(b), P(c)]
      const u = [B[0]! - A[0]!, B[1]! - A[1]!, B[2]! - A[2]!], v = [Cc[0]! - A[0]!, Cc[1]! - A[1]!, Cc[2]! - A[2]!]
      const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!]
      const g = [-want[0], want[1], want[2]] // the wanted normal in glTF space
      if (n[0]! * g[0]! + n[1]! * g[1]! + n[2]! * g[2]! >= 0) idx.push(a, b, c, a, c, d)
      else idx.push(a, c, b, a, d, c)
    }
    for (let r = r0; r < r0 + n; r++) for (let q = q0; q < q0 + n; q++) {
      const X0 = q * C, X1 = X0 + C, Y0 = r * C, Y1 = Y0 + C
      const ha = this.corner(q, r, q, r), hb = this.corner(q, r, q + 1, r), hc = this.corner(q, r, q + 1, r + 1), hd = this.corner(q, r, q, r + 1)
      // the face normal (scene frame) from the two diagonals
      const d1 = [X1 - X0, hc - ha, Y1 - Y0], d2 = [X0 - X1, hd - hb, Y1 - Y0]
      let nx = d1[1]! * d2[2]! - d1[2]! * d2[1]!, ny = d1[2]! * d2[0]! - d1[0]! * d2[2]!, nz = d1[0]! * d2[1]! - d1[1]! * d2[0]!
      if (ny < 0) { nx = -nx; ny = -ny; nz = -nz }
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l
      const a = vertTop(X0, Y0, ha, nx, ny, nz), b = vertTop(X1, Y0, hb, nx, ny, nz), c = vertTop(X1, Y1, hc, nx, ny, nz), d = vertTop(X0, Y1, hd, nx, ny, nz)
      quad(a, b, c, d, [nx, ny, nz])
      // skirts on the east and north edges (and on the tile's own west / south edges when the neighbour is in another tile, handled by that tile)
      for (const axis of [0, 1] as const) {
        const oq = axis === 0 ? q + 1 : q, or = axis === 0 ? r : r + 1
        if (oq >= this.N || or >= this.N) continue
        // the shared edge's two ends, as this cell and as the neighbour see them
        const e = axis === 0 ? [[q + 1, r], [q + 1, r + 1]] : [[q, r + 1], [q + 1, r + 1]]
        const mine = e.map(([cq, cr]) => this.corner(q, r, cq!, cr!)), theirs = e.map(([cq, cr]) => this.corner(oq, or, cq!, cr!))
        if (Math.abs(mine[0]! - theirs[0]!) < 0.005 && Math.abs(mine[1]! - theirs[1]!) < 0.005) continue
        const lowerIsNeighbour = this.cellH(oq, or) < this.cellH(q, r)
        const face: [number, number, number] = axis === 0 ? [lowerIsNeighbour ? 1 : -1, 0, 0] : [0, 0, lowerIsNeighbour ? 1 : -1]
        const [p0, p1] = e.map(([cq, cr]) => [cq! * C, cr! * C])
        const s0 = vert(p0![0]!, p0![1]!, mine[0]!, ...face), s1 = vert(p1![0]!, p1![1]!, mine[1]!, ...face)
        const t1 = vert(p1![0]!, p1![1]!, theirs[1]!, ...face), t0 = vert(p0![0]!, p0![1]!, theirs[0]!, ...face)
        quad(s0, s1, t1, t0, face)
      }
    }
    // the ramps whose middle is in this tile
    for (const rp of this.ramps) {
      if (rp.cx < x0 || rp.cx >= x0 + span || rp.cy < y0 || rp.cy >= y0 + span) continue
      rp.quads.forEach((qd, k) => {
        const [A, B, Cc] = qd as [number[], number[], number[]]
        // the face normal in the scene frame (x east, y up, z north): from the quad's first three corners
        const u = [B[0]! - A[0]!, B[2]! - A[2]!, B[1]! - A[1]!], v = [Cc[0]! - A[0]!, Cc[2]! - A[2]!, Cc[1]! - A[1]!]
        let n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!]
        if (k === 0 && n[1]! < 0) n = n.map((c) => -c)
        const l = Math.hypot(n[0]!, n[1]!, n[2]!) || 1
        const nn: [number, number, number] = [n[0]! / l, n[1]! / l, n[2]! / l]
        const ids = qd.map((c) => vert(c[0]!, c[1]!, c[2]!, ...nn))
        quad(ids[0]!, ids[1]!, ids[2]!, ids[3]!, nn)
        if (k > 0) quad(ids[0]!, ids[3]!, ids[2]!, ids[1]!, [-nn[0], -nn[1], -nn[2]]) // the sides seen from both ways
      })
    }
    for (const i of smooth) { const l = Math.hypot(nor[i * 3]!, nor[i * 3 + 1]!, nor[i * 3 + 2]!) || 1; nor[i * 3] /= l; nor[i * 3 + 1] /= l; nor[i * 3 + 2] /= l }
    writeGlb(file, pos, nor, uv, idx, texUri)
    return { verts: pos.length / 3, tris: idx.length / 3 }
  }
}

function writeGlb(file: string, pos: number[], nor: number[], uv: number[], idx: number[], texUri: string) {
  const chunks: Buffer[] = []
  let len = 0
  const views: any[] = [], accs: any[] = []
  const add = (buf: Buffer, target: number) => { const pad = (4 - (len % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); len += pad } views.push({ buffer: 0, byteOffset: len, byteLength: buf.length, target }); chunks.push(buf); len += buf.length; return views.length - 1 }
  const f32 = (a: number[]) => { const b = Buffer.alloc(a.length * 4); a.forEach((v, i) => b.writeFloatLE(v, i * 4)); return b }
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < pos.length; i += 3) for (let c = 0; c < 3; c++) { mn[c] = Math.min(mn[c]!, pos[i + c]!); mx[c] = Math.max(mx[c]!, pos[i + c]!) }
  accs.push({ bufferView: add(f32(pos), 34962), componentType: 5126, count: pos.length / 3, type: 'VEC3', min: mn, max: mx })
  accs.push({ bufferView: add(f32(nor), 34962), componentType: 5126, count: nor.length / 3, type: 'VEC3' })
  accs.push({ bufferView: add(f32(uv), 34962), componentType: 5126, count: uv.length / 2, type: 'VEC2' })
  const big = pos.length / 3 >= 65536, ib = Buffer.alloc(idx.length * (big ? 4 : 2))
  idx.forEach((v, i) => (big ? ib.writeUInt32LE(v, i * 4) : ib.writeUInt16LE(v, i * 2)))
  accs.push({ bufferView: add(ib, 34963), componentType: big ? 5125 : 5123, count: idx.length, type: 'SCALAR' })
  const g = {
    asset: { version: '2.0', generator: 'ghostcode city-gen terrain' }, scene: 0, scenes: [{ nodes: [0, 1] }],
    nodes: [{ name: 'terrain', mesh: 0 }, { name: 'terrain_collider', mesh: 1 }],
    meshes: [{ name: 'terrain', primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3, material: 0 }] }, { name: 'terrain_collider', primitives: [{ attributes: { POSITION: 0 }, indices: 3 }] }],
    materials: [{ name: 'ground', pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 1 } }],
    textures: [{ source: 0, sampler: 0 }], images: [{ uri: texUri }], samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }],
    accessors: accs, bufferViews: views, buffers: [{ byteLength: 0 }]
  }
  const bin = Buffer.concat(chunks), binPad = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)])
  g.buffers[0]!.byteLength = binPad.length
  let js = Buffer.from(JSON.stringify(g), 'utf8')
  js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)])
  const hdr = Buffer.alloc(12); hdr.writeUInt32LE(0x46546c67, 0); hdr.writeUInt32LE(2, 4); hdr.writeUInt32LE(12 + 8 + js.length + 8 + binPad.length, 8)
  const jh = Buffer.alloc(8); jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4e4f534a, 4)
  const bh = Buffer.alloc(8); bh.writeUInt32LE(binPad.length, 0); bh.writeUInt32LE(0x004e4942, 4)
  fs.writeFileSync(file, Buffer.concat([hdr, jh, js, bh, binPad]))
}
