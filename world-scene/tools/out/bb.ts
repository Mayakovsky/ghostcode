import fs from 'node:fs'; import path from 'node:path'; import { glbBounds } from '../glbbox.ts'
const PACKS = process.env.ASSET_PACKS ?? '../../vendor/asset-packs/packs'
for (const n of process.argv.slice(2)) { const [p, a] = n.split(':'); const dir = path.join(PACKS, p!, 'assets', a!)
  const src = /\{assetPath\}\/([^"]+)/.exec(fs.readFileSync(path.join(dir, 'composite.json'), 'utf8'))![1]!
  const b = glbBounds(path.join(dir, src)), f = (v: number[]) => v.map((x) => x.toFixed(2)).join(',')
  console.log(n.padEnd(48), 'min', f(b.min), ' max', f(b.max), ' ', src) }
