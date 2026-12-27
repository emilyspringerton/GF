// gf/tests/arcade_fleet_test.mjs -- are GF's ships SHANKPIT's, and can you have them: walk their decks, take the wheel, board from the water, sink one?
// gf/tests/arcade_fleet.json holds SHANKPIT's own answers for cities by the sea (its packages/simulation/bigo_fleet.c and packages/world/bigo_water.c, asked
// by a small C program): what is in the roads at three times, the wind, what lies at the piers and the jetties, and every hull's outline.
//   node gf/tests/arcade_fleet_test.mjs <arcade.wasm>
import fs from 'node:fs';
const mod = new WebAssembly.Module(fs.readFileSync(process.argv[2]));
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; if (!c || process.env.V) console.log((c ? 'ok: ' : 'FAIL: ') + m); };
const R = JSON.parse(fs.readFileSync(new URL('./arcade_fleet.json', import.meta.url)));
const W = 87, A = 65, S = 83, D = 68, SP = 32, NAMES = ['', 'skiff', 'jet ski', 'speedboat', 'trawler', 'tug', 'schooner', 'patrol boat', 'tanker', 'container ship'];
const COAST = 4, HL = 3, HW = 4, DEEP = 5, DECK = 6, SEAT = 14, DOOR = 17;
const game = (seed = 1, kind = 1) => { const x = new WebAssembly.Instance(mod, {}).exports; x.sp_init(); let t = 1000; const held = new Set(); x.sp_run_start(seed, kind, 0); x.sp_touch(1, 14);
  const g = { x, key(k, on = true) { if (held.has(k) !== on) { x.sp_key(k, on ? 1 : 0); on ? held.add(k) : held.delete(k); } }, up() { for (const k of [...held]) g.key(k, false); }, n: 0, tick(n) { for (let i = 0; i < n; i++) if (++g.n % 16) x.sp_t_run(1); else x.sp_frame(t += 16); }, h: (k) => new Int32Array(x.memory.buffer, x.sp_hud(), 120)[k],
    f: (k) => new DataView(x.memory.buffer).getFloat32(x.sp_player_addr(0) + k * 4, true), at: (px, py, pz, yaw = 270) => x.sp_t_place(0, px, py - x.sp_t_gnd(px, pz), pz, yaw, 0), str(a) { const b = new Uint8Array(x.memory.buffer); let s = ''; while (b[a]) s += String.fromCharCode(b[a++]); return s; },
    rows() { const a = []; for (let c = 0; c < 24; c++) if (x.sp_t_ci(c, 0) && x.sp_t_ci(c, 13) === 7) a.push({ c, kind: Math.max(1, x.sp_t_ci(c, 19)), x: x.sp_t_cf(c, 1), z: x.sp_t_cf(c, 3), yaw: x.sp_t_cf(c, 4) }); return a; },
    // walk there on a deck, in the ship's own directions; how far off he ends
    walk(c, tx, tz, most = 700) { let d = 1e9; for (let i = 0; i < most; i++) { const u = tx - x.sp_t_local(c, 0), v = tz - x.sp_t_local(c, 2); d = Math.hypot(u, v); if (d < 1.3) break; x.sp_t_look(x.sp_t_cf(c, 4) - Math.atan2(u, v) * 57.2958, -14, 14000); g.key(W, d > 6 || i % 3 === 0); g.tick(1); } g.key(W, false); return d; },
    wheel(c, on = true) { const k = x.sp_t_ci(c, 19); x.sp_t_stand(c, x.sp_t_fk(k, DOOR), x.sp_t_fk(k, DOOR + 1) + 0.2, x.sp_t_fk(k, DOOR + 2)); g.tick(x.sp_t_fk(k, 9) ? 12 : 1); return x.sp_use() === 1 && x.sp_t_r(175) === c; } };
  x.sp_choose(0); x.sp_t_r_set(176, 1); x.sp_t_r_set(177, 1); let bz = 0; while (!x.sp_t_pier(bz) && bz < 8) bz++; g.bz = bz; g.pz = x.sp_t_rf(756); g.way = x.sp_t_rf(757); g.shore = x.sp_t_rf(12); g.x0 = 208 * x.sp_t_r(COAST); return g; };
