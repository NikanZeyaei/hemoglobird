"""Pack Hemoglobird sprites, shared menu art and 44.1 kHz game sounds for Blood."""
from pathlib import Path
import struct
import subprocess
import sys
import wave

from PIL import Image


def record(name, data, width=0, height=0):
    out.write(struct.pack("<BHHI", len(name), width, height, len(data)))
    out.write(name.encode("ascii"))
    out.write(data)


# Mobile sound players load individual WAV resources.
sounds = Path(sys.argv[2]) if len(sys.argv) > 2 else None
if sounds:
    sounds.mkdir(parents=True, exist_ok=True)

with Path(sys.argv[1]).open("wb", buffering=0) as out:
    out.write(b"HGB1")
    subprocess.run(["node", "tools/native-assets.mjs"], stdout=out, check=True)
    for path in sorted(Path("web/sprites").glob("*.png")):
        with Image.open(path) as sprite:
            record(path.stem, sprite.convert("RGBA").tobytes(), *sprite.size)
    for path in sorted(Path("web/audio").glob("*.wav")):
        with wave.open(str(path)) as clip:
            assert clip.getframerate() == 44100 and clip.getsampwidth() == 2
            pcm = clip.readframes(clip.getnframes())
            if clip.getnchannels() == 1:
                pcm = b"".join(pcm[i:i+2] * 2 for i in range(0, len(pcm), 2))
            else:
                assert clip.getnchannels() == 2
            if sounds:
                with wave.open(str(sounds / path.name), "wb") as sound:
                    sound.setparams((2, 2, 44100, 0, "NONE", "not compressed"))
                    sound.writeframes(pcm)
            else:
                record(path.stem, pcm)
