# Sound

A UI film is heard as much as seen: a click with no sound reads as a screen recording, a sound a frame early reads as a mistake. The sound is written from the picture, not placed by ear: every effect is a **cue** on the timeline that shows its cause, and a script turns the cues into audio clips timed to the frame. Then a second script measures the render. Neither listens: say "measured, not heard" when you deliver.

## When a film has sound

| Piece | Sound |
|---|---|
| Launch, feature or demo film, about 15 s or more, that tells something | music bed + effects on its visible actions |
| Short film (6-15 s) for a post people play with sound (X/Twitter, LinkedIn, a launch tweet), or a page with sound on | effects only; music only if the person gives a track (do not fetch one) |
| Site card, looping product visual, feed clip that autoplays muted | silent; still put the cues in (they cost nothing, and a sound version is one command away) |
| The person asked for silence, or gives their own mix | theirs |

## Cues: where each sound belongs

`kCue(tl, kind, t, { gain })` in `kit/motion.js`, on the timeline that shows the cause, at the time the cause is **visible**: the frame the cursor presses, the frame the card is readable, the middle of a sheet's rise. `kType` and `kWrite` add a `type` cue for their span (`cue: false` turns it off, `cue: 1.4` sets its gain). Sub-compositions, `timeScale` and `LEN` are handled: cues are read in film time from the running film.

| Kind | Only on | Lands on |
|---|---|---|
| `click` | a cursor click on screen | the press frame (the squash) |
| `tap` | a touch, a toggle, a small press | the press |
| `type` | text arriving letter by letter (automatic) | the first character, for the typing span |
| `key` | one key: a shortcut, Enter | the key |
| `pop` | a chip, badge, tag or number landing; a card, photo or receipt settling into place (`gain: 0.7`) | the frame it is readable |
| `tick` | a counter step, a checkbox, a small state change, a hover that shows something (a chart point and its tooltip) | the change |
| `notify` | the notification card (the payoff), once per film | the frame it is readable, about 0.04 s after it starts rising |
| `whoosh` | a scene change, a window rising, a fast large move (≥ 40 % of the frame in ≤ 0.4 s) | the middle of the move (its loudest point lands there) |
| `riser` + `impact` | the film's one big moment (the mark, the final title), once | the riser's peak and the impact on that frame |

Rules:
- **One sound per cause.** A click that also turns a button green is one `click`, not a click plus a pop.
- **Fewer is better:** at most 4 struck sounds in any second, and on average one every 0.8 s or more; a busy film drops `tick` and `pop` first.
- **Cause on screen, always.** No whoosh on a cut that does not move; no `pop` on a fade.
- **Over strong music,** a typing burst must still clear the bed (`sound_report.py` says so); if it does not, drop it rather than push its gain: keep `click`, `notify`, `whoosh`.
- **A loop** that has sound: the last cue lands at least 0.4 s before the seam, so no tail is cut.

## The chain (four commands)

```bash
node scripts/sound.mjs <project> [--music bed.mp3 [--music-at 8]] [--sfx-dir sounds/] [--dry]   # before `check`; --dry prints the plan only
npx hyperframes render --output out.mp4               # from the project
python3 scripts/master_audio.py out.mp4 [--target -16]       # -14 LUFS with music, -16 without
python3 scripts/sound_report.py out-master.mp4 <project>/sound/cues.json
```

`sound.mjs` opens the film through the HyperFrames preview, reads the cues, and writes one `<audio>` per cue between `<!-- ui-motion:sound -->` markers in `index.html`, plus `sound/cues.json`. Run it before `hyperframes check` (which then sees the clips) and again after any change to the motion or the cues: the block is rewritten; never edit inside it.

- **Timing.** Struck sounds start so their **attack** (the first 5 ms window within 20 dB of the file's peak) lands one frame after the cue (33 ms at 30 fps, from the root's `data-fps`; pass `--fps 60` to `sound.mjs` when you render with `--fps 60`); swells (`whoosh`, `riser`) so their **loudest point** lands there; a typing burst starts at its file's first key and lasts the typing span.
- **Level.** Each kind has a level, measured on the file: the hit (RMS over 50 ms around its peak) for struck sounds and swells, the median peak of its keys for typing (a burst is mostly gaps: set on its loudest key it plays 10 dB too soft, set on its average it drowns the click). A cue's `gain` multiplies it; a volume over 3.98 (+12 dB) is capped with a warning: that file is too quiet for its kind.
- **Takes.** Repeated kinds rotate their takes (identical files count once) and their pitch (1, 1.04, 0.96), so no sound repeats exactly. A pitched take is a file of its own in `assets/sfx/` (`pop-p104.wav`: resampled like a tape played 4 % faster, 0.7 semitone higher, 4 % shorter), measured like the others before it is placed. Never use `data-playback-rate` for this: the renderer stretches the time and keeps the pitch, so the takes differ in length, not in tone. Typing keeps its own pitch. `tap` and `tick` keep the press only (0.12 s): the library click also holds a release 100 ms later.
- **Lanes.** Each clip goes on the lowest Studio track from 41 up that it does not overlap (music on 40), so `check` reports no `duplicate_audio_track`.

Sounds: the 21 effects bundled with the HyperFrames CLI (Pixabay Content License: commercial use, no attribution), copied into `assets/sfx/` on every run: what plays is what was measured. Your own or edited takes: `--sfx-dir` with files named by kind (`click.wav`, `click-2.wav`…); a kind without a file there falls back to the bundled one. Never edit the copies in `assets/sfx/`: the next run overwrites them.

