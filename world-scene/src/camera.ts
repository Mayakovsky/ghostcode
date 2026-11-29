// Video cameras (Forces, 28 Nov: the second camera view for the Halo video, without a second avatar or wallet). The scene takes over the
// player's own view with an SDK7 VirtualCamera, so the footage comes from the real app. One view at a time; the player keeps driving.
// Ctrl + 1..4 picks a camera; the same chord again (or Ctrl + another) switches; Ctrl + the active key returns to the normal camera.
// Ctrl is the client's Walk key: while it is held the Halo ignores the plain number keys (game.ts), and the Halo uses Ctrl only with E.
//   Ctrl+1  CHASE   behind and above the player, smoothed, looking at the player; it follows the player's facing 1.5 s behind (headLagSec)
//   Ctrl+2  LOW     fixed on the ground a few metres in front of where the player stood when it was pressed, looking up at the player (S4 blast)
//   Ctrl+3  SYNTH   over the Synth's shoulder, looking at the player (the "second avatar" view); falls back to CHASE when no Synth is in view
//   Ctrl+4  ORBIT   a slow, wide circle around the player, looking at the player (S1/S12 wides)
//   Ctrl+Shift+1  AERIAL        high above and behind the player, following, looking down at the player (Desk d221b4fa)
//   Ctrl+Shift+2  AERIAL SYNTH  high above and behind the Synth, following it, looking down at the Synth; falls back to AERIAL with no Synth
//   Ctrl+Shift+3  FIRST PERSON  the player's own first-person view (a CameraModeArea carried on the player), for the first-person full run
// Ctrl+Shift with a number is free too: the Halo's Shift+number test keys need Shift WITHOUT Ctrl, and Ctrl+Shift is used only with E.
// Owner only (Desk, 28 Nov): the chords do nothing unless the signed-in wallet is the World's owner (OWNER below, the owner listed by the
// worlds content server for hiddenforces.dcl.eth). Clean exit: off removes the virtual camera and hands the view back to the player's own
// camera; it also switches off by itself if the player entity goes away. The game keeps running underneath: this module only moves a camera,
// it never touches input, locomotion or the Halo's state.
// Lives outside src/halo (sync-halo.py rewrites that folder). No on-screen text: nothing shows in the takes. Note: while a camera is on, the
// Halo's F booster steers by this camera's look direction (it reads engine.CameraEntity), so use CHASE for booster flight.
import { engine, Transform, MainCamera, VirtualCamera, CameraModeArea, CameraType, AvatarBase, PlayerIdentityData, inputSystem, InputAction, PointerEventType } from '@dcl/sdk/ecs'
import { Vector3, Quaternion } from '@dcl/sdk/math'

const OWNER = '0xc1921b07527832e7453b6fd465ea664723cfee32' // hiddenforces.dcl.eth owner (worlds content server /permissions)

type Mode = 'off' | 'chase' | 'low' | 'synth' | 'orbit' | 'aerial' | 'aerialSynth' | 'firstPerson'
const KEYS: [InputAction, Mode][] = [
  [InputAction.IA_ACTION_3, 'chase'],
  [InputAction.IA_ACTION_4, 'low'],
  [InputAction.IA_ACTION_5, 'synth'],
  [InputAction.IA_ACTION_6, 'orbit']
]
const SHIFT_KEYS: [InputAction, Mode][] = [
  [InputAction.IA_ACTION_3, 'aerial'],
  [InputAction.IA_ACTION_4, 'aerialSynth'],
  [InputAction.IA_ACTION_5, 'firstPerson']
]
const C = {
  chaseBack: 6.5, chaseUp: 2.6, chaseEase: 4, // m, m, 1/s
  lowAhead: 5, lowUp: 0.35, lowFov: 72,
  synthBack: 2.2, synthUp: 1.9, synthSide: 0.7, synthEase: 6,
  orbitR: 24, orbitUp: 12, orbitDegPerSec: 7,
  aerialBack: 16, aerialUp: 14, aerialEase: 2.5, aerialFov: 45, // a drone chase about 40 degrees down (takes 1-2: 24 m up clipped the tall cluster; 38 m overhead made the avatars specks)
  chestY: 1.2, transitionSec: 0.8, fov: 60,
  headLagSec: 1.5 // CHASE and AERIAL follow the player's facing this far behind (Desk ea3ebf54): no whip-around on turns, also through the blast and glide
}

