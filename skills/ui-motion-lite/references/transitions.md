# Transitions, cuts and the cursor

Read before writing any change of shot in a film over ~8 s. Values are measured frame by frame on a
106 s SaaS launch film at 60 fps (43 shots, 17 hard cuts, 6.4 % still frames): they are the numbers
to start from, not a style to copy.

## What makes a transition feel "seamless"

The beer-foam-into-sea-foam cut works because four things carry across the cut at once. Build every
seam so **at least two** carry, and say which ones in the shot list:

| Carrier | What stays the same across the cut | Example |
|---|---|---|
| **Shape** | an element with the same silhouette at the same place and size on the last frame of A and the first of B | a white pill becomes a full-width white bar; a toast box becomes a card |
| **Colour / light** | the area the eye is on has the same colour on both frames; a dark↔light flip is hidden behind it | the green button floods the window; the black of a zoomed letter becomes the black stage |
| **Motion** | direction and speed continue: if A leaves moving up-left at 40 px/frame, B starts moving up-left at about 40 px/frame | a page scrolling up cuts to the same page zoomed out, still scrolling up |
| **Content** | the same words keep being written, the same number keeps counting | "Step 1: You sp" on a dark pill continues "ot" on a light bar 3.5× smaller |

The eye follows the brightest, fastest, most saturated thing. Cut **on** it (its last frame in A sits
where its first frame in B sits), and cut **while moving**: the 2-6 frames before a hard cut accelerate
and blur, so the cut lands at peak speed where it reads as one movement.

Never: crossfade two full scenes (for 0.3 s the viewer sees two layouts and reads neither); a cut where
nothing carries (feels like a jump); more than one "show-off" seam (zoom-through, iris, strobe) inside 3 s.

## The seams, with measured values

Every recipe is one paused timeline, `fromTo` with absolute times, no onUpdate on layout.

**M1. Match cut on an anchor (shape/position).** A and B are two layers in the same scene (or the last
and first frames of two scenes). Write the anchor's frame box once as shared numbers (`--ax`, `--ay`,
`--aw`, `--ah`) and lay both anchors out from them. Swap on one frame: `tl.set(B, {opacity: 1}, t).set(A,
{opacity: 0}, t)` on the scene children (never `display` on a `.clip`). In the 3-6 frames before `t`,
A's anchor scales up 1.05-1.2 and blurs 0 → 6-12 px; B opens with the anchor at that size and settles in
0.2-0.4 s `expo.out`. Measured: dark question pill → "The problem" on black at the same x and y (f829);
icon in a particle cloud → same icon, same height, on a light stage (f1204).

**M2. Flood (colour takeover).** The accent element (button, card, chip) fills its box with a flat colour
in 1 frame (`opacity 0 → 1` of a same-box overlay, one `tl.set`), then the overlay fades to pale over 0.05-0.1 s
while the next content (a chart card) builds inside the same box. A full-frame flood: the element scales
until its colour covers the frame (`scale` 1 → frame/element ratio × 1.1, 0.25-0.35 s `power3.in`), and B's
background **is** that colour on its first frame. Measured: browser window → green rectangle of the same
box (f92) → chart card in 0.5 s.

**M3. Iris from a click.** B is revealed by a growing circle centred on what was clicked:
`tl.fromTo(B, {clipPath: "circle(0px at 960px 590px)"}, {clipPath: "circle(1300px at 960px 590px)",
duration: 0.17, ease: "power3.in"}, t)`. The disc grows about ×1.55 per frame (210 → 2400 px in 10
frames). Keep the clicked element above the iris while it opens. Use once, at the end (CTA).

**M4. Zoom-through into an object.** Push on a glyph, a dot, a row or a button: `scale` 1 → 10-15 with
`transform-origin` at its centre, 0.35-0.5 s `power3.in` (measured ×1.6 at +0.0 s, ×3 at +0.17, ×10 at
+0.34). When its fill covers the frame, B starts on that same fill colour. Reverse (pull-back reveal): B
opens at ×6 with `blur(25px)` and settles to ×1 / 0 px in 0.25-0.35 s `expo.out` (blur gone in 0.25 s).

**M5. Text that crosses the cut.** The sentence keeps typing through a hard cut that changes stage,
scale and colour: A types "Step 1: You sp" (pill, 190 px, dark), B opens with the same characters
already written (`kWrite(tl, el, t, { shown: 12 })`) at 1/3.5 the size on a light bar and continues.
The white of the pill and the white of the bar are the same colour carrier. Measured ×3: f2047, f3039,
f3866.

**M6. Snap-zoom before a cut.** Last 2-6 frames of A: `scale` 1 → 1.2-1.6 and `filter: blur(10-25px)`,
`power2.in`. B opens with its own push decaying (×1.2 → ×1.1 over 4-6 frames, then `expo.out` to ×1).
For a horizontal text smear, stack 3 copies at `x: -20, 0, 20`, opacity .2 (CSS blur has no direction).

**M7. Pill whip-in.** A title pill enters big and tilted with motion blur, then the camera pushes into it
before the cut: `fromTo(pill, {x: -1100, y: 300, rotateZ: -6, rotateY: 20, scale: 1.8, filter: "blur(40px)",
opacity: 0}, {x: 0, y: 0, rotateZ: 0, rotateY: 0, scale: 1, filter: "blur(0px)", opacity: 1, duration: 0.55,
ease: "expo.out"})` under `perspective: 1400px`; push the stage 1 → 1.3-1.5 `power2.in` over the next
0.8 s; cut (M5) at peak.

