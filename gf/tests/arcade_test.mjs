// gf/tests/arcade_test.mjs -- ARCADE's own moves (gf/arcade/): the run and its breath, over things, up things, the slide, the hand at the top of a
// jump, the camera that stays out of houses, the title's runner; and a great many random keys, which must never leave anybody inside anything.
//   node gf/tests/arcade_test.mjs <arcade.wasm> [random runs]
import fs from 'node:fs';
const mod = new WebAssembly.Module(fs.readFileSync(process.argv[2])); const RUNS = Number(process.argv[3] || 2000);
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; if (!c || process.env.V) console.log((c ? 'PASS: ' : 'FAIL: ') + m); };
const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const rule = (n) => Number(new RegExp(`\\(defn ${n} \\[\\] : I32 (-?\\d+)\\)`).exec(src('arcade/shared/cover_rules.prn'))[1]);
const boxN = Number(/g-box-n \[\] : I32 (\d+)/.exec(src('engine/sp_mem.prn'))[1]);
const W = 87, A = 65, S = 83, D = 68, JUMP = 32, KNEEL = 67, SHIFT = 16; const TALL = 6.47, WIDE = 0.97, TUCK = 2.35;

function game() {
  const x = new WebAssembly.Instance(mod, {}).exports; x.sp_init(); let now = 1000; const dv = () => new DataView(x.memory.buffer); const held = new Set();
  const g = { x, t: 0,
    f: (k) => dv().getFloat32(x.sp_player_addr(0) + k * 4, true), i: (k) => dv().getInt32(x.sp_player_addr(0) + k * 4, true),
    gf: (k) => dv().getFloat32(135168 + k * 4, true), row: (k) => dv().getInt32(x.sp_t_row(0) + k * 4, true),
    get p() { return [g.f(4), g.f(5), g.f(6)]; }, get v() { return Math.hypot(g.f(7), g.f(9)); }, get ground() { return g.i(12) !== 0; }, get busy() { return x.sp_moving(); },
    tick(n = 1) { g.t += n; x.sp_t_run(n); },
    key(k, on = true) { if (on !== held.has(k)) { x.sp_key(k, on ? 1 : 0); on ? held.add(k) : held.delete(k); } },
    none() { for (const k of [...held]) g.key(k, false); x.sp_run(0); x.sp_pad_gone(0); },
    put(px, py, pz, yaw = 0) { g.none(); x.sp_t_place(0, px, py, pz, yaw, 0); g.tick(16); },
    box(px, y0, pz, w, h, d) { const n = dv().getInt32(135168 + boxN * 4, true), a = 163840 + n * 32; [px, y0 + h / 2, pz, w, h, d].forEach((v, k) => dv().setFloat32(a + k * 4, v, true)); dv().setInt32(135168 + boxN * 4, n + 1, true); },
    boxes() { const n = x.sp_t_boxes(), o = []; for (let i = 1; i < n; i++) { const a = 163840 + i * 32, v = [0, 1, 2, 3, 4, 5].map((k) => dv().getFloat32(a + k * 4, true)); o.push([v[0] - v[3] / 2, v[0] + v[3] / 2, v[1] - v[4] / 2, v[1] + v[4] / 2, v[2] - v[5] / 2, v[2] + v[5] / 2]); } return o; } };
  x.sp_play(); g.tick(4); return g;
}
const F = [400, -142];      // an empty road to test on, far from everything

// ---- the run ----
{ const g = game(); g.put(F[0], 0, F[1]); g.key(W); g.tick(60); const walk = g.v; g.key(SHIFT); g.tick(20); const run = g.v;
  ok(Math.abs(run / walk - rule('run-pm') / 1000) < 0.004, `running is ${(run / walk).toFixed(3)} times walking (${rule('run-pm') / 1000})`);
  let t = 20; while (g.x.sp_running() && t < 1000) { g.tick(); t++; }
  ok(Math.abs(t * 16 - rule('run-ms')) < 120, `a breath lasts ${t * 16} ms (${rule('run-ms')})`);
  g.tick(12); ok(Math.abs(g.v - walk) < 0.02, 'out of breath, he walks on');
  t = 12; while (!g.x.sp_running() && t < 1000) { g.tick(); t++; }
  const again = rule('run-rest-ms') * rule('run-again-pct') / 100; ok(Math.abs(t * 16 - again) < 160, `and can go again after ${t * 16} ms (${again})`);
  g.none(); g.tick(400); ok(g.x.sp_breath() === 1000, 'rested, he has all of it back');
  for (const k of [S, A, D]) { g.none(); g.key(k); g.key(SHIFT); g.tick(30); ok(!g.x.sp_running(), `no running ${k === S ? 'backwards' : 'sideways'}`); }
  g.none(); g.x.sp_run(1); g.key(W); g.tick(20); ok(g.x.sp_running() === 1, "the page's run button"); g.none(); g.tick(30);
  g.x.sp_pad(0, 0, -1, 0, 0, 0, 0, 0); g.tick(30); ok(!g.x.sp_running(), 'the stick pushed right up: not at once'); g.tick(20); ok(g.x.sp_running() === 1, '... but after a moment'); g.none();
  g.put(F[0], 0, F[1]); g.key(W); g.key(SHIFT); g.tick(30); const a = g.p; g.key(KNEEL); g.tick(2); ok(g.x.sp_sliding() === 1, 'kneeling at a run is a slide'); let n = 0; while (g.x.sp_sliding() && n < 200) { g.tick(); n++; }
  const far = Math.hypot(g.p[0] - a[0], g.p[2] - a[2]); ok(far > 25 && far < 60, `it takes him ${far.toFixed(0)} units`); }

