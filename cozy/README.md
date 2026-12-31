# SNUGPIT's page
What it is and what is missing: [`docs/COZY_NORTHSTAR.md`](../docs/COZY_NORTHSTAR.md).
```sh
scripts/cozy_web.sh /tmp/snugpit /tmp/snugpit.zip     # needs ../PARENA, LLVM 18, node 22.13 or later
python3 -m http.server -d /tmp/snugpit                 # play it
node gf/tests/cozy_test.mjs /tmp/snugpit/cozy.wasm     # everything there is to do, and that nobody is hurt
DIARY=1 node gf/tests/cozy_folk_test.mjs /tmp/snugpit/cozy.wasm /tmp/snugpit/host.js     # the neighbours, ten days left alone
```
`host/cz_words.prn` is what is on the page, `host/cz_talk.prn` what the neighbours say about their day and to each other. The village is kept in the browser (`sg-save`, 128 numbers, and `sg-mind`, 384: what is in the neighbours' heads).
