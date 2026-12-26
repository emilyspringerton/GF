// gf/tests/arcade_feel_test.mjs -- does ARCADE still move the way SURVIVAL does?
//
// Founder 2026-12-25: "movement is actually better than natve". So on foot nothing may change: the same keys, stick, drags and views are played
// into both builds, and where the hero is, how fast he goes and which way he faces must be the same 32 bits on every single tick.
// SURVIVAL's half was recorded once from PARENA's build (its commit is in the file), so this needs no other repo and does not move when PARENA does.
//   node gf/tests/arcade_feel_test.mjs <arcade.wasm>                          check
//   node gf/tests/arcade_feel_test.mjs --record <survival.wasm> <commit>      record gf/tests/arcade_feel.json
import fs from 'node:fs'; import crypto from 'node:crypto';
const rec = process.argv[2] === '--record', path = process.argv[rec ? 3 : 2], file = new URL('./arcade_feel.json', import.meta.url);
const { instance } = await WebAssembly.instantiate(fs.readFileSync(path), {}); const x = instance.exports; x.sp_init();
const dv = () => new DataView(x.memory.buffer), P = () => x.sp_player_addr(0); let now = 1000;
const W = 87, S = 83, V = 86, JUMP = 32, KNEEL = 67;
// A and D turn him, Q and E step sideways (World of Warcraft's). SURVIVAL's other view, the shooter's, steps sideways with A and D; ARCADE's Q and E do so in all of them
const TL = 65, TR = 68; let SL = 81, SR = 69;
const tick = () => { now += 16; dv().setInt32(P() + 4 * healthWord, 100, true); x.sp_frame(now); };
// the words that are the movement: x y z vx vy vz yaw pitch on-ground crouching
const words = [4, 5, 6, 7, 8, 9, 10, 11, 12, 18]; const look = () => words.map((k) => dv().getInt32(P() + k * 4, true));
const healthWord = Number(/k-health \[\] : I32 (\d+)/.exec(fs.readFileSync(new URL('../engine/sp_fields.prn', import.meta.url), 'utf8'))[1]);
const f = (k) => dv().getFloat32(P() + k * 4, true);
if (!rec) x.sp_t_plain(1);
for (let i = 0; i < 3; i++) tick();
x.sp_pointer(320, 204); x.sp_button(0, 1); x.sp_button(0, 0); x.sp_lock(1);
if (!rec) x.sp_play();
for (let i = 0; i < 140; i++) tick();

