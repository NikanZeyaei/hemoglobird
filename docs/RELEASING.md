[Hemoglobird](../README.md) / Release guide · [Build and test](BUILDING.md)

# Release Hemoglobird

For **v0.2.0 · After Dark**, attach the tested offline HTML to the draft release. Publishing the draft triggers two workflows. [Release](../.github/workflows/release.yml) builds and attaches the Windows, Linux and Android downloads. [Pages](../.github/workflows/pages.yml) deploys the browser game independently.

## Prepare the release

1. Check the version in [package.blood](../package.blood), [desktop/package.blood](../desktop/package.blood), the [direct Android manifest](../android/AndroidManifest.xml), the [Plasma manifest](../plasma/android/AndroidManifest.xml) and the [iOS settings](../ios/Config.xcconfig). Increase each Android `versionCode` so existing players can upgrade.
2. Use the [pinned toolchains](BUILDING.md#toolchains) to run `make check` and `make -B standalone` from the repository root. Run the [browser tests](BUILDING.md#browser-tests) against both the served game and `dist/Hemoglobird.html`. Git ignores the generated `web/game.wasm` and `dist/` files.
3. Run the [desktop](BUILDING.md#linux) and [mobile tests](BUILDING.md#mobile-tests). Check flight, pause, the stronger heartbeat at ten points, the flatline and the shared Night Receipt on devices.
4. Push the tested commit. For a rehearsal, choose **Actions → Release → Run workflow** on that revision. This produces workflow artifacts with `dev` in the filenames. A manual run leaves GitHub releases and Pages unchanged.

The Android job uses the repository secrets `ANDROID_KEYSTORE_BASE64` (a base64-encoded PKCS12 keystore with alias `hemoglobird`) and `ANDROID_KEYSTORE_PASSWORD`, including on manual runs. Keep a backup of the signing key for future upgrades. Local builds default to a separate test key.

## Publish v0.2.0

From the tested checkout, use [GitHub CLI](https://cli.github.com/manual/gh_release_create) to give the offline file its release name and attach it to a draft.

```sh
cp dist/Hemoglobird.html dist/hemoglobird-v0.2.0-offline.html
gh release create v0.2.0 --draft --target "$(git rev-parse HEAD)" \
  --title "v0.2.0 — After Dark" --generate-notes \
  dist/hemoglobird-v0.2.0-offline.html
```

Confirm the draft targets the tested commit, review the notes and open the attached HTML offline. Choose **Publish release** when ready. The three native jobs run after publication, so the release may be visible before all its files arrive.

| Download | How to play |
| --- | --- |
| `hemoglobird-v0.2.0-offline.html` | Open the file in a browser. |
| `hemoglobird-v0.2.0-windows-x86_64.zip` | Extract and run [hemoglobird.exe](../windows/README.md). |
| `hemoglobird-v0.2.0-linux-x86_64.tar.gz` | Extract and run [./hemoglobird](../linux/README.md). |
| `hemoglobird-v0.2.0-android-arm64.apk` | Install on an ARM64 device running Android 9 or later. |

After all three jobs succeed, the publish job attaches the native builds and `SHA256SUMS.txt`. It includes the offline HTML in the checksums and download table when that file is present. Keep handwritten notes above `<!-- downloads -->`. A rerun replaces the generated section below that marker and can overwrite same-named assets.

Check the [release page](https://github.com/NikanZeyaei/hemoglobird/releases) and download the checksum file alongside the files you want to verify. Run `sha256sum -c --ignore-missing SHA256SUMS.txt` in that directory. In PowerShell, compare the output of `Get-FileHash .\hemoglobird-v0.2.0-windows-x86_64.zip` with the published SHA-256 value.

## GitHub Pages

Choose **GitHub Actions** as the deployment source in **Settings → Pages**. The [Pages workflow](../.github/workflows/pages.yml) runs on published releases and pushes to `main` that change `web/`, `browser/`, root-level Blood files, the Wasm linker or imports, or the workflow itself. **Actions → Pages → Run workflow** also deploys the site.

Each run uses Blood 0.0.26 and LLD 22 to compile `web/game.wasm` with `make build`. Only `web/` goes to [the hosted game](https://nikanzeyaei.github.io/hemoglobird/). Verify that a new flight starts there after deployment.

## Optional local staging

[The staging script](../tools/release.py) copies selected local builds into a fresh `dist/release/` and writes `SHA256SUMS`. It works independently of GitHub Actions. To stage only the offline game, run `make -B standalone` followed by `python3 tools/release.py`. To include Linux and the Plasma iOS source archive, use a [configured Linux host](BUILDING.md).

```sh
make -B standalone
make linux-package
make ios-plasma-source
python3 tools/release.py --linux --ios
(cd dist/release && sha256sum --check SHA256SUMS)
```

Move `dist/release/` aside before staging again. The [iOS archive](BUILDING.md#ios) contains a source project for Xcode. The script skips APKs and Windows builds. Avoid uploading the entire `dist/` folder, which can contain private files, test APKs and older builds.
