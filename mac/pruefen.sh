#!/bin/bash
# Baut die App, legt eine erfundene Steam-Bibliothek an, scannt und macht Bilder. Nur für GitHub gedacht.
set -eo pipefail
cd "$(dirname "$0")/.."
[ "${GITHUB_ACTIONS:-}" = true ] || { echo "Nur auf GitHub ausführen: das Skript legt Testordner in deiner Library an."; exit 1; }
sw_vers; swiftc --version 2>&1 | head -1
PROBE=1 bash mac/bauen.sh
lipo -archs dist/Inventarium.app/Contents/MacOS/Inventarium
S="$HOME/Library/Application Support/Steam"
mkdir -p "$S/steamapps/common/Pilzretter" "$S/userdata/7/config" "$S/userdata/7/4711"
dd if=/dev/zero of="$S/steamapps/common/Pilzretter/daten.bin" bs=1m count=12 2>/dev/null
printf '"AppState"\n{\n "appid" "4711"\n "name" "Pilzretter \\"Zwei\\""\n "installdir" "Pilzretter"\n "buildid" "99"\n}\n' > "$S/steamapps/appmanifest_4711.acf"
printf '"AppState"\n{\n "appid" "12"\n "name" "Boese"\n "installdir" ".."\n}\n' > "$S/steamapps/appmanifest_12.acf"
printf '"UserLocalConfigStore"\n{\n "Software"\n {\n  "Valve"\n  {\n   "Steam"\n   {\n    "apps"\n    {\n     "4711"\n     {\n      "LastPlayed" "1790000000"\n     }\n    }\n   }\n  }\n }\n}\n' > "$S/userdata/7/config/localconfig.vdf"
L="$HOME/Library"
# Ein Testprogramm, das wirklich läuft, samt allem, was es hinterlässt
T=/Applications/Testling.app; mkdir -p "$T/Contents/MacOS"
printf '<?xml version="1.0"?><plist version="1.0"><dict><key>CFBundleIdentifier</key><string>de.beispiel.testling</string><key>CFBundleName</key><string>Testling</string><key>CFBundleExecutable</key><string>Testling</string><key>CFBundlePackageType</key><string>APPL</string></dict></plist>' > "$T/Contents/Info.plist"
echo 'import AppKit; NSApplication.shared.setActivationPolicy(.regular); NSApplication.shared.run()' > dist/t.swift
swiftc dist/t.swift -o "$T/Contents/MacOS/Testling"; codesign --force -s - "$T"
dienst() { printf '<?xml version="1.0"?><plist version="1.0"><dict><key>Label</key><string>%s</string><key>ProgramArguments</key><array><string>%s</string></array></dict></plist>' "$1" "$2" > "$L/LaunchAgents/$1.plist"; }
kiste() { mkdir -p "$1"; dd if=/dev/zero of="$1/d" bs=1k count="${2:-300}" 2>/dev/null; }
mkdir -p "$L/LaunchAgents" "$L/Saved Application State"
kiste "$L/Application Support/Testling"; kiste "$L/Caches/de.beispiel.testling"; defaults write de.beispiel.testling a 1; dienst de.beispiel.testling "$T/Contents/MacOS/Testling"
# Zwei weitere für „Mehrere auf einmal“, eins davon läuft
for z in Eins Zwei; do Y="/Applications/Zwilling $z.app"; cp -R "$T" "$Y"; /usr/libexec/PlistBuddy -c "Set CFBundleIdentifier de.zwilling.$z" -c "Set CFBundleName Zwilling $z" -c "Set CFBundleExecutable Zwilling$z" "$Y/Contents/Info.plist"; mv "$Y/Contents/MacOS/Testling" "$Y/Contents/MacOS/Zwilling$z"; codesign --force -s - "$Y"; kiste "$L/Caches/de.zwilling.$z"; kiste "$L/Application Support/Zwilling $z"; done
# Spuren eines verschwundenen Programms
kiste "$L/Caches/com.verschwunden.altapp" 900; kiste "$L/Application Support/com.verschwunden.altapp"; kiste "$L/Saved Application State/com.verschwunden.altapp.savedState"; defaults write com.verschwunden.altapp a 1; dienst com.verschwunden.altapp /Applications/Weg.app/Contents/MacOS/Weg
# Zweifelsfälle: dürfen nur als „unsicher“ auftauchen
kiste "$L/Application Support/Fotokiste"; kiste "$L/Caches/com.google.Irgendwas"
# Fallen: gehören Vorhandenem oder macOS und dürfen gar nicht auftauchen
kiste "$L/Caches/com.google.Chrome.helper.test"; kiste "$L/Application Support/Firefox"; kiste "$L/Caches/com.apple.Irgendwas"; kiste "$L/Caches/Homebrew"
brew install --formula libogg >/dev/null 2>&1; brew install --formula libvorbis >/dev/null 2>&1; brew install --formula hello >/dev/null 2>&1 || echo "hello fehlt"; brew install --cask rectangle >/dev/null 2>&1 || echo "rectangle fehlt"
ls "$L/Application Support" "$L/Caches" "$L/Containers" "$L/Group Containers" "$L/Preferences" > pruefung/library.txt 2>&1 || true
dist/Probe.app/Contents/MacOS/Inventarium --regeln
open "$T"; open "/Applications/Zwilling Zwei.app"; sleep 3
time dist/Inventarium.app/Contents/MacOS/Inventarium --json > pruefung/scan.json
python3 - <<'P'
import json, collections
a = json.load(open("pruefung/scan.json"))
print(len(a), "Einträge", collections.Counter(x["her"] for x in a), collections.Counter(x["kat"] for x in a))
g = [x for x in a if x["her"] == "steam"]
assert len(g) == 1 and g[0]["name"] == 'Pilzretter "Zwei"' and g[0]["benutzt"] == 1790000000 and g[0]["p"] >= 12 << 20, g
assert any(x["her"] == "macos" for x in a) and any(x["her"] == "brew" and x["text"] for x in a)
assert len({x["id"] for x in a}) == len(a), "doppelte Kennung"
P
PROBE_ZIEL="$PWD/pruefung" dist/Probe.app/Contents/MacOS/Inventarium & P=$!
( sleep 700; kill $P ) >/dev/null 2>&1 & W=$!
wait $P || true
pkill -P $W; kill $W 2>/dev/null || true
ls -la pruefung
[ -s pruefung/26.png ]
weg() { for x in "$@"; do [ ! -e "$x" ] || { echo "NOCH DA: $x"; F=1; }; done; }
da() { for x in "$@"; do [ -e "$x" ] || { echo "FEHLT: $x"; F=1; }; done; }
F=0
weg "$T" "$L/Application Support/Testling" "$L/Caches/de.beispiel.testling" "$L/Preferences/de.beispiel.testling.plist" "$L/LaunchAgents/de.beispiel.testling.plist" "$(brew --cellar)/hello" /Applications/Rectangle.app
weg "/Applications/Zwilling Eins.app" "/Applications/Zwilling Zwei.app" "$L/Caches/de.zwilling.Eins" "$L/Caches/de.zwilling.Zwei" "$(brew --cellar)/libogg" "$(brew --cellar)/libvorbis"
da "$L/Application Support/Zwilling Eins" "$L/Application Support/Zwilling Zwei"
weg "$L/Caches/com.verschwunden.altapp" "$L/Saved Application State/com.verschwunden.altapp.savedState" "$L/Preferences/com.verschwunden.altapp.plist" "$L/LaunchAgents/com.verschwunden.altapp.plist"
da "$L/Application Support/com.verschwunden.altapp" "$L/Application Support/Fotokiste" "$L/Caches/com.google.Irgendwas" "$L/Caches/com.google.Chrome.helper.test" "$L/Application Support/Firefox" "$L/Caches/com.apple.Irgendwas" "$L/Caches/Homebrew" "$S/steamapps/common/Pilzretter"
ls "$HOME/.Trash" > pruefung/papierkorb.txt 2>&1 || true
da "$HOME/.Trash/Testling.app"
python3 - <<'P'
import json
f = json.load(open("pruefung/funde.json"))
for x in f: print("FUND", "sicher " if x["sicher"] else "unsicher", "x" if x["an"] else "-", x["groesse"] // 1000, "KB", x["art"], x["pfad"].split("/Library/")[-1], "|", x["text"][:90])
n = {x["pfad"].split("/")[-1]: x for x in f}
assert n["com.verschwunden.altapp"] and all(x["sicher"] for x in f if "verschwunden" in x["pfad"])
assert not n["Fotokiste"]["sicher"] and not n["com.google.Irgendwas"]["an"] and not n["com.google.Irgendwas"]["sicher"]
for k in ["com.google.Chrome.helper.test", "Firefox", "com.apple.Irgendwas", "Homebrew"]: assert k not in n, k
P
# Update: eine alte 0.0.1 tauscht sich gegen die frisch gebaute App. Zuerst mit falscher Prüfsumme, das muss scheitern.
I=/Applications/Inventarium.app; V=$(cat mac/VERSION)
nummer() { /usr/libexec/PlistBuddy -c "Print CFBundleShortVersionString" "$I/Contents/Info.plist"; }
cp -R dist/Probe.app "$I"; /usr/libexec/PlistBuddy -c "Set CFBundleShortVersionString 0.0.1" "$I/Contents/Info.plist"; codesign --force --deep -s - "$I"
"$I/Contents/MacOS/Inventarium" --suchen
schein() { printf '[{"tag_name":"v9","assets":[{"name":"inventarium_9.9.9_all.deb"}]},{"body":"- **Probe**","assets":[{"name":"Inventarium-mac-%s.zip","browser_download_url":"file://%s","digest":"sha256:%s"}]}]' "$V" "$PWD/dist/Inventarium-mac-$V.zip" "$1" > dist/update.json; }
probe() { mkdir -p "$1"; PROBE_UPDATE="file://$PWD/dist/update.json" PROBE_ZIEL="$1" perl -e 'alarm 120; exec @ARGV' "$I/Contents/MacOS/Inventarium" || true; }
schein 0000000000000000000000000000000000000000000000000000000000000000; probe "$PWD/dist/falsch"; cp dist/falsch/2.png pruefung/update-falsch.png
[ "$(nummer)" = 0.0.1 ] || { echo "FALSCHE PRÜFSUMME ANGENOMMEN"; F=1; }
schein "$(shasum -a 256 "dist/Inventarium-mac-$V.zip" | cut -d" " -f1)"; probe "$PWD/dist/richtig"; cp dist/richtig/1.png pruefung/update-1.png; cp dist/richtig/2.png pruefung/update-2.png || true
sleep 4; echo "nach dem Update: $(nummer)"; [ "$(nummer)" = "$V" ] || F=1
codesign --verify --deep --strict "$I" || F=1
pgrep -fl "$I/Contents/MacOS/Inventarium" || { echo "NICHT NEU GESTARTET"; F=1; }
pkill -f "$I/Contents/MacOS/Inventarium" || true
[ $F = 0 ]
