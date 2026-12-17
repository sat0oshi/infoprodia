#!/usr/bin/env python3
"""Master a rendered film's sound for social and the web: one fixed gain to -14 LUFS (or --target), then a
fast limiter that only touches the loudest hits; the picture is copied untouched and the sound cut to its length.

    python3 master_audio.py out.mp4 [-o out-master.mp4] [--target -14]

A fixed gain keeps the mix as sound.mjs built it. ffmpeg's loudnorm does not: when its gain would push a peak
over the ceiling it turns dynamic and pulls the whole film down under every effect (the bed pumps, a click
lands 15 dB lower than its neighbours). The result is measured: loudness corrected, and the limiter lowered
until the true peak (the AAC encode rebuilds peaks between samples) is at most -1 dBTP.
Without music a UI film is a few short hits: -16 keeps them from sounding pushed (--target -16).
Run it last, then scripts/sound_report.py on the result. Needs ffmpeg on PATH.
"""
import argparse, array, os, re, subprocess, sys


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def measure(path):
    """(integrated LUFS, true peak dBTP) by ffmpeg's ebur128."""
    r = run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"])
    i = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)
    p = re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", r.stderr)
    lufs = float(i[-1]) if i else None
    tp = float(p[-1]) if p and p[-1] != "-inf" else None
    return lufs, tp


def video_length(path):
    r = run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=duration", "-of", "csv=p=0", path])
    try:
        return float(r.stdout.strip().splitlines()[0])
    except (ValueError, IndexError):
        return None


def loudest(path):
    """Time (s) of the loudest sample: where the effect to lower sits when the true peak stays over -1."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "48000", "-f", "f32le", "-"],
                         capture_output=True).stdout
    x = array.array("f", raw[: len(raw) // 4 * 4])
    if not x:
        return None
    i = max(range(len(x)), key=lambda k: abs(x[k]))
    return round(i / 48000, 2)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("-o", "--out")
    ap.add_argument("--target", type=float, default=-14.0)
    a = ap.parse_args()
    out = a.out or re.sub(r"(\.\w+)$", r"-master\1", a.video)
    if os.path.abspath(out) == os.path.abspath(a.video):
        sys.exit("output must differ from input")
    src_i, src_tp = measure(a.video)
    if src_i is None or src_i < -70:
        sys.exit("the sound is silent: nothing to master")
    length = video_length(a.video)
    gain, ceiling = a.target - src_i, -1.5  # dB; dBFS sample ceiling of the limiter
    lufs = tp = None
    for _ in range(5):
        chain = (f"volume={gain:.2f}dB,alimiter=limit={10 ** (ceiling / 20):.4f}:attack=1:release=50:level=false,"
                 "aresample=48000")
        r = run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", a.video, "-map", "0:v:0", "-map", "0:a:0",
                 "-c:v", "copy", "-af", chain, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"]
                + (["-t", f"{length:.3f}"] if length else []) + [out])
        if r.returncode:
            sys.exit(r.stderr[-800:])
        lufs, tp = measure(out)
        ok_i = lufs is not None and abs(lufs - a.target) <= 0.5
        ok_tp = tp is None or tp <= -1.0
        if ok_i and ok_tp:
            break
        if not ok_tp:
            ceiling -= tp + 1.2  # lower the ceiling by the overshoot, plus a margin
        if not ok_i:
            gain += a.target - lufs  # the limiter took some loudness: give it back
    print(f"{out}: {src_i} LUFS / {src_tp} dBTP -> {lufs} LUFS / {tp} dBTP (gain {gain:+.1f} dB, fixed)"
          + ("" if tp is None or tp <= -1.0 else
             f"; true peak still over -1: the loudest moment is at {loudest(out)} s, lower the cue there "
             "(its kCue gain, 0.7 = -3 dB) and run sound.mjs again"))


if __name__ == "__main__":
    main()
