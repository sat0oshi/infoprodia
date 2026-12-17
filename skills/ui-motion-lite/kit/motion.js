/* ui-motion kit helpers. Load after GSAP: <script src="assets/kit/motion.js"></script>.
   Everything here runs once, before the timeline is built, and only adds tweens to the timeline you pass:
   seekable, deterministic, no onUpdate on layout. */

/* Where an element sits in set coordinates (the layout inside the camera), from its offset chain.
   Transforms are ignored, so the answer does not depend on the camera or on gsap.set states.
   at = [0..1, 0..1]: which point of the box (default its centre). Use it for aim(), click targets and the cursor. */
function kSet(el, at = [0.5, 0.5], root = document.getElementById("cam")) {
  if (typeof el === "string") el = document.querySelector(el);
  if (!(el instanceof HTMLElement)) throw new Error("kSet: give it an HTML element; wrap an <svg> or SVG shape in a <div> and pass the div");
  let x = 0, y = 0, n = el;
  while (n && n !== root) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
  return [x + el.offsetWidth * at[0], y + el.offsetHeight * at[1]];
}

/* A spring as a GSAP ease, computed in closed form, so every frame is a pure function of time (seekable).
   Two ways to set it, as in Motion (motion.dev):
     kSpring(.5, .12)                          visualDuration (s) and bounce (0 = no overshoot, .3 = lively)
     kSpring({ stiffness: 200, damping: 40, mass: 1 })
   Returns { ease, duration }: spread it into the tween, tl.to(el, { x: 0, ...kSpring(.5, .12) }, t).
   duration is the time the spring takes to settle within 0.1 % of the move (longer than visualDuration
   when it bounces); the eye reads the move as done at about visualDuration.
   Presets by role are in references/measured.md ("Springs by role"). */
function kSpring(a = 0.5, bounce = 0.15) {
  let k, c, m = 1;
  if (typeof a === "object") ({ stiffness: k = 100, damping: c = 10, mass: m = 1 } = a);
  else {
    const root = (2 * Math.PI) / (a * 1.2);                  // Motion's visualDuration -> stiffness
    k = root * root;
    c = 2 * Math.min(1, Math.max(0.05, 1 - bounce)) * Math.sqrt(k);
  }
  const w = Math.sqrt(k / m), z = Math.min(1, c / (2 * Math.sqrt(k * m)));
  const wd = w * Math.sqrt(1 - z * z);
  const x = z < 1
    ? t => 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t))
    : t => 1 - Math.exp(-w * t) * (1 + w * t);
  let T = 0;                                                  // last time the curve is off by more than 0.1 %
  for (let t = 0; t < 6; t += 1 / 240) if (Math.abs(1 - x(t)) > 1e-3) T = t;
  const duration = Math.round((T + 1 / 240) * 1000) / 1000;
  return { duration, ease: p => (p >= 1 ? 1 : x(p * duration)) };
}

/* Sound cue: marks the moment a sound belongs to, on the timeline that shows it. Nothing plays here;
   `node scripts/sound.mjs <project>` reads every cue from the running film (sub-compositions included, in film
   time) and writes the <audio> clips so each sound peaks just after its picture. Call it where the visible
   cause happens: the cursor press, the notification landing, a cut. kType and kWrite add their own "type" cue.
   Kinds: click, tap, key, type (dur = typing span), pop, tick, notify, whoosh, impact, riser (see references/sound.md).
   gain: 0-1 against the kind's own level. Returns t. */
function kCue(tl, kind, t, { dur = 0, gain = 1 } = {}) {
  (window.__kCues = window.__kCues || []).push({ tl, kind, t, dur, gain });
  return t;
}

/* Typing: the text stays written in the HTML (editable); this reveals it one character at a time in a single
   text node, so the caret always sits right after the last character, spaces keep their width even in a flex box,
   and `hyperframes check` reads words, not letters (one span per letter would count each letter as a word). cps: seconds per character (0.022-0.045).
   data-ph="…" on the element: a placeholder shown until the first character. blur: when the caret goes.
   cue: true marks a `type` sound for the span, false none, a number is its gain (1.5 = louder). */
