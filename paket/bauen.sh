#!/bin/bash
# Baut das Installationspaket: dist/inventarium_VERSION_all.deb
set -euo pipefail
cd "$(dirname "$0")/.."
V=$(cat VERSION)
B=$(mktemp -d)
trap 'rm -rf "$B"' EXIT
install -d "$B/DEBIAN" "$B/usr/bin" "$B/usr/lib/inventarium" "$B/usr/share/inventarium" \
  "$B/usr/share/applications" "$B/usr/share/polkit-1/actions" \
  "$B/usr/share/icons/hicolor/scalable/apps" "$B/usr/share/doc/inventarium"
cp -r app/. "$B/usr/share/inventarium/"
find "$B" -name __pycache__ -prune -exec rm -rf {} +
cp VERSION "$B/usr/share/inventarium/VERSION"
install -m755 paket/helfer "$B/usr/lib/inventarium/helfer"
install -m644 paket/inventarium.desktop "$B/usr/share/applications/"
install -m644 paket/io.github.eseryueksel.inventarium.policy "$B/usr/share/polkit-1/actions/"
python3 paket/symbol.py > "$B/usr/share/icons/hicolor/scalable/apps/inventarium.svg"
install -m644 LICENSE "$B/usr/share/doc/inventarium/copyright"
printf '#!/bin/sh\nexec /usr/bin/python3 /usr/share/inventarium/inventarium.py "$@"\n' > "$B/usr/bin/inventarium"
cat > "$B/DEBIAN/control" <<C
Package: inventarium
Version: $V
Architecture: all
Maintainer: Eser Yüksel <117454427+EserYueksel@users.noreply.github.com>
Section: admin
Priority: optional
Installed-Size: $(du -sk "$B/usr" | cut -f1)
Depends: python3 (>= 3.10), python3-gi, gir1.2-gtk-3.0, gir1.2-gdkpixbuf-2.0, gir1.2-webkit2-4.1, pkexec | policykit-1, libglib2.0-bin, xdg-utils
Recommends: gstreamer1.0-plugins-base, gstreamer1.0-plugins-good
Homepage: https://github.com/EserYueksel/inventarium
Description: Programmübersicht und Aufräumer für Linux Mint
 Zeigt alle installierten Programme und Spiele nach Kategorien, wo sie
 liegen und wie groß sie sind, und entfernt sie samt Rückständen.
C
find "$B" -type d -exec chmod 755 {} +
find "$B/usr" -type f -exec chmod 644 {} +
chmod 755 "$B/usr/bin/inventarium" "$B/usr/lib/inventarium/helfer" "$B/usr/share/inventarium/inventarium.py"
mkdir -p dist
dpkg-deb --root-owner-group -Zxz --build "$B" "dist/inventarium_${V}_all.deb"
