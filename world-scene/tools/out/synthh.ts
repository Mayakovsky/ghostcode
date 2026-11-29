import fs from 'node:fs'
import { Terrain } from '../terrain.ts'
const T = new Terrain(JSON.parse(fs.readFileSync('tools/out/ground-final.json', 'utf8')), 2, 0.3)
for (const i of JSON.parse(fs.readFileSync('tools/out/pad-lock.json', 'utf8'))) T.locked[i] = 1
for (const [x, z] of [[50, 50], [78, -41]]) console.log(`synth at ${x},${z}: ground ${T.heightAt(x + 256, z + 256).toFixed(2)} m`)
