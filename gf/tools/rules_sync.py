#!/usr/bin/env python3
"""Copies ARCADE's rule files out of PARENA (stdlib/shankpit/) into gf/arcade/rules/, so that GF and SHANKPIT play by the same numbers.

The only change is the spelling of `cond`: PARENA's C backend reads clauses, (cond ((a) x) (true y)); the LLVM backend GF builds with reads it
flat, (cond (a) x :else y). See docs/PARENA_GAPS.md. Nothing in gf/arcade/rules/ is edited by hand.

    python3 gf/tools/rules_sync.py <parena checkout> [git ref] [file ...]     write them, or only the ones named
    python3 gf/tools/rules_sync.py --check                             are they what a sync of the commit named in them would give? (hash only)
"""
import hashlib, pathlib, re, subprocess, sys
HERE = pathlib.Path(__file__).resolve().parents[1] / "arcade" / "rules"
FILES = "bigo_city_rules bigo_run_rules bigo_rig_rules bigo_duck_rules bigo_hound_rules bigo_raptor_rules bigo_rival_rules taxi_rules zombie_director_rules bow_rules bigo_water_rules bigo_isle_rules street_car_rules bigo_fleet_rules".split()

def read(s, i=0):
    """text -> list of nodes; a node is a str (an atom, a comment or space, kept as it was) or a list"""
    out = []
    while i < len(s):
        c = s[i]
        if c == ")" or c == "]": return out, i
        if c == ";":
            j = s.find("\n", i); j = len(s) if j < 0 else j
            out.append(s[i:j]); i = j
        elif c in "([":
            inner, j = read(s, i + 1); out.append([c, inner, s[j]]); i = j + 1
        elif c == '"':
            j = i + 1
            while s[j] != '"': j += 2 if s[j] == "\\" else 1
            out.append(s[i:j + 1]); i = j + 1
        elif c.isspace():
            j = i
            while j < len(s) and s[j].isspace(): j += 1
            out.append(s[i:j]); i = j
        else:
            j = i
            while j < len(s) and s[j] not in "()[]; \n\t\"": j += 1
            out.append(s[i:j]); i = j
    return out, i

def solid(n): return isinstance(n, list) or not (n.isspace() or n.startswith(";"))
def flat(nodes):
    for n in nodes:
        if isinstance(n, list): flat(n[1])
    kids = [n for n in nodes if solid(n)]
    if kids and kids[0] == "cond" and all(isinstance(k, list) for k in kids[1:]) and len(kids) > 1:
        new = []
        for n in nodes:
            if isinstance(n, list):
                body = n[1]; first = next(b for b in body if solid(b)); k = body.index(first)
                if first == "true": body[k] = ":else"
                new += body
            else: new.append(n)
        nodes[:] = new
def show(nodes): return "".join(n if isinstance(n, str) else n[0] + show(n[1]) + n[2] for n in nodes)

def main():
    if sys.argv[1] == "--check":
        bad = 0
        for f in FILES:
            head, body = (HERE / f"{f}.prn").read_text().split("\n", 1)
            if hashlib.sha256(body.encode()).hexdigest()[:16] != re.search(r"sha256 (\w+)", head)[1]: bad += 1; print("edited by hand:", f)
        sys.exit(1 if bad else 0)
    repo = sys.argv[1]; ref = subprocess.check_output(["git", "-C", repo, "rev-parse", "--short=12", sys.argv[2] if len(sys.argv) > 2 else "HEAD"], text=True).strip()
    HERE.mkdir(exist_ok=True); only = sys.argv[3:] or FILES
    for f in only:
        src = subprocess.check_output(["git", "-C", repo, "show", f"{ref}:stdlib/shankpit/{f}.prn"], text=True)
        tree, _ = read(src); flat(tree); body = show(tree)
        (HERE / f"{f}.prn").write_text(f";; COPIED by gf/tools/rules_sync.py from PARENA {ref} stdlib/shankpit/{f}.prn -- do not edit. sha256 {hashlib.sha256(body.encode()).hexdigest()[:16]}\n{body}")
    print(f"{len(only)} rule files from PARENA {ref}")
main()
