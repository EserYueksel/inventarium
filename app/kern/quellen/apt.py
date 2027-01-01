"""Normale Linux-Mint-Programme (Anwendungsverwaltung, apt, .deb-Dateien)."""
import gzip
import os
import re

from .. import schutz
from ..modell import (aenderung, befehl, desktop_datei, eintrag, kategorie, namen_aus,
                      programm, sichtbar, text)

NAME, TITEL = "apt", "Linux-Mint-Pakete"
INFO = "/var/lib/dpkg/info"
STARTER = "/usr/share/applications"


def pakete():
    """Alle installierten Pakete: name -> Angaben."""
    felder = ["binary:Package", "Architecture", "db:Status-Abbrev", "Version", "Installed-Size",
              "Section", "Essential", "Priority", "binary:Summary"]
    _, aus, _ = befehl(["dpkg-query", "-W", "-f", "\\t".join("${%s}" % f for f in felder) + "\\n"])
    eigene_arch = befehl(["dpkg", "--print-architecture"])[1].strip()
    liste = {}
    for zeile in aus.splitlines():
        t = zeile.split("\t")
        if len(t) != len(felder) or not t[2].startswith(("ii", "hi")):
            continue
        name = t[0][:-len(eigene_arch) - 1] if t[0].endswith(":" + eigene_arch) else t[0]
        if t[1] not in (eigene_arch, "all") and ":" not in name:
            name += ":" + t[1]           # z. B. steam:i386 – so nennt es auch apt-get
        liste[name] = {"datei": t[0], "version": t[3], "kb": int(t[4] or 0), "sektion": t[5],
                       "essential": t[6], "prio": t[7], "text": t[8]}
    return liste


def listendatei(name, angaben=None):
    for n in filter(None, [(angaben or {}).get("datei"), name, schutz.ohne_arch(name)]):
        if os.path.exists(f"{INFO}/{n}.list"):
            return f"{INFO}/{n}.list"
    return ""


def dateien(paket):
    """Alle Dateien eines Pakets (ohne Ordner)."""
    code, aus, _ = befehl(["dpkg-query", "-L", paket])
    return [z for z in aus.splitlines() if z.startswith("/") and not os.path.isdir(z)] if code == 0 else []


def grundausstattung():
    """Pakete, die Mint selbst mitgebracht hat (leer, wenn das System es nicht verrät)."""
    for pfad in ("/var/log/installer/initial-status.gz",):
        try:
            with gzip.open(pfad, "rt", encoding="utf-8", errors="replace") as f:
                return set(re.findall(r"^Package: (\S+)", f.read(), re.M))
        except (OSError, EOFError):
            continue
    return set()


def besitzer(muster):
    """dpkg -S: Datei -> Paket."""
    _, aus, _ = befehl(["dpkg-query", "-S", muster])
    d = {}
    for zeile in aus.splitlines():
        if zeile.startswith("diversion ") or ": " not in zeile:
            continue
        paket, pfad = zeile.split(": ", 1)
        d[pfad] = paket.split(",")[0]
    return d


_UNINTERESSANT = re.compile(r"^(lib.*|.*-(dev|dbg|doc|data|common|locale.*|l10n.*)|language-pack-.*|fonts-.*|"
                            r"linux-.*|gir1\.2-.*|hunspell-.*|hyphen-.*|mythes-.*|wbritish|wamerican|wngerman|.*-keyring)$")


def _orte(starter, prog, paket):
    orte = []
    echt = os.path.realpath(prog) if prog else ""
    if prog:
        orte.append({"art": "Programm", "pfad": prog})
    namen = [schutz.ohne_arch(paket)] + ([os.path.basename(prog)] if prog else [])
    ordner = []
    m = re.match(r"^(/opt/[^/]+|/usr/(?:lib|share|games)/[^/]+|/usr/local/[^/]+/[^/]+)/", echt)
    if m:
        ordner.append(m.group(1))
    for n in namen:
        ordner += [f"/opt/{n}", f"/usr/lib/{n}", f"/usr/share/{n}", f"/usr/share/games/{n}"]
    for o in dict.fromkeys(ordner):
        if os.path.isdir(o) and len(orte) < 4:
            orte.append({"art": "Programmordner", "pfad": o})
    if starter:
        orte.append({"art": "Starter", "pfad": starter})
    return orte


