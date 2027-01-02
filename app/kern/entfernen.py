"""Vorschau und Durchführung beim Entfernen. Reihenfolge immer:
erst das Programm, und nur wenn das geklappt hat, seine Rückstände."""
import glob
import json
import os
import subprocess
import time
import uuid

from . import chronik
from .modell import groesse, vorhanden
from .pfade import darf_weg, in_papierkorb, loeschen
from .quellen import apt, flatpak, steam
from .reste import suchen

HELFER = os.environ.get("INVENTARIUM_HELFER") or next(
    (p for p in ("/usr/lib/inventarium/helfer",) if os.path.exists(p)),
    os.path.join(os.path.dirname(__file__), "../../paket/helfer"))


class Abgebrochen(Exception):
    pass


def als_root(auftrag, melden):
    """Startet den Root-Helfer über die normale Passwort-Abfrage von Mint."""
    p = subprocess.Popen(["pkexec", os.path.abspath(HELFER)], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                         stderr=subprocess.STDOUT, text=True, errors="replace")
    try:
        p.stdin.write(json.dumps(auftrag))
        p.stdin.close()
    except BrokenPipeError:
        pass
    zeilen = []
    for z in p.stdout:
        z = z.rstrip()
        if z:
            zeilen.append(z)
            melden(z)
    code = p.wait()
    if code in (126, 127):
        raise Abgebrochen("Ohne Passwort wurde nichts verändert.")
    if code != 0:
        fehler = [z[7:] for z in zeilen if z.startswith("FEHLER ")]
        raise RuntimeError(fehler[-1] if fehler else (zeilen[-1] if zeilen else "Unbekannter Fehler"))


def _befehl(args, melden, env=None):
    p = subprocess.Popen(args, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                         text=True, errors="replace", env=dict(os.environ, **(env or {})))
    letzte = ""
    for z in p.stdout:
        if z.strip():
            letzte = z.strip()
            melden(letzte)
    if p.wait() != 0:
        raise RuntimeError(letzte or f"{args[0]} meldet einen Fehler")


def laeuft(e):
    """Läuft das Programm gerade?"""
    if e["quelle"] == "flatpak":
        return e["daten"]["app"] in flatpak.laufend()
    ziele = [os.path.realpath(p) for p in (e["daten"].get("programm"), e["daten"].get("datei")) if p]
    ordner = [os.path.realpath(o["pfad"]) + "/" for o in e["orte"]
              if o["art"] in ("Programmordner", "Spielordner")]
    for p in glob.glob("/proc/[0-9]*/exe"):
        try:
            exe = os.readlink(p)
        except OSError:
            continue
        if exe in ziele or any(exe.startswith(o) for o in ordner):
            return True
    return False


def planen(e, alle):
    """Vollständige Vorschau. Ändert nichts."""
    p = {"id": uuid.uuid4().hex, "name": e["name"], "eintrag": e["id"], "quelle": e["quelle"], "icon": e.get("icon", ""),
         "sperre": "", "hinweise": [], "pakete": [], "programm": [], "reste": [], "auch": [],
         "laeuft": laeuft(e), "launcher": e["launcher"], "_apt": None}
    d, q = e["daten"], e["quelle"]
    if e["schutz"]:
        p["sperre"] = e["schutz"] + ". Inventarium lässt es deshalb in Ruhe."
        return p
    if e["launcher"]:
        p["hinweise"].append(f"{e['launcher']} führt über dieses Spiel selbst Buch. "
                             f"Entferne es bitte dort, sonst zeigt {e['launcher']} es weiter an.")
        return p
    if q == "apt":
        a = apt.plan([d["paket"]])
        p["sperre"], p["pakete"] = a["sperre"], a["pakete"]
        p["hinweise"] += a["hinweise"]
        p["_apt"] = a
        weg = {x["name"] for x in a["pakete"]}
        p["auch"] = [x["name"] for x in alle if x["quelle"] == "apt" and x["id"] != e["id"]
                     and x["daten"]["paket"] in weg]
        if d["paket"].startswith("steam"):
            p["hinweise"].append("Deine Steam-Spiele bleiben auf der Platte. Entferne sie vorher hier einzeln, "
                                 "wenn du den Platz brauchst.")
    elif q == "steam":
        if steam.laeuft():
            p["sperre"] = "Steam läuft noch. Beende es bitte ganz (Steam → Beenden) und versuche es dann erneut."
        if d["laufzeit"]:
            p["hinweise"].append("Spiele brauchen dieses Hilfspaket. Steam lädt es bei Bedarf neu herunter.")
        p["programm"] = [x for x in (d["ordner"], d["manifest"]) if os.path.lexists(x)]
    elif q == "appimage":
        p["programm"] = [d["datei"]] + d["starter"]
    elif q in ("eigene", "webapp"):
        p["programm"] = list(d["starter"]) + ([d["ordner"]] if d.get("ordner") else [])
        if not d.get("ordner") and q == "eigene":
            prog = d.get("programm", "")
            p["hinweise"].append("Entfernt wird der Menüeintrag. Das Programm selbst "
                                 + (f"({prog}) " if prog else "") + "liegt in einem gemeinsamen Ordner und bleibt.")
    elif q == "flatpak":
        p["programm"] = [o["pfad"] for o in e["orte"] if o["art"] == "Programmordner"]
    elif q == "snap":
        p["programm"] = [e["orte"][0]["pfad"]]
    elif q == "wine":
        if not vorhanden("wine"):
            p["sperre"] = "Wine ist nicht installiert, deshalb lässt sich das Windows-Programm nicht abmelden."
        p["hinweise"].append("Es öffnet sich das Deinstallationsfenster des Windows-Programms.")
        p["programm"] = [d["ordner"]] if d["ordner"] else []
    if not p["sperre"]:
        p["reste"] = suchen(e, alle)
    p["programm"] = [{"pfad": x, "groesse": e["groesse"] if q in ("flatpak", "snap") else groesse(x)}
                     for x in dict.fromkeys(p["programm"])]
    return p