// ---- over ----
for (const h of [2.0, 2.6, 3.4, 4.2, 5.0, 5.9]) for (const thick of [0.8, 1.4, 3.0, 5.2]) {
  const g = game(); g.box(F[0], 0, F[1] - 20, 20, h, thick); g.put(F[0], 0, F[1]); g.key(W); g.tick(60);
  ok(g.x.sp_near() === 1, `${h} high, ${thick} thick: the button says over`);
  g.key(JUMP); g.tick(1); let n = 1; ok(g.busy === 1, `${h}/${thick}: over it`); while (g.busy && n < 90) { g.tick(); n++; }
  const ms = 300 + 0.3 * h * 100; ok(Math.abs(n * 16 - ms) <= 32, `${h}/${thick}: takes ${n * 16} ms (${ms})`);
  g.key(JUMP, false); g.tick(20); ok(g.p[2] < F[1] - 20 - thick / 2 && g.p[1] === 0 && g.ground, `${h}/${thick}: on his feet behind it`);
}
{ const t = [false, true].map((r) => { const g = game(); g.box(F[0], 0, F[1] - 40, 20, 3.4, 1.2); g.put(F[0], 0, F[1]); g.key(W); g.key(SHIFT, r); let n = 0; while (g.x.sp_near() !== 1 && n < 200) { g.tick(); n++; } g.key(JUMP); g.tick(); n = 1; while (g.busy && n < 90) { g.tick(); n++; } g.tick(2); return [n, g.v]; });
  ok(t[1][0] < t[0][0] * 0.8, `at a run he is over it sooner (${t[1][0]} ticks, walking ${t[0][0]})`); ok(t[1][1] > 0.7, `and goes on running (${t[1][1].toFixed(2)})`); }

// ---- up ----
for (const h of [6.2, 7.0, 7.4, 8.0, 8.2]) { const g = game(); g.box(F[0], 0, F[1] - 24, 20, h, 16); g.put(F[0], 0, F[1]); g.key(W); g.tick(60); ok(g.x.sp_near() === 2, `${h} high: the button says up`);
  g.key(JUMP); g.tick(); let n = 1; while (g.busy && n < 90) { g.tick(); n++; } const ms = 260 + 0.62 * h * 100; ok(Math.abs(n * 16 - ms) <= 32, `${h}: takes ${n * 16} ms (${ms.toFixed(0)})`); g.none(); g.tick(10); ok(Math.abs(g.p[1] - h) < 0.01 && g.ground, `${h}: he stands on it (${g.p[1].toFixed(2)})`); }
{ const g = game(); g.box(F[0], 0, F[1] - 24, 20, 8.6, 16); g.put(F[0], 0, F[1]); g.key(W); g.tick(60); ok(g.x.sp_near() === 0, '8.6 high: out of reach from the street'); g.key(JUMP); g.tick(); ok(g.busy === 0 && g.p[1] > 0, '... so it is a jump'); }
{ const g = game(); g.box(F[0], 0, F[1] - 20, 20, 1.6, 2.4); g.put(F[0], 0, F[1]); g.key(W); g.tick(60); g.key(JUMP); g.tick(4); ok(g.busy === 0 && g.p[1] > 1, 'a bench is a jump, not a climb'); }
{ let top = 0; for (let h = 9; h < 20; h += 0.5) { const g = game(); g.box(F[0], 0, F[1] - 24, 20, h, 16); g.put(F[0], 0, F[1]); g.key(W); g.tick(60); g.key(JUMP); let n = 0; while (!g.busy && n < 90) { g.tick(); n++; } while (g.busy) g.tick(); g.none(); g.tick(20); if (Math.abs(g.p[1] - h) < 0.01) top = h; }
  ok(top >= 14 && top <= 17, `a jump and a hand: he gets up ${top}`); }
{ const g = game(); g.box(F[0], 0, F[1] - 20, 20, 3.4, 1.2); g.box(F[0], 5.0, F[1] - 20, 20, 12, 1.2); g.put(F[0], 0, F[1]); g.key(W); g.tick(60); ok(g.x.sp_near() === 0, 'a wall with a roof just over it: no room, no climb'); }
{ const g = game(); g.box(F[0], 0, F[1] - 20, 20, 3.4, 1.2); g.box(F[0], 0, F[1] - 23, 20, 14, 1.2); g.put(F[0], 0, F[1]); g.key(W); g.tick(60); ok(g.x.sp_near() !== 1, 'a wall right behind it: not over'); g.key(JUMP); g.tick(80); g.none(); g.tick(20); ok(g.x.sp_t_free(...g.p, TALL) === 1, '... and he is not in either of them'); }
{ const g = game(); g.box(F[0], 0, F[1] - 24, 20, 4.6, 14); g.box(F[0], 4.6, F[1] - 23, 20, 3.2, 10); g.put(F[0], 0, F[1]); g.key(W); g.tick(60); g.key(JUMP); g.tick(); while (g.busy) g.tick(); g.none(); g.tick(20); ok(Math.abs(g.p[1] - 7.8) < 0.01, `a crate with a crate on it: up onto the higher (${g.p[1].toFixed(2)})`); }

