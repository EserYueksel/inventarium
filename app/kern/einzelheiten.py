"""Was die Übersicht über das reine Programm hinaus zeigt: Daten, Cache, Autostart, Installationsdatum."""
import glob
import gzip
import os
import time

from .modell import KONFIG, befehl, desktop_datei, programm
from .reste import namen, norm, suchen

TITEL = "Daten und Caches"
PROTOKOLL = "/var/log/dpkg.log"


def installiert_seit(muster=PROTOKOLL + "*"):
    """(Paket -> Zeitpunkt, Beginn der Aufzeichnung) aus den Protokollen von dpkg, die etwa ein Jahr zurückreichen."""
    seit, beginn = {}, 0
    for pfad in glob.glob(muster):
        try:
            with (gzip.open if pfad.endswith(".gz") else open)(pfad, "rt", encoding="utf-8", errors="replace") as f:
                for zeile in f:
                    t = zeile.split(" ")
                    if len(t) < 3:
                        continue
                    if t[2] == "install" and len(t) > 3 or not beginn or t[0] < tag_text(beginn):
                        try:
                            wann = int(time.mktime(time.strptime(t[0] + " " + t[1], "%Y-%m-%d %H:%M:%S")))
                        except ValueError:
                            continue
                        beginn = min(beginn or wann, wann)
                        if t[2] == "install" and len(t) > 3:
                            p = t[3].rsplit(":", 1)[0]
                            seit[p] = max(seit.get(p, 0), wann)          # nach erneutem Installieren zählt das letzte Mal
        except (OSError, EOFError):
            continue
    return seit, beginn


def tag_text(zeit):
    return time.strftime("%Y-%m-%d", time.localtime(zeit))


def autostart(ordner=(f"{KONFIG}/autostart", "/etc/xdg/autostart")):
    """(Namen, Programmpfade) von allem, was beim Anmelden startet."""
    n, pfade, gesehen = set(), set(), set()
    for o in ordner:
        for datei in sorted(glob.glob(o + "/*.desktop")):
            d = desktop_datei(datei)
            # Ein Eintrag im eigenen Ordner überstimmt den gleichnamigen des Systems
            if not d or d["_id"] in gesehen:
                continue
            gesehen.add(d["_id"])
            if d.get("Hidden", "").lower() == "true" or d.get("X-GNOME-Autostart-enabled", "").lower() == "false":
                continue
            n.add(norm(d["_id"]))
            if programm(d):
                pfade.add(os.path.realpath(programm(d)))
    return n, pfade


def angelegt(pfade):
    """Pfad -> Zeitpunkt, zu dem er auf dieser Platte entstand. Das Änderungsdatum käme oft aus dem heruntergeladenen Archiv."""
    pfade, d = [p for p in dict.fromkeys(pfade) if os.path.lexists(p)], {}
    for i in range(0, len(pfade), 200):
        teil = pfade[i:i + 200]
        zeilen = befehl(["stat", "-c", "%W", "--"] + teil)[1].split()
        if len(zeilen) == len(teil):
            d.update({p: int(z) for p, z in zip(teil, zeilen) if z.isdigit() and int(z) > 0})
    return d


def ergaenzen(eintraege):
    """Trägt in jeden Eintrag daten_gr, cache_gr, ablage, autostart und seit ein. Jeder Ordner zählt nur einmal."""
    seit, beginn = installiert_seit()
    start_namen, start_pfade = autostart()
    geboren = angelegt(e["orte"][0]["pfad"] for e in eintraege if e["quelle"] != "apt" and e["orte"])
    gezaehlt = set()
    for e in eintraege:
        e.update({"daten_gr": 0, "cache_gr": 0, "ablage": [], "seit": e["datum"]})
        d = e["daten"]
        if e["quelle"] == "apt":
            e["seit"] = seit.get(d["paket"].split(":")[0]) or min(beginn or e["datum"], e["datum"] or beginn)
        elif e["orte"]:
            e["seit"] = geboren.get(e["orte"][0]["pfad"], 0)
        prog = {os.path.realpath(p) for p in (d.get("programm"), d.get("datei")) if p and os.path.basename(p) not in ("sh", "bash", "python3", "env")}
        e["autostart"] = bool(start_namen & namen(e) or start_pfade & prog)
        if e["launcher"]:
            continue
        for r in suchen(e, eintraege):
            e["ablage"].append({"art": r["text"], "pfad": r["pfad"], "groesse": r["groesse"], "geteilt": r["geteilt"]})
            if r["geteilt"] or r["pfad"] in gezaehlt:
                continue
            gezaehlt.add(r["pfad"])
            e["cache_gr" if r["art"] == "cache" else "daten_gr"] += r["groesse"]
    return eintraege
