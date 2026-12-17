# Look "pop": DA sheet and shot list (1080×1920, 12.1 s, a film for TikTok / Reels)

Look: `kit/looks/pop.css`, linked after `kit.css`, before `brand.css`. Film: **Streako** (fictional habit app): ticking
one habit takes the streak from 6 to 7 days and unlocks the "Semaine parfaite" badge.

## DA sheet

| Axis | Choice |
|---|---|
| Ground | one flat, very saturated colour (yellow `#ffd23f`, `--k-pop-ground`), a dot screen of ink at 11 %, no gradient. The screen drifts 88 px over the film (a multiple of its 44 px pitch) |
| Chrome | a phone with a thick ink bezel (12 px, drawn as a `box-shadow`, not a `border`, so `kSet` coordinates stay exact), a camera island, a hard shadow offset 14 px. No macOS window |
| Depth | no blur, no glow, no glass. A 4 px ink outline and a **hard** shadow (6 px cards, 8 px button, 14 px notification), never blurred |
| Shapes | wide radii: phone 96, card 40, control 32, pills and stickers 999. Round dots, tiles at 34 % of their side |
| Type | Fredoka (OFL, round and heavy), 700 everywhere, sentence case, tracking 0 to -.01em. Title 184 px in cream with a `.08em` ink outline (`paint-order: stroke fill`) and a hard drop shadow; the `em` word takes the accent. Hero figure 200 px. Screen labels ≥ 34 px |
| Colours (roles) | pink = action and accent (`--k-accent`, recolourable), green = done, orange = streak, blue = reward, lilac = streak card, yellow = ground and stickers. One flat colour per role, ink `#1a1033` for every text and outline |
| Texture | the dot screen only; no grain |
| Icons | thick strokes (3 to 5.5), flat colour tiles with an outline, round dots. The flame is the same path as `flame` in `kit/icons.js` (Lucide, ISC), yellow on orange with an ink outline |

**Motion tempo** (this look's values; they replace the skill's SaaS defaults).

- Entries: 0.3-0.45 s, springs `kSpring(.4-.45, .4-.55)` (bounce .4-.55, where the kit uses .1-.35). A press is a squash:
  `scaleX 1.18 / scaleY .8` (flame), `.84 / .72` (checkbox), `.97` (card), then a spring.
- Camera: it **jumps** instead of gliding. Lands with `back.out(1.6)` in 0.36-0.42 s (not `expo.out` 0.4-0.7 s), then a
  linear `ease: "none"` drift of 3-4 % until the next seam (holds never freeze). Camera blur only on a jump (8 px on the
  way out, 10 px on the zoom-through landing, 10 px on the crash).
- Exits: 0.2 s `power3.in`, 0.05 s apart.
- Seams used: zoom through the title (blur 14), camera jump to the wide shot, crash zoom (0.1 s, 3 % overshoot),
  colour flood with a survivor. Banned: cross-fade, a slow `power2.inOut` glide over 0.5 s, depth-of-field blur, fade
  to black.
- Cut rhythm: a jump or seam every 0.9-1.8 s (8 in 12.1 s); hero text (≥ 65 px) at most 1.1 s apart.
- Sound: `pop` on each reward spring (not on "Streako": the tail of `impact` masks it), `whoosh` on jumps, `tap` on the
  press, `notify`, then `riser` (peak) + `impact` on the flood.

**Accounts.** Consumer apps, habits, sport, games, creators, students: anything that lives in a TikTok or Reels feed.
Not for a sober B2B or luxury brand.

