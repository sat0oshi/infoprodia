#!/usr/bin/env python3
"""Check a rendered film's sound against the cues it was built from (sound/cues.json, written by sound.mjs).

    python3 sound_report.py out.mp4 [project/sound/cues.json] [--json]

Reads the render's loudness and onsets with `npx hyperframes audio --json`, and its own 5 ms RMS envelope
(windows labelled at their start, as sound.mjs measures the files; the CLI's envelope uses longer windows and
reads every attack 20-30 ms early). Checks:
  sync      a struck cue's attack lands 0 to +45 ms after its picture (fail: > 10 ms early or > 60 ms late);
            a swell's (whoosh, riser) loudest point -30 to +80 ms; a whoosh inside a riser's build is found
            by cross-correlating its own file with the mix (the riser is the loudest thing there). The attack is read on the 5 ms envelope as
            sound.mjs reads the file: the foot of the first hit within 6 dB of the loudest, where it first
            comes within 20 dB of it (a click's release or an impact's pre-rumble is not the attack)
  heard     each struck cue rises at least 3 dB over what plays just before it; typing, the median peak of its
            keys 3 dB over the bed's loud parts (90th percentile where no effect plays, within 3 s)
  orphans   a strong attack with no cue near it: a sound with no cause on screen (films without music)
  density   at most 4 struck sounds in any 1 s
  loudness  integrated -17 to -13 LUFS after scripts/master_audio.py, true peak <= -1 dBTP, no clipping
Exit 1 when a check fails. It measures, it does not listen: say so when you deliver.
"""
import argparse, array, json, math, os, subprocess, sys

EARLY, LATE, GOOD = -0.010, 0.060, 0.045
LUFS = (-17.0, -13.0)  # master_audio.py aims at -14 with music, -16 without; 1 LU of slack
TP_MAX = -1.0


def analyse(video):
    r = subprocess.run(["npx", "--yes", "hyperframes", "audio", video, "--json"], capture_output=True, text=True)
    for line in reversed((r.stdout or "").strip().splitlines()):
        try:
            d = json.loads(line)
            return d["items"][0]
        except (ValueError, KeyError, IndexError):
            continue
    sys.exit(f"`hyperframes audio` gave no result for {video}:\n{r.stderr[-800:]}")


