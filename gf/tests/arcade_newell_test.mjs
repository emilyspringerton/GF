// gf/tests/arcade_newell_test.mjs -- Newell University, ARCADE's own twelve blocks: is all of it there, can all of it be walked, do its lifts go, and does everybody find you in it?
//   node gf/tests/arcade_newell_test.mjs <arcade.wasm>
import fs from 'node:fs';
const mod = new WebAssembly.Module(fs.readFileSync(process.argv[2])); let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; if (!c || process.env.V) console.log((c ? 'PASS: ' : 'FAIL: ') + m); };
const word = (f, re) => { const o = {}; for (const m of fs.readFileSync(new URL('../arcade/' + f, import.meta.url), 'utf8').matchAll(re)) o[m[1]] = Number(m[2]); return o; };
const R = word('ar_store.prn', /\(defn rw-([\w?-]+) \[\] : I32 (\d+)\)/g), B = word('ar_beings.prn', /\(defn b-([\w-]+) \[\] : I32 (\d+)\)/g), N = word('ar_newell.prn', /\(defn (nu-[\w?-]+) \[\] : I32 (\d+)\)/g);
const L = word('ar_newell_lift.prn', /\(defn (nu-[\w?-]+) \[\] : I32 (\d+)\)/g), P = word('ar_newell_glass.prn', /\(defn (nu-[\w?-]+) \[\] : I32 (\d+)\)/g), Q = word('ar_newell_people.prn', /\(defn (nu-[\w?-]+) \[\] : I32 (\d+)\)/g), N2 = word('ar_newell_show.prn', /\(defn (nu-[\w?-]+) \[\] : I32 (\d+)\)/g), W = 87, KNEEL = 67, CAM = 135168 + 48 * 4, PITCH = CAM + 4, HERO = 135168 + 817 * 4, LAST = 135168 + 885 * 4;
function game(seed = 4, kind = 1) {
  const x = new WebAssembly.Instance(mod, {}).exports; x.sp_init(); x.sp_run_start(seed, kind, 0); x.sp_lock(1); const dv = new DataView(x.memory.buffer), r = (k) => x.sp_t_r(k), set = (k, v) => x.sp_t_r_set(R[k], v);
  const g = { x, dv, r, set, get p() { const a = x.sp_player_addr(0), G = x.sp_t_rf(N['nu-ground']); return [dv.getFloat32(a + 16, true), dv.getFloat32(a + 20, true) - G, dv.getFloat32(a + 24, true)]; }, tick(n = 1) { x.sp_t_run(n); }, v: () => r(N['nu-v']), s: () => r(N['nu-s']), lift: () => r(L['nu-lift-in']),
    look(a) { for (const k of [CAM, HERO, LAST]) dv.setFloat32(k, (a + 360) % 360, true); }, put(a, b, c) { x.sp_t_put(a, b, c); g.tick(2); }, way(a, till, max = 1500) { let i = 0; x.sp_key(W, 1); for (; i < max; i++) { g.look(a); g.tick(1); if (till(g.p)) break; } x.sp_key(W, 0); g.tick(8); return i < max; } };
  set('calm', 1); x.sp_choose(0); g.tick(2); set('god', 1); set('part', 0); return g;
}

