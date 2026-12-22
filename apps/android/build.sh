#!/usr/bin/env bash
# Builds the native TRILORA Android APK without Gradle or AndroidX.
# Needs: JDK 8+ (17 works), Android SDK platform android-34 and build-tools 34.0.0.
# Usage:
#   ANDROID_SDK_ROOT=/path/to/sdk JAVA_HOME=/path/to/jdk ./build.sh
# Signing: set TRILORA_ANDROID_KEYSTORE and TRILORA_KEYSTORE_PASS to use your own release key.
#          If no keystore is given, a local development key is generated in your home folder.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$ROOT/../.." && pwd)"
ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-/tmp/android-sdk}}"
BUILD_TOOLS_VERSION="${BUILD_TOOLS_VERSION:-34.0.0}"
BUILD_TOOLS="$ANDROID_SDK_ROOT/build-tools/$BUILD_TOOLS_VERSION"
PLATFORM_JAR="$ANDROID_SDK_ROOT/platforms/android-34/android.jar"
VERSION_NAME="${VERSION_NAME:-1.0.0}"
VERSION_CODE="${VERSION_CODE:-1}"

if [ -z "${JAVA_HOME:-}" ] && [ -x /tmp/tools/jdk/bin/javac ]; then
  JAVA_HOME=/tmp/tools/jdk
fi
if [ -n "${JAVA_HOME:-}" ] && [ -x "$JAVA_HOME/bin/javac" ]; then
  JAVAC="$JAVA_HOME/bin/javac"
  JAR="$JAVA_HOME/bin/jar"
  KEYTOOL="$JAVA_HOME/bin/keytool"
else
  JAVAC="$(command -v javac)"
  JAR="$(command -v jar)"
  KEYTOOL="$(command -v keytool)"
  JAVA_HOME="$(cd "$(dirname "$JAVAC")/.." && pwd)"
fi
export JAVA_HOME
export PATH="$JAVA_HOME/bin:$PATH"

for f in "$BUILD_TOOLS/aapt2" "$BUILD_TOOLS/d8" "$BUILD_TOOLS/zipalign" "$BUILD_TOOLS/apksigner" "$PLATFORM_JAR"; do
  if [ ! -e "$f" ]; then
    echo "Missing build dependency: $f" >&2
    echo "Install Android SDK platform android-34 and build-tools $BUILD_TOOLS_VERSION first." >&2
    exit 1
  fi
done

BUILD="$ROOT/build"
OUT_DIR="$REPO/dist/android"
OUT="$OUT_DIR/trilora-android-$VERSION_NAME.apk"
KEYSTORE="${TRILORA_ANDROID_KEYSTORE:-$HOME/.trilora-android-release.keystore}"
KEY_ALIAS="${TRILORA_KEY_ALIAS:-trilora}"
KS_PASS="${TRILORA_KEYSTORE_PASS:-trilora-dev-pass}"

rm -rf "$BUILD"
mkdir -p "$BUILD/classes" "$BUILD/dex" "$BUILD/gen" "$OUT_DIR"

echo "[1/7] Compiling resources"
"$BUILD_TOOLS/aapt2" compile --dir "$ROOT/res" -o "$BUILD/res.zip"

echo "[2/7] Linking resources and manifest"
"$BUILD_TOOLS/aapt2" link \
  -o "$BUILD/base.apk" \
  -I "$PLATFORM_JAR" \
  --manifest "$ROOT/AndroidManifest.xml" \
  -R "$BUILD/res.zip" \
  --java "$BUILD/gen" \
  --min-sdk-version 14 \
  --target-sdk-version 34 \
  --version-code "$VERSION_CODE" \
  --version-name "$VERSION_NAME" \
  --auto-add-overlay

echo "[3/7] Compiling Java sources"
find "$ROOT/src" "$BUILD/gen" -name '*.java' > "$BUILD/sources.txt"
"$JAVAC" -source 8 -target 8 -encoding UTF-8 \
  -bootclasspath "$PLATFORM_JAR" -classpath "$PLATFORM_JAR" \
  -d "$BUILD/classes" @"$BUILD/sources.txt"
"$JAR" cf "$BUILD/classes.jar" -C "$BUILD/classes" .

echo "[4/7] Converting bytecode to dex"
"$BUILD_TOOLS/d8" --release --min-api 14 --lib "$PLATFORM_JAR" --output "$BUILD/dex" "$BUILD/classes.jar"
( cd "$BUILD" && zip -q -j base.apk dex/classes.dex )

echo "[5/7] Aligning APK"
"$BUILD_TOOLS/zipalign" -f -p 4 "$BUILD/base.apk" "$BUILD/aligned.apk"

echo "[6/7] Signing APK"
if [ ! -f "$KEYSTORE" ]; then
  echo "No keystore found at $KEYSTORE; generating a development signing key."
  "$KEYTOOL" -genkeypair -keystore "$KEYSTORE" -alias "$KEY_ALIAS" -keyalg RSA -keysize 2048 \
    -validity 10000 -storepass "$KS_PASS" -keypass "$KS_PASS" \
    -dname "CN=TRILORA, OU=Mobile, O=TRILORA, L=Bucharest, C=RO" >/dev/null 2>&1
fi
"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" --ks-key-alias "$KEY_ALIAS" \
  --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" \
  --out "$OUT" "$BUILD/aligned.apk"

echo "[7/7] Verifying APK"
"$BUILD_TOOLS/apksigner" verify --verbose "$OUT" > "$BUILD/verify.txt"
"$BUILD_TOOLS/aapt2" dump badging "$OUT" > "$BUILD/badging.txt"
grep -E "^(package|sdkVersion|targetSdkVersion|application-label|launchable-activity)" "$BUILD/badging.txt" || true
grep -E "Verifies|Verified using" "$BUILD/verify.txt" || true

# Publish into the server and the website static folders when they exist.
if [ -d "$REPO/server/downloads" ]; then
  cp "$OUT" "$REPO/server/downloads/trilora-android-$VERSION_NAME.apk"
fi
if [ -d "$REPO/public/downloads" ]; then
  cp "$OUT" "$REPO/public/downloads/trilora-android-$VERSION_NAME.apk"
fi

echo "APK: $OUT"
echo "Size: $(wc -c < "$OUT") bytes"
echo "SHA-256: $(sha256sum "$OUT" | awk '{print $1}')"
