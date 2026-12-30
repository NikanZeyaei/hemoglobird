[Hemoglobird](../README.md) / Inside the game · [Build and test](BUILDING.md)

# Inside Hemoglobird

## From a flap to a bite

1. **A tap launches the bird.** The [browser](../web/game.js) or [native session](../client/session.blood) passes a tap to [`act`](../main.blood). A flap sets the vertical speed to −278 pixels per second, resets the wing animation and tilts the beak up. Gravity adds 960 pixels per second squared.
2. **The city moves one pixel per tick.** At 120 ticks per second, the 144 pixels between gates give you 1.2 seconds to line up the next opening. Each opening is 100 pixels tall. Its height on the screen depends on the seed, round and gate index. Rotating the screen changes the view without changing the course.
3. **The jaws wake up behind you.** Scoring plays the [first beat](../web/audio/point.wav). The [scene](../scene.blood) waits until the gate center trails the bird by 44 pixels before closing the jaws. At 56 ticks after scoring, the [bite](../web/audio/bite.wav) completes the heartbeat. The [timing tests](../main_tests.blood) check that the wing has cleared the teeth.
4. **The last drop stamps the receipt.** On impact the bird falls, splashes and rises from the pavement as the wax seal. The [results animation](../scene.blood) uses the same timing on every platform.

## Where the pixels go

The scene starts at 288 × 512 pixels and extends the scenery for wider and taller screens. The host supplies the display clock, input and device services.

| Target | Follow the frame |
| --- | --- |
| Browser | [Blood drawing callbacks](../browser/canvas.blood) → [Wasm imports](../tools/canvas.imports) → [Canvas and audio](../web/game.js) |
| Linux | [Blood pixel renderer](../client/graphics.blood) → [Blood UI window](../desktop/main.blood) and [audio mixer](../client/audio.blood) |
| Windows | The Linux host and renderer, with [waveOut output](../desktop/winmm.c) |
| Android | [Mobile session](../mobile/) → [C ABI](../bridge/) → [JNI shim](../android/jni.c) → [GameWindow](../android/src/org/hemoglobird/game/GameWindow.java) |
| iOS | [Mobile session](../mobile/) → [C ABI](../bridge/) → [Swift adapter](../ios/BloodGame.swift) |

The [shared Plasma screen](../plasma/src/main.blood) handles mobile layout, profile storage and sharing. [Android](../plasma/android/host.patch) and [iOS](../plasma/ios/PlasmaController.swift) mount the game as a native view. Pixels go straight to that view each frame. The direct mobile builds use the same game and renderer without Plasma.

## Art and sound

<p>
  <img src="../web/sprites/portrait0.png" alt="Wing raised">
  <img src="../web/sprites/portrait1.png" alt="Wing level">
  <img src="../web/sprites/portrait2.png" alt="Wing lowered">
  &nbsp; &nbsp;
  <img src="../web/sprites/puddle.png" alt="The splash after landing">
  &nbsp; &nbsp;
  <img src="../web/sprites/seal4.png" alt="Type AB seal">
</p>

The bird started as one of [three flight studies](../design/README.md). Compare the [early Hemoglobird board](../design/boards/hemoglobird.png) with the [finished title screen](media/title.png). The final bird has a curled droplet for a crest. The moon and the receipt share a bite mark.

- [Pixel grid](../design/grid.mjs) and [sprite generator](../tools/hemoglobird.mjs) draw the bird, jaws, skyline, lettering, icons and medals.
- [Menu graphics](../web/pixels.js) supply the buttons and bitmap font. The [native packer](../tools/pack.py) stores the resulting pixels and PCM audio in `game.pack`.
- [Sound synthesis](../tools/effects.py) produces [wing](../web/audio/wing.wav), [point](../web/audio/point.wav), [bite](../web/audio/bite.wav), [hit](../web/audio/hit.wav), [fall](../web/audio/die.wav) and [swoosh](../web/audio/swoosh.wav).

To regenerate the artwork and sounds, run `make art` with Node.js 22.7+ and Python 3. Rebuild the target you want to play. See the [asset credits](../web/ASSET-LICENSE.txt).

## Media

The captures come from a ten-point run in the web build. The replay pairs the rendered frames with the game's sound cues.

- [Menu](media/title.png) · [In flight](media/flight.png) · [Night Receipt](media/receipt.png) — 288 × 512 PNGs
- [Flight loop](media/flight.gif) · [20-second replay with audio](media/ten-points.mp4)
- [README banner](media/banner.png) · [Repository social preview](media/social-preview.png) — 1280 × 640 preview for sharing
