.PHONY: build check serve
PORT ?= 3000

build: web/game.wasm

# Blood can reuse a cached artifact without updating its modification time.
web/game.wasm: $(wildcard *.blood) tools/wasm-link tools/canvas.imports
	BLOOD_WASM_LD="$(CURDIR)/tools/wasm-link" blood build hemoglobird --target wasm32-unknown-unknown --emit cdylib --release -o $@
	touch -c $@

check:
	blood check
	blood lint
	blood test

serve: build
	python3 -m http.server $(PORT) --bind 0.0.0.0 --directory web

.PHONY: standalone
standalone: build
	python3 tools/standalone.py

# The native host and the web build share the Blood simulation and scene.
LINUX_BIN := dist/hemoglobird
LINUX_SOURCES := $(wildcard *.blood client/*.blood linux/native/*.blood) package.lock
LINUX_ASSETS := $(wildcard web/sprites/*.png web/audio/*.wav) web/pixels.js
LINUX_PACKAGE := hemoglobird-linux-x86_64
GPU := build/wgpu
NATIVE_CC := $(abspath $(GPU)/bin/native-clang)

.PHONY: linux run-linux test-linux linux-package
linux: $(LINUX_BIN) dist/game.pack dist/lib/libwgpu_native.so dist/ASSET-LICENSE.txt

$(GPU)/.ready: tools/prepare-ui tools/native-clang $(wildcard build/native-prefix)
	tools/prepare-ui
	touch $@

dist dist/lib:
	mkdir -p $@

$(LINUX_BIN): $(LINUX_SOURCES) $(GPU)/.ready | dist
	BLOOD_CC="$(NATIVE_CC)" BLOOD_DIRECT_LD=0 BLOOD_CPU=generic blood build desktop.native.main --release -o $@
	touch -c $@

dist/game.pack: tools/pack.py tools/native-assets.mjs $(LINUX_ASSETS) | dist
	python3 tools/pack.py $@.tmp && mv $@.tmp $@

dist/ASSET-LICENSE.txt: web/ASSET-LICENSE.txt | dist
	cp $< $@

dist/lib/libwgpu_native.so: $(GPU)/.ready | dist/lib
	install -m 644 $(GPU)/lib/libwgpu_native.so $@
	@if test -s $(GPU)/lib-path; then \
	    for lib in libasound.so.2 libxkbcommon.so.0; do \
	        install -m 644 "$$(cat $(GPU)/lib-path)/$$lib" dist/lib/$$lib; \
	    done; \
	fi

run-linux: linux
	./$(LINUX_BIN)

test-linux: dist/game.pack
	HEMOGLOBIRD_TEST_PACK="$(abspath dist/game.pack)" BLOOD_NO_VERDICT_CACHE=1 blood test client/session_tests.blood

linux-package: linux
	mkdir -p build/$(LINUX_PACKAGE)/lib
	install -s -m 755 $(LINUX_BIN) build/$(LINUX_PACKAGE)/hemoglobird
	install -m 644 dist/lib/libwgpu_native.so build/$(LINUX_PACKAGE)/lib/
	install -m 644 dist/game.pack linux/README.md dist/ASSET-LICENSE.txt linux/licenses/*.txt build/$(LINUX_PACKAGE)/
	tar -czf dist/$(LINUX_PACKAGE).tar.gz -C build $(LINUX_PACKAGE)

# Mobile hosts share the renderer, fixed-step clock and touch logic in Blood.
MOBILE_SOURCES := $(wildcard *.blood client/*.blood mobile/*.blood) package.lock
ANDROID_LIB := build/android/lib/arm64-v8a/libhemoglobird.so
ANDROID_APK := dist/hemoglobird-android-arm64.apk
ANDROID_SOURCES := $(wildcard android/bridge/*.blood android/src/org/hemoglobird/game/*.java android/res/values/*.xml)
MOBILE_ART := tools/mobile-assets.py tools/pack.py tools/native-assets.mjs $(LINUX_ASSETS) web/icon.png web/ASSET-LICENSE.txt linux/licenses/BLOOD-MIT.txt

.PHONY: android mobile-assets
mobile-assets: build/mobile/.assets

build/mobile/.assets: $(MOBILE_ART)
	python3 tools/mobile-assets.py
	touch $@

$(ANDROID_LIB): $(MOBILE_SOURCES) $(wildcard android/bridge/*.blood) tools/android-env
	mkdir -p $(@D)
	. tools/android-env && blood build droid --target android-arm64 --emit cdylib --release -o $@
	touch -c $@

android: $(ANDROID_APK)

$(ANDROID_APK): $(ANDROID_LIB) build/mobile/.assets $(ANDROID_SOURCES) android/AndroidManifest.xml tools/android-apk | dist
	tools/android-apk

.PHONY: test-mobile ios ios-source
test-mobile: mobile-assets
	blood build droid --emit cdylib --release -o build/mobile/libhemoglobird.so
	blood build apple --emit cdylib --release --emit-header build/mobile/Hemoglobird.h -o build/mobile/libapple.so
	. tools/android-env && javac -d build/mobile/classes android/src/org/hemoglobird/game/Native.java tests/mobile/MobileSmoke.java
	. tools/android-env && java -ea -Xcheck:jni -Djava.library.path=build/mobile -cp build/mobile/classes \
		org.hemoglobird.game.MobileSmoke build/mobile/game.pack build/mobile/android.rgba build/mobile/android-results.rgba
	python3 tests/mobile/apple.py

ios:
	xcodebuild -project ios/Hemoglobird.xcodeproj -scheme Hemoglobird -configuration Debug \
		-sdk iphonesimulator -destination 'generic/platform=iOS Simulator' \
		-derivedDataPath "$(CURDIR)/build/ios/DerivedData" CODE_SIGNING_ALLOWED=NO build

ios-source: mobile-assets | dist
	python3 tools/ios-source.py

.PHONY: test-swift
test-swift: export PATH := $(PATH):$(HOME)/.local/opt/hemoglobird-mobile/swift/usr/bin
test-swift: mobile-assets
	blood build apple --emit staticlib --release --emit-header build/mobile/Hemoglobird.h -o build/mobile/libHemoglobird.a
	swiftc -frontend -parse ios/*.swift
	swiftc -swift-version 5 -import-objc-header build/mobile/Hemoglobird.h ios/BloodGame.swift \
		tests/mobile/SwiftSmoke.swift build/mobile/libHemoglobird.a -o build/mobile/SwiftSmoke
	build/mobile/SwiftSmoke

.PHONY: test-android
test-android: android test-mobile
	tools/test-android

# Build separately so both Android apps can be installed at once.
.PHONY: android-plasma test-plasma
android-plasma: mobile-assets | dist
	tools/plasma android
	tools/android-apk plasma

test-plasma: android-plasma test-mobile
	tools/plasma host
	. tools/android-env && java -ea -Xcheck:jni -Djava.library.path=build/plasma/host -cp build/mobile/classes \
		org.hemoglobird.game.MobileSmoke build/mobile/game.pack build/plasma/title.rgba build/plasma/results.rgba
	cmp build/mobile/android.rgba build/plasma/title.rgba
	cmp build/mobile/android-results.rgba build/plasma/results.rgba
	tools/test-android plasma

.PHONY: ios-plasma-source ios-plasma test-ios-plasma
ios-plasma-source: ios-source
	python3 tools/ios-plasma-source.py

ios-plasma: ios-plasma-source
	mkdir -p build/.ios-plasma
	unzip -oq dist/hemoglobird-plasma-ios-source.zip -d build/.ios-plasma
	xcodebuild -project build/.ios-plasma/HemoglobirdPlasma/ios/Hemoglobird.xcodeproj \
		-scheme Hemoglobird -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' \
		-derivedDataPath "$(CURDIR)/build/.ios-plasma/DerivedData" CODE_SIGNING_ALLOWED=NO build

test-ios-plasma: export PATH := $(PATH):$(HOME)/.local/opt/hemoglobird-mobile/swift/usr/bin
test-ios-plasma: ios-plasma-source
	tools/test-ios-plasma

.PHONY: art
art:
	node tools/hemoglobird.mjs
	python3 tools/effects.py
