import fs from 'node:fs'
import { Terrain } from '../terrain.ts'
const T = new Terrain(JSON.parse(fs.readFileSync('tools/out/ground-final.json', 'utf8')), 2, 0.3)
for (const i of JSON.parse(fs.readFileSync('tools/out/pad-lock.json', 'utf8'))) T.locked[i] = 1
const s = { x: 5 + 256, y: -35 + 256 }
const out: string[] = []
for (let dz = 0; dz <= 16; dz += 2) out.push(`z+${dz}: ground ${T.heightAt(s.x, s.y + dz).toFixed(2)}`)
console.log('deck top 1.55;', out.join('  '))
