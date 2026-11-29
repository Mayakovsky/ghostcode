// Ghostcode World (hiddenforces.dcl.eth, V0 test scene): the arena. c34: Map 4 "Inner Lake", 32 x 32 parcels (-16..15 on both axes), base
// parcel 0,0, so scene coordinates are world coordinates and the middle of the World is 0,0 (the lake). The city comes from the generator
// (tools/city-gen.ts -> src/citydata.ts and models/): the terraced ground (terrain GLBs from Desk's terrace plan), the lake, the pack models. Every
// walkable or blocking piece has a collider (the GLBs carry their own).
import { engine, Transform, MeshRenderer, MeshCollider, Material, TextShape, GltfContainer, SkyboxTime, VisibilityComponent, type Entity } from '@dcl/sdk/ecs'
import { Vector3, Color4, Quaternion } from '@dcl/sdk/math'
import { CITY_HALF, MODELS, LAKE, PROPS, SPAWN, BOXES, WATER_Y, CULL, CULL_M } from './citydata'

export const HALF = CITY_HALF

function sign(pos: Vector3, text: string, size: number, color: Color4, rotY = 0) {
  const e = engine.addEntity()
  Transform.create(e, { position: pos, rotation: Quaternion.fromEulerDegrees(0, rotY, 0) })
  TextShape.create(e, { text, fontSize: size, textColor: color, outlineWidth: 0.1, outlineColor: Color4.Black() })
  return e
}

function collider(x: number, y: number, z: number, w: number, h: number, d: number) {
  const e = engine.addEntity()
  Transform.create(e, { position: Vector3.create(x, y, z), scale: Vector3.create(w, h, d) })
  MeshCollider.setBox(e)
  return e
}

export function buildWorld() {
  // a fixed early-afternoon sky (Desk, 27 Nov: the dawn light tinted the whole city salmon); scene.json skyboxConfig says the same for the World
  SkyboxTime.createOrReplace(engine.RootEntity, { fixedTime: 46800 })
  // the ground is the terrain (c34 terraces): 16 GLBs in PROPS below, each a 128 m tile of the height field with the painted ground on it and its
  // own collider. The water: one plane over the lake's bounding box at WATER_Y (the terrain hides it everywhere but the lake)
  const water = engine.addEntity()
  Transform.create(water, { position: Vector3.create(LAKE.x, WATER_Y, LAKE.z), rotation: Quaternion.fromEulerDegrees(90, 0, 0), scale: Vector3.create(LAKE.w, LAKE.d, 1) })
  MeshRenderer.setPlane(water)
  Material.setPbrMaterial(water, { albedoColor: Color4.create(0.12, 0.33, 0.45, 1), roughness: 0.35, metallic: 0, specularIntensity: 0.4, emissiveColor: Color4.create(0.04, 0.14, 0.22, 1), emissiveIntensity: 0.5 })

  // the World's edge: invisible walls the whole height of the terraces and above (the ground at the edge is 0 to 14 m high)
  for (const [x, z, w, d] of [[0, -CITY_HALF + 0.25, 2 * CITY_HALF, 0.5], [0, CITY_HALF - 0.25, 2 * CITY_HALF, 0.5], [-CITY_HALF + 0.25, 0, 0.5, 2 * CITY_HALF], [CITY_HALF - 0.25, 0, 0.5, 2 * CITY_HALF]] as const) collider(x, 20, z, w, 40, d)

  // the props: Genesis City trees, lamp posts, benches; the buildings (Fantasy, Cyberpunk, Western, Sci-Fi, Gallery, Genesis pack models, with their own colliders)
  const cullable = new Set(CULL), small: { e: Entity; x: number; z: number; on: boolean }[] = []
  for (const [m, x, y, z, rotY, sx, sy, sz] of PROPS) {
    const e = engine.addEntity()
    Transform.create(e, { position: Vector3.create(x!, y!, z!), rotation: Quaternion.fromEulerDegrees(0, rotY!, 0), scale: Vector3.create(sx!, sy!, sz!) })
    GltfContainer.create(e, { src: MODELS[m!]! })
    if (cullable.has(m!)) small.push({ e, x: x!, z: z!, on: true })
  }
  // light culling (Desk's pool doc s.1.5): the small street and dressing models are hidden beyond CULL_M from the player, checked twice a
  // second; only the ones that change are written
  let cullT = 0
  engine.addSystem((dt) => {
    cullT += dt
    if (cullT < 0.5) return
    cullT = 0
    const p = Transform.getOrNull(engine.PlayerEntity)?.position
    if (!p) return
    const r2 = CULL_M * CULL_M
    for (const s of small) {
      const on = (s.x - p.x) ** 2 + (s.z - p.z) ** 2 < r2
      if (on !== s.on) { s.on = on; VisibilityComponent.createOrReplace(s.e, { visible: on }) }
    }
  }, -20, 'ghostcode-cull')

  // the buildings' hidden colliders (floors, walls, shells): never drawn; every building one sees is pack models (PROPS above)
  for (const [, x, y, z, sx, sy, sz, rotY] of BOXES) {
    const e = collider(x!, y!, z!, sx!, sy!, sz!)
    Transform.getMutable(e).rotation = Quaternion.fromEulerDegrees(0, rotY!, 0)
  }

  // a short pier from the spawn out over the lake (Desk, 27 Nov), under the signs
  {
    const deck = SPAWN.y // the pier's deck is level with the shore at the spawn (c34 terraces: the shore stands above the water)
    const e = collider(SPAWN.x, deck - 0.15, SPAWN.z + 8.5, 3, 0.3, 13)
    MeshRenderer.setBox(e)
    Material.setPbrMaterial(e, { albedoColor: Color4.create(0.45, 0.32, 0.2, 1), roughness: 0.9, metallic: 0 })
    for (const dx of [-1.4, 1.4]) for (const dz of [4, 9, 14]) {
      const post = collider(SPAWN.x + dx, (deck - 0.3) / 2, SPAWN.z + dz, 0.25, Math.max(0.3, deck - 0.3), 0.25) // from the lake bed up to the deck
      MeshRenderer.setBox(post)
      Material.setPbrMaterial(post, { albedoColor: Color4.create(0.3, 0.2, 0.12, 1), roughness: 0.9 })
    }
  }

  // the signs, 12 m in front of the spawn (on the lake's south shore, facing north over the water), rotY 0 (180 read mirrored here, 27 Nov)
  const sx = SPAWN.x, sz = SPAWN.z + 12
  sign(Vector3.create(sx, SPAWN.y + 6.9, sz), 'GHOSTCODE', 8, Color4.create(0.6, 0.9, 1, 1), 0)
  sign(Vector3.create(sx, SPAWN.y + 5.1, sz),
    'Find the glowing bubble and step into it.\nHold E for 1.5 s to join, then chase the Synth\nand run into it. 3 rounds.\nPress 4: signal flare.  E: Discharge Trap.  F (Fly): boost.',
    1.8, Color4.White(), 0)
  sign(Vector3.create(sx, SPAWN.y + 3.0, sz),
    'Privacy: before you join, nothing about you is sent.\nAfter you join, this scene sends your wallet address, name and\nposition to ghostcode.hiddenforces.net while you play.\nDetails: ghostcode.hiddenforces.net/privacy   Hold Ctrl+Shift+E to stop.',
    1.5, Color4.create(0.85, 0.88, 0.95, 1), 0)
}
