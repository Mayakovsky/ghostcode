import fs from 'node:fs'
import { glbBounds } from '../glbbox.ts'
const L = JSON.parse(fs.readFileSync('data/map4-inner-lake-layout.json', 'utf8'))
let worst = 0, n = 0, bad: string[] = []
for (const f of fs.readdirSync('models/m').filter((f) => f.endsWith('.glb'))) {
  const bi = +f.slice(1, -4), b = L.buildings[bi]
  const bb = glbBounds('models/m/' + f, true)
  // glTF -> DCL mirrors x; the merged entity sits at the building centre (scene) with no rotation
  const cx = b.centre_m[0] - 256, cz = b.centre_m[1] - 256
  const dx0 = -bb.max[0] + cx, dx1 = -bb.min[0] + cx, dz0 = bb.min[2] + cz, dz1 = bb.max[2] + cz
  // the footprint's scene bounding box (rotY = -rotation_deg)
  const r = (-b.rotation_deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), hx = b.width_m / 2, hz = b.depth_m / 2
  const xs = [-1, 1].flatMap((i) => [-1, 1].map((j) => cx + i * hx * c + j * hz * s)), zs = [-1, 1].flatMap((i) => [-1, 1].map((j) => cz - i * hx * s + j * hz * c))
  const e = Math.max(Math.abs(Math.min(...xs) - dx0), Math.abs(Math.max(...xs) - dx1), Math.abs(Math.min(...zs) - dz0), Math.abs(Math.max(...zs) - dz1))
  n++; worst = Math.max(worst, e); if (e > 1.5) bad.push(`b${bi} off ${e.toFixed(2)} m (rot ${b.rotation_deg})`)
}
console.log(`merged buildings checked ${n}; worst footprint mismatch ${worst.toFixed(2)} m; over 1.5 m: ${bad.length}`, bad.slice(0, 5))
