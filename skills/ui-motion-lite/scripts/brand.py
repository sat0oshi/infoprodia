#!/usr/bin/env python3
"""Fit the ui-motion kit to a product's art direction.

Writes <kit>/brand.css (link it right after kit.css). Every kit part then takes the
brand's colours, font, corners and title style; nothing in kit.css is edited.
Derived greys and state colours are solved for contrast, and a report lists every
pair with its ratio. Exit code 1 if a pair the viewer must read stays under target.

  python3 scripts/brand.py --kit assets/kit --accent "#0f766e"
  python3 scripts/brand.py --kit assets/kit --accent "#ff5a1f" --ink "#1c1917" \\
      --font "Satoshi" --font-file brand/Satoshi-Variable.woff2 --font-weight "300 900" \\
      --radius 16 --button accent --em accent
  python3 scripts/brand.py --kit assets/kit --accent "#e11d48" --font "Inter" \\
      --font-file fonts/Inter-Regular.woff2:400 --font-file fonts/Inter-SemiBold.woff2:600
  python3 scripts/brand.py --kit assets/kit --mode dark --accent "#a3e635" --surface "#111113"
  python3 scripts/brand.py --kit assets/kit --look night --accent "#ff4d8d"

With --look NAME (a layer in <kit>/looks/NAME.css, linked between kit.css and brand.css) the look owns its
ground, depth, neutrals, states and shapes: brand.css then only writes the accent's family, plus what the
flags you pass explicitly change (--ink/--surface/--mode re-derive the neutrals, --ok/--wait the states,
--button, --tiles, --grounds, --radius*, --font, --em, --title-*). Mode, surface, ink, page, night and the
state colours default to the look's own values.

Only the stdlib. Colours: #rgb, #rrggbb or oklch(L C H) (L 0-1 or %, C, H in degrees; written to brand.css as hex,
because kit/motion.js kColor() reads hex/rgb only).
"""
import argparse
import os
import re
import shutil
import sys

WHITE, BLACK = (255, 255, 255), (0, 0, 0)


def oklch(L, C, H):
    """OKLCH to sRGB 0-255 (Ottosson), clipped to gamut."""
    import math
    a, b = C * math.cos(math.radians(H)), C * math.sin(math.radians(H))
    l_, m_, s_ = L + .3963377774 * a + .2158037573 * b, L - .1055613458 * a - .0638541728 * b, L - .0894841775 * a - 1.2914855480 * b
    l, m, s = l_ ** 3, m_ ** 3, s_ ** 3
    lin = (4.0767416621 * l - 3.3077115913 * m + .2309699292 * s,
           -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s,
           -.0041960863 * l - .7034186147 * m + 1.7076147010 * s)
    def g(v):
        v = max(0.0, min(1.0, v))
        return 255 * (12.92 * v if v <= .0031308 else 1.055 * v ** (1 / 2.4) - .055)
    return tuple(g(v) for v in lin)


def rgb(h):
    m = re.fullmatch(r"\s*oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*\)\s*", h, re.I)
    if m:
        return oklch(float(m.group(1)) / (100 if m.group(2) else 1), float(m.group(3)), float(m.group(4)))
    h = h.strip().lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    if not re.fullmatch(r"[0-9a-fA-F]{6}", h):
        sys.exit(f"brand.py: not a colour: #{h} (use #rgb, #rrggbb or oklch(L C H))")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def hx(c):
    return "#%02x%02x%02x" % tuple(max(0, min(255, round(v))) for v in c)


def mix(a, b, t):
    """t = share of b."""
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def lum(c):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (ch(v) for v in c)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def softest(fg, bg, target):
    """The colour on the fg→bg line closest to bg that still reaches target on bg."""
    lo, hi = 0.0, 1.0
    if contrast(fg, bg) < target:
        return fg
    for _ in range(30):
        mid = (lo + hi) / 2
        if contrast(mix(fg, bg, mid), bg) >= target:
            lo = mid
        else:
            hi = mid
    return mix(fg, bg, lo)


