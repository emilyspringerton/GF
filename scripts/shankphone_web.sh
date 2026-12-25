#!/usr/bin/env bash
# Builds the page GF's SHANKPHONE app is made of, from source, into <outdir>. Nothing built is kept in the repo.
#   <outdir>/arcade.wasm   ARCADE (gf/arcade.modules)
#   <outdir>/music.wasm    its soundtrack (gf/music.modules)
#   <outdir>/host.js       the page's code: shankphone/host/*.prn -> TypeScript -> JavaScript (no hand-written JavaScript)
#   <outdir>/index.html, style.css, icon.svg, fonts/     shankphone/web, as they are
#   scripts/shankphone_web.sh <outdir>
# Needs what scripts/gf_build.sh needs, and node 22.13 or later.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:?usage: shankphone_web.sh <outdir>}"; mkdir -p "$OUT"
PARENA="${PARENA_BIN:-../PARENA/.parena-bootstrap}"
scripts/gf_build.sh gf/arcade.modules "$OUT/arcade.wasm"
scripts/gf_build.sh gf/music.modules "$OUT/music.wasm"
W="$(mktemp -d)"; trap 'rm -rf "$W"' EXIT
cat shankphone/host/*.prn > "$W/host.prn"
"$PARENA" build "$W/host.prn" -o "$W/host.ts" >/dev/null
node --no-warnings scripts/ts_strip.mjs "$W/host.ts" "$OUT/host.js"
cp -r shankphone/web/. "$OUT/"
echo "built $OUT ($(du -sk "$OUT" | cut -f1) KB)"
