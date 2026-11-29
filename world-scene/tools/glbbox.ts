// the bounds of a .glb in its own glTF frame (every mesh node's POSITION min/max through the node transforms); used to place pack modules
import fs from 'node:fs'

type M = number[] // 4x4 column-major
const mul = (a: M, b: M): M => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r]! * b[c * 4 + k]!; return o }
const I: M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
function trs(n: any): M {
  if (n.matrix) return n.matrix
  const [tx, ty, tz] = n.translation ?? [0, 0, 0], [x, y, z, w] = n.rotation ?? [0, 0, 0, 1], [sx, sy, sz] = n.scale ?? [1, 1, 1]
  return [
    (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1
  ]
}
export interface Box3 { min: [number, number, number]; max: [number, number, number] }
export function glbBounds(file: string, skipColliders = true): Box3 {
  const b = fs.readFileSync(file)
  const jl = b.readUInt32LE(12), g = JSON.parse(b.toString('utf8', 20, 20 + jl))
  const min = [Infinity, Infinity, Infinity] as [number, number, number], max = [-Infinity, -Infinity, -Infinity] as [number, number, number]
  const visit = (i: number, parent: M) => {
    const n = g.nodes[i], m = mul(parent, trs(n))
    if (n.mesh !== undefined && !(skipColliders && /collider/i.test(n.name ?? '') )) {
      for (const p of g.meshes[n.mesh].primitives) {
        const a = g.accessors[p.attributes.POSITION]
        if (!a.min || !a.max) continue
        for (let cx = 0; cx < 8; cx++) {
          const v = [cx & 1 ? a.max[0] : a.min[0], cx & 2 ? a.max[1] : a.min[1], cx & 4 ? a.max[2] : a.min[2]]
          for (let r = 0; r < 3; r++) { const w = m[r]! * v[0] + m[4 + r]! * v[1] + m[8 + r]! * v[2] + m[12 + r]!; min[r] = Math.min(min[r]!, w); max[r] = Math.max(max[r]!, w) }
        }
      }
    }
    for (const c of n.children ?? []) visit(c, m)
  }
  for (const r of g.scenes[g.scene ?? 0].nodes) visit(r, I)
  return { min, max }
}
