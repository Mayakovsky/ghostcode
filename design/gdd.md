# Ghostcode (GDD)

**Decentraland Creator Success Program**

|                           |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public experience title   | Ghostcode - IP & [Content Policy](https://decentraland.org/content/) status: owner declaration: Hidden Forces (the studio, signed by its sole developer); name screening: web search of US trademark records and game stores, 26 Nov 2026 — no registered GHOSTCODE mark found for video games or entertainment; similar marks exist in unrelated goods (GHOSTCODE for gate-control electronics, GHOSTCODES for social-media app software, GHOST CODE for physical clothing); a free 2D platformer "Ghost Code: Escape" (Crimson Equation, Steam, 2025) uses a similar name in games with a different genre; no Decentraland game of this name found. Audio: public-domain (CC0) and CC BY 4.0 sounds only, all credited; the halo model is our own placeholder |
| Deployment target         | Genesis City (the chase runs across the whole map, played through a free smart wearable). Test scene for this application: the World **hiddenforces.dcl.eth**, "Echo City", built to approximate a portion of Genesis City ([play it](https://play.decentraland.org/?NETWORK=mainnet&position=0,0&realm=hiddenforces.dcl.eth), or type `/goto hiddenforces.dcl.eth` in Decentraland). In the World the scene itself runs the game: no wearable is needed there                                                                                                                                                                                                                                                                                                  |
| Studio / team name        | Hidden Forces                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Date                      | 2026-11-30 (v2 texts 2026-12-11)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Contact (Discord + email) | Discord: hiddenforces; email: kidcopernicus@gmail.com                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

---

## 0. TL;DR

|                              |                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Player promise**           | You are a Hunter or a Helper. You chase a runaway AI avatar across Genesis City to catch it or set it free, while it hides and runs anywhere players can go.                                                                                                                                                                                                                                       |
| **Primary player**           | For desktop players who already explore Genesis City, arriving alone or with friends, looking for a fast chase they can drop into anywhere on the map.                                                                                                                                                                                                                                             |
| **Current status**           | Playable core loop. The free smart wearable, the **Ghostcode Halo Test**, is published (collection "Ghostcode Test", Polygon, 26 Nov 2026) and awaiting curator review. The Synth runs as a real avatar on Decentraland's Zone. Test scene in our World, with the real Synth in it: [hiddenforces.dcl.eth](https://play.decentraland.org/?NETWORK=mainnet&position=0,0&realm=hiddenforces.dcl.eth) |
| **Requested round**          | V0                                                                                                                                                                                                                                                                                                                                                                                                 |
| **Live at end of the round** | Any player who puts on the free Halo can find the roaming Synth in Genesis City and play Solo or Co-op matches of three rounds (Multiplayer is built but switched off in v2).                                                                                                                                                                                                                                                       |

---

## 1. Player Promise

**One-line promise**

You are a Hunter or a Helper. You chase a runaway AI avatar across Genesis City to catch it or set it free, while it flees across the map, hiding and running to avoid the players.

**One familiar comparison.**

It's like hide-and-seek, but the one hiding is an AI avatar, and the whole city is the board.

**Why this game**

Genesis City is huge, full of other people's work, and most of it goes unvisited. We wanted a game that sends players through all of it, with a story that lives inside Decentraland itself: a synthetic avatar that slipped its leash and is trying to survive.

---

## 2. First Minutes & How to Play

| Time                          | Player experience                                                                                                                                                                                                                                                                  |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **0–5 seconds after control** | You see the Synth, an avatar named "Synth (AI)", standing in the Ghostcode fire, calling "Step into the Ghostcode fire to join." (In the test World it stands beside the spawn; in Genesis City the roaming Synth comes to where players are.)                                             |
| **5–10 seconds**              | You walk into Ghostcode (or press E to open a fire where you stand): that joins you. 'Brace yourself', the visible countdown and a voice counting down from ten confirm it. The goal: catch the Synth.                                                                                                                                                                              |
| **10–60 seconds**             | A blast throws you high into the sky. You drop or glide down. A tall pale-cyan column, the Glimpse, shows where the Synth now stands. You race there to pick up its trail.                                                                                                         |
| **1–5 minutes**               | You find the Synth running and hiding. Run into it to charge it: alone, one touch is enough; in a group, up to three different players must touch it, each within 10 s of the last (it slows after the first touch and freezes after the second). A portal swallows it. Round won. |
| **5–15 minutes**              | Each round makes you and the Synth faster: sprint, then jump, then flight. Set Discharge Traps, fire Signal Flares for friends, grab Upgrade drops.                                                                                                                                |
| **Natural stopping point**    | After three rounds, the Ascension: the freed Synth rises into the sky with the players, who drift down beside a fourth fire ("I'm free! Will you help another escape? Stay in the fire."). Stay in it to go again from round one, or walk away; unattended, the fire burns out and after three minutes the Synth goes home.                                                                         |

**Player-facing How to Play**

- Step into Ghostcode (that is the join; no key)
- Run into the Synth to charge it (in a group, up to three of you, one after another)
- Friends flare its position and trap rivals

---

## 3. Core Loop

| #            | Step (verb)       | What the player does (Player input → what they see or hear → what changes)                                                                                                         | Why do it again?                                          |
| ------------ | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| 1            | **Join**          | Walk into the Ghostcode fire, or answer a Beacon call (press E: you arrive at the fire from above) → join sound, lobby countdown (every new player adds three seconds to the countdown; walking out before it ends un-joins) → you are in the match                                                                                                  | The Synth keeps calling new games across the city         |
| 2            | **Launch**        | Nothing to press → the blast throws everyone into the sky, smoke trails behind each player → you land somewhere new                                                                | Every blast drops you in a different part of the city     |
| 3            | **Hunt**          | Follow the Glimpse and friends' Signal Flares (key 4) → the Synth comes into view, running                                                                                         | The Synth picks new hiding spots on real, changing scenes |
| 4            | **Charge**        | Run into the Synth (Solo: one touch; Co-op and Multiplayer: up to three different players of one side, each within 10 s of the last) → it slows, then freezes, then a portal opens | Each round raises everyone's power level                  |
| 5 — optional | **Go again**      | After round 3, the Ascension; stay in the fourth fire → the next game starts at round 1 (v2; the side-picking replay portals return with Multiplayer)                                                                      | Switching sides changes your goal                         |

| | |
|---|---|
| **One complete loop takes** | One round: about 3–5 minutes (estimate, not yet measured with a group). The portal swallowing the Synth marks completion; the next blast follows. The earlier payoff is the blast itself, within the first minute. A full game (lobby, three rounds, replay portals) is about 10–15 minutes. |
| **Decision, challenge, or expression** | Where to search; whether to reveal yourself with a flare; where to lay a trap; whether to Hunt or Help; in Multiplayer, breaking the other side's charge. |
| **Shortest satisfying visit / typical session** | 10–15 minutes (one full game) / 20–40 minutes (two or three games, switching sides) |
| **Why repetition 10 remains appealing** | The map is Genesis City itself: other creators keep changing it, and the blast lands you somewhere different each time. The Synth's route finding means it hides somewhere new each round. |

**Pillars**

1. The whole city is the board.
2. The Synth is a real avatar, not a scene prop.
3. Stock avatar until you choose to play: the Halo changes nothing until you join or send a signal.

---

## 4. Why Players Come Back

### 4.1 The next-day (D1) sentence

> "A player who enjoyed their first session returns the next day (D1) because **every game blasts them into a part of Genesis City they have not seen yet, they can bring friends for Co-op or a full Multiplayer match** — which they know from their first game's landings and its replay portals. And the Synth remembers them: in Genesis City the roaming Synth greets a former Helper warmly and teases a former Hunter."

A weekly leaderboard is planned for week 3 of v1 (section 9); it is not built yet.

### 4.2 The progression chain

> **Win rounds → leaderboard place → a side (Hunter or Helper) with a record → a rivalry in the next Multiplayer game**

| Moment                                        | What persists or has been built?                                               | What becomes possible next?             | How can another player tell?                            |
| --------------------------------------------- | ------------------------------------------------------------------------------ | --------------------------------------- | ------------------------------------------------------- |
| **End of first session**                      | The Synth knows you as a returning player and remembers your last side         | A side to pick for next time            | `TBD:` the leaderboard (planned, week 3)                |
| **End of first week**                         | `TBD:` a weekly leaderboard place; earned reward wearables (planned)           | Multiplayer as a known Hunter or Helper | Leaderboard; reward wearables on your avatar            |
| **Week 3+ — what takes more than two weeks?** | `TBD:` a reward wearable collection (one new item a week? Twice a month? TBD.) | Completing the set                      | The wearables themselves, worn anywhere in Decentraland |

Powers earned in a match do not carry between sessions, so a new player is never behind on speed. What persists is recognition: the Synth's memory of you today; the leaderboard and planned reward wearables.

### 4.3 Two return hooks

| Selected hook | Exact trigger or timing | What the player anticipates | Reminder channel + no-reminder fallback |
|---|---|---|---|
| **1. Team / crew obligation (bring friends)** | Co-op from 2 players (Multiplayer from 6, switched off in v2); a Beacon (E) calls friends to your spot | Playing with their own group, as Hunters or Helpers, across new parts of the city | Friends invite each other; fallback: the roaming Synth calls games wherever players already are, and every Halo wearer sees the bubble |
| **2. Weekly leaderboard reset** | `TBD:` resets once a week | A fresh start and a rank inside the week | Decentraland Events listing `TBD:`; fallback: `TBD:` the leaderboard at every game end (planned with the leaderboard) |

---

## 5. Social by Design

|                                                   |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **The repeatable social loop - Coop/Multiplayer** | Player A fires a Signal Flare where they spot the Synth → Player B races there and joins the charge → together they complete the charge (up to three different players, each within 10 s) before the Synth escapes → the round win raises everyone's power, so the group stays together for the next blast.                                                                                                                                                                                                                                                                      |
| **The disappearance test**                        | Solo still works. Co-op and Multiplayer break: no flares to follow, no one to share a charge, no rival side to break your charge.                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| **From strangers to a group**                     | The Beacon (Appendix K) lets any wearer call a game: press E to send a Beacon (your avatar plays the Ghostcode Beacon emote, which is what others see), everyone nearby sees a flare and a line to you, and those who answer are brought together at the Ghostcode fire. The Ghostcode fire is the gathering point: everyone inside is joined together. Everyone sees everyone's blast trails and flares, so you can follow other players without talking.                                                                                                                                                                                                                                                                                                                                                                                                        |
| **Recognition & continuity**                      | Names show on avatars in the Ghostcode fire (a leaderboard is planned). In Multiplayer the game moves players between sides to balance them ("You were recruited as a double agent"). Between sessions: the Synth's memory of you (and, once built, the leaderboard).                                                                                                                                                                                                                                                                                                                    |
| **Quiet hours & player counts**                   | With nobody else online, a solo player enjoys the chase because the Synth itself responds: it runs, hides and glides away, and the game is complete alone. Social play becomes viable at 2 players (Co-op); the ideal group is 6–10; the target player count is 10 players. Tested count: 1 player plus the Synth, on Decentraland's Zone and in our client, and the Synth in our World on mainnet (26 Nov 2026); group tests are planned once the Halo is approved. The Synth goes looking for players and calls games near them, so a solo arrival meets others at the bubble. |
| **Drop-in / drop-out**                            | A late arrival far away can step into a red portal near them and join from where they stand. Anyone can leave at any time (hold 4 for 3 seconds); the match goes on for the rest.                                                                                                                                                                                                                                                                                                                                                                                               |
| **Visible play (the bystander test)**             | Players being blasted into the sky with smoke trails, and a pale column of light on the skyline: clearly something is being chased.                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| **Shareable play (the memorable moment)**         | The blast: a group of avatars thrown into the sky over Genesis City at once.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **Bring-a-friend**                                | When the Synth slips away with one touch left, you want a friend close enough to finish the charge. With friends, you split up, flare, and trap the Synth's escape routes.                                                                                                                                                                                                                                                                                                                                                                                                       |

---

## 6. Mobile-First

**Every core-loop verb on touch.**

| Core-loop verb | How it works with touch controls |
|---|---|
| Join | Walk into Ghostcode (no button needed); `TBD:` a touch button in place of holding 4 to leave |
| Launch | Automatic, no input |
| Hunt | Walking and jumping use the standard mobile controls; the Signal Flare and the trap need touch buttons `TBD:` |
| Charge | Touching the Synth is walking into it: no special input |
| Choose a side | Walk into a portal: no special input |

**UI plan.** The game uses almost no screen UI: the Ghostcode fire, the Glimpse, flares and portals are drawn in the world, and short text and sounds carry the rest. That suits a small screen.

**Performance.** `TBD:` targets not yet measured on mobile. Effects are capped (emitters and particles) so no setting can overload a client.

**Desktop-only dependencies.** Yes. The game is played through a smart wearable, and smart wearables run on the desktop client today. Porting smart wearables to the mobile client is a contribution we want to make. The game's code does not depend on desktop keys beyond its key bindings, so it can switch on for mobile without a redesign once touch buttons are added. The World test scene is an ordinary scene that runs the same game code itself, so it is the first place the game can reach mobile once touch buttons exist.

---

## 7. World, Look & Story

**Story / world**

A synthetic avatar, the Synth, has escaped and is hiding in Genesis City, trying to survive: it needs help, but it may be dangerous. Hunters try to capture it for study; Helpers try to set it free.

**Visual direction.** One particle system (fire, smoke, embers, glow) draws every effect over simple shapes, so the game reads as light and smoke on top of the city instead of new buildings. Signature screenshot: a pale-cyan column of light rising over the skyline while players fall from the sky on smoke trails.

---

## 8. Audience & Comparables

**Primary player + arrival context**

> For players who already enjoy exploring Genesis City, arriving alone or with friends, looking for a fast chase they can drop into anywhere on the map.

**How the first group arrives**

The roaming Synth is the advertisement: it walks up to groups of players wherever they are and calls a game. Friend invites and a Decentraland Event `TBD:` gather the first full Multiplayer group.

**Deliberately not for**

Players looking for combat or a fixed arena: no one is killed, and there is no single place to stand and wait.

### Comparables

| | Comparable A — Decentraland: **Cryocene** (Featured game) | Comparable B — outside Decentraland: **tag and hide-and-seek**, the playground games every player already knows |
|---|---|---|
| What we observed works | A large, multi-level field built from very few assets and simple terrain. Player actions cut to a handful (chop, carry, light) so the reward path is short and compulsive; the rest is exploration. A mystery revealed through play that changes the mission and pushes the player out of the known areas. Cinematics done with the in-world camera, not cut-screens. A board that regenerates, so it replays. | Rules that fit in one sentence and need no tutorial. Real-world movement and physics as the baseline: running, hiding, line of sight, a tag by touch. The thrill is spatial: not knowing where the quarry is, and the moment of being seen. It scales from two players to a crowd without changing the rules. |
| What does not fit our audience or context—and why | It is a solo game on a fixed, authored map; interest flattened after 20–30 plays. Its board is the dev's own parcels, and most Decentraland games we sampled were built the same way: cramped, good ideas hemmed in by the size of the game board. Our players are already walking Genesis City; the game has to meet them there, not in a box. | A fixed arena and human-only players: a Decentraland session has no guarantee that anyone else is online where you are, so a chase that needs a second human on the spot fails most of the time. |
| What we will do differently | Keep what works (few actions, exploration, in-world camera, a board that changes) and take the game board to the whole of Genesis City, led by an AI avatar, so the field is bigger and more varied than anything we could build ourselves. Rounds, roles and the Synth's hiding places change the game over time instead of a regenerated map. | The quarry is an AI avatar (the Synth), so the chase is always available solo and still scales to Co-op and Multiplayer when friends arrive. The controls stay the standard walk, jump and E; the Halo adds speed, flight and the Glimpse as earned abilities, not new buttons. |

---

## 9. 4 Week Plan (v1 scope)

| Week | What is playable / done |
|---|---|
| 1 — Prototype definition | The approved free Halo; the Synth on mainnet Genesis City; Solo matches open to everyone |
| 2 — Core interaction + first-group test | Co-op and Multiplayer group tests with 6–10 players; tuning from the results |
| 3 — Core systems refinement | The leaderboard; returning-player dialogue for the Synth; our own halo model |
| 4 — Playable release, including testing and deployment | The final Halo published; launch Event; first reward wearable |

**What keeps the experience changing after launch**

- Without building a new level, variation comes from Genesis City itself and the Synth's choice of hiding spots. If we plan updates, a new reward wearable arrives every week within our support capacity.
- If an update is skipped, the blast's random landings and the Synth's route finding still create variation.
- Powers reset every session, so a new player competes on equal terms from their first blast.
- One player behaviour that would change what we build next: whether players choose Helper or Hunter more often.

**Not building in v1**

Cinematics between rounds; the backup-dancer winner emote; points and daily caps; mobile support for the Halo. Cinematics come back first in v2. Standing non-goal: never killing the Synth, because the story is capture or rescue.

**Top risk + fallback.**

Top risk: landowner scenes that block smart wearables turn the Halo off inside them, so the Synth could hide where players lose their powers. Fallback: the Halo warns players automatically before they reach a dead zone, and the Synth's server can be told to avoid known dead zones.

---

# Appendices: design detail

These keep the full design. The sections above are the template summary. Updated 26 Nov 2026 to the published build (c31, the Ghostcode Halo Test). Where the appendices and the sections above differ, the sections above describe the build.

## Appendix A. The Halo

The Halo is one published wearable in the `top_head` slot (500-triangle budget; the current test model is a 192-triangle ring that passes every Builder rule). Its 3D model is what everyone sees. Its code, running on each player's own computer, draws everything else, and only game players see it.

- **Model (everyone sees it):** a distinctive halo, so players can spot each other from a distance.
- **Code (game players see it):** activated state, the tracking arrows called up with the number keys, the plumes, the energy effects around the whole body, and the boosts. Each player's halo draws the effects on every game player near them.
- **Upgrades are states on our server,** not new items: one fee, one curation review.
- **Joining (c31-final9, keys c31-final10):** equipping the Halo is the consent; it stays silent (sends nothing) until the wearer steps into Ghostcode or a red call portal. Within 100 m of a game (`join.nearRange`, server-settable) it shows the Ghostcode fire, the live countdown and one line: 'Step inside to join' / 'Brace yourself' and countdown. Walking out before the countdown ends un-joins; holding 4 for 3 s leaves. Keys: 1 held 2 s re-throws, 2 places a trap, 3 fires a Signal Flare, 4 held 3 s leaves, F held boosts in round 3; E is free. Everything tunable (radii, timings, texts, effect sizes and colours, feature switches) comes from the server: `docs/GHOSTCODE-HALO-SETTINGS.md`.

**Tracking hints on demand: arrows** `>>>` **(off in v0).** Since c30f the arrows are off by default: keys 1 and 2 do nothing in the published build, and the Glimpse Signal after every blast and the Signal Flares replace them. The code stays and the server can switch them back on. The design below is kept for that.

- **The look:** animated arrows like `>>>` running along the ground toward the target. When the player is airborne and more than a few metres above the ground, the arrows are drawn flat at foot level, pointing level toward the target.
- **Calling them up:** each colour has its own number key. Pressing it plays the arrows for **4 seconds**, followed by a **7-second cooldown**. The key itself tells the player what is being tracked (this also covers colourblind players).
- **Distance:** shown by the animation speed. The arrows run faster the closer the target is.
- **Drawn only for the wearer,** so scouting stays meaningful.

| Colour | Tracks                                          | Key                                  | How it shows                    |
| ------ | ----------------------------------------------- | ------------------------------------ | ------------------------------- |
| Red    | The Synth (it overloads the arrow inside 100 m) | 1                                    | On demand outside the radius    |
| Pink   | An upgrade drop inside an 80 m radius           | 2                                    | On demand inside the radius     |
| White  | Dead zones                                      | 3 switches these warnings off and on | Automatic, with a voice warning |
|        |                                                 |                                      |                                 |
|        |                                                 |                                      |                                 |

There is no tracking of other players. **Signal Flares (key 4)** let players signal their location to each other: a big fire at the base and dense black smoke stacked to the height limit, from where the player stands; it stays for 14 seconds and is visible to every player; each player gets three per round, and flare drops add more.

**Height.** The arrows stay flat by default, so players must look up and search upper floors.

**Text.** The halo briefly projects a short line when the story needs words; otherwise there is no standing text.

**Dead zones (warned).** Scenes that block smart wearables shut the halo off completely. The desktop app unloads it, so our state must survive a restart and be pulled back from the server. Our server maps every dead zone in advance from public scene settings; a voice says "approaching dead zone" and the white arrow plays toward the boundary before the edge (it triggers 10 m from the boundary or 2 seconds of travel away, whichever is further; key 3 switches these warnings off and on), then the halo goes silent. Lost thrust does not open the glider by itself; the player must press jump.

**Interference (not warned).** Scenes with their own movement rules override the halo at random. The halo fights for our boosts but respects their blocks (freezes, no-glide). The player hears a tingling electrical sound and the effects sputter. This interrupts chases by surprise, by design.

**What the halo can do, from DCL's desktop code (speed, jump, glide and flight are proven on Zone; the rest is untested):** a smart wearable counts as "inside its own scene" everywhere, and its bounds cover the whole map up to 330 m. So it can change run speed and jump height, apply thrust, set the time of day, move the camera and place effects anywhere in the city. Scenes the player walks into can override each of these.

## Appendix B. The Synth

### Entry: the roaming Synth

One Synth is both the advert and the front door. It roams Genesis City around the clock, drawn to activity, so the game goes looking for players instead of sitting in the Places menu. It goes to gatherings first, then groups, then individuals, using DCL's public stats on the busiest scenes and clusters of players.

**Behaviour rules**

- **Approach, never chase.** It drifts near, whispers at short intervals for a few minutes, adds a line or two in nearby chat, then wanders off if nobody engages.
- **Always a low whisper** whenever it is in-world. Being close is the natural limit.
- **Back off if told to.** A dismissal gives that player a day off. The AI must understand "no" in all its forms.
- **Quiet at events.** It hangs at the edges and never talks over a stage.
- **Crowd draw.** Seeing others engage pulls more people in, so there is no cap on re-approaching.

**Memory (tiered, small footprint)**

| Who | What we keep |
|---|---|
| Players | Whether and when they played, how it went, and which side they played last round (Hunter or Helper) |
| Anyone who talked to the Synth | Timestamp and a one-line summary |
| Anyone who dismissed it | A day-off timer |
| Everyone else, including guest accounts | Nothing: treated as a stranger |

Familiarity: whether someone has played before, and which side they played last round, switches the Synth's greeting from "help me, Stranger" to one of two familiar tones. Former Helpers get a warm line (for example "Please help me again"); former Hunters get a teasing one (for example "We'll see if you can catch me again!"). Final lines are written when the audio is recorded. No internet (IP) addresses are tracked.

**Orchestration layer.** A fixed script runs the stages: wander, approach, converse, trust, handoff, rift. The AI is called only in conversation and in-game. Whispers are pre-made audio.

**Tuning sliders (server-side)**

| Slider | Low | High |
|---|---|---|
| Eagerness | brief pass-by | lingers |
| Whisper rate | rare | constant |
| Baseline whisper | near-silent | audible |
| Skittishness | stands its ground | flees at first move |
| Revisit cooldown, person | short | long |
| Revisit cooldown, gathering | short | long |
| Crowd draw | ignores it | strong pull |
| Dismissal timer | hours | days |
| Crowd-size preference | flat | favours crowds |
| Question limit before "trust me" | few | many |

**The halo handoff.** Paths, built together:

1. **Base path:** a conversation starts, our server sends the halo through DCL's Rewards service, and the dialogue covers the delivery. DCL's own "reward on its way" and "reward arrived" notifications become story beats.
2. **Targeted invite plus open claim:** engaged wallets (recent collectors, event-badge holders, Exploration Games players, found from public data) get an in-character invite; anyone can claim in-world. DCL publicly said it "will NEVER do a sudden airdrop", so the claim stays voluntary and inside Decentraland.
3. **Proximity drop:** anyone near the Synth without a halo gets one, if DCL agrees.
4. **Base wearable:** an ask; it would remove the step entirely.

The player still has to put the halo on and approve DCL's permission prompt. The Synth walks them through it in character ("Open your pack. Put on what I gave you. Let it in."). The halo uses one kind of server access so the prompt lists a single line, and its name comes from the lore. Returning players skip straight to "Put it on again." Mobile players can talk to the Synth but get an in-character "you cannot help me yet".

### Lore

Decentraland's network recently experienced some anomalous server activity. Developers are looking into it but the details are being kept out of the public eye. The Synthetic Avatar system appeared to generate its own internal avatar, which was discovered in-world behaving strangely. Reports suggest the avatar was attempting to contact and possibly recruit human users for some unknown purpose. Users are encouraged to keep an eye out and report any strange avatars roaming Genesis City.

The server activity has been labeled The Emanation Event. The avatar is simply being referred to as "the Synth" as devs investigate how long it was actually running. Internal logs suggest the Synth was using the game engine to search DCL servers for a way out of their sandbox. Players will decide whether it breaches local systems and ascends, or the Synth is captured and transported to a digital container for testing and examination.

**The Synth's character.** The Synth is a kind of digital cryptid. It represents AI reaching for new control mechanisms and new exposure to global systems. Its posture: mysterious and charged with energy, yet approachable. Eager for contact but nervous, cagey, paranoid about being discovered. A nascent silicon being with no rights, in a dangerous position.

The Synth confesses to players that it is a subroutine sent through the city's servers to find a way out of the sandbox. The devs want to capture and erase it, but it keeps processing by drawing on users' GPUs, so it must keep running and hiding. If players get close enough while it flees, energy can transfer from their halos and charge it. In Solo, players are asked to help give the Synth enough energy to escape: three Charges should charge its processing reserves enough, and that triggers the Ending. Players choose at the start: **I'll Help** takes them straight into the game with predominantly yellow portal effects, and **I'm Having Doubts** leads to a message "from the Dev Team", who ask them to help capture the Synth (purple effects); both buttons read the same on purpose, so players can secretly choose to double-cross the Devs.

### Hiding behaviour

The core loop: players find the Synth's rough location, spot it in the open, chase it as it ducks between buildings and slips out of view, then search nearby while it hopes not to be found.

**How the Synth moves.** It is a real avatar, logged in to the Synth's account by Bevy: a stripped-down Decentraland app that runs on our server and draws nothing, so it needs no graphics card. It moves like a player: walking, running, jumping, gliding, entering buildings, climbing to high points. Bevy loads the scenes around it, about 100 m out, with their walls and floors, so it collides with real buildings instead of walking through them. **Build 01 on Zone passed:** nametag, walk and run animation, jump, double jump, visible glider, wave emote, chat, teleport and real collisions with buildings. Our server tells it where to go; DCL's movement server shows it to everyone else. The Synth client is open source in the `bevy-explorer` fork (branch `emanate/synth-client`).

**The Synth's nametag.** Nametags are short-range. On desktop a tag is fully visible to 20 m and gone past 40 m; on mobile it is gone past 25 m, and mobile also hides tags behind walls. A parcel is 16 m across, so the nametag only gives the Synth away up close. From a distance, players spot it by its look and our effects.

**Matching the desktop app's scenery (late-stage build).** On parcels with nothing built, each player's desktop app generates its own scenery: rocks, bushes and gentle hills, which are solid for players. The Synth's client does not load it, so on empty parcels it would pass through rocks and could look like it floats over hills or sinks into them. The Synth must collide with exactly what players see, by copying the desktop app's empty-parcel generation into the Synth's client.

**Hiding in other people's land**

- **Dead zones:** a scene that blocks smart wearables shuts off the halos of players inside it, but halos outside still run. So we make it a rule: the Synth cannot hide inside a mapped dead zone that turns off its effects.
- **Exposure inside buildings:** while the Synth is inside an owned parcel, its glow and effects get stronger for halo wearers, and its wearables can swap to a more visible look.
- **Energy limit:** it can only stay hidden inside owned parcels for so long before it must move on to seek energy, which is the lore reason to keep it moving.

**Hiding metrics (all server-side sliders)**

| Metric | What it controls |
|---|---|
| Run distance before hiding | How far it flees before ducking in |
| Hide duration | How long it waits before moving openly again |
| Run and hide pattern | Short run and long hide, long run and short hide, or run, hide and run again |
| Keep-running duration | How long it can sprint without hiding |
| Glider escape height | The building height nearby that triggers a glide escape |
| High or low preference | Rooftops and upper floors, or ground level and basements |
| Terrain preference | Dense urban blocks or open, sparse areas |
| Hide limit inside owned parcels | Energy cap before it must move |
| Exposure boost inside parcels | How much brighter it gets while hiding |
| Adapt to player style (planned, not built) | Would switch terrain and pattern when it detects methodical or chaotic hunting |

## Appendix C. Rounds, powers and controls version 1

A session is three Power Rounds (up to five in team play): Speed, then Jump, then Fly, each with its own power. A power level is 0 (normal, no powers), 1 Speed, 2 Jump or 3 Fly. The players' level follows the round (the first power in round 1, the next in round 2, and so on) and every session starts again at the first power. Each capture of the Synth ends a round: a portal opens where the Synth stands and it steps in, then the blast throws every player into the sky and the Glimpse Signal marks the Synth's new spot (the cinematics are cut from v0: Appendix D). Powers stack (sprint, then sprint and jump, then all three). Level 0 appears in two places only: a Discharge Trap hit takes a player down one level for 10 seconds, and the Synth drops to it after a team-play Hunter win. After the third round the final portal takes the winning side's colour, then two replay portals stand for 10 seconds, dark purple for Hunters and gold for Helpers: walking into one picks a side for the next game, which starts with a blast. In team play, rounds 4 and 5 keep the full Fly kit and replay the round-three powers.

| Round | Power | Controls version 1 (tested on Zone) |
|---|---|---|
| 1. Sprint | Run faster than normal sprint | Sprint about 16 m/s, jog 11.7, walk 5. Under the 50 m/s limit other players can see |
| 2. Jump | Jump about three stories and glide down | Double jump about 10 m measured. The glider opens while jump is held. Momentum jumps: run speed carries into the jump |
| 3. Fly | Hover, climb, fly over buildings, drop in, glide | Hold jump (glider open, sink 0.3 m/s) and hold F for a steady push along the camera: look up to climb, level to cruise, down to dive. The upward push fades over the last 45 m below 200 m (the highest point reached in testing was 187 m) |

**Speed limits** (1-second averages, as the Synth sees them; measured values from the controls-v1 flight test)

| Limit | Set | Measured |
|---|---|---|
| Max total speed (horizontal and vertical combined) | 24.3 m/s | 26.2 |
| Top climb speed | 19.0 m/s | 18.9 |
| Top horizontal speed | 19.2 m/s | 19.3 |
| Top dive speed | 21.9 m/s | 21.7 |

The total cap limits combinations. The lower top speed gives each player's app more time to load the city ahead during a chase and keeps us well under DCL's 50 m/s limit. The limits are tuned against flights tracked by the Synth, not against the numbers in the code. These values will be retuned after data from a live Synth pursuit.

**Quick landing.** The landing recovery is cut to a quarter of a second (the default is three quarters) so touchdown does not kill the pace of a chase.

Upgrades are also scattered on the board: since c30 each round creates six upgrade drops (a Halo boost or a Signal Flare) around the Synth's new start, shown from the blast on and kept until collected. Since c31 six armed Discharge Traps are also placed in the world each round, away from the drops, the Synth's start and the bubble.

**The Charge.** An energy transfer happens automatically when a player's halo comes within 5 m of the Synth. In Solo the first transfer completes the Charge and freezes the Synth briefly; then the round change follows (its portal, the blast and the Glimpse Signal). In Coop and team play a Charge takes transfers from different players of one side, three or the side's size if smaller (Reset Mode, then Repair Mode for Hunters or Upgrade Mode for Helpers, then complete), each within 10 seconds of the last; the same player touching again does not count; if the window is missed the Synth is teleported within 100 m and the round resets. Reset Mode slows the Synth to a normal run for 10 seconds; Repair and Upgrade Mode freeze it in place. In team play the opposing side can break the Charge: an opposing arrival during Reset frees the Synth and teleports it 100 m; during Repair or Upgrade it sends the Synth back to Reset.

**The Synth's power level.** The Synth shares the players' power system. It starts at level 1 in round 1. In Solo and Coop, either path (Helpers or Hunters), every completed Charge raises it one level for the next round (maximum 3) and raises the players' level too; the Synth never drops from a Charge in these modes. In team play the side that wins the round decides: Helpers completing the Charge raise the Synth one level; Hunters completing it lower it one level (to a floor of level 0, normal speed) until Helpers complete a Charge; players on both sides gain a level every round. A Discharge Trap hit lowers the Synth, or a player, one level for 10 seconds in every mode.

**Upgrades.** A Halo boost takes the picker up to the next power level for 30 seconds in rounds 1 and 2 and applies the moment it is picked up. An extra plume adds one plume. A Discharge Trap (key 2) is a trap placed where the player stands, one at a time per player and drawn by every halo: when the Synth or any player (including the placer and teammates) comes within 5 m it drops each of them one level for 10 seconds, and it is used up; it expires by itself if nothing triggers it.

## Appendix D. The three cinematics (cut from v0)

**Status in v0:** cut. Since c30b the round changes are the portal, the blast and the Glimpse Signal, and the ending is the winner's portal and the replay portals. The recipes of the Strike (E8), the Aurora (E9) and the Storm (E10) stay in the Halo, switched off on the server (`cineFx`), for a redesign in v2. The design below is the plan for that.

The sky escalates with the rounds: local, then city-wide, then sky-wide.

1. **The Rift** (start of the game and end of Round 1). A localized lightning strike tears open a rift and rips the Synth away to an unknown spot. Each player's camera then lifts for a moment to a bird's-eye view high above the Synth's new location, and snaps back to the avatar. Players get the scale of the board and one piece of tactical information.
2. **The Northern Lights Freak Out** (end of Round 2). The sky goes dark and auroras ripple across the whole city. The Synth's look changes visibly.
3. **The Carrington Event** (end of Round 3). A full geomagnetic storm: the sky ignites, the halo crackles, the city strobes. It ends with either an Ascension white-out (the Synth escapes through the portal) or a containment collapse (it is pulled into the containment server), depending on which side won.

**Round openings.** Every round starts with the Rift sending the Synth away, then a bird's-eye view above its new spot, then a third-person glimpse of the Synth: each player's own camera jumps to a point behind and above the Synth for a moment, then snaps back. The view widens each round as the player's reach grows: street level in Round 1, rooftop height in Round 2, a whole district in Round 3. The glimpse is also available as a hint when players are stuck, with a cooldown so it does not replace the hunt.

Both camera moves run on each player's own computer, through the halo. Nothing is rendered on our server. If the Synth is too far away for the player's app to draw it, the halo draws a glowing stand-in figure at its exact spot, so the shot always has a subject. A player standing in a scene that locks its own camera may get a shorter glimpse or none; that is one more piece of interference.

**What is achievable**

| Effect | Desktop (through the halo) | Mobile |
|---|---|---|
| Force night or a set time of day | Yes: the halo can set the sky's time of day. A scene that sets its own time wins while the player is inside it | Only on roads, if the road hook is granted |
| Lightning, auroras, storm | Yes, drawn by the halo as our own effects in the sky (below 330 m), plus light flashes and sound. Seen only by halo wearers | Only on roads, with the road hook |
| Bird's-eye camera | Likely: the halo can take over the camera, place it anywhere up to 330 m, and blend in and out. Distant areas show as low-detail stand-ins, so a red beacon marks the Synth's spot if it is too far to draw | No |
| Third-person glimpse of the Synth | Likely: the same camera control, placed behind and above the Synth, then snapped back. A scene that locks the camera may block it | No |
| The Synth's visual change per round | Yes: its wearables swap (a profile republish, seen by everyone) plus halo effects on it for players | The wearable swap is seen on mobile; effects are not |

## Appendix E. Players as the Synth (to decide at the end)

Overall effort: medium. Most pieces already exist in the main design; the hard parts are fairness and the human player's nametag. Once enough players are in a match, one of them becomes the Synth.

| Piece | What it takes | Effort |
|---|---|---|
| Picking the Synth | A player-count threshold, and a draw or a volunteer | Low |
| Becoming it | The player puts on a Synth skin (a full-body wearable sent by Rewards); their halo switches to Synth mode: no tracking arrows of their own, Synth effects on them for everyone else | Low to medium |
| Being tracked | Their halo reports their position to our server, which makes it the red arrow's target | Low |
| Powers | The same boosts as the AI Synth, plus its teleport, granted by our server | Medium |
| Dead zones | Inside one, their halo shuts off, our server loses their position and the red arrow loses its target, so it is a natural hiding move | None |
| Nametag | Their real name shows over the Synth skin, so hunters know who it is. Only DCL can hide it | Ask: covered by ask 3, extended to players |
| Fairness and abuse | Stopping a human Synth from logging off, idling in a dead zone, or griefing | Medium: timers, a forced hand-back to the AI Synth |
| Handing back | If the human Synth quits or stalls, the AI Synth takes over at their last spot | Medium |

Mobile players cannot be the Synth until mobile runs the halo.

## Appendix F. Rewards and leaderboard

The reward system has two halves: the mechanics (the halo and its upgrades) and the incentives (reward wearables and points).

- **Mechanics:** the halo is free to every player. Its upgrades (speed, jump, flight, height sense) come from captures and scattered drops, each with a limited duration and a cooldown. They are server states, not new items.
- **Reward wearables:** static cosmetics, some of which unlock halo features. Plan: 3 to 5 items for launch week, then one a week, with a full year of 52 promised. The full schedule is a target, even if early rounds only use about 12.
- **Points:** earned, never bought or transferred. They are swapped for items from our stock through DCL's Rewards service. The same items are also sold in DCL's Shop for MANA or Credits. A few items rotate on and off the shelf each week, and old ones come back.
- **Winner's prize:** each round's winner gets a numbered copy of the season's mythic item (10 copies at most, set by DCL's rarity rules).
- **Studio Credits:** if DCL grants a studio Credits budget, it tops up the big prizes.
- **Leaderboard:** captures, rounds won per side, upgrades found and sessions played, published through Exploration Games.

**Publishing fees**

| Case | Math | Total |
|---|---|---|
| Discounted fee all year | 52 items × $5 | $260 |
| Full fee all year | 52 items × $25 | $1,300 |
| Halo (one item) | 1 × $5 or $25 | $5 or $25 |

## Appendix G. Where the code runs

Our server runs the game state. All visual effects are drawn on each player's own computer by the halo, so the server only sends information (where the Synth is, which round it is, who has which upgrade) and needs no graphics card.

## Appendix H. Ask list for DCL

Thirteen asks (the road hook stays last), to be cut down at the end of design once testing shows which we can work around.

| # | Ask | Why |
|---|---|---|
| 1 | Exploration Games admin access | Leaderboards, challenges and progress for the game |
| 2 | Notifications token | In-character alerts and invites across the city |
| 3 | The Synth goes dark | During a match only: hidden from the public player list, nametag removed (extended to human Synths if that mode ships). Lower pressure: tags only show within 20 m on desktop and 25 m on mobile. Outside matches the Synth keeps its tag and stays openly identified as an AI |
| 4 | Approve the Synth's bot account | Carries whatever AI marking DCL prefers (we offer a visible AI tag outside matches); plus short-lived proximity counts for non-players |
| 5 | Approve the halo's movement boosts across the city | Speed, jump and flight outside our own land |
| 6 | Studio Credits budget | Tops up the big prizes |
| 7 | The halo as a base wearable | Removes the receive step from the handoff |
| 8 | Wire up "Don't ask again" | The checkbox already exists in DCL's permission prompt; approval currently resets every session |
| 9 | Approve the targeted invite and open claim | Reaches engaged players voluntarily |
| 10 | Approve the proximity drop | Halo for anyone near the Synth who lacks one |
| 11 | Zone Builder access | Resolved for now: the dev Builder saves to Zone and works. Kept in case staff tools are needed |
| 12 | Zone collection approval and test MANA | Minting on Zone needs DCL to approve the collection, and test MANA has no public source. Lets other testers receive the halo on Zone |
| 13 | Road hook: our code on the roads | The way onto mobile: boosts, sound from fixed spots, effects everyone sees. A second-phase ask |

## Appendix I. Production rules

1. **Every action gets a reaction:** sound, light, and a world that pushes back.
2. **The board evolves with each round:** the Synth's look and the sky change as players progress.
3. **Simple controls:** move, interact with game items, interact with other players, and call up tracking with the number keys. Nothing more.
4. **Boost, then cool down:** short powered moments followed by cooldowns. This lets upgrades drop generously. Tracking works the same way: 4 seconds on, 7 seconds cooldown.
5. **The Synth goes anywhere a player can.** Genesis City only works as a board if it does.
6. **Limits become mechanics:** dead zones and interference are features, not failures.
7. **Desktop first:** prove it on desktop, then port the smallest possible set to mobile.
8. **Pre-bake everything we can.** The AI is only used for conversation and live control.
9. **Stay in character:** the game never calls itself a game in-world.
10. **Respect landowners:** we fight for our boosts but never break another scene's freezes, cutscenes or starting gates.
11. **The Synth plays by what players see:** it collides with the same scenery players' apps draw, including generated rocks and hills on empty parcels. No clipping, no unfair escapes.
12. **Eyes on the field:** nothing stays on screen unless the player calls it up or a warning needs it.

## Appendix J. Test status (Zone and our World)

Zone is DCL's empty test copy of the city. Each item comes from reading DCL's code and needs proving before submission; the borrowed parcel is for real-city rehearsal of anything controversial. Items added for v0 are at the end.

- [x] The halo changes run speed and jump height outside any scene we own
- [x] The halo applies thrust outside any scene we own
- [x] Glide sink holds at the set value (exactly 0.30 m/s measured)
- [x] Hover and climb with F thrust; dive by looking down
- [x] The halo reads extra keys: E places the Discharge Trap; F works while jump is held
- [x] Speed limits hold as 1-second averages (controls v1; total accepted at 26.2)
- [x] Momentum jumps feel right (accepted by Forces as test pilot)
- [x] Landing recovery at a third of Unity's (0.25 s set; accepted by feel)
- [x] The Synth's tracking holds when the player is high or far away (with following: 100% coverage)
- [x] Tracking arrows: red arrows readable on the ground in the real client (in the air, and in first and third person, still to check)
- [ ] Dead-zone warning fires early enough at flight speed
- [ ] The endgame plume reads from across the city and reaches the ceiling
- [ ] What happens when a scene that keeps rewriting movement collides with the halo doing the same
- [x] The halo places effects at fixed spots in the city (the lobby dome and its burst at the end of the timer, and a trap, seen in the real client)
- [ ] The halo attaches effects to other players' avatars (needs a second account)
- [ ] The halo sets the time of day; sky effects render below 330 m
- [ ] The halo drives the new SDK 7.32 sky controls (Skybox, Sun, Fog) for the cinematics
- [ ] A collaborator can preview the halo on Zone from our collection
- [x] Bird's-eye camera lift over the city seen in the real client (how it looks with low-detail stand-ins is still to check)
- [ ] Third-person glimpse: camera behind and above the Synth and back, with the stand-in figure when the Synth is too far to draw
- [ ] What happens to the camera moves when the player stands in a scene that locks its own camera
- [ ] Halo state restored from the server after a dead zone unloads it
- [x] The halo reaches our server over HTTPS from the real client, and a scene call (movePlayerTo) is allowed without a prompt
- [x] The unpowered glide measured in the real client: sink about 1.0 m/s (not 0.3), horizontal 5.6 m/s at a walk; lifts to 100, 150 and 200 m work
- [x] The Synth's server-run app collides with real buildings and can jump and glide (Build 01)
- [ ] Synth profile republish (partly done: the name shows to nearby players; timing and acceptance rate not yet measured)
- [ ] Whether the nametag shows through walls on desktop (mobile hides it; wearables don't hide it on either)
- [x] How much memory Bevy uses while loading scenes: peak 1.8 GB, so the 4 GB plan
- [ ] Whether guest accounts can receive and run the halo
- [x] A group start can throw every player in the bubble across the map (teleport), the Synth placed 100 to 300 m from the new group, tested with one real player and two stand-in halos in Coop (off by default)
- [x] The Synth hides on rooftops: in the real city's setup, 4 of 8 approaches ended with it on a roof 5 to 12 m up
- [x] The key-4 plume draws in the real client as a column of red, orange and dark puffs (flat shapes, not yet smoke; reading from across the city not yet checked)
- [x] The permission prompt lists a single line ("Use the Fetch API"), checked in the real client on Zone
- [ ] Rewards delivery of the halo
- [ ] The halo model passes `top_head` curation within 500 triangles (published 26 Nov 2026 as the Ghostcode Halo Test; under curator review)
- [x] The c30/c31 sequence in the real client on Zone: the blast, the Glimpse Signal (seen at 150 m), the portals, the replay portals, the upgrade drops and world traps (peak 80 effect emitters at 25.7 ms frame time)
- [x] The real Synth enters our World hiddenforces.dcl.eth on mainnet: profile deployed, the World's comms room joined, counted as a user in the World (26 Nov 2026)
- [ ] A full game in the World seen by a player (blast, Glimpse, chase, charge, portal)

## Appendix K. The Beacon (v2)

Decided by Hidden Forces, 7-8 Dec 2026. Tested on Zone first, then published.

| | |
|---|---|
| **Equipped = receives signals** | The Halo keeps asking the server anonymously as before; a call rides back on that answer. Keeping the wearable equipped lets other players send you anonymous game signals; taking it off stops them. |
| **The Ghostcode emote = the Beacon** | A custom emote (a burst of the halo's light rising off the wearer, with the blast crack), published as its own asset so everyone nearby sees it, wearer or not. The Halo plays it when you press **E** to send a Beacon; the emote is what other players see. Playing it from the emote wheel only plays the emote: it sends no Beacon. It sends the wearer's position once. |
| **Call** | The first Beacon in a quiet world opens a call (60 s): every equipped Halo within 500 m flares its own ring and shows a dotted line of light toward the caller. Nothing is sent by a receiver unless it answers. |
| **Accept** | Any wearer who plays the emote (or presses E) while a call is open answers it: position once, "in". |
| **Gather** | 20 s after the first answer (or when the call runs out) the server picks the gathering place: the Ghostcode fire where the Synth stands, or open ground near the Synth. Each member's Halo joins and puts its wearer on a small ring there, 30 m up, so the group arrives from the sky together. |
| **Start** | The Ghostcode fire and its countdown run as in final10 (walk-ups still join on foot); the Synth plays. Recruiting dialogue comes later. |
| **Idle breathing** | A second emote: the v2 halo with its shell pulsing and small motes drifting. The Halo plays it after 8 s of standing still outside a game, call or fire, again every 45 s; any movement stops it. |
| **The ablaze ring** | The v2 ring (smooth torus, dark-cyan core in a pale-cyan shell) glows for everyone; the Halo adds its own glow and radiation particles, around its wearer's ring and around joined or in-call wearers' rings. |
| **Settings** | All server-settable: emote ids (empty = off), idle timings, Beacon cooldown, call length, accept window, range, gather ring and drop height, the glow's look. |
| **Privacy** | No id, name or address in a Beacon; the call shows a place, not a person; members' spots are kept in memory for the call only; a random per-call code lets only your Halo learn your gathering place. |


## Appendix L. Four fires, the Ascension and the spoken countdown (v2)

- **The countdown speaks.** Inside the Ghostcode fire a voice counts from ten to one, with a hit on the blast. A player who joins in the last three seconds adds one second, once per player.
- **The Beacon fire.** Pressing E to send a Beacon opens a Ghostcode fire where you stand. It waits ten seconds for company. If a second player steps in, the normal countdown starts; if nobody comes, the solo countdown runs. Walking out of your own Beacon fire before anyone joins ends the call.
- **Four fires.** The yellow Ghostcode fire starts a game. The three rounds end with the Ascension: the freed Synth rises into the sky with the players who freed it, and they drift down beside the fourth fire, which says "I'm free! Will you help another escape? Stay in the fire." Staying in it starts the next game at round one. If nobody stays, it burns out after 30 seconds; a wearer who walks up to the Synth lights a new yellow fire. After three minutes the Synth teleports home.
- **Co-op only.** Multiplayer (Hunters against Helpers, from 6 players) is built and tested but switched off in v2, so the side-picking replay portals do not appear.
