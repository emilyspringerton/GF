// gf/tests/arcade_beach_test.mjs -- is there a crowd on the beach, does everybody do what he is there for, and do they run when they should?
//   node gf/tests/arcade_beach_test.mjs <arcade.wasm>
import fs from 'node:fs';
const mod = new WebAssembly.Module(fs.readFileSync(process.argv[2])); let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; if (!c || process.env.V) console.log((c ? 'ok: ' : 'FAIL: ') + m); };
const KIND = 0, ACT = 1, HP = 2, X = 6, Y = 7, Z = 8, H = 16, SPOT = 47, N = 96, NAMES = ['The beach', 'Beach volleyball', 'The drum circle', 'Muscle Beach'];
const game = (seed = 1, kind = 1) => { const x = new WebAssembly.Instance(mod, {}).exports; x.sp_init(); let t = 1000; x.sp_run_start(seed, kind, 0); x.sp_touch(1, 14);
  const g = { x, n: 0, tick(n) { for (let i = 0; i < n; i++) if (++g.n % 16) x.sp_t_run(1); else x.sp_frame(t += 16); }, frame() { x.sp_frame(t += 16); }, h: (k) => new Int32Array(x.memory.buffer, x.sp_hud(), 120)[k], f: (k) => new DataView(x.memory.buffer).getFloat32(x.sp_player_addr(0) + k * 4, true),
    free() { let n = 0; for (let i = 0; i < N; i++) if (!x.sp_t_be(i, KIND)) n++; return n; },
    go(m, d, v) { if (m % 2 === 0 && v === 104) v = 165;      // (a pier stands in the middle of those)
      let b = -2; while (x.sp_t_scene(b) !== m) b++; g.bz = b; const X1 = g.shore + d, Z1 = b * 208 + v; x.sp_t_place(0, X1, 1, Z1, 270, 0); return g; } };
  x.sp_choose(0); x.sp_t_r_set(176, 1); x.sp_t_r_set(177, 2); g.shore = x.sp_t_rf(12); return g; };
const ALLY = 43;
const crowd = (g) => { const a = []; for (let i = 0; i < N; i++) if (g.x.sp_t_be(i, KIND) === 3 && g.x.sp_t_be(i, ALLY) >= 20) a.push({ i, role: g.x.sp_t_be(i, ALLY), id: g.x.sp_t_be(i, SPOT), act: g.x.sp_t_be(i, ACT), hp: g.x.sp_t_be(i, HP), x: g.x.sp_t_bef(i, X) - g.shore, y: g.x.sp_t_bef(i, Y), z: g.x.sp_t_bef(i, Z) }); return a; };
const count = (a, r) => a.filter((q) => q.role === r).length;

// ---- a crowd, in every city by the sea, at every stretch ----
for (const seed of [1, 2, 3, 5, 8, 13]) for (let m = 0; m < 4; m++) {
  const g = game(seed).go(m, 30, 104); g.tick(700); const a = crowd(g);
  ok(a.length >= 34 && a.length <= 44, `seed ${seed}, ${NAMES[m]}: ${a.length} people`);
  ok(new Set(a.map((q) => q.id)).size === a.length, `seed ${seed}, ${NAMES[m]}: nobody is there twice`);
  ok(a.every((q) => q.hp > 0 && Number.isFinite(q.x + q.y + q.z) && q.y > (q.role === 28 ? -2 : -4) && q.y < 14), `seed ${seed}, ${NAMES[m]}: all of them well, and on the ground`);
  ok(g.free() >= 20, `seed ${seed}, ${NAMES[m]}: ${g.free()} places left for everybody else`);
  const here = a.filter((q) => (q.id - 1 >> 5) - 4096 === g.bz), want = [[23, 10], [22, 8], [25, 9], [33, 3]][m]; ok(count(here, want[0]) >= want[1], `seed ${seed}, ${NAMES[m]}: ${count(here, want[0])} of its own`);
  ok(g.h(81) === 16 + m, `seed ${seed}: the page calls it ${g.h(81)}, ${NAMES[m]}`);
}
// ---- they stay where they belong, and nobody drowns, in five minutes ----
for (let m = 0; m < 4; m++) { const g = game(2).go(m, 38, 104); g.tick(700); const a = new Map(crowd(g).map((q) => [q.id, q])); g.tick(18000); const b = crowd(g); let far = 0; for (const q of b) { const p = a.get(q.id); if (p && ![22, 24, 26, 28, 34].includes(q.role) && Math.hypot(p.x - q.x, p.z - q.z) > 3) far++; }
  ok(b.length >= 34 && g.x.sp_t_fs(41) === 0, `${NAMES[m]}, five minutes later: ${b.length} there, ${g.x.sp_t_fs(41)} dead`); ok(far === 0, `${NAMES[m]}: ${far} have wandered off`); }
