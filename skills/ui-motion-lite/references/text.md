# Text in its box

Read before laying out any text: a label, a pill, a button, a card, a title on the ground. Agents get text wrong in the same few ways: a fixed width or height around text, two absolute positions for words that belong in one flow, padding guessed element by element, a clipping container cut through a line. A frame with a label leaving its pill reads as a broken screen, however good the camera is. `framing.mjs` measures the results on every 0.1 s of the film (the table below: what it checks, and what it cannot see); this page says how to lay text out so it passes the first time.

## The rules

1. **The box follows its text.** No fixed `width` or `height` on an element that holds text: its size is its padding plus its content (`display: inline-flex`, `width: fit-content`, grid tracks `auto`). Fixed sizes belong to the stage, the window, grid columns and tiles; text in a fixed column wraps inside it (`max-width` in `ch`) or is shortened.
2. **One flow per block.** Words that belong together (name and amount, label and value, icon and label, title and date) sit in one flex or grid row with a `gap`, never at two absolute positions. Position the **block** (window, card, notification) absolutely, never the words inside it. The kit gives `.k-hstack` (a row, centred, gap 16) and `.k-vstack` (a column, gap 8); set `--k-gap` to change the gap.
3. **Padding comes from the role, not from the eye.** Multiples of 4, the same value for every element of a role (one pill padding in the whole film):

   | Role | Text (1080 card) | Padding: top-bottom / sides | Height | Kit part |
   |---|---|---|---|---|
   | Tag, pill, chip, delta | 26-32 px | 4-8 / 12-16 px, at least 0.4 em on the sides (16 px from 30 px text) | from its padding | `.k-tag` `.k-pill` `.k-delta` |
   | Button | 34 px | centred / 48 px | 84 px | `.k-btn` |
   | Field | 32 px | centred / 24 px | 84 px | `.k-field > div` |
   | Event, task, list row | 28-32 px | 12 / 16 px | from its content | `.k-ev`, a `.k-card` row |
   | Card, panel, column | 26-40 px | 16-32 px | from its content | `.k-card` `.k-col` |
   | Tooltip | 28 px | 16 / 24 px | from its content | `.k-tip` |
   | Notification | 40 / 32 px | 20 px, 40 px after the text | from its content | `.k-notif` |

   At 1920 wide multiply every px by 1.78. Use the kit part rather than restyle it; a new part takes the padding of the role it resembles. Never under 0.4 em on the sides, or 0.15 em between the letters and the top or bottom edge (the check's floor), whatever the look. Text bigger than a hero title (6 % of the short side) is judged as hero size: a poster number needs a hero's padding, not 0.4 of its own size.
4. **Margins between texts.** Inside a block: label to its value 4-8 px (0.15-0.3 em), the lines of one block share one gap. Between blocks: 16-24 px, the same gap for every pair of the same kind. A text and a block it does not belong to: at least 24 px apart, or the text inside the block with that block's padding; never across its edge.
5. **One-line controls stay on one line.** Buttons, pills, tags, chips, tabs and the URL get `white-space: nowrap` and a width that follows the text. A label longer than its control is shortened ("Pay €1,240", not "Proceed to payment of €1,240"); the font never shrinks under the legibility floor to make it fit.
6. **A film never truncates.** No `text-overflow: ellipsis`, no `-webkit-line-clamp`, no `word-break: break-all`: the viewer cannot hover to read the rest. Paragraph text gets `max-width: 28-40ch` and `text-wrap: pretty`; titles `text-wrap: balance`.
7. **Line height and centring.** UI text 1.2-1.3, titles 0.9-1.05 (a tight display face also needs its `ascent-override`, `references/look.md`). Centre with flex or grid (`place-items: center`), never with `line-height` equal to the box height or a hand-tuned `top`.
8. **Lay out with the longest real string.** The biggest amount ("12 480,00 €"), the longest name, the language with the longest words (German, French): the layout is built for it, then the short strings fit by themselves.
9. **A container that clips cuts through gaps, never through a word.** A box with `overflow: hidden` or a mask is sized to whole lines (`n × line-height + padding`) or its text is shortened; a list cropped by the window ends on a gap between rows.
10. **Move the block, not the text's layout.** Scale or translate the block; never animate `font-size`, `width`, `padding` or `letter-spacing` of text on screen: the lines rewrap mid-move and words jump.

## What `framing.mjs` checks

Every 0.1 s, every visible word (35 % opacity or more), measured on screen against the nearest ancestor that draws a box: a background, a border or a shadow that shows (a box drawn by borders only is judged on its bordered sides; a fill the colour of the ground behind it, a lone radial glow, gradient text, a blurred or blended layer draw no edge). Sideways the word's own width counts; up and down its letters (0.7 em around the line's middle, where capitals and lowercase sit), so a tight display line-height is not a fault. A rotated or 3D-turned element is skipped: its bounding box is not its shape. A problem fails when it holds 0.3 s or more (`--hold`); shorter ones are words in motion and only listed.

