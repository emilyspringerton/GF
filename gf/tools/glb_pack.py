#!/usr/bin/env python3
"""A small rigged .glb -> a PARENA data file (gf/arcade/raptor_data.prn). Build-time only; nothing of it is in the game.

  python3 -I gf/tools/glb_pack.py gf/art/velociraptor_rigged.glb gf/arcade/raptor_data.prn
  python3 -I gf/tools/glb_pack.py gf/art/tigershark_skater_rigged.glb gf/arcade/shark_data.prn --names sd sc --unit 10000 --prop board \
      --clips climb,death,skate_idle,skate_push,skate_cruise,skate_tuck,skate_ollie,skate_kickflip,skate_charge,skate_bite,skate_claw,skate_strike,skate_clap,skate_whirl,skate_roar,skate_powerslide,skate_low,swim

What it can read: one skinned mesh, flat-coloured materials, joints that only turn (their rest pose has no rotation) and one that also moves
(the hips); and, with --prop, a thing he carries: a joint of its own that turns and moves, whose part of the mesh is packed by itself. --unit: how
fine (a corner may be 32767 of them from the middle, so a taller model needs a coarser one). --clips: only these, numbered in this order. It says
so and stops when a model is anything else. Everything is packed little-endian, then six bits to a letter:
  corners   x y z (i16, 1/20000 of a model unit, or 1/--unit), two joints and the first one's share (u8, u8, u8)
  faces     three corners and a colour (u8 x 4)
  joints    parent (u8, 255 none), where it is from its parent (3 x i16, 1/20000)
  poses     for every key: the hips' place (3 x i16, 1/20000), then every joint's turn (x y z of the quaternion, w >= 0, 3 x i16, 1/32767);
            with --prop, then where that is (3 x i16)
"""
import argparse, json, math, struct, sys

ap = argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('out'); ap.add_argument('--names', nargs=2, default=['rd', 'rc']); ap.add_argument('--unit', type=int, default=20000); ap.add_argument('--prop'); ap.add_argument('--clips')
o_ = ap.parse_args(); src, out, U = o_.src, o_.out, o_.unit; D, C_ = o_.names
FPS = {'idle_stand': 5, 'walk': 16, 'run': 30, 'hop': 20, 'jump': 16, 'climb': 16, 'sneak1': 12, 'sneak2': 10, 'attack1': 20, 'attack2': 20, 'attack3': 20, 'idle_check_behind': 6, 'death': 12,
       'skate_idle': 6, 'skate_push': 20, 'skate_cruise': 12, 'skate_tuck': 10, 'skate_ollie': 24, 'skate_kickflip': 24, 'skate_charge': 12, 'skate_bite': 24, 'skate_claw': 24, 'skate_strike': 24, 'skate_clap': 24,
       'skate_whirl': 30, 'skate_roar': 20, 'skate_powerslide': 10, 'skate_low': 6, 'swim': 14}
LOOP = {'idle_stand', 'walk', 'run', 'climb', 'sneak1', 'sneak2'}
d = open(src, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; g = json.loads(d[20:20 + n]); b = d[28 + n:]
FMT = {5121: 'B', 5123: 'H', 5125: 'I', 5126: 'f'}; NC = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); c = NC[a['type']]
    f = struct.unpack_from('<%d%s' % (a['count'] * c, FMT[a['componentType']]), b, o); return [f[k * c:k * c + c] for k in range(a['count'])]
def need(c, m):
    if not c: sys.exit('glb_pack: ' + m)
need(len(g['meshes']) == 1 and len(g['skins']) == 1, 'one mesh and one skin'); nodes = g['nodes']; need(not any(x.get('rotation') or x.get('scale') for x in nodes), 'a rest pose without turns')
joints = g['skins'][0]['joints']; ji = {x: k for k, x in enumerate(joints)}; parent = [255] * len(joints)
for i, x in enumerate(nodes):
    for c in x.get('children', []):
        if i in ji and c in ji: parent[ji[c]] = ji[i]
