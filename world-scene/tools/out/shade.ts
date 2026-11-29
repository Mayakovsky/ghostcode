import fs from 'node:fs'
import zlib from 'node:zlib'
import { Terrain } from '../terrain.ts'
const T = new Terrain(JSON.parse(fs.readFileSync('tools/out/ground-final.json', 'utf8')), 2, 0.3)
for (const i of JSON.parse(fs.readFileSync('tools/out/pad-lock.json', 'utf8'))) T.locked[i] = 1
const N = 1024, img = Buffer.alloc(N * N * 3)
const crc = (b: Buffer) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)) } return ~c >>> 0 }
const chunk = (t: string, d: Buffer) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]) }
for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
  const x = (px + 0.5) / 2, y = 512 - (py + 0.5) / 2, h = T.heightAt(x, y)
  const hx = T.heightAt(Math.min(511.9, x + 0.5), y) - h, hy = T.heightAt(x, Math.min(511.9, y + 0.5)) - h
  const light = Math.max(0.35, Math.min(1.2, 0.85 - hx * 1.2 + hy * 1.2))
  const t = Math.min(1, h / 14.5)
  let c = h < 0.2 ? [60, 120, 170] : [90 + t * 150, 150 - t * 30 + (1 - t) * 40, 80 + (1 - t) * 30]
  const q = Math.floor(x / 2), r = Math.floor(y / 2)
  const step = Math.abs(T.cellH(q + 1, r) - T.cellH(q, r)) > 1 && x % 2 > 1.5 || Math.abs(T.cellH(q, r + 1) - T.cellH(q, r)) > 1 && y % 2 > 1.5
  if (step) c = [30, 20, 20]
  const o = (py * N + px) * 3
  for (let k = 0; k < 3; k++) img[o + k] = Math.max(0, Math.min(255, c[k]! * light))
}
const raw = Buffer.alloc(N * (N * 3 + 1)); for (let r = 0; r < N; r++) img.copy(raw, r * (N * 3 + 1) + 1, r * N * 3, (r + 1) * N * 3)
const ih = Buffer.alloc(13); ih.writeUInt32BE(N, 0); ih.writeUInt32BE(N, 4); ih[8] = 8; ih[9] = 2
fs.writeFileSync(process.argv[2]!, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]))
console.log('written')
