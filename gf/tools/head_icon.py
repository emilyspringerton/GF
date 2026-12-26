#!/usr/bin/env python3
"""A character's head for the first screen, cut from its own model: from the side, over a colour of its own. Build-time only.
  python3 -I gf/tools/head_icon.py <model.glb> <out.svg> <colour> <lighter> <joint,joint,...>[/<joint,...>] [guns|frost]
The picture is as big as the joints before the stroke fill it; what hangs on those after it is there too, as far as it goes. (The shark: head,jaw/neck,chest)"""
import json, struct, sys
src, out, back, lit, joints = sys.argv[1:6]; extra = sys.argv[6] if len(sys.argv) > 6 else ''
d = open(src, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; g = json.loads(d[20:20 + n]); b = d[28 + n:]
def acc(i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; c = {'VEC3': 3, 'VEC4': 4}[a['type']]; f = {5121: 'B', 5123: 'H', 5126: 'f'}[a['componentType']]
    r = struct.unpack_from('<%d%s' % (a['count'] * c, f), b, v.get('byteOffset', 0) + a.get('byteOffset', 0)); return [r[k * c:k * c + c] for k in range(a['count'])]
names = [g['nodes'][j]['name'] for j in g['skins'][0]['joints']]; fit, also = (joints.split('/') + [''])[:2]; fit = set(fit.split(',')); want = fit | set(also.split(','))
srgb = lambda c: 12.92 * c if c <= .0031308 else 1.055 * c ** (1 / 2.4) - .055
tris = []
for p in g['meshes'][0]['primitives']:
    A = p['attributes']; P, J, W = acc(A['POSITION']), acc(A['JOINTS_0']), acc(A['WEIGHTS_0']); base = [srgb(c) for c in g['materials'][p['material']]['pbrMetallicRoughness']['baseColorFactor'][:3]]
    for k in range(0, len(P), 3):
        if not all(names[J[i][max(range(4), key=lambda q: W[i][q])]] in want for i in range(k, k + 3)): continue
        a, c, e = P[k:k + 3]; u = [c[i] - a[i] for i in range(3)]; v = [e[i] - a[i] for i in range(3)]; m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; l = sum(x * x for x in m) ** .5 or 1; m = [x / l for x in m]
        # a little from in front: turned 28 degrees towards us, nose to the right
        t = lambda q: (q[2] * .883 - q[0] * .469, q[1], -(q[0] * .883 + q[2] * .469)); M = t(m)
        if M[2] <= .01: continue
        s = .74 + .62 * max(-.25, M[1] * .62 + M[2] * .55); q = [t(z) for z in (a, c, e)]; big = all(names[J[i][max(range(4), key=lambda q: W[i][q])]] in fit for i in range(k, k + 3)); tris.append((sum(z[2] for z in q), '#%02X%02X%02X' % tuple(min(255, round(255 * x * s * 1.1)) for x in base), q, big))
tris.sort(key=lambda t: t[0]); xs = [q[0] for t in tris if t[3] for q in t[2]]; ys = [q[1] for t in tris if t[3] for q in t[2]]
W, H = 72, 52; sc = min(58 / (max(xs) - min(xs)), 50 / (max(ys) - min(ys))); ox = (W - sc * (max(xs) + min(xs))) / 2 + 1; oy = H + 1 + sc * min(ys) - (11 if also else 0)
pt = lambda q: '%.1f,%.1f' % (ox + q[0] * sc, oy - q[1] * sc)
o = '<path fill="%s" d="M0 0h%dv%dH0z"/><path fill="%s" d="M%d 0v%dH14z"/>' % (back, W, H, lit, W, H)
o += ''.join('<path fill="%s" stroke="%s" stroke-width=".3" stroke-linejoin="round" d="M%sL%sL%sz"/>' % (c, c, *(pt(z) for z in q)) for _, c, q, _ in tris)
if extra == 'frost': o += '<path fill="#E9F8FF" d="M60 5l1.6 4.4 4.400 1.600-4.400 1.600L60 17l-1.600-4.400-4.400-1.600 4.400-1.600zM10 9l1 2.800 2.800 1-2.800 1-1 2.800-1-2.800-2.800-1 2.800-1zM66 27l.9 2.300 2.300.9-2.300.9-.9 2.300-.9-2.300-2.300-.9 2.300-.9z"/>'
if extra == 'guns': o += '<path fill="#22252F" d="M36 40h31v4.500H54.500L52 47h-3.500l-3 5h-8.500l4-8.500-5-1z"/><path fill="#4B5162" d="M36 40h31v1.600H36.500zM46 38.600h6v1.400h-6z"/><path fill="#7A4A30" d="M42.500 44.500l3 0-3.500 7.500h-5z"/>'
open(out, 'w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d">%s</svg>\n' % (W, H, o)); print(out, len(tris), 'faces')
