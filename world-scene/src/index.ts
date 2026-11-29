// Ghostcode World (hiddenforces.dcl.eth): the V0 test scene. The arena (world.ts) plus the Halo's own game code (src/halo, brought in by
// sync-halo.py from halo-build04: the c31 game logic and effects, talking to the World's own server process). No wearable is needed here:
// the scene runs the game for everyone who joins in the World.
import { buildWorld } from './world'
import { main as haloMain } from './halo/index'
import { surveyMain } from './survey'
import { cameraMain } from './camera'

export function main() {
  buildWorld()
  haloMain()
  surveyMain() // c34: preview-only survey mode (Shift+F)
  cameraMain() // 28 Nov: video cameras (Ctrl+1..4), the second camera view for the Halo video
}