def _braucht_root(pfad):
    return pfad.startswith(("/opt/", "/usr/local/"))


def _pfad_weg(pfad, endgueltig, bibs=()):
    if not os.path.lexists(pfad):
        return
    if not darf_weg(pfad, bibs):
        raise RuntimeError("Dieser Ordner ist geschützt")
    loeschen(pfad) if endgueltig else in_papierkorb(pfad)


def reste_weg(liste, endgueltig, melden, bibs=()):
    """Entfernt Rückstände. Zwischenspeicher immer direkt, der Rest in den Papierkorb."""
    befreit, fehler, papierkorb = 0, [], 0
    for r in liste:
        melden("Räume auf: " + r["pfad"])
        direkt = endgueltig or r["art"] == "cache"
        g = groesse(r["pfad"])
        try:
            _pfad_weg(r["pfad"], direkt, bibs)
            befreit += g
            papierkorb += 0 if direkt else g
        except Exception as f:      # noqa: BLE001 – auch GLib-Fehler; einer darf die anderen nicht stoppen
            fehler.append(f"{r['pfad']}: {getattr(f, 'message', None) or f}")
    return befreit, papierkorb, fehler


def planen_viele(liste, alle, einzeln=planen, apt_plan=apt.plan):
    """Eine gemeinsame Vorschau. apt-Pakete werden zusammen durchgerechnet, denn nur das
    ergibt dieselbe Liste wie später beim Entfernen in einem Durchgang."""
    teile, aus = [], []
    for e in liste:
        p = einzeln(e, alle)
        if p["sperre"] or p["launcher"]:
            aus.append({"name": e["name"], "grund": p["sperre"] or p["hinweise"][0]})
        else:
            teile.append(p)
    p = {"id": uuid.uuid4().hex, "teile": teile, "ausgelassen": aus, "pakete": [], "auch": [], "hinweise": [], "_apt": None}
    pakete = {e["id"]: e["daten"]["paket"] for e in liste if e["quelle"] == "apt" and any(t["eintrag"] == e["id"] for t in teile)}
    if pakete:
        a = apt_plan(list(pakete.values()))
        if a["sperre"]:
            # Einzeln ginge jedes, zusammen nicht: dann lieber keins davon
            aus += [{"name": t["name"], "grund": a["sperre"]} for t in teile if t["eintrag"] in pakete]
            p["teile"] = teile = [t for t in teile if t["eintrag"] not in pakete]
        else:
            p["_apt"], p["pakete"] = a, a["pakete"]
            p["hinweise"] += a["hinweise"]
            weg, gewaehlt = {x["name"] for x in a["pakete"]}, {e["id"] for e in liste}
            p["auch"] = [x["name"] for x in alle if x["quelle"] == "apt" and x["id"] not in gewaehlt and x["daten"].get("paket") in weg]
            for t in teile:
                if t["eintrag"] in pakete:
                    t["pakete"] = [x for x in a["pakete"] if x["name"] == pakete[t["eintrag"]]]
                    t["hinweise"] = []
    for t in teile:
        p["hinweise"] += [f"{t['name']}: {h}" for h in t["hinweise"]]
    # Derselbe Ordner soll nicht bei zwei Programmen stehen
    gesehen = set()
    for t in teile:
        t["reste"] = [r for r in t["reste"] if not (r["pfad"] in gesehen or gesehen.add(r["pfad"]))]
    return p


