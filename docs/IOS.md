# TRILORA for iOS — iOS 5+ source notes

> **Supabase update (2026-12-23):** TRILORA now uses the existing Supabase project `gsgtjmlaaegvapowklgz` as its backend. This document is retained for the legacy Node/SQLite API and older build notes; see [README](../README.md), [SUPABASE.md](SUPABASE.md) and [API.md](API.md) for current setup. Demo login and the old `api.trilora.example` placeholder are no longer used.

## Status: source only, not compiled or tested

- **No IPA is available.** Building and signing an iOS app requires macOS with Xcode plus an Apple
  signing certificate and provisioning profile. This workspace is a Linux VM with no macOS and no
  Apple identity. No IPA was produced, and none is faked.
- The website DOWNLOADS page and `GET /api/v1/releases` mark iOS as `available: false` with the
  reason text, and hide the iOS download button.
- The Objective-C source was written to iOS 5 APIs and checked only statically (balanced delimiters,
  `bash -n` on `build.sh`). **It has not been compiled with clang or run in a simulator/device.**

The user confirmed there is no iOS IPA to analyze, so the iOS UI is inspired by the same eight
Android reference screenshots described in `docs/MOBILE_ANALYSIS.md`.

## Source layout

| File | Purpose |
| --- | --- |
| `main.m` | `UIApplicationMain` + `TriloraAppDelegate`; hidden-bar `UINavigationController` root. |
| `TriloraConfig.h/.m` | Colors, localized `TR(en, ro)` helper, bilingual JSON helpers, server URL and token storage, server settings alert, small UI helpers, custom base64. |
| `TriloraApi.h/.m` | `TriloraStore` (in-memory bootstrap state, session), `TriloraApi` (`NSURLConnection`, Bearer auth, JSON, error parsing), `TriloraImageLoader` (`NSCache` + async download). |
| `TriloraViewControllers.h` | Public interfaces for all view controllers and `TriloraFeedCell`. |
| `TriloraSplashViewController.m` | Green splash with wordmark, badge, tagline. |
| `TriloraMainViewController.m` | Feed, Friends grid, Account/profile, bottom filter bar, upload FAB, search, MENU action sheet, login/logout, server settings, language toggle. |
| `TriloraFeedCell.m` | White card cell: round avatar, author, title, type badge, cover, comments/views overlay. |
| `TriloraAuthViewController.m` | Sign in / create account / demo login, server URL change, FAQ/DOWNLOADS/RULES links. |
| `TriloraMediaDetailViewController.m` | Dark detail: stage, simulated play timeline, like, follow, comments, tags, similar list. |
| `TriloraUploadViewController.m` | Gallery/Camera/Audio/Video chooser; JPEG photo upload from Gallery or Camera; form with title, description, category, Publish. |
| `TriloraInfoViewController.m` | Native FAQ, RULES, DOWNLOADS (from `/api/v1/releases`) and account page. |
| `TriloraContent.h/.m` | Bilingual FAQ and Rules sections. |
| `Info.plist` | Bundle metadata, `MinimumOSVersion 5.0`, icons, portrait orientation, ATS exception for configurable dev URLs. |
| `build.sh` | clang build → `TRILORA.app` → optional codesign + IPA packaging. |

## iOS 5 compatibility choices

- ARC Objective-C, no Swift, no storyboards/xibs, no Auto Layout (explicit frames), no asset catalog
  required.
- `NSURLConnection sendAsynchronousRequest:queue:completionHandler:` (iOS 5+), `NSJSONSerialization`
  (iOS 5+), `NSUserDefaults` for token/server/language.
- UIKit controls available on iOS 5: `UIAlertView` with `UIAlertViewStylePlainTextInput`,
  `UIActionSheet`, `UISegmentedControl`, `UIImagePickerController`,
  `presentModalViewController:animated:`/`dismissModalViewControllerAnimated:`, `UIActivityIndicatorView`.
- Custom C base64 encoder instead of `NSData base64EncodedStringWithOptions:` (iOS 7+).
- `sizeWithFont:constrainedToSize:lineBreakMode:` and `UILineBreakMode*`/`UITextAlignment*` constants
  for iOS 5 (they produce deprecation warnings on modern SDKs).
- No `NSURLSession` (iOS 7+), no `UIAlertController` (iOS 8+), no `UIDocumentPicker` (iOS 8+), no
  `WKWebView` (iOS 8+), no `NSLayoutAnchor`.
- Language switch rebuilds the current screen with the other language (no app restart needed).

### Legacy SDK caveat

Apple's current Xcode releases no longer support deploying to iOS 5 and may not include an armv7
slice or an iOS 5-era SDK. To build for an original iOS 5 device you need a legacy Xcode/iOS SDK
(for example Xcode 4.x with an iOS 5/6 SDK) and `ARCHS="armv7"`. With a modern Xcode the same source
can be compiled with `IOS_MIN_VERSION=5.0` for arm64/newer devices, but it will only run on iOS
versions supported by that Xcode/SDK. This is an environment limitation, not a code change.

