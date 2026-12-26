---
name: ui-motion-lite
description: Free edition (2 looks, night and pop, with sound effects). Use when turning a product interface into motion design - a SaaS launch or feature film, an app demo, an animated UI card for a website, a looping product visual - with HyperFrames, Remotion or any HTML-to-video tool, or when such an animation looks flat, static, small, generic, "made by AI", or nothing like the brand or account it is made for.
---

# UI motion

Made by KARIM CHISU. Version 2.1 (December 2026), **lite edition**.

**What this edition holds:** the kit (parts, helpers, icons), two complete looks with their measured example films and sound effects: `night` (dark developer or SaaS tool, 16:9, X and LinkedIn) and `pop` (bright playful app, 9:16, TikTok and Reels), the sound, framing and measuring scripts, and the core references. Pick the look that fits the product: `night` for a tool, a dashboard or anything with a dark UI; `pop` for a consumer app or a feed film. Start from `examples/<look>/SHOTS.md` and its `index.html`.

**Not in this edition:** the other looks (`editorial`, `swiss`, `glass`, the pastel site card), the drawn phone, transformation effects, illustrated scenes, real system interfaces, art direction from an account's posts, and brand-film recreation. Sections below that point to those files belong to the full `ui-motion` skill in Infoprodia (infoprodia.com): skip them here.

## Core principle

An interface on screen is a **set**, not a screenshot. The camera chooses what the viewer reads, the cursor acts, and every action has a visible consequence. Without this, agents put the whole UI flat in the centre, leave the camera still, let only the cursor move, and the result reads as a generic screen recording.

Build from a shot list, render, **measure**, look, fix, repeat. Numbers below were measured frame by frame on agency-made launch films and on hand-tuned site cards; a reference video the person gives wins over them, after you measure it the same way.

## Look: their art direction, else the kit

