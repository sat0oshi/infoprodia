# Measurements behind the numbers

## How to measure a reference

1. Cut the same span as your piece: `ffmpeg -ss <start> -t <len> -i ref.mp4 -an -c:v libx264 -crf 16 ref-cut.mp4`.
2. `python3 scripts/motion_report.py ref-cut.mp4`: still frames, longest still, energy per second.
3. `bash scripts/sheet.sh ref-cut.mp4 ref.jpg 10 6 320 <t> 1.2` around each event: count frames for durations (at 10 frames/s a cell is 0.1 s).
4. For a camera move, track an element's width or position frame by frame and fit the ease (an expo decay fits most "reveal" dezooms).
5. After building, `motion_report.py out.mp4 --ref ref-cut.mp4`: rhythm correlation and SSIM against the reference.

## Agency-made SaaS launch film (6 s span, 60 fps)

| Measure | Value |
|---|---|
| Still frames (no zone moves) | 0 % |
| Dezoom after the cut to the UI | starts at ×1.72, expo decay over ~1.3-2 s (within ±0.04 of `(1-2^(-6.9p))/(1-2^-6.9)`) |
| Title block before the cut | keeps shrinking ~14 % over 0.7 s; the badge ring rotates ~150°/s during the hold |
| Click | ring at the cursor tip; camera push to ×1.25 in ~0.45 s, held |
| After the click | page scrolls up ~480 px in ~1 s (expo.out), button greys then ghosts, the next card rises in the same column |
| Toggle | press then on ~0.08 s later; sparkles |
| Next scene | hard cut to a pill while the camera is still moving; logos fly in from the edges for the remaining 0.9 s |

## Hand-tuned site cards (UI card format)

| Element | Value |
|---|---|
| Ease for everything that arrives | `cubic-bezier(.22,.8,.3,1)` (GSAP: `power3.out` is close) |
| Element arrival | opacity 0 → 1, `translateY(6px)` → 0, 0.45 s |
| Notification | `translateY(10px) scale(.96)` → none, 0.45 s, glass card with icon tile |
| Press | `scale(.88)`, 0.15 s |
| Ground | `linear-gradient(160deg, c1, c2)` + white radial highlight top-left |
| Window | macOS-style bar, URL pill, bleeds off the edges of the stage |

## Baseline: what agents produced without this skill

Four renders from the same two briefs (a booking card 1080×944 loop, a 6 s launch scene 1920×1080), using only the HyperFrames skill:
- all at 30 fps; camera static in all four; the whole UI centred and visible at once;
- cards: a full calendar with 16-25 px text (unreadable at 380 px), still frames 25-34 %, energy 0.09-0.29;
- launch scenes: one crossfaded two full screens over each other for ~0.3 s; none pushed in on the click;
- none of the four looked at their rendered MP4 in motion: all relied on 8-11 still snapshots.

## Curves by role (motion.dev, kit: `kBezier`, `kCurve`, `kRole`, `kFollow`)

Rule: **position, size and layout = spring (`kSpring`); opacity and colour = a short curve.** A spring on opacity or colour overshoots past 1 or flickers; a curve on a position stops dead. A move usually runs both at once: `tl.to(el, { y: 0, ...kSpring(.5, .12) }, t)` and `tl.to(el, { opacity: 1, ...kRole.fade }, t)`.

| Role | Curve | Duration | Kit |
|---|---|---|---|
| Arrival, clip reveal | `cubic-bezier(.16,1,.3,1)` | by case | `kCurve.arrive` |
| Neutral in-out (short opacity / colour) | `cubic-bezier(.25,0,0,1)` | 0.12-0.16 s | `kCurve.standard` |
| Crossing the frame, symmetric (wipe, slide between views) | `cubic-bezier(.65,0,.35,1)` | 0.4-0.7 s | `kCurve.cross` |
| Press, hover | `.16,1,.3,1` | 0.14 s | `kRole.press`, `kRole.hover` |
| Colour change | `.25,0,0,1` | 0.14 s (band 0.12-0.16) | `kRole.color` |
| Opacity fade | `.25,0,0,1` | 0.22 s | `kRole.fade` |
| Follow (cursor, camera chasing a target) | `1 - exp(-t/τ)` rescaled to the tween | τ 0.045 s rotation, 0.1 s zoom | `kFollow(tau, duration)` |

- `kBezier(x1, y1, x2, y2)` is a CSS cubic-bezier as a GSAP ease, bisection on x: no plugin. GSAP's `CustomEase` is also shipped with HyperFrames (`dist/vendor/npm/gsap@3.15.0/dist/CustomEase.min.js`, free) but it needs a second script tag; `kBezier` does not. `kCurve.arrive(.1)` = 0.494 and `(.2)` = 0.752: 75 % of the move in the first fifth.
- `kFollow` is for a value that chases a moving target, one short tween per target change (`tl.to(cursor, { x, y, ...kFollow(.09, .35) }, t)`). Keep `duration >= 3 τ`, else the curve is nearly linear.