function kType(tl, el, t0, { cps = 0.035, caret = true, blur = null, cue = true } = {}) {
  if (typeof el === "string") el = document.querySelector(el);
  const chars = [...el.textContent]; el.textContent = "";
  if (el.dataset.ph) { const ph = document.createElement("span"); ph.className = "ph"; ph.textContent = el.dataset.ph; el.appendChild(ph); tl.set(ph, { display: "none" }, t0); }
  const out = document.createElement("span"); out.style.whiteSpace = "pre-wrap"; el.appendChild(out);
  let bar = null;
  if (caret) { bar = document.createElement("i"); bar.className = "k-caret"; el.appendChild(bar); gsap.set(bar, { opacity: 0 }); tl.set(bar, { opacity: 1 }, t0); }
  const o = { n: 0 }; // character i lands at t0 + (i + 1) * cps, as a function of time (seek-safe, like kCount)
  tl.to(o, { n: chars.length, duration: chars.length * cps, ease: "none", onUpdate: () => (out.textContent = chars.slice(0, Math.floor(o.n + 1e-6)).join("")) }, t0);
  if (bar && blur != null) tl.set(bar, { opacity: 0 }, blur);
  if (cue && chars.length > 1) kCue(tl, "type", t0 + cps, { dur: (chars.length - 1) * cps, gain: cue === true ? 1 : cue });
  return t0 + chars.length * cps; // when the last character lands
}

/* Narration typing (titles, statements, step bars): each character pops in (scale .3 → 1, rises `rise` px) and
   arrives in the accent, then turns to its own colour, so the eye follows the write head. Nested <b>/<em> keep
   their style (a keyword in the accent stays in the accent). The text stays in the HTML; characters keep their
   final place from frame 0, so centred text never re-centres while it types.
   shown: characters already written at t0 (typing that continues across a cut: give the count visible at the cut).
   Returns the time the last character lands. */
function kWrite(tl, el, t0, { cps = 0.03, shown = 0, rise = 10, pop = 0.3, trail = "accent", lag = 0.06, cue = true } = {}) {
  if (typeof el === "string") el = document.querySelector(el);
  const chars = [];
  const walk = (n) => [...n.childNodes].forEach((c) => {
    if (c.nodeType === 3) {
      const f = document.createDocumentFragment();
      [...c.textContent].forEach((ch) => { const s = document.createElement("span"); s.textContent = ch; s.style.cssText = "display:inline-block;white-space:pre"; f.appendChild(s); chars.push(s); });
      c.replaceWith(f);
    } else if (c.nodeType === 1) walk(c);
  });
  walk(el);
  const tc = trail ? kColor(trail) : null;
  chars.forEach((s, i) => {
    if (i < shown) return;
    const t = t0 + (i - shown) * cps;
    tl.fromTo(s, { opacity: 0, scale: pop, y: rise }, { opacity: 1, scale: 1, y: 0, duration: 0.1, ease: "back.out(2)" }, t);
    const cs = getComputedStyle(s);
    if (tc && s.textContent.trim() && !/text/.test(cs.webkitBackgroundClip || cs.backgroundClip || "")) {
      tl.set(s, { color: tc }, t);
      tl.to(s, { color: cs.color, duration: 0.12, ease: "none" }, t + lag);
    }
  });
  if (cue && chars.length - shown > 1) kCue(tl, "type", t0, { dur: (chars.length - shown - 1) * cps, gain: cue === true ? 0.6 : cue });
  return t0 + (chars.length - shown) * cps;
}

/* A number that counts to its value, formatted for the audience (fr-FR: "48 260 €"). The final text stays in the HTML. */
function kCount(tl, el, t0, dur, { from = null, decimals = 0, locale = "fr-FR", ease = "power3.out" } = {}) {
  if (typeof el === "string") el = document.querySelector(el);
  const final = el.textContent, to = parseFloat(final.replace(/[^\d,.-]/g, "").replace(/\s/g, "").replace(",", "."));
  if (from == null) from = Math.round(to * 0.6);   // frame 0 is the thumbnail: never "0 €"
  const sep = (final.match(/\d([\s\u00a0\u202f])\d{3}/) || [0, "\u202f"])[1];   // keep the HTML's own thousands space, so the width does not jump on the last frame
  const fmt = (v) => final.replace(/[\d\s .,]*\d/, v.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).replace(/[\u00a0\u202f]/g, sep));
  const o = { v: from }; el.textContent = fmt(from);
  tl.to(o, { v: to, duration: dur, ease, onUpdate: () => (el.textContent = fmt(o.v)) }, t0);
}

