# Ghostcode

**Hide-and-Seek across all of Decentraland's Genesis City.** An AI-run avatar, the **Synth**, has escaped and is hiding in the city. Players put on a free smart wearable, the **Ghostcode Halo**, and hunt it down. Play **Solo** or **Co-op**: everyone who joins is on the same side. (Multiplayer, Hunters against Helpers, is built but switched off in this release.)

- **The city is the board.** No parcels are rented or built. A blast throws every player into the sky at the start of each round, and you land somewhere new in Genesis City.
- **A real avatar as the Synth.** It is a logged-in avatar named "Synth (AI)", driven by our server, not a scene prop. It runs, hides on high or low ground, and uses glider to evade the players.
- **The Halo carries the game.** One wearable, free to every player. All effects and sounds are packed inside. Each round raises everyone's power: **Sprint**, then **Jump** (double jump and glide), then **Fly**.
- **A stock avatar until you choose to play.** The Halo changes nothing and sends nothing about you until you step into the Ghostcode fire.
- **Other people's land is part of the game.** Scenes that block smart wearables become dead zones; the Halo warns you automatically as you reach them.

The full design is in [`design/gdd.md`](design/gdd.md), written to DCL's Creator Success GDD template.

## Status

- **The Halo v2** (build `c31-v2-final2`) is uploaded to the collection **Ghostcode Test** as **Ghostcode Halo** and awaiting review by DCL's curators; the approved v1 (`c31-final7`) stays live until then. It is a free giveaway.
- **Two emotes**, **Ghostcode Beacon** and **Ghostcode Breathe**, are published in the collection **Ghostcode Emotes**, approved, and free on the marketplace.
- **The Synth** runs as a real avatar on **Zone** (DCL's staging copy of the city) and collides with real buildings. It moves to production Genesis City once the Halo is approved.
- **Test scene for Creator Success:** the World **hiddenforces.dcl.eth** ("Echo City", a town built to approximate a portion of Genesis City) — [play in the browser](https://play.decentraland.org/?NETWORK=mainnet&position=0,0&realm=hiddenforces.dcl.eth), or type `/goto hiddenforces.dcl.eth` in the Decentraland client.

## How a match goes

1. **Join.** The Synth calls players into the Ghostcode fire ("Step into the Ghostcode fire to join."). Near it the screen says "Step inside to join". Step into the fire: the screen says "Brace yourself" and a voice counts down from ten. Step out before the countdown ends and you are out again. A player who joins in the last three seconds adds one second. Distant players will see a red portal appearing near them. Or call the game yourself: press `E` (or play the Ghostcode Beacon emote). A Ghostcode fire opens where you stand and waits ten seconds for company (nobody comes: you play solo), your halo's light bursts off you, and every wearer within 500 m sees a flare and a line to you, and anyone who answers the same way is brought to the Ghostcode fire with you.
2. **Blast.** Everyone who joined is thrown high into the sky on a smoke trail and glides down somewhere new.
3. **Hunt.** A tall pale-cyan column, the **Glimpse**, shows where the Synth now stands. Race there to pick up his trail.
4. **Charge.** Get within 5 m of the Synth. Solo, one touch charges it. In a group, the touches must come from different players on your side (three, or your whole side if it is smaller), each within 10 s of the last: the Synth slows, then freezes. A portal swallows it. Round won.
5. **Ascension.** After three rounds the freed Synth rises into the sky, and the players who caught it rise with it. You drift down beside a fourth fire: "I'm free! Will you help another escape? Stay in the fire." Stay in it and the next game starts at round one. If nobody stays, the fire burns out; walk up to the Synth to light a new one. After three minutes the Synth goes home.

| Mode | Players | How it plays |
|---|---|---|
| **Solo** | 1 | You chase the Synth alone across three rounds. |
| **Co-op** | 2–5 | Everyone on one side; spread out and guide each other with Signal Flares. |
| **Multiplayer** | 6+ | Switched off in this release (Hunters against Helpers, at least 3 a side, is built and tested). |

## Keys

| Key | When | What it does |
|---|---|---|
| Walk into the Ghostcode fire or a red call portal | not joined | Join the game (no key) |
| `E` | no game running, or a call is up | **Beacon**: plays the Ghostcode Beacon emote (what other players see), opens a Ghostcode fire where you stand (it waits ten seconds for company) and sends a signal. With no call open it calls everyone within 500 m; while someone's call is up it answers it: you join and arrive at the Ghostcode fire from above |
| `1` (hold 2 s) | joined, match playing | Re-throw: blast yourself again (cooldown) |
| `2` | in a match | Place a Discharge Trap: anyone who comes within 5 m drops a power level for 10 s (it skips the player who placed it) |
| `3` | in a match, plumes left | Signal Flare: a plume in the sky where you stand, so others can find the spot |
| `4` (hold 3 s) | any time | Leave the game: powers and sending pause while you hold it; step into the Ghostcode fire again to rejoin |
| `F` (hold) | round 3 | Boost: thrust along where the camera looks |
| `Space` | in the air / double-tap | Open your glider / double jump |
| Stay in the fourth fire | after the Ascension | Start the next game |

## Privacy

The Halo sends nothing about you until you join or send a signal. Within 100 m of a game it only shows you the Ghostcode fire and the countdown. Stepping into Ghostcode joins you; while joined it sends your wallet address, name and position to our game server. Hold `4` for 3 seconds to leave. Keeping this wearable equipped lets other players send you anonymous game signals; take it off to stop. Playing the Ghostcode emote (or pressing E) sends your position once so others can see your signal. It asks two permissions, `USE_FETCH` and `ALLOW_TO_TRIGGER_AVATAR_EMOTE` (to play the Ghostcode emotes, Beacon and Breathe, on your own avatar). The full notice, and how to have your data deleted: <https://ghostcode.hiddenforces.net/privacy>

## Repo map

| Path | What it is |
|---|---|
| `design/gdd.md` | Game design document (DCL GDD template + appendices) |
| `halo/` | The Halo smart wearable: scene code in `src/` (game layer, effects, sounds, server link), `wearable.json`, model, thumbnail, packed audio; `PROTOCOL.md` describes the server link |
| `game-server/` | The game server: match rules, the Synth's brain and navigation, the Halo control channel and kill switch, the privacy notice |
| `halo-tools/` | Builder-rule validator, zip and texture checks, physics simulations, a unit test harness with a fake SDK, model, thumbnail, texture and tone generators |
| `media/` | Showcase clip and thumbnail |

The Synth's client is a separate repo: a fork of [`decentraland/bevy-explorer`](https://github.com/decentraland/bevy-explorer), branch `emanate/synth-client` ([Mayakovsky/bevy-explorer](https://github.com/Mayakovsky/bevy-explorer)).

## Build and test

- **Pack the Halo:** `cd halo && npm install && npm run pack` (writes `smart-wearable.zip` for DCL's Builder).
- **Check the zip:** `python halo-tools/validate_zip.py halo/smart-wearable.zip` (the Builder's rules).
- **Unit tests:** `halo-tools/unit/` runs the Halo's logic against a fake SDK.
- **Game server:** `node game-server/src/server.ts`; tests: `node --test game-server/test/*.test.ts` (see `game-server/README.md`).

## Sound credits

All sounds are public domain (CC0) or CC BY 4.0, from Freesound: qubodup, DneproMan, Glitchedtones, FreqMan, j_soundeffects, csengeri, DefySolipsis, Iwiploppenisse, CAT-FOX_ALEX, solarpsychedelic, metrostock99. The full list, per sound, is in [`halo/audio/AUDIO-CREDITS.md`](halo/audio/AUDIO-CREDITS.md). "Horn on 1979 Mercury Zephyr Sedan" by j_soundeffects and "dun dun dun synth" by FreqMan are used under CC BY 4.0.

## Contact

Hidden Forces — Discord `hiddenforces`

## Licence

No licence has been chosen yet.
