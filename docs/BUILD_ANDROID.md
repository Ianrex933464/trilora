# Build and publish the TRILORA Android app

> **Supabase update (2026-12-23):** TRILORA now uses the existing Supabase project `gsgtjmlaaegvapowklgz` as its backend. This document is retained for the legacy Node/SQLite API and older build notes; see [README](../README.md), [SUPABASE.md](SUPABASE.md) and [API.md](API.md) for current setup. Demo login and the old `api.trilora.example` placeholder are no longer used.

The Android app is native Java (no Kotlin, no AndroidX, no WebView) and targets Android 4.0+.

- Package: `ro.trilora.mobile`
- Version: `1.0.0` (versionCode `1`)
- minSdk: `14` (Android 4.0) · targetSdk/compileSdk: `34`
- Source: `apps/android/src/ro/trilora/mobile/`
- Resources: `apps/android/res/`
- Build script: `apps/android/build.sh` (uses `aapt2`, `javac`, `d8`, `zipalign`, `apksigner` directly)

## What was actually built and verified here

Built on a Linux VM with JDK 17 and Android SDK platform 34 / build-tools 34.0.0:

```
[1/7] Compiling resources
[2/7] Linking resources and manifest
[3/7] Compiling Java sources
[4/7] Converting bytecode to dex
[5/7] Aligning APK
[6/7] Signing APK
[7/7] Verifying APK
package: name='ro.trilora.mobile' versionCode='1' versionName='1.0.0'
sdkVersion:'14'
targetSdkVersion:'34'
application-label:'TRILORA'
launchable-activity: name='ro.trilora.mobile.SplashActivity'
Verifies
Verified using v1 scheme (JAR signing): true
Verified using v2 scheme (APK Signature Scheme v2): true
Verified using v3 scheme (APK Signature Scheme v3): true
APK: dist/android/trilora-android-1.0.0.apk
Size: 112980 bytes
SHA-256: e6b638c7771e1a6a9fb138bfcac6622992c15a658fba4286de316715b1904556
```

The APK is also copied to `server/downloads/trilora-android-1.0.0.apk` and
`public/downloads/trilora-android-1.0.0.apk`. The API test suite downloads this file and verifies it,
and `GET /api/v1/releases` reports it as available with the size and hash above.

**Not verified:** no Android emulator or physical device was available in the Linux VM, so the app
was **not launched or interacted with at runtime**. The build, manifest, signature, resource linking
and bytecode conversion are verified; visual appearance, navigation, uploads, camera/gallery pickers,
TLS connections and network behavior on a real Android 4.0 device still need a device test.

## Toolchain

- JDK 17 (any JDK 8+ with `javac`, `jar`, `keytool` should work)
- Android SDK:
  - `platforms;android-34` (`android.jar`)
  - `build-tools;34.0.0` (`aapt2`, `d8`, `zipalign`, `apksigner`)

Install with Android command line tools:

```bash
sdkmanager --sdk_root="$ANDROID_SDK_ROOT" "platforms;android-34" "build-tools;34.0.0" "platform-tools"
```

## Build

```bash
export ANDROID_SDK_ROOT=/path/to/android-sdk
export JAVA_HOME=/path/to/jdk-17
cd apps/android
./build.sh
```

Environment options:

| Variable | Default | Meaning |
| --- | --- | --- |
| `ANDROID_SDK_ROOT` / `ANDROID_HOME` | `/tmp/android-sdk` | Android SDK location. |
| `JAVA_HOME` | `/tmp/tools/jdk` if present, else found from `javac` | JDK location. |
| `BUILD_TOOLS_VERSION` | `34.0.0` | Build-tools version directory. |
| `VERSION_NAME` / `VERSION_CODE` | `1.0.0` / `1` | APK version. |
| `TRILORA_ANDROID_KEYSTORE` | `$HOME/.trilora-android-release.keystore` | Signing keystore. Generated as a local development key if missing. |
| `TRILORA_KEY_ALIAS` | `trilora` | Key alias. |
| `TRILORA_KEYSTORE_PASS` | `trilora-dev-pass` | Store/key password. Use your own secret in real releases. |

The script runs these steps:

1. `aapt2 compile --dir res -o build/res.zip`
2. `aapt2 link ... --manifest AndroidManifest.xml --min-sdk-version 14 --target-sdk-version 34`
3. `javac -source 8 -target 8 -bootclasspath android.jar -d build/classes @build/sources.txt`
4. `d8 --release --min-api 14 --lib android.jar --output build/dex build/classes.jar`, then add
   `classes.dex` to the APK
5. `zipalign -f -p 4`
6. `apksigner sign` (generates a development keystore on first run if none is given)
7. `apksigner verify --verbose` and `aapt2 dump badging`

Verify manually:

```bash
apksigner verify --verbose dist/android/trilora-android-1.0.0.apk
aapt2 dump badging dist/android/trilora-android-1.0.0.apk | grep -E 'package|sdkVersion|targetSdkVersion|launchable-activity'
sha256sum dist/android/trilora-android-1.0.0.apk
```

### Release signing

Create a private release key and keep it outside the repository:

```bash
keytool -genkeypair -keystore ~/trilora-release.keystore -alias trilora -keyalg RSA -keysize 2048 \
  -validity 10000 -storepass 'YOUR_STRONG_PASSWORD' \
  -dname "CN=TRILORA, OU=Mobile, O=TRILORA, L=Bucharest, C=RO"

TRILORA_ANDROID_KEYSTORE=~/trilora-release.keystore \
TRILORA_KEYSTORE_PASS='YOUR_STRONG_PASSWORD' ./build.sh
```