## Building on macOS

Requirements: macOS with Xcode command line tools (`xcrun`, `clang`, `codesign`, `zip`).

```bash
cd apps/ios
chmod +x build.sh

# 1) Unsigned build with default settings (current SDK, arm64)
./build.sh
# App bundle: apps/ios/build/Payload/TRILORA.app  (not installable on a stock device yet)

# 2) Explicit SDK/slices, e.g. for legacy iOS 5 testing
IOS_SDK=iphoneos IOS_MIN_VERSION=5.0 ARCHS="armv7 arm64" ./build.sh

# 3) Signed IPA
CODE_SIGN_IDENTITY="iPhone Developer: Your Name (XXXXXXXXXX)" \
PROVISIONING_PROFILE=/path/to/TRILORA.mobileprovision \
./build.sh
# -> dist/ios/trilora-ios-1.0.0.ipa
```

What `build.sh` does:

1. Finds the SDK with `xcrun --sdk "$IOS_SDK" --show-sdk-path`.
2. Compiles every `TRILORA/*.m` with `clang -fobjc-arc -O2 -Wall -miphoneos-version-min=$IOS_MIN_VERSION`
   linking `UIKit`, `Foundation`, `CoreGraphics`, `QuartzCore`.
3. Creates `TRILORA.app` (binary + `Info.plist` + icons), lipo-combining multiple `ARCHS` if given.
4. If `CODE_SIGN_IDENTITY` is set: copies the provisioning profile into the bundle when provided,
   runs `codesign -f -s`, verifies it, and zips `Payload/` into `dist/ios/trilora-ios-1.0.0.ipa`.
   Without a signing identity no IPA is created (unsigned apps are simulator-only / not installable
   on stock devices).

There is intentionally no `.xcodeproj` in the repository: the direct clang build avoids a hand-written
project file that could not be opened or verified here. You can create an Xcode project from the
`TRILORA/` sources and `Info.plist` on a Mac if you prefer the IDE; set deployment target 5.0 and add
`QuartzCore.framework`.

### Signing and installation requirements

- An Apple Developer account with an iOS development or distribution certificate.
- A provisioning profile with the app's bundle identifier (`ro.trilora.mobile` or your own) and the
  target devices registered (ad-hoc/development) or distribution method (App Store/Enterprise).
- Code signing identity name and provisioning profile path passed as `CODE_SIGN_IDENTITY` and
  `PROVISIONING_PROFILE`.
- Installation on stock devices only with a valid signature: via Xcode, Apple Configurator, TestFlight
  or an MDM. Unsigned IPAs do not install.

After a signed IPA exists, publish it:

1. Copy it to `server/downloads/trilora-ios-1.0.0.ipa`.
2. Update `server/releases.json` `ios` entry: `fileName`, `url`, `releasedAt`, `sizeBytes`, `sha256`,
   `available: true` and notes. The server sets `available` from file presence and fills
   `downloadUrl` from `TRILORA_PUBLIC_URL`.
3. The website and mobile DOWNLOADS screens will then show a working iOS download button.

## Configuration

- Default API URL: `kDefaultServer` in `TRILORA/TriloraConfig.m` =
  `https://api.trilora.example/api/v1`. Replace it with your production API before release.
- Runtime: MENU -> Server settings (or the Auth/Account screen "Change server") saves the URL in
  `NSUserDefaults`. URLs must start with `http://` or `https://`; URLs containing `trilulilu` are
  rejected.
- Info.plist contains `NSAppTransportSecurity` with `NSAllowsArbitraryLoads = true` so local HTTP
  test servers work on iOS 9+; production must use HTTPS. Remove the exception if you only use HTTPS.
- Language: English and Romanian toggle in the Auth screen and MENU; stored in `NSUserDefaults`.

## Features and limitations

Implemented in source (unverified at runtime):

- Splash, feed with Feed/Friends/Account tabs, category filter bar, FAB, search, menu.
- Friends grid, profile cover with gradient and recent uploads.
- Dark media detail with play timeline simulation, like, follow, comments, similar clips.
- Auth (sign in, create account, demo login), token persistence, 401 fallback to guest.
- Photo upload from Gallery/Camera as JPEG base64 to `POST /api/v1/media`; 6 MB guard.
- Native FAQ, RULES, DOWNLOADS (reads `/api/v1/releases`; shows APK download button when available,
  iOS unavailable message and steps) and account summary.
- Server settings, English/Romanian.

Limitations:

- Not compiled/tested; compile errors or runtime issues may remain until opened in Xcode.
- Audio/video upload tiles show an explanation instead of a picker (iOS 5 has no document picker
  for arbitrary files); Android and the website support audio/video uploads.
- Messaging, groups, notifications, profile editing, verification/recovery UI and admin are not
  native screens in this version; they remain on the website.
- Playback is a simulated timeline, not real audio/video decoding.
- No separate categories list screen (type filters on the feed instead).
- iOS 5 device testing requires a legacy Xcode/SDK and armv7 slice (see above).