{ const g = game(); g.box(F[0], 7.4, F[1], 12, 1, 14); g.put(F[0] - 4, 0, F[1], 0); const a = g.p; let top = 0, off = 0; g.key(JUMP); for (let i = 0; i < 90; i++) { g.tick(); top = Math.max(top, g.p[1]); off = Math.max(off, Math.hypot(g.p[0] - a[0], g.p[2] - a[2])); } g.none(); g.tick(30);
  ok(top > 0.8 && top + TALL <= 7.4 && off === 0 && g.p[1] === 0, `a jump under a landing: he bumps his head and comes down where he was (up ${top.toFixed(2)}, moved ${off})`); }

{ const g = game(); g.box(F[0], 3.7, F[1] - 40, 22, 1.1, 1.1); g.put(F[0], 0, F[1]); g.key(W); g.key(SHIFT); g.tick(26); g.key(KNEEL); g.tick(30); ok(g.p[2] < F[1] - 42, `a slide goes under a bar (${(F[1] - g.p[2]).toFixed(0)} units on)`);
  g.none(); g.x.sp_t_place(0, F[0], 0, F[1] - 40, 0, 0); g.key(KNEEL); g.tick(10); g.key(KNEEL, false); g.tick(10); ok(g.i(18) === 1 && g.p[2] === F[1] - 40, 'under it, he does not stand up'); g.key(W); g.tick(30); ok(g.i(18) === 0 && g.p[2] < F[1] - 44, '... and does when he is out'); }

// ---- the square: the ways up it was built with ----
{ const g = game(); const climb = () => { let n = 0; while (!g.busy && n < 300) { g.x.sp_pad(0, 0, -0.4, 0, 0, 0, 0, 0); g.tick(); n++; if (g.x.sp_near()) g.key(JUMP, n % 2 === 0); } g.none(); while (g.busy) g.tick(); g.tick(3); };
  g.put(-76, 0, 14, 90); climb(); const a = g.p[1]; g.put(-91, a, 12, 0); climb(); const b = g.p[1]; g.put(-91, b, -1, 0); climb(); const c = g.p[1]; g.put(-91, c, -14, 90); climb(); g.none(); g.tick(20);
  ok(Math.abs(g.p[1] - 30) < 0.01, `the landings on the west side go up to the roof, floor by floor (${[a, b, c, g.p[1]].map((v) => v.toFixed(1)).join(', ')})`); }
{ const g = game(); g.x.sp_attract(); let high = 0, laps = 0, was = 0, far = 0; for (let i = 0; i < 2600; i++) { g.tick(); high = Math.max(high, g.p[1]); far = Math.min(far, g.p[2]); if (g.p[2] > was + 100) laps++; was = g.p[2]; }
  ok(high > 21 && far < -236 && laps >= 2, `the title's runner does the whole course and starts again (up to ${high.toFixed(0)}, ${laps} laps in ${(2600 * 16 / 1000).toFixed(0)} s)`); }

