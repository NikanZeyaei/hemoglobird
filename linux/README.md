# Hemoglobird for Linux

Run `./hemoglobird` from a terminal in this folder on an X11 or Wayland desktop. Keep the `lib/` folder and `game.pack` beside the executable. The game runs offline.

The x86-64 archive includes wgpu-native. It requires glibc 2.38 or newer, a working Vulkan driver and the system runtime libraries for ALSA, XCB (including RandR), Wayland, xkbcommon, Fontconfig, FreeType and HarfBuzz. A software Vulkan driver such as Mesa Lavapipe also works. If the audio device is unavailable the game continues silently.

Choose **Play** or press Space. Flap once to launch, then time each flap to slip between the jaws. Each gate earns a point. The Night Receipt awards wax seals O, A, B and AB at 10, 20, 30 and 40 points.

| Control | Action |
| --- | --- |
| Left click, Space or Up | Start or flap |
| Tab or Shift+Tab, then Enter | Choose a menu button |
| P | Pause or resume |
| Escape | Pause, resume or go back |
| M | Toggle sound |
| F or F11 | Toggle fullscreen |
| Ctrl+Q | Quit |

Switching away from the window pauses a flight. **Share** copies your score to the clipboard. The top five runs, sound preference and private rating are stored in `$XDG_DATA_HOME/hemoglobird/profile`, usually `~/.local/share/hemoglobird/profile`. Browser scores stay in the browser.

Hemoglobird uses Blood’s native UI toolkit, wgpu-native and ALSA. The package includes the original artwork and sound effects, plus the Blood and wgpu-native license notices.
