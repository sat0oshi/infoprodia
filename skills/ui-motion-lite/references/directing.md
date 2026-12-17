# Directing a product film

A film that only animates the screen at one size reads as a screen recording with eases. What an agency adds is
**direction**: the camera chooses, for each beat, the one thing to look at, and changes size and place between
beats so the viewer always knows where to look and never sees the same frame twice. Every value below is used in
`examples/expense-post/` (10.8 s, 1080×1080) and passes `scripts/framing.mjs`; its `SHOTS.md` maps each technique to
its seconds.

## The skeleton

Five beats. Shares of the film's length (10 s → seconds in brackets); a 20 s film stretches the middle, not the
ends.

| Beat | Share | What the viewer gets | Framing |
|---|---|---|---|
| Hook | 15-20 % (0-1.8) | a small story: before, cause, after, then the promise in ≤ 6 words at hero size | tight on the object acted on; the line lands with the result, 100-120 px at 1080 |
| Product, close | 15 % (2.0-3.5) | one detail doing something (a scan, a field filling) | ×2-2.5 on the detail |
| Reveal | 5-10 % (3.5-4.2) | where that detail lives | zoom out to ×1.0, the whole screen |
| Action → payoff | 20-30 % (4.2-7.7) | one tap, and what it changed | engaged zoom, crash zoom, isolated element, then the payoff at centre stage |
| End card | 20-25 % (7.7-10) | the name and where to go | logo lockup + call to action |

Rules the shot list must satisfy (`framing.mjs` checks the first two on any film over 6 s):

- **Hero text at most every 2.5 s:** some word on screen is ≥ 6 % of the frame's short side (65 px at 1080).
- **Shot scale ×2 or more** between the median text of the widest and the tightest frames (the example: ×4.3).
- **At least 4 framings** (close detail, wide, engaged on the action, the payoff) and **at least 3 kinds of
  seam** (zoom through, zoom out, crash zoom, strip-to-logo, ink…), never the same seam twice in a row.
