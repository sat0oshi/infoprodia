# HyperFrames parts of the example

`examples/invoice-card/index.html` renders with `hyperframes render` from its folder (30 fps, from `data-fps`; its measures below were taken on a 60 fps render). Measured: 2.0 % still frames, longest still 0.03 s, loop seam 0.0 × a median frame step; `framing.mjs` ok, notification 24 px clear of the button. `SHOTS.md` next to it is the shot list it was built from.

## Framing with `aim()` and `toScreen()`

```js
const W = 1080, H = 944, CX = W / 2, CY = H / 2;   // your frame size
// #cam fills the frame, transform-origin at (CX, CY).
const aim = (fx, fy, s, sx = CX, sy = CY) => ({ scale: s, x: sx - CX - s * (fx - CX), y: sy - CY - s * (fy - CY) });
const toScreen = ([fx, fy], c) => [CX + c.x + c.scale * (fx - CX), CY + c.y + c.scale * (fy - CY)];
// Cards: aim at (fx, fy) but keep the window's top-left corner (WX, WY in set px) at least M px inside the frame,
// and the rightmost word the shot frames (TR, its right edge in set px, from kSet) 4 % inside the right edge.
// The left corner wins: if both cannot hold, the push is too strong (s <= (W - M - T) / (TR - WX)).
const WX = 90, WY = 120, M = 0.06 * Math.min(W, H), T = 0.04 * Math.min(W, H), TR = 990;
const pin = (s, fx, fy, tr = TR) => {
  const c = aim(fx, fy, s), [x0, y0] = toScreen([WX, WY], c), [xr] = toScreen([tr, 0], c);
  return { scale: s, x: c.x + Math.max(M - x0, Math.min(0, W - T - xr)), y: c.y + Math.max(0, M - y0) };
};
```

Layout budget with `pin()`: the content the push frames must fit `(W − 2M) / s` set pixels wide, **window padding included**: the window's edge is what pins at M, so content that starts 50 px inside the window has 50 px less (an 832 px form in a window padded 50 px tops out at ×1.10 in a 1080 square, not ×1.14). For a 1080 card: ×1.1 → 880, ×1.2 → 805, ×1.25 → 775. For a 1920 film (M = 65): ×1.12 → 1600, ×1.2 → 1490, ×1.35 → 1330. Lay the panels out to that width before writing the camera, not after the first render. Content that fills the whole budget leaves the camera no horizontal room: it can only push and move vertically. For a pan across, lay the content 60-80 px narrower than the budget, or start the panel that the pan reaches further right inside the window. The same rule holds vertically: a push on a form must not clip the address bar or the next block's heading, so put the push's top and bottom edges in the gaps between blocks (check with `toScreen` on each block's top and bottom).

Square 1080×1080 for a social feed (shown 390-540 px wide): story labels at least 33 px on screen. Put `k-square` on the root next to `k-stage`: it sets the sizes that pass in a square (`.k-notif` 44 / 36 px, `.k-tip` 32 px, `.k-pill` and `.k-tag` 32 px, `.k-label`, `.k-field > span`, `.k-col h5` and the address 30 px, `.k-btn` 36 px, `.k-ev` 32 px); make the window about 940 px wide. The square is a card (§7): the window bleeds off one side and is shortened so the ground shows below it, and the notification sits there, on the ground below the window or across its bottom edge, 24 px clear of any text; never on a chart or a card. Give the notification a fixed width in CSS (its `offsetWidth` is not final before the fonts load). Reveal from ×1.15-1.2 at most: at ×1.3 a 940 px window breaks the 4 % word margin; when the window starts about 60 px from an edge, ×1.1 (check frame 0: the dots stay whole or out of frame).

Films: `frame()` in `examples/launch-film/compositions/app.html` is the film's `pin()`. It aims like `aim()`, then slides the camera so the window's right rail leaves the frame whole (no half-read sidebar) and the first text column stays at least 52 px (the 4 % word margin, 43 px, plus room) inside the left edge. Measure the rail and the column once with `kSet`, frame every keyframe with it, then run `node scripts/framing.mjs` (SKILL.md §9): it checks every word at every 0.1 s, not just the keyframes.