// ---- how much of it there is: floors, rooms, doors. A man is 6.5 units and 1.8 m, so 3.6 units are a metre ----
{ const g = game(), x = g.x; g.put(0, 0.1, 400); g.tick(5); const vols = x.sp_t_nu_vol(0, 6), main = x.sp_t_nu_vol(0, 7); let cells = 0, rooms = 0, storeys = 0, lost = 0, holes = 0; const themes = new Set(), LET = (c) => c >= 65 && c <= 90 && c !== 79 && c !== 76;
  for (let v = 0; v < vols; v++) for (let s = x.sp_t_nu_vol(v, 4); s < x.sp_t_nu_vol(v, 5); s++) {
    themes.add(String.fromCharCode(x.sp_t_nu_plan(v, s))); storeys++; const w = x.sp_t_nu_vol(v, 2), d = x.sp_t_nu_vol(v, 3), nz = (n) => x.sp_t_nz(3, n), at = (i, j) => j * 9 + i, solid = (i, j) => { const t = nz(at(i, j)); return t === 79 || t === 76; };
    const side = (i, j, q) => nz([333 + j * 9 + i, 243 + j * 10 + i + 1, 333 + (j + 1) * 9 + i, 243 + j * 10 + i][q]), D = [[0, -1], [1, 0], [0, 1], [-1, 0]], floor = []; for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) solid(i, j) ? holes++ : floor.push([i, j]); cells += floor.length;
    // everybody in every room can get to every other: through doors, and over nothing
    const seen = new Set([floor[0].join()]), ask = [floor[0]]; while (ask.length) { const [i, j] = ask.pop(); for (let q = 0; q < 4; q++) { const e = side(i, j, q), a = i + D[q][0], b = j + D[q][1]; if ((e === 0 || e === 2 || e === 12) && a >= 0 && b >= 0 && a < w && b < d && !solid(a, b) && !seen.has(a + ',' + b)) { seen.add(a + ',' + b); ask.push([a, b]); } } } if (seen.size !== floor.length) { lost++; if (process.env.V) console.log('shut off', v, s, floor.length - seen.size); }
    rooms += new Set(floor.filter(([i, j]) => LET(nz(81 + at(i, j)))).map(([i, j]) => nz(162 + at(i, j)))).size; }
  const m2 = cells * 256 / (3.6 * 3.6), ft2 = m2 * 10.7639; ok(vols === 22 && main === 11, `${main} buildings and ${vols - main} bridges`); ok(m2 > 72735, `${storeys} storeys, ${Math.round(m2)} square metres of floor (${Math.round(ft2)} square feet): more than the Louvre shows its pictures on (72735)`);
  ok(themes.size === 21, `${themes.size} kinds of floor`); ok(rooms > 230, `${rooms} rooms with a door`); ok(lost === 0, `every room of every storey can be walked to (${lost} cannot)`); }

// ---- in from the street, and out again ----
{ const g = game(), x = g.x; ok(g.r(N['nu-on']) === 1 && Math.abs(x.sp_t_gnd(20, -520) - x.sp_t_gnd(-20, -300)) < 0.01 && Math.abs(x.sp_t_gnd(300, -420) - x.sp_t_gnd(-300, -640)) < 0.01, 'its ground is level from one end to the other'); ok(x.sp_t_gnd(-100, -300) < x.sp_t_gnd(0, -300) - 8, 'but for the lake, which is dug');
  ok(g.way(0, (p) => p[2] < -516), 'up the avenue and over the bridge from where a run begins'); ok(g.v() === -1, 'to the way in'); ok(g.way(90, (p) => p[0] < -60) && g.v() === 0 && g.s() === 0 && Math.abs(g.p[1]) < 0.1, `and into the lobby (${g.p.map((v) => v.toFixed(1))})`);
  const u = () => new Int32Array(x.memory.buffer, x.sp_hud(), 120); ok(u()[114] === 1 && u()[115] === 0 && u()[116] === 76, 'the page knows where that is'); ok(g.way(-90, (p) => p[0] > -20) && g.v() === -1, 'and out again');
  g.put(-104, 0.1, -470); g.way(0, (p) => p[2] < -640, 200); ok(g.p[2] > -500 && g.v() === 0, 'a court has a rail round it'); }

// ---- every lift to every floor ----
{ const g = game(), x = g.x; let good = 0, all = 0, worst = 0; for (let l = 0; l < 13; l++) { const v = l < 4 ? l >> 1 : l - 2, i = l < 4 ? (l & 1 ? 5 : 3) : l === 4 ? 1 : 4, j = l === 4 ? 2 : 4, dx = l < 4 ? (l & 1 ? 1 : -1) : 0, dz = l < 4 ? 0 : 1, X = -416 + 16 * (x.sp_t_nu_vol(v, 0) + i) + 8 + 2 * dx, Z = -832 + 16 * (x.sp_t_nu_vol(v, 1) + j) + 8 + 2 * dz, lo = x.sp_t_nu_vol(v, 4), hi = x.sp_t_nu_vol(v, 5), from = v === 2 ? 2 : 0;
    g.put(X + 14 * dx, 16 * from + 0.1, Z + 14 * dz); g.tick(20); const yaw = dx ? (dx > 0 ? 90 : -90) : 0; const inn = g.way(yaw, () => g.lift() === l && Math.hypot(g.p[0] - X, g.p[2] - Z) < 4, 200); if (!inn) { all++; if (process.env.V) console.log('could not get into', l, g.p, g.lift()); continue; }
    for (const s of [hi - 1, lo, from]) { all++; x.sp_lift_go(s); let n = 0; while (n < 900 && !(x.sp_t_lift(l, 2) === 0 && x.sp_t_lift(l, 0) === 16 * s)) { g.tick(1); n++; } worst = Math.max(worst, n); if (g.lift() === l && g.s() === s && g.v() === v && Math.abs(g.p[1] - 16 * s) < 0.1) good++; else if (process.env.V) console.log('lift', l, 'to', s, g.p, g.v(), g.s(), g.lift()); }
    all++; if (g.way(yaw + 180, () => g.lift() < 0, 200) && g.v() === v && g.s() === from) good++; else if (process.env.V) console.log('could not get out of', l, g.p, g.v(), g.s()); }
  ok(good === all, `13 lifts, up, down and back, with him in them (${good} of ${all}; the longest ride ${(worst * 0.016).toFixed(1)} s)`);
  // it comes when you stand at its gate
  g.put(-104 + 34, 16 * 5 + 0.1, -520); let n = 0; while (n < 900 && Math.abs(x.sp_t_lift(1, 0) - 80) > 0.01) { g.tick(1); n++; } ok(n < 900, `and one comes to whoever stands at its gate (${(n * 0.016).toFixed(1)} s)`); }

