# SHANKPHONE GF

The app that carries ARCADE. It installs beside SHANKPIT's SHANKPHONE (its own application id, `industrial.einhorn.gf.shankphone`) and has nothing
of the network tools in it yet: a first screen with the game running behind it, the game, and a sheet for pausing and settings.

**On a phone or tablet:** <https://github.com/emilyspringerton/GF/releases/download/shankphone-latest/SHANKPHONE-GF.apk> (Android 8 or later). It is
replaced by every push to `master` that builds and passes every GF test.

| | |
|---|---|
| `host/sh_host.prn` | the page's code, in PARENA → TypeScript → JavaScript. No hand-written JavaScript |
| `web/` | the page, its look, the fonts (Barlow, OFL), the icon (`gf/tools/raptor_icon.py` cuts it from the raptor's model) |
| `android/` | the shell, after SHANKPIT's `android-netkit`, without sockets, sign-in or any other origin: a WebView, full screen, a buzz |
| `tools/verify.mjs` | is the built page whole, and does the game start in it |

```sh
scripts/shankphone_web.sh /tmp/web && node shankphone/tools/verify.mjs /tmp/web     # the page
python3 -m http.server -d /tmp/web                                                  # play it in a browser
SHANKPHONE_WEB=/tmp/web gradle -p shankphone/android :app:assembleRelease           # the app (needs the Android SDK)
```

**Controls.** Left thumb: a stick that starts where you touch; pushed right up for a moment, he runs. Right thumb: drag to look; while you walk it
steers. Jump says *Over* or *Climb* and turns yellow when there is something to take hold of. Keyboard: WASD, Space, Shift runs, Ctrl or C kneels and
slides, V the view, Esc pauses. A click walks there; a pad works.

**The look.** The city has one rule, a yellow edge is one you can take hold of, and the app keeps it: yellow is the thing to press and nothing else.

**The signing key.** Android only updates an app signed with the same key. If this repo has the four `SHANKPIT_ANDROID_*` secrets that SHANKPIT has,
they are used. Until then the workflow keeps a key of its own in the Actions cache: fine for trying it out, but if the cache is ever cleared the next
APK has to be installed after uninstalling this one.
