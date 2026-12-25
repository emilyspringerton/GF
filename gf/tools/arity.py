#!/usr/bin/env python3
"""Calls with the wrong number of arguments, and functions defined twice, with their file and line (the compiler names only the function).
    python3 gf/tools/arity.py gf/arcade.modules"""
import sys, re, pathlib
files = [l.strip() for l in open(sys.argv[1]) if l.strip() and not l.startswith("#")]
def toks(s):
    line = 1
    for m in re.finditer(r'"(?:\\.|[^"\\])*"|;[^\n]*|[()\[\]]|[^\s()\[\];"]+|\n', s):
        t = m[0]
        if t == "\n": line += 1
        elif not t.startswith(";"): yield t, line
def parse(it):
    out = []
    for t, l in it:
        if t in "([": out.append((t, parse(it), l))
        elif t in ")]": return out
        else: out.append((t, None, l))
    return out
defs, trees, bad = {}, [], 0
for f in files:
    if not pathlib.Path(f).exists(): continue
    tree = parse(toks(open(f).read())); trees.append((f, tree))
    for n in tree:
        if n[0] == "(" and n[1] and n[1][0][0] == "defn":
            name = n[1][1][0]
            if name in defs: print(f"{f}:{n[2]}: {name} is defined twice (also {defs[name][1]})"); bad += 1
            defs[name] = (len(n[1][2][1]), f"{f}:{n[2]}")
def walk(f, n):
    global bad
    if n[1] is None: return
    kids = n[1]
    if n[0] == "(" and kids and kids[0][1] is None and kids[0][0] in defs and defs[kids[0][0]][0] != len(kids) - 1 and not (len(kids) > 1 and kids[1][0] == ':'):
        print(f"{f}:{n[2]}: {kids[0][0]} takes {defs[kids[0][0]][0]}, got {len(kids) - 1}"); bad += 1
    for k in (kids[3:] if kids and kids[0][0] == "defn" else kids): walk(f, k)
for f, tree in trees:
    for n in tree: walk(f, n)
sys.exit(1 if bad else 0)
