// c34 merge pass (brief s.4: "merge repeated wall rows per building into one mesh"): bakes many placed instances of pack GLBs into ONE .glb,
// one primitive per source material, plus one "merged_collider" mesh from the sources' own collider meshes (the explorer treats a node whose
// name ends in _collider as an invisible collider). Behind the C34_MERGE flag in city-gen.ts.
// Instances are given as the scene places them (DCL position, yaw, scale); the explorer turns glTF into its own frame by mirroring x
// (GLTF_FLIP_X, checked in the app), so a vertex v of a source goes to C . E . C . N . v (C = diag(-1, 1, 1), E the entity transform
// relative to the merged entity's origin, N the source's node transform).
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

export interface Inst { file: string; x: number; y: number; z: number; rotY: number; sx: number; sy: number; sz: number }
type M3 = number[] // 3x3 row-major
type Src = { g: any; bin: Buffer; dir: string }
const cache = new Map<string, Src>()
function load(file: string): Src {
  let s = cache.get(file)
  if (!s) {
    const b = fs.readFileSync(file), jl = b.readUInt32LE(12), g = JSON.parse(b.toString('utf8', 20, 20 + jl))
    const bo = 20 + jl, bl = b.readUInt32LE(bo)
    s = { g, bin: b.subarray(bo + 8, bo + 8 + bl), dir: path.dirname(file) }
    cache.set(file, s)
  }
  return s
}
function readAcc(s: Src, ai: number): { n: number; comps: number; get: (i: number, c: number) => number } {
  const a = s.g.accessors[ai], bv = s.g.bufferViews[a.bufferView]
  const comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type as string]!
  const csize = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[a.componentType as number]!
  const stride = bv.byteStride ?? comps * csize, base = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0)
  const rd = a.componentType === 5126 ? (o: number) => s.bin.readFloatLE(o) : a.componentType === 5125 ? (o: number) => s.bin.readUInt32LE(o) : a.componentType === 5123 ? (o: number) => s.bin.readUInt16LE(o) : (o: number) => s.bin.readUInt8(o)
  return { n: a.count, comps, get: (i, c) => rd(base + i * stride + c * csize) }
}
type Mat4 = number[] // column-major 4x4
const mul4 = (a: Mat4, b: Mat4): Mat4 => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r]! * b[c * 4 + k]!; return o }
function trs(n: any): Mat4 {
  if (n.matrix) return n.matrix
  const [tx, ty, tz] = n.translation ?? [0, 0, 0], [x, y, z, w] = n.rotation ?? [0, 0, 0, 1], [sx, sy, sz] = n.scale ?? [1, 1, 1]
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0, 2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1]
}
const I4: Mat4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
/** the entity transform E (DCL frame) conjugated by the glTF mirror C: C . T . Ry . S . C */
function instMat(t: Inst, ox: number, oy: number, oz: number): Mat4 {
  const r = (t.rotY * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r)
  // DCL yaw: local +x -> (c, 0, -s), local +z -> (s, 0, c); E = T . R . S (column-major)
  const E: Mat4 = [c * t.sx, 0, -s * t.sx, 0, 0, t.sy, 0, 0, s * t.sz, 0, c * t.sz, 0, t.x - ox, t.y - oy, t.z - oz, 1]
  const C: Mat4 = [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
  return mul4(C, mul4(E, C))
}
function normalMat(m: Mat4): M3 {
  const a = [m[0]!, m[4]!, m[8]!, m[1]!, m[5]!, m[9]!, m[2]!, m[6]!, m[10]!] // row-major linear part
  const [A, B, Cc, D, E, F, G, H, K] = a as [number, number, number, number, number, number, number, number, number]
  const det = A * (E * K - F * H) - B * (D * K - F * G) + Cc * (D * H - E * G)
  // inverse transpose = cofactor matrix / det
  return [(E * K - F * H) / det, -(D * K - F * G) / det, (D * H - E * G) / det, -(B * K - Cc * H) / det, (A * K - Cc * G) / det, -(A * H - B * G) / det, (B * F - Cc * E) / det, -(A * F - Cc * D) / det, (A * E - B * D) / det]
}

/** merge the instances into outFile (its textures copied beside it); returns false if a source has something this merger does not handle */
export function mergeGlbs(list: Inst[], ox: number, oy: number, oz: number, outFile: string): boolean {
  const outDir = path.dirname(outFile)
  fs.mkdirSync(outDir, { recursive: true })
  type Group = { pos: number[]; nor: number[]; uv: number[]; idx: number[]; mat: number }
  const groups = new Map<string, Group>()
  const col = { pos: [] as number[], idx: [] as number[] }
  const out: any = { asset: { version: '2.0', generator: 'ghostcode city-gen merge' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], textures: [], images: [], samplers: [], accessors: [], bufferViews: [], buffers: [] }
  const chunks: Buffer[] = []
  let binLen = 0
  const addView = (buf: Buffer, target?: number) => {
    const pad = (4 - (binLen % 4)) % 4
    if (pad) { chunks.push(Buffer.alloc(pad)); binLen += pad }
    out.bufferViews.push({ buffer: 0, byteOffset: binLen, byteLength: buf.length, ...(target ? { target } : {}) })
    chunks.push(buf); binLen += buf.length
    return out.bufferViews.length - 1
  }
  const extUsed: string[] = []
  const matMap = new Map<string, number>(), imgMap = new Map<string, number>(), texMap = new Map<string, number>(), smpMap = new Map<string, number>()
  const copyImage = (s: Src, file: string, ii: number) => {
    const im = s.g.images[ii], key = im.uri ? 'u:' + path.resolve(s.dir, im.uri) : `e:${file}:${ii}`
    let k = imgMap.get(key)
    if (k !== undefined) return k
    if (im.uri) {
      const src = path.resolve(s.dir, decodeURIComponent(im.uri)), dst = path.join(outDir, path.basename(src))
      if (!fs.existsSync(dst)) fs.copyFileSync(src, dst)
      else if (!fs.readFileSync(dst).equals(fs.readFileSync(src))) throw new Error('texture name clash: ' + dst)
      out.images.push({ uri: path.basename(src) })
    } else {
      // an embedded image: written once beside the merged files (named by its content hash) so the buildings share it
      const bv = s.g.bufferViews[im.bufferView], data = s.bin.subarray(bv.byteOffset ?? 0, (bv.byteOffset ?? 0) + bv.byteLength)
      const name = 'tx_' + crypto.createHash('sha1').update(data).digest('hex').slice(0, 12) + (im.mimeType === 'image/jpeg' ? '.jpg' : '.png')
      if (!fs.existsSync(path.join(outDir, name))) fs.writeFileSync(path.join(outDir, name), data)
      out.images.push({ uri: name })
    }
    k = out.images.length - 1; imgMap.set(key, k); return k
  }
  const copyTex = (s: Src, file: string, ti: number) => {
    const key = `${file}:${ti}`
    let k = texMap.get(key)
    if (k !== undefined) return k
    const t = s.g.textures[ti], o: any = { source: copyImage(s, file, t.source) }
    if (t.sampler !== undefined) {
      const sk = JSON.stringify(s.g.samplers[t.sampler])
      let si = smpMap.get(sk)
      if (si === undefined) { out.samplers.push(s.g.samplers[t.sampler]); si = out.samplers.length - 1; smpMap.set(sk, si) }
      o.sampler = si
    }
    out.textures.push(o); k = out.textures.length - 1; texMap.set(key, k); return k
  }
  const copyMat = (s: Src, file: string, mi: number | undefined) => {
    const key = `${file}:${mi}`
    let k = matMap.get(key)
    if (k !== undefined) return k
    const m = JSON.parse(JSON.stringify(mi === undefined ? { name: 'default' } : s.g.materials[mi]))
    const fix = (o: any) => { if (o && typeof o === 'object') for (const kk of Object.keys(o)) { if (/Texture$/.test(kk) && o[kk] && o[kk].index !== undefined) { o[kk].index = copyTex(s, file, o[kk].index); delete o[kk].texCoord } else fix(o[kk]) } }
    fix(m)
    for (const e of s.g.extensionsUsed ?? []) if (!extUsed.includes(e)) extUsed.push(e)
    out.materials.push(m); k = out.materials.length - 1; matMap.set(key, k); return k
  }

  for (const t of list) {
    const s = load(t.file), E = instMat(t, ox, oy, oz)
    const visit = (ni: number, parent: Mat4) => {
      const node = s.g.nodes[ni], m = mul4(parent, trs(node))
      if (node.mesh !== undefined) {
        const isCol = /collider/i.test(node.name ?? '')
        const nm = normalMat(m)
        for (const p of s.g.meshes[node.mesh].primitives) {
          if ((p.mode ?? 4) !== 4) continue
          const P = readAcc(s, p.attributes.POSITION)
          const tgt = isCol ? col : (() => { const mat = copyMat(s, t.file, p.material); const key = `${mat}`; let g = groups.get(key); if (!g) { g = { pos: [], nor: [], uv: [], idx: [], mat }; groups.set(key, g) } return g })()
          const base = tgt.pos.length / 3
          for (let i = 0; i < P.n; i++) {
            const x = P.get(i, 0), y = P.get(i, 1), z = P.get(i, 2)
            tgt.pos.push(m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, m[2]! * x + m[6]! * y + m[10]! * z + m[14]!)
          }
          if (!isCol) {
            const g = tgt as Group
            const N = p.attributes.NORMAL !== undefined ? readAcc(s, p.attributes.NORMAL) : null, UV = p.attributes.TEXCOORD_0 !== undefined ? readAcc(s, p.attributes.TEXCOORD_0) : null
            for (let i = 0; i < P.n; i++) {
              if (N) { const a = N.get(i, 0), b = N.get(i, 1), c = N.get(i, 2); let nx = nm[0]! * a + nm[1]! * b + nm[2]! * c, ny = nm[3]! * a + nm[4]! * b + nm[5]! * c, nz = nm[6]! * a + nm[7]! * b + nm[8]! * c; const l = Math.hypot(nx, ny, nz) || 1; g.nor.push(nx / l, ny / l, nz / l) } else g.nor.push(0, 1, 0)
              if (UV) g.uv.push(UV.get(i, 0), UV.get(i, 1)); else g.uv.push(0, 0)
            }
          }
          if (p.indices !== undefined) { const ix = readAcc(s, p.indices); for (let i = 0; i < ix.n; i++) tgt.idx.push(base + ix.get(i, 0)) }
          else for (let i = 0; i < P.n; i++) tgt.idx.push(base + i)
        }
      }
      for (const c of node.children ?? []) visit(c, m)
    }
    for (const r of s.g.scenes[s.g.scene ?? 0].nodes) visit(r, E)
  }

  const f32 = (a: number[]) => { const b = Buffer.alloc(a.length * 4); a.forEach((v, i) => b.writeFloatLE(v, i * 4)); return b }
  const u32 = (a: number[]) => { const b = Buffer.alloc(a.length * 4); a.forEach((v, i) => b.writeUInt32LE(v, i * 4)); return b }
  const acc = (buf: Buffer, type: string, count: number, ct: number, target: number, mm?: { min: number[]; max: number[] }) => { out.accessors.push({ bufferView: addView(buf, target), componentType: ct, count, type, ...(mm ?? {}) }); return out.accessors.length - 1 }
  const u16 = (a: number[]) => { const b = Buffer.alloc(a.length * 2); a.forEach((v, i) => b.writeUInt16LE(v, i * 2)); return b }
  const idxAcc = (ix: number[], nv: number) => nv < 65536 ? acc(u16(ix), 'SCALAR', ix.length, 5123, 34963) : acc(u32(ix), 'SCALAR', ix.length, 5125, 34963)
  const bounds = (p: number[]) => { const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < p.length; i += 3) for (let c = 0; c < 3; c++) { mn[c] = Math.min(mn[c]!, p[i + c]!); mx[c] = Math.max(mx[c]!, p[i + c]!) } return { min: mn, max: mx } }
  const prims: any[] = []
  for (const g of groups.values()) {
    if (!g.idx.length) continue
    prims.push({ attributes: { POSITION: acc(f32(g.pos), 'VEC3', g.pos.length / 3, 5126, 34962, bounds(g.pos)), NORMAL: acc(f32(g.nor), 'VEC3', g.nor.length / 3, 5126, 34962), TEXCOORD_0: acc(f32(g.uv), 'VEC2', g.uv.length / 2, 5126, 34962) }, indices: idxAcc(g.idx, g.pos.length / 3), material: g.mat })
  }
  if (prims.length) { out.meshes.push({ name: 'merged', primitives: prims }); out.nodes.push({ name: 'merged', mesh: out.meshes.length - 1 }); out.scenes[0].nodes.push(out.nodes.length - 1) }
  if (col.idx.length) {
    out.meshes.push({ name: 'merged_collider', primitives: [{ attributes: { POSITION: acc(f32(col.pos), 'VEC3', col.pos.length / 3, 5126, 34962, bounds(col.pos)) }, indices: idxAcc(col.idx, col.pos.length / 3) }] })
    out.nodes.push({ name: 'merged_collider', mesh: out.meshes.length - 1 }); out.scenes[0].nodes.push(out.nodes.length - 1)
  }
  for (const k of ['textures', 'images', 'samplers']) if (!out[k].length) delete out[k]
  if (extUsed.length) out.extensionsUsed = extUsed
  const bin = Buffer.concat(chunks), binPad = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)])
  out.buffers.push({ byteLength: binPad.length })
  let js = Buffer.from(JSON.stringify(out), 'utf8')
  js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)])
  const hdr = Buffer.alloc(12); hdr.writeUInt32LE(0x46546c67, 0); hdr.writeUInt32LE(2, 4); hdr.writeUInt32LE(12 + 8 + js.length + 8 + binPad.length, 8)
  const jh = Buffer.alloc(8); jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4e4f534a, 4)
  const bh = Buffer.alloc(8); bh.writeUInt32LE(binPad.length, 0); bh.writeUInt32LE(0x004e4942, 4)
  fs.writeFileSync(outFile, Buffer.concat([hdr, jh, js, bh, binPad]))
  return true
}