/* A line chart drawn left to right with stroke-dashoffset (measured once with getTotalLength, before the timeline). */
function kDraw(tl, path, t0, dur, ease = "power2.inOut") {
  if (typeof path === "string") path = document.querySelector(path);
  const L = path.getTotalLength();
  gsap.set(path, { strokeDasharray: L, strokeDashoffset: L });
  tl.to(path, { strokeDashoffset: 0, duration: dur, ease }, t0);
}

/* A kit colour as a value GSAP can tween, read from kit.css + brand.css: kColor("accent"), kColor("ok-bg"),
   kColor("accent", .1) for a translucent ring. Use it for every colour a tween sets, never a hex: the film then follows the brand. */
function kColor(name, alpha) {
  const v = getComputedStyle(document.documentElement).getPropertyValue("--k-" + name).trim();
  if (!v) throw new Error("kColor: no --k-" + name + " (is kit.css linked before this script runs?)");
  const ref = v.match(/^var\(\s*--k-([\w-]+)\s*(?:,[^)]*)?\)$/);   // an alias token (--k-btn-bg: var(--k-ink)): follow it, a tween cannot read var()
  if (ref) return kColor(ref[1], alpha);
  if (alpha == null) return v;
  let r, g, b, m = v.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (m) {
    const h = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1];
    [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  } else if ((m = v.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i))) {
    [r, g, b] = [m[1], m[2], m[3]].map(Number);
  } else throw new Error("kColor: cannot add alpha to " + v);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/* Elements from a selector, an element, a NodeList or an array, as an array. */
function kEls(x) {
  if (typeof x === "string") return [...document.querySelectorAll(x)];
  if (x instanceof Element) return [x];
  return [...x];
}

/* A CSS cubic-bezier as a GSAP ease, no plugin (GSAP's CustomEase also ships with HyperFrames, but this needs no extra script).
   Bisection on x, 40 steps: a pure function of progress, so seeking is exact.  kBezier(.16, 1, .3, 1) */
function kBezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  return p => {
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    let lo = 0, hi = 1, t = p;
    for (let i = 0; i < 40; i++) {
      t = (lo + hi) / 2;
      const x = ((ax * t + bx) * t + cx) * t;
      if (x < p) lo = t; else hi = t;
    }
    return ((ay * t + by) * t + cy) * t;
  };
}

/* Curves by role (values measured on motion.dev, see references/measured.md "Curves by role"). Position, size and
   layout belong to kSpring; these are for what a spring does badly: opacity, colour, a clip reveal, a crossing.
     kCurve.arrive    .16,1,.3,1   fast start, long soft landing: a clip reveal, a hover, an element that arrives
     kCurve.standard  .25,0,0,1    neutral in-out for a short opacity or colour change
     kCurve.cross     .65,0,.35,1  symmetric: a move that crosses the frame and stops (a wipe, a slide between two views)
   kRole.press / hover: 0.14 s, kCurve.arrive.  kRole.color: 0.14 s, kCurve.standard (0.12-0.16 s is the band).
   kRole.fade: opacity 0.22 s, kCurve.standard.  Spread them: tl.to(btn, { scale: .94, ...kRole.press }, t). */
const kCurve = { arrive: kBezier(.16, 1, .3, 1), standard: kBezier(.25, 0, 0, 1), cross: kBezier(.65, 0, .35, 1) };
const kRole = {
  press: { duration: 0.14, ease: kCurve.arrive }, hover: { duration: 0.14, ease: kCurve.arrive },
  color: { duration: 0.14, ease: kCurve.standard }, fade: { duration: 0.22, ease: kCurve.standard },
};

/* Follow ease: the exponential catch-up of a value chasing a moving target, 1 - exp(-t/tau), rescaled so that
   the tween ends exactly on its target at `duration`. Small tau = tight follow (motion.dev: .045 s for a rotation
   that tracks the pointer, .1 s for a zoom). Use it for a cursor or a camera that follows a point, one short tween per
   target change: tl.to(cursor, { x, y, ...kFollow(.09, .35) }, t). Returns { ease, duration } like kSpring.
   tau must be well under duration (duration >= 3 tau) or the curve is nearly linear. */
function kFollow(tau = 0.1, duration = 0.4) {
  const n = 1 - Math.exp(-duration / tau);
  return { duration, ease: p => (p >= 1 ? 1 : (1 - Math.exp(-(p * duration) / tau)) / n) };
}

