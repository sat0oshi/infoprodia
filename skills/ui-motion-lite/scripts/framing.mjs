#!/usr/bin/env node
// Finds words the frame edge cuts, or that sit inside the 4 % word margin, text that leaves, crowds or is cut
// by its own box, and text hard to read on the picture or the strokes behind it, anywhere in the film.
//
//   node scripts/framing.mjs <project> [--step 0.1] [--hold 0.3] [--margin 0.04] [--clear 24] [--zones 200,250] [--ignore ".marquee,#ticker"] [--text off] [--json]
//
// Seeks the film like the renderer (every --step seconds), takes every visible word (a range per word, after
// the camera's transforms and its containers' overflow clipping) and checks it against the frame:
//   cut     part of the word inside the frame, part outside (half-read words, the window's dots, the URL)
//   margin  wholly inside but closer than --margin × the short side to an edge (43 px at 1080)
// A word that only crosses the edge while it moves (a scroll, a push in flight) is fine: it fails when the
// problem holds --hold seconds or more. Words fully out of frame, or under 15 % opacity, are skipped.
// Mark an intended bleed (a marquee, a decorative word) with data-frame-ok, or pass --ignore.
// Also checks the notification (.k-notif, or [data-notif]) while it shows (SKILL §6):
//   notif   a word within --clear px of it (24), or the edge of a card, row, field or panel inside the window
//           (a backdrop dimmed under 0.35 opacity, or masked by a clip-path, is not covered content)
//           passing under it; the window's own edge is the one edge it may cross, and a panel that holds it
//           whole (it sits over an empty part) is fine
//   cursor  the cursor (.k-cursor) resting part in, part out of frame
//   zone    on a 9:16 frame, a word resting in the platform's interface bands (TikTok, Reels, Shorts: the top
//           200 px and the bottom 250 px at 1920, scaled to the height), where captions and buttons cover it;
//           --zones TOP,BOTTOM in px at 1920 for other bands, --zones 0 to skip
// And, for a film over 6 s, the direction (SKILL §2): the size of the text on screen, every --step seconds,
//   hero    the longest stretch where no word is "hero" size (6 % of the short side on screen, 65 px at 1080):
//           at most 2.5 s, or the film is one wide shot of a whole UI (an agency film measured 2.4 s)
//   scale   the 90th / 10th percentile of the median text size per frame: at least 2 (close-ups and wides
//           alternate; the same film measured 5.1, a one-framing film 1.2)
// Frames with no text (a picture, a logo drawn in SVG) count as hero frames.
// Text in its box (references/text.md; --text off to skip), measured on screen against the nearest ancestor that draws
// a box (background, border or a soft shadow; a box drawn by borders only is judged on its bordered sides). Sideways a
// word counts its own width; up and down its letters' core (0.7 em around the line's middle), 0.9 em for clipped:
//   spill     a word past the inner edge of its box (a label leaving its pill, card or button), or past the edge of
//             a box around that one (a nowrap pill leaving its card)
//   overflow  a word past the content width of its own block (nowrap text, a fixed width too narrow): it runs into
//             the next column even where no box is drawn
//   pad       inside its box but closer than 0.4 em to a side or 0.15 em to the top or bottom (cramped padding;
//             text of 3 characters or fewer in a fixed tile, an avatar or a step number is not judged)
//   clipped   part of a word cut by a container's overflow or clip-path, held still (a moving mask is a reveal)
//   truncated an ellipsis or a line clamp hides part of the text
//   overlap   two words of different elements, on the same surface, drawn over each other
//   straddle  a word half over the edge of a box it is not inside (a label placed across a card's edge)
//   wrap      a one-line control (pill, tag, button, chip) wraps to two lines
//   broken    one word split across two lines
//   legible   a word hard to read on what is behind it (a picture, a video, glowing SVG strokes, a light ground).
//             Every 0.2 s a screenshot with the letters emptied gives the pixels behind each word, read in windows
//             0.6 em wide (a letter): the text colour against the darkest and lightest tenth behind the letters
//             must reach 3:1, and 4.5:1 where that ground contrasts with itself more than the text does with it
//             (a bright stroke on a dark plate). With a text-shadow or a stroke, 3:1 against the median. Fails
//             when held 0.5 s (a colour or a ground in transition is shorter), --hold if longer. Opacity is not
//             judged (a dimmed backdrop), nor letters under a cursor or a panel, gradient text, SVG text, or
//             text under 1.5 % of the short side (16 px at 1080).
// A word under 35 % opacity (dimmed), or inside [data-text-ok] / [data-frame-ok], is not checked; nor is text under a
// rotated or 3D-turned element (listed at the end). Exit 1 on a failure.
import { open } from "./lib/page.mjs";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { inflateSync } from "node:zlib";

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const dir = resolve(args.find((a, i) => !a.startsWith("--") && !(i && args[i - 1].startsWith("--") && args[i - 1] !== "--json")) || "");
if (!existsSync(join(dir, "index.html"))) { console.error("usage: node scripts/framing.mjs <project> [--step 0.1] [--hold 0.3] [--margin 0.04] [--clear 24] [--zones 200,250] [--ignore sel] [--text off] [--json]"); process.exit(2); }
const step = Number(opt("--step", 0.1)), hold = Number(opt("--hold", 0.3)), marginK = Number(opt("--margin", 0.04));
const ignore = opt("--ignore", ""), clear = Number(opt("--clear", 24)), textOn = opt("--text", "on") !== "off";
// text in its box: least gap between a word's em box and its box's inner edge, in em of the word's on-screen size
const PAD_X = 0.4, PAD_Y = 0.15;
// legible: text against the pixels behind it, every LG_STEP seconds. A screenshot with every glyph's fill made
// transparent (shadows, boxes and whatever lies over the text stay) holds what is behind the letters; where a word
// could fail, a second one with the fill magenta shows where its letters are seen (the two differ there). Read one
// pixel in two each way, each word in windows LG_TILE em wide (about a letter).
const LG_TILE = 0.6, LG_MIN = 3, LG_BUSY = 4.5, LG_FS = 0.015, LG_HOLD = 0.5, LG_STEP = 0.2;
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const lumOf = (r, g, b) => 0.2126 * LIN[r] + 0.7152 * LIN[g] + 0.0722 * LIN[b];
// a PNG as Chrome writes it (8-bit RGB or RGBA, not interlaced) → { w, h, bpp, row: bytes per row, d }: pixel x,y at d[y * row + 1 + x * bpp]
const png = (buf) => {
  buf = Buffer.from(buf);
  let w = 0, h = 0, bpp = 0;
  const idat = [];
  for (let p = 8; p < buf.length; ) {
    const n = buf.readUInt32BE(p), type = buf.toString("latin1", p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + n);
    if (type === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bpp = d[9] === 6 ? 4 : d[9] === 2 ? 3 : 0; if (!bpp || d[8] !== 8 || d[12]) throw new Error("legible: unexpected PNG format from the screenshot"); }
    else if (type === "IDAT") idat.push(d);
    p += 12 + n;
  }
  const d = inflateSync(Buffer.concat(idat)), row = w * bpp + 1;
  for (let y = 0; y < h; y++) {
    const f = d[y * row], o = y * row + 1, u = o - row;
    for (let x = 0; x < row - 1; x++) {
      const a = x >= bpp ? d[o + x - bpp] : 0, b = y ? d[u + x] : 0, c = y && x >= bpp ? d[u + x - bpp] : 0;
      if (f === 1) d[o + x] += a;
      else if (f === 2) d[o + x] += b;
      else if (f === 3) d[o + x] += (a + b) >> 1;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); d[o + x] += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
    }
  }
  return { w, h, bpp, row, d };
};
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

