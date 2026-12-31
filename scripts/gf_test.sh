#!/usr/bin/env bash
# Every GF game test, from source. Green here is the bar for every commit to gf/ (docs/GF_REWRITE_PLAN.md, "Rules").
#   parity  : the arena build vs the REAL 460 C engine (gf/ref/c460: tag 460 + the shankpit-460 fixes, see gf/ref/README.md), tick for tick
#   engine  : module hygiene, screens, input, bot matches, the wire protocol, determinism
#   soak    : bots at every level keep fighting and moving
#   survival: SURVIVAL played headlessly (city, waves, zombies, pickups, chests, death, AGAIN)
#   router  : one gf.wasm starts a bot match and a survival run in the same session (G2)
#   modes   : the G3 registry is the only place the modes are named, and each row starts its mode
#   portals : V1, the Osaka garage portal ring is the legacy layer's table and it triggers
#   voxworld: V2, the garage and VOXWORLD are the 460 geometry, box for box
#   construct: V3, the garage -> voxworld construct with one bot per viewer
#   waterworld: W1, the garage's tanker gate, the faked sea and swimming
#   boat     : W2, the launch on that water: board, drive, turn, ride, step off
#   arcade   : A1, ARCADE on foot is SURVIVAL's movement to the bit; running, over, up, sliding, and a great many random keys
#   town     : A2, a seed is the same city as in SHANKPIT, street for street and block for block (48 cities)
#   run      : A2, a run of ARCADE: every rule once, and whole runs by a machine
#   kit      : A4, GF's own characters: the founder's spec line by line, and whole runs from an action bar
#   newell   : A3, Newell University: more floor than the Louvre, every room of it to be walked to, thirteen lifts to every storey, and the horde behind you
#   beach    : R9, there is a crowd on it, everybody does what he is there for, runs when the dead come, and goes back afterwards
#   fleet    : R8, SHANKPIT's ships are where it has them; each can be walked on, steered, run into something and sunk
#   cozy     : the cozy game (gf/cozy/, cozy/): everything there is to do can be done, it is kept, and nobody means any harm
#   phone    : S1, the SHANKPHONE's page is whole and the game starts in it
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/bin:$PATH"
W="$(mktemp -d)"; trap 'rm -rf "$W"' EXIT
scripts/gf_build.sh gf/arena.modules "$W/arena.wasm"
scripts/gf_build.sh gf/gf.modules "$W/gf.wasm"
gcc -O2 -ffp-contract=off -w -Igf/ref/c460/packages -o "$W/parity_ref" gf/ref/parity_ref.c -lm
echo "== parity (arena wasm vs the 460 C engine)"; node gf/tests/parity_test.mjs "$W/arena.wasm" "$W/parity_ref" gf/ref/v0_shankpit.map | tail -2
echo "== engine (arena build)"; node gf/tests/engine_test.mjs "$W/arena.wasm" | tail -1
echo "== engine (unified gf.wasm through the router)"; node gf/tests/engine_test.mjs "$W/gf.wasm" | tail -1
echo "== soak (unified gf.wasm)";   node gf/tests/bot_soak.mjs "$W/gf.wasm" 12000 | tail -1
echo "== survival (unified gf.wasm)"; node gf/tests/survival_test.mjs "$W/gf.wasm" | tail -1
echo "== router (arena + survival, one session)"; node gf/tests/router_test.mjs "$W/gf.wasm" | tail -1
echo "== modes (the G3 table)"; node gf/tests/modes_test.mjs "$W/gf.wasm" | tail -1
echo "== portals (the Osaka garage ring)"; node gf/tests/portals_test.mjs "$W/gf.wasm" | tail -1
echo "== voxworld (garage + voxworld geometry)"; node gf/tests/voxworld_test.mjs "$W/gf.wasm" | tail -1
echo "== construct (garage -> voxworld, one bot per viewer)"; node gf/tests/construct_test.mjs "$W/gf.wasm" | tail -1
echo "== waterworld (the tanker gate, the sea, swimming)"; node gf/tests/waterworld_test.mjs "$W/gf.wasm" | tail -1
echo "== boat (the launch: board, drive, turn, ride)"; node gf/tests/boat_test.mjs "$W/gf.wasm" | tail -1
scripts/shankphone_web.sh "$W/web"
echo "== arcade (on foot: the same bits as SURVIVAL)"; node gf/tests/arcade_feel_test.mjs "$W/web/arcade.wasm" | tail -1
echo "== arcade (run, over, up, slide, random keys)"; node gf/tests/arcade_test.mjs "$W/web/arcade.wasm" | tail -1
echo "== arcade town (SHANKPIT's cities)"; node gf/tests/arcade_town_test.mjs "$W/web/arcade.wasm" | tail -1
echo "== arcade hills (SHANKPIT's, and everybody on them)"; node gf/tests/arcade_hills_test.mjs "$W/web/arcade.wasm" | tail -1
echo "== arcade isles (SHANKPIT's; across in a boat, dig, swim, home)"; node gf/tests/arcade_isles_test.mjs "$W/web/arcade.wasm" | tail -1
echo "== arcade beach (a crowd: who is there, what they do, what they do when the dead come)"; node gf/tests/arcade_beach_test.mjs "$W/web/arcade.wasm" | tail -1
echo "== arcade fleet (SHANKPIT's ships: where they are, their decks, their wheels, their end)"; node gf/tests/arcade_fleet_test.mjs "$W/web/arcade.wasm" | tail -1
echo "== arcade run (the horde, the pack, the bosses, cars, whole runs)"; node gf/tests/arcade_run_test.mjs "$W/web/arcade.wasm" | tail -3
echo "== arcade kit (the action bar: every line of the spec, whole runs)"; node gf/tests/arcade_kit_test.mjs "$W/web/arcade.wasm" | tail -3
echo "== arcade newell (the university: every floor, every lift, and they find you)"; node gf/tests/arcade_newell_test.mjs "$W/web/arcade.wasm" | tail -1
echo "== arcade music (Meadow, Zombie Night)"; node gf/tests/arcade_music_test.mjs "$W/web/music.wasm" | tail -1
echo "== rules (copied, not edited)"; python3 gf/tools/rules_sync.py --check && echo ok
echo "== models (what gf/tools/glb_pack.py makes of gf/art, not edited)"
python3 -I gf/tools/glb_pack.py gf/art/velociraptor_rigged.glb "$W/raptor.prn" >/dev/null && cmp "$W/raptor.prn" gf/arcade/raptor_data.prn && echo "the raptor: ok"
python3 -I gf/tools/glb_pack.py gf/art/tigershark_skater_rigged.glb "$W/shark.prn" --names sd sc --unit 10000 --prop board --clips "$(python3 -c "import re;print(','.join(m.replace('-','_') for m in re.findall(r'defn sc-([\w-]+) \[\] ', open('gf/arcade/shark_data.prn').read())))")" >/dev/null && cmp "$W/shark.prn" gf/arcade/shark_data.prn && echo "the shark: ok"
scripts/cozy_web.sh "$W/cozy"
echo "== cozy (every small thing, a week of days, nobody hostile)"; node gf/tests/cozy_test.mjs "$W/cozy/cozy.wasm" | tail -1
echo "== cozy folk (the neighbours: ten days left alone, everything you can say to them, and words for all of it)"; node gf/tests/cozy_folk_test.mjs "$W/cozy/cozy.wasm" "$W/cozy/host.js" | tail -1
PR=../PARENA/stdlib/shankpit/cozy_rules.prn; [ ! -f "$PR" ] || cmp "$PR" gf/cozy/cozy_rules.prn
echo "== phone (the page the app carries)"; node shankphone/tools/verify.mjs "$W/web" | tail -1
