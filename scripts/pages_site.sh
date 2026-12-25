#!/usr/bin/env bash
# What GitHub Pages serves at https://emilyspringerton.github.io/GF/ : the same page the Android app carries, playable at the root.
#   scripts/pages_site.sh <outdir> [stamp]
# The only difference from the app's copy: every file is asked for by build (?v=stamp). Pages lets a browser keep files for ten minutes, and a new
# host.js must never meet an old arcade.wasm.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:?usage: pages_site.sh <outdir> [stamp]}"; V="${2:-$(git rev-parse --short HEAD)}"
scripts/shankphone_web.sh "$OUT"
node shankphone/tools/verify.mjs "$OUT"
sed -i -E "s#(href|src)=\"(style\.css|host\.js|icon\.svg)\"#\1=\"\2?v=$V\"#g" "$OUT/index.html"
sed -i -E "s#\"(arcade|music)\.wasm\"#\"\1.wasm?v=$V\"#g" "$OUT/host.js"
[ "$(grep -o "?v=$V" "$OUT/index.html" | wc -l)" = 3 ] && [ "$(grep -o "\.wasm?v=$V" "$OUT/host.js" | wc -l)" = 2 ] || { echo "FAIL: a file is not stamped" >&2; exit 1; }
touch "$OUT/.nojekyll"
echo "site ready in $OUT, build $V"