def reach(c, bg, target):
    """Move c toward black or white (whichever gains contrast on bg) until target."""
    if contrast(c, bg) >= target:
        return c
    end = BLACK if lum(bg) > 0.18 else WHITE
    lo, hi = 0.0, 1.0
    for _ in range(30):
        mid = (lo + hi) / 2
        if contrast(mix(c, end, mid), bg) >= target:
            hi = mid
        else:
            lo = mid
    return mix(c, end, hi)


def on(bg, ink, paper, target=4.5):
    """Text on a filled colour: the brand's own white (its surface, when light) if it reads, else white,
    else the brand ink, else the best of all."""
    light = paper if lum(paper) > .8 else WHITE
    for c in (light, WHITE, ink, paper):
        if contrast(c, bg) >= target:
            return c
    return max((WHITE, ink, paper, BLACK), key=lambda c: contrast(c, bg))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--kit", required=True, help="the project's kit folder (assets/kit)")
    ap.add_argument("--accent", required=True, help="the brand's main colour (buttons, selection, links)")
    ap.add_argument("--ink", help="text colour (default: near-black, or near-white in dark mode)")
    ap.add_argument("--surface", help="window / card colour (default: white, or #16161b in dark mode)")
    ap.add_argument("--page", help="background of title scenes (.k-cream); default derived from the accent")
    ap.add_argument("--look", help="the look layer the project links (kit/looks/<name>.css): keep its neutrals, depth and shapes")
    ap.add_argument("--mode", choices=("light", "dark"), default=None, help="default light, or the look's")
    ap.add_argument("--ok", default=None, help="success colour (default kit green #15a05a, or the look's)")
    ap.add_argument("--wait", default=None, help="pending colour (default kit amber #d97706, or the look's)")
    ap.add_argument("--font", help="font family name of the product UI")
    ap.add_argument("--font-file", action="append", default=[], help='woff2/woff/ttf/otf; repeat per file, with its weight after a colon for static fonts: Inter-Regular.woff2:400')
    ap.add_argument("--font-weight", default="400 700", help='weight or range the files cover, e.g. "400 700" or "500"')
    ap.add_argument("--font-italic", help="italic file of the same family (used by --em italic)")
    ap.add_argument("--em", choices=("serif", "italic", "accent", "bold"), default=None,
                    help="the title's accent word: kit serif italic, the brand font in italic, the brand font in the accent colour, or heavier")
    ap.add_argument("--title-weight", default=None, help="title weight (default 600)")
    ap.add_argument("--title-track", default=None, help="title letter-spacing; negative values need the = form: --title-track=-.03em")
    ap.add_argument("--radius", type=float, help="window corner radius in px at 1080 (kit: 30); cards and fields scale from it")
    ap.add_argument("--radius-card", type=float, help="card radius as the brand gives it (kit: 22); window and fields follow unless set")
    ap.add_argument("--radius-control", type=float, help="field / chip / rounded-button radius (kit: 18)")
    ap.add_argument("--on-accent", help="text colour on accent fills (buttons, selected items, tiles) when the brand names one, e.g. its off-white")
    ap.add_argument("--button", choices=("ink", "accent"), default=None, help="fill of the primary button (default ink)")
    ap.add_argument("--button-shape", choices=("pill", "rounded"), default=None, help="default pill")
    ap.add_argument("--tag-shape", choices=("pill", "rounded"), default=None, help="tags, pills and deltas: rounded uses the small radius (default pill)")
    ap.add_argument("--tiles", choices=("brand", "flat", "kit"), default=None,
                    help="brand: every icon tile in an accent gradient; flat: solid accent; kit: keep the kit's coloured presets")
    ap.add_argument("--grounds", choices=("brand", "kit"), default=None,
                    help="brand: every .k-stage ground from the accent; kit: keep g-* classes")
    a = ap.parse_args()

    explicit = {k for k, x in vars(a).items() if x not in (None, [])}
    look = {}
    if a.look:
        path = os.path.join(a.kit, "looks", a.look + ".css")
        if not os.path.isfile(path):
            sys.exit(f"brand.py: no look at {path} (copy the whole kit/ folder, looks/ included)")
        css = re.sub(r"/\*.*?\*/", "", open(path).read(), flags=re.S)
        for body in re.findall(r":root\s*\{(.*?)\}", css, re.S):
            look.update(re.findall(r"--k-([\w-]+)\s*:\s*([^;]+);", body))

    def look_colour(name):
        val = look.get(name, "").strip()
        try:
            return rgb(val) if re.fullmatch(r"#[0-9a-fA-F]{3,6}|oklch\(.*\)", val) else None
        except SystemExit:
            return None

    if a.look:
        LS, LI = look_colour("surface"), look_colour("ink")
        look_dark = LS is not None and lum(LS) < .2
        if a.mode == "light" and look_dark:
            print(f"warning: --mode light over the dark look {a.look}: windows and text turn light on its dark ground.", file=sys.stderr)
        a.mode = a.mode or ("dark" if look_dark else "light")
    a.mode = a.mode or "light"
    a.ok = a.ok or (hx(look_colour("ok")) if look_colour("ok") else "#15a05a")
    a.wait = a.wait or "#d97706"
    a.em = a.em or "serif"
    a.button = a.button or "ink"
    a.button_shape = a.button_shape or "pill"
    a.tag_shape = a.tag_shape or "pill"
    a.tiles = a.tiles or ("brand" if not a.look else None)
    a.grounds = a.grounds or ("brand" if not a.look else None)

    dark = a.mode == "dark"
    A = rgb(a.accent)
    S = rgb(a.surface) if a.surface else (LS if a.look and LS else (rgb("#16161b") if dark else WHITE))
    I = rgb(a.ink) if a.ink else (LI if a.look and LI else (rgb("#f4f4f6") if dark else rgb("#15151f")))
    if contrast(I, S) < 7:
        print(f"warning: ink on surface is {contrast(I, S):.2f}:1; body text wants 7:1 or more", file=sys.stderr)

    soft = mix(S, I, .035)
    v = {}
    v["ink"] = I
    v["ink-2"] = mix(I, S, .18)
    v["muted"] = softest(I, S, 5.6)
    v["faint"] = softest(I, soft, 4.6)
    v["off"] = softest(I, S, 4.6)
    v["url"] = softest(I, S, 4.6)   # the address sits on a surface-coloured chip
    v["col-head"] = softest(I, soft, 6.0)
    v["line"] = mix(S, I, .075 if not dark else .12)
    v["ghost"] = mix(S, I, .09 if not dark else .14)
    v["soft"] = soft
    v["surface"] = S
    v["bar-1"] = mix(S, I, .015 if not dark else .04)
    v["bar-2"] = mix(S, I, .055 if not dark else .075)
    v["hair"] = mix(S, I, .1 if not dark else .13)
    v["ctl-line"] = mix(S, I, .11 if not dark else .16)
    v["ink-line"] = mix(I, S, .1)

    v["accent"] = A
    v["accent-2"] = mix(A, WHITE, .42)
    v["on-accent"] = rgb(a.on_accent) if a.on_accent else on(A, I, S)
    tile_bg = A if a.tiles == "flat" else mix(A, v["accent-2"], .5)   # a look's own tiles: the report still checks this pair
    v["on-tile"] = rgb(a.on_accent) if a.on_accent else on(tile_bg, I, S, 3.0)
    v["tag-bg"] = mix(S, I, .06 if not dark else .1)   # neutral: the accent is kept for the action and the object shown
    v["tag-ink"] = reach(v["ink-2"], v["tag-bg"], 4.8)
    if a.button == "accent":
        v["btn-bg"], v["on-btn"] = A, v["on-accent"]
    else:
        v["btn-bg"], v["on-btn"] = I, S
    v["tip-bg"], v["on-tip"] = I, S
    v["disabled-bg"] = mix(S, I, .16)
    v["disabled-ink"] = softest(I, v["disabled-bg"], 4.6)

    OK, WAIT = rgb(a.ok), rgb(a.wait)
    v["ok"] = OK
    v["ok-bg"] = mix(S, OK, .12 if not dark else .14)
    v["ok-ink"] = reach(OK, v["ok-bg"], 4.8)
    v["ok-line"] = mix(v["ok-bg"], OK, .28)
    v["wait-bg"] = mix(S, WAIT, .12 if not dark else .14)
    v["wait-ink"] = reach(WAIT, v["wait-bg"], 4.8)

    if dark:
        base = mix(S, BLACK, .35)
        v["ground-1"], v["ground-2"] = mix(base, A, .1), mix(base, A, .2)
        v["night"] = mix(S, BLACK, .4)
        v["cream"] = rgb(a.page) if a.page else (look_colour("cream") or mix(S, A, .05))
    else:
        v["ground-1"], v["ground-2"] = mix(WHITE, A, .085), mix(WHITE, A, .2)
        v["night"] = I if lum(I) < .03 else rgb("#15151f")
        v["cream"] = rgb(a.page) if a.page else (look_colour("cream") or mix(WHITE, A, .04))
    v["night-em"] = reach(mix(A, WHITE, .35), v["night"], 4.5)
    v["em-color"] = reach(A, v["cream"], 3.0) if not dark else reach(A, v["cream"], 4.5)

    shadow = BLACK if dark else I
    glass = mix(S, WHITE, .06) if dark else S   # the notification's glass is the brand's white, not pure white

    # ---------- CSS ----------
    out = ["/* brand.css: generated by scripts/brand.py. Link it after kit.css. Re-run the script to change it; do not edit by hand. */"]
    cmd = " ".join(os.path.basename(x) if x.startswith("/") else x for x in sys.argv[1:])
    out.append(f"/* {cmd} */")

    fonts_dir = os.path.join(a.kit, "fonts")
    family = None
    if a.font_file:
        os.makedirs(fonts_dir, exist_ok=True)
        family = a.font or "Brand"
        for spec in a.font_file:
            m = re.fullmatch(r"(.+):(\d{3}(?: \d{3})?)", spec)
            f, weight = (m.group(1), m.group(2)) if m else (spec, a.font_weight)
            if not os.path.isfile(f):
                sys.exit(f"brand.py: font file not found: {f}")
            dst = "brand-" + os.path.basename(f)
            shutil.copyfile(f, os.path.join(fonts_dir, dst))
            fmt = {"woff2": "woff2", "woff": "woff", "ttf": "truetype", "otf": "opentype"}.get(dst.rsplit(".", 1)[-1].lower(), "woff2")
            out.append(f'@font-face {{ font-family: "{family}"; src: url("fonts/{dst}") format("{fmt}"); font-weight: {weight}; font-style: normal; }}')
        if a.font_italic:
            dst = "brand-" + os.path.basename(a.font_italic)
            shutil.copyfile(a.font_italic, os.path.join(fonts_dir, dst))
            out.append(f'@font-face {{ font-family: "{family}"; src: url("fonts/{dst}"); font-weight: {a.font_weight}; font-style: italic; }}')
    elif a.font:
        family = a.font
        print(f'warning: --font "{a.font}" without --font-file: the render only finds it if HyperFrames bundles it '
              "(see the hyperframes skill, references/format.md); otherwise pass the file.", file=sys.stderr)

    # Under a look, write only the accent's family and what an explicit flag changes; the look keeps the rest.
    neutral = {"ink", "ink-2", "muted", "faint", "off", "url", "col-head", "line", "ghost", "soft", "surface", "bar-1",
               "bar-2", "hair", "ctl-line", "ink-line", "tag-bg", "tag-ink", "tip-bg", "on-tip", "disabled-bg", "disabled-ink"}
    keep_out = set()
    if a.look:
        rederive = bool({"ink", "surface", "mode"} & explicit)
        if "grounds" not in explicit:
            keep_out |= {"ground-1", "ground-2"}
        if not rederive:
            keep_out |= neutral | {"night"}
        if not rederive and "page" not in explicit:
            keep_out.add("cream")
        if "ok" not in explicit:
            keep_out |= {"ok", "ok-bg", "ok-ink", "ok-line"}
        if "wait" not in explicit:
            keep_out |= {"wait-bg", "wait-ink"}
        if "button" not in explicit:
            keep_out |= {"btn-bg", "on-btn"}
        if "tiles" not in explicit and "on_accent" not in explicit:
            keep_out.add("on-tile")
    root = []
    for k, c in v.items():
        if k not in keep_out:
            root.append(f"--k-{k}: {hx(c)};")
    root.append(f"--k-accent-soft: rgba({', '.join(str(round(x)) for x in A)}, .12);")
    if not a.look or {"ink", "surface", "mode"} & explicit:
        root.append(f"--k-shadow: {', '.join(str(round(x)) for x in shadow)};")
        root.append(f"--k-glass: {', '.join(str(round(x)) for x in glass)};")
    if not a.look:
        root.append("--k-glow: " + ("rgba(255, 255, 255, .06)" if dark else "rgba(255, 255, 255, .95)") + ";")
        root.append("--k-edge: " + ("rgba(255, 255, 255, .09)" if dark else f"rgba({', '.join(str(round(x)) for x in I)}, .08)") + ";")
    if family:
        root.append(f'--k-font: "{family}", system-ui, sans-serif;')
    if a.title_weight:
        root.append(f"--k-title-weight: {a.title_weight};")
    if a.title_track:
        root.append(f"--k-title-track: {a.title_track};")
    if a.em == "italic":
        root.append("--k-em-font: var(--k-font); --k-em-style: italic; --k-em-weight: inherit; --k-em-track: inherit;")
        if family and not a.font_italic:
            print("warning: --em italic without --font-italic: the browser slants the upright font (faux italic).", file=sys.stderr)
    elif a.em == "accent":
        root.append("--k-em-font: var(--k-font); --k-em-style: normal; --k-em-weight: inherit; --k-em-track: inherit;")
    elif a.em == "bold":
        root.append("--k-em-font: var(--k-font); --k-em-style: normal; --k-em-weight: 800; --k-em-track: inherit; --k-em-color: inherit;")
    if a.radius is not None or a.radius_card is not None or a.radius_control is not None:
        card = a.radius_card if a.radius_card is not None else (a.radius * .73 if a.radius is not None else 22)
        win = a.radius if a.radius is not None else card * 1.36
        ctl = a.radius_control if a.radius_control is not None else card * .82
        sm = ctl * .78   # events, day cells, address chip
        root.append(f"--k-r-win: {round(win):g}px; --k-r-card: {round(card):g}px; --k-r-ctl: {round(ctl):g}px; --k-r-sm: {round(sm):g}px;")
    if a.button_shape == "rounded" and (not a.look or "button_shape" in explicit):
        root.append("--k-r-btn: var(--k-r-ctl);")
    if a.tag_shape == "rounded" and (not a.look or "tag_shape" in explicit):
        root.append("--k-r-tag: var(--k-r-sm);")

    out.append(":root {\n  " + "\n  ".join(root) + "\n}")
    if a.tiles == "brand":
        out.append('.k-tile, .k-tile[class*="t-"] { --c1: var(--k-accent-2); --c2: var(--k-accent); }')
    elif a.tiles == "flat":
        out.append('.k-tile, .k-tile[class*="t-"] { --c1: var(--k-accent); --c2: var(--k-accent); }')
    if a.grounds == "brand":
        out.append('.k-stage, .k-stage[class*="g-"] { --s1: var(--k-ground-1); --s2: var(--k-ground-2); }')
    if dark and not a.look:
        out.append(".k-bar i { box-shadow: inset 0 0 0 1.5px rgba(255, 255, 255, .12); }")
        out.append(".k-cursor path { fill: #15151f; stroke: #fff; }")

    dst = os.path.join(a.kit, "brand.css")
    with open(dst, "w") as fh:
        fh.write("\n".join(out) + "\n")

    # ---------- report ----------
    checks = [   # (name, fg, bg, target, the token the pair belongs to)
        ("text on window", v["ink"], S, 7.0, "ink"),
        ("secondary text on window", v["muted"], S, 4.5, "muted"),
        ("labels on soft panels", v["faint"], soft, 4.5, "faint"),
        ("address in the bar", v["url"], S, 4.5, "url"),
        ("text on accent (selected day, slot, event)", v["on-accent"], A, 4.5, "on-accent"),
        ("icon on tile", v["on-tile"], tile_bg, 3.0, "on-tile"),
        ("button label", v["on-btn"], v["btn-bg"], 4.5, "btn-bg"),
        ("tag text", v["tag-ink"], v["tag-bg"], 4.5, "tag-ink"),
        ("success text", v["ok-ink"], v["ok-bg"], 4.5, "ok-ink"),
        ("pending text", v["wait-ink"], v["wait-bg"], 4.5, "wait-ink"),
        ("disabled button", v["disabled-ink"], v["disabled-bg"], 4.5, "disabled-ink"),
        ("title accent word on title page", v["em-color"] if a.em != "bold" else v["ink"], v["cream"], 3.0, "em-color"),
        ("title accent word on night page", v["night-em"], v["night"], 4.5, "night-em"),
        ("accent ring / focus on window (graphic)", A, S, 3.0, "accent"),
    ]
    if a.look:   # pairs the look owns are its own business; a pair that mixes a kept colour is checked against the look's value only when readable
        checks = [c for c in checks if c[4] not in keep_out]
        print(f"  look {a.look}: kept from the look: {', '.join(sorted(keep_out)) or 'nothing'}")
    bad = 0
    print(f"wrote {dst}")
    for name, fg, bg, t, _ in checks:
        r = contrast(fg, bg)
        fatal = t >= 4.5
        flag = "ok " if r >= t else ("LOW" if fatal else "low")
        bad += fatal and r < t
        print(f"  {flag} {r:5.2f}:1 (≥{t:g})  {name}: {hx(fg)} on {hx(bg)}")
    if sum(abs(x - y) for x, y in zip(v["em-color"], A)) > 12 and a.em in ("serif", "italic", "accent"):
        print(f"  note: the title's accent word uses {hx(v['em-color'])}, the accent darkened to stay readable on the title page.")
    statics = [re.fullmatch(r"(.+):(\d{3})", f) for f in a.font_file]
    have = {int(m.group(2)) for m in statics if m}
    if have and len(have) == len(a.font_file):
        miss = [w for w in (400, 500, 600, 650, 700) if w not in have]
        if miss:
            print(f"  note: the kit sets weights 400 (body), 500 (fields, address), 600 (titles, buttons), 650 (figures); "
                  f"no file for {', '.join(map(str, miss))}: the nearest file renders them. Pass more weights or a variable file to be exact.")
    if hx(v["on-accent"]) not in ("#ffffff",):
        print(f"  note: text on the accent is {hx(v['on-accent'])} (white would be {contrast(WHITE, A):.2f}:1).")
    if bad:
        print(f"{bad} text pair(s) under target: pick another --accent/--ink/--surface or accept them knowingly.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
