"""Exercise the exact API Swift imports, using a host build of the Blood library."""
from ctypes import CDLL, c_int32, c_size_t, c_uint32, c_uint64, c_void_p, create_string_buffer
from pathlib import Path

root = Path("build/mobile")
library = CDLL(str(root / "libhgbcore.so"))
id_t, timestamp, i, u, ptr, length = c_uint64, c_uint64, c_int32, c_uint32, c_void_p, c_size_t


def bind(name, result, *args):
    fn = getattr(library, "hgb_" + name)
    fn.restype, fn.argtypes = result, args
    return fn


open_game = bind("open", id_t, ptr, length, ptr, length, u)
resize = bind("resize", i, id_t, i, i, i, i)
send = bind("input", u, id_t, i, i, i)
frame = bind("frame", u, id_t, timestamp, ptr, length)
score = bind("score", i, id_t)
profile = bind("profile", id_t, id_t, ptr, length)
close = bind("close", None, id_t)
pack = (root / "game.pack").read_bytes()
saved = b"v1 0 0 1 17 0 0 0 0\n"
game = open_game(pack, len(pack), saved, len(saved), 1)
assert game


def surface(w, h, top, side):
    size = resize(game, w, h, top, side)
    assert size > 0
    return create_string_buffer((size >> 16) * (size & 65535) * 4)


def tap(x, y):
    return send(game, 1, x, y) | send(game, 2, x, y)


def read_save():
    buf = create_string_buffer(128)
    count = profile(game, buf, len(buf))
    return buf.raw[:count]


pixels = surface(288, 624, 32, 0)
assert frame(game, 1, pixels, len(pixels)) == 1
assert pixels.raw == (root / "android.rgba").read_bytes()
assert tap(80, 386) == 32
assert tap(144, 266) == 2 | 2048
frame(game, 16666668, pixels, len(pixels))
send(game, 0, 0, 0)
frame(game, 4000000000, pixels, len(pixels))
assert frame(game, 4200000000, pixels, len(pixels)) == 0
assert tap(144, 297) == 32 | 2048
flags = 0
for n in range(1, 41):
    flags |= frame(game, 4200000000 + n * 50000000, pixels, len(pixels))
assert flags & 64 and flags & 8
assert tap(202, 450) & 128
assert score(game) == 0
assert pixels.raw == (root / "android-results.rgba").read_bytes()
assert read_save() == b"v1 0 0 2 17 0 0 0 0\n"
close(game)
assert not frame(game, 1, pixels, len(pixels))
print("Apple and Android bindings produced identical title and results frames")

# Replay the same seed and taps as the web and Linux tests. Move to a wide screen
# during the pause and back to a phone with a top inset while flying.
taps = {int(t) for t in Path(__file__).with_name("taps.txt").read_text().split()}
game = open_game(pack, len(pack), None, 0, 1)
assert game
pixels = surface(288, 624, 32, 0)
assert send(game, 5, 0, 0) & 256
assert tap(80, 386) == 32
flags = 0
for tick in range(2001):
    if tick == 420:
        pixels = surface(960, 512, 0, 58)
    if tick == 600:
        pixels = surface(288, 624, 32, 0)
    now = 1 + (tick * 1000000000 + 119) // 120
    flags |= frame(game, now, pixels, len(pixels))
    if tick == 400:
        send(game, 0, 0, 0)
    if tick == 450:
        assert tap(480, 241) == 32 | 2048
    if tick in taps:
        assert tap(144, 266) & 2
assert score(game) == 10 and flags & 4 and flags & 64
assert read_save() == b"v1 0 0 1 10 0 0 0 0\n"
close(game)
print("Apple bindings passed 10-point replay with pause, rotation and save")
