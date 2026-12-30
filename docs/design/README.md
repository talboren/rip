# Report design

## Directions explored

All three were rendered from the same demo data with the same stone generator, at 1440 x 900.

| | A. The Walk | B. The Plot | C. The Woodcut |
|---|---|---|---|
| Camera | Side on, layered rows with parallax | Isometric, overhead | Fixed, one hill |
| Palette | Midnight blue, purple, lamplight | Teal and pale marble | Two colours, dithered |
| Stones | Lit individually, coloured by language | Small extruded blocks | Outlines and silhouettes |
| Type | Pixel blackletter with a pixel sans | Pixel sans only | Large centred blackletter |
| Screenshot | `explore-a-the-walk.png` | `explore-b-the-plot.png` | `explore-c-the-woodcut.png` |

**A is the one we build.**

- The moon, title and stones share every screenshot, wherever the reader stops.
- Stones stay large enough to be individuals. In B they shrink to about 18 pixels and hide each other. In C they merge into one mass.
- It scales by getting longer. 5 projects fill one screen, 400 take a walk. B needs zoom at 400 and looks empty at 5. C has no room past about 90.
- Walking gives the data an order: oldest losses first, then through a gate to the living projects.
- It works on a phone, where B's diamond wastes half the screen.

What A borrows: the one big moon and the blackletter from C, and stone thickness from B.

## Working on it

`web/report.html` is generated. Edit `web/src/`, then run `node web/build.mjs`.
`web/demo-data.json` comes from `node web/src/demo.mjs`, which simulates commits and derives every number from them.

## What the reader sees

| Place | Content | Screenshot |
|---|---|---|
| The sky | Epitaph, its line, and the counts. It becomes the month as you walk, then "The living" | `report-1440.png`, `report-1024.png`, `report-390.png` |
| The graves | One stone per abandoned project, in the order they went quiet | `inscription-1440.png`, `inscription-390.png` |
| Landmarks | Wooden boards, each with a number and a short label, for the insights that fit. The clock tower shows the peak hour. The crypt belongs to the top language | `report-1440.png` |
| Past the gate | Active projects are trees in leaf, dormant ones bare trees, young ones staked saplings, finished ones a lit column | `garden-1440.png` |
| How we decide | Rules from the data, and how to read a stone | `how-1440.png` |
| Cards | 1600 x 900 and 1080 x 1350, with "83 of 107 projects went quiet", the median and the repo address | `card-landscape.png`, `card-portrait.png` |

## How a record becomes a stone

The same project always gets the same stone (`traits()` in `web/src/art.js`).

| Data | Shows as |
|---|---|
| `lifespan_s` | Shape. One commit gets a wooden cross or nub, months get a Celtic cross, obelisk or angel |
| `commits` | Size. 25 or more also gets a candle |
| `language` | Rock |
| `silent_s` | Moss, cracks, lean, mushrooms. Under 75 days the soil is still fresh |
| `lines_removed` / `lines_added` | More cracks when much was deleted |
| `contributors` above 1 | A double stone |
| `resurrections` | A ghost. On a living project, a tree growing through the old stone |
| Seeded by id, birth and commits | Flowers, mugs, ducks, chips, crows |

## Behaviour

- **Input:** drag, swipe, wheel or the path slider to walk. Hover, tap, or arrow keys to read. Home, End and Escape work.
- **Screen readers:** every stone, tree and landmark is a real button in one list with a single tab stop.
- **Signboards:** nothing covers a board from any point on the walk. Rows move at different speeds, so the layout works out everything that will pass in front of each board and moves it aside, making the walk longer if it has to. In the opening view no board is cut off by the edge. `tests/signboards.mjs` checks this from the pixels.
- **Title:** stones, trees, lanterns, the gate and the tower never reach up into the title or the lines under it. A tall one swaps places with a shorter one further along. The hills and their silhouettes are backdrop, and do pass behind the words. The same check covers this.
- **Reduced motion:** the scene is still and the camera jumps.
- **Pixels:** the scene is drawn small and enlarged by a whole number of device pixels.
- **Safety:** project text reaches the page through `textContent` or canvas only, with control and bidirectional characters removed. The CSP allows one script and one stylesheet by hash.
- **Cards:** names are off by default and switch off again after every save.

## Checked

In headless Chromium on Linux: 0, 1, 5, 30, 107 and 400 stones, cards at 500 px wide with 1 to 1,304 quiet projects, all-null and hostile strings, unreadable data, three widths.
With 400 stones and continuous walking it held 60 fps, with a median of 0.3 ms of script per frame.
Not checked: Safari, Firefox, a physical phone, or a screen reader.