Drift under `pin()`: the clamp holds the window's top-left corner at M, so a drift that moves the content left or up is clamped to nothing. Drift the content right or down (camera `x`/`y` growing), or breathe the scale (+2 %/s) with each keyframe recomputed by `pin()`. When both edges hold (the right word at its margin too), there is no horizontal room: drift in y only, 15-25 px/s. A notification outside the camera that must stay on its zone during that drift sits in two wrappers: the outer one follows the camera's drift on the same linear tween (`x` by the camera's `x` change), the inner one floats ±4 px; this works for a translation only (under a scale breath the gap grows), so drift by translation while it is on screen.

Layout for a push in a card: when `pin()` clamps, the window's left edge sits at M on screen, so a set point lands at `M + s × (fx − WX)`. To keep the element the push is about in the middle 60 % (screen x ≤ 0.8 W), lay it out at most `(0.8 W − M) / s` right of the window's left edge: about 735 px at ×1.1 in a 1080 card (M = 57).

Think in set coordinates (where things are in the layout), not in camera offsets. Every camera keyframe is an `aim()`; the whole camera is one `fromTo` with `keyframes`, so scale and position never fight. `toScreen(point, aim(...))` tells where a set point lands under a camera state: use it to place an overlay that lives outside the camera (a notification that must not zoom) against the window edge.

## Duration with `LEN`

The story is written for `BASE` seconds on an inner timeline; the registered timeline adds it with `timeScale(BASE / LEN)`. Change `LEN` and `data-duration` together: every beat keeps its ratio. Tested at 5 s and 6 s.

## Clicks as one helper

`click(t, x, y, target, to)` does the three things a click needs within 0.15 s: cursor squash (yoyo, origin at the tip), ring from the tip (`immediateRender: false` so an earlier ring is not reset when the timeline is seeked), and the target's press plus optional state change.

## Arcs

Animate the cursor's `x` and `y` as two tweens with different eases (`power2.inOut` and `power3.out`). The path curves and slows into the target without a path plugin.

## Loop reset

The camera's last keyframe returns to the opening `aim()`. During that return, changed parts fade back (0.3-0.35 s), the notification exits (0.25 s, shorter than its 0.45 s arrival), the cursor leaves the frame, and anything that cannot fade (a fill bar) is `set` back while hidden. Check with `scripts/motion_report.py --loop`.

## The kit in a project

Copy `kit/` to `<project>/assets/kit/`, then in the head: `<link rel="stylesheet" href="assets/kit/kit.css">`, then `<link rel="stylesheet" href="assets/kit/brand.css">` when the product has its own look (SKILL.md, "Look: their art direction, else the kit"), `<script src="assets/kit/icons.js"></script>` and, after GSAP, `<script src="assets/kit/motion.js"></script>` (always: `kColor()` lives there). Put `class="k-stage g-indigo"` (or another ground) on the root. Fill icons before building the timeline: `document.querySelectorAll("[data-icon]").forEach(el => el.innerHTML = icon(el.dataset.icon))`; `ICONS` lists the 56 names. `data-icon-line` replaces its element with the bare `<svg class="k-ico">`: put it on an `<svg>` inside the wrapper you size (`<i><svg data-icon-line="check"></svg></i>`), never on the wrapper. Sizes are for a 1080-wide card. For a 1920 film, override in your own CSS:

| Part | 1080 card (kit) | 1920 film |
|---|---|---|
| `.k-bar` height / URL text | 70 / 26 px | 96 / 34 px |
| `.k-tile` `--t` (in a row / in the notification) | 60 / 76 px | 84 / 104 px |
| `.k-notif` title / line | 40 / 32 px | 56 / 44 px |
| `.k-btn` height / text | 84 / 34 px | 110 / 46 px |
| `.k-cursor` size, offset | 64 px, (-12, -8.5) | 88 px, (-16.5, -11.7) |
| `.k-title` | — | 150-190 px |
| `.k-ev` text / `small` / `.k-tag` | 28 / 26 / 26 px | 36 / 30 / 28 px; a 36 px title fits about 13 characters in a 285 px column: shorten the name, never let it wrap over the next event |
| `.k-slot` height / text, `.k-days i` text | 72 / 30, 26 px | 92 / 40, 34 px |
| `.k-label`, `.k-col h5` | 26 px | 32 px |
| `.k-ring` | 80 px, border 3 | 110 px, border 4 |
| `.k-field` box height / text, label | 84 / 32, 26 px | 110 / 42, 32 px |
| `.k-kpi`, `.k-delta`, `.k-tip` | 96, 30, 28 px | 150, 40, 36 px |
| Window for a film | — | wider and taller than the frame at its widest framing, so a pull-back never shows the right or bottom edge: the example's is 1800 × 1900 px from (120, 60), bleeding off the right and the bottom; at ×0.97 make it reach x ≥ 1980. The content the camera frames still fits the layout budget under `pin()` |

Calendar: `.k-days` cells are square; set `--day-ratio: 1.4` on the grid for a shorter month (6 rows in about 330 px at 560 px wide). Calendar and slots side by side in a 1080 card: about 560 px for the month, 300 px for the slots, 40 px between.

The checker's own text floor (`text_below_floor`, 2.6 % of the frame's short side: 25 px on a 1080×944 card, 28 px on a 1080 square or a 1920×1080 film) applies to every visible text held 0.5 s or more, so in a 1080-high frame raise the kit's 26 px texts (`.k-label`, the URL, `.k-tip small`) to 28 px; the skill's legibility floor applies on top, to story labels only. `check` accepts the linked fonts (Geist, Instrument Serif); the serif fallback makes the compiler fetch EB Garamond once, which is harmless.

