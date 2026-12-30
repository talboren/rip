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
