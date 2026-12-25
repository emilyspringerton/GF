// shankphone/tools/verify.mjs -- is the page whole? Run on what scripts/shankphone_web.sh built, before it is packed into the app.
//   * arcade.wasm imports nothing, its memory cannot grow, and it has every sp_* the page calls
//   * every element the page's code asks for by name is in index.html, and every button there is wired
//   * nothing points outside the app, and every file that is named is there
//   * the game starts, and draws: the title's raptor, then a run
//   node shankphone/tools/verify.mjs <dir>
import fs from 'node:fs'; import path from 'node:path';
const dir = process.argv[2]; let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok    ' : 'FAIL  ') + m); };
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8'), html = read('index.html'), css = read('style.css'), js = read('host.js');
const mod = new WebAssembly.Module(fs.readFileSync(path.join(dir, 'arcade.wasm'))), have = new Set(WebAssembly.Module.exports(mod).map((e) => e.name));
ok(WebAssembly.Module.imports(mod).length === 0, 'arcade.wasm imports nothing');
const calls = [...new Set([...js.matchAll(/\bx\.(sp_\w+)\(/g)].map((m) => m[1]))], gone = calls.filter((c) => !have.has(c)); ok(calls.length > 15 && !gone.length, `the page calls ${calls.length} of its functions, all there ${gone}`);
const ids = new Set([...html.matchAll(/id="([\w-]+)"/g)].map((m) => m[1])), used = [...new Set([...js.matchAll(/"((?:btn|zone|set|sheet|home|play|screen|stick|knob|tip|trouble|breath|jump)[\w-]*)"/g)].map((m) => m[1]))].filter((s) => js.includes(`el("${s}")`) || js.includes(`on_bang("${s}"`) || js.includes(`onBang("${s}"`));
ok(!used.filter((u) => !ids.has(u)).length, `every element it asks for is on the page ${used.filter((u) => !ids.has(u))}`);
const buttons = [...html.matchAll(/<button id="([\w-]+)"/g)].map((m) => m[1]); ok(!buttons.filter((b) => !js.includes(`"${b}"`)).length, `all ${buttons.length} named buttons do something`);
ok(!/https?:\/\/(?!www\.w3\.org)/.test(html + css + js), 'nothing points outside the app');
const files = [...css.matchAll(/url\(([^)]+)\)/g), ...html.matchAll(/(?:href|src)="([^"#]+)"/g)].map((m) => m[1]).concat('arcade.wasm', 'music.wasm'); const miss = files.filter((f) => !fs.existsSync(path.join(dir, f))); ok(!miss.length, `the ${files.length} files it names are here ${miss}`);
const x = new WebAssembly.Instance(mod, {}).exports; let t = 1000; const colours = () => { const a = new Uint32Array(x.memory.buffer, x.sp_fb_addr(), 640 * 360), s = new Set(); for (let i = 0; i < a.length; i += 7) s.add(a[i]); return s.size; };
let grew = true; try { x.memory.grow(1); } catch { grew = false; } ok(!grew, 'its memory cannot grow');
x.sp_init(); x.sp_attract(); const p = () => new DataView(x.memory.buffer).getFloat32(x.sp_player_addr(0) + 24, true); const a = p(); for (let i = 0; i < 90; i++) { t += 16; x.sp_frame(t); } ok(colours() > 200 && p() < a - 20, `the title draws and the raptor runs (${colours()} colours, ${(a - p()).toFixed(0)} units)`);
x.sp_play(); x.sp_lock(1); x.sp_pad(0, 0, -1, 0, 0, 0, 0, 0); const b = p(); for (let i = 0; i < 40; i++) { t += 16; x.sp_frame(t); } ok(p() < b - 15, 'a thumb on the stick moves it');
console.log(bad ? `${bad} wrong` : 'the page is whole'); process.exit(bad ? 1 : 0);
