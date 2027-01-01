# Hemoglobird for Windows · v0.2.0 After Dark

Run `hemoglobird.exe` with `game.pack` beside it, on 64-bit Windows 10 or 11 with a Direct3D 12 graphics driver. The game runs offline. It is not code-signed, so SmartScreen may ask you to choose **More info**, then **Run anyway**.

Choose **Play** or press Space. Flap once to launch, then time each flap to slip between the jaws. Each gate earns a point. The Night Receipt awards wax seals O, A, B and AB at 10, 20, 30 and 40 points.

Watch the ECG at the bottom of the screen. A flap makes a small spike. Clearing a gate and hearing the jaws snap behind you make a pair of larger peaks. The beat gets heavier at 10 points. On impact the music cuts out and the trace goes flat.

| Control | Action |
| --- | --- |
| Left click, Space or Up | Start or flap |
| Tab or Shift+Tab, then Enter | Choose a menu button |
| P | Pause or resume |
| Escape | Pause, resume or go back |
| M | Toggle sound |
| F or F11 | Toggle fullscreen |
| Alt+F4 | Quit |

Switching away from the window pauses a flight.

## Share a Night Receipt

Choose **Share** on the results screen to copy your score as text and save an 864 × 1536 PNG under `%USERPROFILE%\Pictures\Hemoglobird\`. Each save has its own filename. The picture shows the center of the playfield at 3× scale, so it keeps its portrait shape even in a wide window. The notification reports the clipboard and file results separately. If you see **PNG SAVE FAILED**, check that the game can write to your Pictures folder.

## Local data

The top five runs, sound preference and private rating are stored in `%LOCALAPPDATA%\hemoglobird\profile`. Browser scores stay in the browser.

Hemoglobird uses Blood’s native UI toolkit, Direct3D 12 and waveOut. The package includes the original artwork, sound effects and After Dark theme, plus the Blood license notice.
