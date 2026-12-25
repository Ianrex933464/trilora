#!/usr/bin/env bash
# Build the packaged TRILORA widget zip for the 2013 Samsung Smart TV.
#
# Usage:  bash tools/build-widget.sh          (run from smart-tv/samsung-2013)
# Output: dist/TRILORA_1.0.0.zip
#
# On Windows, run this from Git Bash or WSL. On plain Windows PowerShell you can
# zip the files listed in FILES below with the same names.
set -euo pipefail

cd "$(dirname "$0")/.."
NAME="TRILORA_1.0.0.zip"
mkdir -p dist
rm -f "dist/$NAME"

# Files that go into the widget package. The zip root must contain config.xml
# and index.html directly (no extra folder).
FILES=(config.xml widget.info index.html css js images)

for f in "${FILES[@]}"; do
  if [ ! -e "$f" ]; then echo "Missing $f" >&2; exit 1; fi
done

zip -q -r -X "dist/$NAME" "${FILES[@]}" -x "*.DS_Store" "*__MACOSX*"

# Basic validation.
unzip -l "dist/$NAME" | grep -q " config.xml$" || { echo "config.xml missing from zip root" >&2; exit 1; }
unzip -l "dist/$NAME" | grep -q " index.html$" || { echo "index.html missing from zip root" >&2; exit 1; }

SIZE=$(wc -c < "dist/$NAME")
echo "Built dist/$NAME ($SIZE bytes)"
sha256sum "dist/$NAME"

# Reference widgetlist.xml. The laptop sync server generates this file with the
# correct IP; this copy is only for Apache/other web servers.
cat > dist/widgetlist.example.xml <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<rsp stat="ok">
  <list>
    <widget id="TRILORA" version="1.0.0">
      <title>TRILORA</title>
      <compression type="zip" size="$SIZE"/>
      <description>TRILORA video, muzica si imagini pentru Samsung Smart TV 2013</description>
      <download>http://192.168.1.50/widgets/TRILORA_1.0.0.zip</download>
    </widget>
  </list>
</rsp>
EOF
echo "Example manifest: dist/widgetlist.example.xml (replace 192.168.1.50 with your laptop IP)"
