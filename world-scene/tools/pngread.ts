// a small PNG reader (8-bit RGB / RGBA, non-interlaced): enough for Desk's map images. Returns RGBA.
import fs from 'node:fs'
import zlib from 'node:zlib'

export function readPng(file: string): { w: number; h: number; rgba: Uint8Array } {
  const b = fs.readFileSync(file)
  let o = 8, w = 0, h = 0, ct = 0
  const idat: Buffer[] = []
  while (o < b.length) {
    const len = b.readUInt32BE(o), t = b.toString('latin1', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + len)
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); if (d[8] !== 8 || d[12] !== 0) throw new Error('only 8-bit non-interlaced'); ct = d[9]! }
    else if (t === 'IDAT') idat.push(d)
    else if (t === 'IEND') break
    o += 12 + len
  }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 0
  if (!bpp) throw new Error('only RGB / RGBA, colour type ' + ct)
  const raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp
  const px = new Uint8Array(stride * h)
  for (let r = 0; r < h; r++) {
    const f = raw[r * (stride + 1)]!, src = r * (stride + 1) + 1, dst = r * stride
    for (let i = 0; i < stride; i++) {
      const x = raw[src + i]!, a = i >= bpp ? px[dst + i - bpp]! : 0, up = r > 0 ? px[dst - stride + i]! : 0, c = r > 0 && i >= bpp ? px[dst - stride + i - bpp]! : 0
      let v = x
      if (f === 1) v = x + a
      else if (f === 2) v = x + up
      else if (f === 3) v = x + ((a + up) >> 1)
      else if (f === 4) { const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c); v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? up : c) }
      px[dst + i] = v & 255
    }
  }
  if (bpp === 4) return { w, h, rgba: px }
  const rgba = new Uint8Array(w * h * 4)
  for (let i = 0; i < w * h; i++) { rgba[i * 4] = px[i * 3]!; rgba[i * 4 + 1] = px[i * 3 + 1]!; rgba[i * 4 + 2] = px[i * 3 + 2]!; rgba[i * 4 + 3] = 255 }
  return { w, h, rgba }
}
