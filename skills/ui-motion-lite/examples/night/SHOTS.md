# DA "night": a developer tool at night (1920×1080, 10.4 s, X / LinkedIn)

Look layer: `kit/looks/night.css` (linked after `kit.css`, before `brand.css`). Fonts: Geist (kit) + JetBrains Mono (OFL, `kit/fonts/`).

## Fiche DA

- **Background**: near-black (`#0a0c0c` → `#050606`), no pastel gradient. A faint dot grid, a fine grain, and ONE glow in the accent colour at the top right (`color-mix` of `--k-accent` at 15 %).
- **Chrome**: a window drawn as a 1 px outline on a dark panel, three hollow traffic dots, no fill, no gloss; the address bar holds a mono path. No phone.
- **Depth**: 1 px light outlines at 6-10 % white instead of soft shadows. No drop shadow. The notification is dark glass with a 1 px rim. Glow only on the accent (the caret, the active row).
- **Shapes**: radii 4-10 px (window 10, cards 8, controls 6, tags 4, tile 16 % of its side). Pills become square-ish chips.
- **Type**: titles Geist 600, white, tight tracking (-0.04 em), sentence case, ONE word in the accent colour, never a serif italic. Code, numbers, labels, chips, paths: JetBrains Mono 400-600, labels uppercase, tracking +0.06 em. Hero line 214 px at 1920 (116 at 1080); the payoff line 160 px at 1920 (≥ 90 at 1080).
- **Colours**: ink `#eef2ef`, greys `#c5ccc8` / `#929c97` / `#86908b` (≥ 4.5:1 on the panel), accent acid green `#b6ff3b`, which also means "done" and "selected"; amber `#ffb02e` = pending, One neon only.
- **Texture**: grain at 9 % opacity over the stage (z-index above the content, fine enough not to touch legibility) + a faint dot grid.
- **Icons**: line icons (1.8 px stroke) in the accent inside a hollow square with a 1 px accent rim. No gradient tile, no gloss.
- **Motion tempo**:
  - entrances 0.25-0.4 s `expo.out` (text `x 40 → 0`, `blur(5px) → 0`); exits 0.2 s `power3.in`;
  - camera moves 0.4-0.5 s (`power2.inOut` travel, `expo.out` arrival), arrivals at ×1.7-2.3, the payoff at ×0.8;
  - **no bouncing spring**: `kSpring` only with overshoot ≤ 0.1 (rows settling) or 0 (the rolling number);
  - typed text everywhere (`kType`, 0.014-0.035 s per character, block caret), a keycap press stands for the click (no cursor in this film);
  - preferred seams: hard cut on motion (zoom through the title, crash zoom to the log), strip-to-mark; forbidden: crossfade, slow dissolve, bounce-in;
  - cut rhythm: a new frame every 0.5-1.0 s in the middle, holds of 1.2-1.5 s only on the payoff and the end card, each hold drifting to its last frame.