const film = await open(dir);
const { width: W, height: H } = film.size, M = marginK * Math.min(W, H);
// interface bands of a vertical feed, in px at 1920 scaled to the frame's height; none on other ratios
const zArg = opt("--zones", H / W > 1.7 ? "200,250" : "0"), Z = zArg === "0" ? null : zArg.split(",").map((v) => (Number(v) * H) / 1920);
const lgEvery = Math.max(1, Math.round(LG_STEP / step));
let lgLast = [];
const runs = new Map(); // key → { word, where, kind, from, to, edge, box }
const tiltedAll = new Set(); // text under a rotated or 3D-turned element: its box checks are skipped
const frames = []; // [t, on-screen font size (px) of each visible label, fully in frame]
// legible: the words of one sample ({ word, where, fs, r, c, a, aided }) against the picture behind them
const legible = async (items) => {
  const out = [];
  if (!items.length) return out;
  const bx = Math.floor(Math.min(...items.map((i) => i.r[0]))), by = Math.floor(Math.min(...items.map((i) => i.r[1])));
  const bw = Math.ceil(Math.max(...items.map((i) => i.r[2]))) - bx, bh = Math.ceil(Math.max(...items.map((i) => i.r[3]))) - by;
  const fill = (c) => film.page.evaluate((c) => {
    let s = document.getElementById("__lg");
    if (!s) { s = document.createElement("style"); s.id = "__lg"; document.head.append(s); }
    s.textContent = c ? `*,*::before,*::after{-webkit-text-fill-color:${c}!important}` : "";
  }, c);
  const shot = async (c) => { await fill(c); return png(await film.page.screenshot({ type: "png", clip: { x: bx, y: by, width: bw, height: bh }, captureBeyondViewport: false, optimizeForSpeed: true })); };
  // m: the magenta shot. Without it every pixel of the word's box is read and its darkest and lightest stand for the
  // ground (no letter mask): true as soon as one window could fail, and only then is the second shot worth taking.
  const scan = (img, m) => {
    const K = img.w / bw, { d, row, bpp } = img, seen = new Set(); // K: image pixels per CSS pixel
    for (const it of items) {
      const X0 = Math.max(0, Math.round((it.r[0] - bx) * K)), X1 = Math.min(img.w, Math.round((it.r[2] - bx) * K)), Y0 = Math.max(0, Math.round((it.r[1] - by) * K)), Y1 = Math.min(img.h, Math.round((it.r[3] - by) * K));
      if (X1 - X0 < 6 || Y1 - Y0 < 6) continue;
      const Lt = lumOf(...it.c), tw = Math.max(8, Math.round(LG_TILE * it.fs * K)), on = (Lb) => ratio(it.a * Lt + (1 - it.a) * Lb, Lb);
      let worst = null;
      for (let x = X0, xe = 0; xe < X1; x += tw >> 1) {
        xe = Math.min(X1, x + tw);
        const all = Math.ceil((xe - x) / 2) * Math.ceil((Y1 - Y0) / 2);
        let v = new Float32Array(all), n = 0;
        // what is behind the letters, where they show (a cursor or a panel over the word hides them: nothing to read there)
        for (let y = Y0; y < Y1; y += 2) for (let k = x; k < xe; k += 2) { const i = y * row + 1 + k * bpp; if (!m || Math.abs(d[i] - m[i]) + Math.abs(d[i + 1] - m[i + 1]) + Math.abs(d[i + 2] - m[i + 2]) >= 24) v[n++] = lumOf(d[i], d[i + 1], d[i + 2]); }
        if (m && n < Math.max(8, 0.03 * all)) continue;
        v = v.subarray(0, n).sort();
        const q = (f) => v[Math.round(f * (n - 1))];
        // the text against the dark and the light parts behind it (their median when a shadow or a stroke carries it),
        // and the contrast of those parts with each other: a ground busier than the text is strong hides the letters
        const lo = q(!m ? 0 : it.aided ? 0.5 : 0.1), hi = q(!m ? 1 : it.aided ? 0.5 : 0.9), c = Math.min(on(lo), on(hi)), bg = ratio(lo, hi);
        const need = c < LG_MIN || bg <= c ? LG_MIN : LG_BUSY;
        if (!m && (c < need || (Lt > lo && Lt < hi))) return true;
        if (c < need && (!worst || c < worst.px)) worst = { px: +c.toFixed(2), need, bg: +bg.toFixed(1) };
      }
      const key = `${it.where}|${it.word}`;
      if (worst && !seen.has(key)) { seen.add(key); out.push({ word: it.word, where: it.where, kind: "legible", edge: "text", gap: 0, size: Math.round(it.fs), ...worst }); }
    }
    return false;
  };
  try { const img = await shot("transparent"); if (scan(img, null)) scan(img, (await shot("#f0f")).d); } finally { await fill(""); }
  return out;
};
try {
  const root = await film.page.evaluate(() => { const r = document.querySelector("[data-composition-id]").getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
  if (Math.abs(root[0]) > 1 || Math.abs(root[1]) > 1 || Math.abs(root[2] - W) > 1) throw new Error(`the root composition is not at 0,0 ${W}×${H} in the page (${root.map(Math.round)})`);
  for (let t = 0; t < film.duration - 1e-6; t += step) {
    await film.seek(+t.toFixed(3));
    const hits = await film.page.evaluate(({ W, H, M, Z, ignore, clear, textOn, PAD_X, PAD_Y, HERO, LG_FS }) => {
      const out = [], sizes = [], lg = [], skip = ignore ? [...document.querySelectorAll(ignore)] : [];
      const style = new Map(), cs = (e) => style.get(e) || (style.set(e, getComputedStyle(e)), style.get(e));
      // clip-path inset() and circle() as a screen box (masks, wipes, kMask): what it hides is not on screen
      const clipBox = (e, cp) => {
        const r = e.getBoundingClientRect(), w = e.offsetWidth || r.width, k = w ? r.width / w : 1;
        const len = (v, ref) => (v.endsWith("%") ? (parseFloat(v) / 100) * ref : parseFloat(v) * k);
        let m = cp.match(/^inset\(([^)]*)\)/);
        if (m) {
          const v = m[1].split(/\s+round\s+/)[0].trim().split(/\s+/), [t, rr = t, b = t, l = rr] = v;
          return [r.left + len(l, r.width), r.top + len(t, r.height), r.right - len(rr, r.width), r.bottom - len(b, r.height)];
        }
        m = cp.match(/^circle\(([^)]*)\)/);
        if (m) {
          const [rad, at = "50% 50%"] = m[1].split(/\s+at\s+/), [ax, ay = ax] = at.trim().split(/\s+/);
          const R = len(rad.trim() || "50%", Math.hypot(r.width, r.height) / Math.SQRT2), cx = r.left + len(ax, r.width), cy = r.top + len(ay, r.height);
          return [cx - R, cy - R, cx + R, cy + R];
        }
        return null;
      };
      const label = (e) => { const c = e.closest("[id]"); return (c ? "#" + c.id : e.tagName.toLowerCase()) + (c === e ? "" : " " + e.tagName.toLowerCase() + (e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/)[0] : "")); };
      // ---- text in its box: helpers ----
      const rootEl = document.querySelector("[data-composition-id]");
      const alphaOf = (c) => {
        if (!c || c === "transparent") return 0;
        let m = c.match(/\/\s*([\d.]+)(%?)\s*\)\s*$/); // rgb(… / a), oklch(… / a), color(… / a)
        if (m) return parseFloat(m[1]) / (m[2] ? 100 : 1);
        m = c.match(/^rgba\(([^)]+)\)/);
        if (m) { const p = m[1].split(","); return p.length > 3 ? parseFloat(p[3]) : 1; }
        return 1;
      };
      const inlineEl = (e) => /^(inline|contents)$/.test(cs(e).display);
      const sides = (s) => [s.borderLeftWidth, s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth].map(parseFloat);
      // the sides whose border shows (a width, a style, a colour that is not transparent)
      const drawn = (s) => ["Left", "Top", "Right", "Bottom"].map((d) => parseFloat(s[`border${d}Width`]) > 0 && !/none|hidden/.test(s[`border${d}Style`]) && alphaOf(s[`border${d}Color`]) > 0.05);
      // a shadow draws a box when one visible layer is soft or spread; an offset-only hairline (0 1px 0) is a rule, not a box
      const shadowShows = (v) => !!v && v !== "none" && v.split(/,(?![^(]*\))/).some((l) => {
        const c = l.match(/[a-z]+\([^)]*\)/);
        if (c && alphaOf(c[0]) <= 0.05) return false;
        const n = (l.replace(/[a-z]+\([^)]*\)/g, "").match(/-?[\d.]+px/g) || []).map(parseFloat);
        return (n[2] || 0) > 1 || (n[3] || 0) > 0.5;
      });
      // a box the eye reads as a block: [visible left, top, right, bottom] sides, or null. A faint tint (under 20 %, no
      // border, no shadow: a hover band) is not a block; borders alone draw only their own sides.
      const boxSides = (e) => {
        if (e === rootEl || e === document.body || e === document.documentElement || e instanceof SVGElement || inlineEl(e)) return null;
        const s = cs(e);
        // an inline-block inside running text (a highlighted word) is part of the line, not a box
        if (/^inline/.test(s.display) && e.parentElement && [...e.parentElement.childNodes].some((c) => c.nodeType === 3 && /\S/.test(c.data))) return null;
        if (/text/.test(s.webkitBackgroundClip || s.backgroundClip || "") || /blur\(\s*([4-9]|\d\d)/.test(s.filter) || s.mixBlendMode !== "normal") return null; // gradient text, a glow: not a block
        const b = drawn(s);
        // a radial gradient alone fades out: a glow with no edge, not a block
        const image = /(linear-gradient|conic-gradient|url|image-set)\(/.test(s.backgroundImage);
        // a fill the same colour as what lies behind it draws no edge (a black band on a black ground)
        let fill = alphaOf(s.backgroundColor) >= 0.2;
        if (fill && !image) { let p = e.parentElement; while (p && p !== document.documentElement && alphaOf(cs(p).backgroundColor) < 0.05 && cs(p).backgroundImage === "none") p = p.parentElement; if (p && cs(p).backgroundImage === "none" && cs(p).backgroundColor === s.backgroundColor) fill = false; }
        if (fill || image || shadowShows(s.boxShadow)) return [true, true, true, true];
        return b.some(Boolean) ? b : null;
      };
      const opaque = (e) => { const s = cs(e); return alphaOf(s.backgroundColor) >= 0.85 || (s.backgroundImage !== "none" && !inlineEl(e)) || (s.backdropFilter && s.backdropFilter !== "none"); };
      const surfaceOf = (e) => { for (; e && e !== document.documentElement; e = e.parentElement) if (e !== rootEl && e !== document.body && !(e instanceof SVGElement) && opaque(e)) return e; return rootEl; };
      const tiltOf = (s) => { const mt = s.transform.match(/^matrix\(([^,]+),([^,]+),([^,]+)/); return (mt && (Math.abs(parseFloat(mt[2])) > 0.01 || Math.abs(parseFloat(mt[3])) > 0.01)) || /^matrix3d/.test(s.transform) || (s.rotate && s.rotate !== "none" && parseFloat(s.rotate) !== 0); };
      const tiltedEl = (e) => { for (; e && e !== document.documentElement; e = e.parentElement) if (tiltOf(cs(e))) return true; return false; };
      const visRect = (e) => {
        const r = e.getBoundingClientRect(); let v = [r.left, r.top, r.right, r.bottom];
        for (let p = e; p && p !== document.documentElement; p = p.parentElement) {
          const s = cs(p);
          if (p !== e && /(hidden|clip)/.test(s.overflowX + s.overflowY)) { const q = p.getBoundingClientRect(); v = [Math.max(v[0], q.left), Math.max(v[1], q.top), Math.min(v[2], q.right), Math.min(v[3], q.bottom)]; }
          if (s.clipPath && s.clipPath !== "none") { const c = clipBox(p, s.clipPath); if (c) v = [Math.max(v[0], c[0]), Math.max(v[1], c[1]), Math.min(v[2], c[2]), Math.min(v[3], c[3])]; }
        }
        return v;
      };
      const tiltedText = new Set();
      // legible: a CSS colour as [r, g, b, alpha 0-255], whatever its syntax
      const rgba = (c) => {
        const m = window.__lgC || (window.__lgC = new Map());
        if (!m.has(c)) { const x = window.__lgX || (window.__lgX = document.createElement("canvas").getContext("2d", { willReadFrequently: true })); x.clearRect(0, 0, 1, 1); x.fillStyle = "#000"; x.fillStyle = c; x.fillRect(0, 0, 1, 1); m.set(c, [...x.getImageData(0, 0, 1, 1).data]); }
        return m.get(c);
      };
      // a shadow or a stroke that carries the letters over a picture
      const aidedBy = (s) => (parseFloat(s.webkitTextStrokeWidth) >= 1 && alphaOf(s.webkitTextStrokeColor) >= 0.3) || (s.textShadow !== "none" && s.textShadow.split(/,(?![^(]*\))/).some((l) => {
        const c = l.match(/[a-z]+\([^)]*\)/), n = (l.replace(/[a-z]+\([^)]*\)/g, "").match(/-?[\d.]+px/g) || []).map(parseFloat);
        return (!c || alphaOf(c[0]) >= 0.3) && ((n[2] || 0) >= 2 || Math.abs(n[0] || 0) >= 1 || Math.abs(n[1] || 0) >= 1);
      }));
      const scaleOf = (e) => { const r = e.getBoundingClientRect(); return e.offsetWidth ? r.width / e.offsetWidth : e.offsetHeight ? r.height / e.offsetHeight : 1; };
      const words = []; // visible words for the overlap and straddle checks
      const pills = new Map(); // one-line control → { where, fs, lines: Set }
      const truncated = new Set();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node = 0;
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement;
        if (!el || !/\S/.test(n.data) || el.closest("script,style,template,[data-frame-ok]") || skip.some((s) => s.contains(el))) continue;
        if (cs(el).visibility === "hidden") continue;
        let op = 1, clip = [-1e9, -1e9, 1e9, 1e9], tilted = false, picture = false; // picture: gradient text, its own or an ancestor's
        const clips = []; // [box, element] of every container that clips this text (its own overflow included)
        for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
          const s = cs(e);
          if (s.display === "none") { op = 0; break; }
          op *= parseFloat(s.opacity);
          // a rotated or skewed element: its boxes are not axis-aligned, the box checks do not apply
          if (tiltOf(s)) tilted = true;
          if (/text/.test(s.webkitBackgroundClip || s.backgroundClip || "")) picture = true;
          if (/(hidden|clip)/.test(s.overflowX + s.overflowY)) {
            const r = e.getBoundingClientRect();
            if (e !== el) clip = [Math.max(clip[0], r.left), Math.max(clip[1], r.top), Math.min(clip[2], r.right), Math.min(clip[3], r.bottom)];
            if (e !== rootEl && e !== document.body) clips.push([[r.left, r.top, r.right, r.bottom], e]);
          }
          if (s.clipPath && s.clipPath !== "none") { const c = clipBox(e, s.clipPath); if (c) { clip = [Math.max(clip[0], c[0]), Math.max(clip[1], c[1]), Math.min(clip[2], c[2]), Math.min(clip[3], c[3])]; clips.push([c, e]); } }
        }
        if (op < 0.15) continue;
        node++;
        // the text's block, its box, its surface and its size on screen (once per text node)
        const tb = textOn && op >= 0.35 && !tilted && !(el instanceof SVGElement) && !el.closest("[data-text-ok]");
        if (textOn && tilted && op >= 0.35) tiltedText.add(label(el));
        let blk = el; while (blk.parentElement && inlineEl(blk)) blk = blk.parentElement;
        let box = null, vis = null;
        for (let e = el; e && e !== rootEl && e !== document.body; e = e.parentElement) { const v = boxSides(e); if (v) { box = e; vis = v; break; } }
        // the boxes around that box, up to the first element placed on purpose (absolute or fixed: a notification over a window edge)
        const outers = [];
        if (box) for (let e = box; e.parentElement && e !== rootEl && e !== document.body; ) {
          if (/absolute|fixed/.test(cs(e).position)) break;
          e = e.parentElement;
          if (e === rootEl || e === document.body) break;
          const v = boxSides(e); if (v) { const q = e.getBoundingClientRect(); outers.push([[q.left, q.top, q.right, q.bottom], v, e]); }
        }
        const k = scaleOf(blk), fs = parseFloat(cs(el).fontSize) * k, surf = surfaceOf(el), where = label(el);
        let inner = null, content = null, boxWhere = "";
        // legible: its fill colour, unless the letters are a picture themselves (gradient text) or have no fill
        let ink = null;
        if (textOn && op >= 0.35 && fs >= LG_FS * Math.min(W, H) && !(el instanceof SVGElement) && !el.closest("[data-text-ok]") && !picture) {
          const c = rgba(cs(el).webkitTextFillColor);
          if (c[3] > 12) ink = { c: c.slice(0, 3), a: c[3] / 255, aided: !!aidedBy(cs(el)) };
        }
        if (tb && box) {
          const r = box.getBoundingClientRect(), kb = scaleOf(box), b = sides(cs(box)).map((v) => v * kb);
          inner = [r.left + b[0], r.top + b[1], r.right - b[2], r.bottom - b[3]];
          boxWhere = label(box);
          // a one-line control: pill-shaped (radius at least 35 % of its height, under 3.2 em tall) or a button or tag part
          const rr = cs(box).borderTopLeftRadius, rad = Math.min((/%/.test(rr) ? (parseFloat(rr) / 100) * Math.min(r.width, r.height) : parseFloat(rr) * kb) || 0, r.height / 2);
          // pill-shaped (wider than tall, radius at least 35 % of its height, under 3.2 em tall) or a kit control
          if ((rad >= 0.35 * r.height && r.width >= 1.4 * r.height && r.height < 3.2 * fs) || box.matches(".k-btn,.k-pill,.k-tag,.k-delta,.k-slot")) {
            if (!pills.has(box)) pills.set(box, { where: boxWhere, fs, lines: [] });
            else pills.get(box).fs = Math.max(pills.get(box).fs, fs);
          }
        }
        if (tb && blk.offsetWidth >= 2) {
          const r = blk.getBoundingClientRect(), s = cs(blk), kb = scaleOf(blk);
          content = [r.left + (parseFloat(s.borderLeftWidth) + parseFloat(s.paddingLeft)) * kb, r.right - (parseFloat(s.borderRightWidth) + parseFloat(s.paddingRight)) * kb];
          if (!truncated.has(blk) && ((s.textOverflow === "ellipsis" && /(hidden|clip)/.test(s.overflowX) && blk.scrollWidth > blk.clientWidth + 1) || (s.webkitLineClamp && s.webkitLineClamp !== "none" && blk.scrollHeight > blk.clientHeight + 1))) {
            truncated.add(blk);
            out.push({ word: blk.textContent.trim().split(/\s+/).slice(0, 4).join(" "), where: label(blk), kind: "truncated", edge: "text", gap: 0, size: Math.round(fs) });
          }
        }
        for (const m of n.data.matchAll(/\S+/g)) {
          const rg = document.createRange();
          rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
          const r = rg.getBoundingClientRect();
          if (r.width < 1 || r.height < 1) continue;
          const x0 = Math.max(r.left, clip[0]), y0 = Math.max(r.top, clip[1]), x1 = Math.min(r.right, clip[2]), y1 = Math.min(r.bottom, clip[3]);
          if (x1 - x0 < 1 || y1 - y0 < 1) continue; // hidden by its own container
          if (x1 <= 0 || y1 <= 0 || x0 >= W || y0 >= H) continue; // wholly out of frame
          if (ink) { const cy = (r.top + r.bottom) / 2, q = [Math.max(x0, 0), Math.max(y0, cy - 0.45 * fs, 0), Math.min(x1, W), Math.min(y1, cy + 0.45 * fs, H)]; if (q[2] - q[0] >= 6 && q[3] - q[1] >= 6) lg.push({ word: m[0], where, fs, r: q, ...ink }); }
          // a word wholly hidden by a container that clips (its own overflow included) is not on screen;
          // a truncated block is reported once, as truncated
          if (tb && !truncated.has(blk) && !clips.some(([c]) => Math.min(r.right, c[2]) - Math.max(r.left, c[0]) < 1 || Math.min(r.bottom, c[3]) - Math.max(r.top, c[1]) < 1)) {
            const cy = (r.top + r.bottom) / 2, e0 = cy - 0.45 * fs, e1 = cy + 0.45 * fs, tol = Math.max(1, 0.04 * fs); // 0.9 em: a display mask at line-height .9 is fine
            const c0 = cy - 0.35 * fs, c1 = cy + 0.35 * fs; // the letters' core: caps and x-height, not the font's line box
            const add = (kind, extra) => out.push({ word: m[0], where, kind, edge: "text", gap: 0, size: Math.round(fs), ...extra });
            // cut by a container (a kMask cache rising is a moving cut: not held, see the runs below)
            let cutBy = null;
            for (const [c, e] of clips) {
              const hid = Math.max(c[0] - r.left, c[1] - e0, r.right - c[2], e1 - c[3]);
              if (hid > tol && Math.min(r.right, c[2]) - Math.max(r.left, c[0]) >= 1 && Math.min(e1, c[3]) - Math.max(e0, c[1]) >= 1) { cutBy = [e, hid]; break; }
            }
            const lines = [...rg.getClientRects()].filter((q) => q.width >= 1);
            // a compound (porte-à-porte), a path or CJK text may break inside the run: not a broken word
            if (!/[-\u2010-\u2014\/]|[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(m[0]) && lines.length > 1 && Math.max(...lines.map((q) => q.top)) - Math.min(...lines.map((q) => q.top)) > 0.5 * fs) add("broken", { box: "" });
            if (cutBy) add("clipped", { box: label(cutBy[0]), px: Math.round(cutBy[1]), at: [r.left, cy, node] });
            else {
              let done = false;
              if (inner) {
                const past = [inner[0] - r.left, inner[1] - c0, r.right - inner[2], c1 - inner[3]].map((v, i) => (vis[i] ? v : -1e9));
                const worst = Math.max(...past);
                if (worst > tol) { add("spill", { box: boxWhere, px: Math.round(worst), edge: ["left", "top", "right", "bottom"][past.indexOf(worst)] }); done = true; }
              }
              if (!done) for (const [q, v, e] of outers) {
                const past = [q[0] - r.left, q[1] - c0, r.right - q[2], c1 - q[3]].map((x, i) => (v[i] ? x : -1e9)), worst = Math.max(...past);
                if (worst > tol) { add("spill", { box: label(e), px: Math.round(worst), edge: ["left", "top", "right", "bottom"][past.indexOf(worst)] }); done = true; break; }
              }
              if (!done && content) {
                const over = Math.max(content[0] - r.left, r.right - content[1]);
                if (over > Math.max(2, 0.08 * fs)) { add("overflow", { box: label(blk), px: Math.round(over), edge: content[0] - r.left > r.right - content[1] ? "left" : "right" }); done = true; }
              }
              if (!done && inner && box.textContent.replace(/\s/g, "").length > 3) {
                // padding grows with the text up to hero size (6 % of the short side): a poster numeral needs a frame, not 0.4 em of itself
                const f = Math.min(fs, HERO * scaleOf(box));
                const g = [r.left - inner[0], c0 - inner[1], inner[2] - r.right, inner[3] - c1], need = [PAD_X, PAD_Y, PAD_X, PAD_Y].map((v) => v * f);
                let worst = -1;
                for (let i = 0; i < 4; i++) if (vis[i] && g[i] < need[i] - 0.5 && (worst < 0 || g[i] - need[i] < g[worst] - need[worst])) worst = i;
                if (worst >= 0) add("pad", { box: boxWhere, px: Math.round(g[worst]), need: Math.round(need[worst]), edge: ["left", "top", "right", "bottom"][worst] });
              }
            }
            if (box && pills.has(box)) pills.get(box).lines.push(cy);
            // the core of the letters (0.7 em tall) for overlaps: tight titles (line-height .86) do not touch
            let v = [r.left, c0, r.right, c1];
            for (const [c] of clips) v = [Math.max(v[0], c[0]), Math.max(v[1], c[1]), Math.min(v[2], c[2]), Math.min(v[3], c[3])];
            if (v[2] - v[0] >= 1 && v[3] - v[1] >= 1) words.push({ x0: v[0], x1: v[2], y0: v[1], y1: v[3], fs, surf, node, el, blk, where, word: m[0] });
          }
          if (op >= 0.5 && m.index === n.data.search(/\S/) && x0 >= 0 && y0 >= 0 && x1 <= W && y1 <= H) sizes.push(r.height / 1.2);
          const cut = x0 < 0 || y0 < 0 || x1 > W || y1 > H;
          const gap = Math.min(x0, y0, W - x1, H - y1);
          const zone = Z && !cut && gap >= M && (y0 < Z[0] || y1 > H - Z[1]);
          if (!cut && gap >= M && !zone) continue;
          const edge = zone ? (y0 < Z[0] ? "top" : "bottom") : [["left", x0], ["top", y0], ["right", W - x1], ["bottom", H - y1]].sort((a, b) => a[1] - b[1])[0][0];
          out.push({ word: m[0], where: label(el), kind: cut ? "cut" : zone ? "zone" : "margin", edge, gap: Math.round(gap), size: Math.round(r.height) });
        }
      }
      if (textOn) {
        // a cut copy laid over the same word (a two-tone word, a colour wipe) shows the word whole: not clipped
        for (let i = out.length - 1; i >= 0; i--) {
          const o = out[i];
          if (o.kind !== "clipped" || !o.at) continue;
          const [x, y, nd] = o.at;
          if (words.some((w) => w.word === o.word && w.node !== nd && Math.abs(w.x0 - x) < 0.2 * w.fs && Math.abs((w.y0 + w.y1) / 2 - y) < 0.2 * w.fs)) out.splice(i, 1);
          else delete o.at;
        }
        // overlap: two words of different text nodes on one surface, their letter cores crossing
        words.sort((a, b) => a.x0 - b.x0);
        const pairs = new Set();
        for (let i = 0; i < words.length; i++) {
          const a = words[i];
          for (let j = i + 1; j < words.length && words[j].x0 < a.x1; j++) {
            const b = words[j];
            if (a.node === b.node || a.surf !== b.surf) continue;
            if (a.word === b.word && Math.abs(a.fs - b.fs) < 0.1 * Math.min(a.fs, b.fs)) continue; // the same word drawn twice (a wipe in another colour)
            const f = Math.min(a.fs, b.fs), iw = Math.min(a.x1, b.x1) - b.x0, ih = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
            if (iw <= 0.1 * f || ih <= 0.1 * f) continue;
            const [p, q] = a.where <= b.where ? [a, b] : [b, a], key = `${p.where}|${q.where}`;
            if (pairs.has(key)) continue;
            pairs.add(key);
            out.push({ word: p.word, where: p.where, kind: "overlap", edge: "text", gap: -Math.round(Math.min(iw, ih)), size: Math.round(f), box: `${q.where} "${q.word}"` });
          }
        }
        // straddle: a word half over the edge of a block that sits on the same surface and does not hold it
        const blocks = [];
        for (const e of document.querySelectorAll("body *")) {
          if (e.closest("[data-frame-ok],[data-text-ok],.k-cursor,.k-ring") || !boxSides(e) || cs(e).visibility === "hidden") continue;
          let o = 1; for (let p = e; p && p !== document.documentElement; p = p.parentElement) { const s = cs(p); if (s.display === "none") { o = 0; break; } o *= parseFloat(s.opacity); }
          if (o < 0.35 || tiltedEl(e)) continue; // a turned block's bounding box is not its shape
          const v = visRect(e), r = { left: v[0], top: v[1], right: v[2], bottom: v[3] }; // the part its containers let show
          if (v[2] - v[0] < 8 || v[3] - v[1] < 8 || r.right <= 0 || r.bottom <= 0 || r.left >= W || r.top >= H) continue;
          blocks.push({ e, r, bare: !/\S/.test(e.textContent), surf: e.parentElement ? surfaceOf(e.parentElement) : rootEl });
        }
        const seenS = new Set();
        for (const w of words) {
          for (const b of blocks) {
            if (b.surf !== w.surf || b.e.contains(w.el) || w.blk.contains(b.e)) continue;
            // a bar with no text thinner than the word (a marker stroke, a progress track) is decoration under it
            if (b.bare && Math.min(b.r.right - b.r.left, b.r.bottom - b.r.top) < w.fs) continue;
            const r = b.r, ix = Math.min(w.x1, r.right) - Math.max(w.x0, r.left), iy = Math.min(w.y1, r.bottom) - Math.max(w.y0, r.top);
            if (ix <= 0.1 * w.fs || iy <= 0.1 * w.fs) continue;
            if (w.x0 >= r.left && w.x1 <= r.right && w.y0 >= r.top && w.y1 <= r.bottom) continue; // wholly on it: not across its edge
            const key = `${w.where}|${w.word}|${label(b.e)}`;
            if (seenS.has(key)) continue;
            seenS.add(key);
            out.push({ word: w.word, where: w.where, kind: "straddle", edge: "text", gap: 0, size: Math.round(w.fs), box: label(b.e) });
          }
        }
        // wrap: a one-line control whose words sit on two lines or more
        for (const p of pills.values()) {
          const ys = p.lines.sort((a, b) => a - b);
          let n = ys.length ? 1 : 0;
          for (let i = 1; i < ys.length; i++) if (ys[i] - ys[i - 1] > 0.6 * p.fs) n++;
          if (n > 1) out.push({ word: "", where: p.where, kind: "wrap", edge: "text", gap: 0, size: Math.round(p.fs), box: p.where, px: n });
        }
      }
      // the notification's clearance: words near it, inner panel edges under it
      const shown = (e) => { let op = 1; for (; e && e !== document.documentElement; e = e.parentElement) { const s = cs(e); if (s.display === "none" || s.visibility === "hidden") return 0; op *= parseFloat(s.opacity); } return op; };
      // a dimmed backdrop (kDim, under 0.35) or a layer masked by a clip-path is not content the notification covers
      const masked = (e, r) => { for (; e && e !== document.documentElement; e = e.parentElement) { const cp = cs(e).clipPath; if (cp && cp !== "none") { const c = clipBox(e, cp); if (c && (Math.min(r.right, c[2]) - Math.max(r.left, c[0]) < 1 || Math.min(r.bottom, c[3]) - Math.max(r.top, c[1]) < 1)) return true; } } return false; };
      const boxed = (e) => { const s = cs(e); return !/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor) || parseFloat(s.borderTopWidth) + parseFloat(s.borderBottomWidth) + parseFloat(s.borderLeftWidth) > 0 || s.boxShadow !== "none"; };
      for (const nf of document.querySelectorAll(".k-notif,[data-notif]")) {
        if (shown(nf) < 0.5) continue;
        const n = nf.getBoundingClientRect(), z = [n.left - clear, n.top - clear, n.right + clear, n.bottom + clear];
        const meets = (r) => r.right > z[0] && r.left < z[2] && r.bottom > z[1] && r.top < z[3];
        const sep = (r) => Math.round(Math.max(r.left - n.right, n.left - r.right, r.top - n.bottom, n.top - r.bottom)); // < 0: overlap
        const seen = new Set();
        const walker2 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let t2 = walker2.nextNode(); t2; t2 = walker2.nextNode()) {
          const el = t2.parentElement;
          if (!el || !/\S/.test(t2.data) || nf.contains(el) || el.closest("script,style,template,[data-frame-ok],.k-cursor") || seen.has(el) || shown(el) < 0.35) continue;
          for (const m of t2.data.matchAll(/\S+/g)) {
            const rg = document.createRange(); rg.setStart(t2, m.index); rg.setEnd(t2, m.index + m[0].length);
            const r = rg.getBoundingClientRect();
            if (r.width >= 1 && meets(r) && !masked(el, r)) { seen.add(el); out.push({ word: m[0], where: label(el), kind: "notif", edge: "text", gap: sep(r), size: Math.round(r.height) }); break; }
          }
        }
        for (const win of document.querySelectorAll(".k-win")) for (const e of win.querySelectorAll("*")) {
          if (e.contains(nf) || nf.contains(e) || e.closest("[data-frame-ok],.k-cursor") || !boxed(e) || shown(e) < 0.35) continue;
          const r = e.getBoundingClientRect();
          if (r.width < 8 || r.height < 8 || !meets(r) || masked(e, r)) continue;
          if (r.left <= z[0] && r.top <= z[1] && r.right >= z[2] && r.bottom >= z[3]) continue; // holds it whole
          out.push({ word: "", where: label(e), kind: "notif", edge: "panel", gap: sep(r), size: 0 });
        }
      }
      // the cursor: wholly in or wholly out, never resting half out (it reads as a crop)
      for (const c of document.querySelectorAll(".k-cursor")) {
        if (shown(c) < 0.5) continue;
        const r = c.getBoundingClientRect();
        if (r.width < 1 || r.right <= 0 || r.bottom <= 0 || r.left >= W || r.top >= H) continue;
        if (r.left < 0 || r.top < 0 || r.right > W || r.bottom > H) {
          const edge = [["left", r.left], ["top", r.top], ["right", W - r.right], ["bottom", H - r.bottom]].sort((a, b) => a[1] - b[1])[0][0];
          out.push({ word: "", where: label(c), kind: "cursor", edge, gap: 0, size: 0 });
        }
      }
      return { out, sizes, lg, tilted: [...tiltedText] };
    }, { W, H, M, Z, ignore, clear, textOn, PAD_X, PAD_Y, HERO: 0.06 * Math.min(W, H), LG_FS });
    frames.push([t, hits.sizes]);
    // between two samples the last reading stands, so a run is not broken by the frames that were not shot
    if (frames.length % lgEvery === 1 % lgEvery) lgLast = await legible(hits.lg);
    hits.out.push(...lgLast);
    for (const x of hits.tilted) tiltedAll.add(x);
    const now = new Set();
    for (const h of hits.out) {
      const key = `${h.where}|${h.word}|${h.kind}|${h.box || ""}`;
      now.add(key);
      const r = runs.get(key);
      // a cut that changes between samples is a mask moving (a reveal), not a container cutting a word: start again
      if (r && r.open && h.kind === "clipped" && Math.abs(h.px - r.px) > 0.5) { r.spans.push([r.from, t]); r.from = t; r.px = h.px; }
      if (r && r.open) { r.to = t; r.gap = Math.min(r.gap, h.gap); if (h.kind === "legible") { if (h.px < r.px) Object.assign(r, { px: h.px, need: h.need, bg: h.bg }); } else if (h.px != null && h.kind !== "clipped") r.px = h.kind === "pad" ? Math.min(r.px, h.px) : Math.max(r.px, h.px); }
      else runs.set(key, { ...h, from: t, to: t, open: true, spans: [...(r?.spans || [])] });
    }
    for (const [k, r] of runs) if (r.open && !now.has(k)) { r.open = false; r.spans.push([r.from, r.to + step]); }
  }
  for (const r of runs.values()) if (r.open) { r.open = false; r.spans.push([r.from, Math.min(film.duration, r.to + step)]); }
} finally { await film.close(); }