1. **Their look first.** A film for an account (a brand's site, its Instagram, TikTok or LinkedIn) must read as that account's next post: read `references/art-direction.md`, fill its grid from their posts and site, link the nearest look of `kit/looks/` (`night`, `editorial`, `swiss`, `pop`, `glass`) and take its tempo from `examples/<look>/SHOTS.md`. Then their colours and font: `references/brand.md`, `scripts/brand.py` (with `--look <name>` over a look). No art direction anywhere: the kit as shipped; do not invent one.
2. **Build from the kit.** Copy `kit/` to `<project>/assets/kit/`, link `assets/kit/kit.css` (then `brand.css`), `assets/kit/icons.js` and `assets/kit/motion.js` (plus `assets/kit/effects.js` when one picture transforms into another, `references/effects.md`). **Read `references/look.md` before styling anything**: the parts, the helpers (`kSet`, `kType`, `kCount`, `kDraw`, `kSpring`, `kRows`, `kMask`, `kRoll`, `kColor`…), the look, and what replaces each generated default.
3. **Never:** indigo/emerald buttons or Inter by default, emoji or flat squares as icons, "Lorem" or grey bars for labels, purple glow blobs or gradient text, a coloured stripe on the left of cards, a rainbow of pastel events, badges stuck on corners, a dashed empty "choose a day" box, a glow under a logo or tile, a button caught half-filled, a notification touching a panel edge. Colours in tweens come from `kColor()`, in CSS from `var(--k-…)`, never a hex.

## Illustrated scenes: a world, not only a window

A launch or explainer film can open on a world instead of a screen: a generated still (a *plate*) that the camera moves over, with light and lines drawn on it and type set in the space left for it. The plate's style comes from the account's art direction (printed, clay, blueprint, photograph, painted), never from a default, so two brands never get the same film. **Read `references/scenes.md` before making one:** the plate recipe per look, `scripts/plate.sh` (generate, restyle with `--ref`, upscale), layers and values, shots that work, type over a plate, the traps.

## Real interfaces: official references before any code

A phone, OS or known app screen (iOS Messages, an incoming call, Control Center, a lock screen, Apple Music, an Android or macOS screen) is never drawn from memory. **Read `references/real-interfaces.md` first:** gather the maker's own images (newsroom, user guide, official videos) for each screen, note sizes and glyphs as numbers, then snapshot each built screen and compare it **side by side** with its reference (`ffmpeg … hstack`) until no difference is left, before showing anything. Status bar and island (or notch) on every phone screen; system glyphs, not emoji, for system controls. The drawn phone (frame, status bar, island, glass, finger, sheet from a mini-player) is `kit/phone.css` + `kit/phone.js`: read `references/phone.md`, example in `examples/phone/`.

## 1. Before building: size and story

1. **Where will it be watched, and how wide?** A site card shows ~380 px wide, a post on a phone ~390 px, a desktop film ~1280 px. Not stated: assume 1280 for a 16:9 film, 380 for a card.
2. **Legibility floor:** text the viewer must read is at least `12 × source_width / display_width` px **on screen**, i.e. font size × camera scale (1080-wide card shown at 380 px → 34 px; 1920 film on a phone → 59 px). If your tool's checker sets another floor, use the larger. Reach it with camera scale, never by shrinking the layout. This holds for the payoff screen too: a week planning with one new slot is framed on that slot, not shown whole.
3. **Mute the rest, keep the object recognisable:** **at most 3 story labels per shot** (the ones the action is about) reach the floor, plus the screen's own title. Everything else stays real short text in muted ink, smaller: a calendar keeps its day numbers, a table its column heads and client names, a form its field labels and placeholders. Grey bars stand in only for paragraphs and long descriptions, never for a field, a slot or a list that is about to fill: those start with their placeholder text or empty and build in. A grid of grey pills is not a calendar.
4. Write the story as **one action and its payoff** per shot: "picks 10:30 → slot confirmed", not "shows the booking app".
5. **Fill the frame with the action:** at every moment the region being acted on plus its context (the form, the row and its button, the day column around the new slot) spans at least half the frame width; the changed element itself only needs the legibility floor. Empty white window is not a set: if a framing shows mostly blank UI, push in or move the content. A panel that only waits (skeleton bars, a dashed "choose a day" box) is on screen at most 0.5 s, and never in the loop's first frame. Size each panel to its content: no frame taller than its grid. When a push crops the window, the frame edge cuts through gaps and containers, never through a word or an icon you can half read: the window's dots, address bar and sidebar stay whole or leave the frame. At every camera keyframe, every word stays at least 4 % of the short side inside the frame (43 px at 1080), checked with `toScreen()` on the leftmost and rightmost text of the shot. When a push would put a word inside that margin, push **more**, until the neighbouring words leave the frame whole, or dim them under 0.35 (`kDim`): a word wholly out of frame or dimmed is not in the shot. Push less only in a site card framed with `pin()` (§7).
6. **Budget the time backwards from the payoff:** the payoff is the last visible consequence (the notification, or the number that finishes counting, whichever lands last); the final state stays readable at least 2 s after it. In a 6 s film the payoff lands by about 3.8 s, so the title gets at most 1.3 s and the form at most 1.5 s; cut a beat rather than shorten the payoff. Count the action's time from the frame the title has left (or the card's frame 0), not from the film's start: a title that overruns by 0.3 s takes 0.3 s from the form, never from the final hold.

## Text in its box

A label leaving its pill, a word under another, a line cut by its card read as a broken screen. **Read `references/text.md` before laying out text.** The short version: the box takes its size from its text (no fixed `width`/`height` on what holds text); words that belong together sit in one flex or grid row with a `gap` (`.k-hstack`, `.k-vstack`), never at two absolute positions; padding comes from the role's table (pill 4-8 / 12-16 px, button 48 px sides, card 16-32 px at 1080), never under 0.4 em on the sides; one-line controls get `white-space: nowrap`; no ellipsis or line clamp; a clipping container cuts between lines, never through one. `framing.mjs` checks the results (spill, overflow, padding, clips, overlaps) on every 0.1 s; what it cannot see is listed in `references/text.md`.