need(all(p == 255 or p < k for k, p in enumerate(parent)), 'parents before children'); prop = [nodes[x]['name'] for x in joints].index(o_.prop) if o_.prop else -1; rest = [nodes[x].get('translation', [0, 0, 0]) for x in joints]
corners, index, faces = [], {}, []; corners2, index2, faces2 = [], {}, []      # (2: the thing he carries)
for p in g['meshes'][0]['primitives']:
    A = p['attributes']; need('indices' not in p, 'plain triangles'); pos, jo, we = acc(A['POSITION']), acc(A['JOINTS_0']), acc(A['WEIGHTS_0']); ids = []
    for v, js, ws in zip(pos, jo, we):
        w = sorted(((wt, q) for wt, q in zip(ws, js) if wt > 1e-4), reverse=True)[:2]; s = sum(x[0] for x in w); a, c = w[0], (w[1] if len(w) > 1 else w[0])
        need(max(abs(x) for x in v) * U < 32768, 'corners within 32767 units: give a coarser --unit')
        key = (tuple(round(x * U) for x in v), a[1], c[1], 255 if a[1] == c[1] else round(255 * a[0] / s)); ix, co = (index2, corners2) if a[1] == prop else (index, corners)
        if key not in ix: ix[key] = len(co); co.append(key)
        ids.append((ix[key], a[1] == prop))
    for k in range(0, len(ids), 3):
        need(len({x[1] for x in ids[k:k + 3]}) == 1, 'what he carries in one piece by itself'); (faces2 if ids[k][1] else faces).append((ids[k][0], ids[k + 1][0], ids[k + 2][0], p['material']))
need(len(corners) < 256 and len(corners2) < 256, 'fewer than 256 corners')
def at(path, node, a, t):
    for c in a['channels']:
        if c['target'].get('node') == node and c['target']['path'] == path:
            s = a['samplers'][c['sampler']]; ti = [x[0] for x in acc(s['input'])]; v = acc(s['output'])
            if t <= ti[0]: return list(v[0])
            for k in range(1, len(ti)):
                if t <= ti[k]:
                    u = (t - ti[k - 1]) / (ti[k] - ti[k - 1]); q, r = v[k - 1], v[k]
                    if path == 'rotation' and sum(x * y for x, y in zip(q, r)) < 0: r = [-x for x in r]
                    m = [x + (y - x) * u for x, y in zip(q, r)]
                    if path == 'rotation': l = math.sqrt(sum(x * x for x in m)); m = [x / l for x in m]
                    return m
            return list(v[-1])
    return list(nodes[node].get('translation', [0, 0, 0])) if path == 'translation' else [0, 0, 0, 1]