- **Every hold moves, to its last frame:** a drift or a breath (`scale` +3-5 % over the hold) with `ease: "none"`, or the
  element itself. An `expo.out` arrival followed by a `sine.inOut` breath leaves ~0.4 s still (the decay's tail, then
  the sine's slow start): that one second fails the 30 % still rule even when the film passes 10 %.
- **Phone floor on the wide shot:** at ×1.0 a 1080 square often drops a label under 36 px on screen. Land the reveal
  at ×1.1-1.12 and drift from there; the ×1.15-1.2 cap of SKILL §3 is for site cards, not this.

## Framing tight without cutting words

A word cut by the frame edge reads as a mistake; a word wholly out of frame is simply not in the shot. So frame
**tighter, not looser**: pick the scale and centre so every word of the neighbouring panels is either wholly in
(43 px from the edge at 1080) or wholly out. Measure the boxes first (set coordinates through `kSet`, or
`getBoundingClientRect()` divided back through the camera), then solve: the frame's left edge on the set is
`cx − 540 / s`; it must fall to the right of the last glyph you want gone. The ×1.1-1.2 caps in SKILL §3 are for
site cards framed with `pin()`; a film frames by `aim()` at any scale the words allow. When a neighbour cannot be
pushed out, dim it under 0.35 (next section): `framing.mjs` skips words under 0.15 opacity, and the notification
check skips anything under 0.35.

## The techniques

**Title with a lead word (the hook's line, once the action has landed).** One word alone at ×1.9 in the frame's centre, drifting to ×2.0 (0.5 s
`sine.inOut`); then it travels to its place in the line (0.5 s `kBezier(.5, 0, .05, 1)`) while the other words
enter around it, 0.07 s apart: `opacity 0 → 1`, `x 56 → 0`, `blur(6px) → 0`, 0.35 s `expo.out`. One word in
italic accent colour carries the promise ("*done*"). The read hold breathes to ×1.04.

**Zoom through the title into the product.** Last 0.2 s of the title: `scale → 1.35`, `blur(14px)`,
`power3.in`; `whoosh` at the start. Hard swap on the fastest frame (`tl.set` opacity 0/1), and the product lands
from 12 % bigger and `blur(10px)` to its frame in 0.4 s `expo.out`: the blur hides the cut, the decay makes the
landing. Whatever the close-up shows must already be there on the swap frame: if it arrives (a card springing in),
start its tween ~0.07 s before the swap, or the first frames after the cut are a blank window.

**Close detail with its own motion.** At ×2.3 the detail must do something within 0.1 s of landing: a scan line
sweeping the receipt (0.5 s `power1.inOut`, a gradient trail, not a glow), a field typing (`kType`), a number
rolling (`kRoll` from a wrong value: €12.00 → €48.20 in 0.6 s), a chip popping (`kSpring(.4, .3)`). A pan between
two details (0.5 s `power2.inOut`) keeps the scale.

**Reveal by zooming out.** From the detail to ×1.0 in 0.7 s `expo.out` with `blur(6px) → 0` on the camera over
the first 0.35 s; the screen around it finishes building during the move (the new row lands, the others step
down with `kSpring(.45, .1)`). The viewer learns the detail was one pane of a bigger thing.

**Engaged zoom + isolate.** Before the tap: camera to ×1.5-1.6 on the button in 0.65 s `expo.out`, and
`kDim` everything else to 0.12 over 0.25 s. The cursor arcs in (x `power2.inOut`, y `power3.out`, 0.6 s) and
clicks: cursor `scale .84` 0.1 s from its tip (`transformOrigin: "21% 14%"`), button `scale .94` yoyo 0.08 s, fill
0.18 s, label swap. The dim also solves framing: dimmed words are allowed to be cut.

**Crash zoom to the consequence.** 0.17 s after the click: camera to 3 % past the target frame in 0.1 s (6
frames) `power3.in`, `blur 0 → 10` on the same 0.1 s, then `blur → 0` and settle to the frame in 0.3 s
`power2.out`; `whoosh` 0.02 s before. Swap what is dimmed on the fastest frame (`tl.set` at mid-move): the other
rows at 0.35, the changed one at 1. The button just clicked goes with the others: `framing.mjs` checks words, not
shapes, and a saturated sliver of it at the frame's edge (its label wholly out) reads as a mistake. The payoff (`Pending → Paid`) plays at normal speed after the settle, with
its `pop`.

**Payoff at centre stage.** The notification lands where the screen has room (spring 0.5 s), then lifts to the
frame's centre and grows to ×1.25 (0.7 s `expo.out`) while the camera pulls the app back to ×0.8 and dims it to
0.22. Its hero line reaches 90 px. Size it first: on-screen width = width × scale ≤ frame − 2 × 43 px (994 at 1080), so a
760 px card stops at ×1.3 and a 700 px card at ×1.42. It holds 0.9-1.2 s, breathing, then the end card strips it: longer is the same frame
for 5+ cells of the contact sheet. Mark the notification `data-layout-allow-overlap` (HyperFrames' layout check
otherwise reports the intended overlap).

**End card by stripping layers.** Every layer leaves 0.05 s apart (`y 24`, `scale .92`, `opacity 0`, 0.22 s
`power3.in`) except one element in the brand colour; the window's frame fades to nothing (`kColor("surface", 0)`,
never a hand-typed `rgba`); the camera brings the survivor to the centre at ×1.5 (0.5 s `power2.inOut`). The survivor
**becomes** the mark, it never disappears: a button folds into a square tile (`clip-path: inset(0 X 0 X round R)`,
X = (width − height) / 2, label out in 0.12 s), presses once (`scale .94` yoyo); on one frame it is swapped for the
mark set to the same on-screen size and place, and the mark grows to ×1 (`kSpring(.45, .35)`) while the ink opens
**behind it** (`clip-path: circle(0 → 75%)`, 0.42 s `power3.out`). Layering: the ink is its own layer under the
lockup, never the lockup's clipped parent: with the mark inside the clipped ink, the first frames show a dark disk
swallowing the green and a mark growing from a dot; the word slides out of the mark (both
start offset by half the word's width, `kSpring(.5, .08)`, the word revealed by `clip-path: inset`); the call to
action rises; the lockup breathes to ×1.05 until the last frame.

## Motion blur on the camera

Animate `filter: blur()` on the camera wrapper, peaking during the fast part of a move and 0 at arrival: 10 px on
a 0.1 s crash, 6 px on a 0.7 s zoom out, 14 px on a zoom through. Never the registry's motion-blur component on
the camera: it copies the whole subtree per frame. Never blur a resting frame.

## Eases: vary them by role

| Role | Ease |
|---|---|
| Arrival (camera lands, element lands) | `expo.out` |
| Camera travel between two frames | `power2.inOut` |
| Leaving, zoom through, crash | `power3.in` |
| Overshoot on a small element | `kSpring(visualDuration, .3-.35)` |
| Layout settling (rows stepping down) | `kSpring(.45, .1)` |
| Holds, breaths | `sine.inOut` (or `none` on the film's last hold) |

These are the kit's SaaS tempo. A look from `kit/looks/` brings its own table (its `SHOTS.md`: `swiss` has no spring
and no blur, `pop` bounces at .4-.55 and lands the camera with `back.out(1.6)`, `editorial` moves in 0.7-1.5 s).
Two rules hold in every look: a jump cut written as `steps(n)` needs n ≥ 9 over 0.22-0.32 s, or two frames in three
are still and the still-frame share fails; and the reading time `check` asks for (`line_unread`) beats the look's
tempo: a nervous look gets more cuts, not shorter reads.

## Checking direction

1. `node scripts/framing.mjs <project>`: 0 failures, `direction:` line within the rules above.
2. Contact sheet at 4 fps (`bash scripts/sheet.sh film.mp4 sheet.jpg 4 8 270`): outside the end card's last hold and
   the payoff's hold (0.9-1.2 s, 4-5 cells, breathing), no more than 3 neighbouring cells with the same framing; every
   row shows a change of scale. A slow look (`editorial`) may hold one read shot up to 1.4 s if something in it moves
   (a rule drawing, a line rising); say so in `SHOTS.md`.
3. Phone sheet (`bash scripts/sheet.sh film.mp4 phone.jpg 2 5 360`): every resting cell readable at 360 px.
4. Watch every frame of each seam (`python3 scripts/joins.py film.mp4 joins/ --plan SHOTS.md`): no empty frame, no
   element popping in at full size, no layer visible beneath an opaque one.
