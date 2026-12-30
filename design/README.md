[Hemoglobird](../README.md) / Flight studies · [Finished game](../docs/INSIDE.md)

# Flight studies

These three concepts predate the finished game. Hemoglobird won. Compare the original boards or read the [art prompts](boards/prompts.md).

| [Hemoglobird](boards/hemoglobird.png) | [Fizz Fin](boards/fizz-fin.png) | [Post Haste](boards/post-haste.png) |
| :---: | :---: | :---: |
| ![Fanged drop](sprites/hemoglobird.png) | ![Flying fish](sprites/fizz-fin.png) | ![Winged envelope](sprites/post-haste.png) |

Run `make build && node design/build.mjs` from the repository root with Node.js 22.7+ and the [web toolchain](../docs/BUILDING.md#web). Open the generated `dist/flight-studies.html` in a browser. Select **Menu**, **In flight** or **Results** for the illustrated concepts. Select **Try it** to play the sprite studies. Tap a world, click it or press Space to flap. Switching worlds pauses the last run. All three start on the same course. The menus are still images, and the flight studies are silent.

## Hemoglobird

A red drop with a fang, a sleepy eye and a permanent grudge. Fly past the plum-colored night creatures and they wake up and bite the air behind you. The moon has the same bite mark as the corner of the night receipt. Try a different wax seal at each medal threshold, from a single gold tooth to a full set of fangs. A small wing rustle, hollow tooth clack and rubbery squeak would fit the timing.

## Fizz Fin

Pip is a goggle-wearing flying fish trying to clear the straws at a seaside soda fountain. The bottle caps release bubbles after a pass. A round coaster replaces the scorecard. Collectible flavors could give the four medal tiers their own colors and emblems. For sound, pair a quick fin flick with a fizzy bottle pop.

## Post Haste

An envelope with a peaked cap delivers itself through a harbor full of stamp presses. Each cleared gate leaves a postmark. The score becomes a souvenir postcard, with a new destination stamp for each medal. Try a paper flutter on tap, a double stamp on score and a crumple on impact.

## Files and construction

- `boards/` contains three full-resolution original concept triptychs and the built-in image generator prompts.
- `sprites/` contains three transparent 102 × 24 PNG sheets. Each has three 34 × 24 cells in up, middle, down order. Play cells 0, 1, 2, 1, ten simulation ticks per cell. The matching 52 × 320 gate PNGs are drawn upright below the opening and inverted above it.
- `draw.mjs` draws the pixel studies from scratch on a fixed grid. The flight test uses the existing Blood WebAssembly module, a 288 × 512 canvas and a 100-pixel opening. The reset and score controls are specific to this study. These files do not change the production art or profile.
- The alternate file in `build/` references the local PNGs for preview.

The live sketches include the reactions after a gate. The medals and sound effects described here are proposals for a production pass.
