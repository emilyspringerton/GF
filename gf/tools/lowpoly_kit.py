"""Low poly game character kit: mesh builder, skeleton, pose solver, checks, GLB export, contact sheets, viewer.
(The founder's own, from his `lowpoly-character` skill. One addition: a leg may say how its foot is turned as a matrix, `R`; skater.py stands on a board that tilts.)

Axes: Y up, character faces +Z, its left is +X, metres, ground at y=0. Bind pose = T-pose.
Euler tuples are (pitch, yaw, roll) in degrees: +pitch nose/chest down, +yaw turns to its left, +roll left side up.
"""
from collections import defaultdict
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.spatial.transform import Rotation as Ro

FPS = 30
CLIP_ORDER = ['idle_stand', 'walk', 'run', 'hop', 'jump', 'climb', 'sneak1', 'sneak2', 'attack1', 'attack2',
              'attack3', 'idle_check_behind', 'death', 'jump_flip']
BOW_CLIPS = ['bow_draw', 'bow_half_draw', 'bow_loose']        # humanoids only
D = np.pi / 180

# ---------- math ----------
def rx(a): c, s = np.cos(a*D), np.sin(a*D); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a): c, s = np.cos(a*D), np.sin(a*D); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(a): c, s = np.cos(a*D), np.sin(a*D); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def E(p=0, y=0, r=0): return ry(y) @ rx(p) @ rz(r)
def nrm(a): a = np.asarray(a, float); return a / np.linalg.norm(a)
def lerp(a, b, t): return a + (b - a) * t
def sn(p): return np.sin(2*np.pi*p)
def K(t, *ks):
    """Smooth keyframes without overshoot: K(t, (time, value), ...). Values may be vectors."""
    ts = [k[0] for k in ks]; return PchipInterpolator(ts, np.array([k[1] for k in ks], float))(np.clip(t, ts[0], ts[-1]))
def Kf(t, *ks): return float(K(t, *ks))
def per(p, *ks):
    """Same, but periodic over phase 0..1. Do not key both 0 and 1."""
    ks = list(ks); ks = [(a-1, b) for a, b in ks] + ks + [(a+1, b) for a, b in ks]; return float(K(p % 1, *ks))
def minrot(a, b):
    a, b = nrm(a), nrm(b); v = np.cross(a, b); c = a @ b
    if c < -.9999: return ry(180)
    M = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + M + M @ M / (1+c)
def _frame(a, n): a = nrm(a); n = nrm(np.asarray(n) - a*(np.asarray(n) @ a)); return np.array([a, n, np.cross(a, n)]).T