/* Rows that arrive one after another: y 16 -> 0 (spring .45/.1, a list row's rhythm), opacity 0 -> 1 (short curve),
   each row index * gap later (0.04 s: the eye reads a wave, not a queue). from: "last" runs the order backwards,
   which is how a list closes. leave: true plays the exit instead (0 -> y, 1 -> 0, 0.2 s, no spring: an exit is never
   bouncy), so leave + from "last" closes a list from its bottom row. Returns the time the last row has settled. */
function kRows(tl, els, t0, { y = 16, spring = [0.45, 0.1], gap = 0.04, from = "first", leave = false } = {}) {
  const rows = kEls(els), n = rows.length, sp = kSpring(...spring);
  let end = t0;
  rows.forEach((r, i) => {
    const k = from === "last" ? n - 1 - i : i, t = t0 + k * gap;
    if (leave) {
      tl.to(r, { y, duration: 0.2, ease: kCurve.standard }, t);
      tl.to(r, { opacity: 0, duration: 0.2, ease: kCurve.standard }, t);
      end = Math.max(end, t + 0.2);
    } else {
      tl.fromTo(r, { y }, { y: 0, ...sp }, t);
      tl.fromTo(r, { opacity: 0 }, { opacity: 1, ...kRole.fade }, t);
      end = Math.max(end, t + sp.duration);
    }
  });
  return end;
}

/* The rows that were not chosen step back: opacity to 0.25 (still readable, clearly not the subject), 0.2 s.
   Give the elements to dim, not the chosen one. */
function kDim(tl, els, t0, { to = 0.25, dur = 0.2 } = {}) {
  kEls(els).forEach(e => tl.to(e, { opacity: to, duration: dur, ease: kCurve.standard }, t0));
}

/* Masked text reveal: the text stays written in the HTML (editable); it is split into words (by: "word") or
   lines (by: "line", lines are measured once, here, before the timeline) and each word rises from below its own
   cache (overflow clipped by clip-path, so the baseline and the line boxes do not move) with a spring.
   spring [.5, .1]: a title word settles in ~.5 s with a hint of overshoot, which the cache hides.
   gap 0.05 s between words (0.09 s between lines): fast enough that a 6-word title is in within .5 s.
   from: "last" reverses the order. Nested <em>/<b> keep their style. The clip extends 0.1 em below and 0.04 em above
   so descenders and accents are not cut, and starts the word at 115 % so it is fully hidden. Returns the time the last word settles. */
function kMask(tl, el, t0, { by = "word", spring = [0.5, 0.1], gap = null, from = "first", rise = 115 } = {}) {
  if (typeof el === "string") el = document.querySelector(el);
  const words = [];
  const walk = n => [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) {
      const f = document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach(tok => {
        if (!tok) return;
        if (/^\s+$/.test(tok)) { f.appendChild(document.createTextNode(tok)); return; }
        const o = document.createElement("span"), i = document.createElement("span");
        o.style.cssText = "display:inline-block;clip-path:inset(-.04em -.12em -.1em -.12em)";
        i.style.cssText = "display:inline-block;will-change:transform"; i.textContent = tok; i.setAttribute("data-layout-allow-overflow", "");
        o.appendChild(i); f.appendChild(o); words.push({ o, i });
      });
      c.replaceWith(f);
    } else if (c.nodeType === 1) walk(c);
  });
  walk(el);
  let rank = words.map((_, i) => i), step = gap == null ? 0.05 : gap;
  if (by === "line") {                                            // one measure, before the timeline
    const tops = [];
    rank = words.map(w => { const t = w.o.offsetTop; let k = tops.findIndex(v => Math.abs(v - t) < 3); if (k < 0) { tops.push(t); k = tops.length - 1; } return k; });
    if (gap == null) step = 0.09;
  }
  const last = Math.max(...rank), sp = kSpring(...spring);
  let end = t0;
  words.forEach((w, i) => {
    const t = t0 + (from === "last" ? last - rank[i] : rank[i]) * step;
    tl.fromTo(w.i, { yPercent: rise }, { yPercent: 0, ...sp }, t);
    end = Math.max(end, t + sp.duration);
  });
  return end;
}

