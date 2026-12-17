#!/usr/bin/env python3
"""Measure how a rendered video moves. Needs only ffmpeg and ffprobe on PATH.

    python3 motion_report.py video.mp4 [--ref reference.mp4] [--loop] [--json]

Each frame is compared with the previous one on a 320-px-wide greyscale copy,
split into an 8 x 5 grid of zones. A frame is "still" when no zone changes by
more than STILL (mean absolute difference, 0-255 scale): nothing visible moves
anywhere, not even a cursor. "frozen" frames are exact repeats (dropped or
duplicated frames in a capture). "energy" is the mean change over the frame. "empty" frames have nothing to read: on a 20-fps edge map
(Sobel) split into 16 x 9 zones, no zone carries detail (text, an edge, an icon). That is the gap where one
scene has left and the next has not arrived, but also a colour flood, a blank pill whipping in or a blackout:
the report lists the runs, and the frames say which (a sparse title still has zones with detail).
"""
import argparse, json, re, statistics as st, struct, subprocess, sys

STILL = 0.5
EMPTY = 30  # a zone's mean Sobel edge (0-255) under this: no text or edge in it
EMPTY_FPS = 20
GRID = (8, 5)
SMALL = "scale=320:-2,format=gray"


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0",
                          "-show_entries", "stream=width,height,r_frame_rate:format=duration",
                          "-of", "json", path], capture_output=True, text=True, check=True).stdout
    d = json.loads(out)
    s = d["streams"][0]
    num, den = s["r_frame_rate"].split("/")
    return {"width": s["width"], "height": s["height"],
            "fps": round(float(num) / float(den), 3), "duration": round(float(d["format"]["duration"]), 3)}


def floats(cmd):
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return struct.unpack(f"{len(raw) // 4}f", raw)


def zones(path, fps):
    """Per frame step: list of zone changes (0-255)."""
    gx, gy = GRID
    vf = f"fps={fps},{SMALL},tblend=all_mode=difference,format=grayf32le,scale={gx}:{gy}:flags=area"
    v = floats(["ffmpeg", "-v", "error", "-i", path, "-vf", vf, "-f", "rawvideo", "-pix_fmt", "grayf32le", "-"])
    n = gx * gy
    return [[255 * x for x in v[i:i + n]] for i in range(0, len(v), n)]


def empty_runs(path, duration):
    """Runs of empty frames: [(start s, length s)], leaving out the last 0.5 s (a final fade)."""
    vf = f"fps={EMPTY_FPS},scale=320:-2,format=gray,sobel,format=gray,scale=16:9:flags=area"
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", vf, "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                         capture_output=True, check=True).stdout
    flags = [max(raw[i:i + 144]) < EMPTY for i in range(0, len(raw) - 143, 144)]
    runs, start = [], None
    for i, f in enumerate(flags + [False]):
        if f and start is None:
            start = i
        elif not f and start is not None:
            if start / EMPTY_FPS < duration - 0.5:
                runs.append((round(start / EMPTY_FPS, 2), round((i - start) / EMPTY_FPS, 2)))
            start = None
    return runs


