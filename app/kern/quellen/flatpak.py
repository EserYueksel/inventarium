"""Flatpak-Programme (systemweit und nur für den Benutzer)."""
import os
import re

from ..modell import DATEN, HEIM, aenderung, befehl, desktop_datei, eintrag, kategorie, namen_aus, text, vorhanden

NAME, TITEL = "flatpak", "Flatpak"
_EINHEIT = {"bytes": 1, "b": 1, "kb": 1e3, "mb": 1e6, "gb": 1e9, "tb": 1e12,
            "kib": 1024, "mib": 1024 ** 2, "gib": 1024 ** 3}


def bytes_aus(t):
    m = re.match(r"([\d.,]+)\s*([A-Za-z]+)", t.replace("\xa0", " ").replace("\u202f", " ").strip())
    if not m:
        return 0
    return int(float(m.group(1).replace(",", ".")) * _EINHEIT.get(m.group(2).lower(), 1))


def scannen(bisher):
    if not vorhanden("flatpak"):
        return []
    spalten = ["application", "name", "version", "size", "installation", "branch", "description"]
    _, aus, _ = befehl(["flatpak", "list", "--app", "--columns=" + ",".join(spalten)])
    ergebnis = []
    for zeile in aus.splitlines():
        t = (zeile.split("\t") + [""] * len(spalten))[:len(spalten)]
        app, name, version, gr, inst, zweig, text_en = t
        if app.count(".") < 2 or inst not in ("system", "user"):
            continue
        basis = "/var/lib/flatpak" if inst == "system" else f"{DATEN}/flatpak"
        starter = f"{basis}/exports/share/applications/{app}.desktop"
        d = desktop_datei(starter) or {"_id": app}
        symbol = ""
        for g in ("64x64", "128x128", "48x48", "256x256", "512x512", "scalable"):
            for endung in ("png", "svg"):
                k = f"{basis}/exports/share/icons/hicolor/{g}/apps/{app}.{endung}"
                symbol = symbol or (k if os.path.exists(k) else "")
        orte = [{"art": "Programmordner", "pfad": f"{basis}/app/{app}"}]
        if os.path.isdir(f"{HEIM}/.var/app/{app}"):
            orte.append({"art": "Eigene Daten", "pfad": f"{HEIM}/.var/app/{app}"})
        ergebnis.append(eintrag(
            f"flatpak:{inst}:{app}//{zweig}", text(d, "Name") or name or app, NAME, kategorie=kategorie(d),
            version=version or zweig, groesse=bytes_aus(gr), beschreibung=text(d, "Comment") or text_en,
            datum=aenderung(f"{basis}/app/{app}"), orte=orte, icon=symbol or d.get("Icon", ""),
            namen=namen_aus(d), daten={"app": app, "zweig": zweig, "installation": inst}))
    return ergebnis


def installiert():
    return {z.strip() for z in befehl(["flatpak", "list", "--columns=application"])[1].splitlines() if z.strip()}


def laufend():
    return set(befehl(["flatpak", "ps", "--columns=application"])[1].split()) if vorhanden("flatpak") else set()
