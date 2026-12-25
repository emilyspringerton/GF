// gf/tests/arcade_hills_test.mjs -- are GF's hills SHANKPIT's, and does what is built stand on them?
// gf/tests/arcade_hills.json holds SHANKPIT's own answers for 30 cities (its packages/world/bigo_ground.c, asked by a small C program): how high every
// crossing within nine blocks of the start is, how high the streets are between them, and where its beaches go down into the sea.
//   node gf/tests/arcade_hills_test.mjs <arcade.wasm>
import fs from 'node:fs';
const x = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(process.argv[2])), {}).exports; x.sp_init(); x.sp_run_start(1, 1, 0);
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; if (!c) console.log('FAIL: ' + m); };
const R = JSON.parse(fs.readFileSync(new URL('./arcade_hills.json', import.meta.url))), P = 208;
let worst = 0, n = 0, float = 0, sunk = 0, boxes = 0, steep = 0, cells = 0, uneven = 0, most = 0, least = 1e9;
for (const c of R.cities) {
  x.sp_t_town(c.seed, c.kind); let k = 0, bad = 0, off = 0; const near = (a, b) => { n++; const e = Math.abs(a - b); worst = Math.max(worst, e); return e < 0.02; };
  for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const y = c.y[k++]; if (!near(x.sp_t_cross(i, j), y)) bad++; most = Math.max(most, y); least = Math.min(least, y); }
  ok(bad === 0, `seed ${c.seed}, kind ${c.kind}: ${bad} crossings at another height`);
  k = 0; for (let j = -4; j <= 4; j += 2) for (let i = -4; i <= 4; i++) for (let q = 0; q < 3; q++) if (!near(x.sp_t_along(i, j, 1, 40 + q * 60), c.s[k++])) off++;
  ok(off === 0, `seed ${c.seed}, kind ${c.kind}: ${off} places along its streets at another height`);
  if (c.coast) { off = 0;      // (as far as the islands, which GF has not built)
    c.sh.forEach((y, q) => { if (q > 12) return; const at = x.sp_t_gnd(c.coast * P + 10 + q * 11, q * 53 - 400); if (Math.abs(at - Math.max(-3.1, y)) > 0.35) off++; }); ok(off === 0, `seed ${c.seed}: its shore, ${off} places at another height`); }
  // what is built near the start goes into the ground all round, and is not buried in it
  for (let i = 0; i < x.sp_t_r(1); i++) {
    const [bx, by, bz, w, h, d, , surf] = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => x.sp_t_tb(i, q)), foot = surf >> 5, low = by - h / 2; boxes++;
    let g0 = 1e9, g1 = -1e9; for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) { const g = x.sp_t_gnd(bx + u * w * 0.499, bz + v * d * 0.499); g0 = Math.min(g0, g); g1 = Math.max(g1, g); }
    if (h > 9 && foot === 0 && low < g0 + 3 && low > g0 + 0.3) float++;      // (its base is on the ground at its middle, and hangs in the air at a corner)
    if (h > 9 && low < g0 + 3 && by + h / 2 < g1 + 2) sunk++;
  }
  // the streets: nothing you could not run up
  for (let q = -400; q < 400; q += 4) for (const l of [-1, 0, 1]) { cells++; const s = Math.abs(x.sp_t_gnd(l * P, q + 4) - x.sp_t_gnd(l * P, q)) / 4; steep = Math.max(steep, s); if (Math.abs(x.sp_t_gnd(l * P + 4, q) - x.sp_t_gnd(l * P, q)) > 0.35 && Math.abs(((q % P) + P) % P - P / 2) < 60) uneven++; }
}
ok(float === 0, `${float} of ${boxes} buildings hang in the air at a corner`); ok(sunk === 0, `${sunk} of ${boxes} buildings are under the ground`);
ok(steep < 0.36, `the steepest street climbs ${steep.toFixed(2)} in one`); ok(uneven === 0, `${uneven} of ${cells} places where a street is not level across`);
ok(most - least > 60, `from ${least.toFixed(0)} to ${most.toFixed(0)}`);
// ---- a run on the hills, at random: nobody goes under the ground, and going down one he keeps his feet on it ----
{ const mod = new WebAssembly.Module(fs.readFileSync(process.argv[2])); let under = 0, beneath = 0, cars = 0, up = 0, down = 0, off = 0, seen = 0;
  for (const [seed, kind] of [[3, 3], [12, 6], [5, 5]]) {
    const g = new WebAssembly.Instance(mod, {}).exports; g.sp_init(); g.sp_run_start(seed, kind, 0); g.sp_touch(1, 14); g.sp_choose(0); g.sp_t_r_set(176, 1); const dv = new DataView(g.memory.buffer), f = (k) => dv.getFloat32(g.sp_player_addr(0) + k * 4, true), i = (k) => dv.getInt32(g.sp_player_addr(0) + k * 4, true); let last = f(5);
    g.sp_key(87, 1); g.sp_fire(1);
    for (let t = 0; t < 5000; t++) {
      g.sp_t_run(1); const hud = new Int32Array(g.memory.buffer, g.sp_hud(), 100); if (hud[0] === 2) g.sp_choose(0); if (hud[39] > 1) g.sp_raise(); if (t > 1500) { if (t % 260 === 0) g.sp_mouse(Math.sin(t) * 500, 0); g.sp_key(32, t % 300 < 40 ? 1 : 0); }
      const over = f(5) - g.sp_t_gnd(f(4), f(6)); if (over < -0.8) under++; if (t < 1500 && t > 5) { if (f(5) > last + 0.01) up++; if (f(5) < last - 0.01) { down++; if (i(12) === 0) off++; } } last = f(5);
      if (t % 20 === 0) { for (let b = 0; b < 96; b++) if (g.sp_t_be(b, 0) && !g.sp_t_be(b, 37)) { seen++; if (g.sp_t_bef(b, 7) < g.sp_t_gnd(g.sp_t_bef(b, 6), g.sp_t_bef(b, 8)) - 0.6) beneath++; } for (let c = 0; c < 16; c++) if (g.sp_t_ci(c, 0) && Math.abs(g.sp_t_cf(c, 2) - g.sp_t_gnd(g.sp_t_cf(c, 1), g.sp_t_cf(c, 3))) > 0.6) cars++; } } }
  ok(up > 200 && down > 200, `he runs up hills and down them (${up}, ${down} ticks)`); ok(off < down * 0.02, `and does not leave the ground going down (${off} of ${down})`); ok(under === 0, `he is under the ground for ${under} ticks`); ok(beneath === 0, `${beneath} of ${seen} others under it`); ok(cars === 0, `${cars} cars off it`); }