## A film with a title (1920×1080)

`examples/launch-film/` is the worked version: read it before writing one. Same mechanics, two sub-compositions (the title on `.k-cream` or `.k-night` with `.k-title`, one `<em>` word): `title.html` and `app.html`, each with its own timeline, `W = 1920, H = 1080` in `app.html`. Each sub-composition registers `window.__timelines["<id>"]` with the same `data-composition-id` as its host in `index.html`. Start `app` 0.2-0.3 s before `title` ends so the window is rising while the title leaves (the rising sheet has square corners: rounded ones show the title through them at rest); the app's camera starts in flight (a dezoom from ×1.3-1.5 framed on the first field, not on blank window).

## Check findings you will meet

- `text_occluded` on the app's text under a notification lifted to centre stage (the app dimmed behind it): the flag is read on each text element, not on a parent. Put `data-layout-allow-occlusion` on the covered texts, e.g. `document.querySelectorAll("#win :is(span, b, small, h6, li)").forEach(e => e.setAttribute("data-layout-allow-occlusion", ""))` before the timeline is built, and `data-layout-allow-overlap` on the notification.
- `text_occluded` / `content_overlap` on a button with two labels: put `data-layout-allow-overlap` on the button and cross-fade the labels. A button that changes colour (grey → ink → green): tween the button's own `backgroundColor` and `color` (`kColor()`), never an opaque layer laid over the old label: `check` measures the label underneath and fails `contrast_aa_failure`.
- `check --json` prints more than a terminal shows: it also saves the report in `.hyperframes/artifacts/checks/`; right after a run, list its findings from the project with (its stdout is the JSON followed by other lines, so `json.loads` on it fails; read the saved file) `python3 -c "import json,glob,os;f=max(glob.glob('.hyperframes/artifacts/checks/*.json'),key=os.path.getmtime);d=json.load(open(f));print('ok',d['ok']);[print(k,x['severity'],x['code'],x.get('time',''),x.get('selector','')[:60]) for k,v in d.items() if isinstance(v,dict) for x in v.get('findings',[])]"`.
- `contrast_aa_failure` on a disabled button: grey with white text needs a grey dark enough for 3:1.
- `gsap_css_transform_conflict`: a CSS `transform` on an element GSAP scales; set the initial transform with `gsap.set` instead.
- `overlapping_gsap_tweens`: a float yoyo running into the exit; end the float before the exit starts.
- `gsap_non_transform_motion` on `fontSize`, `width` or `top`: animate `scale` or `y` on an inner element instead (a selected day grows by scaling its number, not its font size).
- `line_unread`: the check groups text by reading block and counts a block only while it is at opacity 0.5 or more, at least 30 px tall (at 1080) and in frame; it asks 0.4 s for one or two words, else 0.75 × (0.5 s + 0.3 s a word), and 2 s to the last frame for the film's last line. `kType` keeps words whole, so a typed field is measured by its words; `kWrite` pops each letter as its own span while it writes, so the check counts every letter as a word: for a line the viewer must read, reveal it by word with `kMask` (`examples/glass/`) and keep `kWrite` for a short hero word. Fix it on screen: hold the line longer, let the camera stay on it, dim a label that only passes (context, not subject) below 0.5, or drop it; on the end card lengthen `LEN` and the final breath rather than start the end card earlier. The examples ship with 0 warnings.
- `contrast_aa_failure` is sampled at a few fixed times and counts the text's opacity: a label still fading in, or an app dimmed behind the payoff card, fails while it is see-through. Shorten the fade so the label is opaque when it matters, fade the backdrop further (to 0 once its words no longer matter), or put `data-layout-allow-occlusion` on texts the card covers entirely (skipped only while every probe point is covered).
- `panel_out_of_canvas` on the window bar: expected, the window bleeds off the frame.
- `escaped_container` on `#cam` while the camera zooms: the check flags an absolutely positioned box that sits mostly outside its offset parent. When `#cam` is the only child of its stage, give it `position: relative; width: 100%; height: 100%` (the same box: `examples/launch-film/compositions/app.html`); a layer that bleeds on purpose and holds no text (a grid larger than the camera) takes `data-layout-allow-overflow` (`examples/swiss/`).
- `composition_file_too_large` above 300 lines outside `<style>`: split the scenes into `compositions/` (`examples/launch-film/`).
- `gsap_callback_dom_measurement` on `kCount`: its `onUpdate` only writes text; expected.
- `kSet` throws on an `<svg>` or SVG shape: wrap it in a `<div>` and pass the div.
- An overlay outside the window (a tooltip, a halo over a chart, the notification) does not follow the chart's layout: place it from `kSet(el, [fx, fy])`, which gives set coordinates, then `toScreen()` if it also lives outside the camera.
- `data-icon-line` replaces its `<svg>` with a new one (`outerHTML`): a class, `style` or transform on that `<svg>` is lost. Put the transform on a wrapper (`<i style="transform: rotate(180deg)"><svg data-icon-line="chevron"></svg></i>`).
- Chart area gradient: write the stops without colours (`<stop offset="0" stop-opacity=".18"/>`); `.k-chart stop` takes the accent, so `preflight` stays clean and the brand follows.
- A point's halo or a dot on a chart: animate the circle's radius (`attr: { r }`), not `scale`. `scale` on an SVG shape needs `transformBox: "fill-box"` and a centred origin, and still jumps when the chart's `viewBox` scales.
- A tile or video blank in the render but fine in the snapshot: its id is used twice in the project (`scripts/preflight.py` names both lines). `check` does not report it. Ids are global across `index.html` and every sub-composition: prefix each scene's ids with the scene (`s2-title`, `s3-title`).
- `kColor: no --k-…`: `kit.css` is not linked, or the name is wrong (the names are the `--k-` variables at the top of `kit.css`).
- `line_unread` on the payoff of a 6 s film: the payoff landed too late; move it before about 3.8 s (SKILL.md, §1).

