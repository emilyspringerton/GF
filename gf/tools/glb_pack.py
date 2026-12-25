#!/usr/bin/env python3
"""A small rigged .glb -> a PARENA data file (gf/arcade/raptor_data.prn). Build-time only; nothing of it is in the game.

  python3 -I gf/tools/glb_pack.py gf/art/velociraptor_rigged.glb gf/arcade/raptor_data.prn

What it can read: one skinned mesh, flat-coloured materials, joints that only turn (their rest pose has no rotation) and one that also moves
(the hips). It says so and stops when a model is anything else. Everything is packed little-endian, then six bits to a letter:
  corners   x y z (i16, 1/20000 of a model unit), two joints and the first one's share (u8, u8, u8)
  faces     three corners and a colour (u8 x 4)
  joints    parent (u8, 255 none), where it is from its parent (3 x i16, 1/20000)
  poses     for every key: the hips' place (3 x i16, 1/20000), then every joint's turn (x y z of the quaternion, w >= 0, 3 x i16, 1/32767)
"""
import json, math, struct, sys

src, out = sys.argv[1], sys.argv[2]
FPS = {'idle_stand': 5, 'walk': 16, 'run': 30, 'hop': 20, 'jump': 16, 'climb': 16, 'sneak1': 12, 'sneak2': 10, 'attack1': 20, 'attack2': 20, 'attack3': 20, 'idle_check_behind': 6, 'death': 12}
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
need(all(p == 255 or p < k for k, p in enumerate(parent)), 'parents before children'); rest = [nodes[x].get('translation', [0, 0, 0]) for x in joints]
corners, index, faces = [], {}, []
for p in g['meshes'][0]['primitives']:
    A = p['attributes']; need('indices' not in p, 'plain triangles'); pos, jo, we = acc(A['POSITION']), acc(A['JOINTS_0']), acc(A['WEIGHTS_0']); ids = []
    for v, js, ws in zip(pos, jo, we):
        w = sorted(((wt, q) for wt, q in zip(ws, js) if wt > 1e-4), reverse=True)[:2]; s = sum(x[0] for x in w); a, c = w[0], (w[1] if len(w) > 1 else w[0])
        key = (tuple(round(x * 20000) for x in v), a[1], c[1], 255 if a[1] == c[1] else round(255 * a[0] / s))
        if key not in index: index[key] = len(corners); corners.append(key)
        ids.append(index[key])
    faces += [(ids[k], ids[k + 1], ids[k + 2], p['material']) for k in range(0, len(ids), 3)]
need(len(corners) < 256, 'fewer than 256 corners')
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
raw += b''.join(struct.pack('B', p) + b''.join(i16(v * 20000) for v in t) for p, t in zip(parent, rest)); o_keys = len(raw)
clips, total = [], 0; moving = [k for k in range(len(joints)) if any(c['target']['path'] == 'translation' and c['target']['node'] == joints[k] for a in g['animations'] for c in a['channels'])]
need(len(moving) <= 1, 'only the hips move'); hips = moving[0] if moving else 0
for a in g['animations']:
    L = max(acc(s['input'])[-1][0] for s in a['samplers']); cnt = max(2, round(L * FPS.get(a['name'], 15))) + 1
    for k in range(cnt):
        t = L * k / (cnt - 1); raw += b''.join(i16(v * 20000) for v in at('translation', joints[hips], a, t))
        for x in joints:
            q = at('rotation', x, a, t); q = [-v for v in q] if q[3] < 0 else q; raw += b''.join(i16(v * 32767) for v in q[:3])
    clips.append((a['name'], total, cnt, round(L * 1000), a['name'] in LOOP)); total += cnt
ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+-'
size = len(raw); raw += b'\0' * (-len(raw) % 3)
text = ''.join(ALPHA[(v >> s) & 63] for k in range(0, len(raw), 3) for v in [raw[k] | raw[k + 1] << 8 | raw[k + 2] << 16] for s in (0, 6, 12, 18))
N = 8000; parts = [text[k:k + N] for k in range(0, len(text), N)]
srgb = lambda c: round(255 * (12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055))
cols = [[srgb(c) for c in m['pbrMetallicRoughness']['baseColorFactor'][:3]] for m in g['materials']]
w = lambda *l: ''.join(x + '\n' for x in l)
case = lambda f, v: '(case k ' + ' '.join('%d %s' % (k, f(c)) for k, c in enumerate(v[:-1])) + ' ' + str(f(v[-1])) + ')'
o = w(';; GENERATED by gf/tools/glb_pack.py from %s -- do not edit.' % src.split('/')[-1],
      ';; %d corners, %d faces, %d joints, %d clips (%d poses). The format is described there; gf/arcade/ar_model.prn plays it.' % (len(corners), len(faces), len(joints), len(clips), total),
      '(defn rd-corners [] : I32 %d)' % len(corners), '(defn rd-faces [] : I32 %d)' % len(faces), '(defn rd-joints [] : I32 %d)' % len(joints), '(defn rd-hips [] : I32 %d)' % hips,
      '(defn rd-at-faces [] : I32 %d)' % o_faces, '(defn rd-at-joints [] : I32 %d)' % o_joints, '(defn rd-at-keys [] : I32 %d)' % o_keys, '(defn rd-size [] : I32 %d)' % size)
o += w(*['(defn rc-%s [] : I32 %d)' % (c[0].replace('_', '-'), k) for k, c in enumerate(clips)])
o += w('(defn rc-first [(k : I32)] : I32 %s)' % case(lambda c: c[1], clips), '(defn rc-keys [(k : I32)] : I32 %s)' % case(lambda c: c[2], clips),
       '(defn rc-ms [(k : I32)] : I32 %s)' % case(lambda c: c[3], clips), '(defn rc-loop [(k : I32)] : I32 %s)' % case(lambda c: int(c[4]), clips),
       '(defn rd-color [(k : I32)] : I32 %s)' % case(lambda c: '(rgb %d %d %d)' % tuple(c), cols), '(defn rd-parts [] : I32 %d)' % len(parts), '(defn rd-part-len [(k : I32)] : I32 (if (< k %d) %d %d))' % (len(parts) - 1, N, len(parts[-1])))
o += w(*['(defn rd-s%d [] : String "%s")' % (k, p) for k, p in enumerate(parts)])
o += w('(defn rd-part [(k : I32)] : I32 (str-addr %s))' % case(lambda c: '(rd-s%d)' % c, list(range(len(parts)))))
open(out, 'w').write(o); print('%s: %d corners, %d faces, %d joints, %d poses, %d bytes (%d letters)' % (out, len(corners), len(faces), len(joints), total, size, len(text))); print([(c[0], c[2]) for c in clips], cols)