The keystore is never committed (`.gitignore` excludes `*.keystore`, `*.jks`, `*.p12`). The APK in
this repository was signed with a local development key generated for this build; create your own
key for production and re-sign.

## Publish a new release

1. Copy the signed APK to `server/downloads/trilora-android-<version>.apk` (the script does this when
   the folder exists) and `public/downloads/`.
2. Update `server/releases.json`:
   - `android.version`, `fileName`, `url`, `releasedAt`, `sizeBytes`, `sha256`, `available: true`,
   - `notes` and `history`.
3. The server computes `available` from the file's presence and fills `sizeBytes`/`sha256` from the
   real file if they are missing; set them explicitly to keep metadata in sync.
4. Restart is not required; `GET /api/v1/releases` reads `releases.json` on each request.
5. Check `curl -s http://127.0.0.1:8787/api/v1/releases` and
   `curl -sI http://127.0.0.1:8787/downloads/trilora-android-1.0.0.apk`.

## Change the default API server URL before release

The runtime default is the placeholder `https://api.trilora.example/api/v1` (also the JSON example
in `server/releases.json` instructions). Before distributing a production build:

- Update `default_server_url` in `apps/android/res/values/strings.xml` and `values-ro/strings.xml`.
- Update `DEFAULT_SERVER` in `apps/android/src/ro/trilora/mobile/Prefs.java`.
- Optionally change the hint text `server_dialog_hint` in both string files.
- Rebuild, update the APK in `server/downloads` and `public/downloads`, and update
  `server/releases.json` size/hash.

Users can always change the URL at runtime in **MENU → Server settings**; the validator requires
`http://` or `https://` and rejects URLs containing `trilulilu`.

## Installing on Android 4.0+

1. Copy `trilora-android-1.0.0.apk` to the phone or open the website DOWNLOADS page on the phone.
2. Allow installation from the browser/file manager source when Android asks.
3. Open TRILORA. The splash screen goes to the guest feed.
4. Open **MENU → Server settings** and enter your TRILORA API URL, for example
   `https://api.trilora.example/api/v1` (replace with your real server).
5. Open **MENU → SIGN UP / LOG IN** (or the account tab / upload button) to sign in, register or use
   the demo account `andrei` / `trilora2009` if demo login is enabled on the server.

With `adb` and USB debugging:

```bash
adb install -r dist/android/trilora-android-1.0.0.apk
adb logcat | grep -i trilora
```

## Android 4.0 compatibility notes

- `minSdkVersion 14`; no newer Android APIs are called without a version check.
  `createConfigurationContext` (API 17) is used only when available; Android 4.0–4.1 use
  `Resources.updateConfiguration` for the English/Romanian locale.
- Java 8 bytecode is converted by `d8` with `--min-api 14`; no Java 9+ APIs, no lambdas/streams, no
  `java.time`.
- Uses platform classes available on API 14: `HttpURLConnection`, `org.json`, `AsyncTask`,
  `LruCache` (API 12), `MediaMetadataRetriever` (API 10+), `Intent.ACTION_GET_CONTENT`, camera
  `ACTION_IMAGE_CAPTURE`.
- No AndroidX, Material Components, RecyclerView, ConstraintLayout, Kotlin or WebView.
- TLS 1.2 is enabled through `SSLContext.getInstance("TLSv1.2")` when the device provides it
  (Android 4.1+ typically; Android 4.0 keeps TLS 1.0). Use HTTPS with a certificate and TLS version
  your target devices support. Cleartext HTTP is allowed in the manifest for local development; use
  HTTPS in production.
- Old Android 4.0 devices have limited RAM; the image loader downsamples covers to at most ~900 px
  and caps the memory cache at 10 MB.

## Features and known limitations of this build

Implemented in `apps/android/`:

- Splash screen; guest feed; Feed / Friends / Account tabs; bottom category filter (All / Video /
  Music / Images); round upload button; pull-free refresh through MENU; search dialog;
  English/Romanian toggle.
- Media detail (dark page): stage, play/pause timeline simulation, like, follow, comments, similar
  clips.
- Profile cover with gradient, round initials avatar, upload/follower counts and recent uploads.
- Friends grid from followed users; tapping opens their profile.
- Auth: sign in, create account, demo login, server settings; session token persisted; 401 handling.
- Upload: Gallery (image), Camera (photo thumbnail), Audio (raw audio), Video; title, description,
  category, duration; base64 to `POST /api/v1/media`; 6 MB limit and MIME checks matching the server.
- FAQ, DOWNLOADS (from `/api/v1/releases`, opens APK download link), RULES, account summary; account
  and server settings in the menu.
- Icons for all densities, custom classic green/pink look.

Not implemented natively in this first build:

- Private messaging, groups, notifications, profile editing, email verification/recovery UI and the
  admin panel (all available on the website with the same TRILORA account and API).
- A separate categories list screen (replaced by the bottom type filter).
- Real audio/video decoding: the timeline is a simulated preview based on the `duration` field; the
  website has playback behavior and the API stores media URLs for future real playback.
- Camera capture uses the returned thumbnail; full-resolution capture with a FileProvider is not
  implemented (FileProvider/AndroidX are intentionally not used).