# ---------- mesh ----------
class Mesh:
    """Author the x>=0 half; vertices with x==0 are the shared centreline. finish() mirrors, welds, orients, checks."""
    def __init__(s): s.V = []; s.F = []; s.W = []; s.cur = {}
    def w(s, **k): s.cur = k                                    # bone weights given to vertices made from here on
    def v(s, x, y, z): s.V.append((x, y, z)); s.W.append(dict(s.cur)); return len(s.V)-1
    def vs(s, pts): return [s.v(*p) for p in pts]
    def f(s, mat, *i): s.F.append((tuple(i), mat))
    def loft(s, a, b, mats, skip=()):
        """Join two open half rings (centreline to centreline) with one quad per strip."""
        for i in range(len(a)-1):
            if i not in skip: s.f(mats[i] if not isinstance(mats, str) else mats, a[i], a[i+1], b[i+1], b[i])
    def tube(s, q, rings, mats, ws, skip={}):
        """Extrude a closed boundary q through rings of the same length. skip={segment: {faces}} leaves holes to fill."""
        for j, (pts, m, w) in enumerate(zip(rings, mats, ws)):
            s.w(**w); n = s.vs(pts)
            for k in range(len(q)):
                if k not in skip.get(j, ()): s.f(m, q[k], q[(k+1) % len(q)], n[(k+1) % len(q)], n[k])
            q = n
        return q
    def spike(s, mat, tip, *q):
        """Replace the hole q with a cone to tip (claw, fang, fin). tip is a point or an existing vertex."""
        t = tip if isinstance(tip, int) else s.v(*tip)
        for k in range(len(q)): s.f(mat, q[k], q[(k+1) % len(q)], t)
    def inset(s, mat, rim, q, scale, push=(0, 0, 0)):
        """Eye, gill, badge: a smaller quad inside quad q, pushed out a little."""
        P = np.array([s.V[k] for k in q]); c = P.mean(0) + push
        e = [s.v(*(c + (p-c)*scale)) for p in P]
        for k in range(4): s.f(rim, q[k], q[(k+1) % 4], e[(k+1) % 4], e[k])
        s.f(mat, *e)
    def fan(s, q, r1, r2, tips, mat, tipmat, tipw):
        """Palm or foot: quad boundary q=[a,b,c,d] widens to rows r1 (a..d) and r2 (b..c) of 4 points, then 3 digits."""
        a, b, c, d = q; p, o2 = s.vs(r1), s.vs(r2)
        s.f(mat, a, b, o2[0], p[0]); s.f(mat, d, c, o2[3], p[3])
        for e, g, o in ((a, d, p), (b, c, o2)):
            s.f(mat, e, o[0], o[1]); s.f(mat, e, o[1], o[2], g); s.f(mat, g, o[2], o[3])
        for i, t in enumerate(tips):
            s.w(**tipw[i]); s.spike(tipmat, t, p[i], p[i+1], o2[i+1], o2[i])
    def finish(s, colors):
        n = len(s.V); mir = {}
        for i in range(n):
            x, y, z = s.V[i]; s.w(**{k.replace('_L', '_R'): w for k, w in s.W[i].items()}); mir[i] = i if x == 0 else s.v(-x, y, z)
        F = s.F + [(tuple(mir[i] for i in p), m) for p, m in s.F]; V = s.V = np.array(s.V)
        Ed = defaultdict(list)
        for k, (p, _) in enumerate(F):
            for a, b in zip(p, p[1:]+p[:1]): Ed[frozenset((a, b))].append((k, a, b))
        s.open_edges = [sorted(e) for e, l in Ed.items() if len(l) != 2]
        assert not s.open_edges, 'not watertight, bad edges: ' + str([[tuple(V[i]) for i in e] for e in s.open_edges[:6]])
        flip = {0: False}; st = [0]                             # make winding consistent, then outward
        while st:
            k = st.pop(); p = F[k][0]
            for a, b in zip(p, p[1:]+p[:1]):
                l = Ed[frozenset((a, b))]; me = [x for x in l if x[0] == k][0]
                for o in l:
                    if o[0] == k: continue
                    want = flip[k] ^ (o[1] == me[1])
                    if o[0] in flip: assert flip[o[0]] == want, 'inconsistent winding'
                    else: flip[o[0]] = want; st.append(o[0])
        assert len(flip) == len(F), 'mesh is in several pieces'
        F = [(p[::-1] if flip[k] else p, m) for k, (p, m) in enumerate(F)]
        tri = lambda F: [((p[0], p[i], p[i+1]), m) for p, m in F for i in range(1, len(p)-1)]
        T = tri(F)
        if sum(np.dot(V[a], np.cross(V[b], V[c])) for (a, b, c), _ in T) < 0: F = [(p[::-1], m) for p, m in F]; T = tri(F)
        s.F, s.T, s.C = F, T, colors
        missing = {m for _, m in F} - set(colors); assert not missing, f'no colour for {missing}'
        print(f'mesh: {len(T)} tris, {len(V)} verts, watertight, bbox {V.min(0).round(3)} {V.max(0).round(3)}')
        return s