let mode: Mode = 'off'
const cam = engine.addEntity()
const target = engine.addEntity() // the look-at point, kept on the player's chest every frame
let camPos: Vector3 | null = null
let lowPos: Vector3 | null = null
let orbitDeg = 0
let headAng: number | null = null // the lagged facing (radians, atan2(x, z)) that CHASE and AERIAL sit behind
const fpArea = engine.addEntity() // first person: a camera-mode area that travels with the player
let owner: boolean | null = null // null until the player's identity is known

function isOwner(): boolean {
  if (owner !== null) return owner
  const id = PlayerIdentityData.getOrNull(engine.PlayerEntity)
  if (!id?.address) return false
  owner = id.address.toLowerCase() === OWNER
  console.log(`[camera] ${owner ? 'owner: Ctrl+1..4 cameras on' : 'not the owner: cameras off'}`)
  return owner
}

function synthPos(): Vector3 | null {
  for (const [e, ab] of engine.getEntitiesWith(AvatarBase)) {
    if (e === engine.PlayerEntity || !/synth/i.test(ab.name)) continue
    const t = Transform.getOrNull(e)
    if (t) return t.position
  }
  return null
}

function setMode(m: Mode) {
  mode = m
  camPos = null
  headAng = null
  if (m === 'firstPerson') {
    MainCamera.createOrReplace(engine.CameraEntity, { virtualCameraEntity: undefined })
    VirtualCamera.deleteFrom(cam)
    Transform.createOrReplace(fpArea, { parent: engine.PlayerEntity })
    CameraModeArea.createOrReplace(fpArea, { area: Vector3.create(6, 8, 6), mode: CameraType.CT_FIRST_PERSON })
    console.log('[camera] firstPerson')
    return
  }
  CameraModeArea.deleteFrom(fpArea)
  if (m === 'off') {
    // clean exit: unset the main camera's virtual camera (the player's own camera comes back) and remove the camera component
    MainCamera.createOrReplace(engine.CameraEntity, { virtualCameraEntity: undefined })
    VirtualCamera.deleteFrom(cam)
    console.log('[camera] off')
    return
  }
  const fov = m === 'low' ? C.lowFov : m === 'aerial' || m === 'aerialSynth' ? C.aerialFov : C.fov
  VirtualCamera.createOrReplace(cam, { lookAtEntity: target, fov, defaultTransition: { transitionMode: VirtualCamera.Transition.Time(C.transitionSec) } })
  MainCamera.createOrReplace(engine.CameraEntity, { virtualCameraEntity: cam })
  console.log(`[camera] ${m}`)
}

function ease(from: Vector3 | null, to: Vector3, rate: number, dt: number): Vector3 {
  if (!from) return to
  return Vector3.lerp(from, to, Math.min(1, rate * dt))
}

