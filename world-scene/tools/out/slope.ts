import fs from 'node:fs'; import path from 'node:path'
const PACKS = process.env.ASSET_PACKS ?? '../../vendor/asset-packs/packs'
for (const n of process.argv.slice(2)) {
  const [p, a] = n.split(':'); const dir = path.join(PACKS, p!, 'assets', a!)
  const src = /\{assetPath\}\/([^"]+)/.exec(fs.readFileSync(path.join(dir, 'composite.json'), 'utf8'))![1]!
  const b = fs.readFileSync(path.join(dir, src)), jl = b.readUInt32LE(12), g = JSON.parse(b.toString('utf8', 20, 20 + jl)), bin = b.subarray(20 + jl + 8)
  for (const nd of g.nodes) { if (nd.mesh === undefined || !/collider/i.test(nd.name ?? '')) continue
    const a2 = g.accessors[g.meshes[nd.mesh].primitives[0].attributes.POSITION], bv = g.bufferViews[a2.bufferView], st = bv.byteStride || 12, base = (bv.byteOffset || 0) + (a2.byteOffset || 0)
    const pts: number[][] = []; for (let i = 0; i < a2.count; i++) pts.push([bin.readFloatLE(base + i * st), bin.readFloatLE(base + i * st + 4), bin.readFloatLE(base + i * st + 8)])
    const band = (k: number, lo: boolean) => { const v = pts.map((q) => q[k]!); const m = lo ? Math.min(...v) : Math.max(...v); const sel = pts.filter((q) => Math.abs(q[k]! - m) < 0.4); return Math.max(...sel.map((q) => q[1]!)).toFixed(2) }
    console.log(n.padEnd(32), nd.name, 'R', JSON.stringify(nd.rotation ?? null), '| top y at x-', band(0, true), 'x+', band(0, false), 'z-', band(2, true), 'z+', band(2, false)) }
}
