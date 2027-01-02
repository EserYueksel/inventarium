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
( sleep 420; kill $P ) >/dev/null 2>&1 & W=$!
wait $P || true
pkill -P $W; kill $W 2>/dev/null || true
ls -la pruefung
[ -s pruefung/10.png ]
