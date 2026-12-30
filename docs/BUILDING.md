[Hemoglobird](../README.md) / Build and test · [Inside the game](INSIDE.md)

# Build and test

[Web](#web) · [Linux](#linux) · [Windows](#windows) · [Android](#android) · [iOS](#ios) · [Releases](#releases) · [Mobile tests](#mobile-tests)

Run commands from the repository root. Build outputs go to `dist/` and intermediate files go to `build/`. Git ignores both directories. For a quick game, [serve the included web build](../README.md#play-locally) with Python 3.

## Toolchains

The main workspace uses [Blood](https://blood-lang.org/) **0.0.26**. Check `blood --version` and `blood toolchain list`. If needed, install that version and select it as your default. Changing the default affects other unpinned Blood workspaces too.

```sh
blood toolchain install 0.0.26
blood toolchain default 0.0.26
make check
```

`make check` runs `blood check`, `blood lint` and `blood test`. For language help, see [Blood’s project guide](https://github.com/anomalyco/blood/blob/v0.0.26/skills/blood/SKILL.md) or run `blood guide`, `blood guide std` and `blood guide list`.

All builds use Make. Native builds from the repository also need Node.js 22.7+, Python 3 and Pillow to [pack the artwork and sounds](../tools/pack.py). To install Pillow in a local environment, run the following in a POSIX shell.

```sh
python3 -m venv build/venv
. build/venv/bin/activate
python3 -m pip install Pillow
```

### Plasma for mobile

Install **0.0.27** alongside the default compiler for the Plasma builds. The build scripts select this version in separate workspaces.

```sh
blood toolchain install 0.0.27
```

The first Plasma build needs network access, Bash, curl, tar, patch and either `sha256sum` or `shasum`. [The download script](../tools/plasma-vendor) verifies a pinned [Blood Native revision](https://github.com/erkamyaman/blood-native/tree/de33a32c107bd8bdddcf634cef0750146446350d/standalone). Android also uses `shasum` to verify ZXing. The finished apps run offline.

## Web

Install Blood 0.0.26, Clang 16+ with the Wasm target, LLD with `wasm-ld` on your path, Make and Python 3. Building the web game requires no npm packages.

```sh
make build        # compile web/game.wasm
make standalone   # bundle the game into dist/Hemoglobird.html
make serve        # rebuild if needed and serve web/ on port 3000
```

Open [localhost:3000](http://localhost:3000/). The Make target binds to all interfaces so a phone on the same network can use the computer’s LAN address. Use `make serve PORT=3001` to change ports. Stop with Ctrl+C. To serve only on this machine, use the [loopback command](../README.md#play-locally).

Open `dist/Hemoglobird.html` directly for offline play. For static hosting, publish the entire [web directory](../web/), including the [asset credits](../web/ASSET-LICENSE.txt). The game needs no backend. Scores, sound preferences and the private star rating stay in the browser for that origin. **Share** uses the share sheet or copies the score.

Pushes to `main` that change `web/` and published releases deploy the committed files to [GitHub Pages](https://nikanzeyaei.github.io/hemoglobird/) through [the Pages workflow](../.github/workflows/pages.yml), so run `make build` and commit `web/game.wasm` after editing Blood.

### Browser tests

With the server running, use Chrome and Playwright Core to [exercise desktop and touch controls](../tests/browser.cjs). Replace the executable path below with your Chrome path.

```sh
npm install --prefix .local-test playwright-core
export NODE_PATH="$PWD/.local-test/node_modules"
export CHROME_PATH=/path/to/chrome
node tests/browser.cjs
node tests/browser.cjs "file://$PWD/dist/Hemoglobird.html"
```

The optional argument can also be a different server URL. The tests cover keyboard input, focus loss, rotation, muting, score storage and retry.

## Linux

The x86-64 build uses Blood 0.0.26, Clang 19+, LLD, GNU Make, curl, unzip, sha256sum and the [native packing tools](#toolchains). Install development headers for [Blood UI](https://github.com/anomalyco/blood/blob/v0.0.26/pkg/ui/README.md) and ALSA. On Debian these include `libwayland-dev libxcb1-dev libxcb-randr0-dev libxkbcommon-dev libfreetype-dev libharfbuzz-dev libfontconfig-dev libasound2-dev`.

```sh
make linux          # executable, game.pack and lib/ in dist/
make test-linux     # replay a course and check the rendered Type O seal
make linux-package  # dist/hemoglobird-linux-x86_64.tar.gz
make run-linux      # launch in a graphical session
```

The first build fetches the locked Blood packages and verifies [wgpu-native 29.0.1.1](https://github.com/gfx-rs/wgpu-native/releases/tag/v29.0.1.1). [The setup script](../tools/prepare-ui) creates a compiler prefix under `build/wgpu`. If you unpacked development packages locally, put the path to their shared `usr` directory in `build/native-prefix`. The release archive uses the desktop’s system libraries.

Extract the archive and run `./hemoglobird` with `lib/` and `game.pack` beside it. You need glibc 2.38+, X11 or Wayland and Vulkan. See the [Linux guide](../linux/README.md) for runtime libraries, keyboard controls and the save location. Tests can run without a graphical session or sound card.

## Windows

The x86-64 build uses Blood 0.0.26, Clang 16+ with `lld-link`, the Visual Studio C++ build tools with a Windows SDK, and the [native packing tools](#toolchains). There is no Make target. In Git Bash:

```sh
mkdir -p dist
python tools/pack.py dist/game.pack
blood build desktop.native.main --release -o dist/hemoglobird.exe
```

Run `dist/hemoglobird.exe` with `game.pack` beside it. The window uses Blood UI's Direct3D 12 backend and [sound goes through waveOut](../desktop/winmm.c). Set `BLOOD_CPU=x86-64` to support processors without AVX2. See the [Windows guide](../windows/README.md) for controls and the save location.

## Android

Target devices run Android 9 or newer on ARM64. In addition to the [Plasma setup](#plasma-for-mobile), install a JDK (tested with 21), Android SDK platform 36, build tools 35.0.0, platform tools and an NDK (tested with r29).

Set `JAVA_HOME`, `ANDROID_HOME` and `ANDROID_NDK_HOME` to the JDK, SDK and NDK directories. Add the SDK’s `platform-tools` to your path for `adb`. [The environment script](../tools/android-env) also recognizes tools under `~/.local/opt/hemoglobird-mobile`.

```sh
make android-plasma
adb install -r dist/hemoglobird-plasma-android-arm64.apk
adb shell am start -n org.hemoglobird.plasma/dev.bloodnative.tour.PlasmaActivity
```

Both Android variants use a local test signing key at `$XDG_DATA_HOME/hemoglobird/android-debug.p12`, normally `~/.local/share/hemoglobird/android-debug.p12`. Keep it for local upgrades. Store releases require separate signing.

For the direct Android host, run `make android` and install `dist/hemoglobird-android-arm64.apk`. Both apps can coexist and keep separate profiles.

## iOS

Run `make ios-plasma-source` with the [native packing tools](#toolchains) and [Plasma dependencies](#plasma-for-mobile). This works on Linux and creates `dist/hemoglobird-plasma-ios-source.zip` with the game, runtime and prebuilt resources. No Android SDK is required.

On an Apple silicon Mac with Xcode and Blood 0.0.27, extract the archive and open `HemoglobirdPlasma/ios/Hemoglobird.xcodeproj`. Choose the **Hemoglobird** scheme and an iPhone or iPad simulator running iOS 17.4 or newer, then press **Run**. The [Plasma iOS guide](../plasma/ios/README.md) covers device signing and checks.

From the full repository on a Mac, `make ios-plasma` builds for the ARM64 simulator. For the direct UIKit variant use `make ios-source` to produce `dist/hemoglobird-ios-source.zip` or `make ios` to compile the simulator app. See the [UIKit guide](../ios/README.md) for the direct build.

## Releases

Publishing a GitHub release runs [the release workflow](../.github/workflows/release.yml). It builds the Windows zip, Linux archive and Android APK, attaches them with `SHA256SUMS.txt` and appends a download table to the release notes. Run the workflow by hand to build the same files without a release.

The APK is signed with the key in the `ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD` repository secrets (PKCS12, alias `hemoglobird`). Android only upgrades an app signed by the same key, so keep a backup. Bump `android:versionCode` and `versionName` in [the manifest](../plasma/android/AndroidManifest.xml) for each release.

## Mobile tests

Run these targets individually on Linux. Some share intermediate files. The Android Activity tests use Maven, a JDK, unzip, the Android build tools and Robolectric with native graphics on API levels 28, 35 and 36.

| Command | What it checks |
| --- | --- |
| `make test-mobile` | Runs the JNI and Apple interfaces with a JDK and compares the title and results pixels. |
| `make test-swift` | Links the Swift adapter against the host Blood static library with Swift 6. |
| `make test-android` | Exercises the direct Android Activity with APK resources and a host JNI library. |
| `make test-plasma` | Compares Plasma frames with the direct host and runs the Android Activity tests. Also needs Clang and SIMDe headers (`libsimde-dev` or `SIMDE_INCLUDE` pointing to the directory containing `simde/`). |
| `make test-ios-plasma` | Extracts the iOS archive, runs Blood tests, parses both Apple targets and exercises the Swift bridge with simulated storage and sharing. Needs Swift 6, Clang and unzip. |

The mobile replays cover scoring, sound timing, pausing and rotation. Before shipping, check real touches, interruptions, frame pacing, audio latency, save persistence and system share sheets on devices. The Linux host tests cannot exercise UIKit or device signing.
