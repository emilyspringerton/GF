# GF's characters

*2026-12-26. Session `sess-20261225-1231-bcf1ed43`. The founder's spec came with two files and no other words: the text below, and the tiger shark's model.*

You pick who you are on the first screen. **The raptor** casts frost from an action bar. **The land shark** rides a skateboard and has to get close: he charges, bites, spins and slams.
**The armed raptor** is ARCADE as it was before this, whole: six guns, a bow, a hammer, and its own teeth.

| File (`gf/arcade/`) | What |
|---|---|
| `ar_kit_rules.prn` | every number of both characters, each with the spec's own name for it. To change how strong something is, change it here and nowhere else |
| `ar_kit.prn` | the action bar: whose turn it is, the global cooldown, casts, the press that waits, which way he faces, what the page is told |
| `ar_frost.prn` | the raptor's six spells and his two ultimates |
| `ar_shark.prn` | the land shark's five blows and his auto-attack |
| `ar_kit_show.prn` | what it all looks like |
| `ar_skater.prn`, `shark_data.prn` | the land shark as you see him: which of his animations is which move; himself and his board, packed |
| `gf/tools/skater.py` | what made the skateboard, and the sixteen animations he does on it. Out of it come `gf/art/skateboard.glb` and `gf/art/tigershark_skater_rigged.glb` (his own seventeen first, then the new ones); `gf/art/tigershark_rigged.glb` is the model as it came |
| `gf/tests/arcade_kit_test.mjs` | a check for every line of the spec, by its name, and whole runs by a machine that presses what it likes |

## The spec, word for word

