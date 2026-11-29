import { readPng } from '../pngread.ts'
import fs from 'node:fs'
import zlib from 'node:zlib'
const [src, dst, x0, y0, w, h, k] = process.argv.slice(2)
const I = readPng(src!), X = +x0!, Y = +y0!, W = +w!, Hh = +h!, K = +(k ?? 1)
const out = new Uint8Array(W * K * Hh * K * 4)
for (let r = 0; r < Hh * K; r++) for (let q = 0; q < W * K; q++) { const s = ((Y + Math.floor(r / K)) * I.w + X + Math.floor(q / K)) * 4, d = (r * W * K + q) * 4; for (let c = 0; c < 4; c++) out[d + c] = I.rgba[s + c]! }
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c })
const crc = (b: Buffer) => { let c = -1; for (const v of b) c = CRC[(c ^ v) & 255]! ^ (c >>> 8); return (c ^ -1) >>> 0 }
const ww = W * K, hh = Hh * K, raw = Buffer.alloc((ww * 4 + 1) * hh)
for (let r = 0; r < hh; r++) Buffer.from(out.buffer, r * ww * 4, ww * 4).copy(raw, r * (ww * 4 + 1) + 1)
const chunk = (t: string, d: Buffer) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b }
const ih = Buffer.alloc(13); ih.writeUInt32BE(ww, 0); ih.writeUInt32BE(hh, 4); ih[8] = 8; ih[9] = 6
fs.writeFileSync(dst!, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]))
