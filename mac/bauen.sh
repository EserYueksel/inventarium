#!/bin/bash
# Baut dist/Inventarium.app für Apple-Chip und Intel. Läuft nur auf einem Mac mit Xcode-Werkzeugen.
# Mit PROBE=1 entsteht zusätzlich dist/probe, das sich selbst durchklickt und Bilder macht.
set -euo pipefail
cd "$(dirname "$0")/.."
V=$(cat VERSION)
A=dist/Inventarium.app
rm -rf "$A" dist/bau && mkdir -p "$A/Contents/MacOS" "$A/Contents/Resources/oberflaeche" dist/bau
sed "s/<string>VERSION</<string>$V</" mac/Info.plist > "$A/Contents/Info.plist"
cp -R app/oberflaeche/{stil.css,ton.js,bild.js,kern.js,mehrere.js,uebersicht.js,schrift} mac/oberflaeche/* "$A/Contents/Resources/oberflaeche/"
for c in arm64 x86_64; do
  swiftc -O -swift-version 5 -target "$c-apple-macos13.0" mac/quellen/*.swift -o "dist/bau/$c"
done
lipo -create dist/bau/arm64 dist/bau/x86_64 -output "$A/Contents/MacOS/Inventarium"
mkdir dist/bau/Inventarium.iconset
for g in 16 32 128 256 512; do
  sips -z $g $g mac/symbol.png --out "dist/bau/Inventarium.iconset/icon_${g}x${g}.png" >/dev/null
  sips -z $((g * 2)) $((g * 2)) mac/symbol.png --out "dist/bau/Inventarium.iconset/icon_${g}x${g}@2x.png" >/dev/null
done
iconutil -c icns dist/bau/Inventarium.iconset -o "$A/Contents/Resources/Inventarium.icns"
if [ "${PROBE:-}" = 1 ]; then
  cp -R "$A" dist/Probe.app
  swiftc -D PROBE -swift-version 5 mac/quellen/*.swift -o dist/Probe.app/Contents/MacOS/Inventarium
  codesign --force --deep -s - dist/Probe.app
fi
codesign --force --deep -s - "$A"
codesign --verify --deep --strict "$A"
(cd dist && ditto -c -k --keepParent Inventarium.app "Inventarium-mac-$V.zip")