> **GF raptor character spec v0**
>
> Repo: emilyspringerton/GF (Gary’s Fork). Character 1 of several. Status: draft, decisions below are locked unless marked open.
>
> **Summary**
>
> The raptor is GF’s first playable character. It keeps the raptor already in ARCADE (gf/arcade/ar_raptor.prn, its model and animations) but plays with different controls from SHANKPIT: an action bar in the style of World of Warcraft, modelled closely on the Frost Mage.
>
> **Action bar**
>
> - BEH-01: The raptor’s kit is six buttons: Blink, Frostbolt, Cone of Cold, Frost Nova, Ice Lance, Wand.
> - BEH-02: The raptor has an ultimate, chosen by the player from two options: Blizzard or Glacial Prison.
>
> **Resource**
>
> - POL-01: There is no mana. The raptor can never run out of anything to cast. This matches SHANKPIT, where ammunition is never truly exhausted.
> - BEH-03: Every spell is gated by its own cooldown.
> - BEH-04: Wand has no cooldown beyond the global cooldown and is always available to press.
>
> **Global cooldown**
>
> - MET-01: Global cooldown is 742 ms.
> - BEH-05: Every action-bar press, instant or cast, starts the global cooldown at the moment of the press, as in World of Warcraft. On a cast, it runs while the cast bar fills.
>
> **Frostbolt**
>
> - BEH-06: Frostbolt has a cast bar.
> - MET-02: Frostbolt cast time is 1,442 ms.
> - BEH-07: Frostbolt requires the target to be in front of the raptor. In front means the raptor’s own facing, as ar_raptor.prn draws it, not the camera line.
>
> **Wand**
>
> - BEH-08: Wand does not require facing.
>
> **Frost Nova**
>
> Scale for distances: a man is about 6.5 units tall; the raptor is about 11 units nose to tail.
>
> - BEH-09: Roots every enemy within the radius. Rooted means they cannot move but can still shoot and cast.
> - BEH-10: Damage does not break the root.
> - MET-03: Root lasts 3 s.
> - MET-04: Radius is 4 raptor lengths, about 44 units. Nova is a crowd tool, sized for horde fights in the style of Vampire Survivors.
> - MET-05: Cooldown 9 s.
>
> **Cone of Cold**
>
> - BEH-11: A blast out of the raptor’s front, by its own facing. Damages and slows everything inside.
> - MET-06: 44 degrees wide.
> - MET-07: Reaches 33 units.
> - MET-08: Slows to half speed for 4 s.
> - MET-09: Cooldown 6 s.
>
> **Ice Lance**
>
> - BEH-12: Instant cast, small damage.
> - BEH-13: Triple damage on a target rooted by Frost Nova. Cone of Cold’s slow does not count as frozen.
> - BEH-14: Requires the target in front of the raptor, same as Frostbolt.
> - MET-10: No cooldown beyond the global cooldown.
>
> **Blink**
>
> - BEH-15: Teleports the raptor 33 units the way it faces. This matches Cone of Cold’s reach, so Cone then Blink lands at the cone’s far edge.
> - MET-11: Cooldown 12 s.
>
> **Ultimates**
>
> Each GF character has its own two ultimates; there is no shared pool. The raptor’s are Blizzard and Glacial Prison. Charging uses the existing system and is out of scope here: kills fill Flow, 100 to use, up to 300, and the ultimate is drafted at the start of a run (gf/arcade/ar_rogue.prn, rules/bigo_run_rules.prn).
>
> - BEH-16: Blizzard is a rework of the existing Requiem ultimate.
> - BEH-17: Blizzard summons centred on the raptor, then stays where it was cast. The play is to move around inside it and drag the horde through.
> - MET-12: Blizzard radius is 6 raptor lengths, about 66 units.
> - MET-13: Blizzard lasts 8 s.
> - BEH-18: Enemies inside Blizzard take damage every second and are slowed to half speed.
> - BEH-19: Glacial Prison keeps its name and is reworked into an Ice Block: the raptor is frozen solid and takes no damage.
> - Reference: files in gf/arcade/rules/ are synced from SHANKPIT and not edited in GF, so the raptor’s ultimates are defined in GF’s own code.
>
> **Other characters’ ultimates**
>
> The four remaining existing ultimates go to the next two characters, two each.
>
> | Character | Existing ultimate | GF name | What it does today |
> |---|---|---|---|
> | Warrior | Unbreakable Will | Unbreakable Will | No damage taken for a time |
> | Warrior | Monsoon | Grand Slam | Throws every zombie in the radius away and hurts them |
> | Priest | Final Spark | Benediction | A beam down your aim |
> | Priest | Wish | Wish | A large heal |
>
> **Character 2: Warrior, a skateboarding land shark**
>
> The warrior is a land shark riding a skateboard. It uses the existing tigershark model (SHANKPIT assets/goldenband/shark, packages/simulation/bigo_shark.h), which already has walk, run, hop, jump, flip, climb, sneak, three attacks, bow and death clips.
>
> - BEH-20: The kit is five buttons plus auto-attack: Charge, Mortal Strike, Thunderclap, Whirlwind, Berserk.
> - POL-03: No Rage. Cooldowns only, same as the raptor.
> - BEH-21: Auto-attack works exactly like World of Warcraft’s: it swings on its own timer while the target is in reach and in front.
> - BEH-22: Ultimates are Unbreakable Will and Grand Slam.
>
> | Ability | Effect | Size | Duration | Cooldown |
> |---|---|---|---|---|
> | Charge | Rushes to the target and stuns it | 46 units | Stun 0.4 s | 12 s |
> | Mortal Strike | Big hit; the target cannot heal at all | Melee | 6 s no healing | 7 s |
> | Thunderclap | Ring around the shark; slows to half speed. Thunderclap is the slow | 27 units radius (44 divided by the golden ratio) | Slow 4 s | 7 s |
> | Whirlwind | Spins on the board, damaging everything around; the shark keeps moving. Whirlwind is the damage | 27 units radius | 2,742 ms | 8 s |
> | Berserk | 50% more damage dealt, 40% more damage taken | Self | 10 s | 22 s |
>
> Assets to generate (in scope): a skateboard model, and riding animations for the tigershark, including the Whirlwind spin on the board.
>
> Open for the warrior: damage numbers for auto-attack, Mortal Strike and Whirlwind; auto-attack swing speed; whether the 742 ms global cooldown applies as it does for the raptor.
>
> **How Wand and Frostbolt pick who they hit**
>
> - INV-01: Wand and Frostbolt work exactly the way the game’s current auto-target works. No new behaviour is built for this.
> - Reference: gf/arcade/ar_fight.prn (aim-pick, aim-tick!) picks the target each frame, near the look line, nearest first, line of sight required. ARCADE runs with it on by default (rw-touch set to 1 in ar_rogue.prn).
> - Reference: gf/arcade/ar_tools.prn (loose!) already leads a moving target for projectiles, as the bow does today. Frostbolt and Wand projectiles use the same path.
>
> **Out of scope for v0**
>
> - Tab-assisted target selection. May be layered on later.
> - Arcane Power as an ultimate. Floated and dropped as too close to Ice Block.
> - A mana bar or mana-as-shield. Rejected.
>
> **Open**
>
> - Frostbolt: damage, slow effect, cooldown if any, whether moving cancels the cast.
> - Wand: damage and fire rate.
> - Ice Lance and Cone of Cold: damage numbers.
> - Blink: whether it passes through walls.
> - Blizzard: damage per second. Glacial Prison: how long it lasts, and whether the raptor can act inside it. Both: what each Flow tier changes.
> - Key bindings for the bar.

