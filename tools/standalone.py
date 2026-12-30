"""Bundle the static site into one file that also works from file://."""
import base64
import json
from pathlib import Path

web = Path(__file__).resolve().parents[1] / "web"


def data(path, mime):
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{encoded}"


files = {"game.wasm": data(web / "game.wasm", "application/wasm")}
for folder, mime in [("sprites", "image/png"), ("audio", "audio/wav")]:
    for path in sorted((web / folder).iterdir()):
        if path.is_file():
            files[path.relative_to(web).as_posix()] = data(path, mime)

html = (web / "index.html").read_text()
html = html.replace('href="icon.png"', f'href="{data(web / "icon.png", "image/png")}"')
script = (web / "game.js").read_text().replace("./pixels.js", data(web / "pixels.js", "text/javascript"))
html = html.replace(
    '<script type="module" src="game.js"></script>',
    f'<script type="application/json" id="bundle">{json.dumps(files)}</script>\n'
    f'<script type="module">{script}</script>\n'
    f'<!-- Asset license\n{(web / "ASSET-LICENSE.txt").read_text()}-->',
)
out = web.parent / "dist" / "Hemoglobird.html"
out.parent.mkdir(exist_ok=True)
out.write_text(html)
print(out)
