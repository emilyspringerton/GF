# SNUGPIT: the cozy game

Working title. Founder, 2026-12-28: *"We need to create a cozy game."* / *"Let's take ShankPit GF and we'll fork it into a cozy game."* / *"It's not really a cozy game."* /
*"Fuck it. Let's add a flamethrower."* / *"Oh, add restaurants."* / *"There are restaurants already, but add more."* (A cozy tower was floated and taken back: *"never mind on the tower part."*)

It is a fork of GF, on the branch `cozy`, with all of GF's history. It keeps GF's engine, islands, sea, boats, beach, town and raptor, and takes out everybody who means harm.

## The rules
1. **Nobody and nothing can be hurt**, you included. No health, no timer, no failing. `gf/tests/cozy_test.mjs` stands in more than twenty places for forty minutes and fails if anybody but ordinary people turns up.
2. **Nothing wilts, nobody is cross, nothing is missed.** A dry bed waits. A fish that gets away is followed by another. It stays late until you sleep.
3. **One button does whatever there is to do**, and says beforehand what that is.
4. **It plays it straight.** The flamethrower is real, and it is for marshmallows.
5. Everything said is text in a live region, and can be read aloud.

## What there is
| | |
|---|---|
| Home | GF's haven island (city 0, seed 4): four huts, a hall, a fire, a jetty with boats on it |
| Neighbours | Barnaby (tortoise), Clover (rabbit), Pebble (penguin), Mabel (bear), Fidget (fox). Each would like something small every day. As they get fond of you the village gets lanterns, flowers, bunting, a windmill, a pond, a balloon |
| To do | garden (three crops), fish (a moonfish after dark), dandelions, hug trees, shells, driftwood, sea glass, dig where the X is, sit, sleep |
| Restaurants | eighteen: Mabel's hall, one on every island by its jetty, the beach's three stands. You give the cook something if you have it and eat anyway if you have not. A food tour counts them |
| The flamethrower | hold Q, the right trigger, or *Flame*. Marshmallows, popcorn out of dandelions, a bigger fire, the balloon goes up, the sea steams. Burnt grass is green again in under a minute |
| A day | twelve minutes from six in the morning to midnight |

## Where it is
`gf/cozy/` the game (its state, folk, doing, eating, flame, show, mode) · `gf/cozy.modules` the build · `cozy/host/`, `cozy/web/` the page · `scripts/cozy_web.sh <dir> [zip]` builds it · `gf/tests/cozy_test.mjs`.
In GF's own files the cozy game is one question, `(cozy?)` in `ar_store.prn`, and one hook, `isle-more!`; the arcade is unchanged and its tests still pass.

## Not done
- A repository of its own: the branch is ready to become one. A name: SNUGPIT is a stand-in.
- Not played on a real phone, tablet or gamepad yet. Thumbs were tried in an emulated phone only.
- The town and the far islands have boats, food and shells' worth of nothing much else to do. The neighbours do not leave the island. Speech is not voiced, only read aloud by the browser.
