import { readPng } from '../pngread.ts'
const { w, rgba } = readPng('data/map4-inner-lake.png')
const S = 1845 / 512
const at = (x: number, y: number) => { const ix = Math.round(22 + x * S), iy = Math.round(1931 - y * S); const o = (iy * w + ix) * 4; return [rgba[o], rgba[o + 1], rgba[o + 2]].join(',') }
// a vertical line through x = 60 (the west warrens), every 2 m from y 300 to 360
for (let y = 300; y < 360; y += 2) console.log(y, at(60, y))