# ---------- rig ----------
class Rig:
    """joints: [(name, parent, (x,y,z))]; give limbs once with _L, they are mirrored.
    Required: root, hips, chest, head and limbs upperarm/forearm/hand/fingers, thigh/shin/foot/toes.
    thigh, shin, foot and toes must share one x, and the arm must run straight along +X.
    'foot' runs ankle (or hock) -> ball of the foot, 'toes' starts at the ball."""
    def __init__(s, joints, jaw_bind=0):
        J = [j for j in joints if not j[0].endswith('_L')]; L = [j for j in joints if j[0].endswith('_L')]; m = lambda n: n[:-2]+'_R' if n.endswith('_L') else n
        J += L + [(m(n), m(p), (-x, y, z)) for n, p, (x, y, z) in L]
        s.N = [j[0] for j in J]; s.ID = {n: i for i, n in enumerate(s.N)}
        s.PA = [s.ID[j[1]] if j[1] else -1 for j in J]; s.B = np.array([j[2] for j in J], float)
        assert all(p < i for i, p in enumerate(s.PA)), 'list parents before children'
        s.OFF = np.array([s.B[i]-(s.B[s.PA[i]] if s.PA[i] >= 0 else 0) for i in range(len(J))])
        limb = ('upperarm', 'forearm', 'hand', 'fingers', 'thigh', 'shin', 'foot', 'toes', 'sickle')
        s.torso = [n for n in s.N if n not in ('root', 'jaw') and n[:-2] not in limb]
        s.jaw_bind = jaw_bind; b = s.at; s.stat = {}
        s.arm = [np.linalg.norm(b('forearm_L')-b('upperarm_L')), np.linalg.norm(b('hand_L')-b('forearm_L'))]
        s.leg = [np.linalg.norm(b('shin_L')-b('thigh_L')), np.linalg.norm(b('foot_L')-b('shin_L'))]
        assert np.ptp([b(k+'_L')[0] for k in ('thigh', 'shin', 'foot', 'toes')]) < 1e-9, 'leg joints must share one x'
    def at(s, n): return s.B[s.ID[n]]
    def bind(s, mesh):
        s.mesh = mesh; s.WM = np.zeros((len(mesh.V), len(s.N)))
        for i, w in enumerate(mesh.W):
            for k, x in w.items(): s.WM[i, s.ID[k]] = x
        assert np.allclose(s.WM.sum(1), 1), 'weights must sum to 1 at ' + str(mesh.V[abs(s.WM.sum(1)-1) > 1e-6][:4])
        return s
    def fk(s, L, hp):
        G = [None]*len(s.N); P = [None]*len(s.N)
        for i in range(len(s.N)):
            o = s.OFF[i] + (hp if i == s.ID['hips'] else 0)
            if s.PA[i] < 0: G[i], P[i] = L[i], o
            else: G[i] = G[s.PA[i]] @ L[i]; P[i] = P[s.PA[i]] + G[s.PA[i]] @ o
        return np.array(G), np.array(P)
    def skin(s, L, hp):
        G, P = s.fk(L, hp); return np.einsum('vj,jab,vjb->va', s.WM, G, s.mesh.V[:, None]-s.B[None]) + s.WM @ P
    def _bend(s, d, l, pole, k):
        r = np.linalg.norm(d); a, b = l; st = s.stat
        st[k] = max(st.get(k, 0), r/(a+b)); r = np.clip(r, abs(a-b)+.03, (a+b)*.999); u = nrm(d)
        x = (a*a-b*b+r*r)/(2*r); h = np.sqrt(max(0, a*a-x*x)); p = nrm(pole-u*(pole @ u)); return u*x+p*h, u*r
    def solve(s, P):
        """Pose dict -> local rotations + hips offset. Keys:
        hip (x,y,z) offset; any torso bone: euler; headw: head euler in world space (steady gaze); jaw: degrees open
        armL/armR: {u,f,h: directions for upper arm, forearm, hand in chest space, authored as the LEFT arm; curl}
                   or {wrist: world target, pole, h, curl} for hand IK
        legL/legR: {ball: world target of the toes joint, phi: foot pitch (+ heel up), tau: toe pitch, yaw, sick, pole}
        fkblend (w, {bone: rotation}, t_freeze): go limp; world (R, t): move the whole body"""
        L = [np.eye(3) for _ in s.N]; ID = s.ID; B = s.B; hp = np.array(P.get('hip', (0, 0, 0)), float); S = np.diag([-1., 1, 1])
        for k in s.torso: L[ID[k]] = E(*P.get(k, ()))
        if 'headw' in P: G, _ = s.fk(L, hp); L[ID['head']] = G[s.PA[ID['head']]].T @ E(*P['headw'])
        if 'jaw' in ID: L[ID['jaw']] = rx(P.get('jaw', 4)-s.jaw_bind)
        G, Q = s.fk(L, hp); X = np.array([1., 0, 0])
        for sd in 'LR':
            m = np.eye(3) if sd == 'L' else S; g = lambda n: ID[f'{n}_{sd}']; a = P['arm'+sd]
            if 'wrist' in a:
                CT = m @ G[ID['chest']].T; kn, e = s._bend(CT @ (np.array(a['wrist'])-Q[g('upperarm')]), s.arm, np.array(a['pole'], float), 'arm_reach')
                du, df, dh = kn, e-kn, CT @ (m @ np.array(a['h'], float) if a.get('mirror_h') else np.array(a['h'], float))
            else: du, df, dh = a['u'], a['f'], a['h']
            U = minrot(X, du); Fo = minrot(U @ X, df) @ U; H = minrot(Fo @ X, dh) @ Fo
            for n, M in (('upperarm', U), ('forearm', U.T @ Fo), ('hand', Fo.T @ H), ('fingers', rz(-a.get('curl', 25)))): L[g(n)] = m @ M @ m
            l = P['leg'+sd]; ft = l['R'] if 'R' in l else E(l.get('phi', 0), l.get('yaw', 0)); hock = np.array(l['ball'])-ft @ (B[g('toes')]-B[g('foot')])
            GH = G[ID['hips']]; b1 = B[g('shin')]-B[g('thigh')]; b2 = B[g('foot')]-B[g('shin')]
            kn, e = s._bend(GH.T @ (hock-Q[g('thigh')]), s.leg, np.array(l.get('pole', (0, 0, 1.))), 'leg_reach')
            n = nrm(np.cross(e, kn)); n = n if n[0] > 0 else -n
            T1 = _frame(kn, n) @ _frame(b1, X).T; T2 = _frame(e-kn, n) @ _frame(b2, X).T
            L[g('thigh')] = T1; L[g('shin')] = T1.T @ T2; L[g('foot')] = (GH @ T2).T @ ft
            L[g('toes')] = rx(l.get('tau', 0)) if 'R' in l else ft.T @ E(l.get('tau', 0), l.get('yaw', 0))
            if f'sickle_{sd}' in ID: L[g('sickle')] = rx(l.get('sick', 0))
        if 'fkblend' in P:                                      # freeze the solved legs, then ease to limp
            w, Lb, tf = P['fkblend']
            for k, M in Lb.items():
                i = ID[k]; L[i] = (s._frozen[i] if w > 0 else L[i])
                L[i] = L[i] @ Ro.from_rotvec(w*Ro.from_matrix(L[i].T @ M).as_rotvec()).as_matrix()
        if 'world' in P: M, t = P['world']; h = s.at('hips')+hp; L[ID['hips']] = M @ L[ID['hips']]; hp = M @ h+t-s.at('hips')
        return L, hp