// out between the roads, where nothing else is
const open = (g) => [g.x0 + 321, g.pz + 640];

// ---- they are SHANKPIT's ----
let ships = 0, moored = 0;
{ const { x } = game(); R.beam.forEach((b, i) => { const k = i + 2; let worst = 0; for (let j = 0; j <= 20; j++) worst = Math.max(worst, Math.abs(x.sp_t_beam(k, x.sp_t_fk(k, HL) * (j / 10 - 1)) - b[j + 1])); ok(x.sp_t_fk(k, 1) === b[0] && worst < 0.02, `a ${NAMES[k]}: ${x.sp_t_fk(k, 1)} parts of ${b[0]}, its outline off by ${worst.toFixed(3)}`); }); }
for (const c of R.cities) {
  const g = game(c.seed, c.kind), x = g.x; let wrong = [];
  for (const a of c.at) {
    x.sp_t_r_set(21, Math.round(a.sec * 1000)); const n = x.sp_t_roads(a.z, 900), have = []; for (let i = 0; i < n; i++) have.push([x.sp_t_road_key(i), x.sp_t_road(i, 2), x.sp_t_road(i, 4), x.sp_t_road(i, 3), x.sp_t_road(i, 5) - g.x0, x.sp_t_road(i, 6), x.sp_t_road(i, 7)]);
    for (const w of a.ships) { ships++; const q = have.find((h) => h[0] === w[0]); if (!q || q[1] !== w[1] || q[2] !== w[2] || q[3] !== w[3] || Math.abs(q[4] - w[4]) > 1.1 || Math.abs(q[5] - w[5]) > 0.2 || q[6] !== w[6]) wrong.push(`${w} is ${q}`); } if (n !== a.ships.length) wrong.push(`${n} ships of ${a.ships.length}`);
    const e = Math.abs(((x.sp_t_wind() - a.wind + 540) % 360) - 180); if (e > 0.2) wrong.push(`the wind, by ${e.toFixed(2)}`);
  }
  ok(!wrong.length, `seed ${c.seed}: the roads are not SHANKPIT's: ${wrong.slice(0, 3).join('; ')}`);
  x.sp_t_r_set(21, 5120); let miss = [];
  for (const m of c.moor.filter((m, i) => i % 3 === 0 || m[0] > 3).slice(0, 12)) { moored++; g.at(g.x0 + m[1], -2, m[2] + 24); g.tick(70); const q = g.rows().find((r) => r.kind === m[0] && Math.hypot(r.x - g.x0 - m[1], r.z - m[2]) < 2.5); if (!q) miss.push(m); }
  ok(!miss.length, `seed ${c.seed}: ${miss.length} do not lie where they lie in SHANKPIT: ${JSON.stringify(miss.slice(0, 3))} have ${JSON.stringify(g.rows().map((r) => [r.kind, +(r.x - g.x0).toFixed(1), +r.z.toFixed(1)]))}`);
}
ok(ships > 20 && moored > 40, `${ships} ships and ${moored} berths compared`);

