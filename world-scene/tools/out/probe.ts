import { readPng } from '../pngread.ts'
const { w, h, rgba } = readPng('data/map4-inner-lake.png')
console.log(w, h)
const at = (x: number, y: number) => { const o = (y * w + x) * 4; return [rgba[o], rgba[o + 1], rgba[o + 2]].join(',') }
// scan the middle row and middle column for the field's edges (first/last pink-ish pixel)
const pink = (x: number, y: number) => { const o = (y * w + x) * 4; const r = rgba[o]!, g = rgba[o + 1]!, b = rgba[o + 2]!; return r > 220 && g > 170 && g < 215 && b > 190 && b < 230 }
const row = 1000, col = 900
let x0 = -1, x1 = -1, y0 = -1, y1 = -1
for (let x = 0; x < w; x++) if (pink(x, row)) { if (x0 < 0) x0 = x; x1 = x }
for (let y = 0; y < h; y++) if (pink(col, y)) { if (y0 < 0) y0 = y; y1 = y }
console.log('x', x0, x1, 'y', y0, y1, 'pink sample', at(x0 + 3, row), at(100, 100))
const hist = new Map<string, number>()
for (let y = y0; y < y1; y += 3) for (let x = x0; x < x1; x += 3) { const o = (y * w + x) * 4; const k = [rgba[o]! >> 3 << 3, rgba[o + 1]! >> 3 << 3, rgba[o + 2]! >> 3 << 3].join(','); hist.set(k, (hist.get(k) ?? 0) + 1) }
console.log([...hist].sort((a, b) => b[1] - a[1]).slice(0, 25))
