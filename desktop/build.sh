#!/usr/bin/env bash
# Build TRILORA Desktop 2.0.0 on Linux (or Windows with Git Bash).
#
# Requirements on Linux:
#   - Go 1.20.x (the last Go release line that supports Windows 7)
#   - Rust stable + target x86_64-pc-windows-gnu
#   - x86_64-w64-mingw32-gcc (MinGW-w64) for the Rust GNU target
#   Set CROSS_CC to the MinGW compiler if it is not on PATH.
#
# On Windows (Git Bash / CI) the Rust build uses the host MSVC toolchain.
set -euo pipefail
cd "$(dirname "$0")"
ROOT="$(pwd)"
VERSION="2.0.0"
OUT="${OUT:-$ROOT/../dist/windows/desktop-$VERSION}"
GO_BIN="${GO:-go}"
ZIP_BIN="${ZIP:-zip}"

mkdir -p "$OUT"
echo "== Building Go legacy app (Windows 7/8/8.1, x86 and x64)"
(
  cd legacy-go
  GOOS=windows GOARCH=386 CGO_ENABLED=0 "$GO_BIN" build -trimpath -ldflags "-H windowsgui -s -w" -o "$OUT/TRILORA-Windows7-x86.exe" .
  GOOS=windows GOARCH=amd64 CGO_ENABLED=0 "$GO_BIN" build -trimpath -ldflags "-H windowsgui -s -w" -o "$OUT/TRILORA-Windows7-x64.exe" .
)

echo "== Building Rust modern app (Windows 10/11, x64)"
(
  cd modern-rust
  if [ "${OS:-}" = "Windows_NT" ]; then
    cargo build --release --locked
    cp target/release/trilora-desktop-modern.exe "$OUT/TRILORA-Windows10-11-x64.exe"
  else
    export CARGO_TARGET_X86_64_PC_WINDOWS_GNU_LINKER="${CROSS_CC:-x86_64-w64-mingw32-gcc}"
    cargo build --release --locked --target x86_64-pc-windows-gnu
    cp target/x86_64-pc-windows-gnu/release/trilora-desktop-modern.exe "$OUT/TRILORA-Windows10-11-x64.exe"
  fi
)

echo "== Building installer"
SHA_X86="$(sha256sum "$OUT/TRILORA-Windows7-x86.exe" | cut -d' ' -f1)"
SHA_X64="$(sha256sum "$OUT/TRILORA-Windows7-x64.exe" | cut -d' ' -f1)"
SHA_W10="$(sha256sum "$OUT/TRILORA-Windows10-11-x64.exe" | cut -d' ' -f1)"
(
  cd installers
  CGO_ENABLED=0 GOOS=windows GOARCH=386 "$GO_BIN" build -trimpath \
    -ldflags "-H windowsgui -s -w -X main.win7x86SHA=$SHA_X86 -X main.win7x64SHA=$SHA_X64 -X main.win10SHA=$SHA_W10" \
    -o "$OUT/TRILORA-Setup.exe" .
)

echo "== Running logic tests"
(
  cd legacy-go
  "$GO_BIN" test ./...
)
if [ "${OS:-}" = "Windows_NT" ]; then
  (
    cd modern-rust
    cargo test --locked
  )
else
  (
    cd modern-rust
    cargo test --target x86_64-unknown-linux-gnu
  )
fi

echo "== Packaging"
(
  cd "$OUT"
  rm -f "TRILORA-Desktop-$VERSION.zip" SHA256SUMS.txt
  "$ZIP_BIN" -q -r "TRILORA-Desktop-$VERSION.zip" \
    TRILORA-Setup.exe TRILORA-Windows7-x86.exe TRILORA-Windows7-x64.exe TRILORA-Windows10-11-x64.exe
  sha256sum TRILORA-Setup.exe TRILORA-Windows7-x86.exe TRILORA-Windows7-x64.exe \
    TRILORA-Windows10-11-x64.exe "TRILORA-Desktop-$VERSION.zip" > SHA256SUMS.txt
)

# Local copy used by the website build (public/downloads/windows).
PUBLIC_WIN="$ROOT/../public/downloads/windows"
if [ -d "$ROOT/../public" ]; then
  mkdir -p "$PUBLIC_WIN"
  rm -f "$PUBLIC_WIN"/trilora-setup.exe "$PUBLIC_WIN"/trilora-win7.exe "$PUBLIC_WIN"/trilora-win10.exe \
    "$PUBLIC_WIN"/trilora-windows-1.0.1.zip
  cp "$OUT"/TRILORA-*.exe "$OUT/TRILORA-Desktop-$VERSION.zip" "$OUT/SHA256SUMS.txt" "$PUBLIC_WIN/"
fi

echo "Done. Artifacts in $OUT"
ls -la "$OUT"
