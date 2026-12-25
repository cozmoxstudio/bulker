"""Run the Python reference generator over the 300-combination grid.

    python3 parity.py > python.json

The grid is the one the generator was verified on: 3 experience levels x 5 day
counts x 4 equipment tiers x 5 session lengths, all on the same base profile with
injuries cleared. parity.mjs runs the TypeScript engine on the same grid and diffs
the two files cell by cell.
"""
import copy
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import generator as g  # noqa: E402

GRID = [
    dict(experience=exp, days_per_week=days, equipment=tier, session_minutes=mins, injuries=[])
    for exp in ("novice", "intermediate", "advanced")
    for days in (2, 3, 4, 5, 6)
    for tier in g.TIERS
    for mins in (30, 45, 60, 70, 90)
]


def cases():
    out = []
    for patch in GRID:
        p = copy.deepcopy(g.PROFILES[1])
        p.update(patch)
        out.append(p)
    return out


if __name__ == "__main__":
    result = {
        "profiles": [g.generate(p) for p in g.PROFILES],
        "refusals": [g.generate(p) for p in g.REFUSALS],
        "grid": [g.generate(p) for p in cases()],
    }
    json.dump(result, sys.stdout, ensure_ascii=False)