// ---- from one end to the other on the second storey, over the streets ----
{ const g = game(); g.put(-250, 32.1, -520); ok(g.v() === 3 && g.s() === 2, 'the laboratory wing, two floors up'); ok(g.way(-90, (p) => p[0] > -170) && g.v() === 0 && Math.abs(g.p[1] - 32) < 0.1, `over the street to the west house without touching it (${g.p.map((v) => v.toFixed(0))})`);
  g.put(-40, 32.1, -520); ok(g.way(-90, (p) => p[0] > 40) && g.v() === 1 && Math.abs(g.p[1] - 32) < 0.1, 'and through the tower, over the avenue, to the east house'); }

// ---- everybody finds you there ----
{ let came = 0, found = 0, wall = 0, looked = 0; for (const [X, Y, Z] of [[-140, 0, -460], [-140, 48, -480], [-140, 64, -570], [0, 128, -560], [300, 16, -500], [-120, -16, -552], [-100, 0, -740]]) { const g = game(), x = g.x; for (let q = 0; q < 22; q++) g.dv.setInt32(0x4E1200 + 4 * q, -1, true);      // nobody else in the house: whom they meet on the way they stop for
    g.put(X, Y + 0.05, Z); g.tick(30); const p0 = g.p, G = x.sp_t_rf(N['nu-ground']); g.set('calm', 0); const seen = new Map(), got = new Set(); let t = 0;
    for (; t < 62.5 * 30; t += 25) { g.tick(25); for (let i = 0; i < 96; i++) { if (x.sp_t_be(i, B.kind) !== 1 || x.sp_t_be(i, B.dead) || x.sp_t_be(i, B.side)) continue; const id = i + ':' + x.sp_t_be(i, B.born), q = [x.sp_t_bef(i, B.x), x.sp_t_bef(i, B.y), x.sp_t_bef(i, B.z)]; looked++; if (x.sp_t_hit(q[0], q[1] - x.sp_t_gnd(q[0], q[2]) + 0.5, q[2], 0.3, 2)) wall++; if (!seen.has(id)) seen.set(id, t); if (Math.hypot(q[0] - p0[0], q[2] - p0[2], q[1] - G - p0[1]) < 9) got.add(id); } }
    for (const [id, t0] of seen) if (t - t0 > 62.5 * 14) { came++; if (got.has(id)) found++; } }
  ok(came > 40 && found > came * 0.8, `the horde finds him behind doors, up in the tower and in the cellar (${found} of ${came})`); ok(wall < looked * 0.01, `and not through the walls (${wall} of ${looked})`); }

// ---- he is in and the eye is not yet: the house he went into stays whole ----
{ const g = game(), x = g.x, G = x.sp_t_rf(N['nu-ground']), up = () => { g.look(0); for (const k of [PITCH, 135168 + 827 * 4]) g.dv.setFloat32(k, 16, true); }, top = () => new Uint32Array(x.memory.buffer, x.sp_fb_addr(), 640 * 40).slice(); let t = 5000, least = 1, both = 0;
  g.put(-88, 0.1, -430); g.look(0); g.tick(5); x.sp_t_shot(-88, G + 5, -436, -88, G + 5, -451); for (let i = 0; i < 60; i++) { up(); x.sp_frame(t += 16); } x.sp_key(W, 1);
  // the same picture without the university: where nothing over him is different, there is a hole in it
  for (let i = 0; i < 120 && g.p[2] > -500; i++) { up(); x.sp_frame(t += 16); if (g.v() !== 0 || g.dv.getFloat32(135168 + 56 * 4, true) < -447.5) continue; both++; const a = top(); x.sp_t_r_set(N2['nu-off'], 4); x.sp_frame(t); const b = top(); x.sp_t_r_set(N2['nu-off'], 0); let n = 0; for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) n++; least = Math.min(least, n / a.length); }
  ok(both > 5 && g.v() === 0, `the eye comes in ${both} pictures after him`); ok(least > 0.97, `and the storeys over him are there all the while (${Math.round(least * 100)}% of what is over the window)`); }