/* Blur-in: blur 4 px -> 0, opacity 0 -> 1, a short rise (8 px, spring) together. The blur and the fade are curves
   (0.45 s and 0.3 s), the rise is a spring: position = spring, opacity and filter = curve. 4 px is the most that still
   reads as "focus pulling" at 1080p; more looks like a smear. el may be several elements: gap seconds between them.
   Returns the time the last one has settled. */
function kBlurIn(tl, el, t0, { blur = 4, y = 8, dur = 0.45, gap = 0, spring = [0.45, 0] } = {}) {
  const sp = kSpring(...spring);
  let end = t0;
  kEls(el).forEach((e, i) => {
    const t = t0 + i * gap;
    tl.fromTo(e, { filter: `blur(${blur}px)` }, { filter: "blur(0px)", duration: dur, ease: kCurve.arrive }, t);
    tl.fromTo(e, { opacity: 0 }, { opacity: 1, duration: dur * 0.66, ease: kCurve.standard }, t);
    if (y) tl.fromTo(e, { y }, { y: 0, ...sp }, t);
    end = Math.max(end, t + Math.max(dur, y ? sp.duration : 0));
  });
  return end;
}

/* Rolling counter: the text is one whole, readable number on every frame, formatted like the final value, interpolated
   from `from` to the target on the spring (never columns of digits, never two values at once).
   The final number stays written in the HTML (editable), as kCount: "48 260 €", "12,5 %", "€1,240" all work; the thousands
   space, decimal comma and symbols are kept as written. Durations "mm:ss" and m'ss" are interpolated in whole seconds and
   re-printed in the same format (never "49:99"); for them `from` is written like the display: 5207 = 52:07.
   to: a number to format instead (fr-FR by default: "48 260", decimals: 1 -> "12,5"): replaces the HTML text.
   from: the number it starts from (default 60 % of the final; frame 0 is the thumbnail, never 0). spring [1.2, 0] is the
   counter's measured value. gap and order are accepted for compatibility and ignored. Digits are tabular
   (font-variant-numeric) so the width does not jump. Returns the settle time.
   Chained on one element (2 -> 3, then 3 -> 2): every call reads the text written in the HTML, only the first sets the
   text shown before it, and a later call without `from` starts from the previous call's end. */
function kRoll(tl, el, t0, { from = null, to = null, decimals = 0, locale = "fr-FR", spring = [1.2, 0] } = {}) {
  if (typeof el === "string") el = document.querySelector(el);
  const first = el.dataset.kRollText == null;
  if (first) el.dataset.kRollText = el.textContent;
  let final = el.dataset.kRollText;
  const prev = first ? null : +el.dataset.kRollEnd;
  const dur = final.match(/(\d+):(\d{2})/) || final.match(/(\d+)'(\d{2})"/);
  let fmt, end, start;
  if (dur) {                                                     // duration: whole seconds, same layout as the target
    const w = dur[1].length, sepc = dur[0].includes(":") ? ":" : "'", tail = sepc === ":" ? "" : '"';
    end = (+dur[1]) * 60 + (+dur[2]);
    start = from == null ? (prev ?? Math.round(end * 1.1)) : Math.floor(from / 100) * 60 + (from % 100);
    fmt = v => { const s = Math.round(v), m = Math.floor(s / 60); return final.replace(dur[0], String(m).padStart(w, "0") + sepc + String(s % 60).padStart(2, "0") + tail); };
  } else {
    if (to != null) {
      const sep = (final.match(/\d([\s  ])\d{3}/) || [0, " "])[1];
      final = final.replace(/[\d\s   .,]*\d/, to.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).replace(/[  ]/g, sep));
    }
    end = parseFloat(final.replace(/[^\d,.-]/g, "").replace(/\s/g, "").replace(",", "."));
    start = from == null ? (prev ?? Math.round(end * 0.6)) : from;
    const sep = (final.match(/\d([\s  ])\d{3}/) || [0, " "])[1], base = final;
    fmt = v => base.replace(/[\d\s   .,]*\d/, v.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).replace(/[  ]/g, sep));
  }
  el.setAttribute("aria-label", final);
  el.style.fontVariantNumeric = "tabular-nums";
  const sp = kSpring(...spring), o = { v: start };
  el.dataset.kRollEnd = end;
  if (first) el.textContent = fmt(start);
  tl.to(o, { v: end, duration: sp.duration, ease: sp.ease, onUpdate: () => (el.textContent = fmt(o.v)) }, t0);
  return t0 + sp.duration;
}