**`brand.py` on top.** `python3 scripts/brand.py --kit assets/kit --look pop --accent "#2f6bff"` recolours the button,
the `em` word and the end flood; the role tiles (orange streak, blue badge, lilac card, green done) and the yellow
ground stay (tested, snapshot read). On the yellow title page `brand.py` may darken the accent for the `em` word to keep
3:1 (it says so in a `note:` line). `--font` and `--title-weight` when the account has its own rounded face. Avoid
`--radius` (the wide radii are the look), `--button ink` (the look's button follows `--k-accent`) and `--grounds brand`
(the ground is flat yellow, not a pastel gradient); for another ground colour, set `--k-pop-ground` in a project
stylesheet after `brand.css`.

## Shots

Story: **the day shows three habits → "10 min de lecture" is ticked → the streak goes from 6 to 7 → a badge unlocks.**
Readable per shot (≤ 3): the hook, the streak figure, the checkbox, the badge, the name, the button. Legibility floor:
12 × 1080 / 390 = 33 px on screen. TikTok zones: no word rests below 1670 px or above 200 px (`framing.mjs` checks the bands on 9:16); the phone's tab
bar (icons only) reaches the bottom band and its status-bar clock the top one, marked `data-frame-ok` as chrome.

To render: copy `../../kit/` to `assets/kit/` next to `index.html`, then `node ../../scripts/sound.mjs .`,
`npx hyperframes render` (30 fps, read from `data-fps`) and `python3 ../../scripts/master_audio.py renders/<film>.mp4 --target -16`. No music.

| t (s) | Framing: scale × focus (set px) | Action | Camera move | Feedback / payoff | Sound cue (kind @ t) |
|---|---|---|---|---|---|
| 0.00-0.90 | hook, "série" alone at ×1.5 → ×1.62 centred | — | the word grows, then springs back to ×1 | — | — |
| 0.50-1.80 | hook, 184 px | "Garde ta", "en feu" enter 0.07 s apart (spring .4, bounce .45); the flame tile and "chaque jour" bounce and wobble | the line breathes to ×1.04 | "Garde ta série en feu" readable 1 s | `pop` @ 0.74 |
| 1.80-2.00 | hook → ×1.35, blur 14 | — | zoom through, `power3.in` | — | `whoosh` @ 1.82 |
| 2.00-3.15 | ×1.45 on the streak card (540, 540), from ×1.62 blurred | six dots jump in one by one, the flame wobbles, the "6" lands, "jours d'affilée" enters | lands in 0.36 s `back.out(1.6)`, then drifts ×1.035 | the streak is 6 | `pop` @ 2.10 |
| 3.15-3.57 | ×1.04 on the whole phone (540, 965) | header, three habit cards, badges and tabs spring up | jump to the wide shot 0.42 s `back.out(1.6)`, blur 8 → 0 | the whole app | `whoosh` @ 3.13 |
| 3.57-4.37 | ×1.04 → ×1.01, the whole phone | — | linear pull-back drift (a push-in carries "Aujourd'hui" into the top interface band: the text spans 1440 of the band's 1470 px) | reading is the only empty box | — |
| 4.37-5.68 | ×1.4 on the 3rd habit (540, 1230), the rest at 0.12 | the finger (a pink dot) arcs in, presses at 4.92: the box squashes and springs, turns green, "Fait !", a burst | engaged jump 0.4 s `back.out(1.6)`, then a linear drift ×1.03 (4.77-5.59) | the habit is ticked | `tap` @ 4.92 |
| 5.68-6.02 | ×1.45 on the streak card, the rest at 0.12 | — | crash zoom: 0.1 s to ×1.5 (3 % past), blur 0 → 10 → 0, settle 0.3 s `power2.out` | — | `whoosh` @ 5.66 |
| 6.02-6.58 | ×1.45 → ×1.5 on the card | the "6" flies up, the "7" springs in, the flame squashes and bounces, Sunday's dot fills, "+1 jour" (6.12-6.60); a 7-piece burst around the dot, to the right and down, never over "7" or "jours d'affilée" | linear drift | the streak is 7 | `pop` @ 6.10 |
| 6.58-7.70 | ×1.3 on the badge shelf (540, 1500), the only lit shelf | the "Semaine parfaite" medal squashes (7.00), then turns from a grey padlock to a blue star (7.08); a 7-piece burst above the medal | jump to the badges 0.42 s `back.out(1.6)`, blur 8 → 0, then drift ×1.035 | the badge unlocks | `whoosh` @ 6.56, `pop` @ 7.10 |
| 7.70-9.28 | ×0.84 on the set (540, 960), app at 0.14; the badge tile at 312 px on the frame's centre | the tile arrives at ×2.4 and slams to the centre (0.2 s `power3.in`), squashes (`scaleX 1.32 / scaleY .72`) and bounces (spring .5, bounce .6); the card's ground, "Badge débloqué" and "Semaine parfaite" (120 px × 1.2 = 144 px) follow; an 8-piece burst of 58 px pieces on the upper arc | pull-back jump 0.4 s `back.out(1.6)` | 1.2 s breathing hold (card ×1.2 → ×1.23, the tile wobbles) | `notify` @ 7.90 |
| 9.28-9.64 | the blue star tile stays on the centre, the card leaves it | the app leaves layer by layer (0.05 s apart), the card loses its text, ground and shadow and returns to ×1; the pink opens behind | `power2.inOut` 0.34 s | colour flood | `riser` peak @ 9.62 |
| 9.64-12.10 | end card: flame tile, "Streako", button | the badge tile (260 px, centred) is swapped for the mark (same size, same place), which squashes, bounces and rises, then the word and "Allume ta série" spring out; the button squashes once | the whole drifts to ×1.03 until the last frame | "Streako", "Allume ta série" held 2.1 s | `impact` @ 9.64 |

## Measured (60 fps render)

- `npx hyperframes check`: 0 errors, 0 warnings (info only). The app's small text ("Fait · 8 h 05", "Fait · 12 h 40", the three
  badge captions) fades to 0 at 7.70 while the rest of the app dims to 0.14 behind the badge card, so no see-through text is left
  under it; the third habit's confirmation is "Fait !" (2 words, floor 0.4 s), lit about 0.5 s while the engaged shot drifts ×1.03
  from 4.77 before the crash zoom.
- `preflight.py`: 0 errors, 0 warnings. `framing.mjs`: ok, 43 px margin, shot scale ×4.29 (median text 45 → 192 px), longest stretch
  without hero text 1.1 s (6.7 s, the badge shelf, captions at 44 px).
- `motion_report.py`: 12.1 s, 1.5 % still frames (the hook), longest still 0.08 s, no empty frame.
- `index.html`: 298 structural lines outside `<style>` (the check warns above 300).
- `sound_report.py` (`sound.mjs`, then `master_audio.py --target -16`): 12 effects, all ok, attacks +15 to +65 ms from their picture
  (the riser's peak at +65), measured, not heard; -16.0 LUFS, true peak -1.5 dBTP.
- Holds read on the sheet at 4 fps: engaged shot 4.37-5.68, streak 5.78-6.58, shelf 6.58-7.70, badge 7.70-9.28; bursts: same pieces, same order.
