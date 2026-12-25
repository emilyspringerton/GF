// gf/tests/arcade_music_test.mjs -- the soundtrack's wasm: it plays, it changes from Meadow to Zombie Night, the drums come and go, nothing clips, and it is fast enough.
//   node gf/tests/arcade_music_test.mjs <music.wasm>
import fs from 'node:fs';
const x = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(process.argv[2])), {}).exports; let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; if (!c || process.env.V) console.log((c ? 'PASS: ' : 'FAIL: ') + m); };
const rate = x.sp_music_rate(), N = 2048; let peak = 0, bad = 0, spent = 0, done = 0;
const play = (s) => { let e = 0, n = 0; for (let k = 0; k < s * rate; k += N) { const t = performance.now(), got = x.sp_music_render(N); spent += performance.now() - t; done += got; const f = new Float32Array(x.memory.buffer, x.sp_music_addr(), got * 2); for (const v of f) { if (!Number.isFinite(v)) bad++; peak = Math.max(peak, Math.abs(v)); e += v * v; n++; } } return Math.sqrt(e / n); };
x.sp_music_volume(50); x.sp_music_soon(1); x.sp_music_near(0); x.sp_music_restart(2);
const a = play(20); ok(a > 0.005, `Meadow is heard (${a.toFixed(3)})`); ok(x.sp_music_now() === 2, 'and it is Meadow');
x.sp_music_track(6); let s = 0; while (x.sp_music_now() !== 6 && s < 20) { play(0.5); s += 0.5; } ok(x.sp_music_now() === 6 && s < 8, `Zombie Night within a bar or two (${s} s)`);
const calm = play(16); x.sp_music_near(1); play(4); const chase = play(16); ok(x.sp_music_chase() > 50, 'somebody is near: the drums'); ok(calm > 0.005 && chase > 0.005, `heard with and without them (${calm.toFixed(3)}, ${chase.toFixed(3)})`); x.sp_music_near(0); play(30); ok(x.sp_music_chase() < 50, 'and they leave');
x.sp_music_restart(2); play(3); ok(x.sp_music_now() === 2, 'a new run starts it over');
ok(bad === 0 && peak <= 1, `nothing breaks and nothing clips (peak ${peak.toFixed(2)})`); const load = spent / (done / rate * 1000); ok(load < 0.25, `${(load * 100).toFixed(1)}% of the time it plays is spent making it`);
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
