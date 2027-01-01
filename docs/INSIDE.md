[Hemoglobird](../README.md) / Inside the game · [Build and test](BUILDING.md)

# Inside Hemoglobird

## From a flap to a bite

1. **A tap launches the bird.** The [browser](../web/game.js) or [native session](../client/session.blood) passes a tap to [`act`](../main.blood). A flap sets the vertical speed to −278 pixels per second, resets the wing animation and tilts the beak up. Gravity adds 960 pixels per second squared.
2. **The course moves one pixel per tick.** At 120 ticks per second, the 144 pixels between gates give you 1.2 seconds to line up the next opening. Each opening is 100 pixels tall. Its height on the screen depends on the seed, round and gate index. Rotating the screen changes the view without changing the course.
3. **The jaws wake up behind you.** Scoring plays the [first beat](../web/audio/point.wav). The [scene](../scene.blood) waits until the gate center trails the bird by 44 pixels before closing the jaws. At 56 ticks after scoring, the [bite](../web/audio/bite.wav) completes the heartbeat. The [timing tests](../main_tests.blood) check that the wing has cleared the teeth.
4. **The last drop stamps the receipt.** On impact the bird falls, splashes and rises from the pavement as the wax seal. The [results animation](../scene.blood) uses the same timing on every platform.

## Reading the ECG

[The monitor](../pulse.blood) stores 208 samples in a circular buffer. One column represents two simulation ticks, so the visible trace spans about 3.47 seconds. A flap produces a small deflection. Passing the center of a gate and hearing the jaws bite produce two taller peaks. When events overlap, the larger deflection wins. The display follows the same fixed clock as flight, including during a pause.

As the score rises, the peaks grow. At ten points the game switches to a [heavier first beat](../web/audio/rush.wav) and a [sharper bite](../web/audio/snap.wav). On impact the music stops, the heart splits and the waveform collapses over 24 ticks. Retry clears the buffer.

[Four scenery layers](../atmosphere.blood) move at different speeds behind the gates. Each beat lights the windows in sequence. Bats, blinks and glances use the scenery clock so they never change the course seed.

## Where the pixels go

The scene starts at 288 × 512 pixels and extends the scenery for wider and taller screens. The host supplies the display clock, input and device services.

| Target | Follow the frame |
| --- | --- |
| Browser | [Wasm exports](../browser/api.blood) → [Blood drawing callbacks](../browser/canvas.blood) → [Wasm imports](../tools/canvas.imports) → [Canvas and audio](../web/game.js) |
| Linux | [Blood pixel renderer](../client/graphics.blood) → [Blood UI window](../desktop/main.blood) with Vulkan and [ALSA audio](../desktop/audio.blood) |
| Windows | [Blood pixel renderer](../client/graphics.blood) → [Blood UI window](../desktop/main.blood) with Direct3D 12 and [waveOut audio](../desktop/winmm.c) |
| Android | [Mobile session](../mobile/) → [C ABI](../bridge/api.blood) → [JNI shim](../android/jni.c) → [GameWindow](../android/src/org/hemoglobird/game/GameWindow.java) |
| iOS | [Mobile session](../mobile/) → [C ABI](../bridge/api.blood) → [Swift adapter](../ios/BloodGame.swift) |

Linux and Windows share the [desktop host](../desktop/main.blood), [audio mixer](../client/audio.blood) and [receipt encoder](../desktop/receipt/receipt.blood). When you choose **Share**, the game copies the score and saves a PNG. It takes the central 288 × 512 pixels of the results screen and draws each pixel as a 3 × 3 block, keeping the artwork sharp in an 864 × 1536 portrait.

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

- [Pixel grid](../design/grid.mjs) and [sprite generator](../tools/hemoglobird.mjs) draw the bird, jaws, skyline, lettering, icons and medals. The [monitor artwork](../tools/monitor.mjs) adds the bezel, hearts, stains and receipt wordmark.
- [Menu graphics](../web/pixels.js) supply the buttons and bitmap font. The [native packer](../tools/pack.py) stores the resulting pixels and PCM audio in `game.pack`.
- [Sound synthesis](../tools/effects.py) produces [wing](../web/audio/wing.wav), [point](../web/audio/point.wav), [bite](../web/audio/bite.wav), [rush](../web/audio/rush.wav), [snap](../web/audio/snap.wav), [hit](../web/audio/hit.wav), [fall](../web/audio/die.wav) and [swoosh](../web/audio/swoosh.wav).
- The [After Dark theme](../web/audio/afterdark.wav) is an original 19.2-second instrumental made with OpenAI Sound. It was mixed to mono at 44.1 kHz with short fades at the loop boundary. The checked-in recording is separate from the synthesized effects.

To regenerate the artwork and eight effects, run `make art` with Node.js 22.7+ and Python 3. Rebuild the target you want to play. See the [asset credits](../web/ASSET-LICENSE.txt).

## Media

The captures come from a ten-point run in the web build. The replay pairs the rendered frames with the game's sound cues.

- [Menu](media/title.png) · [In flight](media/flight.png) · [Night Receipt](media/receipt.png) — 288 × 512 PNGs
- [Flight loop](media/flight.gif) · [20-second replay with audio](media/ten-points.mp4)
- [README banner](media/banner.png) · [Repository social preview](media/social-preview.png) — 1280 × 640 preview for sharing
