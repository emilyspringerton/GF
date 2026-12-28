// gf/tests/cozy_test.mjs -- the cozy game (gf/cozy/): everything there is to do can be done, days go by, it is kept and comes back, and nobody ever means any harm.
//   node gf/tests/cozy_test.mjs <cozy.wasm>
import fs from 'node:fs';
const mod = new WebAssembly.Module(fs.readFileSync(process.argv[2])); let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; if (!c || process.env.V) console.log((c ? 'ok: ' : 'FAIL: ') + m); };
const N = 96, ITEMS = 10;
const load = () => { const x = new WebAssembly.Instance(mod, {}).exports; x.sp_init(); let t = 1000; const g = { x,
  frame(n = 1) { for (let i = 0; i < n; i++) x.sp_frame(t += 16); }, run(n) { x.sp_t_run(n); }, h: (k) => new Int32Array(x.memory.buffer, x.sp_cozy(), 64)[k], cz: (k) => x.sp_t_cz(k), f: (k) => x.sp_t_czf(k), set: (k, v) => x.sp_t_cz_set(k, v),
  put(X, Z, yaw = 0, over = 0.1) { x.sp_t_place(0, X, over, Z, yaw, 0); x.sp_t_look(yaw, -12, 9000); }, home: (u, v, yaw) => g.put(x.sp_t_hu(u, v), x.sp_t_hv(u, v), yaw), press() { x.sp_cozy_press(); g.run(1); },
  have: () => Array.from({ length: ITEMS }, (_, i) => g.h(10 + i)), nb: (i) => [g.f(601 + i * 16), g.f(603 + i * 16), g.f(602 + i * 16)], ev: () => [6, 7, 8, 9].map((k) => g.h(k)),
  save: () => Array.from(new Int32Array(x.memory.buffer, x.sp_cozy_save(), 128)), me: () => { const d = new DataView(x.memory.buffer), a = x.sp_player_addr(0); return [d.getFloat32(a + 16, true), d.getFloat32(a + 20, true), d.getFloat32(a + 24, true)]; },
  kinds() { const s = {}; for (let i = 0; i < N; i++) { const k = x.sp_t_be(i, 0); if (k) s[k] = (s[k] || 0) + 1; } return s; },
  // stand by neighbour i, on the side away from the others
  by(i) { const [X, Z, Y] = g.nb(i), gy = x.sp_t_gnd(X + 4, Z); g.put(X + 4, Z, 90, Math.max(0.1, Y - gy + 0.1)); g.run(4); } };
  return g; };
const fresh = () => { const g = load(); g.x.sp_cozy_new(); g.x.sp_play(); g.run(30); return g; };

