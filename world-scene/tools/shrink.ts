// c34 (Desk, 27 Nov: keep the Factory tower; shrink the textures inside any model file over 300 KB): re-encodes a GLB's big embedded images
// with ffmpeg and repacks the file. Base-colour images: JPEG at up to 512 px (an 8-bit PNG when the material blends or cuts out with alpha);
// normal and other maps: JPEG at 256 px. Images under 100 KB are left as they are. Geometry, accessors and materials are untouched.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

export function shrinkGlb(file: string): { before: number; after: number } {
  const b = fs.readFileSync(file), jl = b.readUInt32LE(12), g = JSON.parse(b.toString('utf8', 20, 20 + jl))
  const bo = 20 + jl, bl = b.readUInt32LE(bo), bin = b.subarray(bo + 8, bo + 8 + bl)
  if (!g.images?.length) return { before: b.length, after: b.length }
  // which images are base colours, and does their material use alpha
  const texImg = (ti: number) => g.textures?.[ti]?.source as number | undefined
  const base = new Set<number>(), alpha = new Set<number>()
  for (const m of g.materials ?? []) {
    const ti = m.pbrMetallicRoughness?.baseColorTexture?.index
    if (ti === undefined) continue
    const ii = texImg(ti)
    if (ii === undefined) continue
    base.add(ii)
    if (m.alphaMode === 'BLEND' || m.alphaMode === 'MASK') alpha.add(ii)
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shrink-'))
  const replace = new Map<number, Buffer>() // bufferView -> new bytes
  g.images.forEach((im: any, ii: number) => {
    if (im.bufferView === undefined) return
    const v = g.bufferViews[im.bufferView], data = bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)
    if (data.length < 100_000) return
    const src = path.join(tmp, `i${ii}${im.mimeType === 'image/png' ? '.png' : '.jpg'}`)
    fs.writeFileSync(src, data)
    const keepAlpha = alpha.has(ii), size = base.has(ii) ? 512 : 256
    const out = path.join(tmp, `o${ii}${keepAlpha ? '.png' : '.jpg'}`)
    const vf = `scale='min(${size},iw)':'min(${size},ih)'${keepAlpha ? ',format=rgba' : ''}`
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-vf', vf, ...(keepAlpha ? [] : ['-q:v', '4']), out])
    const nb = fs.readFileSync(out)
    if (nb.length < data.length) { replace.set(im.bufferView, nb); im.mimeType = keepAlpha ? 'image/png' : 'image/jpeg' }
  })
  fs.rmSync(tmp, { recursive: true, force: true })
  if (!replace.size) return { before: b.length, after: b.length }
  // repack every buffer view in order, the replaced ones with their new bytes (4-byte aligned)
  const chunks: Buffer[] = []
  let len = 0
  g.bufferViews.forEach((v: any, vi: number) => {
    const data = replace.get(vi) ?? bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)
    const pad = (4 - (len % 4)) % 4
    if (pad) { chunks.push(Buffer.alloc(pad)); len += pad }
    v.byteOffset = len; v.byteLength = data.length
    chunks.push(Buffer.from(data)); len += data.length
  })
  const nbin = Buffer.concat([...chunks, Buffer.alloc((4 - (len % 4)) % 4)])
  g.buffers[0].byteLength = nbin.length
  let js = Buffer.from(JSON.stringify(g), 'utf8')
  js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)])
  const hdr = Buffer.alloc(12); hdr.writeUInt32LE(0x46546c67, 0); hdr.writeUInt32LE(2, 4); hdr.writeUInt32LE(12 + 8 + js.length + 8 + nbin.length, 8)
  const jh = Buffer.alloc(8); jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4e4f534a, 4)
  const bh = Buffer.alloc(8); bh.writeUInt32LE(nbin.length, 0); bh.writeUInt32LE(0x004e4942, 4)
  const outBuf = Buffer.concat([hdr, jh, js, bh, nbin])
  fs.writeFileSync(file, outBuf)
  return { before: b.length, after: outBuf.length }
}