// ---- each of them, at the wheel ----
const TOP = { 2: 105, 3: 122, 4: 46, 5: 43, 7: 96, 8: 35, 9: 43 };
for (const k of [2, 3, 4, 5, 6, 7, 8, 9]) {
  const g = game(), x = g.x, [X, Z] = open(g), c = x.sp_t_ship(k, X, Z, 180); ok(c >= 0 && g.wheel(c), `no way to the wheel of the ${NAMES[k]}`);
  const z0 = x.sp_t_cf(c, 3); g.key(W); let top = 0, low = 0, high = 0; const ticks = k > 7 ? 1500 : 620; for (let i = 0; i < ticks; i++) { g.tick(1); top = Math.max(top, x.sp_t_cf(c, 5) * 62.5); low = Math.min(low, x.sp_t_cf(c, 2)); high = Math.max(high, x.sp_t_cf(c, 2)); }
  if (k === 6) ok(top > 24 && top < 82, `under sail: ${top.toFixed(0)}`); else ok(top > TOP[k] * 0.93 && top < TOP[k] * 1.04, `the ${NAMES[k]} does ${top.toFixed(0)} units a second, in SHANKPIT ${TOP[k]}`);
  ok(low > -1.6 && high < 4 && x.sp_t_cf(c, 3) > z0 + 100, `the ${NAMES[k]} rides from ${low.toFixed(2)} to ${high.toFixed(2)}`);
  const y0 = x.sp_t_cf(c, 4); g.key(D); g.tick(60); const turned = ((y0 - x.sp_t_cf(c, 4) + 540) % 360) - 180; g.key(D, false); ok(turned > (k > 7 ? 0.2 : 4), `the ${NAMES[k]} comes round ${turned.toFixed(1)} degrees in a second, to the right`);
  ok(g.h(119) % 16 === k && g.h(103) === 1 && g.h(21) > 60, `the page knows: ${g.h(119)}, ${g.h(103)}, ${g.h(21)}%`);
  g.up(); const was = x.sp_use(); g.tick(20); const deck = k >= 4 && k !== 7; ok(was === 2 && g.h(103) === 0 && (deck ? x.sp_t_fs(0) === c + 1 && Math.abs(x.sp_t_local(c, 1) - x.sp_t_fk(k, DOOR + 1)) < 0.4 : g.h(100) === 1), `let go of the wheel of the ${NAMES[k]} and you are ${deck ? 'on her deck' : 'in the water'} (${x.sp_t_local(c, 1).toFixed(2)}, ${g.h(100)})`);
}