const held = new Set(); const key = (k, on) => { if (on !== held.has(k)) { x.sp_key(k, on ? 1 : 0); on ? held.add(k) : held.delete(k); } };
const none = () => { for (const k of [...held]) key(k, false); x.sp_pad_gone(0); x.sp_cam_hold(0); x.sp_cam_steer(0); x.sp_cam_run(0); };
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
// the three views, reached in each build its own way
let top = true; if (!rec) x.sp_view_set(1);
const view = (v) => { if (rec) [SL, SR] = v === 'top' ? [81, 69] : [65, 68];      // 'top' | 'first' | 'third'
  if (rec) { const want = v === 'top'; if (want !== top) { x.sp_key(V, 1); tick(); x.sp_key(V, 0); top = want; } else tick(); }
  else { x.sp_view_set(v === 'top' ? 1 : 2); tick(); }
  if (v !== 'top') for (let i = 0; i < 40; i++) x.sp_zoom(1);
  if (v === 'third') for (let i = 0; i < 6; i++) x.sp_zoom(-1);
  for (let i = 0; i < 90; i++) tick();
};
const drag = (dx, dy, steer) => { x.sp_cam_hold(1); x.sp_cam_steer(steer ? 1 : 0); x.sp_mouse(dx, dy); };
const runs = {
  'first person: keys, jumps, kneeling, looking round': ['first', 700, (t) => { if (t % 9 === 0) { key(W, rnd() < 0.7); key(S, rnd() < 0.15); key(SL, rnd() < 0.3); key(SR, rnd() < 0.3); key(JUMP, rnd() < 0.35); key(KNEEL, rnd() < 0.2); } if (t % 3 === 0) x.sp_mouse((rnd() - 0.5) * 60, (rnd() - 0.5) * 12); }],
  'third person: keys against the camera': ['third', 700, (t) => { if (t % 11 === 0) { key(W, rnd() < 0.7); key(S, rnd() < 0.2); key(SL, rnd() < 0.35); key(SR, rnd() < 0.35); key(JUMP, rnd() < 0.3); key(KNEEL, rnd() < 0.15); } if (t % 2 === 0) drag((rnd() - 0.5) * 50, (rnd() - 0.5) * 6, t % 200 < 100); if (t % 60 === 59) x.sp_cam_hold(0); }],
  'third person: a thumb on the stick, any way and any hard': ['third', 700, (t) => { const a = t * 0.013, r = 0.5 + 0.5 * Math.sin(t * 0.021); x.sp_pad(0, Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86, 0, 0, 0, 0, t % 97 < 9 ? 1 : 0); if (t % 2) drag(Math.sin(t * 0.03) * 20, 0, true); }],
  'top-down: A and D turn, Q and E step': ['top', 800, (t) => { if (t % 13 === 0) { key(W, rnd() < 0.75); key(S, rnd() < 0.1); key(TL, rnd() < 0.3); key(TR, rnd() < 0.3); key(SL, rnd() < 0.25); key(SR, rnd() < 0.25); key(JUMP, rnd() < 0.25); key(KNEEL, rnd() < 0.1); } if (t % 100 > 80) drag(12, 2, false); else { x.sp_cam_hold(0); } }],
  'both mouse buttons: run the way you look': ['top', 300, (t) => { x.sp_cam_run(t % 150 < 110 ? 1 : 0); if (t % 150 < 110) drag(Math.sin(t * 0.05) * 18, 0, true); else none(); }],
  'into a house and along it': ['third', 500, (t) => { key(W, true); if (t % 40 === 0) { key(SL, rnd() < 0.5); key(SR, rnd() < 0.3); } if (t % 5 === 0) x.sp_mouse((rnd() - 0.4) * 30, 0); }, [560, 0, 200]],
};
const got = {}; let n = 0, bad = 0; const want = rec ? null : JSON.parse(fs.readFileSync(file, 'utf8'));
for (const [name, [v, ticks, play, at]] of Object.entries(runs)) {
  none(); x.sp_t_place(0, ...(at || [420, 0, -142]), 0, 0); view(v); x.sp_t_place(0, ...(at || [420, 0, -142]), 0, 0); seed = 7 + name.length; tick(); tick();
  const h = crypto.createHash('sha256'), marks = []; let far = 0; const s = [f(4), f(6)];
  for (let t = 0; t < ticks; t++) { play(t); tick(); const w = look(); h.update(Buffer.from(Int32Array.from(w).buffer)); if (t % 20 === 0) marks.push(w); far = Math.max(far, Math.hypot(f(4) - s[0], f(6) - s[1])); n++; }
  got[name] = { ticks, far: Math.round(far), sha256: h.digest('hex'), marks };
  if (!rec) {
    const o = want.runs[name], same = o && o.sha256 === got[name].sha256;
    if (!same) { bad++; const i = o ? o.marks.findIndex((m, k) => m.join() !== marks[k].join()) : -1; const F = (w) => w && Buffer.from(Int32Array.from(w).buffer).readFloatLE(0).toFixed(4) + ',' + Buffer.from(Int32Array.from(w).buffer).readFloatLE(8).toFixed(4); console.log(`  first apart by tick ${i * 20}: SURVIVAL ${o && F(o.marks[i])}, ARCADE ${F(marks[i])}`); }
    console.log(`${same ? 'PASS' : 'FAIL'}: ${name} (${ticks} ticks, ${got[name].far} units from where he started)`);
  }
}
if (rec) { fs.writeFileSync(file, JSON.stringify({ from: `SURVIVAL, PARENA ${process.argv[4]}`, wasm: crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex'), runs: got }) + '\n'); console.log(`recorded ${n} ticks`, Object.entries(got).map(([k, v]) => v.far).join(' ')); }
else { console.log(`${Object.keys(runs).length - bad} passed, ${bad} failed  (${n} ticks${bad ? '' : `, every one the same 32 bits as ${want.from}`})`); process.exit(bad ? 1 : 0); }
