# SNUGPIT: the cozy game

Working title. Founder, 2026-12-28: *"We need to create a cozy game."* / *"Let's take ShankPit GF and we'll fork it into a cozy game."* / *"It's not really a cozy game."* /
*"Fuck it. Let's add a flamethrower."* / *"Oh, add restaurants."* / *"There are restaurants already, but add more."* (A cozy tower was floated and taken back: *"never mind on the tower part."*)

It is a fork of GF, on the branch `cozy`, with all of GF's history. It keeps GF's engine, islands, sea, boats, beach, town and raptor, and takes out everybody who means harm.

## The rules
1. **Nobody and nothing can be hurt**, you included. No health, no timer, no failing. `gf/tests/cozy_test.mjs` stands in more than twenty places for forty minutes and fails if anybody but ordinary people turns up.
2. **Nothing wilts, nobody is cross, nothing is missed.** A dry bed waits. A fish that gets away is followed by another. It stays late until you sleep.
3. **One button does whatever there is to do**, and says beforehand what that is. While somebody is talking to you there are also up to three things to say or do (1, 2, 3, the D-pad, or a tap); none of them is ever needed.
4. **It plays it straight.** The flamethrower is real, and it is for marshmallows.
5. Everything said is text in a live region, and can be read aloud.

## What there is
| | |
|---|---|
| Home | GF's haven island (city 0, seed 4): four huts, a hall, a fire, a jetty with boats on it |
| Neighbours | Barnaby (tortoise), Clover (rabbit), Pebble (penguin), Mabel (bear), Fidget (fox). They live their own days (below). Each would like something small every day. As they get fond of you the village gets lanterns, flowers, bunting, a windmill, a pond, a balloon |
| To do | garden (three crops), fish (a moonfish after dark), dandelions, hug trees, shells, driftwood, sea glass, dig where the X is, sit, sleep |
| Restaurants | eighteen: Mabel's hall, one on every island by its jetty, the beach's three stands. You give the cook something if you have it and eat anyway if you have not. A food tour counts them |
| The flamethrower | hold Q, the right trigger, or *Flame*. Marshmallows, popcorn out of dandelions, a bigger fire, the balloon goes up, the sea steams. Burnt grass is green again in under a minute |
| A day | twelve minutes from six in the morning to midnight |

## The neighbours (2026-12-31)
Founder: *"Start with the neighbors. Let's make it really robust ... program a lot of different interactions."* / *"We need to have emergent behavior. So how can we have little things that can lead to emergent
behavior?"* / *"give them each their own personalities"* / *"you kind of wonder if they're like a real player or not"* / *"Give them some life."*

Nobody follows a script. `gf/cozy/cz_mind.prn` is seven small rules, and the days are what happens when they meet:

| Rule | What it is | What comes of it |
|---|---|---|
| Needs | hungry, lonely, restless, tired, curious; each at his own rate. The highest score is what he does next, with some chance in it | nobody's day is the same as yesterday's |
| Things | wood, fish, vegetables, trinkets and bowls of soup are really made and really used up | Pebble's wood is Fidget's trinket is Pebble's again; enough food for Mabel is a feast for all |
| News | he knows what he saw or was told. Pebble makes it one more, Fidget makes it twice as many | your two fish come back to you as eight |
| Crazes | what one is mad about rubs off; by morning it is what he asks you for; it wears off, and he does not catch the same one twice running | waves. Give somebody a thing and you may start one |
| Tunes | the same, hummed. Four with the same tune at the fire, and they all sing | two or three evenings in ten, left alone |
| Fondness | he looks up whom he likes, and so likes him more. Two who differ about something small make it up by the fire. Never with you | who is whose friend is different in every village |
| You | what you give, tell, hum and do goes round like the rest | |

**Who they are** is one table, `mi-tr`: how fast each need grows, how long he hesitates, how often he changes his mind or is miles away, his pace, how often he looks at you, how jumpy he is, how he tells a story.

**How they do it** is after MISHRI, the founder's Minecraft bot (`src/humanness/HumannessLayer.ts`, `src/behavior/BehaviorOrchestrator.ts`): a delay before anything, a turn that goes a little too far and comes back,
stopping on the way, a second look, standing there miles away, a score with noise in it and a penalty for doing the same again. And they jump back when you jump, and kick a dandelion because you did.

**With you**: news, come along (on foot, by boat, to a restaurant, where he has an opinion), a hug, a present, tell him what you did, a good word for somebody, hum together, lend a hand, dance, high five, how are you.
Fondness has five steps, and there is only so much of it in one day: a dear friend takes at least eight; each has a story in four chapters. Friends wave, come over, bring you things, and meet you at the beach when you have been away.
The list of who is doing what is on the page where you stop for a bit.

It is kept in 384 more numbers (`sg-mind`). A village from before keeps its friends.

## Where it is
`gf/cozy/` the game (its state, minds, folk, doing, eating, flame, show, mode) · `gf/cozy.modules` the build · `cozy/host/`, `cozy/web/` the page (`cz_talk.prn` is what the neighbours say) · `scripts/cozy_web.sh <dir> [zip]` builds it · `gf/tests/cozy_test.mjs`, `gf/tests/cozy_folk_test.mjs` (`DIARY=1` prints ten days of them).
In GF's own files the cozy game is one question, `(cozy?)` in `ar_store.prn`, and one hook, `isle-more!`; the arcade is unchanged and its tests still pass.

## Not done
- A repository of its own: the branch is ready to become one. A name: SNUGPIT is a stand-in.
- Not played on a real phone, tablet or gamepad yet. Thumbs were tried in an emulated phone only.
- The town and the far islands have boats, food and shells' worth of nothing much else to do. The neighbours leave the island only with you. Speech is not voiced, only read aloud by the browser; the tunes are hummed, and have been measured, not listened to.