// ---- glass ----
{ const at = (f) => { const g = game(), x = g.x, G = x.sp_t_rf(N['nu-ground']); f(g, x, G, () => g.r(P['nu-smashed']), (a, b, c, d, e, h) => { x.sp_t_shot(a, G + b, c, d, G + e, h); g.tick(1); }); }, X = -88;      // a window of the lobby with nothing standing behind it
  at((g, x, G, broke, shoot) => { g.put(X, 0.1, -436); g.tick(10); g.way(0, (p) => p[2] < -456, 150); ok(g.p[2] > -448 && g.v() === -1, 'a window of the west house is a wall');
    shoot(X, 5, -436, X, 5, -451); ok(broke() === 1, 'until somebody shoots at it'); ok(g.way(0, (p) => p[2] < -460, 150) && g.v() === 0, 'then it is a way in');
    g.put(0, 0.1, 100); g.tick(30); g.put(X, 0.1, -436); g.tick(10); ok(g.way(0, (p) => p[2] < -460, 150) && broke() === 1, 'and stays one'); });
  // he stands behind it, and the first shot goes through it into him
  at((g, x, G, broke) => { g.put(X, 0.1, -432); g.tick(5); const i = x.sp_t_being(1, 0, X, -456, 5000), hp = x.sp_t_be(i, B.hp); x.sp_weapon(1); g.look(0); x.sp_fire(1); g.tick(14); x.sp_fire(0); ok(broke() > 0 && x.sp_t_be(i, B.hp) < hp, `whoever stands behind it is shot through it (${hp - x.sp_t_be(i, B.hp)})`); });
  // claws first
  at((g, x, G, broke) => { g.put(X, 0.1, -434); g.tick(20); x.sp_weapon(1); g.look(0); g.tick(2); x.sp_special(); let n = 0; while (n < 120 && !(g.v() === 0 && g.p[1] < 0.2 && g.p[2] < -450)) { g.tick(1); n++; } ok(g.v() === 0 && broke() > 0, `a pounce goes through a window (${n} ticks, ${g.p.map((v) => v.toFixed(0))})`); });
  // a rail of a court, and what is under it
  at((g, x, G, broke, shoot) => { g.put(-104, 48.1, -552); g.tick(5); shoot(-104, 50, -550, -104, 50, -542); ok(broke() === 1 && g.way(180, (p) => p[1] < 20, 200), 'without its rail a court is a hole'); }); }
{ const g = game(), x = g.x; g.put(0, 208.1, -470); g.tick(10); const i = x.sp_t_being(3, 6, -28.6, -470, 60); g.tick(2); const y0 = x.sp_t_bef(i, B.y); x.sp_t_knock(i, -1, 0, 1.4); let n = 0; while (n < 400 && !x.sp_t_be(i, B.dead)) { g.tick(1); n++; }
  ok(g.r(P['nu-smashed']) === 1 && x.sp_t_be(i, B.dead) !== 0 && x.sp_t_bef(i, B.y) < y0 - 50, `thrown at a window of the tower he goes through it, and down on the roof of the west house (${(y0 - x.sp_t_bef(i, B.y)).toFixed(0)} units)`); }