// ---- decks: he stands on it, it takes him along, its rail holds him ----
for (const k of [4, 5, 6, 8, 9]) {
  const g = game(), x = g.x, [X, Z] = open(g), c = x.sp_t_ship(k, X, Z, 180), dk = x.sp_t_fk(k, DECK), hl = x.sp_t_fk(k, HL), clear = k === 8 ? [10, 60] : k === 9 ? [22, 0] : k === 6 ? [4.5, -1] : k === 4 ? [0, -9] : [5.5, -5];
  x.sp_t_stand(c, clear[0], dk + 0.3, clear[1]); g.tick(30); ok(x.sp_t_fs(0) === c + 1 && Math.abs(x.sp_t_local(c, 1) - dk) < 0.7 && g.h(100) === 0, `on the ${NAMES[k]}: ${x.sp_t_local(c, 1).toFixed(2)} of ${dk}`);
  // the ship goes round and forward, he stands still on it
  const u = x.sp_t_local(c, 0), v = x.sp_t_local(c, 2), x0 = g.f(4), y0 = g.f(6), went = () => Math.hypot(g.f(4) - x0, g.f(6) - y0); const m = new DataView(x.memory.buffer); let slip = 0; const row = 3317760 + c * 128; for (let i = 0; i < 240; i++) { m.setFloat32(row + 20, k > 7 ? 0.5 : 0.7, true); if (k > 7) m.setFloat32(row + 116, 1, true); g.tick(1); slip = Math.max(slip, Math.hypot(x.sp_t_local(c, 0) - u, x.sp_t_local(c, 2) - v)); }
  ok(slip < 0.6 && went() > 60 && x.sp_t_fs(0) === c + 1, `the ${NAMES[k]} goes ${went().toFixed(0)} units and he slides ${slip.toFixed(2)} on it`);
  g.key(SP); let top = 0; for (let i = 0; i < 80; i++) { m.setFloat32(row + 20, 0.5, true); g.tick(1); if (i > 5) g.key(SP, false); top = Math.max(top, x.sp_t_local(c, 1)); } ok(top > dk + 1.5 && x.sp_t_fs(0) === c + 1 && Math.hypot(x.sp_t_local(c, 0) - u, x.sp_t_local(c, 2) - v) < 2, `he jumps on the moving ${NAMES[k]} (${(top - dk).toFixed(1)} high) and comes down where he was`);
  // over the side? not by walking
  const zz = k === 8 ? 60 : k === 9 ? 100 : k === 6 ? -13 : k === 4 ? -9 : -15; x.sp_t_stand(c, k === 9 ? 14 : clear[0], dk + 0.3, zz); g.tick(4); g.walk(c, 60, zz, 200); ok(x.sp_t_fs(0) === c + 1 && Math.abs(x.sp_t_local(c, 0)) < x.sp_t_beam(k, x.sp_t_local(c, 2)) + 0.3, `the rail of the ${NAMES[k]} holds him: ${x.sp_t_local(c, 0).toFixed(1)} of ${x.sp_t_beam(k, zz).toFixed(1)}`);
}
// ---- a great one: out of the water on to her landing stage, up the gangway, up the stairs, to her bridge, and away with her ----
for (const [k, path] of [[8, [[30.5, -30], [30.5, -2], [24, 3], [23.5, -60], [23.5, -139], [15, -143], [-13, -143], [10, -143], [10, -147], [-14, -147], [-14, -143], [10, -143], [10, -147], [-14, -147], [-14, -142], [0, -138], [0, -128], [0, -117]]],
                         [9, [[28.5, -30], [28.5, -2], [22, 3], [22, -60], [22, -112], [15, -116], [-13, -116], [10, -116], [10, -120], [-14, -120], [-14, -116], [10, -116], [10, -120], [-14, -120], [-14, -116], [10, -116], [10, -113], [2, -110], [0, -104], [0, -96]]]]) {
  const g = game(), x = g.x, [X, Z] = open(g), c = x.sp_t_ship(k, X, Z, 0); g.at(X + x.sp_t_fk(k, HW) + 12, -3, Z + 30); g.tick(30); ok(g.h(100) === 1 && g.h(19) === 1 && x.sp_use() === 1, `out of the sea on to the ${NAMES[k]}: swimming ${g.h(100)}, the page offers it ${g.h(19)}`); g.tick(10); ok(x.sp_t_fs(0) === c + 1 && x.sp_t_local(c, 1) < 2, `her landing stage: ${x.sp_t_local(c, 1).toFixed(1)}`);
  let far = 0, at = ''; for (const [u, v] of path) { const d = g.walk(c, u, v); g.tick(14); if (d > 1.6 && !at) { far = d; at = `${u},${v}: he is at ${[0, 1, 2].map((w) => x.sp_t_local(c, w).toFixed(1))}`; } }
  ok(!at && Math.abs(x.sp_t_local(c, 1) - x.sp_t_fk(k, SEAT + 1)) < 0.5, `up the ${NAMES[k]} to her bridge: ${at || x.sp_t_local(c, 1).toFixed(1)}`); ok(x.sp_use() === 1 && g.h(119) === k && g.h(27) === 100, 'and she is yours');
}
// ---- from a pier: the schooner of the first one, by walking over ----
{ const g = game(), x = g.x; const s = R.cities[0].moor.find((m) => m[0] === 6 && Math.abs(m[2] - g.pz) < 40); g.at(g.x0 + s[1], 5, g.pz, 0); g.tick(60); const q = g.rows().find((r) => r.kind === 6); const side = Math.sign(q.z - g.pz), door = g.f(4); x.sp_t_look(side > 0 ? 180 : 0, -14, 14000); g.key(W); g.tick(70); g.up(); ok(q && x.sp_t_fs(0) === q.c + 1, `over from the pier on to the schooner (${x.sp_t_fs(0)}, at ${g.f(5).toFixed(1)})`); ok(door !== 0, ''); }
// ---- alongside one in a small boat: out of it on to her ----
{ const g = game(), x = g.x, [X, Z] = open(g), t = x.sp_t_ship(8, X, Z, 0), b = x.sp_t_ship(3, X + 40, Z + 30, 0); g.wheel(b); g.at(X + 40, 0, Z + 30); x.sp_t_r_set(175, b); g.tick(5); x.sp_use(); g.tick(10); ok(x.sp_t_fs(0) === t + 1 && x.sp_t_local(t, 1) < 2 && x.sp_t_ci(b, 0) === 1, 'out of a speedboat on to the tanker\'s landing stage'); }

