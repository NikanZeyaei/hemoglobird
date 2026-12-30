"""Add the pinned standalone Plasma runtime to the portable iOS project."""
from pathlib import Path
import plistlib
import shutil
import subprocess
import tempfile
from zipfile import ZIP_DEFLATED, ZipFile

vendor = Path(subprocess.check_output(["tools/plasma-vendor"], text=True).strip())
standalone = vendor / "standalone"
host = ["PlasmaController.swift", "GameEvents.swift"]
runtime = ["Wire.swift", "Renderer.swift", "Modules.swift",
         "Storage.swift", "LiquidView.swift", "VectorView.swift"]
objects = ["adapter.o", "libbloodapp.a", "liblayout.a"]
dest = Path("dist/hemoglobird-plasma-ios-source.zip")


def add_sources(project):
    # Extend the existing source references, group and build phase together.
    text = project.read_text()
    for number, name in enumerate(host + runtime, start=10):
        source = "100000000000000000000006"
        ref = "200000000000000000000006"
        for section in ("PBXBuildFile", "PBXFileReference"):
            marker = f"/* End {section} section */"
            template, = (line for line in text.splitlines()
                         if "BloodGame.swift" in line and f"isa = {section};" in line)
            line = template.replace(source, f"1{number:023}").replace(ref, f"2{number:023}")
            text = text.replace(marker, line.replace("BloodGame.swift", name) + "\n" + marker)
        for old, new, suffix in ((ref, f"2{number:023}", ""), (source, f"1{number:023}", " in Sources")):
            entry = f"{old} /* BloodGame.swift{suffix} */,"
            assert text.count(entry) == 1
            text = text.replace(entry, f"{new} /* {name}{suffix} */,\n                " + entry)
    outputs = [f"$(DERIVED_FILE_DIR)/{name}" for name in objects]
    outputs += ["$(TARGET_BUILD_DIR)/$(UNLOCALIZED_RESOURCES_FOLDER_PATH)/BLOOD-NATIVE-MIT.txt"]
    project.write_text(text.replace("outputPaths = (", "outputPaths = (" +
                                    "".join(f'\n                "{path}",' for path in outputs)))


def assemble(root):
    ios = root / "ios"
    for source, folder in [(Path("plasma/src"), "src"), (vendor / "blood/native", ".blood-native/native"),
                           (standalone / "host", ".blood-native/host"), (standalone / "layout/src", "layout")]:
        (root / folder).mkdir(parents=True)
        for file in source.glob("*.blood"):
            shutil.copyfile(file, root / folder / file.name)
    (root / "workspace.blood").write_text(
        'Workspace { members: [".", "client", "mobile", "ios/bridge", "src", '
        '".blood-native/native", ".blood-native/host", "layout"], toolchain: "0.0.27" }\n')
    shutil.copyfile(vendor / "LICENSE", root / "build/mobile/BLOOD-NATIVE-MIT.txt")
    shutil.copyfile("plasma/ios/README.md", root / "README.md")
    shutil.copyfile("tools/ios-plasma-blood", root / "tools/ios-blood")
    for name in host:
        shutil.copyfile(Path("plasma/ios") / name, ios / name)
    for name in runtime:
        shutil.copyfile(standalone / "ios" / name, ios / name)
    with open("plasma/ios/host.patch") as patch:
        subprocess.run(["patch", "-p0", "-F0"], cwd=ios, stdin=patch, check=True)
    for name in ("adapter.h", "adapter.c"):
        shutil.copyfile(standalone / "layout" / name, ios / name)
    shutil.copyfile(vendor / "packages/blood-native/ios/blood_app.h", ios / "blood_app.h")
    (ios / "Bridge.h").write_text((standalone / "ios/Bridge.h").read_text() + '#include "Hemoglobird.h"\n')

    info = ios / "Info.plist"
    settings = plistlib.loads(info.read_bytes())
    settings.update(CFBundleDisplayName="Hemoglobird Plasma", PlasmaModules=[])
    info.write_bytes(plistlib.dumps(settings))
    config = ios / "Config.xcconfig"
    text = config.read_text().replace("org.hemoglobird.game", "org.hemoglobird.plasma")
    text = text.replace("$(DERIVED_FILE_DIR)/Hemoglobird.h", "$(SRCROOT)/Bridge.h")
    text = text.replace('OTHER_LDFLAGS = $(inherited)', 'OTHER_LDFLAGS = $(inherited)' +
                        ''.join(f' "$(DERIVED_FILE_DIR)/{name}"' for name in objects))
    config.write_text(text + 'HEADER_SEARCH_PATHS = $(inherited) "$(DERIVED_FILE_DIR)"\n'
                      'SWIFT_ACTIVE_COMPILATION_CONDITIONS = $(inherited) PLASMA\n')
    add_sources(ios / "Hemoglobird.xcodeproj/project.pbxproj")


with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp) / "HemoglobirdPlasma"
    with ZipFile("dist/hemoglobird-ios-source.zip") as base:
        base.extractall(tmp)
    (Path(tmp) / "Hemoglobird").rename(root)
    assemble(root)
    with ZipFile(dest, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for file in sorted(root.rglob("*")):
            if file.is_file():
                archive.write(file, file.relative_to(tmp))
print(dest)
