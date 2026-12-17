#!/usr/bin/env python3
"""Check a film's SHOTS.md before building it, and play its words alone at the film's tempo.

    python3 scripts/plan.py SHOTS.md                                   # the checks below; exit 1 on an error
    python3 scripts/plan.py SHOTS.md --play words.html [--music bed.wav] # + a page that shows the words, nothing else

Reads two lines and three tables (times in seconds; extra columns are ignored):
    Product: Tidemark
    Silences: 3.70-4.00, 11.70-12.00          (or "Silences: none", a film without music)

    ## Opening            | Step | At | What is seen |            before, cause, after, all within 2 s
    ## Words              | In | Out | Line | Changes under it |  the film's own lines, not the text inside the product;
                                                                  changes = times at which the picture changes
    ## Joins              | At | From | To | What stays | How |   one row per change of shot

Errors: a line that cannot be read (words / 3 + 0.5 s, lines read one after the other), a line held 1.5 s or more with
fewer than two changes under it, a product not named in the first 3 s, an opening without its three steps or
longer than 2 s, a join with nothing that stays.
"""
import argparse
import html
import json
import os
import re
import sys

READ, SETTLE, NAME_BY, OPENING_BY, HELD = 1 / 3, 0.5, 3.0, 2.0, 1.5


def rows(text, title):
    """The table under `## title`, as a list of {lower-case column: cell}."""
    part = re.search(rf"^##\s+{title}\b.*?\n(.*?)(?=^##\s|\Z)", text, re.M | re.S | re.I)
    lines = [l.strip() for l in part.group(1).splitlines() if l.strip().startswith("|")] if part else []
    cells = [[re.sub(r"<br\s*/?>", " ", re.sub(r"[*`]", "", c)).strip() for c in l.strip("|").split("|")] for l in lines]
    if len(cells) < 3:
        return []
    return [dict(zip([h.lower() for h in cells[0]], c)) for c in cells[2:]]


def numbers(cell):
    return [float(x.replace(",", ".")) for x in re.findall(r"\d+(?:[.,]\d+)?", cell or "")]


def seconds(cell):
    n = numbers(cell)
    return n[0] if n else None


def need(line):
    return len([w for w in line.split() if re.search(r"\w", w)]) * READ + SETTLE


def words(text):
    out = []
    for r in rows(text, "Words"):
        a, b = seconds(r.get("in")), seconds(r.get("out"))
        if a is not None and b is not None and r.get("line"):
            out.append({"in": a, "out": b, "line": r["line"], "changes": [t for t in numbers(r.get("changes under it")) if a <= t <= b]})
    return sorted(out, key=lambda w: w["in"])


def head(text, key):
    m = re.search(rf"^\W*{key}\W*:\W*(.+)$", text, re.M | re.I)
    return re.sub(r"[*`]", "", m.group(1)).strip() if m else ""


def silences(text):
    return [(float(a), float(b)) for a, b in re.findall(r"(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)", head(text, "Silences"))]


def check(text):
    errors, warnings = [], []
    lines = words(text)
    if not lines:
        errors.append("no `## Words` table with In, Out and Line")
    at = 0.0
    for w in lines:
        held, read = w["out"] - w["in"], need(w["line"])
        at = max(at, w["in"]) + read
        if held + 1e-6 < read:
            errors.append(f'"{w["line"]}" stays {held:.2f} s and takes {read:.2f} s to read: hold it longer or cut words')
        elif at > w["out"] + 1e-6:
            errors.append(f'"{w["line"]}" is still being read at {at:.2f} s and leaves at {w["out"]:.2f} s: the lines before it take the time')
        if held >= HELD and len(w["changes"]) < 2:
            errors.append(f'"{w["line"]}" is held {held:.2f} s over {len(w["changes"])} change(s): give two or more times at which the picture changes under it')
    product = head(text, "Product")
    if not product:
        errors.append("no `Product: name` line")
    elif not any(product.lower() in w["line"].lower() and w["in"] + SETTLE <= NAME_BY for w in lines):
        errors.append(f"{product} is not named in a line readable by {NAME_BY:g} s")
    steps = {r.get("step", "").lower(): seconds(r.get("at")) for r in rows(text, "Opening")}
    missing = [s for s in ("before", "cause", "after") if steps.get(s) is None]
    if missing:
        errors.append("`## Opening` lacks: " + ", ".join(missing))
    elif not steps["before"] <= steps["cause"] < steps["after"] <= OPENING_BY:
        errors.append(f"the opening must go before, cause, after within {OPENING_BY:g} s (now {steps['before']}, {steps['cause']}, {steps['after']})")
    joins = rows(text, "Joins")
    if not joins:
        errors.append("no `## Joins` table")
    for j in joins:
        if not re.search(r"\w", j.get("what stays", "")):
            errors.append(f"join at {j.get('at', '?')}: nothing in `What stays`")
    if not head(text, "Silences"):
        warnings.append("no `Silences:` line: name where the music gives way before a strong beat, or write none")
    return errors, warnings


PAGE = """<!doctype html><meta charset="utf-8"><title>Words alone</title>
<style>body{margin:0;height:100vh;display:grid;place-items:center;background:#111;color:#f4f4f0;font:700 5vw/1.25 system-ui;text-align:center}
#b{position:fixed;left:0;bottom:0;height:6px;background:#f4f4f0;width:0}#c{position:fixed;right:24px;bottom:20px;font:500 16px system-ui;color:#888}
button{font:600 20px system-ui;padding:14px 22px;border:0;border-radius:10px;cursor:pointer}</style>
<main id="t"><button>Play the words</button></main><i id="b"></i><span id="c"></span>%AUDIO%
<script>const W=%WORDS%,END=%END%,t=document.querySelector("#t"),a=document.querySelector("audio");
function play(){const s=performance.now();if(a){a.currentTime=0;a.play()}(function f(){const x=(performance.now()-s)/1000;
t.innerText=W.filter(w=>x>=w.in&&x<w.out).map(w=>w.line).join("\\n");b.style.width=100*Math.min(1,x/END)+"%";c.textContent=x.toFixed(1)+" s";
if(x<END)requestAnimationFrame(f);else{if(a)a.pause();t.innerHTML="<button>Again</button>";t.firstChild.onclick=play}})()}
t.firstChild.onclick=play</script>
"""


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("shots")
    ap.add_argument("--play", metavar="HTML")
    ap.add_argument("--music", help="audio file played with the words (referenced, not copied)")
    o = ap.parse_args()
    text = open(o.shots, encoding="utf-8").read()
    errors, warnings = check(text)
    lines = words(text)
    for w in lines:
        print(f'{w["in"]:6.2f}-{w["out"]:<6.2f} read {need(w["line"]):.2f} of {w["out"] - w["in"]:.2f} s  {len(w["changes"])} change(s)  {w["line"]}')
    if o.play and lines:
        audio = f'<audio src="{html.escape(os.path.relpath(o.music, os.path.dirname(os.path.abspath(o.play))))}"></audio>' if o.music else ""
        page = PAGE.replace("%AUDIO%", audio).replace("%WORDS%", json.dumps(lines, ensure_ascii=False).replace("</", "<\\/")).replace("%END%", str(max(w["out"] for w in lines)))
        open(o.play, "w", encoding="utf-8").write(page)
        print("words alone:", o.play)
    for w in warnings:
        print("warning:", w)
    for e in errors:
        print("error:", e)
    print(f"plan: {len(errors)} error(s), {len(warnings)} warning(s), {len(lines)} line(s)")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
