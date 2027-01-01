# Inventarium

Programmübersicht und Aufräumer für Linux Mint, im Look alter Konsolen-Rollenspiele.

- **Scannen:** Mint-Pakete, Flatpak, Snap, Steam (alle Bibliotheken), Lutris, Heroic, Wine, AppImages, Web-Apps, von Hand Installiertes
- **Übersicht:** Kategorien, Größe, Version, Datum, Installationsort (Klick öffnet den Ordner)
- **Entfernen:** immer mit Vorschau; wahlweise nur das Programm, gründlich oder restlos
- **Spurensuche:** Überbleibsel längst entfernter Programme
- **Update** per Knopf oder aus einer .deb-Datei

## Installieren
`inventarium_VERSION_all.deb` doppelklicken, oder im Terminal:

    sudo apt install ./inventarium_1.0.0_all.deb

Läuft ab Linux Mint 21. Ausprobieren ohne Risiko: `inventarium --demo`

## Sicherheit
- Kernel, Treiber, Verschlüsselung, Oberfläche und Netzwerk sind gesperrt (`app/kern/schutz.py`).
- Entfernt wird nur genau das, was in der Vorschau stand. Der Root-Helfer prüft das noch einmal selbst.
- Einstellungen und Daten wandern in den Papierkorb. Direkt gelöscht werden nur Pakete, Cache und Steam-Spieldateien.
- Persönliche Daten (Profile, Spielstände) sind nie vorausgewählt, außer bei „Restlos“.

## Weiterbauen
| Was | Wo |
|---|---|
| Neue Programmquelle | Modul in `app/kern/quellen/`, in `__init__.py` eintragen |
| Ordnernamen für Rückstände | `BEKANNT` in `app/kern/reste.py` |
| Aussehen | `app/oberflaeche/stil.css` |
| Figur, Kristalle, Szenen | `app/oberflaeche/bild.js` |
| Bedienung | `app/oberflaeche/haupt.js` |

Testen: `python3 -m unittest discover -s tests` · Bauen: `bash paket/bauen.sh`

Neue Version: `NEUES.md` ergänzen, Nummer in `VERSION` erhöhen, hochladen. GitHub testet, baut und
veröffentlicht; alle installierten Apps melden dann „Update da!“.
