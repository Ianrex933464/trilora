#!/usr/bin/env bash
# Build the ready-to-use USB deployment folder and zip.
#
# Usage:  bash tools/build-usb.sh          (run from smart-tv/samsung-2013)
# Output: usb/                 copy the CONTENTS of this folder to a FAT32 USB root
#         dist/TRILORA_USB.zip zip with the same contents at the zip root
#
# The TV uses the extracted usb/TRILORA/ folder. The zip is only a backup of the
# package; Samsung Orsay TVs do not install an app from a plain zip file.
set -euo pipefail

cd "$(dirname "$0")/.."

bash tools/build-widget.sh

USBDIR="usb"
rm -rf "$USBDIR"
mkdir -p "$USBDIR/TRILORA" "$USBDIR/docs"

# 1. Extracted widget: config.xml and index.html directly inside TRILORA/.
cp config.xml widget.info index.html "$USBDIR/TRILORA/"
cp -R css js images "$USBDIR/TRILORA/"

# 2. Packaged application (backup / archive).
cp dist/TRILORA_1.0.0.zip "$USBDIR/TRILORA_1.0.0.zip"

# 3. Docs and pictures, so the USB stick is self-contained.
cp docs/USB_README.md "$USBDIR/README.md"
cp docs/USB_INSTALL.md docs/USB_UPDATE.md docs/COMPATIBILITY.md docs/TROUBLESHOOTING.md docs/TUTORIAL.md docs/PLAYBACK.md "$USBDIR/docs/"
cp docs/tutorial-music.jpg docs/tutorial-search.jpg "$USBDIR/docs/"

# 4. Plain text start file for Windows users.
cat > "$USBDIR/START_HERE.txt" <<'EOF'
TRILORA for Samsung Smart TV 2013 (Orsay / F-series)
===================================================

1. Format a USB stick as FAT32 (empty stick, 32 GB or smaller is best).
2. Copy the CONTENTS of this folder to the USB root:
   TRILORA\      (the app folder - must be at the root)
   README.md
   docs\
   TRILORA_1.0.0.zip  (backup only - the TV does not install from a zip)
3. Turn the TV on, press Smart Hub, open Apps / More Apps.
4. Insert the USB stick into the TV USB port.
5. TRILORA appears in the app list. Select it and press ENTER.
6. Keep the USB stick inserted while you use the app if the app asks for it.

Details: docs\USB_INSTALL.md
Update:  docs\USB_UPDATE.md
Models:  docs\COMPATIBILITY.md
Errors:  docs\TROUBLESHOOTING.md
EOF

# Validate the USB folder.
test -f "$USBDIR/TRILORA/config.xml"
test -f "$USBDIR/TRILORA/index.html"
test -f "$USBDIR/README.md"
test -f "$USBDIR/docs/USB_INSTALL.md"

# Build the zip with README.md, START_HERE.txt, TRILORA/ and docs/ at the root.
mkdir -p dist
rm -f dist/TRILORA_USB.zip
( cd "$USBDIR" && zip -q -r -X ../dist/TRILORA_USB.zip . -x "*.DS_Store" "*__MACOSX*" )
unzip -l dist/TRILORA_USB.zip | grep -q " TRILORA/config.xml$" || { echo "TRILORA/config.xml missing from USB zip root" >&2; exit 1; }

SIZE=$(wc -c < dist/TRILORA_USB.zip)
echo "Built usb/ and dist/TRILORA_USB.zip ($SIZE bytes)"
sha256sum dist/TRILORA_USB.zip