// ---- one that sails by: it is where the clock says, near you it is there, and you can take it ----
{ const g = game(), x = g.x; let sec = 0, w = null; for (let s = 0; s < 3600 && !w; s += 7) { x.sp_t_r_set(21, s * 1000); const n = x.sp_t_roads(g.pz + 500, 60); for (let i = 0; i < n; i++) if (x.sp_t_road(i, 3) === 1 && x.sp_t_road(i, 2) >= 8) { w = x.sp_t_road_key(i); sec = s; } }
  g.at(g.x0 + 330, -3, g.pz + 500); x.sp_t_r_set(21, sec * 1000); g.tick(40); const c = g.rows().find((r) => x.sp_t_ci(r.c, 10) === w)?.c; ok(c >= 0 && x.sp_t_vw(c, 0) === 1, 'a ship passes'); const z0 = x.sp_t_cf(c, 3); g.tick(125); ok(Math.abs(Math.abs(x.sp_t_cf(c, 3) - z0) - 52) < 2, `at 26 units a second (${(Math.abs(x.sp_t_cf(c, 3) - z0) / 2).toFixed(1)})`);
  g.wheel(c); g.tick(5); ok(g.h(119) >= 8 && x.sp_t_vw(c, 0) === 0, 'and you can have her'); g.key(S); g.tick(200); g.up(); const n = x.sp_t_roads(x.sp_t_cf(c, 3), 900); let again = 0; for (const r of g.rows()) if (x.sp_t_ci(r.c, 10) === w) again++; ok(n >= 1 && again === 1, 'there is only one of her'); }
// ---- running into things ----
{ const g = game(), x = g.x, [X, Z] = open(g), t = x.sp_t_ship(8, X, Z, 0), j = x.sp_t_ship(2, X + 160, Z, 90); g.wheel(j); x.sp_t_r_set(175, j); const tx = x.sp_t_cf(t, 1), hp = x.sp_t_ci(j, 7); g.key(W); g.tick(220); g.up(); const off = x.sp_t_cf(j, 1) - x.sp_t_cf(t, 1); ok(off > x.sp_t_fk(8, HW) - 1 && Math.abs(x.sp_t_cf(t, 1) - tx) < 0.5, `a jet ski flat out into a tanker stops at her side (${off.toFixed(1)}), and she does not notice`); ok(x.sp_t_ci(j, 7) < hp && x.sp_t_ci(j, 7) > 0, `it costs ${hp - x.sp_t_ci(j, 7)} of its ${hp}`); }
{ const g = game(), x = g.x, c = x.sp_t_ship(8, g.shore + 430, g.pz - 500, 90); g.wheel(c); g.key(W); g.tick(1600); g.up(); ok(!x.sp_t_shut(8, x.sp_t_cf(c, 1), x.sp_t_cf(c, 3), x.sp_t_cf(c, 4)) && x.sp_t_cf(c, 1) > g.shore + 170, `a tanker does not come up the beach (${(x.sp_t_cf(c, 1) - g.shore).toFixed(0)} units off it)`); }
// ---- the camera keeps out of them ----
{ const g = game(), x = g.x, [X, Z] = open(g), c = x.sp_t_ship(9, X, Z, 0); x.sp_t_stand(c, 22.5, 14.3, -60); g.tick(20); let inside = 0; for (let y = 0; y < 360; y += 12) { x.sp_t_look(y, -10, 14000); for (let i = 0; i < 12; i++) x.sp_frame(9e5 + y * 200 + i * 16); const d = new DataView(x.memory.buffer), G = (k) => d.getFloat32(0x20000 + k * 4, true); if (x.sp_t_cam_in(c)) inside++; void G; } ok(inside === 0, `the eye is inside a container ${inside} times of 30`); }
// ---- the end of a tanker ----
{ const g = game(), x = g.x, [X, Z] = open(g), c = x.sp_t_ship(8, X, Z, 0); g.at(X + 150, -3, Z); g.tick(10); let hits = 0; while (x.sp_t_ci(c, 0) === 1 && hits < 40) { x.sp_t_boom(X + 20, Z + (hits % 5) * 20 - 40, 26, 180); hits++; g.tick(4); } ok(hits >= 5 && hits <= 12, `${hits} rockets for a tanker`); g.tick(5); ok(g.h(27) === 101, 'she is going down');
  g.at(X + 60, -3, Z); x.sp_t_r_set(176, 0); g.tick(900); ok(g.h(1) < 100 || g.h(3) < 100, 'the oil burns whoever swims in it'); x.sp_t_r_set(176, 1); x.sp_t_r_set(22, 1); g.at(X + 400, -3, Z + 200); g.tick(3000); const y = x.sp_t_cf(c, 2); ok(x.sp_t_ci(c, 0) === 2 && y < -4 && y + 47 > 5, `she settles ${y.toFixed(1)} down, her house over the water`); g.tick(6500); ok(x.sp_t_ci(c, 0) === 0, 'and in the end the sea has her'); }