// out of the tower, on to the roof of the west house, and through the glass over its court
{ const g = game(), x = g.x, G = x.sp_t_rf(N['nu-ground']); g.put(-40, 144.1, -520); g.tick(5); ok(g.r(N['nu-top-v']) === 0 && g.v() === -1 && Math.abs(g.p[1] - 144) < 0.1, 'one stands on the roof of a house'); g.way(90, (p) => p[0] < -90, 60); ok(g.p[0] > -78, 'and the glass over its court is in the way');
  g.put(-104, 206, -520); let n = 0; while (n < 200 && g.p[1] > -15.9) { g.tick(1); n++; } g.tick(20); ok(g.r(P['nu-smashed']) === 1 && g.v() === 0 && g.s() === -1 && Math.abs(g.p[1] + 16) < 0.1, `until somebody comes down on it from the tower: nine storeys, and he stands in the vault (${n} ticks)`); }
{ const g = game(), x = g.x; g.put(-88, 0.1, -414); const c = x.sp_t_car(-88, -410, 0, 0); g.tick(2); x.sp_use(); g.tick(4); x.sp_key(W, 1); let n = 0; while (n < 240 && !(g.v() === 0 && g.p[2] < -462)) { g.tick(1); n++; } x.sp_key(W, 0);
  ok(g.r(P['nu-smashed']) > 0 && g.v() === 0 && Math.abs(x.sp_t_cf(c, 2) - x.sp_t_rf(N['nu-ground'])) < 1.2, `a car goes in at the front (${n} ticks) and stands on its floor`); }
// ---- a wall you slide under, and what is behind it ----
{ const g = game(), x = g.x; g.put(-104, -15.9, -552); g.tick(5); ok(!g.way(0, (p) => p[2] < -566, 120), 'in the vault there is a wall across each end'); g.put(-104, -15.9, -474 - 40); x.sp_lift_go(0);
  g.put(-120, -15.9, -552); g.way(90, (p) => p[0] > -105, 60); g.put(-104, -15.9, -548); x.sp_key(W, 1); x.sp_key(KNEEL, 1); let n = 0; while (n < 260 && g.p[2] > -572) { g.look(0); g.tick(1); n++; } x.sp_key(KNEEL, 0); x.sp_key(W, 0); ok(g.p[2] <= -572, `that you get under on your knees (${n} ticks)`);
  const dna = () => { let k = 0; for (let q = 0; q < 160; q++) if (x.sp_t_lp && x.sp_t_lp(q, 0) === 2) k++; return k; }; g.put(-104, -15.9, -578); g.tick(20); ok(g.r(Q['nu-grown']) === 1, 'the two lamps, and what grew under them');
  // a tank
  g.put(-104, -15.9, -476); g.tick(5); const G = x.sp_t_rf(N['nu-ground']); x.sp_t_shot(-104, G - 10, -474, -104, G - 10, -459); g.tick(2); let f = -1; for (let i = 0; i < 96; i++) if (x.sp_t_be(i, B.kind) === 9 && x.sp_t_be(i, B.side) === 1) f = i; ok(f >= 0 && g.r(Q['nu-freed']) === 1, 'and in the tank a raptor');
  g.put(-120, -15.9, -552); g.tick(5); x.sp_t_be_setf ? 0 : 0; const z = x.sp_t_being(1, 0, -100, -552, 60); let t = 0; while (t < 1500 && !x.sp_t_be(z, B.dead)) { g.tick(1); t++; } ok(x.sp_t_be(z, B.dead) !== 0, `that is on your side (${(t * 0.016).toFixed(1)} s)`); }
// ---- who is there ----
{ const g = game(), x = g.x, count = (k, a) => { let n = 0; for (let i = 0; i < 96; i++) if (x.sp_t_be(i, B.kind) === k && !x.sp_t_be(i, B.dead) && (a === undefined || x.sp_t_be(i, B.ally) === a)) n++; return n; }; g.set('calm', 0);
  g.put(0, 208.1, -470); g.tick(3); const men = count(4, 12), folk = count(3); ok(men >= 3 && folk > 0, `the first time on a storey there is somebody on it (${men} of The Men at their posts, ${folk} others)`); g.put(-300, 16.1, -500); g.tick(300); const coats = count(3, 11); ok(coats > 0, `people in white coats in the laboratories (${coats})`);
  for (let i = 0; i < 96; i++) x.sp_t_be_set(i, 0, 0); g.put(0, 208.1, -470); g.tick(3); ok(count(4, 12) === 0, 'and whoever you have dealt with stays dealt with');
  // a paper
  const at = g.r(Q['nu-pp']) - 1; ok(at >= 0, 'in the Glass Room lies a paper'); g.put(-32 + 16 * (at % 9) + 8, 208.1, -592 + 16 * ((at / 9) | 0) + 8); g.tick(4); const u = new Int32Array(x.memory.buffer, x.sp_hud(), 120); ok(u[0] === 2 && u[118] === 1 && u[26 - 4 + 0] >= 0, 'whoever reads it chooses a power'); }
