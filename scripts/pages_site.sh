#!/usr/bin/env bash
# What GitHub Pages serves at https://emilyspringerton.github.io/GF/ : the cozy game (cozy/web) at the root, and ARCADE, the same page the
# Android app carries, at arcade/.
#   scripts/pages_site.sh <outdir> [stamp]
# The only difference from what cozy_web.sh and shankphone_web.sh make: every file is asked for by build (?v=stamp), and the front page has a link
# to ARCADE. Pages lets a browser keep files for ten minutes, and a new host.js must never meet an old wasm.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:?usage: pages_site.sh <outdir> [stamp]}"; V="${2:-$(git rev-parse --short HEAD)}"
stamp() {   # <dir> <the game's wasm>
  sed -i -E "s#(href|src)=\"(style\.css|host\.js|icon\.svg)\"#\1=\"\2?v=$V\"#g" "$1/index.html"
  sed -i -E "s#\"($2|music)\.wasm\"#\"\1.wasm?v=$V\"#g" "$1/host.js"
  [ "$(grep -o "?v=$V" "$1/index.html" | wc -l)" = 3 ] && [ "$(grep -o "\.wasm?v=$V" "$1/host.js" | wc -l)" = 2 ] || { echo "FAIL: a file of $1 is not stamped" >&2; exit 1; }
}
scripts/cozy_web.sh "$OUT"
scripts/shankphone_web.sh "$OUT/arcade"
node shankphone/tools/verify.mjs "$OUT/arcade"
stamp "$OUT" cozy; stamp "$OUT/arcade" arcade
sed -i 's#A gamepad works too\.</p>#&\n    <p class="keys"><a href="arcade/" style="color:inherit">GF ARCADE is over here</a></p>#' "$OUT/index.html"
grep -q 'href="arcade/"' "$OUT/index.html" || { echo "FAIL: no way to ARCADE" >&2; exit 1; }
touch "$OUT/.nojekyll"
echo "site ready in $OUT, build $V"
