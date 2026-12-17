# Shot list: Expense film (1920×1080, 12 s, 30 fps)

<!-- Template for a film over 6 s. Copy it into the project, keep every heading and column, replace the rows with your story,
then `python3 scripts/plan.py SHOTS.md --play words.html` until it prints 0 errors, before any code. -->

Product: Tally
Story: **one tap on a receipt → the report files itself → the money is back.**
Banned: whole UI at ×1 for more than one shot, a fade between two screens, a logo fading in on a flat ground
Carried through the film: the round green stamp (it is the scan button, then the "paid" seal, then the logo)
Silences: 3.75-4.00, 7.75-8.00

## Opening (a small story, over within 2 s: something is in one state, someone acts, it is in another)

| Step | At | What is seen |
|---|---|---|
| Before | 0.0 | a crumpled receipt fills the frame, the green stamp hangs over it |
| Cause | 0.5 | the stamp comes down on it |
| After | 0.8 | the paper has snapped flat into a clean digital line, 48.20 € |

## Words (the film's own lines; text inside the product's screens goes in the shot table)

| In | Out | Line | Changes under it |
|---|---|---|---|
| 0.80 | 3.75 | Tally files your receipts. | 1.5 a second receipt flattens, 2.0 a third, 2.8 they stack into a report |
| 4.00 | 7.75 | One tap. Paid back. | 4.5 the finger taps, 5.0 the seal lands, 6.0 the balance rolls up |
| 8.00 | 12.00 | Try Tally free | 8.5 the seal becomes the logo, 9.5 the address draws itself |

## Joins (one row per change of shot)

| At | From | To | What stays | How |
|---|---|---|---|---|
| 4.00 | the stack of receipts | the phone | the report keeps its place and size: it is now the phone's screen | `kSeam` |
| 8.00 | the balance | the end card | the green seal, same place, same size | match cut |

## Shots

| t (s) | Framing: scale × focus | Action | Camera move | Feedback / payoff | Sound cue (kind @ t) |
|---|---|---|---|---|---|
| 0.00-2.00 | ×2.2 on the receipt | the stamp lands, the paper flattens | drift ×2.2 → ×2.3 | 48.20 € reads | impact @ 0.5 |