## 2. The shot list (fill it before writing code)

Copy `examples/invoice-card/SHOTS.md` (a card) or `kit/SHOTS.md` (a film over 6 s) into the project, replace its rows with your story, and build from it. Its `Banned:` line names the defaults this film refuses (for instance: whole UI at ×1 for more than one shot, a fade between two screens, a logo fading in on a flat ground). Every row needs every column; the sound column names each cue's kind and time, or `—` (a silent card still carries its cues, §8). Times in the table are the times in your code.

| t (s) | Framing: scale × focus point | Action (who does what) | Camera move | Feedback / payoff |
|---|---|---|---|---|
| 0.0-1.3 | ×1.7 on the title field → ×1.0 whole form | form builds itself | dezoom, expo.out | fields land in order |
| 1.3-1.8 | ×1.25 on the button | cursor clicks "Create" | push in, power2.inOut, held | press, ring, button state |

Rules the table must satisfy:
- **No row with "static" camera.** Between moves the camera drifts: x 15-25 px/s with `ease: "none"`, or scale ±2 %/s. A hold that ends the film drifts with `ease: "none"` to the last frame: a `sine.inOut` hold slows to zero and leaves its last 0.3 s still.
- **Framing follows the action:** the focus point is where the next thing happens. The element acted on sits within the middle 60 % of the frame and at legibility scale.
- **A cut lands on motion:** cut while the camera or the content is moving; the next shot enters already moving (dezoom in flight, scroll in flight).

**A film over 6 s is planned in this order, and no code is written before step 4 passes:**
1. **Opening:** before, cause, after, all seen within 2 s. The film starts on an object in one state, someone or something acts on it, it is in another state. The first line of text lands with the result.
2. **Words:** write the film's lines alone, as a text that makes sense with no picture. Three to six lines for 15 s; the product is named in the first one or two. Read each line with a competitor's name in it: if it still works, rewrite it from what only this product does. Each line stays `words / 3 + 0.5 s` or more.
3. **Changes under each line:** a line held 1.5 s or more has 2 or 3 visible changes of the picture beneath it, each with its time. The line stays still, the picture moves on.
4. **Joins and silences:** what stays in place across each change of shot, and where the music stops for 0.2-0.4 s so the next beat hits.
   Then `python3 scripts/plan.py SHOTS.md --play words.html`: 0 errors, and the page plays the words alone at the film's tempo. Boring as text means boring as a film: fix the words there.

**A film (not a site card) over ~6 s: read `references/directing.md` before filling the table.** Five beats (hook, product close, reveal, action → payoff, end card) with their share of the length; at least 4 framings and 3 kinds of seam; hero-size text at least every 2.5 s; ×2 or more between the widest and tightest shots. `framing.mjs` fails a film that misses the last two. It also gives the tested recipes: title with a lead word, zoom through, reveal by zooming out, engaged zoom with the rest dimmed, crash zoom, payoff at centre stage, end card by stripping layers, blur on the camera.

## 3. Camera (one wrapper, one timeline)

Wrap the whole set in one camera element (full frame, `transform-origin` at the frame centre) and animate only `x`, `y`, `scale` on it, chained as keyframes on one tween so there are no seams. Write each keyframe with the example's `aim(setX, setY, scale)` so you think in layout coordinates.