def ausfuehren_viele(p, eintraege, auswahl, endgueltig, melden):
    """Erst alle Pakete in einem Durchgang, dann eins nach dem anderen. Scheitert eins, geht es mit den übrigen weiter."""
    erg = {"befreit": 0, "papierkorb": 0, "fehler": [], "weg": []}
    teile = list(p["teile"])
    if p["_apt"]:
        try:
            als_root({"aktion": "pakete", "entfernen": [x["name"] for x in p["pakete"]],
                      "neu": p["_apt"]["neu"], "manuell": p["_apt"]["manuell"]}, melden)
            lose = [x for x in p["pakete"] if not any(x in t["pakete"] for t in teile)]
            if lose:
                frei = sum(x["groesse"] for x in lose)
                erg["befreit"] += frei
                chronik.schreiben({"zeit": int(time.time()), "name": "Nicht mehr gebrauchte Bausteine", "quelle": "apt", "befreit": frei,
                                   "papierkorb": 0, "pakete": [x["name"] for x in lose], "pfade": [], "fehler": []})
        except RuntimeError as f:
            erg["fehler"].append(f"Pakete: {f}")
            teile = [t for t in teile if t["quelle"] != "apt"]
    for t in teile:
        try:
            r = ausfuehren(t, eintraege[t["eintrag"]], auswahl.get(t["eintrag"], []), endgueltig, melden, schon_weg=t["quelle"] == "apt")
        except Abgebrochen:
            erg["fehler"].append(f"{t['name']}: ohne Passwort nicht entfernt")
            continue
        except Exception as f:      # noqa: BLE001 – einer darf die anderen nicht stoppen
            erg["fehler"].append(f"{t['name']}: {getattr(f, 'message', None) or f}")
            continue
        erg["befreit"] += r["befreit"]
        erg["papierkorb"] += r["papierkorb"]
        erg["fehler"] += r["fehler"]
        erg["weg"].append(t["eintrag"])
    return erg


def ausfuehren(p, e, auswahl, endgueltig, melden, schon_weg=False):
    """Führt einen Plan aus. auswahl = Nummern der angekreuzten Rückstände.
    schon_weg: Die Pakete hat ausfuehren_viele bereits entfernt."""
    if p["sperre"] or p["launcher"]:
        raise RuntimeError(p["sperre"] or "Bitte im Launcher entfernen")
    q, d = e["quelle"], e["daten"]
    bibs = steam.bibliotheken() if q == "steam" else ()
    reste = [r for i, r in enumerate(p["reste"]) if i in set(auswahl)]
    befreit = papierkorb = 0
    fehler = []
    if q == "apt":
        if not schon_weg:
            als_root({"aktion": "pakete", "entfernen": [x["name"] for x in p["pakete"]],
                      "neu": p["_apt"]["neu"], "manuell": p["_apt"]["manuell"]}, melden)
        befreit += sum(x["groesse"] for x in p["pakete"])
    elif q == "flatpak":
        _befehl(["flatpak", "uninstall", "--" + d["installation"], "--app", "-y", "--noninteractive",
                 f"{d['app']}//{d['zweig']}"], melden)
        befreit += e["groesse"]
    elif q == "snap":
        _befehl(["snap", "remove", "--purge", d["snap"]], melden)
        befreit += e["groesse"]
    elif q == "wine":
        _befehl(["wine", "uninstaller", "--remove", d["schluessel"]], melden, {"WINEPREFIX": d["prefix"]})
        befreit += e["groesse"]
        if d["ordner"] and os.path.isdir(d["ordner"]):
            reste.append({"pfad": d["ordner"], "art": "daten"})
    else:
        if q == "steam" and steam.laeuft():
            raise RuntimeError("Steam läuft noch. Bitte zuerst beenden.")
        # Spieldateien lassen sich neu laden: direkt löschen. Alles andere erst in den Papierkorb.
        direkt = endgueltig or q == "steam"
        root = [x["pfad"] for x in p["programm"] if _braucht_root(x["pfad"])]
        if root:
            als_root({"aktion": "ordner", "pfade": root}, melden)
        for x in p["programm"]:
            if x["pfad"] not in root:
                melden("Entferne: " + x["pfad"])
                _pfad_weg(x["pfad"], direkt, bibs)
                papierkorb += 0 if direkt else x["groesse"]
            befreit += x["groesse"]
    b, k, f = reste_weg(reste, endgueltig, melden, bibs)
    befreit, papierkorb, fehler = befreit + b, papierkorb + k, fehler + f
    chronik.schreiben({"zeit": int(time.time()), "name": e["name"], "quelle": q, "befreit": befreit,
                       "papierkorb": papierkorb, "pakete": [x["name"] for x in p["pakete"]],
                       "pfade": [x["pfad"] for x in p["programm"]] + [r["pfad"] for r in reste], "fehler": fehler})
    return {"befreit": befreit, "papierkorb": papierkorb, "fehler": fehler}
