# TRILORA for iOS (source only, iOS 5+)

Native Objective-C / UIKit source for the TRILORA iOS app, inspired by the Android reference
screenshots because no iOS IPA was supplied. It is **not compiled, signed or tested** in this
workspace: the build machine is Linux and has no macOS, Xcode or Apple signing identity. No IPA is
included and the website hides the iOS download button until a signed IPA exists.

- Source: `TRILORA/*.m`, `TRILORA/*.h`
- Info.plist: `Info.plist` (`MinimumOSVersion` 5.0, bundle id `ro.trilora.mobile`)
- Build script: `./build.sh` (needs macOS with Xcode command line tools; see below)
- Icons: `Icons/Icon.png`, `Icon@2x.png`, `Icon-72.png`, `Icon-72@2x.png`

Read the full notes and limitations in [`docs/IOS.md`](../../docs/IOS.md).

## Quick build on a Mac

```bash
chmod +x build.sh

# Unsigned build with the current SDK (arm64 by default)
./build.sh

# Older devices / explicit SDK and slices (requires an Xcode that still has that SDK)
IOS_SDK=iphoneos IOS_MIN_VERSION=5.0 ARCHS="armv7 arm64" ./build.sh

# Signed IPA (needs an Apple signing identity and a provisioning profile)
CODE_SIGN_IDENTITY="iPhone Developer: Your Name (XXXXXXXXXX)" \
PROVISIONING_PROFILE=/path/to/TRILORA.mobileprovision ./build.sh
# -> ../../dist/ios/trilora-ios-1.0.0.ipa
```

## Important limits

1. The script was only checked with `bash -n` on Linux; clang compilation and UIKit behavior are
   **unverified**.
2. A real iOS 5 device needs an armv7 slice and a legacy Xcode/iOS SDK that still supports iOS 5.
   Modern Xcode can compile the same source for arm64/newer iOS with the deployment target set to
   5.0, but it cannot produce a binary for an original iOS 5 device. The code itself uses only
   iOS 5 APIs (UIKit, `NSURLConnection`, `NSJSONSerialization`, `UIAlertView`, `UIActionSheet`, ARC,
   frames, custom base64 encoder).
3. Unsigned apps do not install on stock iOS devices. Building a distributable IPA requires an Apple
   Developer signing identity and provisioning profile. This project cannot create or fake one.
4. Photo upload from Gallery or Camera works in the design (JPEG only). Audio and Video upload need
   a document/media picker that does not exist on iOS 5, so those two tiles show an explanatory
   message. Use the website or Android app for audio/video uploads.
5. Messaging, groups, notifications, profile editing, verification/recovery UI and admin remain on
   the website; the app uses TRILORA auth, accounts, media, uploads, likes, comments and follows.
6. The default backend is the existing TRILORA Supabase project
   `https://gsgtjmlaaegvapowklgz.supabase.co` with the public publishable key embedded in
   `TRILORA/TriloraConfig.m`. Change it there before a production build, or use
   MENU -> Server settings at runtime. Never embed the secret / service_role key.
7. The iOS source was updated for Supabase together with the website and Android app, but it
   could not be compiled or run on Linux. Its login, state load, upload, like, comment and follow
   flows are unverified until built on a Mac.