# ---------- pictures ----------
def draw(mesh, X, yaw=-35, pit=15, w=240, h=240, span=2.4, cy=.9, wire=False, floor=True):
    from PIL import Image, ImageDraw
    sc = min(w, h)/span*2; im = Image.new('RGB', (w*2, h*2), (236, 234, 228)); d = ImageDraw.Draw(im); M = rx(pit) @ ry(yaw); Q = (X-[0, cy, 0]) @ M.T
    pj = lambda q: (w+q[0]*sc, h-q[1]*sc); s = [pj(q) for q in Q]; L = nrm((.45, .75, .5))
    if floor: d.polygon([pj(M @ np.array([a, -cy, b])) for a, b in ((-.7, -1.1), (.7, -1.1), (.7, 1.1), (-.7, 1.1))], fill=(220, 215, 204))
    for (i, j, k), m in sorted(mesh.T, key=lambda t: Q[list(t[0]), 2].mean()):
        n = np.cross(Q[j]-Q[i], Q[k]-Q[i])
        if n[2] <= 0: continue
        c = tuple(int(min(255, x*255*(.5+.65*max(0, nrm(n) @ L)))) for x in mesh.C[m]); d.polygon([s[i], s[j], s[k]], fill=c, outline=(40, 40, 40) if wire else None)
    return im.resize((w, h), Image.LANCZOS)
