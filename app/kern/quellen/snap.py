"""Snap-Pakete – bei Mint ab Werk gesperrt, falls doch aktiviert."""
from ..modell import aenderung, befehl, desktop_datei, eintrag, groesse, kategorie, starter_dateien, text, vorhanden

NAME, TITEL = "snap", "Snap"


def scannen(bisher):
    if not vorhanden("snap"):
        return []
    starter = {}
    for pfad in starter_dateien("/var/lib/snapd/desktop/applications"):
        d = desktop_datei(pfad)
        if d:
            starter.setdefault(d["_id"].split("_")[0], d)
    ergebnis = []
    for zeile in befehl(["snap", "list"])[1].splitlines()[1:]:
        t = zeile.split()
        if len(t) < 6 or t[5] in ("base", "core", "snapd") or t[0].startswith(("gtk-common", "gnome-")):
            continue
        d = starter.get(t[0], {"_id": t[0]})
        ergebnis.append(eintrag(
            f"snap:{t[0]}", text(d, "Name") or t[0], NAME, kategorie=kategorie(d), version=t[1],
            groesse=groesse(f"/var/lib/snapd/snaps/{t[0]}_{t[2]}.snap"), beschreibung=text(d, "Comment"),
            datum=aenderung(f"/var/lib/snapd/snaps/{t[0]}_{t[2]}.snap"), icon=d.get("Icon", ""),
            orte=[{"art": "Programmordner", "pfad": f"/snap/{t[0]}"}], namen=[t[0]], daten={"snap": t[0]}))
    return ergebnis
