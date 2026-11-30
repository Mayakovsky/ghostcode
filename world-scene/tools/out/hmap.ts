import fs from 'node:fs'; import path from 'node:path'
const PACKS = process.env.ASSET_PACKS ?? '../../vendor/asset-packs/packs'
const [p, a] = process.argv[2]!.split(':'); const dir = path.join(PACKS, p!, 'assets', a!)
const src = /\{assetPath\}\/([^"]+)/.exec(fs.readFileSync(path.join(dir, 'composite.json'), 'utf8'))![1]!
const b = fs.readFileSync(path.join(dir, src)), jl = b.readUInt32LE(12), g = JSON.parse(b.toString('utf8', 20, 20 + jl)), bin = b.subarray(20 + jl + 8)
const nd = g.nodes.find((n: any) => n.mesh !== undefined && /collider/i.test(n.name)) ?? g.nodes.find((n: any) => n.mesh !== undefined)
const pr = g.meshes[nd.mesh].primitives[0], acc = (i: number) => g.accessors[i]
const A = acc(pr.attributes.POSITION), bv = g.bufferViews[A.bufferView], st = bv.byteStride || 12, base = (bv.byteOffset || 0) + (A.byteOffset || 0)
const P: number[][] = []; for (let i = 0; i < A.count; i++) P.push([bin.readFloatLE(base + i * st), bin.readFloatLE(base + i * st + 4), bin.readFloatLE(base + i * st + 8)])
const I = acc(pr.indices), ibv = g.bufferViews[I.bufferView], ib = (ibv.byteOffset || 0) + (I.byteOffset || 0)
const idx: number[] = []; for (let i = 0; i < I.count; i++) idx.push(I.componentType === 5125 ? bin.readUInt32LE(ib + i * 4) : bin.readUInt16LE(ib + i * 2))
// top surface height by ray casting down on a grid
const [x0, , z0] = A.min, [x1, , z1] = A.max, step = 0.5
const rows: string[] = []
for (let z = z0 + 0.25; z < z1; z += step) { let l = `z ${z.toFixed(1).padStart(5)} |`
  for (let x = x0 + 0.25; x < x1; x += step) { let best = -1
    for (let t = 0; t < idx.length; t += 3) { const [A_, B_, C_] = [P[idx[t]!]!, P[idx[t + 1]!]!, P[idx[t + 2]!]!]
      const d = (B_[2]! - C_[2]!) * (A_[0]! - C_[0]!) + (C_[0]! - B_[0]!) * (A_[2]! - C_[2]!); if (Math.abs(d) < 1e-9) continue
      const w1 = ((B_[2]! - C_[2]!) * (x - C_[0]!) + (C_[0]! - B_[0]!) * (z - C_[2]!)) / d, w2 = ((C_[2]! - A_[2]!) * (x - C_[0]!) + (A_[0]! - C_[0]!) * (z - C_[2]!)) / d, w3 = 1 - w1 - w2
      if (w1 < -1e-6 || w2 < -1e-6 || w3 < -1e-6) continue
      best = Math.max(best, w1 * A_[1]! + w2 * B_[1]! + w3 * C_[1]!) }
    l += best < 0 ? '   .' : best.toFixed(1).padStart(4) }
  rows.push(l) }
console.log(process.argv[2], 'x from', x0.toFixed(1), 'step', step); console.log(rows.join('\n'))
