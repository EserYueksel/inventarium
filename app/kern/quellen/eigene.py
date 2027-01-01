"""Alles, was an der Paketverwaltung vorbei installiert wurde:
von Hand entpackte Programme, selbst gebaute Apps, Web-Apps, Ordner in /opt."""
import os
import re

from ..modell import (DATEN, HEIM, aenderung, desktop_datei, eintrag, exec_teile, groesse, kategorie,
                      namen_aus, programm, sichtbar, starter_dateien, text)
from ..pfade import darf_weg
from . import apt

NAME, TITEL = "eigene", "Von Hand installiert"
SYSTEM = "/usr/share/applications"


def programmordner(prog):
    """Der Ordner, der zu genau einem Programm gehört – oder '' im Zweifel."""
    echt = os.path.realpath(prog) if prog else ""
    m = re.match(r"^(/opt/[^/]+)/", echt)
    if m:
        return m.group(1)
    if not echt.startswith(HEIM + "/"):
        return ""
    ordner = os.path.dirname(echt)
    while os.path.basename(ordner).lower() in ("bin", "linux", "x64", "build", "dist", "target", "release"):
        ordner = os.path.dirname(ordner)
    # Sammelordner wie ~/bin oder ~/Spiele nie anbieten
    return ordner if darf_weg(ordner) and os.path.dirname(ordner) != HEIM + "/.local" else ""


def _webapp(d):
    return d["_id"].startswith("webapp-") or "X-WebApp-URL" in d or "--app=" in d.get("Exec", "")


def scannen(bisher):
    bekannt = {p for e in bisher for p in e["daten"].get("starter", [])}
    bekannte_ordner = {o["pfad"] for e in bisher for o in e["orte"]}
    paket_ids = {os.path.basename(p) for p in apt.besitzer(SYSTEM + "/*.desktop")}
    ergebnis, kaputt = [], []

    for basis in (f"{DATEN}/applications", "/usr/local/share/applications", SYSTEM):
        for pfad in starter_dateien(basis):
            # Gleicher Dateiname wie ein Paket = nur eine Menü-Anpassung dieses Pakets
            if pfad in bekannt or os.path.basename(pfad) in paket_ids:
                continue
            d = desktop_datei(pfad)
            if not d or not sichtbar(d):
                continue
            zeile = d["Exec"]
            if (re.search(r"steam://|lutris:|heroic://|flatpak run|snap run|waydroid", zeile)
                    or "/applications/wine/" in pfad or d["_id"].startswith("wine-")):
                continue
            prog = programm(d)
            web = _webapp(d)
            if not prog and not web:
                continue      # Starter ohne Programm: darum kümmert sich die Spurensuche
            ordner = "" if web else programmordner(prog)
            if prog.startswith("/usr/") and not prog.startswith("/usr/local/") and not web:
                ordner = ""
            orte = [{"art": "Programm", "pfad": prog}] if prog else []
            if ordner:
                orte.append({"art": "Programmordner", "pfad": ordner})
            reste = []
            if web:
                kern = d["_id"][len("webapp-"):] if d["_id"].startswith("webapp-") else d["_id"]
                reste = [f"{DATEN}/ice/{a}/{kern}" for a in ("profiles", "firefox", "epiphany", "falkon")]
            ergebnis.append(eintrag(
                f"eigene:{pfad}", text(d, "Name") or d["_id"], "webapp" if web else NAME, kategorie=kategorie(d),
                version=d.get("Version", "") if not re.match(r"^1\.\d$", d.get("Version", "")) else "",
                groesse=groesse(ordner) if ordner else (0 if web else groesse(os.path.realpath(prog))),
                beschreibung=text(d, "Comment") or ("Web-App" if web else "Von Hand eingerichtetes Programm"),
                datum=aenderung(pfad), orte=orte + [{"art": "Starter", "pfad": pfad}], icon=d.get("Icon", ""),
                namen=[] if web else namen_aus(d),
                daten={"starter": [pfad], "ordner": ordner, "profile": reste, "programm": prog}))
            bekannte_ordner.add(ordner)

    # Ordner in /opt, die zu keinem Paket und keinem Starter gehören
    try:
        opt = sorted(os.listdir("/opt"))
    except OSError:
        opt = []
    gehoert = apt.besitzer("/opt/*")
    for name in opt:
        pfad = f"/opt/{name}"
        if not os.path.isdir(pfad) or os.path.islink(pfad) or any(
                p == pfad or p.startswith(pfad + "/") for p in list(gehoert) + list(bekannte_ordner)):
            continue
        ergebnis.append(eintrag(
            f"opt:{pfad}", name, NAME, kategorie="sonstiges", groesse=groesse(pfad), datum=aenderung(pfad),
            beschreibung="Ordner in /opt ohne Menüeintrag", orte=[{"art": "Programmordner", "pfad": pfad}],
            icon="folder", namen=[name], daten={"starter": [], "ordner": pfad, "profile": [], "programm": ""}))
    return ergebnis


def kaputte_starter():
    """Menüeinträge, deren Programm es nicht mehr gibt."""
    for pfad in starter_dateien(f"{DATEN}/applications"):
        d = desktop_datei(pfad)
        if not d or d.get("Type", "Application") != "Application" or not exec_teile(d):
            continue
        teile = exec_teile(d)
        if teile[0].startswith("/") and not os.path.exists(teile[0]):
            # Liegt das Programm auf einer gerade nicht eingehängten Platte? Dann Finger weg.
            if re.match(r"^/(media|mnt|run/media)/", teile[0]):
                continue
            yield pfad, text(d, "Name") or d["_id"]
