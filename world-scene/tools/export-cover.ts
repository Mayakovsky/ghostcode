// Ghostcode World: write the Synth's cover map (the standing cover of src/layout.ts) for the World server.
// usage: node tools/export-cover.ts [out.json]   (default: world-cover.json here). Copy it to the server and point EMANATE_COVER_FILE at it.
import { writeFileSync } from 'node:fs'
import { coverBoxes, HALF } from '../src/layout.ts'
const out = process.argv[2] ?? 'world-cover.json'
const boxes = coverBoxes()
writeFileSync(out, JSON.stringify({ v: 1, half: HALF, boxes }) + '\n')
console.log(`wrote ${boxes.length} cover boxes to ${out}`)
