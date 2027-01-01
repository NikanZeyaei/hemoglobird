"""Stage only the selected downloads. The local dist/ also contains private builds."""
import argparse
import hashlib
from pathlib import Path
import shutil
import tempfile


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--linux", action="store_true", help="include the Linux x86-64 archive")
    parser.add_argument("--ios", action="store_true", help="include the Plasma Xcode source archive")
    args = parser.parse_args()

    dist = Path(__file__).resolve().parents[1] / "dist"
    target = dist / "release"
    if target.exists() or target.is_symlink():
        parser.error("Move the existing dist/release aside before staging another build.")

    downloads = {"Hemoglobird.html": "standalone"}
    if args.linux:
        downloads["hemoglobird-linux-x86_64.tar.gz"] = "linux-package"
    if args.ios:
        downloads["hemoglobird-plasma-ios-source.zip"] = "ios-plasma-source"

    for name, rule in downloads.items():
        file = dist / name
        if file.is_symlink() or not file.is_file() or not file.stat().st_size:
            parser.error(f"Missing or invalid dist/{name}. Run make {rule} first.")

    with tempfile.TemporaryDirectory(dir=dist) as work:
        staging = Path(work) / "release"
        staging.mkdir()
        with (staging / "SHA256SUMS").open("w", encoding="ascii", newline="\n") as manifest:
            for name in downloads:
                file = staging / name
                shutil.copyfile(dist / name, file)
                digest = hashlib.sha256(file.read_bytes()).hexdigest()
                manifest.write(f"{digest}  {name}\n")
        staging.rename(target)
    print(target)


if __name__ == "__main__":
    main()
