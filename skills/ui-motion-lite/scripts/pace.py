#!/usr/bin/env python3
"""Where does a film go quiet? Needs only ffmpeg and ffprobe. Complements motion_report.py, which asks whether anything
moves at all: a slow drift is never "still", yet nothing happens.

    python3 scripts/pace.py film.mp4 [--plan SHOTS.md] [--tail 1.2] [--json]

Ten times a second, the picture is compared with the one 0.2 s earlier on a 192 px copy: a pixel has changed when one of
its channels moved by more than 16 (0-255). Reported: the median share of the frame that changes, the quiet passages
(0.9 s or more with under 3.5 % of the frame changing, 8.5 % in its centre) and the weakest 1.4 s. The last
--tail seconds (the end card's hold) are left out. With --plan, what changes under each line of its `## Words` table:
a change is a moment when 4 % of the frame or more starts to move after a calmer one.
A large share can be a camera or grain: the figures say where to look, not whether a shot is good.
The sampling and thresholds come from Cinetic's tempo.py (MIT, (c) 2026 Leonxlnx, kit/effects.LICENSE.txt).
"""
import argparse
import json
import os
import statistics as st
import subprocess
import sys

RATE, LAG, GX, GY = 10, 2, 16, 12
QUIET, QUIET_CENTRE, RUN, WINDOW, HIT = 0.035, 0.085, 9, 1.4, 0.04


def duration(path):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                                capture_output=True, text=True, check=True).stdout)


def samples(path):
    """[(t, share of the frame changed, share of its centre)], t = time of the later picture."""
    fc = (f"[0:v]fps={RATE}:round=near,scale=192:-2:flags=area,format=gbrp,split[a][b];[b]trim=start_frame={LAG},setpts=PTS-STARTPTS[c];"
          "[c][a]blend=all_mode=difference:shortest=1,lutrgb=r='gt(val,16)*255':g='gt(val,16)*255':b='gt(val,16)*255',"
          "split=3[x][y][z];[x]extractplanes=r[r];[y]extractplanes=g[g];[z]extractplanes=b[bl];"
          f"[r][g]blend=all_mode=lighten[m];[m][bl]blend=all_mode=lighten,format=gray,scale={GX}:{GY}:flags=area")
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-filter_complex", fc, "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                         capture_output=True, check=True).stdout
    n, out = GX * GY, []
    inner = [y * GX + x for y in range(GY // 4, GY - GY // 4) for x in range(GX // 4, GX - GX // 4)]
    for i in range(0, len(raw) - n + 1, n):
        z = raw[i:i + n]
        out.append(((i // n + LAG) / RATE, sum(z) / n / 255, sum(z[k] for k in inner) / len(inner) / 255))
    return out


def report(path, tail):
    rows = [r for r in samples(path) if r[0] < duration(path) - tail]
    if not rows:
        sys.exit("pace: nothing left to measure before the tail")
    area = [r[1] for r in rows]
    calm = [a < QUIET and c < QUIET_CENTRE for _, a, c in rows]
    calm = [c or (0 < i < len(calm) - 1 and calm[i - 1] and calm[i + 1] and area[i] < 0.065) for i, c in enumerate(calm)]
    quiet, start = [], None
    for i, c in enumerate(calm + [False]):
        if c and start is None:
            start = i
        elif not c and start is not None:
            if i - start >= RUN:
                quiet.append([round(rows[start][0] - LAG / RATE, 1), rows[i - 1][0]])
            start = None
    w = min(len(rows), round(WINDOW * RATE))
    weak = min(range(len(rows) - w + 1), key=lambda i: sum(0.72 * a + 0.28 * c for _, a, c in rows[i:i + w]))
    return {"file": path, "median_changed": round(st.median(area), 4), "quiet": quiet,
            "under_1pct": round(sum(a < 0.01 for a in area) / len(area), 3), "over_8pct": round(sum(a >= 0.08 for a in area) / len(area), 3),
            "weakest": [round(rows[weak][0] - LAG / RATE, 1), rows[weak + w - 1][0]], "samples": [[t, round(a, 4), round(c, 4)] for t, a, c in rows]}


def hits(rows, a, b):
    """Times at which the picture starts to change after a calmer moment."""
    out, armed = [], True
    for t, x, _ in rows:
        if armed and x >= HIT:
            if a <= t - 0.1 <= b:
                out.append(round(t - 0.1, 1))
            armed, top = False, x
        elif not armed:
            top = max(top, x)
            armed = x < max(HIT / 2, top / 2)
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video")
    ap.add_argument("--plan")
    ap.add_argument("--tail", type=float, default=1.2)
    ap.add_argument("--json", action="store_true")
    o = ap.parse_args()
    try:
        r = report(o.video, o.tail)
    except FileNotFoundError as e:
        sys.exit(f"pace: {e.filename} not found on PATH (install ffmpeg)")
    except subprocess.CalledProcessError as e:
        sys.exit(f"pace: {e.cmd[0]} failed on {o.video}")
    if o.plan:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        from plan import words
        r["lines"] = [{"line": w["line"], "in": w["in"], "out": w["out"], "changes": hits(r["samples"], w["in"], w["out"])}
                      for w in words(open(o.plan, encoding="utf-8").read())]
    if o.json:
        print(json.dumps(r, ensure_ascii=False))
        return 0
    print(f"{o.video}: {r['median_changed']:.1%} of the frame changes every 0.2 s (median); under 1 % in {r['under_1pct']:.0%} of the film, at least 8 % in {r['over_8pct']:.0%}")
    print("  quiet passages: " + (", ".join(f"{a}-{b} s" for a, b in r["quiet"]) or "none") + f"; weakest 1.4 s: {r['weakest'][0]}-{r['weakest'][1]} s")
    for l in r.get("lines", []):
        print(f"  {l['in']:5.2f}-{l['out']:<5.2f} {len(l['changes'])} change(s) at {', '.join(map(str, l['changes'])) or '-'}  {l['line']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
