"""AppImage-Dateien: Programme, die aus einer einzigen Datei bestehen."""
import os
import re

from ..modell import (DATEN, HEIM, aenderung, desktop_datei, eintrag, exec_teile, kategorie,
                      namen_aus, schreibtisch, starter_dateien, text)

NAME, TITEL = "appimage", "AppImages"


def _suchen():
    orte = [HEIM, schreibtisch(), f"{HEIM}/.local/bin", "/opt"]
    orte += [f"{HEIM}/{n}" for n in ("Applications", "Anwendungen", "Programme", "Apps", "AppImages", "AppImage",
                                     "bin", "Downloads", "Spiele", "Games", "Dokumente", "Documents")]
    gesehen = set()
    for basis in dict.fromkeys(orte):
        tiefe = 0 if basis in (HEIM, f"{HEIM}/.local/bin") else 2
        for wurzel, unter, dateien in os.walk(basis):
            if wurzel[len(basis):].count("/") >= tiefe:
                unter[:] = []
            unter[:] = [u for u in unter if not u.startswith(".") and u != "node_modules"]
            for x in dateien:
                p = os.path.join(wurzel, x)
                if x.lower().endswith(".appimage") and os.path.realpath(p) not in gesehen:
                    gesehen.add(os.path.realpath(p))
                    yield p


def schoener_name(datei):
    n = re.sub(r"\.appimage$", "", os.path.basename(datei), flags=re.I)
    n = re.sub(r"[-_. ]?(x86[-_]64|amd64|x64|linux|aarch64|arm64)(?![a-z])", "", n, flags=re.I)
    version = re.search(r"[-_ ]v?(\d+(?:\.\d+)+[\w.]*)", n)
    if version:
        n = n.replace(version.group(0), "")
    return n.strip("-_. ") or os.path.basename(datei), version.group(1) if version else ""


def scannen(bisher):
    starter = []
    for p in starter_dateien(f"{DATEN}/applications"):
        d = desktop_datei(p)
        if d:
            starter.append((d, exec_teile(d)))
    ergebnis = []
    for pfad in _suchen():
        name, version = schoener_name(pfad)
        eigene = [d for d, teile in starter if pfad in teile or os.path.realpath(pfad) in teile]
        d = eigene[0] if eigene else {"_id": name}
        ergebnis.append(eintrag(
            f"appimage:{pfad}", text(d, "Name") or name, NAME, kategorie=kategorie(d), version=version,
            groesse=os.path.getsize(pfad), datum=aenderung(pfad),
            beschreibung=text(d, "Comment") or "Programm aus einer einzelnen Datei",
            icon=d.get("Icon", "") or "application-x-executable",
            orte=[{"art": "Programm", "pfad": pfad}] + [{"art": "Starter", "pfad": x["_pfad"]} for x in eigene],
            namen=namen_aus(d, name),
            daten={"datei": pfad, "starter": [x["_pfad"] for x in eigene], "programm": pfad}))
    return ergebnis
