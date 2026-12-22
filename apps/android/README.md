# TRILORA for Android

Native Java application for Android 4.0+ (minSdk 14, targetSdk 34). No WebView, no AndroidX, no
Kotlin, no Gradle dependency. It talks only to the configurable TRILORA API server.

- Built APK: `../../dist/android/trilora-android-1.0.0.apk` (also in `../../server/downloads/` and
  `../../public/downloads/`)
- Size: 112,980 bytes · SHA-256 `e6b638c7771e1a6a9fb138bfcac6622992c15a658fba4286de316715b1904556`
- Package `ro.trilora.mobile`, version `1.0.0`

## Screens in the app

- Green splash screen with the TRILORA wordmark and “Powered by TRILORA” badge.
- Home feed with green action bar, Feed / Friends / Account tabs, white cards, round upload button
  and bottom All / Video / Music / Images filter.
- Friends grid and profile cover with recent uploads.
- Dark media page with stage, simulated play timeline, like, follow, comments, tags and similar clips.
- Native upload screen (Gallery, Camera, Audio, Video) with title, description, category and duration.
- Sign in / create account / demo login, with server URL settings.
- FAQ, DOWNLOADS, RULES, account summary and settings in the MENU.

## Build

```bash
export ANDROID_SDK_ROOT=/path/to/android-sdk
export JAVA_HOME=/path/to/jdk-17
./build.sh
```

Full toolchain, signing, publishing, device install steps and known limitations are in
[`docs/BUILD_ANDROID.md`](../../docs/BUILD_ANDROID.md).

## Verification status

The APK was compiled, aligned, signed and verified in this workspace (`apksigner verify` reports v1,
v2 and v3 signatures; `aapt2 dump badging` shows minSdk 14 / targetSdk 34). **It was not installed or
run on an emulator or a physical device**, because none was available in the Linux build VM. Runtime
behavior on a real Android 4.0+ phone still needs to be checked.

English and Romanian are supported; the interface follows the reference screenshots (green bars,
white cards, dark media page, round upload button) without reusing original Trilulilu assets.