// ---- evening ----
{ const g = game(), x = g.x, dusk = () => g.dv.getFloat32(135168 + 970 * 4, true), top = () => { x.sp_frame(5000); const c = g.dv.getUint32(x.sp_fb_addr() + 4 * (640 * 4 + 40), true); return [c & 255, (c >> 8) & 255, (c >> 16) & 255]; };
  g.put(0, 0.1, 600); g.look(180); g.tick(20); const a = top(), d0 = dusk(); g.put(0, 0.1, -180); g.look(180); g.tick(20); const b = top(), d1 = dusk(); ok(d0 === 0 && d1 > 0.95 && a[1] > b[1] + 40 && b[2] > b[1], `it is day in the city and evening at the university (sky ${a} and ${b})`); }

// ---- the picture: every pixel of it opaque when it is done, inside and out, polished floors and glass and all ----
{ const g = game(), x = g.x; let t = 5000, dull = 0, few = 0; for (const [a, b, c, yaw] of [[0, 0, -300, 0], [-60, 0, -200, -20], [-104, 0, -480, 20], [104, 0, -480, 0], [-72, 80, -488, 40], [0, 208, -560, 0], [-72, -16, -488, 40]]) { g.put(a, b + 0.1, c); g.look(yaw); for (let i = 0; i < 6; i++) x.sp_frame(t += 16); const px = new Uint32Array(x.memory.buffer, x.sp_fb_addr(), 640 * 360), s = new Set(); for (let i = 0; i < px.length; i++) { if (px[i] >>> 24 !== 255) dull++; if (i % 7 === 0) s.add(px[i]); } if (s.size < 200) few++; }
  ok(dull === 0 && few === 0, `seven pictures, every pixel whole (${dull} not, ${few} empty)`); }
// ---- what is left out of a picture because it is behind a wall was not in it ----
{ const g = game(), x = g.x; let seed = 9, off = 0, worst = 0, inside = 0; const rnd = (n) => (seed = (seed * 1103515245 + 12345) & 0x7fffffff, (seed >> 8) % n), px = () => new Uint32Array(x.memory.buffer, x.sp_fb_addr(), 640 * 360).slice(); let t = 9000;
  for (let q = 0; q < 40; q++) { const v = rnd(11), lo = x.sp_t_nu_vol(v, 4), s = lo + rnd(x.sp_t_nu_vol(v, 5) - lo), X = -416 + 16 * (x.sp_t_nu_vol(v, 0) + rnd(x.sp_t_nu_vol(v, 2))) + 8, Z = -832 + 16 * (x.sp_t_nu_vol(v, 1) + rnd(x.sp_t_nu_vol(v, 3))) + 8;
    const yaw = rnd(360); g.put(X, 16 * s + 0.1, Z); g.look(yaw); g.tick(12); if (g.v() < 0) continue; inside++; t += 16; x.sp_t_r_set(N2['nu-off'], 4); for (let i = 0; i < 90; i++) x.sp_frame(t); x.sp_t_r_set(N2['nu-off'], 0); x.sp_frame(t);      // (until the camera has come to rest)
    const a = px(), D = (b) => { let d = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++; return d; }; x.sp_frame(t); const own = D(px()); x.sp_t_r_set(N2['nu-off'], 8); x.sp_frame(t); const d = Math.max(0, D(px()) - own); x.sp_t_r_set(N2['nu-off'], 0); if (d > 120) off++; worst = Math.max(worst, d); if (d > 120 && process.env.V) console.log('  differs by', d, 'at', v, s, [X, 16 * s + 0.1, Z, yaw].join()); }
  ok(off === 0, `${inside} rooms looked at from anywhere, with and without what cannot be seen: the same picture (${off} not; at most ${worst} points)`);
  g.put(-104, -15.9, -552); g.look(0); g.tick(5); x.sp_frame(t += 16); ok(g.r(N2['nu-out']) === 0, 'the city is not drawn for somebody in the cellar'); g.put(-120, 0.1, -470); g.look(180); g.tick(5); x.sp_frame(t += 16); ok(g.r(N2['nu-out']) === 1, 'but it is for somebody at a window'); }
// ---- and SHANKPIT's streets have nothing of ours in them ----
{ const x = game().x; x.sp_t_town(4, 1); ok(x.sp_t_r(N['nu-on']) === 0, 'a test of SHANKPIT\'s streets has them without it'); }
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
