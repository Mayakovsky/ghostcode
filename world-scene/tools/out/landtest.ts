import { worldLanding } from '../../src/landing.ts'
import { LAKE } from '../../src/citydata.ts'
console.log('lake centre ->', worldLanding({ x: LAKE.x, y: 0, z: LAKE.z }), 'lake', LAKE)
console.log('dry spot stays ->', worldLanding({ x: 150, y: 0, z: 150 }))
console.log('edge clamp ->', worldLanding({ x: 400, y: 0, z: -300 }))
let bad = 0; for (let i = 0; i < 20000; i++) { const p = worldLanding({ x: (Math.random() - 0.5) * 520, y: 0, z: (Math.random() - 0.5) * 520 }); if (Math.abs(p.x - LAKE.x) < LAKE.w / 2 - 15 && Math.abs(p.z - LAKE.z) < LAKE.d / 2 - 15) bad++ }
console.log('random landings deep inside the lake box:', bad)
