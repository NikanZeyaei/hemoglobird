"""Stage identical offline resources for the Android and iOS bundles."""
from pathlib import Path
from shutil import copyfile
import subprocess
import sys

from PIL import Image

dest = Path("build/mobile")
dest.mkdir(parents=True, exist_ok=True)
subprocess.run([sys.executable, "tools/pack.py", dest / "game.pack", dest / "audio"], check=True)
copyfile("web/ASSET-LICENSE.txt", dest / "ASSET-LICENSE.txt")
copyfile("linux/licenses/BLOOD-MIT.txt", dest / "BLOOD-MIT.txt")

# The opaque moon icon is already a pixel-perfect launcher tile.
with Image.open("web/icon.png") as icon:
    icon.resize((192, 192), Image.Resampling.NEAREST).save(dest / "icon-192.png")
