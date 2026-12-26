#!/usr/bin/env python3
"""The land shark's skateboard, and everything he does on it. Build-time only.

  python3 gf/tools/skater.py gf/art/tigershark_rigged.glb gf/art/skateboard.glb gf/art/tigershark_skater_rigged.glb [sheet.png]

In: the tiger shark as he came: a mesh, 25 joints, 17 clips. Out: his board; and the shark again with one joint more (`board`, which turns and moves), the board in the same
skin, and 16 clips behind his own: skate_idle push cruise tuck ollie kickflip charge bite claw strike clap whirl roar powerslide low, and swim. In his own 17 the board is
on his back; when he falls it rolls away. Needs numpy and scipy (and Pillow for the sheet). The poses are the kit's (lowpoly_kit.py)."""
import json, os, struct, sys
import numpy as np
from scipy.spatial.transform import Rotation as Ro
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lowpoly_kit import *

def load(path):
    d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; g = json.loads(d[20:20+n]); b = d[28+n:]
    FMT = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; NC = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
    def acc(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0)+a.get('byteOffset', 0); c = NC[a['type']]
        return np.frombuffer(b, FMT[a['componentType']], a['count']*c, o).reshape(a['count'], c)
    J = g['skins'][0]['joints']; name = [g['nodes'][j]['name'] for j in J]; par = {}
    for i, x in enumerate(g['nodes']):
        for c in x.get('children', []): par[g['nodes'][c]['name']] = x['name']
    pos = {}
    for j, k in zip(J, name): t = np.array(g['nodes'][j].get('translation', [0, 0, 0])); pos[k] = t+(pos[par[k]] if k in par and par[k] in pos else 0)
    M = Mesh(); ids = {}; M.V = []; M.W = []; M.T = []; M.C = {}
    srgb = lambda c: 12.92*c if c <= .0031308 else 1.055*c**(1/2.4)-.055
    for p in g['meshes'][0]['primitives']:
        A = p['attributes']; P, Q, W = acc(A['POSITION']), acc(A['JOINTS_0']), acc(A['WEIGHTS_0']); mat = g['materials'][p['material']]; M.C[mat['name']] = tuple(srgb(c) for c in mat['pbrMetallicRoughness']['baseColorFactor'][:3]); ix = []
        for v, q, w in zip(P, Q, W):
            key = tuple(np.round(v, 5))
            if key not in ids: ids[key] = len(M.V); M.V.append(v.astype(float)); M.W.append({name[a]: float(x) for a, x in zip(q, w) if x > 1e-4})
            ix.append(ids[key])
        M.T += [((ix[k], ix[k+1], ix[k+2]), mat['name']) for k in range(0, len(ix), 3)]
    M.V = np.array(M.V); M.F = [(t, m) for t, m in M.T]
    for w in M.W:
        s = sum(w.values())
        for k in w: w[k] /= s
    joints = [(k, par.get(k) if par.get(k) in pos else None, tuple(np.round(pos[k], 6))) for k in name if not k.endswith('_R')]
    rig = Rig(joints).bind(M); assert rig.N == name, 'joint order'
    clips = {}
    for a in g['animations']:
        S = a['samplers']; fr = None; Rm = {}; T = None
        for c in a['channels']:
            nd = g['nodes'][c['target']['node']]['name']; v = acc(S[c['sampler']]['output'])
            if c['target']['path'] == 'rotation': Rm[nd] = Ro.from_quat(v).as_matrix()
            else: T = v-np.array(g['nodes'][c['target']['node']]['translation'])
        n = len(T); clips[a['name']] = dict(frames=[([Rm[k][i] if k in Rm else np.eye(3) for k in name], T[i]) for i in range(n)], extras=a['extras'], T=(n-1)/FPS)
    return rig, clips, g

