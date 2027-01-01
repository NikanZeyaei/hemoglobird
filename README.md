<h1 align="center"><img src="docs/media/banner.png" width="100%" alt="Hemoglobird — Written in Blood"></h1>

<p align="center">
  <strong>One tap to flap. Forty bites to Type AB.</strong><br>
  <b>v0.2.0 · After Dark</b> — An arcade game written in <a href="https://blood-lang.org/">Blood</a> for the web, Linux, Windows, Android and iOS.
</p>

<p align="center">
  <a href="https://nikanzeyaei.github.io/hemoglobird/"><strong>Play in your browser</strong></a> ·
  <a href="https://github.com/NikanZeyaei/hemoglobird/releases/latest">Download the latest release</a> ·
  <a href="#play-locally">Play locally</a> ·
  <a href="docs/media/ten-points.mp4">Replay with sound</a> ·
  <a href="docs/BUILDING.md">Build and test</a> ·
  <a href="docs/INSIDE.md">Inside the game</a>
</p>

<p align="center">
  <a href="docs/media/title.png"><img src="docs/media/title.png" width="32%" alt="A fanged blood drop hovering in front of a bitten moon"></a>
  <a href="docs/media/flight.png"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/media/flight.png"><img src="docs/media/flight.gif" width="32%" alt="A flight over the rooftops as the jaws snap shut behind the bird"></picture></a>
  <a href="docs/media/receipt.png"><img src="docs/media/receipt.png" width="32%" alt="The Night Receipt stamped with a Type O seal for ten points"></a>
</p>

## Play locally

With Blood 0.0.26, Clang, `wasm-ld` 22+, Make and Python 3, run this from the repository root and open [127.0.0.1:3000](http://127.0.0.1:3000/).

```sh
make build
python3 -m http.server 3000 --bind 127.0.0.1 --directory web
```

`make build` generates `web/game.wasm` from source. Git ignores this file. See [the web build guide](docs/BUILDING.md#web), or [play the hosted build](https://nikanzeyaei.github.io/hemoglobird/) without installing anything.

Choose **Play**, then tap, click or press **Space** or **↑** to flap. Each pair of jaws earns one point. Turn the sound up a little. The point and the bite behind you are the two beats of a heartbeat.

## After Dark

Watch the **ECG** at the foot of the screen. Every flap makes a small spike. Pass a gate and the windows light up in time with the double beat. The pulse grows as you score, and a heavier beat kicks in at 10. A crash cuts the [chiptune loop](web/audio/afterdark.wav) and the trace goes flat.

When you hit the ground, the splat becomes a wax seal on your **Night Receipt**. Reach 10 points to earn your first blood type.

| 10 points | 20 points | 30 points | 40 points |
| :---: | :---: | :---: | :---: |
| ![Type O](web/sprites/seal1.png) | ![Type A](web/sprites/seal2.png) | ![Type B](web/sprites/seal3.png) | ![Type AB](web/sprites/seal4.png) |

Select **Share** to send or save a portrait of the receipt, even if you played in landscape. The desktop apps copy the score to the clipboard and save an 864 × 1536 PNG in `~/Pictures/Hemoglobird/` on Linux or `%USERPROFILE%\Pictures\Hemoglobird\` on Windows.

Use **P** to pause or resume, **M** for sound, **F** for fullscreen where supported and **Esc** to go back. On a phone, use the on-screen buttons. Switching away pauses the run. Your top five scores stay on this device.

## Build your own

The [build guide](docs/BUILDING.md) lists prerequisites and tests. These builds put local files under `dist/`. See the [release guide](docs/RELEASING.md) for signing, downloads and GitHub Pages.

| Platform | Command | Result |
| --- | --- | --- |
| [Web](docs/BUILDING.md#web) | `make standalone` | One offline HTML file |
| [Linux](docs/BUILDING.md#linux) | `make linux-package` | x86-64 desktop archive |
| [Windows](docs/BUILDING.md#windows) | Pack `game.pack`, then `blood build desktop.native.main --release -o dist/hemoglobird.exe` | x86-64 desktop program |
| [Android](docs/BUILDING.md#android) | `make android-plasma` | Locally signed ARM64 APK for Android 9+ |
| [iPhone and iPad](docs/BUILDING.md#ios) | `make ios-plasma-source` | Xcode project for iOS 17.4+ |

## Why Blood?

One [simulation](main.blood) runs at 120 ticks per second across all five platforms. The [scene](scene.blood) decides where every fang, wing and droplet goes. The web build sends those drawing commands to Canvas through WebAssembly. Linux, Windows and both mobile ports use the same [pixel renderer written in Blood](client/graphics.blood).

[Follow a flap through the source](docs/INSIDE.md) or [see the original concept boards](design/README.md).

## References and credits

- [Blood](https://blood-lang.org/) · [Compiler and standard library](https://github.com/anomalyco/blood) · [Blood UI](https://github.com/anomalyco/blood/blob/v0.0.26/pkg/ui/README.md)
- [Blood Native](https://github.com/erkamyaman/blood-native) · [Plasma runtime used by both mobile builds](https://github.com/erkamyaman/blood-native/tree/de33a32c107bd8bdddcf634cef0750146446350d/standalone)
- [WebAssembly on MDN](https://developer.mozilla.org/en-US/docs/WebAssembly) · [wgpu-native for Linux](https://github.com/gfx-rs/wgpu-native/releases/tag/v29.0.1.1)

Dong Nguyen’s *Flappy Bird* inspired the one-tap flight mechanic. Hemoglobird has [original pixel art, eight arcade effects and a chiptune soundtrack](docs/INSIDE.md#art-and-sound). Created in [T3 Code](https://t3.codes/).
