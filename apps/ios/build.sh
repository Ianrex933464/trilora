#!/usr/bin/env bash
# Build script for the TRILORA iOS 5+ Objective-C app.
#
# IMPORTANT: This script has NOT been run or verified, because the project was produced
# on a Linux machine without macOS, Xcode or an Apple signing identity.
#
# It needs macOS with Xcode command line tools. It compiles all Objective-C sources directly
# with clang (no storyboard, no CocoaPods, no Swift), assembles TRILORA.app, optionally signs
# it and packages a signed IPA when CODE_SIGN_IDENTITY is provided.
#
# Usage on a Mac:
#   chmod +x build.sh
#   ./build.sh                              # builds an unsigned arm64 app with the current SDK
#   IOS_SDK=iphoneos IOS_MIN_VERSION=5.0 ARCHS="armv7 arm64" ./build.sh
#   CODE_SIGN_IDENTITY="iPhone Developer: Your Name (XXXXXXXXXX)" \
#     PROVISIONING_PROFILE=/path/to/TRILORA.mobileprovision ./build.sh
#
# iOS 5 notes:
#   - The code uses only iOS 5 APIs (UIKit, NSURLConnection, NSJSONSerialization, ARC, frames).
#   - A real iOS 5 device needs an armv7 slice and a legacy iOS SDK/Xcode that still supports it.
#     Modern Xcode builds arm64 for newer iOS versions with the same source and deployment target.
#   - No IPA is included in the repository. See README.md in this folder.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$ROOT/../.." && pwd)"
BUILD="$ROOT/build"
APP="$BUILD/Payload/TRILORA.app"
IOS_SDK="${IOS_SDK:-iphoneos}"
IOS_MIN_VERSION="${IOS_MIN_VERSION:-5.0}"
ARCHS="${ARCHS:-arm64}"
OUT_DIR="$REPO/dist/ios"

if ! command -v xcrun >/dev/null 2>&1; then
  echo "xcrun not found. This script needs macOS with Xcode command line tools." >&2
  exit 1
fi
SDK_PATH="$(xcrun --sdk "$IOS_SDK" --show-sdk-path)"
CLANG="$(xcrun --sdk "$IOS_SDK" --find clang)"
LIPO="$(xcrun --sdk "$IOS_SDK" --find lipo)"

rm -rf "$BUILD"
mkdir -p "$BUILD" "$OUT_DIR"

SOURCES=$(find "$ROOT/TRILORA" -name '*.m' | sort)
SLICES=""
for arch in $ARCHS; do
  echo "[build] Compiling TRILORA for $arch (iOS $IOS_MIN_VERSION, SDK $IOS_SDK)"
  mkdir -p "$BUILD/$arch"
  "$CLANG" -arch "$arch" \
    -miphoneos-version-min="$IOS_MIN_VERSION" \
    -isysroot "$SDK_PATH" \
    -fobjc-arc -O2 -Wall \
    -framework UIKit -framework Foundation -framework CoreGraphics -framework QuartzCore \
    -o "$BUILD/$arch/TRILORA" $SOURCES
  SLICES="$SLICES $BUILD/$arch/TRILORA"
done

mkdir -p "$APP"
if [ "$(echo $ARCHS | wc -w | tr -d ' ')" -gt 1 ]; then
  "$LIPO" -create $SLICES -output "$APP/TRILORA"
else
  cp "$BUILD/$(echo $ARCHS | awk '{print $1}')/TRILORA" "$APP/TRILORA"
fi
cp "$ROOT/Info.plist" "$APP/Info.plist"
cp "$ROOT/Icons/"*.png "$APP/"
chmod +x "$APP/TRILORA"
echo "[build] App bundle: $APP"

if [ -n "${CODE_SIGN_IDENTITY:-}" ]; then
  echo "[sign] Signing with $CODE_SIGN_IDENTITY"
  if [ -n "${PROVISIONING_PROFILE:-}" ]; then
    cp "$PROVISIONING_PROFILE" "$APP/embedded.mobileprovision"
  fi
  /usr/bin/codesign -f -s "$CODE_SIGN_IDENTITY" "$APP"
  /usr/bin/codesign --verify --verbose "$APP"
  IPA="$OUT_DIR/trilora-ios-1.0.0.ipa"
  ( cd "$BUILD" && zip -q -r "$IPA" Payload )
  echo "[ipa] Signed IPA: $IPA"
  echo "[ipa] Size: $(wc -c < "$IPA") bytes"
else
  echo "[sign] CODE_SIGN_IDENTITY is not set, so no IPA was packaged."
  echo "[sign] Unsigned apps install only in a simulator with a compatible SDK; real devices need a signing identity and provisioning profile."
fi
