# Their art direction

When the product has a look, the film wears it; the kit's own colours are the default for a product without one. Look in this order and stop at the first that answers: a `DESIGN.md`, brand guide or tokens file the person gave or the repo holds; the product's CSS (`:root` variables, `tailwind.config`, theme file); the live product (`npx hyperframes capture <url> --json`, then its screenshots and computed colours); the logo and screenshots in the brief. Write down: accent, ink (text), surface (windows, cards), light or dark, the font and its files; when visible, the corner radius, the primary button's fill (ink or accent) and shape, how titles mark a word.

Then generate the brand layer. Never edit `kit.css` or restyle the parts:

```bash
python3 scripts/brand.py --kit <project>/assets/kit --accent "#0f766e" [--ink "#1c1917"] [--surface "#fff"] [--mode dark] \
  [--font "Name" --font-file path/Name-Regular.woff2:400 --font-file path/Name-Bold.woff2:700] \
  [--radius-card 10 --radius-control 8] [--button accent] [--button-shape rounded] [--tag-shape rounded] [--on-accent "#fbfaf6"] \
  [--em serif|italic|accent|bold] [--title-track=-.03em] [--tiles brand|flat|kit]
```

Link `assets/kit/brand.css` right after `kit.css`, or after the look when the film wears one of `kit/looks/` (`references/art-direction.md`). The script derives every grey, tag, state colour, ground and tile from those inputs, solved for contrast, and prints each pair with its ratio. A `LOW` line (exit 1) is a text pair under 4.5:1: change an input, never hand-patch `brand.css`.

- **Over a look, pass `--look <name>`** (`--look night --accent "#ff4d8d"`). Without it the script rewrites the look's neutrals, grounds, shadows, glass, radii and tiles with the kit's, and a dark look turns grey-blue. With it, only what you name changes: `--accent` alone writes the accent family and keeps the look's ink, paper, grounds, ok and wait colours, button and tiles; the report lists what it kept. Pass `--ink`, `--surface` or `--mode` to rederive the neutrals from the brand, `--ok` when their accent also means done (the `night` look), `--grounds`/`--tiles`/`--radius*`/`--button-shape` only when the account's own posts differ from the look on that axis. `--font` reaches the UI face; the display face of `editorial` and `swiss` (`--k-display`: Fraunces, Anton) changes in a project stylesheet after `brand.css` (`:root { --k-display: "Their Serif", serif; }` plus its `@font-face`).
- Every colour a tween sets comes from `kColor("accent")`, `kColor("ok-bg")`, `kColor("accent", .1)` (`kit/motion.js`); every colour in your own CSS is `var(--k-…)`. A hex written in the scene stays the kit's indigo when the brand changes; `scripts/preflight.py` lists them.
- Their font needs its files (`--font-file`, one per weight): a name alone renders in the fallback. The kit uses 400, 500, 600 and 650; the report names the weights without a file (they render in the nearest one).
- Corners: pass the radii the brand gives (`--radius-card`, `--radius-control`); the window follows the card. `--radius` sets the window instead, when that is what they give.
- Text on accent fills and the notification glass take the brand's own white (a light `--surface` such as an off-white) automatically; `--on-accent` names another. A part the generated layer cannot express is a missing option to report, not CSS to add.
- `--tiles brand` and `--grounds brand` (defaults) put every icon tile and ground in the accent (`--tiles flat`: solid accent, for a flat brand). Use `--tiles kit` only when their product itself colours objects differently.
- Green for done and amber for pending stay unless the brand defines its own (`--ok`, `--wait`); a brand whose accent already means "done" passes `--ok` with the accent. Tags and pills are pills unless the brand squares them: `--tag-shape rounded`.
- Their product name and logo in the bar and the title; never another brand's.
- After linking, snapshot the title and one UI frame next to their real screens: corners, dark or light, button fill and title style must match. A mismatch is a flag to change, not CSS to add.
- No art direction anywhere: the kit as shipped; do not invent one.