{ // a first day: everybody is there, something lies about, and saying hello works
  const g = fresh(); ok(g.h(2) === 1 && g.h(3) >= 440 && g.h(3) < 520, `day ${g.h(2)}, ${g.h(3)} minutes`);
  const n = [0, 0, 0, 0]; for (let i = 0; i < 88; i++) if (g.cz(200 + i * 4)) n[i < 32 ? 0 : i < 56 ? 1 : i < 72 ? 2 : 3]++; ok(n[0] >= 24 && n[1] >= 8 && n[2] >= 4 && n[3] >= 2, `lying about: ${n}`);
  for (let i = 0; i < 5; i++) { g.by(i); const near = g.h(0); ok(near === 1 && g.h(1) === i, `neighbour ${i} can be talked to (${near}, ${g.h(1)})`); g.press(); ok(g.ev()[0] === 3 && g.ev()[1] === i && g.ev()[2] === 0 && g.h(29) === i + 1, `${i} introduces himself ${g.ev()}`); g.press(); ok([3, 4].includes(g.ev()[0]), `${i} says something more ${g.ev()}`); }
  ok(g.h(50) === 31, 'met everybody'); }
{ // giving, for thirty days: what each asks for can be had, he takes it once a day, and the village grows
  const g = fresh(), stages = new Set(); for (let i = 0; i < 5; i++) { g.by(i); g.press(); }
  for (let day = 0; day < 9; day++) { for (let i = 0; i < 5; i++) { const w = g.h(35 + i), n = g.h(40 + i); ok(w >= 0 && w < 9 && n >= 1 && n <= 4, `day ${day + 1}, ${i} would like ${n} of ${w}`); g.set(10 + w, n); const f = g.h(20 + i); g.by(i); ok(g.h(0) === 2, `day ${day + 1}: ${i} can be given it (${g.h(0)})`); g.press();
      ok(g.ev()[0] === 5 && g.h(20 + i) === f + 1 && g.h(10 + w) < n + 4 && g.h(45 + i) === 1, `${i} is pleased ${g.ev()}`); g.press(); ok(g.ev()[0] === 16 && g.h(20 + i) === f + 1, `and has enough for today ${g.ev()}`); }
    stages.add(g.h(30)); g.set(2, 600000); g.home(-5, -4.6); g.run(4); ok(g.h(0) === 10, `evening: he can sleep (${g.h(0)})`); g.press(); g.run(300); ok(g.h(2) === day + 2 && g.h(25) === 0 && g.h(3) < 480, `and it is day ${g.h(2)}`); }
  ok(stages.size >= 5 && g.h(30) === 6, `the village has grown in steps: ${[...stages]}`); }
{ // the garden: a night of water is a night of growing, a dry bed waits, and all three crops come up
  const g = fresh(), U = (i) => -7.5 + 6 * (i & 3), Vv = (i) => i < 4 ? -30 : -37.5; for (let i = 0; i < 8; i++) { g.home(U(i), Vv(i)); g.run(4); ok(g.h(0) === 3 && g.h(1) === i, `bed ${i} is free (${g.h(0)}, ${g.h(1)})`); g.press(); g.run(60); if (i !== 5) { ok(g.h(0) === 4, `bed ${i} wants water`); g.press(); g.run(60); } }
  const got = new Set(); for (let night = 0; night < 4; night++) { g.set(2, 600000); g.home(-5, -4.6); g.run(4); g.press(); g.run(300); for (let i = 0; i < 8; i++) { if (i === 5) continue; g.home(U(i), Vv(i)); g.run(4); if (g.h(0) === 5) { const was = g.have(); g.press(); const e = g.ev(); ok(e[0] === 10 && g.have()[e[1]] === was[e[1]] + 1, `picked ${e[1]}`); got.add(e[1]); } else if (g.h(0) === 4) g.press(); g.run(60); } }
  ok(got.size === 3, `all three crops: ${[...got]}`); ok(g.cz(30 + 5) !== 0 && g.cz(38 + 5) === 0, 'the dry bed has only waited'); }
{ // dandelions, shells, trees
  const g = fresh(); let kicked = 0; for (let i = 0; i < 32; i++) if (g.cz(200 + i * 4)) { g.put(g.f(201 + i * 4) + 1, g.f(203 + i * 4)); g.run(70); if (g.h(0) === 6 && g.h(1) === i) { g.press(); if (g.ev()[0] === 11) kicked++; } } ok(kicked >= 18 && g.h(11) === kicked, `kicked ${kicked}, and has ${g.h(11)} of fluff`);
  g.set(2, 700000); g.run(10); const left = []; for (let i = 0; i < 32; i++) if (g.cz(200 + i * 4) && !(g.cz(56) >>> i & 1)) left.push(i); if (left.length) { g.put(g.f(201 + left[0] * 4) + 1, g.f(203 + left[0] * 4)); g.run(70); g.press(); ok(g.ev()[0] === 15, 'shut at night'); } g.set(2, 200000);
  for (let i = 32; i < 88; i++) if (g.cz(200 + i * 4)) { g.put(g.f(201 + i * 4), g.f(203 + i * 4)); g.run(12); } ok(g.h(10) >= 8 && g.h(12) >= 4 && g.h(14) >= 2, `the beach: ${g.h(10)} shells, ${g.h(12)} wood, ${g.h(14)} glass`);
  let hug = 0, tries = 0; const hx = g.x.sp_t_home(23), hz = g.x.sp_t_home(24); for (let k = 0; k < 4000 && hug < 3; k++) { const e = k * 2.39996, r = 60 + (k % 97) * 1.2; if (g.x.sp_t_land(hx + r * Math.cos(e), hz + r * Math.sin(e)) < 5) continue; g.put(hx + r * Math.cos(e), hz + r * Math.sin(e)); g.run(2); if (g.h(0) === 8) { tries++; g.run(520); if (g.h(0) !== 8) continue; g.press(); if (g.ev()[0] === 12) hug++; g.run(200); g.press(); } }
  ok(hug === 3, `hugged ${hug} trees`); ok(g.cz(5) === hug, 'and not twice in one breath'); }
{ // fishing, off the jetty: cast, wait, pull
  const g = fresh(), jx = g.x.sp_t_home(27), jz = g.x.sp_t_home(29); let at = 0; for (let k = 0; k < 60 && !at; k++) for (const s of [-1, 1]) { g.put(jx + 20 + k, jz + s * 2, s > 0 ? 180 : 0, 3.4 - g.x.sp_t_gnd(jx + 20 + k, jz + s * 2)); g.run(20); if (g.h(0) === 11) { at = 1; break; } }
  ok(at === 1, `there is somewhere on the jetty to fish (${g.h(0)})`); let fish = 0, missed = 0; for (let k = 0; k < 14; k++) { if (g.h(0) !== 11) g.run(120); g.press(); ok(g.h(26) === 1, 'the float is out'); let w = 0; while (g.h(26) !== 2 && w++ < 900) g.run(1); if (k === 3) { g.run(130); missed += g.ev()[0] === 7 ? 1 : 0; while (g.h(26) !== 2 && w++ < 1900) g.run(1); } g.press(); if (g.ev()[0] === 6) fish++; g.run(110); }
  ok(fish === 14 && missed === 1, `${fish} fish; the one that got away was no matter (${missed})`); ok(g.h(13) + g.h(19) === 14, 'and he has them all'); }
{ // what is buried
  const g = fresh(); g.put(g.x.sp_t_home(33), g.x.sp_t_home(35)); g.run(30); ok(g.h(0) === 7, `the X (${g.h(0)})`); g.press(); g.run(230); ok(g.ev()[0] === 13 && g.h(18) === 1, `something was buried there ${g.ev()}`); g.run(600); ok(!g.kinds()[1], 'and nobody got up to ask for it back');
  const s = g.save(), k = load(); new Int32Array(k.x.memory.buffer, k.x.sp_cozy_save(), 128).set(s); k.x.sp_play(); k.run(30); ok(k.h(18) === 1 && k.h(2) === g.h(2), 'it is kept'); k.put(k.x.sp_t_home(33), k.x.sp_t_home(35)); k.run(30); ok(k.h(0) !== 7, 'and the hole stays dug'); }
{ // kept, and exactly so
  const g = fresh(); for (let i = 0; i < 10; i++) g.set(10 + i, i + 3); g.set(20, 4); g.set(30, 2); g.set(38, 1); const s = g.save(); const k = load(); new Int32Array(k.x.memory.buffer, k.x.sp_cozy_save(), 128).set(s); k.x.sp_attract(); k.frame(30); ok(k.save()[2] === s[2], 'the picture behind the first screen does not use up his day'); k.x.sp_play(); const b = k.save(); ok(b.every((v, i) => v === s[i]), 'what was put away comes back'); }
{ // nobody means any harm: hours of it, in the village, at sea, on every island near by, on the beach, in town; and he is always well
  const g = fresh(), seen = {}, X = g.x; const places = [[X.sp_t_home(23), X.sp_t_home(24) - 60]]; for (let a = 0; a < 4; a++) for (let b = -2; b < 3; b++) { const q = X.sp_t_isle(a, b); if (q) { const d = new DataView(X.memory.buffer); places.push([d.getFloat32(q + 28, true), d.getFloat32(q + 32, true)]); } } const shore = X.sp_t_rf(12); for (let k = -2; k < 4; k++) places.push([shore + 25, k * 208 + 60]); for (let k = 0; k < 8; k++) places.push([k * 208 - 600, (k % 3) * 208 + 6]);
  let sick = 0; for (const [px, pz] of places) { g.put(px, pz); g.run(3000); for (const [k, v] of Object.entries(g.kinds())) seen[k] = Math.max(seen[k] || 0, v); if (new Int32Array(X.memory.buffer, X.sp_hud(), 8)[1] !== 100) sick++; }
  ok(places.length > 20 && Object.keys(seen).every((k) => k === '3'), `${places.length} places, 40 minutes: only people (${JSON.stringify(seen)})`); ok(sick === 0, 'and he is well everywhere'); ok(g.h(2) === 1, 'it does not become tomorrow by itself'); }
{ // whatever is pressed, for a long time: nothing breaks, and he can always go on
  const g = fresh(); let s = 5; const r = (n) => (s = s * 48271 % 2147483647) % n; const keys = [87, 83, 65, 68, 32, 16, 69, 69, 69, 81, 86]; let good = true; for (let k = 0; k < 9000; k++) { g.x.sp_key(keys[r(keys.length)], r(2)); g.run(1 + r(12)); const m = g.me(); if (!m.every(Number.isFinite)) { good = false; break; } } ok(good, 'nine thousand keys'); for (const k of keys) g.x.sp_key(k, 0); g.run(400); ok(g.save()[0] === 1129926229 && g.h(4) >= 0 && g.h(4) <= 1000, `day ${g.h(2)}, snug ${g.h(4)}, carries ${g.have()}`); }
{ // it draws, and in time
  const g = fresh(); const colours = () => new Set(new Uint32Array(g.x.memory.buffer, g.x.sp_fb_addr(), 640 * 360).filter((_, i) => i % 7 === 0)).size; g.frame(30); ok(colours() > 200, `${colours()} colours by day`); g.set(2, 700000); for (let i = 0; i < 5; i++) g.set(20 + i, 6); g.home(-22, -10, 270); g.frame(30); ok(colours() > 200 && g.h(30) === 6, `${colours()} by night, the village at its best`);
  const a = process.hrtime.bigint(); g.frame(120); const ms = Number(process.hrtime.bigint() - a) / 120e6; ok(ms < 60, `a picture takes ${ms.toFixed(1)} ms`); console.log(`a picture takes ${ms.toFixed(1)} ms`); }
console.log(`cozy: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