| Kind | What it means | Fix |
|---|---|---|
| `spill` | a word past the inner edge of its box (a label leaving its pill), or past the box around that one (a `nowrap` pill leaving its card) | rule 1: the box follows its text, or shorten the text |
| `overflow` | a word past the content width of its own block, even where no box is drawn | rules 1 and 5: no fixed width around text, no `nowrap` in a narrow column |
| `pad` | inside its box but under 0.4 em from a side or its letters under 0.15 em from the top or bottom | rule 3: padding of its role |
| `clipped` | part of a word (0.9 em of its height) cut by a container's `overflow` or `clip-path`, the cut holding still | rule 9 |
| `truncated` | an ellipsis or a line clamp hides part of the text | rule 6 |
| `overlap` | two words of different elements drawn over each other on the same surface | rule 2: one flow with a gap |
| `straddle` | a word half over the edge of a block that holds text and does not hold this word | rule 4: inside the box, or 24 px clear of it (the check sees the overlap, not the 24 px) |
| `wrap` | a one-line control (a pill shape wider than tall, or `.k-btn` `.k-pill` `.k-tag` `.k-delta` `.k-slot`) on two lines or more | rule 5 |
| `broken` | one word split across two lines (a compound with a hyphen, a path, CJK text may break) | rule 6: widen the column or shorten the word |
| `legible` | a word hard to read on what is behind it: a picture, a video, glowing SVG strokes, a ground too close to its colour | a flat backing or a dark shade under the text, a text-shadow, or the text moved off the picture and the strokes |

`legible` is measured on pixels, every 0.2 s: a screenshot with the letters emptied gives what is behind each word, read in windows 0.6 em wide (about a letter), only where the letters show (a cursor or a panel over the word hides them). The text colour against the darkest and the lightest tenth of that ground must reach 3:1 (WCAG's floor for large text), and 4.5:1 where the ground contrasts with itself more than the text does with it: a white title on a dark plate reads 17:1 and passes, the same title across a blue glowing stroke reads 3.3:1 on a ground that varies 5:1, and fails. With a `text-shadow` or a `-webkit-text-stroke` the median of the ground counts, at 3:1. It fails when held 0.5 s (a colour or a ground changing under a word, a sheet rising under a status bar, takes less), or `--hold` if longer. Not judged: opacity (a `kDim` backdrop is dim on purpose; the colour is judged), gradient text (`background-clip: text`) and text inside it, SVG `<text>`, text under 1.5 % of the short side (16 px at 1080).

Not seen by the check, so yours to look at: fixed sizes and absolute positions as such (only their results), the same padding for every element of a role, the margins of rule 4, rules 7, 8 and 10, boxes drawn by `::before`/`::after` or `mask-image`, round corners (the inner box is a rectangle), and text under a rotated or 3D-turned element (the run lists it as "not checked in its box").

Not counted: a word wholly hidden by its container (a row below the window's edge), a kMask word rising from its cache (the cache holds that one word), a clip still moving (a wipe or a kMask cache revealing a line: only a cut that holds still fails), the `pad` of text of 3 characters or fewer (an avatar's initials, a step number, a glyph in a fixed tile), a word highlighted inside running text, a bar with no text thinner than the word (a marker stroke, a progress track: `straddle` skips it), an offset-only hairline shadow (`0 1px 0`: a rule, not a box), the same word drawn twice (a colour wipe over a copy), text under 35 % opacity (a `kDim` backdrop), text inside `[data-text-ok]` or `[data-frame-ok]`. Mark with `data-text-ok` only an effect you mean and have looked at (a poster word bleeding off its block on purpose), never a problem to silence; say which in `SHOTS.md`. `--text off` skips these checks (a frame-for-frame copy of a film that has the defect).

## Common mistakes

| What agents do | Do instead |
|---|---|
| `width: 120px` on a pill, `height: 40px` on a card | padding from the role table; the box takes its size from its text |
| Name and amount as two `position: absolute` spans | one `.k-hstack` row, `justify-content: space-between` if they sit at both ends |
| A different padding on each card | one padding per role, from the table |
| `text-overflow: ellipsis` to make a long name fit | a shorter real name, or a wider column |
| `line-height: 84px` to centre a button label | `display: inline-grid; place-items: center` (as `.k-btn`) |
| Animating `font-size` for a title that grows | scale the title's block (`scale`), the text keeps its layout |
| A list in an `overflow: hidden` panel cut through the middle of a row | size the panel to whole rows, or let the window's edge crop it between two rows |