| Move | Measured values |
|---|---|
| Reveal after a cut | from ×1.5-1.8 on the first element to ×1.0, 1.2-2 s, expo-like decay (`(1-2^(-7p))/(1-2^-7)` or `expo.out`); in a site card framed with `pin()`, from ×1.15-1.2 at most; a film lands on a detail at ×2-2.5 and reveals by zooming out to ×1.0 (`references/directing.md`). Chain it into a linear drift (`ease: "none"`), never into a `sine.inOut` move: the decay's tail plus the sine's slow start read as a still second |
| Push on an action | to ×1.2-1.3 centred on the target, 0.45 s `power2.inOut`, **then held and drifting**, not returned; in a site card, ×1.1-1.12 (`pin()` keeps the ground); in a film, ×1.5-1.6 in 0.65 s `expo.out` with the rest dimmed to 0.12 |
| Crash zoom to a consequence | 0.1 s (3 frames at 30 fps: keep the blur, it carries the speed) `power3.in` to 3 % past the target, `blur 0 → 10 → 0`, settle 0.3 s `power2.out`; once or twice per film |
| Motion blur | `filter: blur()` on the camera, peaking mid-move (6-14 px), 0 at arrival; never the registry motion-blur component on the camera |
| Pull back for the payoff | to ×1.0-0.97, 0.3-0.6 s `power2.inOut` / `sine.in` |
| Scroll as transition | the page moves up 40-50 % of the frame, 0.45-1 s, `expo.out` after a click; the next block rises in the same column. Target farther than one frame height: one scroll of at most 1.2 × H in 0.8 s `expo.out`, with the content in between kept short (lay the target closer rather than scroll further); farther still, cut on the scroll's fastest frame |
| Idle | never zero: linear x drift or slow scale breath on the camera, not on titles |

## 4. Cursor and clicks

- **Size:** the larger of 4 % of frame height and 18 px at the display width (1080 card shown at 380 px → 52-60 px; 1920 film → 44-48 px). Drop shadow `0 4px 10px rgba(0,0,0,.25)`. Accent-coloured or black with white outline.
- **Path:** arcs, not straight lines - animate x and y with different eases (x `power2.inOut`, y `power3.out`) or a 3-point path. 0.3-0.6 s per move; it slows into the target.
- **Click = three things within 0.15 s:** cursor squash `scale .86` for 0.07 s yoyo; a ring from the tip (`scale .3 → 1.5`, `opacity 1 → 0`, 0.35 s `power2.out`, 3 px accent border); the target presses (`scale .96-.88`, 0.15 s) and changes state.
- **Payoff within 0.2 s of the click** (state change, scroll, notification). Nothing waits. The change is never under the cursor: the tip rests on the button's edge, away from its label, or the cursor (or the camera) leaves within 0.15 s of the click.
- **After the last click** the cursor leaves the payoff within 0.4 s: it rests clear of the changed element's text or exits the frame.
- In a fast film (legs of 0.25-0.4 s, hover hand, click swarm on a CTA), use the cursor table in `references/transitions.md`.

## 5. Changing screens

Order of preference: **scroll** (same page continues) → **push/morph** (the clicked element grows into the next view) → **match cut on the click** → hard cut while moving. Never crossfade two full UIs over each other: for 0.3 s the viewer sees both and reads neither.

**Any film over ~8 s, or one with several scenes: read `references/transitions.md` before writing a seam.** It gives the measured recipes (match cut on shape, colour flood, iris, zoom-through, text typing across a cut, pill whip-in, 3D slab swing, morph, particles into a logo, light-dark rhythm) and the rule behind the "foam becomes sea foam" effect: at least two of shape, colour, motion and content carry across every cut. Someone gives a film and says "the same": `references/copying.md` (measure it with `scripts/cuts.py`, map their content to ours, never their name, logo or screens). Someone wants a brand film **recreated** ("redo the Apple ad in motion, ours on the left, theirs on the right, with the sound"): `references/recreate.md` and `scripts/recreate.sh` (fetch with the original audio track, scaffold one act per agent, side-by-side with labels and sound).

