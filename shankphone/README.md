# SHANKPHONE GF

The app that carries ARCADE. It installs beside SHANKPIT's SHANKPHONE (its own application id, `industrial.einhorn.gf.shankphone`) and has nothing
of the network tools in it yet: a first screen with the game running behind it, the game, and a sheet for pausing and settings.

**In a browser:** <https://emilyspringerton.github.io/GF/arcade/>, the same page (`scripts/pages_site.sh`, `.github/workflows/pages.yml`).

**On a phone or tablet:** <https://github.com/emilyspringerton/GF/releases/download/shankphone-latest/SHANKPHONE-GF.apk> (Android 8 or later). It is
replaced by every push to `master` that builds and passes every GF test.

| | |
|---|---|
| `host/sh_host.prn` | the page's code, in PARENA → TypeScript → JavaScript. No hand-written JavaScript |
| `host/sh_fight.prn` | a run's: the words, bars, cards, fight buttons, last screen, sound |
| `web/` | the page, its look, the fonts (Barlow, OFL), the icon and the heads you pick from (`gf/tools/raptor_icon.py`, `gf/tools/head_icon.py` cut them from the models), the bar's icons (drawn in `index.html`) |
| `android/` | the shell, after SHANKPIT's `android-netkit`, without sockets, sign-in or any other origin: a WebView, full screen, a buzz |
| `tools/verify.mjs` | is the built page whole, and does the game start in it |

```sh
scripts/shankphone_web.sh /tmp/web && node shankphone/tools/verify.mjs /tmp/web     # the page
python3 -m http.server -d /tmp/web                                                  # play it in a browser
SHANKPHONE_WEB=/tmp/web gradle -p shankphone/android :app:assembleRelease           # the app (needs the Android SDK)
```

**Who you play** is picked on the first screen ([`docs/GF_CHARACTERS.md`](../docs/GF_CHARACTERS.md)); the page remembers it. The raptor has an action bar: six square buttons in the corner, or one row along the
bottom and the keys 1 to 6. What is dark on a button is how long it still takes, red is *not in front of you*, a glow is *now*. Hold one and it goes again as soon as it may. The land shark has five, and a
smaller square that is no button: how long till his next bite, dark while nobody is in reach.

**Controls.** Left thumb: a stick that starts where you touch; pushed right up for a moment, he runs. Right thumb: drag to look; while you walk it
steers. With guns, hold *Fire* and go on dragging (a finger held on the bar can do that too): the thumb that shoots also aims, and somebody close to where you look is taken to be who you meant.
The lightning is your ultimate (yellow when there is Flow for it), the hand raises your horde (6 biomatter each), *Drive* appears beside a car, *Rocket*
once you have found the launcher, and the weapon's name changes weapon. Jump says *Over* or *Climb* and turns yellow when there is something to take
hold of. Keyboard, as in World of Warcraft: W and S walk, A and D turn you and the camera, Q and E strafe (A and D strafe too while the right mouse button steers, behind cover and in first person). The arrow keys turn the camera alone, and it comes back behind you as you go on; Num Lock keeps you going (W or S stops it), in a car or a boat too. Space jumps, Shift runs, Ctrl or C kneels and slides, F or the left mouse button fires, Z ultimate, B horde, G car, X rocket, 1 to 6
weapons (1 to 3 on the cards), R loads, V the view, Esc pauses. A pad's stick, buttons and right trigger work.

**The look.** The city has one rule, a yellow edge is one you can take hold of, and the app keeps it: yellow is the thing to press and nothing else.

**The signing key.** Android only updates an app signed with the same key. If this repo has the four `SHANKPIT_ANDROID_*` secrets that SHANKPIT has,
they are used. Until then the workflow keeps a key of its own in the Actions cache: fine for trying it out, but if the cache is ever cleared the next
APK has to be installed after uninstalling this one.
