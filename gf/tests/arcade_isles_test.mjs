// gf/tests/arcade_isles_test.mjs -- are GF's islands SHANKPIT's, and can you get to them, get off, dig, and get back?
// gf/tests/arcade_isles.json holds SHANKPIT's own answers for 12 cities by the sea (its packages/world/bigo_isles.c, asked by a small C program).
//   node gf/tests/arcade_isles_test.mjs <arcade.wasm>
import fs from 'node:fs';
const mod = new WebAssembly.Module(fs.readFileSync(process.argv[2])); const x = new WebAssembly.Instance(mod, {}).exports; x.sp_init(); x.sp_run_start(1, 1, 0);
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; if (!c || process.env.V) console.log((c ? 'ok: ' : 'FAIL: ') + m); };
const R = JSON.parse(fs.readFileSync(new URL('./arcade_isles.json', import.meta.url)));
const I = { h: 3, kind: 5, x: 7, z: 8, r: 9, high: 10, reach: 19, pads: 22, px: 23, pz: 24, py: 26, jx0: 27, jx1: 28, jz: 29, way: 32, tx: 33, ty: 34, tz: 35, turn: 36, sx: 37, sz: 38, bottle: 43, bx: 41, bz: 42 };
const row = (y, q) => { const d = new DataView(y.memory.buffer); return { f: (k) => d.getFloat32(q + I[k] * 4, true), i: (k) => d.getInt32(q + I[k] * 4, true) }; };
let isles = 0, xs = 0, worst = 0, kinds = new Set();
for (const c of R.cities) {
  x.sp_t_town(c.seed, c.kind); const want = new Map(c.isles.map((q) => [`${q.a} ${q.b}`, q])); let wrong = [];
  for (let a = 0; a < 4; a++) for (let b = -2; b <= 2; b++) {
    const w = want.get(`${a} ${b}`), at = x.sp_t_isle(a, b); if (!w !== !at) { wrong.push(`${a} ${b} is ${at ? 'there' : 'missing'}`); continue; } if (!w) continue; isles++; kinds.add(w.kind); const q = row(x, at);
    const F = ['x', 'z', 'r', 'high', 'reach', 'jx0', 'jx1', 'jz', 'sx', 'sz', 'px', 'pz', 'py']; F.forEach((k, i) => { const e = Math.abs(q.f(k) - w.f[i]); if (e > (k[0] === 'j' || k === 'sz' ? 1.1 : 0.06)) wrong.push(`${a} ${b} ${k} ${q.f(k)} ${w.f[i]}`); });
    if (q.i('kind') !== w.kind || q.i('way') !== w.way || q.i('turn') !== w.turn || !!q.i('bottle') !== !!w.bottle) wrong.push(`${a} ${b}: what it is`);
    if (Math.hypot(q.f('tx') - w.t[0], q.f('tz') - w.t[2]) < 0.5) xs++;
    w.land.forEach((y, i) => { const e = Math.abs(x.sp_t_land(w.f[0] + (i % 5 - 2) * w.f[2] * 0.5 + 3, w.f[1] + (Math.floor(i / 5) - 2) * w.f[2] * 0.5 + 5) - y); worst = Math.max(worst, e); if (e > 0.1) wrong.push(`${a} ${b}: its land, ${e.toFixed(2)}`); });
  }
  ok(wrong.length === 0, `seed ${c.seed}: ${wrong.length} differences, ${wrong.slice(0, 3).join('; ')}`);
  const piers = []; for (let bz = -4; bz <= 4; bz++) if (x.sp_t_pier(bz)) piers.push([bz, x.sp_t_rf(756), x.sp_t_rf(757), x.sp_t_r(758)]); ok(piers.length === c.piers.length && piers.every((p, i) => p.every((v, k) => Math.abs(v - c.piers[i][k]) < 0.05)), `seed ${c.seed}: its piers`);
}
ok(xs === isles, `the X is where SHANKPIT buried it on ${xs} of ${isles}`); ok(kinds.size === 7, `${kinds.size} kinds of island`);
// ---- and playing there: the page's own calls and keys, nothing set but where it starts ----
const W = 87, A = 65, D = 68, C = 67, SP = 32;
const game = (seed = 1) => { const x = new WebAssembly.Instance(mod, {}).exports; x.sp_init(); let t = 1000; const held = new Set(); x.sp_run_start(seed, 1, 0); x.sp_touch(1, 14);
  const g = { x, key(k, on = true) { if (held.has(k) !== on) { x.sp_key(k, on ? 1 : 0); on ? held.add(k) : held.delete(k); } }, n: 0, tick(n) { for (let i = 0; i < n; i++) if (++g.n % 8) x.sp_t_run(1); else x.sp_frame(t += 16); }, h: (k) => new Int32Array(x.memory.buffer, x.sp_hud(), 120)[k],
    f: (k) => new DataView(x.memory.buffer).getFloat32(x.sp_player_addr(0) + k * 4, true), at: (px, py, pz, yaw = 270) => x.sp_t_place(0, px, py - x.sp_t_gnd(px, pz), pz, yaw, 0), str(a) { const b = new Uint8Array(x.memory.buffer); let s = ''; while (b[a]) s += String.fromCharCode(b[a++]); return s; } };
  x.sp_choose(0); x.sp_t_r_set(176, 1); x.sp_t_r_set(177, 1); let bz = 0; while (!x.sp_t_pier(bz)) bz++; g.pz = x.sp_t_rf(756); g.way = x.sp_t_rf(757); g.shore = x.sp_t_rf(12); g.isle = (a, b) => row(x, x.sp_t_isle(a, b)); return g; };
{ const g = game(), x = g.x; g.at(g.shore + 105, 6, g.pz); g.tick(60); const y = g.f(5); let c = -1; for (let i = 0; i < 16 && c < 0; i++) if (x.sp_t_ci(i, 0) && x.sp_t_ci(i, 13) === 7 && x.sp_t_ci(i, 19) < 4 && Math.hypot(x.sp_t_cf(i, 1) - g.shore - 105, x.sp_t_cf(i, 3) - g.pz) < 40) c = i;      // (not one of the ships: arcade_fleet_test.mjs)
  ok(y > 3 && y < 3.6 && c >= 0, `the deck holds him (${y.toFixed(2)}) and a boat is moored at it`);
  g.at(x.sp_t_cf(c, 1), 6, g.pz + g.way * 4); g.tick(20); ok(g.h(107) === 1 && x.sp_use() === 1 && g.h(103) === 1, 'you get into it from the deck');
  const q = g.isle(0, 0), tx = q.f('jx0') + 6, tz = q.f('jz') - q.i('way') * 9; let t = 0, wet = 0; g.key(W);
  for (; t < 2000; t++) { const cx = x.sp_t_cf(c, 1), cz = x.sp_t_cf(c, 3); if (Math.hypot(tx - cx, tz - cz) < 28) break; const off = (((Math.atan2(-(tx - cx), -(tz - cz)) * 57.2958 + 720) % 360 - x.sp_t_cf(c, 4) + 540) % 360) - 180; g.key(A, off > 4); g.key(D, off < -4); g.tick(1); if (Math.abs(x.sp_t_cf(c, 2)) < 2) wet++; }
  g.key(W, false); g.key(A, false); g.key(D, false); ok(t < 900 && wet > t - 3, `it is ${t} ticks to the first island, on the water all the way`);
  for (let i = 0; i < 90 && g.x.sp_t_cf(c, 1) < q.f('jx0') - 21; i++) { g.key(W, i % 4 === 0); g.tick(1); } g.key(W, false); x.sp_use(); g.tick(40); const sch = x.sp_t_fs(0); ok(g.h(103) === 0 && sch > 0 && x.sp_t_ci(sch - 1, 19) === 6, 'the haven\'s schooner lies across the end of its jetty: out of the boat and on to her');
  x.sp_t_stand(sch - 1, 5, 3.6, 0.5); g.tick(4); x.sp_t_look(270, -14, 14000); g.key(W); g.tick(34); g.key(W, false); g.tick(60); ok(x.sp_t_fs(0) === 0 && g.h(101) === q.i('kind') + 1 && g.h(27) === 52 && g.str(x.sp_text(4, 0)).length > 2, `you step on to its jetty: ${g.str(x.sp_text(4, 0))}`); }
{ const g = game(), x = g.x, q = g.isle(0, 0); g.at(q.f('tx'), q.f('py') + 3, q.f('tz')); g.tick(20); ok(g.h(102) === 1 && x.sp_use() !== 0, 'on the X you can dig'); g.tick(30); const was = g.h(102); let n = 0; while (g.h(0) !== 2 && n++ < 400) g.tick(1); ok(was > 1 && g.h(0) === 2 && g.h(105) === 1 && g.h(106) === 1, 'and there is a chest: three to choose from');
  for (let i = 0; i < 500; i++) { g.tick(1); if (g.h(0) === 2) x.sp_choose(0); } let crew = 0; for (let i = 0; i < 96; i++) if (x.sp_t_be(i, 0) === 1) crew++; ok(crew >= 3, `its crew rises (${crew})`); g.at(q.f('tx'), q.f('py') + 3, q.f('tz')); g.tick(20); ok(g.h(102) === 0, 'once'); }
{ const g = game(), x = g.x; g.at(g.shore + 20, 6, g.pz + 60); g.key(W); g.tick(220); const y = g.f(5); ok(g.h(100) === 1 && y < -2 && y > -4.5, `walk in and you swim (${y.toFixed(2)})`); g.key(C); g.tick(120); ok(g.h(100) === 2 && g.f(5) < -18, 'dive'); g.key(C, false); g.tick(330); ok(g.h(100) === 1, 'and you come up by yourself');
  for (const s of [1, -1]) { g.key(W, false); g.at(g.shore + 60, 6, g.pz + s * 20, s > 0 ? 0 : 180); g.tick(80); g.key(W); let out = 0; for (let i = 0; i < 400 && !out; i++) { g.key(SP, i % 50 < 40); g.tick(1); if (g.f(5) > 3.2 && g.f(5) < 3.4) out = 1; } g.key(SP, false); ok(out, 'out of the water and on to the pier, from either side'); } }
{ const g = game(), x = g.x; g.at(g.shore - 30, 9, g.pz); x.sp_t_car(g.shore - 27, g.pz, 270, 2); g.tick(20); x.sp_use(); g.key(W); g.tick(140); const c = x.sp_t_r(175); ok(c >= 0 && x.sp_t_cf(c, 1) > g.shore + 50 && x.sp_t_cf(c, 2) > 3, 'a car drives out along the pier'); }
{ const g = game(), x = g.x, z = Math.floor(g.pz / 208) * 208 + 157; g.at(g.shore + 10, 9, z); x.sp_t_car(g.shore + 13, z, 270, 2);      // (between the taco stand and a palm: ar_beach.prn)
  g.tick(20); x.sp_use(); g.key(W); let n = 0; while (x.sp_t_r(175) >= 0 && n++ < 600) g.tick(1); g.tick(3); ok(n < 600 && g.h(27) === 55 && g.h(100) > 0 && g.h(1) > 0, 'and into the sea, where it sinks and you swim'); }
{ const g = game(), x = g.x, q = g.isle(3, 2); let on = 0; const w = new DataView(x.memory.buffer).getInt32(x.sp_t_isle(3, 2) + 160, true); g.at(q.f('sx'), 2.5, q.f('sz') - w * 50, w > 0 ? 180 : 0); g.tick(60); g.key(W); for (let i = 0; i < 900 && !on; i++) { g.key(SP, i % 40 < 24); g.tick(1); const y = g.f(5) + 4.7; if (y > 15.5) on = 1; } ok(q.i('kind') === 3 && on, 'the wreck: from her hold up on to her deck'); }
{ const g = game(), x = g.x, q = g.isle(1, -2), kind = q.i('kind'), P = [q.f('px') + 6, q.f('py') + 3, q.f('pz') + 6]; g.at(...P); x.sp_weapon(1); g.tick(60); const men = () => { const a = []; for (let i = 0; i < 96; i++) if (x.sp_t_be(i, 0) === 4 && x.sp_t_be(i, 43) === 7) a.push(i); return a; }; const n = men().length; for (let r = 0; r < 40 && x.sp_t_r(819) === 0; r++) { for (const i of men()) x.sp_t_boom(x.sp_t_bef(i, 6), x.sp_t_bef(i, 8), 9, 400); g.tick(10); if (g.h(0) === 2) x.sp_choose(0); }
  ok(kind === 5 && n === 5 && x.sp_t_r(819) === 1, `The Men hold the outpost (${n}) until you clear it`); g.at(g.shore - 60, 9, g.pz); g.tick(60); g.at(...P); g.tick(120); ok(g.h(101) === 6 && men().length === 0, 'and it stays cleared'); }
{ const g = game(), x = g.x; let q = 0; for (let a = 0; a < 6 && !q; a++) for (let b = -3; b <= 3 && !q; b++) { const at = x.sp_t_isle(a, b); if (at && row(x, at).i('bottle')) q = row(x, at); } const bx = q.f('bx'), bz = q.f('bz'); g.at(bx, -2, bz); g.tick(120); ok(g.h(104) > 100, `a bottle in the sea holds a map to an X, ${g.h(104)} m off`); }
{ // whole runs that start on an island, by a machine with random keys: nothing falls out of the world and nobody walks on the water
  let bad = 0, n = 0, dry = 0; for (let s = 1; s <= 6; s++) { const g = game(s), x = g.x; x.sp_t_r_set(177, 0); x.sp_t_r_set(176, 0); let q = 0; for (let a = 0; a < 4 && !q; a++) for (let b = -2; b <= 2 && !q; b++) q = x.sp_t_isle(a, b); q = row(x, q); g.at(q.f('px'), q.f('py') + 1, q.f('pz') + 6); let r = s * 7919; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let i = 0; i < 3000 && g.h(0) !== 3; i++) { if (i % 20 === 0) for (const k of [W, A, D, C, SP]) g.key(k, rnd() < (k === W ? 0.7 : 0.25)); if (i % 90 === 0) x.sp_use(); x.sp_fire(i % 40 < 20 ? 1 : 0); g.tick(1); if (g.h(0) === 2) x.sp_choose(0); n++; const y = g.f(5); if (!(y > -40 && y < 200) || !Number.isFinite(g.f(4) + g.f(6))) bad++; if (g.h(100) === 0 && g.h(101) > 0) dry++; } }
  ok(bad === 0 && dry > 1500, `${n} ticks of random keys round the islands, ${dry} of them ashore, ${bad} bad`); }
console.log(`${pass} passed, ${fail} failed  (${isles} islands, their ground nowhere further from SHANKPIT's than ${worst.toFixed(3)})`); process.exit(fail ? 1 : 0);
