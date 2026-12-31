#!/usr/bin/env bash
# Builds the cozy game's page, from source, into <outdir>. Nothing built is kept in the repo.
#   <outdir>/cozy.wasm    the game (gf/cozy.modules)       <outdir>/music.wasm   its music (gf/music.modules)
#   <outdir>/host.js      the page's code: cozy/host/*.prn, and what makes the sound, which is the SHANKPHONE's -> TypeScript -> JavaScript
#   <outdir>/index.html, style.css, icon.svg, fonts/       cozy/web, as they are
#   scripts/cozy_web.sh <outdir> [zip]
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:?usage: cozy_web.sh <outdir> [zip]}"; ZIP="${2:-}"; mkdir -p "$OUT"
PARENA="${PARENA_BIN:-../PARENA/.parena-bootstrap}"
scripts/gf_build.sh gf/cozy.modules "$OUT/cozy.wasm"
scripts/gf_build.sh gf/music.modules "$OUT/music.wasm"
W="$(mktemp -d)"; trap 'rm -rf "$W"' EXIT
cat cozy/host/cz_words.prn cozy/host/cz_talk.prn cozy/host/cz_host.prn shankphone/host/sh_beach.prn shankphone/host/sh_beat.prn <(sed -n '/^;; ---- sound:/,$p' shankphone/host/sh_fight.prn) > "$W/host.prn"
"$PARENA" build "$W/host.prn" -o "$W/host.ts" >/dev/null
node --no-warnings scripts/ts_strip.mjs "$W/host.ts" "$OUT/host.js"
cp -r cozy/web/. "$OUT/"
if [ -n "$ZIP" ]; then mkdir -p "$(dirname "$ZIP")"; rm -f "$ZIP"; Z="$(cd "$(dirname "$ZIP")" && pwd)/$(basename "$ZIP")"; (cd "$OUT" && find . -type f | LC_ALL=C sort | zip -q -X "$Z" -@); fi
echo "built $OUT ($(du -sk "$OUT" | cut -f1) KB)"
