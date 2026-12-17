#!/usr/bin/env python3
"""Look at each join of a film frame by frame. Needs only ffmpeg and ffprobe.

    python3 scripts/joins.py film.mp4 out/ --plan SHOTS.md            # the times of its `## Joins` table
    python3 scripts/joins.py film.mp4 out/ --at 2.0,4.0 [--before 0.1] [--after 0.5]

Writes out/join-<time>.jpg: EVERY frame from --before to --after around the join, left to right, 6 per row, and prints
which frame each row starts on and what must stay. Look at every cell: one frame of empty ground, one
element at full size too early or one word doubled is enough to break a join, and a sheet at 4 fps never shows it.
It also lists, over the whole film, the isolated frames: one frame unlike both its neighbours, which resemble each other (an
image that was not ready, a layer hidden for one frame). Exit 1 if there is one; a wanted one-frame flash is listed too.
"""
import argparse
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plan import rows, seconds  # noqa: E402

COLS = 6


def isolated(path, fps):
    w, h = 96, 54
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h}:flags=area,format=gray", "-f", "rawvideo", "-"],
                         capture_output=True, check=True).stdout
    f = [raw[i:i + w * h] for i in range(0, len(raw) - w * h + 1, w * h)]
    gap = lambda a, b: sum(abs(x - y) for x, y in zip(a, b)) / (w * h)
    step = [gap(a, b) for a, b in zip(f, f[1:])]
    return [k / fps for k in range(1, len(f) - 1) if min(step[k - 1], step[k]) > 3 and min(step[k - 1], step[k]) > 1.3 * gap(f[k - 1], f[k + 1])]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video")
    ap.add_argument("out")
    ap.add_argument("--plan")
    ap.add_argument("--at", help="comma-separated times in seconds")
    ap.add_argument("--before", type=float, default=0.1)
    ap.add_argument("--after", type=float, default=0.5)
    ap.add_argument("--width", type=int, default=420)
    o = ap.parse_args()
    if o.at:
        joins = [(float(t), "") for t in o.at.split(",")]
    elif o.plan:
        joins = [(seconds(r.get("at")), r.get("what stays", "")) for r in rows(open(o.plan, encoding="utf-8").read(), "Joins")]
        joins = [j for j in joins if j[0] is not None]
    else:
        ap.error("give --plan or --at")
    num, den = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate", "-of", "csv=p=0", o.video],
                              capture_output=True, text=True, check=True).stdout.strip().strip(",").split("/")
    fps = float(num) / float(den)
    os.makedirs(o.out, exist_ok=True)
    for t, stays in joins:
        a, b = max(0, round((t - o.before) * fps)), round((t + o.after) * fps)
        n = b - a + 1
        path = os.path.join(o.out, f"join-{t:06.2f}.jpg")
        vf = f"select='between(n,{a},{b})',scale={o.width}:-2,tile={COLS}x{-(-n // COLS)}:padding=4:color=red"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", o.video, "-vf", vf, "-fps_mode", "vfr", "-frames:v", "1", "-q:v", "3", path], check=True)
        starts = ", ".join(f"{k / fps:.3f}" for k in range(a, b + 1, COLS))
        print(f"{path}: frames {a}-{b}, rows start at {starts} s" + (f"; must stay: {stays}" if stays else ""))
    odd = isolated(o.video, fps)
    print("isolated frames: " + (", ".join(f"{t:.3f} s" for t in odd) or "none"))
    return 1 if odd else 0


if __name__ == "__main__":
    sys.exit(main())
