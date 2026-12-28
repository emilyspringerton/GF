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

> ok *(2026-12-26, to: The Men with guns next, against "just cover and the raptor's claws, teeth and pounce, which your model already has
> animations for". The guns came in the same night, from the other session, on his word that he wants "literally all of the arcade mode", so they stay)*

> go *(2026-12-26, to: buildings you can walk into)*

> I want a big science facility

> check the maps in the source for one of the bridge files has it theres a bridge and then a big building i want you to build on top of that call it Newell University

> you will know its the correct map because in the 'basement' there is like an ips light close to a hps light and some of the walls you can slide under *(SHANKPIT's level `bridge`)*

> just use it as like inspiration

> make the real one better run wild with your imagination  like john wick 3 hotel crazy art level of facility with working elevators and offices and a gaming lounge it should basically be like a fancy hotel but its not its a science facility

> you can break it up into many city blocks

> I want it on the scale of the llouvere in terms of square footage

> *(2026-12-26, two files and no words: **GF raptor character spec v0** and the tiger shark's model. The spec stands word for word in [`GF_CHARACTERS.md`](GF_CHARACTERS.md), with where each line of it is in the game and how it is checked)*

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
| `ar_tools.prn` | the weapons the engine does not have: the bow, the hammer, the grenade |
| `ar_cover.prn` | hiding behind things and shooting from there |
| `ar_pounce.prn` | the pounce: a move worked out whole before it is begun, like a climb |
| `ar_hide.prn` | The Men hiding from you |
| `ar_kit*.prn`, `ar_frost.prn`, `ar_shark.prn` | who you play, and an action bar instead of guns: [`GF_CHARACTERS.md`](GF_CHARACTERS.md) |
| `ar_rules.prn`, `shared/cover_rules.prn` | the numbers: ARCADE's own, and those SHANKPIT and GF share |
| `ar_world.prn` | the four questions a move may ask: what is in front, what is under, what would he stand on, is there room |
| `ar_move.prn` | the machine: before the engine's step, after it. Also: heads bump on what is over them; nobody stands up without room |
| `ar_run.prn`, `ar_climb.prn` | running and breath; over things and up things |
| `ar_city.prn` | SURVIVAL's city, and the square in the middle with every height there for a reason |
| `ar_camera.prn` | SURVIVAL's camera and controls (its numbers), three views, a thumb that steers, and it stays out of houses |
| `ar_model.prn`, `raptor_data.prn`, `ar_raptor.prn` | a skeleton player; the raptor, packed; which of its animations is which move, bite or death |
| `shark_data.prn`, `ar_skater.prn` | the same for the land shark and his skateboard (made by `gf/tools/skater.py`, packed by `gf/tools/glb_pack.py`) |
| `ar_body.prn` | a man, drawn |
| `ar_mode.prn` | the title's picture (the raptor doing the course by itself), the engine's hooks |
| `rules/` | SHANKPIT's rule files, copied by `gf/tools/rules_sync.py`; never edited here |
| `ar_store.prn` | where a run keeps its things, its words, its dice and hashes |
| `ar_town.prn` | the endless city: what the seed says, what stands there, the ground |
| `ar_beings.prn` | everybody but you: one row, one way to walk, be hit, fall |
| `ar_rogue.prn` | the run: what hurts you, what pays, the pack, offers, ultimates |
| `ar_fight.prn` | where your shots go, claws, the blade |
| `ar_foes.prn`, `ar_bosses.prn`, `ar_cars.prn` | what each of them wants, and when they come |
| `ar_isles.prn`, `ar_sea.prn` | the islands; the waves, you in them, the skiff, treasure |
| `ar_beach.prn`, `ar_beach_show.prn`, `ar_beach_sound.prn` | the beach: its four stretches, what is solid on them, who is there and what they do; what it all looks like; letters that stand in the world (signs, ships' names) |
| `ar_fleet.prn`, `ar_fleet_show.prn` | ships: what each is, the roads, the wind, decks, collisions, how one ends, patrol boats; what they look like |
| `ar_show.prn`, `ar_page.prn` | what it looks like; what the page is told and may ask |

A climb is worked out whole, every tick of it, before it is begun, and only begun if there is room at all of them. So he is never inside anything
and always arrives. Running is the engine's own `accelerate!`, given the higher speed before the engine's step; sliding is not new at all: kneel at
a run and the engine always slid you.

## Where it stands

SHANKPIT's ARCADE, feature by feature. ✅ in GF and tested; 🟡 in GF, simpler than there; ⬜ not yet.

| | SHANKPIT | GF |
|---|---|---|
| ✅ | walking, running, over, up, sliding; three views; touch, keys, mouse, pad | `ar_move.prn`, `ar_camera.prn` |
| ✅ | nine kinds of city, streets, patches, plans, names, the coast | `ar_town.prn`, the same city for the same seed |
| 🟡 | the buildings: the founder's lofts and civic halls, shops, houses, motels, offices | boxes of the same size and place; the shops and houses cannot be walked into yet; the city's landmark is missing |
| GF's own | **Newell University** | twelve blocks at the end of the avenue a run begins on (`ar_newell*.prn`; below) |
| ✅ | hills | SHANKPIT's, every crossing at the same height (`gf/arcade/ar_ground.prn`; 14,880 heights in 30 cities checked against its own answers); buildings stand on level ground cut into them; everybody, every car and every shot goes by them; the coast has a beach |
| ⬜ | the sunk highway, canals | the highway is a street like the others; a canal city's streets come down to where the water will be |
| ✅ | the draft, parts, powers, ultimates, XP, Flow, shrines, score | `ar_rogue.prn` |
| ✅ | five strains, DNA, splicing, biomatter, your horde, the Clone Vat, the Crypt, throws by both sides | `ar_rogue.prn`, `ar_foes.prn` |
| 🟡 | the horde's minds (a small network each), citizens' lives and faces | they want you or whoever of yours is nearer; citizens walk, run away, and turn |
| ✅ | The Men on foot and at the wheel, giant bugs, enemy scientists | `ar_foes.prn`, `ar_cars.prn` |
| 🟡 | robot dogs (legs that come off), raptors (dodging, the vault) | they leap, bite, circle, hunt in turns; no parts, no dodge |
| ✅ | BIG RIG | `ar_bosses.prn` |
| 🟡 | THE DUCK | everything he does but the parry with a drawn blade, and his young do not spit |
| ✅ | cars, wrecks, Car Bomb, TITANs that throw them, fares, petrol | `ar_cars.prn`; SHANKPIT's six shapes and paints (`ar_carbody.prn`), but all six drive alike; one fare waits at a time, not six |
| ✅ | six guns, the katana and the three legendary ones, the rocket launcher and its jets | the engine's, `ar_fight.prn`; and claws |
| ✅ | the bow, the hammer and its tower, the rifle's grenade | `ar_tools.prn`; the bow's rules are PARENA's. One button more, the weapon's own: Grenade, Dash, Tower |
| ⬜ | the spray can, duels blade against blade | |
| ✅ | cover | `ar_cover.prn`: SHANKPIT's `cover.c` on GF's world. The crouch key snaps to it; a tap is a blind shot, held you come out over it or round its end; the stick walks along it; jump goes over it |
| ✅ | The Men take cover | `ar_hide.prn`: SHANKPIT's numbers and choices (`men-hide-*`). Three in four with a gun look for something between you and them, kneel behind it or step out round the end of a wall, shoot once to three times, go down again. In the streets of 27 cities half of those who look find something (one in four before the kerbs had as much along them as SHANKPIT's rule says); Garden City has the least. Not from SHANKPIT: a wall is found by asking every box, not by feeling for it |
| GF's own | **the raptor casts frost** | the founder's character spec: Blink, Frostbolt, Cone of Cold, Frost Nova, Ice Lance, Wand on an action bar, Blizzard or Glacial Prison ([`GF_CHARACTERS.md`](GF_CHARACTERS.md)). The raptor with guns is still there to pick |
| GF's own | **the land shark on his skateboard** | the same spec's second character: Charge, Mortal Strike, Thunderclap, Whirlwind, Berserk, auto-attack; Unbreakable Will or Grand Slam. The founder's tiger shark, a skateboard and sixteen animations on it made for this |
| GF's own | the raptor hunts (with guns) | `ar_pounce.prn`, `ar_fight.prn`, `ar_raptor.prn`. **Pounce** (the button beside the thumb, T): onto whoever has the yellow ring, 34 units at the most, off a roof, over a car, out of cover; he goes down, whoever is beside him is thrown aside; kill with it and you may go again at once, else 2.6 s. Nobody there: a leap ahead. It is there with every weapon but the rifle, the katana and the hammer, which have a button of their own. **Teeth, claws, both feet**: the model's three attacks, on the run from the hips up. Dead, he falls and lies there |
| ✅ | music | Meadow, then Zombie Night with its drums, when SHANKPIT's rules say so: the same PARENA soundtrack, a wasm of its own (`gf/music.modules`, `shankphone/host/sh_beat.prn`) |
| ✅ | the sea, piers, boats, islands | SHANKPIT's, island for island (`gf/arcade/ar_isles.prn`, `ar_sea.prn`; 175 islands of 12 cities checked against `bigo_isles.c`): seven kinds, each with its jetty; swimming and diving; treasure and the crew that wants it back; maps in bottles; an outpost of The Men to clear. GF has no slopes, so where SHANKPIT has a ramp (the wreck, the wood) there is something to climb. |
| ✅ | the beach | GF's own. Along the shore of a city by the sea, block by block: umbrellas, volleyball, a drum circle, Muscle Beach. About forty beings near you (`b-ally` 20 to 34 says what each does; where he belongs is a function of the block, `beach-spot!`), apart from the eight citizens of the streets, never the last 22 rows of the table. They run from the dead and from gunfire and come back. Surf, voices, drums and a stage to listen to: `sp_ear` says what, `shankphone/host/sh_beach.prn` makes it |
| ✅ | ships | SHANKPIT's nine vessels (`ar_fleet.prn`, `ar_fleet_show.prn`; `rules/bigo_fleet_rules.prn`): skiff, jet ski, speedboat, trawler, tugboat, schooner, The Men's patrol boat, oil tanker, container ship. They lie at the piers and jetties, at anchor off the coast, and pass along it, where the same seed has them in SHANKPIT. From the trawler up you walk about on deck, and it takes you with it; a great one has a landing stage at the waterline, a gangway and stairs to a bridge. E takes the wheel, lets go of it, and climbs aboard out of the water or a small boat. The schooner goes by the wind. Hulls shove each other by weight; a tanker takes about nine rockets, goes up sixteen times, burns on the water round it and settles with her house showing. The Men come after you in boats. **Not there yet:** her name on the hull (the page says it when you take the wheel), engines, horns and groaning plates to hear, anybody aboard the ships that pass, the dead boarding you. GF's own: the stairs' rails hold him, and he can climb out of the sea on to a deck |
| ⬜ | offices and the people in them, day and night, weather, thirteen languages, runs recorded and played back | |
| ✅ | the phone: bars, map, cards, aim that helps a thumb, sound, the last screen | `ar_page.prn`, `shankphone/host/sh_fight.prn` |
| ⬜ | other players | waits for servers |

Next, in the order a player would miss them: shops and houses to walk into (the university's doors and rooms will do for them); the sunk highway and the canals (with the boats that belong there).

## Newell University

Eleven buildings and eleven glass bridges on twelve blocks, two blocks north of where every run begins, in every city: straight up the avenue, over a lake, and under the tower that stands over the road.
81 storeys, 98,000 square metres of floor (1,055,000 square feet), 239 rooms with a door. The Louvre shows its pictures on 72,735 square metres (782,910 square feet; presse.louvre.fr), and `arcade_newell_test.mjs`
adds ours up on every push. A man is 6.5 units here and 1.8 metres, so 3.6 units are a metre.

| | |
|---|---|
| **What there is** | West House: the vault, the lobby, offices, the gallery, the library, laboratories, residences, the baths, a restaurant. East House: a reactor, the gaming lounge, a theatre, a machine hall, a dojo, a greenhouse. The Tower over the avenue, from the crossing on its second storey to the glass room at its top. Wings for laboratories, residences, books, plants, containment, power, guns and a second theatre |
| **How it is made** | a function of the seed, like the city: a storey is a theme, a theme is a plan of 9 x 9 letters and what each lettered room is for (`ar_newell.prn`, `ar_newell_rooms.prn`). Only the storeys you can see into exist; the rest of a building is a box with a front on it. What is broken stays broken |
| **Lifts** | thirteen glass ones (`ar_newell_lift.prn`). One comes when you stand at its gate; the page shows its buttons; it takes everybody who is standing in it |
| **Everybody finds you** | through the doors, floor by floor: whoever is after you goes from room to room towards you, in from the street by the nearest door, and up by stairs nobody sees |
| **Evening** | the nearer you come the later it gets (`nu-dusk!`): sky, haze, sun, a moon beside the tower; the city's windows and street lamps come on with it (`mod-sun`, `mod-pane` in `gf/engine/sp_mods.prn`) |
| **Glass breaks** | `ar_newell_glass.prn`: windows, rails, cases, tanks, the Glass Room. By a shot (which goes on), teeth, a pounce, a blast, a body, a car. Sight goes through it: The Men shoot at you through a window. What is broken is a number in a list; the rows are put down again without it, 0.4 ms |
| **Down the courts** | each house has a court from the vault to a glass roof. From the roof you look down it; it bears whoever walks on it, and breaks under whoever falls on it: from a window of the tower, nine storeys down to the vault (`nu-crash!`; `nu-lands!` stands him on it, however fast he comes) |
| **Who is there** | `ar_newell_people.prn`: The Men at their posts, once a storey, more where there is something to guard; they come when they see you, are shot at, or hear you. White coats and guests walk from room to room. A paper on one storey in three is a choice of a power. Tanks hold DNA, health, one of the dead, or a raptor on your side (three at most) |
| **The nod to the map `bridge`** | a bridge and a big building; in the vault, a warm lamp (1.00, 0.80, 0.45) next to a cold one (0.85, 0.92, 1.00), which are the two of that map, and what grows under them, behind a wall that stops 3.9 units over the floor: you slide under, nobody else does |
| **The look** | every surface is worked out for the pixel (`ar_newell_show.prn`, kinds 16..31 of `sp_3d.prn`): marble, carpet, lacquer and brass, books, bottles, screens. The polished floors show the room upside down: when the picture is done, each of their pixels asks it what stands along the line that leaves the floor there |
| **What it costs** | 11 to 13 ms a frame inside on a slow server core (the city: 8). The plan says which cells the eye can reach, and rows that stand only in others are left out; other storeys are drawn only where the court is; near things first. The page drops the reflections when a frame takes more than 13 ms for a while (`sp_quality`) |

## What it is tested on

`scripts/gf_test.sh`, the last suites: `arcade_town_test` (SHANKPIT's own answers for 48 cities), `arcade_hills_test` (its heights for 30, and runs on them), `arcade_isles_test` (its islands and piers for 12; then across in a boat, ashore, dig, swim, dive, and 18,000 ticks of random keys out there), `arcade_beach_test` (the crowd in 6 cities at 4 stretches, five minutes at each, volleyball, surfers, the dead coming and going, room left for the horde, the time a picture takes), `arcade_fleet_test` (71 ships of the roads, 96 berths, the wind and every hull's outline against SHANKPIT's own answers for 8 cities; each of them driven; decks, rails, stairs to both bridges; boarding; collisions; a tanker's end; patrol boats; 32,000 ticks of random keys at sea), `arcade_run_test` (every rule once; 1,600 pounces from streets and roofs, never inside anything; The Men in 27 cities; whole runs by a machine), `arcade_feel_test` (3,700 ticks, the same bits), `arcade_test` (148 checks; 2,000 random runs by
default, 20,000 when it was written: never inside anything, never stuck, the camera never in a wall), `shankphone/tools/verify.mjs`.
Not tested here: a real tablet. The page was played in Chrome with simulated thumbs at tablet and phone sizes, under the app's own security header.