// ---- random keys, everywhere in the square ----
{ let s = 1; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; let inside = 0, long = 0, under = 0, stuck = 0, moves = 0, cam = 0, hid = 0, ticks = 0, nan = 0; const g = game(); const B = g.boxes();
  const hit = (px, y0, pz, y1, r) => B.some((b) => px + r > b[0] && px - r < b[1] && y1 > b[2] && y0 < b[3] && pz + r > b[4] && pz - r < b[5]);
  for (let r = 0; r < RUNS; r++) {
    let px, pz, yaw; do { const b = B[43 + Math.floor(rnd() * (B.length - 43))]; px = (b[0] + b[1]) / 2 + (rnd() - 0.5) * (b[1] - b[0] + 24); pz = (b[4] + b[5]) / 2 + (rnd() - 0.5) * (b[5] - b[4] + 24); yaw = Math.atan2(px - (b[0] + b[1]) / 2, pz - (b[4] + b[5]) / 2) * 57.3 + (rnd() - 0.5) * 80; } while (hit(px, 0.05, pz, TALL, WIDE)); g.x.sp_view_set(r % 3); g.put(px, 0, pz, (yaw + 360) % 360); let busy = 0;
    for (let t = 0; t < 150; t++) {
      if (t % 12 === 0) { g.key(W, rnd() < 0.8); g.key(S, rnd() < 0.08); g.key(A, rnd() < 0.2); g.key(D, rnd() < 0.2); g.key(SHIFT, rnd() < 0.5); g.key(KNEEL, rnd() < 0.08); }
      if (t % 5 === 0) g.key(JUMP, rnd() < 0.5); if (t % 4 === 0) g.x.sp_mouse((rnd() - 0.5) * 70, (rnd() - 0.5) * 20);
      g.tick(); ticks++; const p = g.p; if (p.some(Number.isNaN)) nan++; if (p[1] < -1.2) under++;
      if (g.busy) { if (!busy) moves++; busy = g.busy === 3 ? 0 : busy + 1; if (busy > 60) long++; if (g.busy === 3) hid++; const y0 = p[1] + (g.busy === 1 ? TUCK : 0); if (hit(p[0], y0 + 0.04, p[2], p[1] + (g.i(18) ? TALL / 2 : TALL) - 0.04, WIDE - 0.04)) inside++; } else busy = 0;
      if (hit(g.gf(54), g.gf(55), g.gf(56), g.gf(55), 0)) { cam++; if (process.env.V && cam < 14) console.log('camera', r % 3, 'busy', g.busy, 'hero', g.p.map((v) => v.toFixed(2)), 'cam', [54, 55, 56].map((k) => g.gf(k).toFixed(2)), 'free', g.gf(828).toFixed(2), 'kneel', g.i(18), B.filter((b) => g.gf(54) > b[0] && g.gf(54) < b[1] && g.gf(55) > b[2] && g.gf(55) < b[3] && g.gf(56) > b[4] && g.gf(56) < b[5]).map((b) => b.map((v) => v.toFixed(1)).join(' '))); }
    }
    // let go of everything: he has to be somewhere he can stand, and able to walk away
    g.none(); g.tick(20); if (g.busy === 3) { g.key(KNEEL); g.tick(2); g.key(KNEEL, false); } g.tick(100); const q = g.p; if (hit(q[0], q[1] + 0.1, q[2], q[1] + TALL - 0.1, WIDE - 0.05) || !g.ground) stuck++;
    else { let far = 0; for (const k of [W, S, A, D]) { g.key(k); g.tick(12); far = Math.max(far, Math.hypot(g.p[0] - q[0], g.p[2] - q[2])); g.key(k, false); } if (far < 1.5) stuck++; }
  }
  ok(moves > RUNS * 0.2, `random keys: ${moves} moves in ${RUNS} runs, ${ticks} ticks`); ok(inside === 0, `never inside anything while climbing (${inside})`); ok(hid > 100, `behind something for ${hid} of them`); ok(long === 0, 'no move goes on for ever'); ok(under === 0 && nan === 0, 'never under the street'); ok(stuck === 0, `never stuck (${stuck})`); ok(cam === 0, `the camera is never in a house (${cam})`); }
{ const run = () => { const g = game(); g.put(0, 0, 0); let s = 5; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; for (let t = 0; t < 900; t++) { if (t % 7 === 0) { g.key(W, rnd() < 0.8); g.key(SHIFT, rnd() < 0.6); g.key(JUMP, rnd() < 0.5); } g.tick(); } return g.p.join(); }; ok(run() === run(), 'the same keys give the same run'); }
{ const g = game(); const seen = []; for (let i = 0; i < 3; i++) { g.x.sp_view_next(); g.tick(80); seen.push(g.x.sp_view_get()); } ok(seen.join() === '1,2,0', `the view button goes round: top-down, first person, third (${seen})`); }
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
