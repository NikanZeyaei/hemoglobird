"""Make a portable Xcode source bundle with a standalone Blood workspace."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

dest = Path("dist/hemoglobird-ios-source.zip")
root = Path("Hemoglobird")
with ZipFile(dest, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
    archive.writestr(str(root / "workspace.blood"),
                     'Workspace { members: [".", "client", "mobile", "ios/bridge"] }\n')
    archive.writestr(str(root / "package.lock"), 'Lock { deps: [] }\n')
    archive.write("ios/README.md", root / "README.md")
    for pattern in (
        "package.blood", "main*.blood", "scene.blood", "canvas.blood",
        "client/*.blood", "mobile/*.blood", "ios/bridge/*.blood",
        "ios/*.swift", "ios/Info.plist", "ios/*.xcconfig", "ios/Assets.xcassets/**/*.json",
        "ios/Assets.xcassets/**/*.png", "ios/*.xcodeproj/project.pbxproj",
        "ios/*.xcodeproj/xcshareddata/xcschemes/*.xcscheme", "tools/ios-blood",
        "build/mobile/game.pack", "build/mobile/audio/*.wav", "build/mobile/*-*.txt",
    ):
        files = sorted(Path().glob(pattern))
        if not files:
            raise FileNotFoundError(pattern)
        for file in files:
            archive.write(file, root / file)
print(dest)