# ---- the board ---------------------------------------------------------------------------------------------------------------------------------------
# 106 cm by 30, wheels on y = 0, its nose towards +z. Its joint is where it touches the ground, in the middle
BIG = 1.15
DECK = .105*BIG                                                 # the top of it
KICK = [tuple(v*BIG for v in k) for k in [(-.46, .070, .064), (-.395, .112, .034), (-.29, .130, 0), (.29, .130, 0), (.40, .110, .042), (.465, .064, .076)]]      # z, half as wide, how much higher
def deck_y(z): return DECK+float(np.interp(z, [k[0] for k in KICK], [k[2] for k in KICK]))
def board_mesh():
    V, T = [], []
    def box(x0, x1, y0, y1, z0, z1, m, top=1.):
        n = len(V); cx, cz = (x0+x1)/2, (z0+z1)/2
        for y, k in ((y0, 1.), (y1, top)): V.extend([(cx+(x-cx)*k, y, cz+(z-cz)*k) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))])
        for q in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)): a, b, c, d = (n+i for i in q); T.extend([((a, b, c), m), ((a, c, d), m)])
    n = len(V)
    for z, w, up in KICK: V.extend([(-w, DECK+up, z), (w, DECK+up, z), (w*.96, DECK+up-.018*BIG, z), (-w*.96, DECK+up-.018*BIG, z)])
    def quad(a, b, c, d, m): T.extend([((a, b, c), m), ((a, c, d), m)])
    for k in range(5):
        a, b = n+4*k, n+4*k+4; quad(a, b, b+1, a+1, 'grip'); quad(a+1, b+1, b+2, a+2, 'maple'); quad(a+3, a+2, b+2, b+3, 'paint'); quad(a+3, b+3, b, a, 'maple')
    quad(n, n+1, n+2, n+3, 'maple'); e = n+20; quad(e, e+3, e+2, e+1, 'maple')
    # teeth, painted on the underside: two rows, from the nose to the front truck and from the tail to the back one
    for s in (1, -1):
        for k in range(4):
            for side in (1, -1):
                z0, z1 = s*BIG*(.455-.055*k), s*BIG*(.455-.055*(k+1)); zm = (z0+z1)/2; w = lambda z: float(np.interp(z, [q[0] for q in KICK], [q[1] for q in KICK]))*.94; y = lambda z: deck_y(z)-.0205*BIG
                p = [(side*w(z0), y(z0), z0), (side*w(z1), y(z1), z1), (side*.030*BIG, y(zm), zm)]; i = len(V); V.extend(p); t = (i, i+1, i+2); T.append((t if side*s > 0 else t[::-1], 'fang'))
    n = len(V)
    for z in (-.265, .265):
        box(-.036, .036, .062, .088, z-.045, z+.045, 'truck', .9); box(-.098, .098, .038, .058, z-.014, z+.014, 'truck')
        for x in (-.118, .118):                                 # a wheel: six sides
            i = len(V)
            for sx in (-.020, .020): V.extend([(x+sx, .042+.042*np.cos(a*np.pi/3), z+.042*np.sin(a*np.pi/3)) for a in range(6)])
            for a in range(6): b = (a+1) % 6; T.extend([((i+a, i+6+a, i+6+b), 'wheel'), ((i+a, i+6+b, i+b), 'wheel')])
            for a in (1, 2, 3, 4): T.extend([((i, i+a, i+a+1), 'hub'), ((i+6, i+6+a+1, i+6+a), 'hub')])
    V = np.array(V); V[n:] *= BIG; return V, T
COL = dict(grip=(.16, .17, .21), maple=(.80, .60, .38), paint=(.72, .17, .13), fang=(.97, .95, .88), truck=(.66, .68, .72), wheel=(.95, .60, .17), hub=(.93, .90, .82))
BV, BT = board_mesh()

class Skater:
    """The kit's rig with the board as a joint of its own at the end, child of root, that turns and moves."""
    def __init__(s, rig):
        s.r = rig; s.N = rig.N+['board']; s.ID = {n: i for i, n in enumerate(s.N)}; s.PA = rig.PA+[0]; s.REST = np.array([.62, 0, 0]); s.B = np.vstack([rig.B, s.REST]); s.OFF = np.vstack([rig.OFF, s.REST])
        n = len(rig.mesh.V); s.V = np.vstack([rig.mesh.V, BV+s.REST]); s.T = rig.mesh.T+[(tuple(i+n for i in t), m) for t, m in BT]; s.C = dict(rig.mesh.C, **COL); s.WM = np.zeros((len(s.V), len(s.N))); s.WM[:n, :-1] = rig.WM; s.WM[n:, -1] = 1; s.nb = n
    def skin(s, f):
        L, hp, (R, t) = f; X = s.r.skin(L, hp); return np.vstack([X, BV @ R.T+t])
class M2:                                                       # what the kit's draw() asks of a mesh
    def __init__(s, sk): s.T, s.C = sk.T, sk.C

def onto(R, t, x, z, up=0.): return R @ np.array([x, deck_y(z)+up, z])+t      # a point of the deck, in the world
def tilt(yaw=0, pitch=0, roll=0, at=(0, 0, 0), t=(0, 0, 0)):
    """The board turned about a point of itself that stays where it is; pitch: nose up."""
    R = E(-pitch, yaw, roll); at = np.array(at, float); return R, at-R @ at+np.array(t, float)
BACK = (0, 0, -.265*BIG)                      # where the wheels stand

