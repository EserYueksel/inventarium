"""Spiele aus Lutris und Heroic (Epic, GOG). Entfernt werden sie im jeweiligen Launcher,
weil nur der seine eigene Datenbank sauber mitpflegt."""
import glob
import json
import os
import sqlite3

from ..modell import DATEN, HEIM, KONFIG, aenderung, eintrag, groesse

NAME, TITEL = "launcher", "Lutris und Heroic"


def _json(pfad):
    try:
        with open(pfad, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def _spiel(id, name, ordner, launcher, version="", gr=0, symbol=""):
    return eintrag(id, name, NAME, kategorie="spiele", version=str(version or ""),
                   groesse=gr or groesse(ordner), beschreibung=f"Spiel, verwaltet von {launcher}",
                   datum=aenderung(ordner), orte=[{"art": "Spielordner", "pfad": ordner}],
                   icon=symbol or launcher.lower(), launcher=launcher)


def scannen(bisher):
    ergebnis = []
    for db in (f"{DATEN}/lutris/pga.db", f"{HEIM}/.var/app/net.lutris.Lutris/data/lutris/pga.db"):
        if not os.path.exists(db):
            continue
        try:
            v = sqlite3.connect(f"file:{db}?mode=ro", uri=True, timeout=3)
            zeilen = v.execute("SELECT id, name, slug, directory, runner FROM games WHERE installed = 1").fetchall()
            v.close()
        except sqlite3.Error:
            continue
        for nr, name, slug, ordner, runner in zeilen:
            if runner == "steam" or not ordner or not os.path.isdir(ordner):
                continue
            bild = f"{DATEN}/icons/hicolor/128x128/apps/lutris_{slug}.png"
            ergebnis.append(_spiel(f"lutris:{nr}", name or slug, ordner, "Lutris",
                                   symbol=bild if os.path.exists(bild) else ""))
    for h in (f"{KONFIG}/heroic", f"{HEIM}/.var/app/com.heroicgameslauncher.hgl/config/heroic"):
        epic = _json(f"{h}/legendaryConfig/legendary/installed.json")
        for nr, s in (epic.items() if isinstance(epic, dict) else []):
            if isinstance(s, dict) and os.path.isdir(s.get("install_path") or ""):
                ergebnis.append(_spiel(f"epic:{nr}", s.get("title") or nr, s["install_path"], "Heroic",
                                       s.get("version"), int(s.get("install_size") or 0)))
        gog = _json(f"{h}/gog_store/installed.json")
        for s in (gog.get("installed", []) if isinstance(gog, dict) else []):
            if isinstance(s, dict) and os.path.isdir(s.get("install_path") or ""):
                ergebnis.append(_spiel(f"gog:{s.get('appName')}", os.path.basename(s["install_path"].rstrip("/")),
                                       s["install_path"], "Heroic", s.get("version")))
    return ergebnis