**M8. 3D slab swing.** UI slabs enter with `rotateY -35 → 0`, `rotateX 12 → 0`, `x +600 → 0`, `scale .8 → 1`
in 0.4-0.45 s `expo.out` (parent `perspective: 1500px`). Exit: `rotateY 25`, `rotateZ -3`, `x -400`,
0.35 s `power2.in`, overlapping the next slab's entrance by 0.15 s, `blur(16px)` at the swing midpoint.

**M9. Morph (one box becomes the next thing).** Pill → bar → search field → header; toast → card; chip →
button. Animate the box (a wrapper's `scaleX/scaleY` or its clip, `border-radius`) in 0.25-0.35 s
`power3.inOut`; only the content **inside** cross-fades (0.1 s), never the box. Measured: toast 700×84 →
card 360×520 in 0.25 s; chip 190 → button 520 px wide in 0.24 s.

**M10. Particles condense into the logo.** 600-900 dots (3-6 px) from a seeded cloud to points sampled on
the icon, 1.4 s `expo.inOut`, stagger amount 0.35 `from: "random"`, dots shrink to .6; cross-fade to the
real icon in 0.1 s at the end. Positions are pre-computed with a seeded PRNG, never `Math.random`.

**M11. Light-dark rhythm.** Dark stage = a statement (problem, "here's how", step titles, the claim, the
CTA); light stage = the product. Each flip is a hard cut that lands on a beat, with M1 or M5 carrying it.
Measured: 9 flips in 106 s.

**M12. Invert strobe (stinger).** `filter: invert(1)` on the stage for 2 frames, normal 1, inverted 1, then
normal (frames at 30 fps, `f = 1/30`): `tl.set(st, {filter: "invert(1)"}, t).set(st, {filter: "none"}, t + 2*f).set(st, {filter:
"invert(1)"}, t + 3*f).set(st, {filter: "none"}, t + 4*f)`. At most once per film.

**The picture itself transforms** (it pixelates, spreads from a click, opens, slides in bands, or a word's matter becomes
the next word): `kit/effects.js`, chosen with the table in `references/effects.md`.

**Inside a shot (not seams, same toolkit):** scan sweep over a card (accent gradient block,
`clipPath: inset(0 0 100% 0) → inset(0)` 0.15 s `power2.out`, then opacity 0 in 0.15 s); horizontal carousel
whose speed decays (`x` tween `power3.out` 0.6-1.2 s, items scale .8 → 1 crossing the centre); list whose
active row stays on one baseline (list `y` steps 0.25 s `power2.inOut`, inactive rows faint by distance
1 / .7 / .45 / .3); orbiting badges (rotate a ring wrapper, counter-rotate each badge to stay upright);
text swap (old `y -20, opacity 0` in 0.08 s, new from `y +20` in 0.1 s).

## Typing as the spine

A film without voice is carried by type. `kWrite(tl, el, t0, { cps })` (kit `motion.js`) pops each
character (scale .3 → 1, 10 px rise, `back.out(2)`) and lands it in the accent before it turns to ink, so
the eye rides the write head. Keywords are `<b>` in the HTML, heavier and in the accent (on dark: plus a
glow `text-shadow: 0 0 18px <accent .9>, 0 0 60px <accent .5>`). `hyperframes check` counts each popped letter as a word, so `line_unread` asks a long hold of any written line: reveal a line the viewer must read by word with `kMask` (`examples/glass/`) and keep `kWrite` for a short hero word.

| Use | Seconds per character |
|---|---|
| UI typing (a search field) | 0.022-0.03 |
| Narration line | 0.03-0.045 |
| A hero word (big, alone) | 0.04-0.06, or the whole word pops (scale .8 → 1, 0.12 s) |

The narration is split into short beats (2-5 words), each on its own line or swap; one keyword per beat.

## Cursor

| Rule | Value |
|---|---|
| Path | a curve, never a straight line: x and y with different eases, or 3 points; 0.25-0.4 s per leg in a fast film, 0.3-0.6 s in a card |
| Arrival | `power3.out`, a 2-4 px overshoot on the target |
| Click | ring starts on the **same frame** the cursor settles (scale .6 → 1.8, opacity 1 → 0, 0.3 s, 3-4 px accent border); cursor squash .85 for 0.06 s |
| Reaction | the UI answers on the **next** frame: press, row highlight, state change |
| Between clicks | short drifts (~100 px, 0.3 s `sine.inOut`); it never sits dead still while the camera is still |
| Look | arrow 28-44 px at 1920, black fill with white outline on light, white outline on dark; a hand when it hovers something clickable |
| Leaving | after the last click it exits the frame or rests clear of the payoff within 0.4 s |
| Swarm (CTA) | 4-5 cursors from different corners, stagger 0.04-0.08 s, each clicks with its own ring, then shrink to 0 |

The cursor lives inside the camera when it points at the UI (it stays glued to its target during a
push); keep its on-screen size steady by giving it `scale: 1 / cameraScale` on the same keyframes.

## Checking a seam

1. `python3 scripts/cuts.py film.mp4 --sheets out/` writes, for every hard cut, a strip of the 3 frames
   before and 3 after (`out/cut-NNNNN.jpg`). Look at each: the carrier (shape, colour, motion or text) must
   sit at the same place across the middle of the strip.
2. A seam you meant as continuous should **not** show up as a cut: if `cuts.py` lists it with d > 100
   and nothing carries on the strip, it reads as a jump.
3. `python3 scripts/joins.py film.mp4 joins/ --plan SHOTS.md` shows every frame of each join, continuous ones included: check
   that the plan's "What stays" does stay, on each frame.
4. `motion_report.py` still applies: a transition is never a hold.