## Every line of it, and where it is

| | In the game | How it is known |
|---|---|---|
| BEH-01 | the bar, `kit-n`; on a tablet two rows of three under the thumb, on a keyboard one row and the keys 1 to 6 | pressed, all six |
| BEH-02 | the draft at the start of a run has these two cards and no third | |
| POL-01 | there is nothing to run out of: no such number exists | ten minutes of the wand without a pause |
| BEH-03 | `kit-cd`; each button has a clock of its own | from press to press, in milliseconds |
| BEH-04 | `kr-wand-dmg` is all the wand has | 81 in a minute, held |
| MET-01, BEH-05 | `kr-gcd-ms`; `kit-go!` starts it when the button goes, cast or not | each of the six; and under a cast it is over first |
| BEH-06, MET-02 | `kr-bolt-ms`; the cast bar is under the raptor | it leaves him 1,442 ms after the press |
| BEH-07 | the way he faces is worked out in the tick, by `ar_raptor.prn`'s rules (`face-tick!`), and the picture shows it between two of them. In front is 90 degrees to either side, as in World of Warcraft | walk him towards you: he looks at you, you look at the zombie, and there is no Frostbolt |
| BEH-08 | the wand asks nothing | the same zombie, the wand hits it |
| BEH-09, MET-03, MET-04 | `be-root!`, asked by everything that can move somebody (`ar_beings.prn` `be-hold!`): walking, leaping, being thrown, being pushed by the crowd | nine kinds of enemy, BIG RIG and THE DUCK too, held still for 3 s; a zombie bites, one of The Men shoots, a scientist raises his dead |
| BEH-10 | nothing ends it but its time | hurt, and still held |
| MET-05 | `kr-nova-cd` | 9,000 ms |
| BEH-11, MET-06, MET-07 | `in-cone?`: out of his own front, to their skin, not through a wall | a fan of them at every 10 degrees and every distance |
| MET-08 | `be-halve!` | half as far in the same time, for 4,000 ms |
| MET-09 | `kr-cone-cd` | 6,000 ms |
| BEH-12, BEH-13 | `frost-hit!`: three times on whoever a Nova holds | 45, slowed 45, held 135. The button glows while the one you mean is held |
| BEH-14 | as Frostbolt | |
| MET-10 | no clock of its own | 81 in a minute |
| BEH-15, MET-11 | `blink!` | 33.0 units in every direction; a thousand from anywhere in twenty cities, never inside anything |
| BEH-16, BEH-17 | `blizzard!`: like Requiem it goes through walls, and it stays where it was called up | he walks away from it, and it goes on there |
| MET-12, MET-13, BEH-18 | `kr-bz-r`, `kr-bz-ms`, `kr-bz-every` | eight times in 8 s, to 66 units |
| BEH-19 | `block!`: nothing hurts him, throws him or pulls him | four zombies at his throat |
| BEH-20 | the bar, five buttons. A sixth square has no button in it, only auto-attack's clock: dark while there is nobody in reach | |
| POL-03 | nothing to run out of, here either | ten minutes of all five, held |
| BEH-21 | `swing-tick!`, as in World of Warcraft: the clock runs whether anybody is there or not, a blow that is ready falls the moment somebody is, on the move too; the global cooldown and Mortal Strike have no say in it | every 1,242 ms; not behind him, not out of reach |
| BEH-22 | the draft at the start of a run has these two cards | nothing hurts him; every zombie near him flies |
| Charge | `charge-tick!`: the engine moves him, walls and kerbs as ever, 150 units a second, and what is lower than his chest he jumps. Whoever he gets to sees stars (`be-stun!`) | from 45 units, not from 47; 400 ms in which nobody walks, bites or shoots; over a car; from anywhere in sixteen cities, never inside anything |
| Mortal Strike | `be-wound!`, asked by whatever mends somebody | a bug that eats gets better, one he struck does not, for 6,000 ms |
| Thunderclap | `be-halve!` on everybody in the ring | to 27 units, half as far in the same time, for 4,000 ms; and nobody is hurt: it is the slow |
| Whirlwind | `whirl-tick!`: eight times round | to 27 units, for 2,742 ms, and he goes as fast as without it |
| Berserk | in `be-hurt!` and `hero-hurt!`, whoever deals it | half as much again dealt, 40% more taken, for 10,000 ms |
| the skateboard, the riding, the spin | `skater.py`, played by `ar_skater.prn`: standing, pushing, rolling, low and fast, ollie, kickflip, powerslide, Charge, bite, claw, Mortal Strike, Thunderclap, Whirlwind, Berserk; and he swims like what he is, the board on his back. Dead, it rolls away from under him | the tool checks every frame (wheels on the ground, feet on the board, nothing jumps), the pictures were looked at, and in the game each has the right one |
| the rules files | nothing in `gf/arcade/rules/` was touched; `gf/tools/rules_sync.py --check` says so in every test | |
| INV-01 | `aim-pick` and `loose!`, unchanged: he only reaches as far as `kr-reach-u` | the one the aim has is the one it hits, unless somebody steps in between |