i16 = lambda v: struct.pack('<h', max(-32767, min(32767, round(v))))
raw = b''.join(struct.pack('<hhhBBB', *k[0], k[1], k[2], k[3]) for k in corners); o_faces = len(raw)
raw += b''.join(struct.pack('BBBB', *f) for f in faces); o_joints = len(raw)
raw += b''.join(struct.pack('B', p) + b''.join(i16(v * U) for v in t) for p, t in zip(parent, rest)); o_corners2 = len(raw)
raw += b''.join(struct.pack('<hhhBBB', *k[0], k[1], k[2], k[3]) for k in corners2); o_faces2 = len(raw)
raw += b''.join(struct.pack('BBBB', *f) for f in faces2); o_keys = len(raw)
clips, total = [], 0; moving = [k for k in range(len(joints)) if k != prop and any(c['target']['path'] == 'translation' and c['target']['node'] == joints[k] for a in g['animations'] for c in a['channels'])]
need(len(moving) <= 1, 'only the hips move'); hips = moving[0] if moving else 0
anims = g['animations'] if not o_.clips else [next(a for a in g['animations'] if a['name'] == n) for n in o_.clips.split(',')]
for a in anims:
    L = max(acc(s['input'])[-1][0] for s in a['samplers']); cnt = max(2, round(L * FPS.get(a['name'], 15))) + 1
    for k in range(cnt):
        t = L * k / (cnt - 1); raw += b''.join(i16(v * U) for v in at('translation', joints[hips], a, t))
        for x in joints:
            q = at('rotation', x, a, t); q = [-v for v in q] if q[3] < 0 else q; raw += b''.join(i16(v * 32767) for v in q[:3])
        if prop >= 0: raw += b''.join(i16(v * U) for v in at('translation', joints[prop], a, t))
    clips.append((a['name'], total, cnt, round(L * 1000), a['name'] in LOOP or (a['name'].startswith(('skate_', 'swim')) and bool(a.get('extras', {}).get('loop'))))); total += cnt
ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+-'
size = len(raw); raw += b'\0' * (-len(raw) % 3)
text = ''.join(ALPHA[(v >> s) & 63] for k in range(0, len(raw), 3) for v in [raw[k] | raw[k + 1] << 8 | raw[k + 2] << 16] for s in (0, 6, 12, 18))
N = 8000; parts = [text[k:k + N] for k in range(0, len(text), N)]
srgb = lambda c: round(255 * (12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055))
cols = [[srgb(c) for c in m['pbrMetallicRoughness']['baseColorFactor'][:3]] for m in g['materials']]
w = lambda *l: ''.join(x + '\n' for x in l)
case = lambda f, v: '(case k ' + ' '.join('%d %s' % (k, f(c)) for k, c in enumerate(v[:-1])) + ' ' + str(f(v[-1])) + ')'
nm = lambda t: t.replace('(rd-', '(%s-' % D).replace(' rd-', ' %s-' % D).replace(' rc-', ' %s-' % C_)
o = w(';; GENERATED by gf/tools/glb_pack.py from %s -- do not edit.' % src.split('/')[-1],
      ';; %d corners, %d faces, %d joints, %d clips (%d poses). The format is described there; gf/arcade/ar_model.prn plays it.' % (len(corners), len(faces), len(joints), len(clips), total))
one = [('corners', len(corners)), ('faces', len(faces)), ('joints', len(joints)), ('hips', hips), ('at-faces', o_faces), ('at-joints', o_joints), ('at-keys', o_keys), ('size', size)]
if prop >= 0: one += [('prop', prop), ('corners2', len(corners2)), ('faces2', len(faces2)), ('at-corners2', o_corners2), ('at-faces2', o_faces2)]
o += w(*[nm('(defn rd-%s [] : I32 %d)' % x) for x in one]) + w(*[nm('(defn rc-%s [] : I32 %d)' % (c[0].replace('_', '-'), k)) for k, c in enumerate(clips)])
o += nm(w('(defn rc-first [(k : I32)] : I32 %s)' % case(lambda c: c[1], clips), '(defn rc-keys [(k : I32)] : I32 %s)' % case(lambda c: c[2], clips),
          '(defn rc-ms [(k : I32)] : I32 %s)' % case(lambda c: c[3], clips), '(defn rc-loop [(k : I32)] : I32 %s)' % case(lambda c: int(c[4]), clips),
          '(defn rd-color [(k : I32)] : I32 %s)' % case(lambda c: '(rgb %d %d %d)' % tuple(c), cols), '(defn rd-parts [] : I32 %d)' % len(parts), '(defn rd-part-len [(k : I32)] : I32 (if (< k %d) %d %d))' % (len(parts) - 1, N, len(parts[-1]))))
o += w(*['(defn %s-s%d [] : String "%s")' % (D, k, p) for k, p in enumerate(parts)])
o += nm(w('(defn rd-part [(k : I32)] : I32 (str-addr %s))' % case(lambda c: '(rd-s%d)' % c, list(range(len(parts))))))
open(out, 'w').write(o); print('%s: %d + %d corners, %d + %d faces, %d joints, %d poses, %d bytes (%d letters)' % (out, len(corners), len(corners2), len(faces), len(faces2), len(joints), total, size, len(text))); print([(c[0], c[2]) for c in clips], cols)
