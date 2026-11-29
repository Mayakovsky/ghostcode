#!/usr/bin/env python3
"""Ghostcode World scene (hiddenforces.dcl.eth, V0): bring the Halo's game code into this scene.

usage: python sync-halo.py

Copies ../halo-build04/src/*.ts into src/halo/ and the Halo's audio/, images/ and models/ into this folder, then applies
the World patches below. Each patch must match exactly once, or the script stops, so a change in the Halo never slips
through silently. The Halo's own files are never written. The Halo logic is the c31g commit built with the final-build
flags (FINAL_NO_TEST_POWERS on, developer panel off), the same logic as the published c31-final7.

World patches:
  blastplan.ts   c34: the planned landing goes through src/landing.ts (never in the lake)
  server-url.ts  the World's own server process (https://ghostcode.hiddenforces.net/world)
  settings.ts    BUILD_ID w1-<halo build>, the final flags, World-scale blast defaults (radius 150, bounds 250; the server can still override them),
                 the always-on line names the World
"""
import os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
HALO = os.path.join(HERE, '..', 'halo-build04')
DST = os.path.join(HERE, 'src', 'halo')
WORLD_SERVER = 'https://ghostcode.hiddenforces.net/world'


def once(s, pat, rep, what):
    s2, n = re.subn(pat, rep, s)
    if n != 1:
        sys.exit(f'patch "{what}" matched {n} times (want 1): the Halo changed, update sync-halo.py')
    return s2


if os.path.isdir(DST):
    shutil.rmtree(DST)
os.makedirs(DST)
for f in sorted(os.listdir(os.path.join(HALO, 'src'))):
    if f.endswith('.ts'):
        shutil.copy2(os.path.join(HALO, 'src', f), os.path.join(DST, f))
# c34: copy the Halo's audio, images and models OVER this folder (never delete it first: images/ground and models/gc, gl, p hold the city)
for d in ('audio', 'images', 'models'):
    shutil.copytree(os.path.join(HALO, d), os.path.join(HERE, d), dirs_exist_ok=True)

p = os.path.join(DST, 'server-url.ts')
s = open(p, encoding='utf8').read()
s = once(s, r"export const SERVER_URL = '[^']*'", f"export const SERVER_URL = '{WORLD_SERVER}' // WORLD PATCH (sync-halo.py)", 'server url')
open(p, 'w', encoding='utf8', newline='\n').write(s)

p = os.path.join(DST, 'settings.ts')
s = open(p, encoding='utf8').read()
halo_build = re.search(r"export const BUILD_ID = '([^']*)'", s).group(1)
s = once(s, r"export const BUILD_ID = '[^']*'", f"export const BUILD_ID = 'w1-{halo_build}' // WORLD PATCH", 'build id')
s = once(s, r'export const FINAL_NO_TEST_POWERS = (false|true)', 'export const FINAL_NO_TEST_POWERS = true // WORLD PATCH: the final flag', 'final flag')
s = once(s, r'(FEATURES = \{[^}]*?debugPanel: )1', r'\g<1>0', 'debug panel off')
# World scale (c34 Map 4: 512 m square, centre 0,0): land within 150 m of the centre and never past 250 m from the middle; lower arcs; the blast bubble and the call fit the World
for k, v in (('radius', 150), ('apexMin', 40), ('apexMax', 110), ('bounds', 250), ('bubbleRadius', 40), ('callRange', 200)):
    s = once(s, r'(export const BLAST = \{[^}]*?[ {]' + k + r': )[0-9.]+', r'\g<1>' + str(v), 'blast.' + k)
s = once(s, r"activeLine: '[^']*'", "activeLine: 'GHOSTCODE World: sends your position to ghostcode.hiddenforces.net (see /privacy)'", 'active line')
open(p, 'w', encoding='utf8', newline='\n').write(s)

# c34: the blast never plans a landing in the lake (src/landing.ts, the generator's lake mask)
p = os.path.join(DST, 'blastplan.ts')
s = open(p, encoding='utf8').read()
s = once(s, r"import \{ BLAST \} from './settings'\n", "import { BLAST } from './settings'\nimport { worldLanding } from '../landing' // WORLD PATCH\n", 'landing import')
s = once(s, r"const land = (\{ x: lim\(centre\.x \+ d \* Math\.cos\(th\)\), y: 0, z: lim\(centre\.z \+ d \* Math\.sin\(th\)\) \})", r"const land = worldLanding(\g<1>) // WORLD PATCH: not in the lake", 'landing filter')
open(p, 'w', encoding='utf8', newline='\n').write(s)

print(f'synced Halo {halo_build} -> src/halo (World build w1-{halo_build}, server {WORLD_SERVER})')