def make(rig):
    S = Skater(rig); k_ = Kf; SOLE = .030; out = {}
    REST = dict(u=(.34, -.93, -.06), f=(.12, -.93, .30), h=(0, -.95, .22), curl=22)
    def arm(t, *ks): return {k: (K(t, *[(a, d.get(k, REST[k])) for a, d in ks]) if k != 'curl' else Kf(t, *[(a, d.get(k, REST['curl'])) for a, d in ks])) for k in ('u', 'f', 'h', 'curl')}
    def foot(B, x, z, yaw, lift=0., heel=0., pole=(0, 0, 1.)):
        """A foot on the deck at (x, z) of it, turned so far to the board; heel: its heel off it, degrees"""
        R, t = B; Rf = R @ ry(yaw) @ rx(heel); return dict(ball=onto(R, t, x, z, SOLE+lift), R=Rf, tau=-heel*.9, pole=pole)
    def ground(x, z, yaw, phi=0., lift=0.): return dict(ball=(x, SOLE+lift+.05*max(0, phi)/45, z), R=ry(yaw) @ rx(phi), tau=-min(phi, 26)*.9, pole=(0, 0, 1.))
    def pose(B, side=-66, low=0., back=0., over=0., lean=0., twist=30., roll=0., pitch=0., fl=None, fr=None, **k):
        """Standing on it: side, how far his hips are turned across it; low, how far down in the knees; back and over, where his weight is; lean, his chest forward; twist, his shoulders turned to where he goes"""
        R, t = B; c = onto(R, t, 0, 0)
        d = dict(hip=(c[0]+over, c[1]+.785-low-.95, c[2]-.015+back), hips=(pitch, side, roll), spine=(6+lean*.5, twist*.45, 0), chest=(6+lean*.5, twist*.55, 0), neck=(-4-lean*.35, -(side+twist)*.35, 0), headw=(5, 0, 0), jaw=4,
                 armL=dict(REST, u=(.62, -.72, .12), f=(.40, -.62, .55), h=(.1, -.5, .8)), armR=dict(REST, u=(.66, -.70, -.10), f=(.40, -.66, .50), h=(.1, -.5, .8)), tail1=(-6, 0, 0), tail2=(-4, 0, 0),
                 legL=fl or foot(B, -.01, .265, -56), legR=fr or foot(B, .01, -.275, -76))
        d.update(k); d['B'] = B; return d
    def clip(name, T, loop, note, speed=0.):
        def d(fn):
            m = round(T*FPS); fr = []
            for i in range(m+1):
                P = fn(0. if loop and i == m else i*T/m); B = P.pop('B'); L, hp = rig.solve(P); fr.append((L, hp, B))
            out[name] = dict(frames=fr, T=T, loop=loop, extras=dict(loop=loop, speed_mps=speed, note=note)); return fn
        return d
    sw = lambda p, a=8., lag=.0: dict(tail1=(-6, a*sn(p-lag), 0), tail2=(-4, 1.5*a*sn(p-.12-lag), 0))

    @clip('skate_idle', 3.0, True, 'stands on his board, rocking it a little from edge to edge')
    def _(t):
        p = t/3; b = sn(2*p); w = sn(p); B = tilt(roll=2.4*w); a = dict(REST, u=(.40, -.90, .06), f=(.20, -.86, .40), h=(0, -.7, .6), curl=20+4*b)
        return pose(B, side=-62, low=.03+.010*b, over=.016*w, lean=1.5*b, twist=26, roll=-1.5*w, headw=(5-b, 10*k_(t, (0, 0), (.7, 0), (1.05, 1), (1.7, 1), (2.1, 0), (3, 0)), 0), jaw=4+2*b, armL=a, armR=dict(a, u=(.44, -.88, -.10)), **sw(p, 9))

    @clip('skate_push', .92, True, 'one foot pushes; contact from 0.32 to 0.62 s', 2.6)
    def _(t):
        p = t/.92; B = tilt(roll=1.5*sn(p)); x0, x1 = -.235, -.235
        # his back foot: off the deck, down beside the front wheels, back along the ground, up and on again
        z = per(p, (0, -.10), (.14, .10), (.35, .24), (.50, -.12), (.67, -.50), (.80, -.42), (.92, -.22)); y = per(p, (0, .15), (.14, .12), (.33, .0), (.50, 0), (.66, .02), (.80, .13), (.92, .18)); x = per(p, (0, -.12), (.14, -.20), (.35, x0), (.67, x1), (.92, -.12)); ph = per(p, (0, 20), (.16, -6), (.35, 0), (.52, 10), (.67, 46), (.80, 40), (.92, 26))
        go = per(p, (0, 0), (.33, .4), (.55, 1), (.75, .6)); c = np.cos(2*np.pi*(p-.33))
        return pose(B, side=-30-6*c, low=.05+.035*c, back=.05+.03*go, over=-.02, lean=16+4*go, twist=16, fl=foot(B, .0, .17, -24), fr=ground(x, z, -12, ph, y), headw=(6, 0, 0), jaw=8,
                    armL=dict(REST, u=(.50, -.78, -.40*c), f=(.25, -.55, .75), h=(0, -.3, .9)), armR=dict(REST, u=(.50, -.78, .48*c), f=(.25, -.55, .75), h=(0, -.3, .9)), **sw(p, 10, .1))

    @clip('skate_cruise', 2.2, True, 'rolls along, carving from side to side; any speed will do', 3.0)
    def _(t):
        p = t/2.2; w = sn(p); q = sn(p-.10); B = tilt(yaw=5*q, roll=8*w)
        return pose(B, side=-66+3*q, low=.10-.018*np.cos(4*np.pi*p), over=.050*w, lean=9, twist=34+5*q, roll=-4*w, headw=(6, 0, -4*w), jaw=7, armL=dict(REST, u=(.74, -.56-.10*w, .22), f=(.52, -.40, .66), h=(.2, -.25, .9), curl=16), armR=dict(REST, u=(.78, -.52+.12*w, -.20), f=(.62, -.52, .40), h=(.3, -.4, .8), curl=16), **sw(p, 13, .15))

    @clip('skate_tuck', .8, True, 'low and fast, arms back; any speed will do', 4.6)
    def _(t):
        p = t/.8; b = sn(2*p); B = tilt(roll=1.6*sn(p))
        return pose(B, side=-58, low=.235+.012*b, back=.03, lean=34, twist=24, headw=(4, 0, 0), jaw=13+3*b, armL=dict(REST, u=(.30, -.55, -.80), f=(.16, -.42, -.88), h=(.1, -.3, -.9), curl=30), armR=dict(REST, u=(.36, -.50, -.80), f=(.20, -.40, -.88), h=(.1, -.3, -.9), curl=30), tail1=(10+2*b, 5*sn(p), 0), tail2=(4, 8*sn(p-.1), 0))

    @clip('skate_ollie', 1.2, False, 'crouch, pop at 0.22 s, level at 0.50, legs out for the ground from 0.75, down at 0.95; no height in it')
    def _(t):
        k = lambda *a: k_(t, *a); pit = k((0, 0), (.16, 0), (.27, 34), (.38, 16), (.52, -3), (.75, -2), (.95, 0), (1.2, 0)); rise = k((0, 0), (.18, 0), (.30, .06), (.50, .17), (.75, .05), (.95, 0), (1.2, 0)); B = tilt(pitch=pit, at=(0, .05, -.34), t=(0, rise, 0)); u = k((0, 0), (.18, 0), (.34, 1), (.56, 1), (.92, 0), (1.2, 0))
        A = lambda s: arm(t, (0, dict(u=(.55, -.80, .1))), (.16, dict(u=(.40, -.72, -.45), f=(.2, -.8, .2))), (.38, dict(u=(.88, .34, .22 if s else -.12), f=(.72, .50, .45), h=(.4, .5, .7), curl=4)), (.75, dict(u=(.90, -.05, .1), f=(.72, -.12, .6), h=(.5, -.2, .8), curl=8)), (.98, dict(u=(.62, -.70, .15), f=(.42, -.5, .6))), (1.2, dict(u=(.55, -.80, .1))))
        low = k((0, .03), (.16, .22), (.26, .02), (.38, .10), (.52, .20), (.75, .04), (.95, .10), (1.03, .21), (1.2, .03)); P = pose(B, side=-64, low=low, back=k((0, 0), (.26, -.03), (.5, .02), (1.2, 0)), lean=k((0, 6), (.16, 26), (.30, 4), (.50, 20), (.95, 14), (1.03, 24), (1.2, 6)), twist=28, headw=(k((0, 5), (.3, -6), (.75, 14), (1.2, 5)), 0, 0), jaw=4+14*u, armL=A(1), armR=A(0), tail1=(k((0, -6), (.14, 12), (.30, 6), (.6, 14), (1.0, 14), (1.2, -6)), 0, 0), tail2=(k((0, -4), (.14, 14), (.3, -4), (.7, 8), (1.2, -4)), 0, 0)); return P

    @clip('skate_kickflip', .8, False, 'the board goes once round its long axis under him, from 0.12 to 0.56 s; no height in it')
    def _(t):
        k = lambda *a: k_(t, *a); r = 360*k((0, 0), (.12, 0), (.34, .5), (.56, 1), (.8, 1)); u = k((0, 0), (.13, .72), (.34, 1), (.52, .74), (.66, 0), (.8, 0)); c = np.array([0, .07, 0]); R = E(-6*u, 0, r); B = (R, c-R @ c+np.array([0, .20*u, 0])); flat = tilt(t=(0, .20*u, 0))
        P = pose(flat, side=-62, low=.06+.14*u, lean=10+12*u, twist=28, headw=(12, 0, 0), jaw=4+16*u, fl=foot(flat, -.03, .265, -50, lift=.17*u, heel=18*u), fr=foot(flat, .03, -.275, -78, lift=.14*u, heel=12*u), armL=dict(REST, u=(.92, -.10+.35*u, .1), f=(.74, .1, .6), h=(.4, .2, .8), curl=6), armR=dict(REST, u=(.92, -.10+.30*u, -.12), f=(.78, .1, .5), h=(.4, .2, .8), curl=6), tail1=(-6+18*u, 0, 0)); P['B'] = B; return P

    @clip('skate_charge', .4, True, 'all the way down over the nose, jaws open', 9.0)
    def _(t):
        p = t/.4; b = sn(p); B = tilt(pitch=-2)
        return pose(B, side=-40, low=.24+.01*b, back=.13, lean=40, twist=16, headw=(-2, 0, 0), jaw=44+4*b, armL=dict(REST, u=(.62, -.18, .76), f=(.10, -.05, .99), h=(0, .15, .98), curl=-8), armR=dict(REST, u=(.70, .10, -.70), f=(.62, .38, -.68), h=(.5, .5, -.6), curl=-8), fr=foot(B, .01, -.30, -66, heel=22), tail1=(16+2*b, 0, 0), tail2=(10, 4*b, 0))

    @clip('skate_bite', .72, False, 'auto-attack: jaws, contact 0.26 s')
    def _(t):
        k = lambda *a: k_(t, *a); u = k((0, 0), (.12, -.6), (.26, 1), (.38, .9), (.72, 0)); B = tilt(pitch=-2*max(0, u)); sh = k((.26, 0), (.32, 1), (.38, -.7), (.44, .3), (.50, 0))
        return pose(B, side=-62+22*max(0, u), low=.05+.06*abs(u), back=.12*u, lean=8+26*u, twist=26+18*u, headw=(5-14*min(0, u)+4*max(0, u), 12*sh, 6*sh), jaw=k((0, 4), (.13, 34), (.22, 48), (.265, 0), (.42, 0), (.72, 4)), armL=arm(t, (0, dict(u=(.62, -.72, .12), f=(.40, -.62, .55))), (.26, dict(u=(.74, -.50, -.40), f=(.5, -.62, -.2), curl=-6)), (.72, dict(u=(.62, -.72, .12), f=(.40, -.62, .55)))), armR=arm(t, (0, dict(u=(.66, -.70, -.10), f=(.40, -.66, .50))), (.26, dict(u=(.80, -.40, -.44), f=(.6, -.5, -.3), curl=-6)), (.72, dict(u=(.66, -.70, -.10), f=(.40, -.66, .50)))), tail1=(-6+18*u, 0, 0), tail2=(-4+10*u, 0, 0))

    @clip('skate_claw', .78, False, 'auto-attack: the back hand comes round, contact 0.30 s')
    def _(t):
        k = lambda *a: k_(t, *a); yw = k((0, 0), (.15, -20), (.30, 46), (.40, 50), (.78, 0)); B = tilt(roll=k((0, 0), (.15, -4), (.31, 5), (.78, 0)))
        return pose(B, side=-62+yw*.35, low=.05+.05*k((0, 0), (.30, 1), (.78, 0)), back=.05*k((0, 0), (.30, 1), (.78, 0)), lean=8+12*k((0, 0), (.15, -.6), (.30, 1), (.78, 0)), twist=26+yw*.7, headw=(5, 0, 0), jaw=k((0, 4), (.18, 30), (.4, 26), (.78, 4)), armR=arm(t, (0, dict(u=(.66, -.70, -.10), f=(.40, -.66, .50))), (.075, dict(u=(.92, -.10, -.20), f=(.72, .10, .55), curl=0)), (.155, dict(u=(.80, .52, -.30), f=(.30, .86, .30), h=(.1, .6, .8), curl=-15)), (.235, dict(u=(.62, .12, .76), f=(.15, .15, 1), h=(0, .1, 1), curl=-12)), (.30, dict(u=(.12, -.40, .88), f=(-.55, -.50, .64), h=(-.75, -.6, .3), curl=40)), (.44, dict(u=(.25, -.72, .45), f=(-.4, -.7, .55), curl=35)), (.78, dict(u=(.66, -.70, -.10), f=(.40, -.66, .50)))), armL=arm(t, (0, dict(u=(.62, -.72, .12), f=(.40, -.62, .55))), (.30, dict(u=(.84, -.30, -.42), f=(.7, -.3, .1))), (.78, dict(u=(.62, -.72, .12), f=(.40, -.62, .55)))), **sw(0, 0))

    @clip('skate_strike', 1.1, False, 'Mortal Strike: up on the tail, both hands and the jaws, down on him; contact 0.42 s')
    def _(t):
        k = lambda *a: k_(t, *a); u = k((0, 0), (.23, 1), (.29, .9), (.42, 0), (1.1, 0)); d = k((0, 0), (.26, 0), (.42, 1), (.64, 1), (1.1, 0)); B = tilt(pitch=26*u, at=BACK); up = dict(u=(.52, .84, .05), f=(.10, .98, -.10), h=(0, .9, .4), curl=-18); mid = dict(u=(.50, .25, .82), f=(.10, .30, .95), h=(0, .1, 1), curl=-14); hit = dict(u=(.22, -.62, .75), f=(-.12, -.70, .70), h=(-.1, -.95, .3), curl=36); r = dict(u=(.62, -.72, .12), f=(.40, -.62, .55)); A = arm(t, (0, r), (.11, dict(u=(.80, -.1, .3), f=(.4, .5, .7), curl=0)), (.23, up), (.27, up), (.35, mid), (.42, hit), (.64, hit), (1.1, r))
        return pose(B, side=-62+30*max(u, d), low=.04+.17*d, back=-.05*u+.15*d, lean=8-16*u+38*d, twist=26+22*max(u, d), headw=(5-20*u+10*d, 0, 0), jaw=k((0, 4), (.20, 46), (.37, 50), (.435, 0), (.62, 0), (1.1, 4)), armL=A, armR=A, fr=foot(B, .01, -.285, -76+20*max(u, d)), tail1=(-6-6*u+22*d, 0, 0), tail2=(-4+6*u+10*d, 0, 0))

    @clip('skate_clap', 1.1, False, 'Thunderclap: the nose goes up, his hands go up, and all of it comes down; contact 0.42 s')
    def _(t):
        k = lambda *a: k_(t, *a); u = k((0, 0), (.23, 1), (.30, .9), (.42, 0), (1.1, 0)); d = k((0, 0), (.28, 0), (.42, 1), (.62, .9), (1.1, 0)); b = k((.42, 0), (.48, 1), (.56, 0), (.62, .4), (.70, 0)); B = tilt(pitch=33*u+3*b, at=BACK, t=(0, .02*b, 0)); r = dict(u=(.62, -.72, .12), f=(.40, -.62, .55)); A = arm(t, (0, r), (.11, dict(u=(.90, -.1, .1), f=(.7, .5, .3), curl=0)), (.23, dict(u=(.70, .70, .05), f=(.10, .98, .05), h=(-.2, .9, .1), curl=10)), (.28, dict(u=(.70, .66, .12), f=(.08, .96, .15), h=(-.2, .9, .1), curl=10)), (.355, dict(u=(.55, .10, .80), f=(-.10, .10, .98), h=(-.3, 0, .9), curl=20)), (.42, dict(u=(.28, -.72, .62), f=(-.42, -.80, .42), h=(-.6, -.7, .3), curl=30)), (.64, dict(u=(.28, -.72, .62), f=(-.42, -.80, .42), h=(-.6, -.7, .3), curl=30)), (1.1, r))
        return pose(B, side=-62+18*max(u, d), low=.03+.26*d-.02*u, back=-.06*u+.08*d, lean=8-14*u+34*d, twist=26+14*max(u, d), headw=(5-16*u+8*d, 0, 0), jaw=k((0, 4), (.20, 30), (.42, 38), (.7, 20), (1.1, 4)), armL=A, armR=A, tail1=(-6-6*u+26*d, 0, 0), tail2=(-4+6*u+12*d, 0, 0))

    @clip('skate_whirl', .343, True, 'Whirlwind: once round on the back wheels, nose up, eight of these are the 2,742 ms of it; the turn is in the clip')
    def _(t):
        p = t/.343; a = -360*p; R0 = ry(a); B0 = tilt(pitch=25, at=BACK); b = sn(2*p)
        P = pose(B0, side=-70, low=.12+.008*b, back=.02, lean=-2, twist=6, neck=(-6, 10, 0), headw=None, jaw=40, armL=dict(u=(.98, .16, .10), f=(.98, .10, .16), h=(.95, 0, .3), curl=-10), armR=dict(u=(.98, .22, -.05), f=(.98, .16, .10), h=(.95, .05, .3), curl=-10), tail1=(-14, 24, 0), tail2=(-6, 22, 0)); P.pop('headw'); P['head'] = (0, 34, 0)
        c = np.array(BACK, float); mv = c-R0 @ c; P['world'] = (R0, mv-0*c); R, tt = B0; P['B'] = (R0 @ R, R0 @ tt+mv); return P

    @clip('skate_roar', 1.1, False, 'Berserk: his head goes back and his arms out')
    def _(t):
        k = lambda *a: k_(t, *a); u = k((0, 0), (.14, -.4), (.34, 1), (.72, 1), (1.1, 0)); sh = np.sin(t*2*np.pi*9)*k((.28, 0), (.36, 1), (.7, .8), (.82, 0)); B = tilt(roll=2.5*sh, pitch=5*max(0, u), at=BACK); r = dict(u=(.62, -.72, .12), f=(.40, -.62, .55)); A = arm(t, (0, r), (.16, dict(u=(.35, -.6, .7), f=(-.4, -.1, .9), curl=50)), (.36, dict(u=(.95, .08, -.30), f=(.70, .64, .30), h=(.3, .8, .5), curl=-16)), (.72, dict(u=(.95, .12, -.30), f=(.70, .66, .28), h=(.3, .8, .5), curl=-16)), (1.1, r))
        return pose(B, side=-52, low=.04+.08*max(0, u)-.12*min(0, u), lean=6-22*u, twist=30+4*sh, headw=(5-44*max(0, u)-10*min(0, u), 5*sh, 3*sh), jaw=k((0, 4), (.2, 10), (.36, 56), (.72, 54), (1.1, 4)), armL=A, armR=A, tail1=(-6-4*u, 6*sh, 0), tail2=(-4+4*u, 9*sh, 0))

    @clip('skate_powerslide', .6, True, 'the board across the way he goes, a hand on the ground', 4.0)
    def _(t):
        p = t/.6; b = sn(2*p); B = tilt(yaw=72, roll=-9+1.2*b)
        return pose(B, side=4, low=.33+.008*b, over=0., back=-.20, lean=30, twist=-10, roll=0, headw=(8, 0, 0), jaw=24, fl=foot(B, .02, .265, -62), fr=foot(B, .02, -.265, -80), armL=dict(REST, u=(.80, -.10, .52), f=(.60, .05, .80), h=(.2, .1, .9), curl=2), armR=dict(REST, u=(.62, -.62, -.48), f=(.42, -.86, -.30), h=(.2, -.95, -.1), curl=-4), tail1=(6+2*b, 8, 0), tail2=(4, 10+3*b, 0))

    @clip('skate_low', 2.4, True, 'down on his board, a hand on its nose')
    def _(t):
        p = t/2.4; b = sn(p); B = tilt()
        return pose(B, side=-54, low=.36+.006*b, back=.03, lean=30, twist=28, headw=(4-b, 14*sn(p), 0), jaw=8+3*b, fr=foot(B, .01, -.265, -66, heel=26), armL=dict(REST, u=(.44, -.80, .42), f=(.10, -.92, .36), h=(0, -.7, .7), curl=6), armR=dict(REST, u=(.62, -.60, .10), f=(.10, -.40, .90), h=(0, -.3, .9), curl=14), tail1=(6, 6*b, 0), tail2=(2, 8*sn(p-.1), 0))

    @clip('swim', 1.0, True, 'a shark in the water, his board on his back', 1.6)
    def _(t):
        p = t; w = sn(p); f = lambda q: 12*sn(q); fin = lambda q: dict(u=(.82, -.55, -.06+.05*sn(q)), f=(.70, -.70, -.10+.06*sn(q)), h=(.55, -.83, 0), curl=2)
        P = dict(hip=(0, -.25, 0), hips=(76, 9*sn(p+.05), 0), spine=(-4, -7*sn(p-.05), 0), chest=(-6, -7*sn(p-.12), 0), neck=(-22, 5*w, 0), head=(-28, 4*w, 0), jaw=8, tail1=(-32, 20*sn(p-.15), 0), tail2=(-8, 30*sn(p-.3), 0), armL=fin(p), armR=fin(p+.5))
        foot2 = lambda x, q: dict(ball=(x, .60+.045*sn(q), -.93), R=rx(156+f(q)), tau=6, pole=(0, 0, 1.)); P['legL'] = foot2(.09, p); P['legR'] = foot2(-.09, p+.5); P['B'] = None; return P
    # what he came with: the board on his back, across it and beside the fin; when he falls it rolls away from under him
    ch = rig.ID['chest']
    def strapped(L, hp):
        G, X = rig.fk(L, hp); R = G[ch] @ rz(-32) @ rx(-90) @ rz(180); return R, X[ch]+G[ch] @ np.array([-.02, .02, -.205])-R @ np.array([0, DECK, 0])
    def rolls_away(t):
        """Out from under his feet and away behind him, a wobble, slower and slower"""
        return tilt(yaw=-38*k_(t, (0, 0), (.2, 0), (1.2, 1), (2.6, 1)), roll=6*np.sin(9*t)*k_(t, (0, 0), (.25, 1), (1.2, 0), (2.6, 0)), t=(.85*k_(t, (0, 0), (.2, .02), (1.3, .8), (2.6, 1)), 0, -2.1*k_(t, (0, 0), (.15, .03), (.8, .62), (1.6, .9), (2.6, 1))))
    return S, out, strapped, rolls_away

