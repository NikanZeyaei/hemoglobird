# Hemoglobird Plasma for iPhone and iPad

Extract the entire archive. The Xcode project includes the game's Blood sources, the shared Plasma screen, the pinned Blood Native runtime, the game pack, eight sound effects and the After Dark soundtrack.

On an Apple silicon Mac, install Xcode with an iOS simulator and [Blood](https://blood-lang.org/). Run `blood toolchain install 0.0.27` if needed. Open `ios/Hemoglobird.xcodeproj`, select **Hemoglobird**, choose an iPhone or iPad simulator running iOS 17.4 or newer and press **Run**.

For a device, select your team in **Signing & Capabilities** and use a bundle identifier registered for that team. The default identifier is `org.hemoglobird.plasma`. Scores and settings are local to this app.

## How it runs

The Xcode build phase runs `tools/ios-blood` with the selected SDK. It builds the game, Plasma host and layout engine as three Blood static libraries, compiles the upstream layout adapter and copies the packed resources. The simulator uses `ios-sim-arm64` and a device uses `ios-arm64`. If Xcode cannot find Blood, place its executable in `~/.blood/bin` or `~/.local/bin`.

The Blood screen loads the local profile, mounts the game and handles save and share events. The game renders pixels in Blood. The native surface displays those pixels, plays sounds and passes touches to Blood. The 120 Hz simulation runs independently of display refresh.

## Device checklist

- Start with the phone upright. Tap **Play**, then tap to flap. Check that one tap produces one flap and the controls clear the camera cutout.
- Rotate during a run. Leave the app and return. The run should be paused, with no audio playing. Tap resume and finish the run.
- Share the result and check that the 864 × 1536 Night Receipt matches the score before dismissing the sheet. On iPad, check that it opens as a popover. Toggle sound and relaunch to check the saved preference and score.
- On a physical device, check the flight music, silent switch and frame pacing. Flaps, points and impacts should trigger haptics on supported hardware. Muting the game should silence both music and haptics. The app can run offline.

The pixel art, sound effects and music are original to Hemoglobird. See the notices in `build/mobile/` for credits and licenses.