- **Accounts it suits**: CLIs, APIs, infrastructure, observability, security, dev tools, hosting, open-source projects, anything that already ships a dark UI. **Recolour**: `python3 scripts/brand.py --kit assets/kit --look night --accent "#ff4d8d" --ok "#ff4d8d"` (here the accent also means done; tested: ink, grounds, outlines and radii stay the look's). `--font` changes the title face only; keep the mono. Leave `--radius*`, `--tiles`, `--button-shape` and `--tag-shape` alone: they undo the small radii and the outlined tiles.

## Film

Story: **`ship deploy` is typed → build, tests and region run and tick → a preview URL types out → the new deployment turns "ready" → "Déployé en 14 s".** Product and brand ("Shipyard", `shipyard.dev`) are fictional.

To render: copy `../../kit/` to `assets/kit/` next to `index.html`, run `node ../../scripts/sound.mjs .` (writes the effects from the `kCue` marks, generating the pitched variants in `assets/sfx/`), then `npx hyperframes render` (30 fps, read from `data-fps`), then `python3 ../../scripts/master_audio.py renders/<film>.mp4`. No music ships with the example. Renders in `renders/`: `final.mp4` (mastered, effects only), `sheet.jpg` (4 fps), `phone.jpg` (2 fps, 360 px).

Measured (60 fps): `hyperframes check` ok, 0 errors, 0 warnings (only `info`: `canvas_overflow`, `container_overflow`, `panel_out_of_canvas`, `audio_none`); `preflight` 0/0; `framing` ok (margin 43 px, every 0.1 s) with `direction:` longest stretch without hero-size text 0.4 s, shot scale ×3.63 (median text 64 → 232 px); `motion_report`: 1920×1080, 60 fps, 10.4 s, still 4.6 % (frozen repeats 0.3 %), longest still 0.15 s, no empty frame. `sound_report` (`sound.mjs`, then `master_audio.py --target -16`): 16 effects, all ok, attacks -32 to +30 ms from their picture (measured, not heard), -16.4 LUFS, true peak -1.9 dBTP; the region value types without a typing sound, which would cover the ticks of steps 2 and 3.
Reading fixes (from the 18 `line_unread` of the first audit): the tag is "$ shipyard" (2 words); the history, the older deployments and the list title are context text, set below 0.5 opacity from the start (0.4); the Enter keycap lands at 1.5 and the command stays until 1.92; the URL loses `https://` (4 words) and types from 3.6, with a shorter underline (560 px); the address bar reads `shipyard.dev`; the new row's age line is read for 1.08 s; the "en cours" to "prêt" turn moved from 5.2 to 5.45 and the payoff, the end card and its sound cues 0.3 s later (end hold 2.6 → 2.3 s, closing line still on screen > 2 s). The film stays 10.4 s.
Readable at rest (≥ 64 px at 1920): every resting shot except the 0.35 s reveal at ×1.0 (3.55-3.9), where the window is the subject, not its words.

| Time (s) | Framing | What happens | Camera / motion | What the viewer reads | Sound |
|---|---|---|---|---|---|
| 0-0.5 | hook, 214 px | "Déployez en *secondes.*" there from frame 0, sharpens; block caret blinks | breathes to ×1.03 | the promise | — |
| 0.5-1.0 | ×1.4 on the lead word "secondes." | crash push, the rest of the line drops to 0.1 | 0.22 s `expo.out`, blur 5 → 0, then a linear drift to ×1.46 | the lead word | `whoosh` @ 0.5 |
| 1.0-1.15 | lead word → ×2.3, blur 14 | zoom through into the terminal | `power3.in`, hard swap | — | `whoosh` @ 1.0 |
| 1.15-1.75 | ×2.3 on the prompt (560, 330) | `ship deploy` types; Enter keycap pressed at 1.78 | lands 0.35 s `expo.out` from ×2.6 blurred | the command | `type` @ 1.3, `key` @ 1.78 |
| 1.75-3.5 | ×1.8 on the steps (650, 600) | Construction 6,2 s, Tests 142 / 142, Région fra1 each run then tick; history (0.4 from the start) and command (from 1.92) dimmed to 0.14 | pan 0.4 s, then a drift | the steps scroll by | `tick` @ 2.45 / 3.0 / 3.45 |
| 3.55-3.9 | ×1.0, whole window | reveal: the new deployment lands on top of the log, the link row appears | zoom out 0.35 s `expo.out`, blur 6 → 0 | the steps were one pane of a bigger tool | `whoosh` @ 3.55 |
| 3.9-4.95 | ×1.7 on the link (640, 760), the rest at 0.12 | the preview URL (`app-7f3k.shipyard.dev`) types out from 3.6 (0.25 s), is underlined, the arrow slides in | engaged zoom 0.45 s, then a drift | the URL | `type` @ 3.6, `pop` @ 4.5 |
| 4.95-5.95 | ×2.0 on the log (1600, 340) | "en cours" is read, then the new row turns "prêt" (green) at 5.45 | crash zoom (0.1 s), settles 0.3 s, drifts | the log line turns green | `whoosh` @ 4.93, `pop` @ 5.45 |
| 5.95-7.40 | app at ×0.8, opacity 0.22; the notification centred, 900 px wide at ×1.9 → ×2.0 (1800 ≤ 1920 − 86) | "Déployé en 14 s", hero line 160 px, the number rolls 9 → 14; held 1.15 s, breathing | crash: in from ×2.5, blur 10 → 0, settles 0.3 s `power3.out`; scale ×1.9 → ×2.0 linear; camera drifts 30 px | the payoff | `notify` @ 6.1 |
| 7.40-8.10 | the check tile alone | layers leave 0.05 s apart; the tile moves to the centre at the mark's size and becomes the mark | 0.45 s `power2.inOut` | — | `whoosh` @ 7.40, `pop` @ 7.85 |
| 8.10-10.4 | end card | "shipyard" slides out of the mark (no overshoot), `npx shipyard init` types with the caret; the lockup breathes to the last frame | linear breath | the name and the command to run | `type` @ 8.43 |
