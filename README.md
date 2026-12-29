# Hall Pass mockups

Eight design directions for Hall Pass, the Chrome extension and Windows 11 tray app that puts a Gatekeeper between you and the scroll. Each folder is one hand-coded mockup with its own type, color, layout, motion, and copy.

Live: [hall-pass-mockups.vercel.app](https://hall-pass-mockups.vercel.app)

## Open it

Open `site/index.html` in a browser. No build step is needed. All links are relative, so the folder works on any static host.

## The eight directions

| # | Folder | Direction | Surface | Direction note |
|---|---|---|---|---|
| 01 | `site/01-gatekeeper` | Not Yet | Gatekeeper overlay | A dark, sage negotiation that waits for a real reason before the door opens. |
| 02 | `site/02-first-light` | First Light | Morning lock | A warm wake screen that trades the scroll for a 25 minute start. |
| 03 | `site/03-study-mode` | Quiet Tube | YouTube study mode | A library calm YouTube where search and watch stay, and the feed goes. |
| 04 | `site/04-tray-panel` | Tray | Windows 11 tray app | A graphite Windows 11 flyout that keeps desktop apps and Chrome in one room. |
| 05 | `site/05-weekly-ledger` | Week in Review | Weekly dashboard | A cool data desk that counts slips as data and never keeps streaks. |
| 06 | `site/06-gatekeeper-picker` | Pick Your Gatekeeper | Onboarding | A riso print setup where four voices and five strictness steps set the tone. |
| 07 | `site/07-pass-card` | The Pass Card | Pass and Hold card | A pine and cream paper ticket where Hold is easy, Pass waits, and Undo is real. |
| 08 | `site/08-emergency-pass` | Shut | Block screen and Emergency Pass | A soot and safety yellow block screen with a hold to open brake for five minutes. |

## Keys

- On the index: `1` to `8` open a plate. Arrow keys move between plates. `Home` and `End` jump to the first and last plate.
- Inside a mockup: `[` and `]` go to the previous or next mockup. `Alt` + `Left` and `Alt` + `Right` do the same.
- `Alt` + `H` returns to the index.
- `Enter` commits Hold in directions 01 and 07. In 08, press and hold `Space` or `Enter` for 1.5 seconds to open the Emergency Pass.

## What is inside

- Real states for hover, press, keyboard focus, loading, cooldown, error, and empty results.
- One set of facts across screens: a 30 minute Instagram limit, 3 passes a day, a 15 minute pass, a 45 minute budget, an 8 second wait, and 20:12 for the limit moment.
- Motion with its own curve per move, faster exits than entrances, staggered layers, and fallbacks for reduced motion, reduced transparency, and higher contrast.
- Fonts from Google Fonts. No frameworks and no remote images.

## Thumbnails

Each direction has a 1200 x 800 PNG thumbnail in `site/thumbs`, and `index.png` is the cover for this page. The index uses the eight direction thumbnails as plate previews.

- [01 Not Yet](site/thumbs/01.png)
- [02 First Light](site/thumbs/02.png)
- [03 Quiet Tube](site/thumbs/03.png)
- [04 Tray](site/thumbs/04.png)
- [05 Week in Review](site/thumbs/05.png)
- [06 Pick Your Gatekeeper](site/thumbs/06.png)
- [07 The Pass Card](site/thumbs/07.png)
- [08 Shut](site/thumbs/08.png)
- [Index cover](site/thumbs/index.png)

## Data note

05 Week in Review totals 9h 20m. The daily bars are Wed 55, Thu 125, Fri 80, Sat 35, Sun 30, Mon 130, and Tue 105 minutes. Sunday is the quietest day at 30 minutes. 04 Tray and 08 Shut share the 20:18 focus block: Math HL, Paper 2, 42:18 left, 48 of 90 minutes done.