// ---- what they do ----
{ const g = game(1).go(1, 14, 104); g.tick(700); const id = crowd(g).filter((q) => q.role === 24 || q.role === 34).map((q) => [q.id, q.z]); let run = 0; const hits = []; let near = 0, all = 0;
  g.tick(200); const later = new Map(crowd(g).map((q) => [q.id, q])); for (const [k, z] of id) if (later.has(k) && Math.abs(later.get(k).z - z) > 15) run++; ok(id.length >= 3 && run >= id.length - 1, `${run} of ${id.length} joggers and skaters are on their way`);
  for (let k = 0; k < 3000; k++) { g.tick(1); const now = g.x.sp_t_r(21) , ms = now % 1300; if (ms < 16) for (let c = 0; c < 2; c++) { const n = Math.floor(now / 1300) - 1; g.x.sp_t_volley(g.bz, c, n); const d = 32 + g.x.sp_t_sf(196), z = g.bz * 208 + (c ? 152 : 56) + g.x.sp_t_sf(197); const best = Math.min(...crowd(g).filter((q) => q.role === 22).map((q) => Math.hypot(q.x - d, q.z - z))); all++; if (best < 2.6) near++; hits.push(g.x.sp_t_sf(197)); } }
  ok(all > 50 && near / all > 0.9, `volleyball: somebody is under the ball ${near} times of ${all}`); ok(hits.some((v) => v > 5) && hits.some((v) => v < -5) && hits.every((v) => Math.abs(v) >= 4.9 && Math.abs(v) <= 17.5), 'and it goes over the net, and stays in'); }
{ const g = game(1).go(3, 40, 60); g.tick(500); const xs = new Map(); for (let k = 0; k < 60; k++) { g.tick(25); for (const q of crowd(g)) if (q.role === 28) { const e = xs.get(q.id) || [1e9, -1e9, 0]; xs.set(q.id, [Math.min(e[0], q.x), Math.max(e[1], q.x), Math.max(e[2], Math.abs(q.y))]); } }
  ok(xs.size > 0 && [...xs.values()].every(([a, b, y]) => a < 90 && b > 140 && y < 3), `surfers go out and come in: ${[...xs.values()].map((e) => e.map((v) => v.toFixed(0)).join('..')).join(', ')}`); }
