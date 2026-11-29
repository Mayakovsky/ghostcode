// c34 survey mode (Desk, 27 Nov): for walking and flying the city in the LOCAL PREVIEW only. Shift+F toggles it. While it is on the player has
// the Fly tier's locomotion (sprint, the big double jump, the slow glide) and the F booster: open the glider (jump, double jump, jump again,
// HOLD Space) and HOLD F to thrust along the camera's look direction (look up = climb, level = cruise, down = dive). It never runs in the
// deployed World: it switches itself on only when the realm reports isPreview. It lives outside src/halo (sync-halo.py rewrites that folder)
// and runs after the Halo's system (lower priority), so its locomotion settings win while it is on; it uses its own force source.
import { engine, Transform, AvatarLocomotionSettings, inputSystem, InputAction, PointerEventType, Physics, TextShape } from '@dcl/sdk/ecs'
import { Vector3, Color4 } from '@dcl/sdk/math'
import { getRealm } from '~system/Runtime'

const S = {
  walkSpeed: 5, jogSpeed: 11.7, runSpeed: 16.2, jumpHeight: 1.6, runJumpHeight: 2.2, doubleJumpHeight: 9, landCooldown: 0.25,
  flySink: 0.3, diveSink: 30,
  fwd: 30, hMax: 38, fyHold: 7, fyRising: 27, fyEase: 24, climbForce: 30, climbMax: 20, diveForce: 25, diveMax: 25,
  speedCap: 45, brake: 40, ceiling: 220, taper: 40
}

let allowed = false
let on = false
const THRUST = engine.addEntity()
const BRAKE = engine.addEntity()
let label: ReturnType<typeof engine.addEntity> | null = null
let prev: Vector3 | null = null
let vel = Vector3.Zero()
let diving = false

function setOn(v: boolean) {
  on = v
  Physics.removeForceFromPlayer(THRUST)
  Physics.removeForceFromPlayer(BRAKE)
  if (!on) AvatarLocomotionSettings.deleteFrom(engine.PlayerEntity) // the Halo rewrites its own settings next frame
  if (on && !label) {
    label = engine.addEntity()
    Transform.create(label, { parent: engine.PlayerEntity, position: Vector3.create(0, 2.6, 0) })
    TextShape.create(label, { text: 'SURVEY  (Shift+F off)', fontSize: 2, textColor: Color4.create(0.5, 1, 0.8, 1), outlineWidth: 0.1, outlineColor: Color4.Black() })
  }
  if (!on && label) { engine.removeEntity(label); label = null }
  console.log(`[survey] ${on ? 'ON' : 'off'}`)
}

function survey(dt: number) {
  if (!allowed) return
  if (inputSystem.isPressed(InputAction.IA_MODIFIER) && inputSystem.isTriggered(InputAction.IA_SECONDARY, PointerEventType.PET_DOWN)) setOn(!on)
  if (!on) return
  const t = Transform.getOrNull(engine.PlayerEntity)
  if (!t) return
  if (prev && dt > 0) {
    const m = Vector3.create((t.position.x - prev.x) / dt, (t.position.y - prev.y) / dt, (t.position.z - prev.z) / dt)
    if (Vector3.length(m) < 150) vel = Vector3.add(Vector3.scale(vel, 0.85), Vector3.scale(m, 0.15))
  }
  prev = Vector3.create(t.position.x, t.position.y, t.position.z)
  const h = Math.hypot(vel.x, vel.z)

  diving = false
  if (inputSystem.isPressed(InputAction.IA_SECONDARY)) {
    const cam = Transform.getOrNull(engine.CameraEntity)
    const look = Vector3.normalize(Vector3.rotate(Vector3.Forward(), (cam ?? t).rotation))
    const sinp = Math.max(-1, Math.min(1, look.y)), cosp = Math.sqrt(Math.max(0, 1 - sinp * sinp)), hl = Math.hypot(look.x, look.z)
    const ramp = Math.max(0, Math.min(1, (S.hMax - h) / 4))
    const fx = hl > 1e-4 ? (look.x / hl) * S.fwd * cosp * ramp : 0
    const fz = hl > 1e-4 ? (look.z / hl) * S.fwd * cosp * ramp : 0
    let fy = S.fyHold
    if (sinp > 0) {
      const w = Math.max(0, Math.min(1, sinp / 0.17))
      fy = vel.y < Math.min(S.climbMax, (S.climbMax * sinp) / 0.7) ? S.fyHold + (S.fyRising - S.fyHold) * w + S.climbForce * sinp : S.fyEase
    } else fy += S.diveForce * sinp * Math.max(0, Math.min(1, (S.diveMax + vel.y) / 3))
    if (fy > 0) fy *= Math.max(0, Math.min(1, (S.ceiling - t.position.y) / S.taper))
    diving = sinp < -0.17
    Physics.applyForceToPlayer(THRUST, Vector3.create(fx, fy, fz))
  } else Physics.removeForceFromPlayer(THRUST)

  const total = Vector3.length(vel)
  if (total > S.speedCap) { const u = Vector3.normalize(vel); Physics.applyForceToPlayer(BRAKE, Vector3.scale(u, -S.brake)) }
  else Physics.removeForceFromPlayer(BRAKE)

  AvatarLocomotionSettings.createOrReplace(engine.PlayerEntity, {
    walkSpeed: S.walkSpeed, jogSpeed: S.jogSpeed, runSpeed: S.runSpeed, jumpHeight: S.jumpHeight, runJumpHeight: S.runJumpHeight,
    doubleJumpHeight: S.doubleJumpHeight, hardLandingCooldown: S.landCooldown, glidingFallingSpeed: diving ? S.diveSink : S.flySink
  })
}

export function surveyMain() {
  getRealm({}).then((r) => {
    allowed = !!r.realmInfo?.isPreview
    console.log(`[survey] ${allowed ? 'preview: Shift+F toggles survey mode' : 'not a preview: survey mode disabled'}`)
  }).catch(() => { allowed = false })
  engine.addSystem(survey, -10, 'ghostcode-survey')
}