## Traps

- `data-motion-blur="on"` with a zooming camera can drop content in the zoomed frames (and snapshots use motion blur too). Put `data-motion-blur="off"` on the UI subtree inside the camera; keep blur for fast 2D movers only.
- Never put an asset `url()` inside a CSS custom property (`--m:url(assets/x.png)` then `mask: var(--m)`): the preview and `snapshot` show it, the MP4 render drops it (every masked icon was missing). Write `mask-image:url(assets/x.png)` directly in the `style` attribute or the stylesheet, and pull a few frames out of the delivered MP4 to look at: the preview does not prove the render.
- One tween per property on the camera (`keyframes: [...]`): two timelines on the same `scale` stutter.
- Initial hidden states go in `gsap.set(...)` before the timeline, not `tl.set(..., 0)`.
- Frame 0 is the thumbnail a feed or a player shows before play: a title there must already read. A `kMask` rise or a typed title at 0 s shows cut or empty words; start it at 0.1-0.2 s on a living ground, or open on `kBlurIn` already legible.
- `hyperframes init <dir> --example blank --resolution square --non-interactive --skip-skills` makes a 1080×1080 project (`landscape` 1920×1080, `portrait` 1080×1920); for another card size (1080×944), set `data-width`/`data-height`, the viewport and `html, body` size. It refuses a non-empty folder: init first, then copy `kit/` and the brand files in. Delete its sample `<h1 class="clip">`; the `AGENTS.md`/`CLAUDE.md` it writes are harmless.
- One set and no separate title stage (a card, a film under ~8 s whose title sits on the same ground): one `index.html` is fine. A title on its own stage, or several scenes: one sub-composition each.
- `framing.mjs`, `sound.mjs` and the other Node scripts open the film through `scripts/lib/page.mjs`: it reuses a running `hyperframes preview` or starts one on a free port and stops it after; nothing to set up.
- `hyperframes init`, `check`, `render` and `preview` (so the Node scripts too) add `data-hf-id="…"` to your tags; work on a copy of an example, never in `examples/`. Re-read a file before a scripted search-and-replace on it, or match on the id rather than the whole tag; an exact-string replace from your first draft fails silently.
- A script error does not fail the render: it shows only as a `sub_timeline_script_failure` warning in the log, and the previous MP4 stays in place. After each render, check the log for that warning and the file's time, then look at a frame.
- A `filter` (the camera's motion blur) or an `opacity` under 1 on an ancestor empties the `backdrop-filter` of every glass panel inside it, in the render and the snapshot. After each blurred move, `tl.set("#cam", { filter: "none" })` at its end, never `blur(0px)`; fade a glass panel by its own opacity, not its parent's.
- `kWrite` splits a line into characters, so a `<br>` it does not see collapses the line: write explicit `<br>` in the source text. `background-clip: text` (a gradient title) is lost on a child that gets its own layer (a transformed `<span>` per word): put the gradient on each word.
- A 9:16 film has no size class like `k-square`: labels at 34 px or more in the set, the UI at about ×1.3 its 1080 size, every word that rests in the band from 200 px to 1670 px (the platform's interface covers the top 200 and the bottom 250; `framing.mjs` fails a word held there 0.3 s, and phone chrome such as a status-bar clock takes `data-frame-ok`). A whole phone at ×1.04 spans about 1440 px of text, nearly the band's 1470: on its wide shot drift by pulling back, not pushing in.
