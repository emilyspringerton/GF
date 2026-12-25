# ARCADE in GF

*2026-12-25. Session `sess-20261225-1231-bcf1ed43`.*

## What the founder said

> the oracle says we need to wasmdaddy all of our recent arcade mode updates via the GF repo cleanroom ish rewrite lets get movement down first
> we can rip it straight out of GFD [...] shankpit survival is ready already it is exactly what we need as a starting point dont worry about
> publishing it to the web right now the main target is the shankphone app

> movement is actually better than natve

> and this is a second chance / do a better job we didnt know the terrain that we were going so this is your chance for a fresh start

> the catch is YOU MUST PUBLISH TO ONLY GF REPO WE HAVE ANOTHER AGENT WORKING IN MAIN SO YOU MUST WORK IN THE FORK AND THAT IS THE BEAUTY

> DO A BETTER JOB WITH THE STYLING ON THE UI FOR THE NEW VERSION BUT OTHERWISE YOU CAN COPY THE JAVA STUFF OVER WHATEVER YOU GOTTA DO JUST DO
> NOT TOUCH SHANKPIT MAIN OR MASTEr

> can we make the player character a raptor?

## The rules that follow from it

1. **Everything is published here and nowhere else.** SHANKPIT and PARENA are read, never written. What is needed from them is copied in
   (`gf/arcade/shared/`, `gf/engine/`) or pinned (`PARENA_REF` in `.github/workflows/shankphone.yml`: the compiler).
2. **On foot, nothing changes.** ARCADE moves everybody with SURVIVAL's engine. `gf/tests/arcade_feel_test.mjs` plays the same keys, stick, drags
   and views into both and compares every tick, bit for bit. A change that breaks it is a change to the feel, and that is the founder's to make.
3. **One machine for every move.** The native game grew a feeler and a flag for each new thing. Here a move is a state, a step, and a question to
   the world (`ar_move.prn`). The next ones slot in; nobody edits the last one.
4. **The phone first.** The web page is not published.

## How it is put together

`gf/arcade.modules` → `arcade.wasm`: one game for one page, zero imports, fixed 8 MB.

| File (`gf/arcade/`) | What |
|---|---|
| `ar_mem.prn` | where everything is kept: G words 800..899, a row for every body |
| `ar_rules.prn`, `shared/cover_rules.prn` | the numbers: ARCADE's own, and those SHANKPIT and GF share |
| `ar_world.prn` | the four questions a move may ask: what is in front, what is under, what would he stand on, is there room |
| `ar_move.prn` | the machine: before the engine's step, after it. Also: heads bump on what is over them; nobody stands up without room |
| `ar_run.prn`, `ar_climb.prn` | running and breath; over things and up things |
| `ar_city.prn` | SURVIVAL's city, and the square in the middle with every height there for a reason |
| `ar_camera.prn` | SURVIVAL's camera and controls (its numbers), three views, a thumb that steers, and it stays out of houses |
| `ar_model.prn`, `raptor_data.prn`, `ar_raptor.prn` | a skeleton player; the raptor, packed; which of its animations is which move |
| `ar_body.prn` | a man, drawn (The Men, when they come) |
| `ar_mode.prn` | the run, the title's picture (the raptor doing the course by itself), the engine's hooks |

A climb is worked out whole, every tick of it, before it is begun, and only begun if there is room at all of them. So he is never inside anything
and always arrives. Running is the engine's own `accelerate!`, given the higher speed before the engine's step; sliding is not new at all: kneel at
a run and the engine always slid you.

## Where it stands

| | |
|---|---|
| ✅ | walk, jump, slide, **run** (1.38×, 4.2 s of breath), **over** (to 6.0 high), **up** (to 8.2; a jump and a hand: 16) |
| ✅ | the square, the title's runner, three views, touch, keyboard, mouse, pad |
| ✅ | the raptor (13 animations, 8 in use) |
| ✅ | the SHANKPHONE GF app (`shankphone/`) |
| ⬜ | **cover** (state 3; the rules are in `shared/cover_rules.prn` already) |
| ⬜ | something to hunt: The Men; the raptor's three attacks and its death are in the wasm, unused |
| ⬜ | swimming (state 4), cars and boats (state 5) |
| ⬜ | sound: the engine posts its sounds, nothing plays them in the app yet |
| ⬜ | other players: waits for servers |

## What it is tested on

`scripts/gf_test.sh`, the last three suites: `arcade_feel_test` (3,700 ticks, the same bits), `arcade_test` (148 checks; 2,000 random runs by
default, 20,000 when it was written: never inside anything, never stuck, the camera never in a wall), `shankphone/tools/verify.mjs`.
Not tested here: a real tablet. The page was played in Chrome with simulated thumbs at tablet and phone sizes, under the app's own security header.