def envelope(video):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vn", "-ac", "1", "-ar", "48000", "-f", "f32le", "-"],
                         capture_output=True).stdout
    x = array.array("f")
    x.frombytes(raw[: len(raw) // 4 * 4])
    w, vals = 240, []
    for i in range(0, len(x) - w + 1, w):
        seg = x[i:i + w]
        vals.append(10 * math.log10(sum(v * v for v in seg) / w + 1e-12))
    return {"startsAt": 0.0, "hopMs": 5.0, "values": vals}


def env_at(env, t0, t1):
    hop = env["hopMs"] / 1000
    a, b = max(0, int((t0 - env["startsAt"]) / hop)), max(0, int((t1 - env["startsAt"]) / hop))
    return env["values"][a:b] or [-120.0]


def by_file(video, project, c):
    """Where the cue's own file plays in the render: its samples from the planned media start (a take clamped at
    the film's start skips its head), cross-correlated with the mix within 0.2 s of its planned start.
    Returns (lag s, normalised correlation), or None without numpy."""
    try:
        import numpy as np
    except ImportError:
        return None
    sr = 8000
    def dec(f, ss=0.0, d=None, af=None):
        cmd = ["ffmpeg", "-v", "error", "-ss", str(max(0.0, ss))] + (["-t", str(d)] if d else []) + ["-i", f]
        cmd += (["-af", af] if af else []) + ["-ac", "1", "-ar", str(sr), "-f", "f32le", "-"]
        return np.frombuffer(subprocess.run(cmd, capture_output=True).stdout, dtype=np.float32).astype(np.float64)
    f = dec(os.path.join(project, c["file"]), ss=c.get("mediaStart", 0.0))[: int(0.5 * sr)]
    s0 = max(0.0, c["start"] - 0.2)  # the mix cannot be read before 0: the window starts there
    m = dec(video, s0, len(f) / sr + 0.4)
    if len(f) < sr // 50 or len(m) <= len(f):
        return None
    win = np.lib.stride_tricks.sliding_window_view(m, len(f))
    ncc = win @ f / (np.linalg.norm(win, axis=1) * np.linalg.norm(f) + 1e-12)
    k = int(ncc.argmax())
    return s0 + k / sr - c["start"], float(ncc[k])


def median(v):
    v = sorted(v)
    return v[len(v) // 2]


def pct(v, q):
    v = sorted(v)
    return v[min(len(v) - 1, int(len(v) * q))]


def keys(d, n=None):
    """Median key peak of a burst (5 ms dB windows): local maxima 6 dB over the lowest of the 30 ms before them,
    within 25 dB of the loudest. Same rule as keys() in sound.mjs. n: keep only the n loudest (the keys the file
    holds over that span), so the music's own peaks in the mix do not pull the median down."""
    if len(d) < 3:
        return max(d)
    top = max(d)
    p = sorted((d[i] for i in range(1, len(d) - 1)
                if d[i] >= d[i - 1] and d[i] >= d[i + 1] and d[i] > top - 25 and d[i] - min(d[max(0, i - 6):i]) >= 6),
               reverse=True)
    if n:
        p = p[:max(3, n)]
    return p[len(p) // 2] if p else top


def first_key(env, t0, t1, floor):
    """Time of the first key of a burst in [t0, t1] on the 5 ms envelope: the first local maximum 6 dB over the
    lowest of the 30 ms before it and over floor (the bed + 3 dB: a key that is heard). None if none."""
    hop, v = env["hopMs"] / 1000, env["values"]
    a, b = max(1, int((t0 - env["startsAt"]) / hop)), min(len(v) - 1, int((t1 - env["startsAt"]) / hop))
    for i in range(a, b):
        if v[i] >= v[i - 1] and v[i] >= v[i + 1] and v[i] >= floor and v[i] - min(v[max(0, i - 6):i]) >= 6:
            return env["startsAt"] + i * hop
    return None


def attack(env, t0, t1, before):
    """Time of the attack of the cue's sound in [t0, t1]: its first hit within 6 dB of the loudest (a click's
    press, not its release), then back from there while the envelope keeps falling and stays within 20 dB of the
    loudest (and 3 dB over what played before); None if nothing rises."""
    hop = env["hopMs"] / 1000
    a, b = max(0, int((t0 - env["startsAt"]) / hop)), max(0, int((t1 - env["startsAt"]) / hop))
    v = env["values"]
    while a + 1 < b and v[a + 1] < v[a] - 0.5:  # the window opens on an earlier sound's tail: skip its fall
        a += 1
    if b <= a:
        return None
    top = max(range(a, b), key=lambda i: v[i])
    floor = max(v[top] - 20, before + 3)
    if v[top] < floor:
        return None
    first = next(i for i in range(a, b) if v[i] >= max(v[top] - 6, floor))
    while first + 1 < b and v[first + 1] > v[first]:  # up to that hit's own top
        first += 1
    i, low = first, v[first]
    while i - 1 >= a and v[i - 1] >= floor and v[i - 1] <= low + 1.5:
        i -= 1
        low = min(low, v[i])
    return env["startsAt"] + i * hop


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("cues", nargs="?")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    if not os.path.exists(a.video):
        sys.exit(f"no {a.video}: render it (and master it with scripts/master_audio.py) first")
    here = os.path.dirname(os.path.abspath(a.video))  # the project, or its renders/ folder
    cues_path = a.cues or next((c for c in (os.path.join(d, "sound", "cues.json") for d in (here, os.path.dirname(here)))
                                if os.path.exists(c)), os.path.join(here, "sound", "cues.json"))
    if not os.path.exists(cues_path):
        sys.exit(f"no {cues_path}: run node scripts/sound.mjs <project> first, or pass the cues file")
    plan = json.load(open(cues_path))
    project = os.path.dirname(os.path.dirname(os.path.abspath(cues_path)))
    au = analyse(a.video)
    env, onsets, loud = envelope(a.video), au["onsets"]["events"], au["loudness"]
    rows, fails, warns = [], [], []

    clips = [(c.get("start", c["t"]) - 0.02, c.get("end", c["t"] + 0.4)) for c in plan["cues"]]
    hop = env["hopMs"] / 1000
    free = [(env["startsAt"] + i * hop, v) for i, v in enumerate(env["values"]) if not any(s <= env["startsAt"] + i * hop <= e for s, e in clips)]

    def bed_at(t):  # the bed's loud parts (90th percentile) where no effect plays, within 3 s: music, or silence
        near = [v for u, v in free if abs(u - t) <= 3] or [v for _, v in free] or env["values"]
        return max(-60.0, pct(near, 0.9))

    cue_t = sorted(c["t"] for c in plan["cues"])
    for c in plan["cues"]:
        t, note = c["t"], ""
        if c["kind"] == "type":
            span = max(0.1, c["dur"]) + 0.03
            rise = keys(env_at(env, t, t + span), round(c["keyRate"] * span) if c.get("keyRate") else None) - bed_at(t)
            k = first_key(env, t - 0.03, t + 0.2, bed_at(t) + 3)  # the first key, on our own envelope
            off = None if k is None else k - t
            v = "not heard" if rise < 3 else ("starts late" if off is None or off > 0.1 else "ok")
        else:
            before = max(-60.0, median(env_at(env, t - 0.3, t - 0.03)))
            if c.get("on") == "peak":  # a swell: its loudest point is what lands
                w = env_at(env, t - 0.1, t + 0.15)
                off, rise = w.index(max(w)) * hop - 0.1, max(w) - before
                lo, hi = -0.03, 0.08
                # inside another swell's build (a whoosh under a riser) the loudest point is the other swell's:
                # find the cue's own file in the mix instead, and land its peak from where it plays
                under = [x for x in plan["cues"] if x is not c and x.get("on") == "peak" and x.get("start", x["t"]) < t < x.get("lands", x["t"]) - 0.05]
                found = by_file(a.video, project, c) if under and "start" in c and "lands" in c else None
                if found and found[1] >= 0.15:
                    off, note = c["lands"] - t + found[0], f'found by its file under {under[0]["id"]} (correlation {found[1]:.2f})'

            else:
                # the cue's sound from 200 ms before to 150 ms after, nearer this cue than any other cue
                prev = max([u for u in cue_t if u < t - 1e-6], default=None)
                nxt = min([u for u in cue_t if u > t + 1e-6], default=None)
                t0 = t - 0.2 if prev is None else max(t - 0.2, (prev + t) / 2)
                t1 = t + 0.15 if nxt is None else min(t + 0.15, (t + nxt) / 2)
                # an effect that ended before this cue is not its sound (typing that stops as the click lands)
                done = [x["end"] for x in plan["cues"] if x is not c and "end" in x and t0 < x["end"] <= t + 0.005]
                if done:
                    t0 = max(done)
                # a swell landing on the same moment (riser → impact) owns everything up to its loudest point
                swell = [x.get("lands", x["t"]) for x in plan["cues"] if x.get("on") == "peak" and 0 <= t - x["t"] <= 0.1]
                if swell:
                    t0 = max(t0, max(swell) + 0.005)
                at = attack(env, t0, t1, before)
                off = None if at is None else at - t
                rise = max(env_at(env, t - 0.01, t + 0.12)) - before
                lo, hi = EARLY, LATE
                # over a music bed, a drum hit near the cue reads as its attack: out of range, find the cue's own
                # file in the mix and land its attack from where it plays
                if plan.get("music") and off is not None and not lo <= off <= hi and "start" in c and "lands" in c:
                    found = by_file(a.video, project, c)
                    if found and found[1] >= 0.15:
                        off, note = c["lands"] - t + found[0], f"found by its file over the music (correlation {found[1]:.2f})"
            if off is None:
                v = "not heard" if rise < 3 else "no clear attack"
            elif off < lo:
                v = "early"
            elif off > hi:
                v = "late"
            else:
                v = "ok" if rise >= 3 and (c.get("on") == "peak" or off <= GOOD) else ("buried" if rise < 3 else "slightly late")
        rows.append({**c, "offset_ms": None if off is None else round(off * 1000), "rise_db": round(rise, 1), "verdict": v, **({"note": note} if note else {})})
        if v in ("early", "late", "not heard", "starts late"):
            fails.append(f'{c["id"]} {c["kind"]}@{t}: {v}')
        elif v != "ok":
            warns.append(f'{c["id"]} {c["kind"]}@{t}: {v}')

    struck = [c["t"] for c in plan["cues"] if c["kind"] != "type"]
    for t in struck:
        n = sum(1 for u in struck if t <= u < t + 1)
        if n > 4:
            warns.append(f"busy: {n} struck sounds in 1 s from {t} s")
            break
    if not plan.get("music"):
        for o in onsets:
            if o["strength"] >= 0.5 and not any(s <= o["t"] <= e for s, e in clips):
                warns.append(f'sound with no cue at {o["t"]} s (strength {o["strength"]})')

    lufs, tp, clip = loud.get("lufsIntegrated"), loud.get("truePeakDb"), loud.get("clipping", {}).get("count", 0)
    if lufs is None:
        fails.append("no sound in the render")
    else:
        if not LUFS[0] <= lufs <= LUFS[1]:
            fails.append(f"loudness {lufs} LUFS, outside {LUFS[0]} to {LUFS[1]}: run python3 scripts/master_audio.py")
        if tp is not None and tp > TP_MAX:
            fails.append(f"true peak {tp} dBTP over {TP_MAX}: run python3 scripts/master_audio.py")
        if clip:
            fails.append(f"{clip} clipped samples, first at {loud['clipping'].get('firstAt')} s")

    out = {"video": a.video, "cues": rows, "lufs": lufs, "true_peak": tp, "fails": fails, "warnings": warns}
    if a.json:
        print(json.dumps(out, indent=1))
    else:
        for r in rows:
            off = "   —  " if r["offset_ms"] is None else f'{r["offset_ms"]:+5d} ms'
            print(f'{r["id"]:>7} {r["kind"]:<7} {r["t"]:7.3f} s  {off}  {r["rise_db"]:+5.1f} dB  {r["verdict"]}' + (f'  ({r["note"]})' if r.get("note") else ""))
        print(f"loudness {lufs} LUFS, true peak {tp} dBTP")
        for w in warns:
            print("warn:", w)
        for f in fails:
            print("FAIL:", f)
        print("sound: ok (measured, not heard)" if not fails else f"sound: {len(fails)} failing")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