## What the spec left open, and how it is now

First answers, to be played with. Each is one line in `ar_kit_rules.prn`.

| | |
|---|---|
| Frostbolt | 240 damage, and it slows to half speed for 4 s. No cooldown of its own. Moving or jumping breaks the cast, turning does not; Blink goes off in the middle of one and ends it |
| Wand | 55 damage, as often as the global cooldown lets it: hold the button |
| Ice Lance, Cone of Cold | 45 (135 on somebody a Nova holds), 90 |
| How far a bolt goes | 100 units: 30 yards, by the scale in which the Cone's 33 units are 10 |
| Blink | walls stop it, and so does glass. It goes over what is lower than his chest: cars, barriers, rails; up and down hills; off a roof he falls from |
| Blizzard | 60, 90 or 130 a second, at 100, 200 or 300 Flow |
| Glacial Prison | 4, 5 or 6 s. He cannot do anything in it, and the same button lets him out sooner. At 200 Flow it heals 40, at 300 it ends in a Frost Nova |
| Keys | 1 to 6 in the order the spec names them, Z the ultimate. The left mouse button, F and a pad's right trigger are the wand. On a pad: LT Blink, RB Frostbolt, X Cone, Y Nova, LB Lance |
| The shark's global cooldown | the same 742 ms, on all five buttons |
| Auto-attack | 95 damage every 1,242 ms, a bite and a claw by turns, as far as the raptor's claws reach (11 units from his middle to their skin). It does not push anybody: a warrior who throws people out of his own reach is none |
| Mortal Strike, Whirlwind | 320; 45 each time round, 360 in all |
| Charge | at whoever you mean, if he is in front of you and in sight. On the way he can do nothing else. Out of the water too |
| The shark's keys | 1 to 5 in the order the spec names them, Z the ultimate. The left mouse button, F and a pad's right trigger are Mortal Strike. On a pad: LB Charge, X Thunderclap, Y Whirlwind, LT Berserk |
| Pressing too early | a press in the last 400 ms waits its turn, World of Warcraft's spell queue. A button held down goes again as soon as it may. Somebody not in front of you or too far off has 160 ms to be so after all, then the bar says what is in the way |
| Damage as you level | as the guns: 4% a level |
| Strength | a bot, 14 cities each, plays each of the three as they are meant to be played (the shark goes in, hits, and leaves BIG RIG and THE DUCK alone). With guns it lived 289 s and killed 87 a minute; the raptor 285 s and 90; the shark 324 s and 95. So no number had to be changed |

Some things follow from having no guns. **Last Round**, the power that is about the last bullet in a magazine, is offered to neither, and the one about your next shot not to the shark. THE DUCK leaves
no sword in his hand: what the blade did, the raptor's wand and the shark's teeth do from then on. The pack on his back fires while he fights, as it did while you held the trigger.