// ---- the dead come: everybody near runs, and comes back when it is over ----
{ const g = game(3).go(3, 32, 104); g.tick(700); const a = new Map(crowd(g).map((q) => [q.id, q])), Z0 = g.bz * 208 + 104; const zs = [g.x.sp_t_zombie(0, 0, g.shore + 30, Z0 + 12), g.x.sp_t_zombie(0, 0, g.shore + 34, Z0 - 16)]; g.tick(120);
  const b = crowd(g), ran = b.filter((q) => { const p = a.get(q.id); return p && Math.abs(p.z - Z0) < 45 && q.act === 1; }).length, close = [...a.values()].filter((p) => Math.abs(p.z - Z0) < 45 && p.x < 50).length; ok(ran >= 0.6 * close, `the dead come up the sand: ${ran} of ${close} run`);
  ok(b.every((q) => q.y > -2.4), 'and none of them into deep water');
  for (const z of zs) g.x.sp_t_hurt(z, 99999, 1); g.tick(3200); const c = crowd(g), lost = g.x.sp_t_fs(41); let back = 0, of = 0; for (const q of c) { const p = a.get(q.id); if (!p || [22, 24, 26, 28, 34].includes(q.role)) continue; of++; if (Math.hypot(p.x - q.x, p.z - q.z) < 3) back++; }
  ok(of >= 14 && back >= of - 1, `when they are gone: ${back} of ${of} are back where they were (${lost} were caught)`); }
{ const g = game(3).go(0, 30, 90); g.tick(700); const v = crowd(g).find((q) => q.role === 23), n = g.x.sp_t_fs(41); ok(g.x.sp_t_bef(v.i, H) < 2, 'who lies in the sun is no taller than that'); g.x.sp_t_hurt(v.i, 99999, 1); g.tick(3000); ok(g.x.sp_t_fs(41) === n + 1 && !crowd(g).some((q) => q.id === v.id), 'whoever is killed does not come back'); }
// ---- a night of it, with the horde and all: the dead still find room, and it still draws in time ----
{ const g = game(4).go(3, 32, 100); g.x.sp_t_r_set(177, 0); let least = 99, most = 0; for (let k = 0; k < 60; k++) { g.tick(150); let z = 0; for (let i = 0; i < N; i++) if ([1, 8, 9].includes(g.x.sp_t_be(i, KIND))) z++; most = Math.max(most, z); least = Math.min(least, g.free()); } ok(most >= 8, `the horde comes as well: ${most} at once, never fewer than ${least} places left`); }
for (let m = 0; m < 4; m++) { const g = game(1).go(m, 24, 104); g.tick(700); for (let k = 0; k < 20; k++) g.frame(); const t = performance.now(); for (let k = 0; k < 60; k++) g.frame(); const ms = (performance.now() - t) / 60; ok(ms < 30, `${NAMES[m]}: ${ms.toFixed(1)} ms a picture`); }
// ---- what there is to hear (ar_beach_sound.prn; the page makes the sound) ----
{ const ear = (g) => { const a = new Int32Array(g.x.memory.buffer, g.x.sp_ear(), 16); return { surf: a[0], side: a[1], up: a[2], talk: a[3], drums: a[5], loud: a[6], at: a[8], stage: a[9] }; };
  // everything that was posted while f runs: id -> how often
  const heard = (g, n) => { const got = {}; let seen = g.x.sp_snd_head(); for (let k = 0; k < n; k++) { g.tick(1); const head = g.x.sp_snd_head(), m = new Int32Array(g.x.memory.buffer, g.x.sp_snd_addr(), 256); for (; seen < head; seen++) { const id = m[(seen & 63) * 4]; got[id] = (got[id] ?? 0) + 1; } } return got; };
  const look = (g, yaw) => { g.x.sp_t_look(yaw, -8, 9000); for (let k = 0; k < 30; k++) g.frame(); return ear(g); };
  { const g = game(1).go(0, 40, 165); g.tick(700); const e = look(g, 0), w = look(g, 180), in_ = look(g, 270); ok(e.surf > 700 && e.side * w.side < 0 && Math.abs(e.side) > 150 && Math.abs(in_.side) < Math.abs(e.side), `the surf is loud at the water (${e.surf}), and on the side the water is on (${e.side}, ${w.side})`);
    const ups = []; for (let k = 0; k < 120; k++) { g.tick(12); ups.push(ear(g).up); } ok(Math.min(...ups) < 60 && Math.max(...ups) > 700, 'waves come and go'); ok(e.talk > 60, `people talk (${e.talk})`); }
  { const g = game(1).go(0, -60, 20); g.tick(600); const a = look(g, 270).surf; const f = game(1).go(0, -300, 20); f.tick(300); const b = look(f, 270); ok(a > 60 && a < 500 && b.surf === 0 && b.talk === 0, `quieter a street away (${a}), and gone from the middle of town`); }
  { const g = game(1).go(2, 34, 66); g.tick(700); const e = look(g, 0); ok(e.drums === 31 && e.loud > 300 && e.at === g.x.sp_t_r(21) % 2400 && e.stage > 0, `five drummers (${e.drums}), ${e.loud} loud, and the stage behind them (${e.stage})`);
    const Z0 = g.bz * 208 + 40; g.x.sp_t_zombie(0, 0, g.shore + 34, Z0 + 14); g.x.sp_t_zombie(0, 0, g.shore + 34, Z0 - 14); const got = heard(g, 90); const q = ear(g); ok(q.drums !== 31 && (got[57] ?? 0) >= 1 && (got[57] ?? 0) <= 5, `the dead come: the drumming breaks off (${q.drums}), and ${got[57]} shriek`); }
  { const g = game(1).go(1, 24, 104); g.tick(700); look(g, 270); const got = heard(g, 1300 * 20 / 16); ok(got[53] >= 34 && got[53] <= 42, `two games of volleyball: ${got[53]} hits in twenty rounds`); }
  { const g = game(1).go(3, 30, 110); g.tick(700); look(g, 0); const got = heard(g, 60000 / 16); ok(got[54] >= 40 && got[54] <= 110 && got[56] >= 2 && got[56] <= 12 && got[52] >= 2 && got[52] <= 20, `a minute of Muscle Beach: iron ${got[54]}, dropped ${got[55] ?? 0}, cheers ${got[56]}, gulls ${got[52]}`);
    const v = crowd(g).find((q) => q.role === 27); g.x.sp_t_zombie(0, 0, g.shore + v.x - 8, v.z); ok((heard(g, 90)[58] ?? 0) === 1, 'the lifeguard blows his whistle, once'); }
  { const g = game(1, 0); g.tick(400); const e = ear(g); ok(e.surf + e.talk + e.drums + e.stage === 0, 'no sea, no sound of it'); } }
// ---- and nowhere else ----
{ const g = game(1, 0); g.tick(600); ok(crowd(g).length === 0, 'no beach, nobody on it'); }
console.log(`arcade_beach_test: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
