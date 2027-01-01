# Hemoglobird for iPhone and iPad

This source bundle contains the Blood game and renderer, a UIKit host, the Xcode project, and the original game resources. The app runs offline and stores the five best scores, sound preference, and rating locally. Share sends the score and a pixel-perfect 864 × 1536 Night Receipt to the iOS share sheet.

## Run

1. On an Apple silicon Mac, install Xcode with an iOS simulator and [Blood 0.0.26](https://blood-lang.org/). Make sure the full Xcode installation is selected in Xcode's Command Line Tools settings.
2. Extract the entire archive and open `ios/Hemoglobird.xcodeproj` from inside the extracted folder. Keep the other folders alongside `ios`.
3. Select the Hemoglobird scheme, choose an iPhone or iPad simulator running iOS 17.4 or newer, and press **Run**.
4. For a physical device, choose your team in **Signing & Capabilities** and change the bundle identifier to one registered for that team. Choose the connected device and press **Run**.

The build phase invokes `tools/ios-blood`. It builds [`bridge`](../bridge/) as a static library using `ios-sim-arm64` for the simulator or `ios-arm64` for a device, generates the Swift bridging header, and copies the resources. The standalone source archive includes prepacked assets. When building from the full repository, also install Node.js 22.7+, Python 3 and Pillow for asset packing.

## Play

Tap **Play**, then tap to flap. Tap pause to stop a run. Leaving the app during flight pauses it automatically. The game supports portrait and landscape, and ignores extra fingers during a tap. Music pauses with the game. The sound button also toggles haptics for flaps, points and impacts on supported devices.

The pixel art, sound effects and music are original to Hemoglobird. See the notices in `build/mobile/` for credits and licenses.
