# TRILORA for Android

Native Java application for Android 4.0+ (minSdk 14, targetSdk 34). No WebView, no AndroidX, no
Kotlin, no Gradle dependency. It talks directly to the TRILORA Supabase project: Auth, RPC
(`app_state`, `trilora_*` actions), Storage and the `app_releases` catalog.

- Built APK: `../../dist/android/trilora-android-1.0.0.apk` (also in `../../server/downloads/` and
  `../../public/downloads/`), attached to the GitHub release
  `https://github.com/Ianrex933464/trilora-social/releases/tag/v1.0.0`
- Size: 117,076 bytes · SHA-256 `a17378c10c6baa47461cf8e9b28c5173e3dc10b8bf77b8b0f656257f86190547`
- Default backend: `https://gsgtjmlaaegvapowklgz.supabase.co` (configurable in `Prefs.java` or
  MENU → Server settings). Only the public publishable key is embedded; never add a secret key.
- Package `ro.trilora.mobile`, version `1.0.0`

## Screens in the app

- Green splash screen with the TRILORA wordmark and “Powered by TRILORA” badge.
- Home feed with green action bar, Feed / Friends / Account tabs, white cards, round upload button
  and bottom All / Video / Music / Images filter.
- Friends grid and profile cover with recent uploads.
- Dark media page with stage, simulated play timeline, like, follow, comments, tags and similar clips.
- Native upload screen (Gallery, Camera, Audio, Video) with title, description, category and duration.
- Sign in with username or email / create account, with Supabase project URL settings (no demo account).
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
