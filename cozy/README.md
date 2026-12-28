# SNUGPIT's page
What it is and what is missing: [`docs/COZY_NORTHSTAR.md`](../docs/COZY_NORTHSTAR.md).
```sh
scripts/cozy_web.sh /tmp/snugpit /tmp/snugpit.zip     # needs ../PARENA, LLVM 18, node 22.13 or later
python3 -m http.server -d /tmp/snugpit                 # play it
node gf/tests/cozy_test.mjs /tmp/snugpit/cozy.wasm     # everything there is to do, and that nobody is hurt
```
`host/cz_words.prn` is everything anybody says. The village is kept in the browser (`sg-save`, 128 numbers).