def seam(path):
    """Zone change between the last frame and the first, for loops."""
    gx, gy = GRID
    one = f"{SMALL},format=grayf32le,scale={gx * 8}:{gy * 8}:flags=area"
    first = floats(["ffmpeg", "-v", "error", "-i", path, "-vf", one, "-frames:v", "1",
                    "-f", "rawvideo", "-pix_fmt", "grayf32le", "-"])
    last = floats(["ffmpeg", "-v", "error", "-sseof", "-0.2", "-i", path, "-vf", one, "-update", "1",
                   "-f", "rawvideo", "-pix_fmt", "grayf32le", "-"])
    last = last[-len(first):]
    w = gx * 8
    cells = {}
    for i, (a, b) in enumerate(zip(first, last)):
        key = ((i % w) // 8, (i // w) // 8)
        cells.setdefault(key, []).append(abs(a - b))
    return 255 * max(st.mean(c) for c in cells.values())


def ssim(path, ref, fps):
    fc = f"[0]fps={fps},scale=640:-2,format=gray[a];[1]fps={fps},scale=640:-2,format=gray[b];[a][b]ssim"
    err = subprocess.run(["ffmpeg", "-v", "info", "-i", path, "-i", ref, "-filter_complex", fc,
                          "-f", "null", "-"], capture_output=True, text=True).stderr
    m = re.search(r"All:([0-9.]+)", err)
    return round(float(m.group(1)), 3) if m else None


def smooth(x, k):
    return [st.mean(x[max(0, i - k):i + k + 1]) for i in range(len(x))]


def corr(x, y):
    mx, my = st.mean(x), st.mean(y)
    den = (sum((a - mx) ** 2 for a in x) * sum((b - my) ** 2 for b in y)) ** 0.5
    return sum((a - mx) * (b - my) for a, b in zip(x, y)) / den if den else 0.0


def pct(flags):
    return round(100 * sum(flags) / len(flags), 1) if flags else 0.0


def longest(flags, fps):
    run = best = 0
    for f in flags:
        run = run + 1 if f else 0
        best = max(best, run)
    return round(best / fps, 2)


def report(path, ref=None, loop=False):
    info = probe(path)
    fps = info["fps"]
    z = zones(path, fps)
    peak = [max(f) for f in z]
    energy = [st.mean(f) for f in z]
    still = [p < STILL for p in peak]
    n = max(1, int(round(fps)))
    r = {**info,
         "still_pct": pct(still),
         "frozen_pct": pct([p == 0 for p in peak]),
         "longest_still_s": longest(still, fps),
         "still_pct_per_second": [round(pct(still[i:i + n])) for i in range(0, len(still), n)],
         "energy_mean": round(st.mean(energy), 3),
         "empty_runs": empty_runs(path, info["duration"])}
    r["longest_empty_s"] = max((d for _, d in r["empty_runs"]), default=0.0)
    if loop:
        s = seam(path)
        step = st.median(peak)
        r["loop_seam"] = round(s, 2)
        r["loop_seam_vs_median_step"] = round(s / step, 1) if step else None
    if ref:
        zr = zones(ref, fps)
        er = [st.mean(f) for f in zr]
        m = min(len(energy), len(er))
        k = max(1, int(fps / 10))
        r["ref_still_pct"] = pct([max(f) < STILL for f in zr])
        r["rhythm_corr"] = round(corr(smooth(energy[:m], k), smooth(er[:m], k)), 3)
        r["ssim"] = ssim(path, ref, fps)
    return r


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video")
    ap.add_argument("--ref", help="reference video: compares rhythm (energy curve) and look (SSIM)")
    ap.add_argument("--loop", action="store_true", help="also measure the jump from the last frame to the first")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    try:
        r = report(a.video, a.ref, a.loop)
    except FileNotFoundError as e:
        sys.exit(f"motion_report: {e.filename} not found on PATH (install ffmpeg)")
    except subprocess.CalledProcessError as e:
        err = (e.stderr or b"").decode(errors="replace").strip() if isinstance(e.stderr, bytes) else (e.stderr or "").strip()
        sys.exit(f"motion_report: {e.cmd[0]} failed on {a.video}: {err or 'no detail'}")
    if a.json:
        print(json.dumps(r, indent=2))
        return 0
    print(f"{a.video}: {r['width']}x{r['height']}, {r['fps']} fps, {r['duration']} s")
    print(f"  still {r['still_pct']} % (frozen repeats {r['frozen_pct']} %), longest still {r['longest_still_s']} s")
    print(f"  still % per second {r['still_pct_per_second']}, energy {r['energy_mean']}")
    print("  empty frames: none" if not r["empty_runs"] else "  empty frames (nothing to read; look at each run of 0.1 s or more): " + ", ".join(f"{d} s at {t} s" for t, d in r["empty_runs"]))
    if "loop_seam" in r:
        print(f"  loop seam {r['loop_seam']} = {r['loop_seam_vs_median_step']} x a median frame step")
    if "rhythm_corr" in r:
        print(f"  vs ref: rhythm corr {r['rhythm_corr']}, ssim {r['ssim']}, ref still {r['ref_still_pct']} %")
    return 0


if __name__ == "__main__":
    sys.exit(main())
