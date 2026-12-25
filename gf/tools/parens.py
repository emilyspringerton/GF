#!/usr/bin/env python3
"""Which form has the bracket too many (or too few)? The compiler only knows the line of the whole concatenated build.
A form begins at a '(' in the first column.   python3 gf/tools/parens.py gf/arcade/*.prn"""
import sys, re
bad = 0
for f in sys.argv[1:]:
    depth, start, stack = 0, 0, []
    for n, line in enumerate(open(f), 1):
        code = re.sub(r'"(\\.|[^"\\])*"', '""', line).split(";")[0]
        if code.startswith("(") and depth != 0: print(f"{f}:{start}: {depth:+d} by line {n}: {name[:60]}"); bad += 1; depth = 0
        if code.startswith("("): start, name = n, code.strip()
        depth += sum(c in "([" for c in code) - sum(c in ")]" for c in code)
        if depth < 0: print(f"{f}:{n}: one ')' too many in: {name[:60]}"); bad += 1; depth = 0
    if depth: print(f"{f}:{start}: {depth:+d} at the end: {name[:60]}"); bad += 1
sys.exit(1 if bad else 0)