def scannen(bisher):
    alle = pakete()
    dabei = grundausstattung()
    kurz = {a["datei"]: n for n, a in alle.items()}
    manuell = set(befehl(["apt-mark", "showmanual"])[1].split())

    # Starter-Dateien je Paket sammeln
    je_paket = {}
    for pfad, paket in besitzer(STARTER + "/*.desktop").items():
        name = kurz.get(paket, paket)
        d = desktop_datei(pfad) if name in alle else None
        if d and sichtbar(d):
            je_paket.setdefault(name, []).append(d)

    ergebnis = []
    for name, starter in je_paket.items():
        a, basis = alle[name], schutz.ohne_arch(name)
        # Hauptstarter: gleicher Name wie das Paket, sonst der kürzeste
        starter.sort(key=lambda d: (d["_id"] != basis, len(d["_id"])))
        d, prog = starter[0], programm(starter[0])
        namen = set()
        for s in starter:
            namen.update(namen_aus(s, basis))
        ergebnis.append(eintrag(
            f"apt:{name}", text(d, "Name") or basis, NAME, kategorie=kategorie(d),
            version=a["version"], groesse=a["kb"] * 1024,
            beschreibung=text(d, "Comment") or a["text"],
            datum=aenderung(listendatei(name, a)), orte=_orte(d["_pfad"], prog, name),
            icon=d.get("Icon", ""), vorinstalliert=basis in dabei,
            schutz=schutz.geschuetzt(name, a["essential"], a["prio"]), namen=sorted(namen),
            daten={"paket": name, "programm": prog, "starter": [s["_id"] for s in starter]}))

    # Programme ohne Menüeintrag, die bewusst installiert wurden
    for name in sorted(manuell):
        a, basis = alle.get(name), schutz.ohne_arch(name)
        if (not a or name in je_paket or basis in dabei or _UNINTERESSANT.match(basis)
                or a["sektion"].split("/")[-1] in ("libs", "metapackages", "oldlibs", "kernel", "translations", "fonts")
                or schutz.geschuetzt(name, a["essential"], a["prio"])):
            continue
        pfade = [p for p in dateien(a["datei"]) if re.match(r"^/(usr/)?(local/)?(s?bin|games)/[^/]+$", p)]
        if not pfade:
            continue
        haupt = next((p for p in pfade if os.path.basename(p) == basis), pfade[0])
        ergebnis.append(eintrag(
            f"apt:{name}", basis, NAME, kategorie="terminal", version=a["version"],
            groesse=a["kb"] * 1024, beschreibung=a["text"], datum=aenderung(listendatei(name, a)),
            orte=_orte("", haupt, name), icon="utilities-terminal",
            namen=sorted({basis, os.path.basename(haupt)}),
            daten={"paket": name, "programm": haupt, "starter": []}))
    return ergebnis


# ---------------------------------------------------------------- Entfernen

def _probe(args):
    """Probelauf von apt-get. Gibt (entfernt, neu, fehler) zurück – ändert nichts."""
    code, aus, fehler = befehl(["/usr/bin/apt-get", "-s", "-o", "Debug::NoLocking=1"] + args, timeout=120)
    if code != 0:
        return [], [], (fehler.strip().splitlines() or ["Probelauf fehlgeschlagen"])[-1]
    weg = re.findall(r"^(?:Purg|Remv) (\S+)", aus, re.M)
    neu = re.findall(r"^Inst (\S+)", aus, re.M)
    return weg, neu, ""


def abhaengige_von(metapakete):
    """Pakete, die ein Sammelpaket zusammenhält (damit sie später nicht verwaisen)."""
    _, aus, _ = befehl(["dpkg-query", "-W", "-f", "${Depends}, ${Recommends}\\n"] + metapakete)
    return set(re.findall(r"(?:^|[,|]\s*)([a-z0-9][a-z0-9+.\-]+)", aus, re.M))


def plan(ziele):
    """Was würde das Entfernen auslösen? dict mit pakete, neu, manuell, sperre, hinweise."""
    alle = pakete()
    weg, neu, fehler = _probe(["purge"] + ziele)
    p = {"pakete": [], "neu": neu, "manuell": [], "sperre": "", "hinweise": []}
    if fehler:
        p["sperre"] = f"Die Paketverwaltung meldet: {fehler}"
        return p

    def grund(n):
        a = alle.get(n, {})
        return schutz.geschuetzt(n, a.get("essential", ""), a.get("prio", ""))

    gesperrt = [n for n in weg if grund(n)]
    if gesperrt:
        p["sperre"] = ("Dabei würden wichtige Systemteile mit entfernt: " + ", ".join(gesperrt[:6])
                       + (" …" if len(gesperrt) > 6 else ""))
        return p

    sammel = [n for n in weg if schutz.SAMMELPAKET.match(schutz.ohne_arch(n))]
    if sammel:
        # Nicht nach Verwaistem suchen: sonst hielte apt halb Mint für überflüssig.
        bleibt = abhaengige_von([schutz.ohne_arch(s) for s in sammel])
        p["manuell"] = sorted(n for n in alle if schutz.ohne_arch(n) in bleibt and n not in weg)
        p["hinweise"].append("Das Sammelpaket " + ", ".join(sammel) + " geht mit weg. Das ist nur eine "
                             "Einkaufsliste – deine anderen Programme bleiben und werden als „behalten“ markiert.")
    else:
        mit_resten = _probe(["--auto-remove", "purge"] + ziele)[0]
        schon_lose = set(_probe(["autoremove"])[0])
        lose = [n for n in mit_resten if n not in weg and n not in schon_lose and not grund(n)]
        if lose:
            # Gegenprobe: das Mitnehmen der losen Teile darf nichts Weiteres auslösen
            w2, n2, f2 = _probe(["purge"] + weg + lose)
            if not f2 and set(w2) == set(weg + lose):
                weg, p["neu"] = w2, n2
    p["pakete"] = [{"name": n, "groesse": alle.get(n, {}).get("kb", 0) * 1024,
                    "text": alle.get(n, {}).get("text", ""), "ziel": n in ziele} for n in weg]
    if p["neu"]:
        p["hinweise"].append("Mint installiert dafür als Ersatz: " + ", ".join(p["neu"]))
    return p


def konfig_reste():
    """Entfernte Pakete, deren Systemeinstellungen noch da sind (Status „rc“)."""
    _, aus, _ = befehl(["dpkg-query", "-W", "-f", "${db:Status-Abbrev}\\t${binary:Package}\\n"])
    return [z.split("\t")[1] for z in aus.splitlines() if z.startswith("rc") and "\t" in z]


def verwaiste():
    alle = pakete()
    return [n for n in _probe(["autoremove"])[0]
            if not schutz.geschuetzt(n, alle.get(n, {}).get("essential", ""), alle.get(n, {}).get("prio", ""))]