# ---- out -----------------------------------------------------------------------------------------------------------------------------------------------
lin = lambda c: [x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
class Glb:
    def __init__(s): s.buf = bytearray(); s.bv = []; s.ac = []
    def add(s, A, typ, ct, target=None, mm=False):
        while len(s.buf) % 4: s.buf.append(0)
        b = dict(buffer=0, byteOffset=len(s.buf), byteLength=A.nbytes)
        if target: b['target'] = target
        s.bv.append(b); s.buf.extend(A.tobytes()); a = dict(bufferView=len(s.bv)-1, componentType=ct, count=len(A), type=typ)
        if mm: r = A.reshape(len(A), -1); a.update(min=r.min(0).tolist(), max=r.max(0).tolist())
        s.ac.append(a); return len(s.ac)-1
    def prims(s, V, T, C, WM=None):
        """Every face with corners of its own, so that it is flat; a colour a primitive."""
        used = [k for k in C if any(m == k for _, m in T)]; pr = []
        if WM is not None: order = np.argsort(-WM, 1, kind='stable')[:, :4]; ww = np.take_along_axis(WM, order, 1).astype('<f4'); order = np.where(ww > 0, order, 0).astype('u1')
        for mi, k in enumerate(used):
            I = np.array([t for t, m in T if m == k]); P = V[I]; n = np.cross(P[:, 1]-P[:, 0], P[:, 2]-P[:, 0]); n /= np.linalg.norm(n, axis=1)[:, None]; I = I.ravel()
            at = dict(POSITION=s.add(V[I].astype('<f4'), 'VEC3', 5126, 34962, True), NORMAL=s.add(np.repeat(n, 3, 0).astype('<f4'), 'VEC3', 5126, 34962))
            if WM is not None: at.update(JOINTS_0=s.add(order[I], 'VEC4', 5121, 34962), WEIGHTS_0=s.add(ww[I], 'VEC4', 5126, 34962))
            pr.append(dict(attributes=at, material=mi))
        return pr, [dict(name=k, pbrMetallicRoughness=dict(baseColorFactor=lin(C[k]), metallicFactor=0, roughnessFactor=.9)) for k in used]
    def write(s, path, **g):
        while len(s.buf) % 4: s.buf.append(0)
        js = json.dumps(dict(asset=dict(version='2.0', generator='gf/tools/skater.py'), scene=0, accessors=s.ac, bufferViews=s.bv, buffers=[dict(byteLength=len(s.buf))], **g), separators=(',', ':')).encode(); js += b' '*(-len(js) % 4)
        open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28+len(js)+len(s.buf))+struct.pack('<I4s', len(js), b'JSON')+js+struct.pack('<I4s', len(s.buf), b'BIN\0')+bytes(s.buf)); print(path, os.path.getsize(path)//1024, 'KB')

def out_board(path):
    g = Glb(); pr, mats = g.prims(BV, BT, COL); g.write(path, scenes=[dict(nodes=[0])], nodes=[dict(name='Skateboard', mesh=0)], meshes=[dict(name='Skateboard', primitives=pr)], materials=mats)
def out_skater(path, S, clips, name='TigersharkSkater'):
    g = Glb(); pr, mats = g.prims(S.V, S.T, S.C, S.WM); J = len(S.N); ibm = np.tile(np.eye(4, dtype='<f4'), (J, 1, 1)); ibm[:, 3, :3] = -S.B; nodes = []
    for i, n in enumerate(S.N):
        d = dict(name=n, translation=S.OFF[i].tolist()); ch = [j for j in range(J) if S.PA[j] == i]
        if ch: d['children'] = ch
        nodes.append(d)
    nodes.append(dict(name=name, mesh=0, skin=0)); sk = dict(name=name+'Skeleton', joints=list(range(J)), skeleton=0, inverseBindMatrices=g.add(ibm, 'MAT4', 5126)); an = []; h, bd = S.ID['hips'], S.ID['board']
    for n, c in clips.items():
        f = c['frames']; t = g.add((np.arange(len(f))*c['T']/(len(f)-1)).astype('<f4'), 'SCALAR', 5126, None, True); sm = []; ch = []
        def tr(node, p, acc): sm.append(dict(input=t, output=acc, interpolation='LINEAR')); ch.append(dict(sampler=len(sm)-1, target=dict(node=node, path=p)))
        tr(h, 'translation', g.add(np.array([S.OFF[h]+x for _, x, _ in f]).astype('<f4'), 'VEC3', 5126)); tr(bd, 'translation', g.add(np.array([B[1] for _, _, B in f]).astype('<f4'), 'VEC3', 5126))
        for i in range(1, J):
            q = Ro.from_matrix(np.array([B[0] if i == bd else L[i] for L, _, B in f])).as_quat()
            for a in range(1, len(q)):
                if q[a] @ q[a-1] < 0: q[a] *= -1
            tr(i, 'rotation', g.add(q.astype('<f4'), 'VEC4', 5126))
        an.append(dict(name=n, samplers=sm, channels=ch, extras=c['extras']))
    g.write(path, scenes=[dict(nodes=[0, J])], nodes=nodes, meshes=[dict(name=name, primitives=pr)], skins=[sk], animations=an, materials=mats)

def check(S, clips):
    """What a picture does not show: a wheel or a foot in the ground, a leg too short, a jump between two frames, a loop that does not close."""
    bad = 0; feet = [i for i, w in enumerate(S.r.mesh.W) if any(k.startswith(('toes', 'foot')) for k in w)]
    for n, c in clips.items():
        Y = np.array([S.skin(f) for f in c['frames']]); body = Y[:, :S.nb]; iss = []; step = abs(np.diff(body, axis=0)).max()*30*c['T']/(len(Y)-1)
        if not np.isfinite(Y).all(): iss.append('not a number')
        if Y[:, :, 1].min() < -.035: iss.append('%.2f under the ground' % Y[:, :, 1].min())
        if c['loop'] and abs(Y[0]-Y[-1]).max() > 1e-6: iss.append('does not close')
        if n.startswith('skate') and n != 'skate_kickflip':
            gap = max(min(np.linalg.norm(Y[k, S.nb:]-Y[k, i], axis=1).min() for i in feet) for k in range(len(Y)))
            if gap > .06: iss.append('off his board by %.2f' % gap)
        if step > (.85 if n in ('skate_whirl', 'skate_strike', 'skate_clap') else .66): iss.append('moves %.2f in a frame' % step)
        bad += bool(iss); print('  %-17s %3d frames  %.2f s  lowest %+.2f  fastest %.2f  %s' % (n, len(Y), c['T'], Y[:, :, 1].min(), step, 'ok' if not iss else '; '.join(iss)))
    return bad

if __name__ == '__main__':
    src, p_board, p_skater = sys.argv[1:4]; rig, old, _ = load(src); S, new, strapped, rolls = make(rig)
    for n, c in old.items(): c.update(loop=c['extras']['loop'], frames=[(L, hp, rolls(i/FPS) if n == 'death' else strapped(L, hp)) for i, (L, hp) in enumerate(c['frames'])])
    for n, c in new.items(): c['frames'] = [(L, hp, B if B is not None else strapped(L, hp)) for L, hp, B in c['frames']]
    print('board: %d corners, %d faces' % (len(BV), len(BT))); bad = check(S, new); out_board(p_board); out_skater(p_skater, S, {**old, **new})
    if len(sys.argv) > 4:
        from PIL import Image, ImageDraw
        m = type('M', (), dict(T=S.T, C=S.C)); names = list(new)+['climb', 'death']; every = {**old, **new}; z = 200; im = Image.new('RGB', (8*z, len(names)*z))
        for r, n in enumerate(names):
            f = every[n]['frames']
            for c in range(8): i = round(c*(len(f)-1)/(8 if every[n]['loop'] else 7)); im.paste(draw(m, S.skin(f[i]), -52, 9, z, z, 2.6 if n != 'death' else 3.6, 1.0), (c*z, r*z))
            ImageDraw.Draw(im).text((5, r*z+4), n, fill=(0, 0, 0))
        im.save(sys.argv[4])
    sys.exit(1 if bad else 0)