## Music

- **Their track first**, as given. Else `/media-use` (`bgm`) with the feel and the tempo, not the subject ("light minimal pulse, 118 bpm, bright, no vocals"). No music source: deliver without music and say so in one line; never write music in code.
- **The payoff lands on a downbeat.** `sound.mjs --music` reads the track's beats (`hyperframes beats`, cached in `sound/`) and picks the entry point so a downbeat falls on the last `notify` cue (`--music-land <s>` for another moment, `none` to skip). `--music-at` is the earliest entry, not the entry: the bed enters at the first point after it that puts a downbeat on the payoff (set it past a quiet intro, 8 s into a track that builds for 8 s). It prints where it entered and why; `--music-land none` enters exactly at `--music-at`; no downbeat fits, it says so and keeps `--music-at`.
- The bed sits at −33 dBFS RMS before mastering: a dense track's hits run about 8 dB over its average, and they must stay under a click (−17) and the keys of a typing burst (−20). `master_audio.py` brings the whole mix to −14 LUFS, so the bed is not quiet in the delivered file. It fades in over 0.25 s and out over the last 1.2 s. Louder or softer: `--music-gain` (default 1; 0.7 ≈ −3 dB softer, 1.4 ≈ +3 dB) multiplies the level the script computed; the `volume` it prints is the resulting `data-volume`, not a gain to pass back. `sound_report.py` fails an effect that does not clear the bed around it by 3 dB. A film that ends on a title: end the bed on a bar line with that fade.
- **Silence before the strong beat.** The bed stops for 0.2-0.4 s just before the hits the plan names (`Silences:` in `SHOTS.md`), and
  the picture holds its breath with it: the next beat lands twice as hard. Choose a track that has those gaps, or enter it so they fall there.
- **Two tracks or more to choose from:** `python3 scripts/music_ab.py film.mp4 ab/ one.wav two.mp3@8` plays them under the same picture at the
  same loudness with the names hidden. Let the person choose there: the louder of two tracks always seems better.

## Targets (`sound_report.py`, exit 1 on a failure)

| Measure | Target |
|---|---|
| struck sound: attack after its picture | 0 to +45 ms (fails beyond −10 / +60 ms) |
| swell: loudest point after its picture | −30 to +80 ms |
| each effect over what plays just before it; typing, its keys over the bed's loud parts within 3 s | ≥ 3 dB |
| struck sounds in any 1 s | ≤ 4 |
| sound with no cue (films without music) | none: something is heard with nothing on screen |
| integrated loudness, after `master_audio.py` | −17 to −13 LUFS |
| true peak | ≤ −1 dBTP, no clipped sample |

### When a line fails

Fix the cause, then run `sound.mjs` again; never move an `<audio>` by hand (the next run rewrites it).

| Verdict | Usual cause | Fix |
|---|---|---|
| early or late by 10-60 ms | the `kCue` is not on the frame its cause shows | move the cue to that frame (a press: the scale-down's first frame) |
| early or late by 60 ms or more on a quiet kind (`tick`, `key`, `type`) over music | masked: the report read a music hit near it, not the effect | raise it (`{ gain: 1.5 }` on the cue, 2 at most) or soften the bed (`--music-gain 0.6`), or move the cue 0.1-0.2 s off the beat it collides with |
| under what plays before it (< 3 dB), or not heard | a soft take after a louder effect, or a dense bar of music | the same gain, or space it 0.15 s or more after the previous effect |
| typing starts late | its first key falls in the previous effect's tail | start the typing 0.15 s later, or a gain on the `type` cue |
| true peak still over −1 dBTP after `master_audio.py` | one effect pushed too loud | it prints the loudest moment: lower the cue there (`{ gain: 0.7 }`) |

## Traps

- An `<audio>` without an `id` is left out of the mix; `sound.mjs` gives each one.
- `data-volume` over 1 is applied (+6 dB per doubling, measured), but a loud file pushed there clips before mastering; `sound.mjs` caps at 3.98 and says so.
- `ffmpeg loudnorm` alone is not a master for this: when its gain would push a peak over the ceiling it turns dynamic and pulls the film down under every effect (measured: from +24 dB in the gaps to +1 dB on an impact), so clicks and typing sink. `master_audio.py` applies one fixed gain and a fast limiter instead, and checks the true peak after the AAC encode.
- Measuring by hand: the envelope from `hyperframes audio --json` has an 11 ms hop over longer windows labelled at their start, so every attack reads 20-30 ms early on it. `sound_report.py` takes its own 5 ms envelope; use it, not the CLI's.
- A sound file usually starts on silence or on a soft first note: aligning its start, or its peak, on the picture puts the attack 50-450 ms off. `sound.mjs` measures each file; do not place clips by hand.
- A whoosh inside a riser's build: the riser is the loudest thing there, so the whoosh's loudest point cannot be read on the mix. `sound_report.py` finds the whoosh by its own file instead (from the media start the plan holds, so a take clamped at the film's start is matched on what plays) and says so on its line; a real offset still fails (measured: a whoosh moved 120 ms read +136 ms, late).
- A long effect hides what follows it: `impact-bass-1.mp3` lasts 2.1 s, and a `tap` or `pop` placed less than 1.2 s after an `impact` or a `riser` reads as "under" or "not heard". Leave that space after the hit, or end the film on it.
- The render is quieter than a social post (−25 LUFS for a few effects); that is what `master_audio.py` is for. Run it last, on the final render.