## Springs by role (`kSpring(visualDuration, bounce)`)

Settle = the time the curve is within 0.1 % of the target (the `duration` `kSpring` returns); the eye reads the move as done at about the 90 % time.

| Role | Call | Settle | 90 % at | Overshoot |
|---|---|---|---|---|
| Panel, card, window arriving | `kSpring(.5, .12)` | 0.83 s | 0.32 s | 0.3 % |
| Tab, chip, selection highlight | `kSpring(.3, .15)` | 0.50 s | 0.19 s | 0.6 % |
| Rearranging (reorder, layout change) | `kSpring(.55, .15)` | 0.92 s | 0.34 s | 0.6 % |
| List rows | `kSpring(.45, .1)` | 0.72 s | 0.30 s | 0.2 % |
| Counter (`kRoll`) | `kSpring(1.2, 0)`; one whole number per frame (interpolated, same format as the target, `mm:ss` in whole seconds), no digit columns | 2.12 s | 0.90 s | 0 |
| Critical snap (ζ = 1, no overshoot, fast) | `kSpring({ stiffness: 690, damping: 52.5 })` | 0.35 s | 0.15 s | 0 |
| Fast pair | `kSpring({ stiffness: 700, damping: 60 })` | 0.35 s | 0.15 s | 0 (ζ = 1.13, clamped to 1) |
| Soft pair | `kSpring({ stiffness: 100, damping: 14 })` | 1.03 s | 0.27 s | 4.6 % (ζ = 0.7) |

Reading the table: a bounce of 0.1-0.15 is the most a UI element carries (a visible overshoot is under 1 %: the spring reads as "alive", not "elastic"); bounce 0 for anything that is read as text or a number. The long settle of a spring is mostly invisible (the last 10 % of the move takes more than half of the time): do not cut `duration` to "tighten" it, change `visualDuration`. Exits are not springs: 0.2 s on `kCurve.standard`.

## Choreography (kit: `kRows`, `kDim`, `kMask`, `kBlurIn`, `kRoll`)

| Beat | Value | Kit |
|---|---|---|
| List rows arriving | `y 16 → 0`, `opacity 0 → 1`, spring .45/.1, offset `index × 0.04 s` | `kRows(tl, rows, t)` |
| List closing | same offsets with `from: "last"` (the bottom row leaves first), 0.2 s, no spring | `kRows(tl, rows, t, { leave: true, from: "last" })` |
| Rows not chosen | opacity to 0.25 (readable, clearly not the subject), 0.2 s; the chosen row grows by spring (`scale 1.03`, .3/.15) and its colour by `kRole.color`, all at the same instant | `kDim(tl, others, t)` |
| Title | words rise from behind a cache, spring .5/.1, 0.05 s between words | `kMask` |
| Text coming into focus | blur 4 px → 0, opacity 0 → 1, rise 8 px | `kBlurIn` |
| Number | one whole number per frame, interpolated on spring 1.2/0 (never columns of digits) | `kRoll` |

Rules read on motion.dev, to apply to a scene:
- **One layer enters at a time.** At the load of the home page the title text is already there at t = 0 and stays static while the single new layer (the orb) enters at ~1 s, easeOutCubic over 1.4 s on two channels offset by 0.16 s (scale and opacity, the second one trailing). Never bring the title and the visual in together: give the eye one thing to follow, and let the text hold still while it does.
- **Offsets of 0.04-0.05 s** read as a wave; from 0.08 s on they read as a queue. A 5-row list is in within 0.45 + 4 × 0.04 = 0.61 s.
- **The subject is chosen by dimming the others**, not by highlighting it alone: 0.25 opacity keeps the context on screen.
- Position and size share one spring; opacity and colour get their own short curve, started at the same time.

## Bench: eases before and after (1920×1080, 60 fps, 6 s)

Same card, 5-row list, title and counter built twice. Before: `power3.out` on everything, `kCount`, the title as one block. After: `kSpring` on card and rows, `kMask` title, `kRoll` counter, `kDim` and `kRows` (open and close), `kRole.color`. `check --json` 0 errors and 0 warnings on both. `motion_report.py` on the after: 40.7 % still frames (the hold at the end of the demo), energy 0.436, against 50.7 % and 0.357 before; second 3-4 is 37 % still after against 80 % before (the springs and the roll are still settling when the before has stopped).