function cameraSystem(dt: number) {
  if (!isOwner()) return
  if (inputSystem.isPressed(InputAction.IA_WALK)) {
    for (const [a, m] of inputSystem.isPressed(InputAction.IA_MODIFIER) ? SHIFT_KEYS : KEYS) if (inputSystem.isTriggered(a, PointerEventType.PET_DOWN)) {
      const p = Transform.getOrNull(engine.PlayerEntity)
      if (m === 'low' && p) {
        const fwd = Vector3.rotate(Vector3.Forward(), p.rotation)
        lowPos = Vector3.create(p.position.x + fwd.x * C.lowAhead, p.position.y + C.lowUp, p.position.z + fwd.z * C.lowAhead)
      }
      if (m === 'orbit' && p) {
        const c = Transform.getOrNull(engine.CameraEntity)
        orbitDeg = c ? (Math.atan2(c.position.x - p.position.x, c.position.z - p.position.z) * 180) / Math.PI : 0
      }
      setMode(mode === m ? 'off' : m)
    }
  }
  if (mode === 'off' || mode === 'firstPerson') return
  const p = Transform.getOrNull(engine.PlayerEntity)
  if (!p) { setMode('off'); return }
  const chest = Vector3.create(p.position.x, p.position.y + C.chestY, p.position.z)
  Transform.createOrReplace(target, { position: chest })

  let want: Vector3
  let rate = 0
  const fwd = Vector3.rotate(Vector3.Forward(), p.rotation)
  const fh = Math.hypot(fwd.x, fwd.z) > 1e-3 ? Vector3.normalize(Vector3.create(fwd.x, 0, fwd.z)) : Vector3.Forward()
  const fa = Math.atan2(fh.x, fh.z)
  if (headAng === null) headAng = fa
  else { let e = fa - headAng; e = ((e + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; headAng += e * Math.min(1, dt / C.headLagSec) }
  const hd = Vector3.create(Math.sin(headAng), 0, Math.cos(headAng)) // lagged heading: the camera eases round behind a turn
  const s = mode === 'synth' || mode === 'aerialSynth' ? synthPos() : null
  if (mode === 'aerialSynth' && s) {
    // above and behind the Synth on the line from the player (so the player, when near, is in the frame beyond it); look at the Synth
    Transform.createOrReplace(target, { position: Vector3.create(s.x, s.y + C.chestY, s.z) })
    const away = Vector3.create(s.x - p.position.x, 0, s.z - p.position.z)
    const d = Math.hypot(away.x, away.z)
    const u = d > 1e-3 ? Vector3.scale(away, 1 / d) : fh
    want = Vector3.create(s.x + u.x * C.aerialBack, s.y + C.aerialUp, s.z + u.z * C.aerialBack)
    rate = C.aerialEase
  } else if (mode === 'aerial' || mode === 'aerialSynth') {
    want = Vector3.create(p.position.x - hd.x * C.aerialBack, p.position.y + C.aerialUp, p.position.z - hd.z * C.aerialBack)
    rate = C.aerialEase
  } else if (mode === 'low') want = lowPos ?? chest
  else if (mode === 'orbit') {
    orbitDeg = (orbitDeg + C.orbitDegPerSec * dt) % 360
    const r = (orbitDeg * Math.PI) / 180
    want = Vector3.create(p.position.x + Math.sin(r) * C.orbitR, p.position.y + C.orbitUp, p.position.z + Math.cos(r) * C.orbitR)
  } else if (s) {
    // behind the Synth on the line from the player, a little to its right: the Synth's shoulder in the frame, the player beyond it
    const away = Vector3.create(s.x - p.position.x, 0, s.z - p.position.z)
    const d = Math.hypot(away.x, away.z)
    const u = d > 1e-3 ? Vector3.scale(away, 1 / d) : fh
    const right = Vector3.create(u.z, 0, -u.x)
    want = Vector3.create(s.x + u.x * C.synthBack + right.x * C.synthSide, s.y + C.synthUp, s.z + u.z * C.synthBack + right.z * C.synthSide)
    rate = C.synthEase
  } else {
    want = Vector3.create(p.position.x - hd.x * C.chaseBack, p.position.y + C.chaseUp, p.position.z - hd.z * C.chaseBack)
    rate = C.chaseEase
  }
  camPos = rate > 0 ? ease(camPos, want, rate, dt) : want
  Transform.createOrReplace(cam, { position: camPos, rotation: Quaternion.Identity() })
}

export function cameraMain() {
  engine.addSystem(cameraSystem, -20, 'ghostcode-video-camera')
}