const rows = [];
for (const r of runs.values()) for (const [a, b] of r.spans) rows.push({ word: r.word, where: r.where, kind: r.kind, edge: r.edge, gap: r.gap, box: r.box, px: r.px, need: r.need, bg: r.bg, from: +a.toFixed(2), to: +b.toFixed(2), held: +(b - a).toFixed(2) });
rows.sort((a, b) => a.from - b.from || a.where.localeCompare(b.where));
// a colour or a ground in transition (a sheet rising under a status bar) takes up to 0.5 s: legible fails from LG_HOLD
const holds = (r) => r.held >= (r.kind === "legible" ? Math.max(hold, LG_HOLD) : hold);
const fail = rows.filter(holds), passing = rows.filter((r) => !holds(r));
// direction: hero-size text and the spread of shot scales (films over 6 s; a 4-6 s card is one framing by design)
const HERO = 0.06 * Math.min(W, H), direction = { hero: null, scale: null, fail: [] };
if (film.duration > 6) {
  let run = 0, from = 0, best = [0, 0];
  for (const [t, s] of frames) {
    if (s.length && Math.max(...s) < HERO) { if (!run) from = t; run += step; if (run > best[0]) best = [run, from]; } else run = 0;
  }
  const med = frames.filter(([, s]) => s.length).map(([, s]) => s.slice().sort((a, b) => a - b)[s.length >> 1]).sort((a, b) => a - b);
  const q = (f) => med[Math.round(f * (med.length - 1))];
  direction.hero = { longest: +best[0].toFixed(1), at: +best[1].toFixed(1) };
  direction.scale = med.length ? { ratio: +(q(0.9) / q(0.1)).toFixed(2), p10: Math.round(q(0.1)), p90: Math.round(q(0.9)) } : null;
  if (best[0] > 2.5 + 1e-6) direction.fail.push(`${best[0].toFixed(1)} s from ${best[1].toFixed(1)} s with no word at hero size (${Math.round(HERO)} px on screen; at most 2.5 s): push in, isolate the piece at 1.6-2x, or cut to a type beat`);
  if (direction.scale && direction.scale.ratio < 2) direction.fail.push(`shot scales barely change (median text ${direction.scale.p10} -> ${direction.scale.p90} px, x${direction.scale.ratio}; at least x2): alternate the wide, the pane and the close-up`);
}
if (args.includes("--json")) console.log(JSON.stringify({ frame: [W, H], margin: Math.round(M), zones: Z && Z.map(Math.round), step, hold, fail, passing, direction }, null, 1));
else {
  // one line per element and span: its words together
  const group = (list) => {
    const g = new Map();
    for (const r of list) { const k = `${r.from}-${r.to} ${r.kind} ${r.edge} ${r.where} ${r.box || ""}`; (g.get(k) || g.set(k, { ...r, words: [] }).get(k)).words.push(r.word); }
    return [...g.values()];
  };
  const T = "references/text.md";
  const say = (r) => {
    const at = `FAIL ${r.from.toFixed(2)}-${r.to.toFixed(2)} s `, w = `"${r.words.slice(0, 6).join(" ")}${r.words.length > 6 ? " …" : ""}"`;
    switch (r.kind) {
      case "cursor": return `${at} cursor cut by the ${r.edge} edge  ${r.where} (wholly in frame while it rests, or gone)`;
      case "notif": return `${at} notification ${r.edge === "text" ? `within ${clear} px of text` : "over or near the edge of an inner panel"} (${r.gap < 0 ? "overlaps" : `${r.gap} px`}, needs ${clear})  ${r.where}${r.edge === "text" ? `: "${r.words.slice(0, 6).join(" ")}"` : ""} (SKILL §6: an empty zone, the window's outer edge only)`;
      case "zone": return `${at} in the ${r.edge} interface band (${Math.round(r.edge === "top" ? Z[0] : Z[1])} px: the platform's captions and buttons cover it)  ${r.where}: ${w}`;
      case "cut": case "margin": return `${at} ${r.kind === "cut" ? "cut by the" : "inside the margin at the"} ${r.edge} edge${r.kind === "margin" ? ` (${r.gap} px < ${Math.round(M)})` : ""}  ${r.where}: ${w}`;
      case "spill": return `${at} text leaves its box by ${r.px} px at the ${r.edge}  ${r.where}: ${w}  box ${r.box} (${T}: let the box grow with its text, or shorten the text)`;
      case "overflow": return `${at} text runs ${r.px} px past the ${r.edge} of its block  ${r.where}: ${w}  block ${r.box} (${T}: no fixed width around text, no nowrap in a column)`;
      case "pad": return `${at} text ${r.px} px from the ${r.edge} of its box, needs ${r.need} (${r.edge === "left" || r.edge === "right" ? PAD_X : PAD_Y} em)  ${r.where}: ${w}  box ${r.box} (${T}: padding from the role table)`;
      case "clipped": return `${at} text cut ${r.px} px by its container  ${r.where}: ${w}  by ${r.box} (${T}: the container's edge passes through gaps, never through a word)`;
      case "truncated": return `${at} text truncated by an ellipsis or a line clamp  ${r.where}: ${w} (${T}: write shorter text or give it room; a film never truncates)`;
      case "overlap": return `${at} text drawn over other text (${-r.gap} px)  ${r.where}: ${w}  and ${r.box} (${T}: lay them out in one flow with a gap, not by absolute positions)`;
      case "straddle": return `${at} text across the edge of a block it is not in  ${r.where}: ${w}  block ${r.box} (${T}: put the text inside the block, or clear of it)`;
      case "wrap": return `${at} one-line control wraps to ${r.px} lines  ${r.where} (${T}: white-space: nowrap and a width that follows the text)`;
      case "legible": return `${at} text hard to read on what is behind it (${r.px}:1 against it, needs ${r.need}:1${r.need > LG_MIN ? `: the ground under one letter varies ${r.bg}:1` : ""})  ${r.where}: ${w} (${T}: a flat backing or a shade under the text, or move it off the picture and the strokes)`;
      case "broken": return `${at} a word split across two lines  ${r.where}: ${w} (${T}: widen the column or shorten the word)`;
      default: return `${at} ${r.kind}  ${r.where}: ${w}`;
    }
  };
  for (const r of group(fail)) console.log(say(r));
  const brief = group(passing);
  if (tiltedAll.size) console.log(`text not checked in its box (under a rotated or 3D-turned element, look at it): ${[...tiltedAll].slice(0, 6).join(", ")}${tiltedAll.size > 6 ? ", …" : ""}`);
  if (brief.length) console.log(`${brief.length} brief problems under ${hold} s (words in motion: information, not a failure), e.g. ${brief.slice(0, 3).map((r) => `${r.from.toFixed(2)} s ${r.where} "${r.words[0]}"`).join("; ")}`);
  for (const d of direction.fail) console.log(`FAIL direction: ${d}`);
  if (direction.hero) console.log(`direction: longest stretch without hero-size text ${direction.hero.longest} s at ${direction.hero.at} s; shot scale x${direction.scale?.ratio ?? "-"} (median text ${direction.scale?.p10 ?? "-"} -> ${direction.scale?.p90 ?? "-"} px)`);
  console.log(fail.length || direction.fail.length ? `framing: ${group(fail).length} held problems, ${direction.fail.length} direction failures` : `framing: ok (${W}×${H}, margin ${Math.round(M)} px${Z ? `, interface bands ${Math.round(Z[0])} / ${Math.round(Z[1])} px` : ""}, every ${step} s)`);
}
if (film.errors.length) console.log(`page errors (the film may not be what renders): ${[...new Set(film.errors)].slice(0, 3).join(" | ")}`);
process.exit(fail.length || direction.fail.length || film.errors.length ? 1 : 0);