**Title → interface.** The interface enters while the title is still leaving (0.2-0.3 s overlap, same direction), already framed on its first readable element, so no frame is empty, washed out or plain white. Layering: the window is opaque from its first frame and sits above the title; animate its position, never its opacity; its content is already in place when it enters (the first field or the form title readable, not a blank sheet). Options: the title scrolls up and the window rises in the same column; the title shrinks into the window's header; a hard cut on the title's fastest exit frame into a dezoom already in flight. Never fade the title out, then fade the UI in. A card may also carry its title inside the window (the screen's own heading): then no exit, it is part of frame 0. In a card or a film without a title stage, the title sits on the ground above the window: it leaves upward (`kMask` reversed, or `y: -40` with opacity in 0.3 s `power2.in`) while the window rises 0.2 s behind it in the same column, and it is gone before the camera's first push; it never stays under the window's top edge.

**The next screen arrives built.** When a scroll or cut brings the next screen, its layout (grid, existing items, headers) is already in place as it enters; only the payoff element (the new slot, the new row) animates in, within 0.2 s of the screen settling. A grid that fills in after the scroll reads as loading.

**First frame:** a film's frame 0 shows the title or the product, not a near-empty frame: it is the thumbnail.

**No empty frame between scenes.** The next scene is on screen before the last one has left (0.1-0.2 s of overlap), at every seam, the logo included: a frame with nothing but the ground reads as a dropped shot. `motion_report.py` lists every run of frames with nothing to read (no text, no edge): look at the frame in each run of 0.1 s or more. It is fine when it carries a transition (a flood, a pill whipping in, an iris, particles) or is the one deliberate blackout before the payoff's impact (0.3 s at most, ending on the `impact` cue); a bare ground between two scenes is the defect.

## 6. Elements arriving

- Arrival: opacity 0 → 1 and `y 6-10 px → 0` (cards: plus `scale .96 → 1`). Position, size and layout move on a **spring** (`...kSpring(.45, .1)` for a row, `.5, .12` for a panel, `.3, .15` for a chip); opacity and colour on a short curve (`kRole.fade`, `kRole.color`). An exit is never a spring: 40-50 % of the arrival, one curve.
- Lists: `kRows()` (rows `y 16 → 0`, 0.04 s apart; closing `from: "last"`); when one item is chosen, `kDim()` the others to .25. A row that leaves (accepted, archived) takes its gap with it: the rows below rise by its height on the row spring as it fades, and the block under the list follows; a hole left in a list reads as a bug. Only one layer enters at a time; a title stays still while the layer behind it enters.
- Titles: `kMask()` (words rise from behind a clip) or `kBlurIn()` (4 px blur to sharp); a changing total: `kRoll()` (one whole, readable number on every frame, on a spring; chain calls on one element for 2 → 3 → 2), `kCount()` only for a plain count.
- **Typing:** 22-45 ms per character with `kType(tl, field, t0, { cps: 0.035 })`: the text stays written in the HTML, the placeholder (`data-ph`) goes at the first character, a caret follows. Seekable, editable.
- **Numbers, charts, hover on a point:** a key number counts while its chart draws, starting near 60 % with the chart a third drawn (frame 0 is the thumbnail); exact values, clips and the hover choreography in `references/elements.md`.
- **Numbers agree:** every figure on screen comes from one data set written once in the script: the daily values sum to the key number, the tooltip shows that day's value, the delta is computed from the two periods, the axis covers the data. Derive the text from the data (`toLocaleString`), never type a number twice.
- **The screen stays true to itself:** an action that changes a state changes every place that shows it, on the same beat (a reply sent: the row turns done **and** "4 open" steps to 3, with a `tick`). A count, a badge or a total left behind reads as a fake screen.
- **Transient states** ("Created ✓" for 0.2 s before a scroll) are meant to flash: a checker warning that they are unread is expected; the payoff that follows must hold.
- **Notification = the payoff:** a glass card in front of the window, in a zone planned empty, at least 24 px clear of any text or inner edge, outside the camera wrapper, rising 10 px then floating. **Read `references/elements.md` before placing it** (look, zones, `toScreen()`, the centre-stage variant).

## 7. Site cards and loops (UI card format)

A 4-6 s card for a website: pastel ground, a large cropped window framed with `pin()`, one action, one payoff, a loop whose last frame equals the first. **Read `references/elements.md` (site cards) before building one.**

## 8. Sound

<!-- media -->
> **Sounds, images, clips: free first.**
> - **Sounds**: 21 effects come with the HyperFrames CLI (Pixabay licence); pass other picks with `--sfx-dir`. More choice: the user's own pack if they have one, the `sound-bank` skill (508 sounds, 320 in the public domain), or `git clone --depth 1 https://github.com/wyzowl/sfx-kit` (320 sounds, CC0).
> - **Images and clips**: the generator the user already has, whatever it is. None: Google Flow (free images every day), then ChatGPT. Higgsfield or another paid tool only if it is connected or asked for, with the total cost announced first.
> - **No generator**: the interface is built in code, no image is needed. Never block the video for that.
> - Step by step, limits and licences: [references/free-media.md](references/free-media.md) (or the `free-media` skill).
<!-- /media -->

To use other sounds: one folder, one file per kind, named by its kind (`click.ogg`, `click-2.ogg`, `whoosh.ogg`…), passed with `--sfx-dir`. With `sound-bank`: `find.py --take free/interface/click-mouse-medium.ogg=click --to sounds`.

A film over ~15 s that tells something has a music bed and an effect on each visible action; a short film for sound-on gets the effects, and the bed too when the person has one or a licensed source exists (`references/sound.md`); a site card or a muted feed loop stays silent, but still carries its cues. Mark each cause where it shows: `kCue(tl, "click", t)` in `click()`, `"notify"` when the notification is readable, `"whoosh"` on a scene change or a fast large move, `"pop"` on a badge or number landing (`kType` and `kWrite` mark their own typing). One sound per cause, at most 4 struck sounds in any second. Then `node scripts/sound.mjs <project> [--music bed.mp3]`, before `hyperframes check` and again after any change to the motion, writes the clips, timed so each attack lands one frame after its picture, each kind at its level and the music's downbeat on the payoff. Never place a clip by hand, never write music or tones in code. **Read `references/sound.md` before adding sound:** the kinds, the levels, music, and the checks.

## 9. Render and measure (required)

Before rendering: `python3 scripts/preflight.py <project>` next to `hyperframes check`. It catches what `check` does not: an id used twice (the render puts a video's frames into the first element with its id, so the snapshot looks right and the render shows a blank tile), kit helpers without `motion.js`, `brand.css` before `kit.css`, colours written in tweens.

Render at **30 fps**: `data-fps="30"` on the root (the render reads it; `--fps` overrides). The camera blur and the eases carry the motion; 60 fps doubles the render time for a gain few viewers see. Use 60 only when the person asks, or to copy a 60 fps reference frame for frame (`references/copying.md`). Then:

```bash
node scripts/framing.mjs <project>                       # every 0.1 s: words vs the frame edge, the notification's 24 px, the cursor, the 9:16 interface bands; text in its box (references/text.md); direction (films > 6 s)
python3 scripts/motion_report.py out.mp4 [--loop] [--ref reference.mp4]
python3 scripts/pace.py out.mp4 --plan SHOTS.md           # films: quiet passages, and what changes under each line
python3 scripts/joins.py out.mp4 joins/ --plan SHOTS.md   # films: every frame around each join; look at each strip
python3 scripts/master_audio.py out.mp4 && python3 scripts/sound_report.py out-master.mp4 <project>/sound/cues.json   # films with sound: on the mastered file
bash scripts/sheet.sh out.mp4 sheet.jpg 10 8 240        # 10 frames/s strip: read it
bash scripts/sheet.sh out.mp4 phone.jpg 2 5 360         # phone floor: every resting cell readable at 360 px
bash scripts/side_by_side.sh out.mp4 reference.mp4 cmp.mp4
```
The scripts need Python 3.9+ (standard library), `ffmpeg`/`ffprobe` and the HyperFrames CLI (`framing.mjs` and `sound.mjs` use its Chrome). Only the copy tools `frame_match.py`, `score_render.py`, `frame_offset.py` and `recreate.sh compare` (`references/copying.md`, `references/recreate.md`) also need `numpy` and `Pillow` (`pip install numpy pillow`).

| Measure | Target |
|---|---|
| still frames (no zone moves) | ≤ 10 % |
| empty frames (`motion_report.py`), each run of 0.1 s or more looked at | none is a bare ground between scenes |
| longest still | ≤ 0.3 s, except a deliberate hold before the payoff ≤ 0.5 s |
| films: quiet passages (`pace.py`) | none before the end card, except a line the viewer is reading |
| films: changes under each held line (`pace.py --plan`) | as many as the plan says |
| films: each join, frame by frame (`joins.py`) | what stays is at the same place on every frame; no empty frame, no doubled word; `isolated frames: none` |
| loop seam (cards) | ≤ 2 × median step |
| vs reference | rhythm correlation ≥ 0.8 |
| words cut by the frame, or inside the 4 % margin (`framing.mjs`) | none held 0.3 s or more |
| text in its box (`framing.mjs`): spill, overflow, pad, clipped, truncated, overlap, straddle, wrap, broken | none held 0.3 s or more |
| notification within 24 px of text or over an inner panel's edge; cursor resting half out of frame (`framing.mjs`) | none held 0.3 s or more |
| 9:16: words in the platform's interface bands, top 200 px and bottom 250 px (`framing.mjs`, `--zones` for other bands) | none held 0.3 s or more |
| direction, films over 6 s (`framing.mjs`) | hero-size text (6 % of the short side) at least every 2.5 s; shot scale ×2 or more |
| phone sheet at 360 px | the 1-3 labels of every resting cell readable |
| sound (`sound_report.py`) | each attack 0 to +45 ms after its picture, every effect heard, −17 to −13 LUFS, true peak ≤ −1 dBTP |

A single second above 30 % still is a dead stretch even when the total passes: add a camera drift or a secondary motion there.

**Payoff frame, full size (required):** extract the frame 0.5 s after the notification lands (`ffmpeg -ss <t> -i out.mp4 -frames:v 1 payoff.png`) and open it at full size. Three edges must cover no word: the notification (not even the new item's corner or a column header), the cursor (it has moved at least 40 px clear of the payoff's text), and the frame edge (a crop through a word, `lanify`, `anning`, means the camera or the layout moves). Do the same for the first frame of each screen. Any hit: move the layout or the camera, re-render, extract again.

The render writes `data-hf-id` attributes into the source HTML: after a render, a scripted edit that matches exact text can miss; strip them (`data-hf-id="[^"]*"`) before matching.

`framing.mjs` runs on the project, before or after the render, and names each word, its element and the seconds it sits cut or too near the edge; it covers every frame between keyframes, where `toScreen()` checks only the keyframes. Mark an intended bleed (a marquee) with `data-frame-ok`.

**Look cheaply:** run the numeric checks first and look only once they pass; then look at one grid of 4 frames at 800 px wide (`ffmpeg … tile=2x2`), not at separate full-size images; loops of render → check → fix can run in a subagent that returns the failing rows and the grid path only.

Then look at the sheet: at the display width, can you read the 1-3 labels? Does any frame show mostly blank UI or a washed-out transition? Does every cut land on motion? Is the payoff visible within 0.2 s of the click? Fix, re-render, re-measure.

**Fresh eyes (films):** give the phone sheet, and nothing else, to a reviewer with no context (a new subagent) and ask what the product does, what was tapped and what changed. If the answer is not one correct sentence, the story is not on screen yet: fix the framing or the beat it missed.

## HyperFrames specifics

`examples/invoice-card/` is a rendered card (5 s loop, 30 fps), `examples/launch-film/` a 7.2 s 1920×1080 film with a title, `examples/expense-post/` a 10.8 s 1080×1080 social film directed shot by shot (every technique of `references/directing.md`); each has its `SHOTS.md`. One film per look, each opening its `SHOTS.md` with the look's DA sheet and tempo: `examples/night/` (CLI, 1920×1080, 10.4 s), `examples/editorial/` (restaurant booking, 1080×1350, 12 s), `examples/swiss/` (festival tickets, 1080×1080, 12 s), `examples/pop/` (habit streak, 1080×1920, 11.6 s), `examples/glass/` (AI savings assistant, 1080×1920, 11.6 s). `examples/effects/` (1920×1080, 10 s) shows the eight effects of `kit/effects.js`. `examples/phone/` (1920×1080, 6 s) is the drawn iPhone: finger tap, player opening from the mini-player, Dynamic Island. Reuse their **mechanics** (`aim()` / `toScreen()` / `pin()`, one camera tween, `move()` arcs, `click()`, glass notification, loop reset, `LEN`), never their story or layout. **Read `references/hyperframes.md` before writing the composition:** it explains those parts and the traps (motion blur under a zooming camera, two tweens on one camera property, `gsap.set` vs `tl.set`, `init` size and folder, one file or sub-compositions).

## Common mistakes

| What agents do | Do instead |
|---|---|
| A system screen (Messages, call, Control Center) drawn from memory: emoji reactions, opaque header, no status bar | `references/real-interfaces.md`: official references, then a side-by-side comparison of every screen before showing it |
| Whole UI centred, camera still for the whole film | Shot list with scale × focus per shot; push on actions; drift between |
| Full calendar / form with 14 px text in a card | Crop to the acting region, legibility floor, ghost the rest |
| Only the cursor moves, holds of 0.4-0.6 s | Camera drift, staggered builds, payoff ≤ 0.2 s after a click |
| 60 fps by reflex: twice the render time | 30 fps, `data-fps="30"`; 60 only on request or to copy a 60 fps reference |
| `width: 120px` on a pill, a card at a fixed height, name and amount as two absolute spans | box sized by its text and the role's padding, one `.k-hstack` row (`references/text.md`) |
| Crossfade from form to next screen | Scroll, push/morph or cut on motion |
| Small flat toast in a corner | Glass notification overlapping the window edge, rising and floating |
| A film that opens on a sentence, the product named at the end, 20 texts in 16 s | the four planning steps of §2, then `plan.py` |
| Judging from 5 snapshots | `motion_report.py` + a 10 fps sheet, every render |
| Title fades out, then the UI fades in (a blank or white frame between) | UI enters while the title leaves, framed on content |
| Payoff screen shown whole (a full week, a full table) | Frame the one thing that changed at legibility scale |
| Copying the example's story | Copy its mechanics; write your own `SHOTS.md` |
| Default colours, flat icons, grey bars everywhere | Build from `kit/`: tiles, ink, Geist, real short text |
| The product has its own look and the film comes out in the kit's indigo and Geist | `scripts/brand.py` from their colours and font files; `kColor()` in tweens |
| The account's posts are dark, printed, a poster or playful, and the film is the kit's pastel window in their colour | `references/art-direction.md`: the nearest look of `kit/looks/`, its tempo, `brand.py --look` |
| A launch film delivered silent, or a whoosh on every cut | `kCue` on each visible cause, `sound.mjs`, music for films over ~15 s; one sound per cause |
| Clips placed by ear, the click heard before the press | `sound.mjs` from the cues, then `sound_report.py` on the mastered render |
| Checking the frame edge only at keyframes | `framing.mjs` on every 0.1 s |
| Numbers typed by hand that disagree (series ≠ total) | one data set, every figure derived from it |
| A film at ×1.0-1.2 from start to end: the same frame for 8 s | `references/directing.md`: close detail, wide reveal, engaged zoom, crash zoom, payoff at centre stage; `framing.mjs` direction |
| Pushing less so words keep the margin | push more until the neighbours leave whole, or dim them |
| End card: the logo fades in on a flat ground, or the survivor is swallowed by the ink and the logo grows from a dot | strip the screen to one element in the brand colour; it becomes the logo, on top of the ink (`references/directing.md`) |

`references/measured.md` holds the measurements behind these numbers and how to measure a reference the person gives.
