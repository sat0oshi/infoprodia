#!/usr/bin/env python3
"""Project checks that `hyperframes check` does not make, for a ui-motion project.

  python3 scripts/preflight.py <project-dir>

Errors (exit 1):
  - an id used twice across index.html and compositions/*.html. The renderer puts a <video>'s
    frames into the FIRST element with its id: the snapshot looks right, the render shows a blank tile.
  - kColor/kSet/kType/kCount/kDraw/kWrite called but assets/kit/motion.js not loaded.
  - brand.css linked before kit.css (the brand is then overridden by the kit defaults).
  - a font family in brand.css with no file under assets/kit/fonts.
Warnings:
  - a hex or rgb colour inside a GSAP tween: use kColor("...") so the film follows the brand.
  - assets/kit/brand.css exists but no page links it.
"""
import collections
import glob
import os
import re
import sys


def main():
    if len(sys.argv) != 2 or not os.path.isdir(sys.argv[1]):
        sys.exit(__doc__)
    root = sys.argv[1]
    pages = [os.path.join(root, "index.html")] + sorted(glob.glob(os.path.join(root, "compositions", "*.html")))
    pages = [p for p in pages if os.path.isfile(p)]
    if not pages:
        sys.exit(f"preflight: no index.html in {root}")
    errors, warnings = [], []
    ids = collections.defaultdict(list)
    alltext = ""
    for p in pages:
        s = open(p, encoding="utf-8").read()
        alltext += s
        rel = os.path.relpath(p, root)
        for m in re.finditer(r'(?<![\w-])id\s*=\s*"([^"]+)"', s):
            ids[m.group(1)].append(f"{rel}:{s.count(chr(10), 0, m.start()) + 1}")
        for m in re.finditer(r'(backgroundColor|color|borderColor|fill|stroke|boxShadow|background)\s*:\s*["\'`][^"\'`]*(#[0-9a-fA-F]{3,8}\b|rgba?\()', s):
            line = s.count("\n", 0, m.start()) + 1
            warnings.append(f"{rel}:{line}: colour written in a tween ({m.group(1)}); use kColor(\"accent\" | \"ok-bg\" | ...) so it follows brand.css")
        links = [m.group(1) for m in re.finditer(r'<link[^>]+href="([^"]+\.css)"', s)]
        k = [i for i, h in enumerate(links) if h.endswith("kit/kit.css")]
        b = [i for i, h in enumerate(links) if h.endswith("kit/brand.css")]
        if b and (not k or b[0] < k[0]):
            errors.append(f"{rel}: brand.css is linked before kit.css (or kit.css is missing): link kit.css first")
    for name, where in ids.items():
        if len(where) > 1 and name != "root":   # each scene file's #root is required by HyperFrames
            errors.append(f'id "{name}" used {len(where)} times: {", ".join(where)}. Ids must be unique across the whole project')
    if re.search(r"\bk(Color|Set|Type|Count|Draw|Write)\s*\(", alltext) and "kit/motion.js" not in alltext:
        errors.append("kit helpers are called but assets/kit/motion.js is not loaded: add <script src=\"assets/kit/motion.js\"></script> after GSAP")
    brand = os.path.join(root, "assets", "kit", "brand.css")
    if os.path.isfile(brand):
        if "kit/brand.css" not in alltext:
            warnings.append("assets/kit/brand.css exists but no page links it: add it right after kit.css")
        bs = open(brand, encoding="utf-8").read()
        for m in re.finditer(r'url\("([^"]+)"\)', bs):
            if not os.path.isfile(os.path.join(root, "assets", "kit", m.group(1))):
                errors.append(f"brand.css points to a missing font file: assets/kit/{m.group(1)}")
        fam = re.search(r'--k-font:\s*"([^"]+)"', bs)
        if fam and f'font-family: "{fam.group(1)}"' not in bs:
            warnings.append(f'brand.css sets --k-font "{fam.group(1)}" with no @font-face: the render falls back unless HyperFrames bundles it')
    for e in errors:
        print("error:", e)
    for w in warnings:
        print("warning:", w)
    print(f"preflight: {len(errors)} error(s), {len(warnings)} warning(s), {len(pages)} page(s)")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
