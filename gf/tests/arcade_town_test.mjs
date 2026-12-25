// gf/tests/arcade_town_test.mjs -- is a seed the same city in GF as in SHANKPIT? gf/tests/arcade_town.json holds SHANKPIT's own answers for 48 cities (its
// packages/world/bigo_city.c, asked by a small C program): which kind each seed is, where the sea begins, how wide every street is, what every patch is, its name.
//   node gf/tests/arcade_town_test.mjs <arcade.wasm>
import fs from 'node:fs';
const x = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(process.argv[2])), {}).exports; x.sp_init(); x.sp_run_start(1, 1, 0);
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; if (!c) console.log('FAIL: ' + m); };
const str = (a) => { const b = new Uint8Array(x.memory.buffer); let s = ''; while (b[a]) s += String.fromCharCode(b[a++]); return s; }; const R = JSON.parse(fs.readFileSync(new URL('./arcade_town.json', import.meta.url)));
const KIND = 3, COAST = 4, N = 1; let plans = 0, same = 0;
R.cities.forEach((c, i) => {
  x.sp_t_town(c.seed, i % 2 ? c.kind : -1); let tx = '', tz = '', d = '';
  for (let l = -12; l <= 12; l++) { tx += x.sp_t_tier(0, l); tz += x.sp_t_tier(1, l); } for (let z = -6; z <= 6; z++) for (let q = -6; q <= 6; q++) d += String.fromCharCode(97 + x.sp_t_district(q, z));
  ok(x.sp_t_r(KIND) === c.kind && x.sp_t_r(COAST) === c.coast, `seed ${c.seed}: kind ${x.sp_t_r(KIND)} (${c.kind}), coast ${x.sp_t_r(COAST)} (${c.coast})`); ok(tx === c.tx && tz === c.tz, `seed ${c.seed}: its streets`); ok(d === c.d, `seed ${c.seed}: its patches`);
  if (c.kind) ok(`${str(x.sp_text(0, 0))} ${str(x.sp_text(1, 0))}` === c.name, `seed ${c.seed}: ${c.name}`);
  for (let z = -4, k = 0; z <= 4; z++) for (let q = -4; q <= 4; q++, k++) { const want = c.p.charCodeAt(k) - 97, got = x.sp_t_plan(q, z); if (want === 12 || want > 13) continue; plans++; if (got === want || (got === 13 && want === 0)) same++; }      // 12: the city's landmark, which GF has not built; 13 where there is no room for one is lots
  ok(x.sp_t_r(N) > 60 && x.sp_t_r(N) < 1200 && x.sp_t_boxes() <= 125, `seed ${c.seed}: ${x.sp_t_r(N)} boxes, ${x.sp_t_boxes()} of them the engine's`);
  // where a run begins there is room, and the street goes on
  ok(!x.sp_t_hit(0, 0, 0, 1, 6.4) && !x.sp_t_hit(0, 0, -30, 1, 6.4), `seed ${c.seed}: room to start`);
});
ok(plans > 2000 && same === plans, `what each block is given over to: ${same} of ${plans}`);
console.log(`${pass} passed, ${fail} failed  (${R.cities.length} cities, block for block SHANKPIT's)`); process.exit(fail ? 1 : 0);