// ---- a run opens on the hill, not under it: the picture behind the first choice is drawn before anything moves ----
{ let low = 0; for (let s = 1; s <= 9; s++) { x.sp_run_start(s, s - 1, 0); const y = new DataView(x.memory.buffer).getFloat32(x.sp_player_addr(0) + 20, true); if (Math.abs(y - x.sp_t_gnd(0, 0)) > 0.01) low++; } ok(low === 0, `${low} of 9 runs begin off the ground`); }
// ---- a car ----
{ x.sp_run_start(3, 3, 0); x.sp_choose(0); x.sp_t_r_set(176, 1); x.sp_t_r_set(177, 1); x.sp_t_run(2); const c = x.sp_t_car(6, 0, 0, 1); x.sp_t_run(2); x.sp_use(); x.sp_key(87, 1); let lo = 1e9, hi = -1e9, bad = 0; for (let t = 0; t < 700; t++) { x.sp_t_run(1); const y = x.sp_t_cf(c, 2); lo = Math.min(lo, y); hi = Math.max(hi, y); if (Math.abs(y - x.sp_t_gnd(x.sp_t_cf(c, 1), x.sp_t_cf(c, 3))) > 0.05) bad++; } x.sp_key(87, 0); ok(hi - lo > 8 && bad === 0, `a car goes over the hills on its wheels (${(hi - lo).toFixed(0)} units of them)`); }
console.log(`${pass} passed, ${fail} failed  (${n} heights, none further from SHANKPIT's than ${worst.toFixed(3)}; the ground lies between ${least.toFixed(0)} and ${most.toFixed(0)}, the steepest street ${steep.toFixed(2)} in one)`); process.exit(fail ? 1 : 0);
