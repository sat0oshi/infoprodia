# The kit's look

Read before styling anything. `kit/` holds a finished look taken from hand-made agency site cards; build from its parts and recolour through `scripts/brand.py` (`references/brand.md`), never restyle them.

`kit/looks/` holds five more complete looks (`night`, `editorial`, `swiss`, `pop`, `glass`), each a layer linked after `kit.css` that changes ground, chrome, depth, shapes, type and texture over the same parts and helpers. When the film wears one (`references/art-direction.md`), the DA sheet at the top of its `examples/<look>/SHOTS.md` replaces the tables "The look" and "Cleanliness" below on every axis it names; the "Generated look → instead" refusals still hold wherever the sheet says nothing.

## Parts and helpers

Parts in `kit/kit.css`: calendar `.k-days`, slots `.k-slot`, planning or board `.k-col` + `.k-ev` + `.k-tag`, form `.k-field`, data `.k-kpi` + `.k-delta` + `.k-chart` + `.k-tip`, `.k-stage.g-*` ground, `.k-win` + `.k-bar` window, `.k-tile.t-*` filled with `icon(name)` (`kit/icons.js`), `.k-notif`, `.k-btn`, `.k-pill`, `.k-card`, rows and columns `.k-hstack` `.k-vstack` (gap `--k-gap`, `references/text.md`), `.k-cursor`, `.k-title`.

`kit/motion.js` places and animates them: `kSet(el)` gives an element's position in set coordinates (for `aim()`, the cursor, clicks: never copy coordinates by hand), `kType()` types a field, `kCount()` counts a number up (`from:` the previous value when a total changes, 1 842 → 1 902), `kDraw()` draws a chart line, `kWrite()` types a narration line letter by letter (titles, step bars), `kColor()` reads a brand colour for a tween. Motion quality: `kSpring()` (springs by role), `kFollow()`, `kCurve` / `kRole` (curves for fades, colour, press), `kRows()` / `kDim()` (staggered lists, dimming the others), `kMask()` / `kBlurIn()` (title reveals), `kRoll()` (rolling digits); values in `references/measured.md` ("Curves by role", "Springs by role", "Choreography"). `kit/ambient.js` adds living layers: `kField()` (seeded particle field behind a still title), `kHelix()` (3D carousel with inertia), `kGhost()` (a spring made visible against a ghost target); read `references/ambient.md` first.

## The look

| Part | The look |
|---|---|
| Ground | one pastel pair taken from the product's colour, white highlight top-left |
| Type | Geist 600-700, tight tracking (-0.02 em UI headings, -0.045 em titles), tabular numbers; in a title at most one word in the italic serif |
| Colour | ink `#15151f` for text and the primary button; one accent for selection; green only for done, amber for pending. Colour marks state, never decoration |
| Icons | line icons (`icon()`) in glossy gradient tiles, one tile colour per object. `kit/icons.js` holds 56: zap palette search server form calendar phone layout mobile pen pin star code globe wrench shield card bell cart tag box users chart plug download lock image message clock help euro key rocket type check chev sparkle bot gift receipt news kanban eye layers mail home cpu monitor meal car plane bed flame drop book walk; another one: a Lucide path (ISC) added to the project's copy |
| Content | real short text: client names, invoice numbers, plausible amounts, the audience's formats ("14 h 30", "Mar. 24 nov." in French). Grey bars only stand in for paragraphs |
| Depth | hairline borders; one long soft shadow on the window; glass only on the notification |

## Generated look → instead

