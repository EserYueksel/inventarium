"""Spurensuche: Überbleibsel von Programmen, die längst weg sind."""
import glob
import os

from .entfernen import _befehl, als_root, reste_weg
from .modell import HEIM, aenderung, groesse, vorhanden
from .pfade import darf_weg
from .quellen import apt, eigene, flatpak, steam
from .reste import BEKANNT, _bekannt, namen


def suchen(alle):
    """Liste von Funden. 'an' = gefahrlos und deshalb vorausgewählt."""
    funde = []

    def fund(art, titel, text, an, **mehr):
        funde.append(dict({"art": art, "titel": titel, "text": text, "an": an, "groesse": 0, "pfad": ""}, **mehr))

    for p in apt.konfig_reste():
        fund("konfig", p, "Systemeinstellungen eines entfernten Pakets", True, paket=p)
    gr = {n: a["kb"] * 1024 for n, a in apt.pakete().items()}
    for p in apt.verwaiste():
        fund("paket", p, "Baustein, den kein Programm mehr braucht", True, paket=p, groesse=gr.get(p, 0))

    if vorhanden("flatpak"):
        da = flatpak.installiert()
        for pfad in sorted(glob.glob(f"{HEIM}/.var/app/*")):
            if os.path.basename(pfad) not in da and darf_weg(pfad):
                fund("datei", os.path.basename(pfad), "Daten eines entfernten Flatpak-Programms", False,
                     pfad=pfad, groesse=groesse(pfad), datum=aenderung(pfad), sorte="daten")
        fund("runtimes", "Alte Flatpak-Laufzeiten", "Flatpak prüft selbst, welche Laufzeiten niemand mehr braucht", False)

    bibs = steam.bibliotheken()
    nummern = {e["daten"]["nummer"] for e in alle if e["quelle"] == "steam"}
    for bib in bibs:
        for art, text, an in (("shadercache", "Grafik-Zwischenspeicher eines entfernten Steam-Spiels", True),
                              ("compatdata", "Proton-Ordner eines entfernten Spiels – kann Spielstände enthalten", False)):
            for pfad in sorted(glob.glob(f"{bib}/{art}/*")):
                n = os.path.basename(pfad)
                # Große Nummern sind selbst hinzugefügte Nicht-Steam-Spiele: die kennt nur Steam
                if n.isdigit() and 0 < int(n) < 2 ** 31 and n not in nummern and darf_weg(pfad, bibs):
                    fund("datei", f"Steam-Spiel Nr. {n}", text, an, pfad=pfad, groesse=groesse(pfad),
                         datum=aenderung(pfad), sorte="cache" if an else "daten")

    for pfad, name in eigene.kaputte_starter():
        if darf_weg(pfad):
            fund("datei", name, "Menüeintrag, dessen Programm es nicht mehr gibt", True,
                 pfad=pfad, groesse=groesse(pfad), sorte="starter")

    benutzt = set().union(*[namen(e) for e in alle]) if alle else set()
    pfade_benutzt = {p for n in benutzt for p, _ in _bekannt(n)}
    gesehen = set()
    for n in BEKANNT:
        for pfad, art in _bekannt(n):
            if n not in benutzt and pfad not in pfade_benutzt | gesehen and os.path.exists(pfad) and darf_weg(pfad):
                gesehen.add(pfad)
                fund("datei", os.path.basename(pfad), f"Gehörte zu „{n}“, das nicht mehr gefunden wurde", False,
                     pfad=pfad, groesse=groesse(pfad), datum=aenderung(pfad), sorte=art)
    return funde


def entfernen(funde, endgueltig, melden):
    befreit, papierkorb, fehler = 0, 0, []
    pakete = [f["paket"] for f in funde if f["art"] in ("konfig", "paket")]
    if pakete:
        als_root({"aktion": "pakete", "entfernen": pakete, "neu": [], "manuell": []}, melden)
        befreit += sum(f["groesse"] for f in funde if f["art"] == "paket")
    if any(f["art"] == "runtimes" for f in funde):
        for wo in ("--system", "--user"):
            try:
                _befehl(["flatpak", "uninstall", wo, "--unused", "-y", "--noninteractive"], melden)
            except RuntimeError as f:
                fehler.append(f"Flatpak: {f}")
    dateien = [{"pfad": f["pfad"], "art": f["sorte"]} for f in funde if f["art"] == "datei"]
    b, k, f = reste_weg(dateien, endgueltig, melden, steam.bibliotheken())
    return {"befreit": befreit + b, "papierkorb": papierkorb + k, "fehler": fehler + f}
