"""Steam-Spiele aus allen Bibliotheken (auch auf anderen Platten)."""
import glob
import os
import re

from ..modell import DATEN, HEIM, eintrag, groesse, schreibtisch

NAME, TITEL = "steam", "Steam-Spiele"
_LAUFZEIT = re.compile(r"^(Proton( |$)|Steam Linux Runtime|Steamworks Common|SteamVR$)")


def vdf(inhalt):
    """Kleiner Leser für Valves Textformat: verschachtelte dicts."""
    wurzel = {}
    stapel, schluessel = [wurzel], None
    for m in re.finditer(r'"((?:[^"\\]|\\.)*)"|([{}])', inhalt):
        if m.group(2) == "{":
            neu = {}
            stapel[-1][schluessel or ""] = neu
            stapel.append(neu)
            schluessel = None
        elif m.group(2) == "}":
            if len(stapel) > 1:
                stapel.pop()
            schluessel = None
        else:
            wert = m.group(1).replace('\\"', '"').replace("\\\\", "\\")
            if schluessel is None:
                schluessel = wert
            else:
                stapel[-1][schluessel] = wert
                schluessel = None
    return wurzel


def lesen(pfad):
    try:
        with open(pfad, encoding="utf-8", errors="replace") as f:
            return vdf(f.read())
    except OSError:
        return {}


def wurzeln():
    """Steam-Installationen (normal und Flatpak), jede nur einmal."""
    gesehen = []
    for k in (f"{HEIM}/.local/share/Steam", f"{HEIM}/.steam/steam", f"{HEIM}/.steam/debian-installation",
              f"{DATEN}/Steam", f"{HEIM}/.var/app/com.valvesoftware.Steam/.local/share/Steam",
              f"{HEIM}/.var/app/com.valvesoftware.Steam/data/Steam"):
        echt = os.path.realpath(k)
        if os.path.isdir(f"{echt}/steamapps") and echt not in gesehen:
            gesehen.append(echt)
    return gesehen


def bibliotheken():
    """Alle steamapps-Ordner."""
    ordner = []
    for w in wurzeln():
        pfade = [w]
        liste = lesen(f"{w}/steamapps/libraryfolders.vdf").get("libraryfolders", {})
        for b in liste.values():
            pfade.append(b.get("path", "") if isinstance(b, dict) else str(b))
        for p in pfade:
            s = os.path.realpath(f"{p}/steamapps") if p.startswith("/") else ""
            if s and os.path.isdir(s) and s not in ordner:
                ordner.append(s)
    return ordner


def _symbol(nummer):
    for w in wurzeln():
        c = f"{w}/appcache/librarycache"
        if os.path.exists(f"{c}/{nummer}_icon.jpg"):
            return f"{c}/{nummer}_icon.jpg"
        for p in glob.glob(f"{c}/{nummer}/*.jpg"):
            if re.fullmatch(r"[0-9a-f]{40}\.jpg", os.path.basename(p)):
                return p
    return "steam"


def scannen(bisher):
    ergebnis = []
    for bib in bibliotheken():
        for datei in sorted(glob.glob(f"{bib}/appmanifest_*.acf")):
            a = lesen(datei).get("AppState", {})
            nummer, ordner = str(a.get("appid", "")), str(a.get("installdir", ""))
            if not nummer.isdigit() or not ordner or "/" in ordner or ordner in (".", ".."):
                continue
            pfad = f"{bib}/common/{ordner}"
            laufzeit = bool(_LAUFZEIT.match(a.get("name", "")))
            orte = [{"art": "Spielordner", "pfad": pfad}] if os.path.isdir(pfad) else []
            if os.path.isdir(f"{bib}/compatdata/{nummer}"):
                orte.append({"art": "Proton-Ordner", "pfad": f"{bib}/compatdata/{nummer}"})
            ergebnis.append(eintrag(
                f"steam:{nummer}:{bib}", a.get("name") or ordner, NAME,
                kategorie="system" if laufzeit else "spiele", version="Build " + str(a.get("buildid", "?")),
                groesse=int(a.get("SizeOnDisk") or 0) or groesse(pfad),
                beschreibung="Hilfspaket, mit dem Steam Spiele startet" if laufzeit else "Spiel aus deiner Steam-Bibliothek",
                datum=int(a.get("LastUpdated") or 0), orte=orte + [{"art": "Steam-Eintrag", "pfad": datei}],
                icon=_symbol(nummer), namen=[],
                daten={"nummer": nummer, "bib": bib, "ordner": pfad, "manifest": datei, "laufzeit": laufzeit}))
    return ergebnis


def reste(e):
    """(Pfad, Art, Text) rund um ein Steam-Spiel."""
    n, bib = e["daten"]["nummer"], e["daten"]["bib"]
    yield f"{bib}/shadercache/{n}", "cache", "Grafik-Zwischenspeicher"
    yield f"{bib}/downloading/{n}", "cache", "Angefangene Downloads"
    yield f"{bib}/workshop/content/{n}", "cache", "Workshop-Inhalte"
    yield f"{bib}/workshop/appworkshop_{n}.acf", "cache", "Workshop-Liste"
    yield f"{bib}/compatdata/{n}", "daten", "Proton-Ordner – enthält oft Spielstände"
    for w in wurzeln():
        for p in glob.glob(f"{w}/userdata/*/{n}"):
            yield p, "daten", "Steam-Spielstände und Einstellungen"
    for ordner in (f"{DATEN}/applications", schreibtisch()):
        for p in glob.glob(f"{glob.escape(ordner)}/*.desktop"):
            try:
                with open(p, encoding="utf-8", errors="replace") as f:
                    if re.search(rf"steam://rungameid/{n}\b", f.read()):
                        yield p, "starter", "Verknüpfung"
            except OSError:
                pass


def laeuft():
    for p in glob.glob("/proc/[0-9]*/comm"):
        try:
            with open(p) as f:
                if f.read().strip() in ("steam", "steamwebhelper"):
                    return True
        except OSError:
            pass
    return False