| Generated look | Instead |
|---|---|
| Indigo-600 / emerald-500 buttons, Inter everywhere | kit tokens: ink button, Geist |
| A flat coloured square with a tick, emoji as icons | `.k-tile` with a line icon |
| Grey bars for every label, "Lorem", "User Name", an empty grey URL bar | real short names and numbers; the product's domain in the bar |
| Dark ground with purple and teal glow blobs, gradient text on the key word | `.k-cream` or `.k-night` ground, one italic serif word in the accent |
| Every element the same blue | pastel ground, a tile colour per object, accent only on the selection |
| A coloured stripe on the left edge of cards or events (`border-left: 4-8px solid`) | white `.k-ev` with a small shadow and a `.k-tag` pill; the new item is the one solid accent card (`.k-ev.new`) |
| A rainbow of pastel events (green, amber, pink, violet, blue) | events neutral (white on `.k-col` grey); one accent for the new or selected item; green only for "done" |
| A badge stuck on a corner (tick on a day, avatar on an event, dot on a tile) | show the state by fill (`.sel`, `.ok`) or a dot under the number (`.k-days i.dot`); avatars sit inside the card's line |
| A dashed empty box with a centred icon ("Choose a day") | the panel already shows its content muted, or builds in within 0.5 s |
| A coloured glow under a logo or tile on a dark title | on `.k-night`, the logo is flat or a tile with its normal small shadow; no halo |
| Day cells as outlined circles, or a grey tile behind every day | `.k-days` as the kit ships it: bare numbers on the window, no tile behind them; only the selected day gets a fill (accent, rounded square, scaled 1.1). Do not add a background to `.k-days i` |
| A button caught half-filled (two colours split down the middle on a still frame) | change its colour by cross-fade in 0.15-0.2 s (`backgroundColor` or a fill layer's opacity), the label swapping during it; a left-to-right wipe only on a progress bar |
| A notification touching or overlapping a card or panel edge | its zone keeps at least 24 px of clear set around it at the payoff framing (it may cross the window's outer edge, never an inner card or panel edge; SKILL.md §6); move the card or shrink the content, not the notification |

## Cleanliness (the kit already follows it; keep it when you add parts)

- One accent, for the primary action and the object being shown (chart line, selected item, focus). State chips: green = done, amber = pending, everything else (tags, "new", "sent") neutral. Accent tints sit between .06 and .14 alpha, never a solid fill outside the button and the selection.
- One rule width: 2 px for every border and chart grid.
- Four corner radii: window 30, card 22 (columns too), control 18, small 14 (events, day cells, address chip), plus the pill. A component never gets its own radius: set `--radius-card` / `--radius-control` in `brand.py` and everything follows.
- One shadow family, three tiers: rest (cards, events), raise (button, tooltip, notification, dragged item), float (window), each a 2 px contact line plus one long soft shadow. No coloured shadows, no glow under tiles; gloss only on the icon tile (top highlight and rim).
- Spacing in multiples of 4 (gaps 8/12/16/24, paddings 12/16/24/32/48). Rows of a list share one height, one left edge and one gap; baselines line up across a row.
- Titles -.03 to -.045 em with `text-wrap: balance`; UI labels in a quiet grey, numbers tabular.

## Writing a look layer (a new look, or a project stylesheet over one)

Every rule goes through `var(--k-…)` so that `brand.py --look` can still recolour; set the look's defaults as tokens in `:root`, then restyle the parts. Traps met while building the five looks:

- **Ground:** `.k-stage` paints the kit's gradient with the `background` shorthand. A look that sets only `background-color` keeps the pastel gradient: set `background` (or `background-image` too) on `.k-stage`, and on `.k-stage[class*="g-"]` if the scene uses a ground class.
- **Grain:** a small PNG tile (128 px, alpha under 7 %: `looks/editorial-grain.png`) on the ground, or an overlay element above the content with an SVG noise at low opacity (`night`, `glass`). An SVG `feTurbulence` used as the ground's own background rendered black in the render: snapshot once.
- **Fonts:** every family in a stack must resolve, through its `@font-face` or as a bundled HyperFrames font. A system name (`Impact`, `Arial Rounded MT Bold`) fails `check` with `font_family_without_font_face`; `ui-rounded` warns. OFL files only, in `kit/fonts/` with their `OFL-<Name>.txt`.
- **Tight display faces:** `framing.mjs` measures a word by its font box, not its letters. A condensed face set at `line-height: .86` (Anton) has a box 100 px taller than its capitals and fails margins it does not touch: declare `ascent-override: 86%; descent-override: 0%; line-gap-override: 0%` in its `@font-face` (`looks/swiss.css`) so the box is the capitals.
- **Hidden means `opacity: 0`:** the checks count an element hidden by `clip-path` alone, or pushed out of frame by a transform, as present. Add `opacity: 0` to a clipped element; give a `.k-notif` waiting off frame `visibility: hidden` until it enters (on a child, never on a `.clip`).
- **Hard-coded parts:** the cursor's white stroke and drop shadow (`.k-cursor`) and the window's traffic lights (`.k-bar i`) are written in hex in `kit.css`. A look restyles them by selector (`night` hollows the dots, `swiss` squares them), never by editing `kit.css`.
- **A look with its own sizes** (9:16, or a film shown at phone width) sets them in the look or the scene: `k-square` exists for 1080×1080 only.