// ---- The Men have boats ----
{ const g = game(), x = g.x, [X, Z] = open(g), c = x.sp_t_ship(3, X, Z, 180); g.wheel(c); x.sp_t_r_set(177, 0); let came = 0, near = 1e9, bad = 0; for (let i = 0; i < 3200; i++) { x.sp_t_r_set(130, 4); g.key(W, i % 500 < 250); g.key(A, i % 200 < 60); g.tick(1); if (g.h(0) === 2) x.sp_choose(0); for (const r of g.rows()) if (x.sp_t_ci(r.c, 8) === 2) { came = 1; near = Math.min(near, Math.hypot(r.x - g.f(4), r.z - g.f(6))); if (x.sp_t_gnd(r.x, r.z) > 1 || r.x < g.shore + 20) bad++; } }
  ok(came && near < 60, `they come by sea, to within ${near.toFixed(0)}`); ok(!bad, `${bad} times up on the land`); const m = g.rows().find((r) => x.sp_t_ci(r.c, 8) === 2); if (m) { const xp = g.h(8) + 1000 * g.h(10); x.sp_t_hull(m.c, 5000); g.tick(20); ok(x.sp_t_ci(m.c, 0) !== 1 && g.h(8) + 1000 * g.h(10) > xp, 'and one that is sunk pays'); } }
// ---- whole runs out there with random keys: nothing falls out of the world ----
{ let bad = 0, n = 0, aboard = 0, wheel = 0; for (let s = 1; s <= 8; s++) { const g = game(s), x = g.x; x.sp_t_r_set(177, 0); x.sp_t_r_set(176, 0); const [X, Z] = open(g), k = [8, 9, 6, 4, 5, 3, 2, 8][s - 1], c = x.sp_t_ship(k, X, Z, 180); if (x.sp_t_fk(k, 9)) x.sp_t_stand(c, k > 7 ? 10 : 0, x.sp_t_fk(k, DECK) + 0.3, k > 7 ? 62 : k === 6 ? -20 : -9); else g.wheel(c); let r = s * 7919; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let i = 0; i < 4000 && g.h(0) !== 3; i++) { if (i % 25 === 0) for (const q of [W, A, D, S, SP, 67]) g.key(q, rnd() < (q === W ? 0.7 : 0.2)); if (i % 200 === 0) x.sp_use(); if (i % 60 === 0) x.sp_t_look(rnd() * 360, -12, 14000); x.sp_fire(i % 40 < 20 ? 1 : 0); g.tick(1); if (g.h(0) === 2) x.sp_choose(0); n++; const y = g.f(5); if (!(y > -45 && y < 220) || !Number.isFinite(g.f(4) + g.f(6))) bad++; if (x.sp_t_fs(0)) aboard++; if (g.h(103)) wheel++; for (const q of g.rows()) if (!Number.isFinite(q.x + q.z + q.yaw)) bad++; } }
  ok(bad === 0 && aboard > 1000 && wheel > 300, `${n} ticks of random keys at sea, ${aboard} on a deck, ${wheel} at a wheel, ${bad} bad`); }
console.log(`${pass} passed, ${fail} failed  (${ships} ships of the roads and ${moored} berths, where SHANKPIT has them)`); process.exit(fail ? 1 : 0);
