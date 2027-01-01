"""Gemeinsame Helfer: Einträge, Desktop-Dateien, Größen, Befehle."""
import configparser
import os
import re
import shlex
import shutil
import subprocess

HEIM = os.path.expanduser("~")
KONFIG = os.environ.get("XDG_CONFIG_HOME") or f"{HEIM}/.config"
DATEN = os.environ.get("XDG_DATA_HOME") or f"{HEIM}/.local/share"
CACHE = os.environ.get("XDG_CACHE_HOME") or f"{HEIM}/.cache"
ZUSTAND = os.environ.get("XDG_STATE_HOME") or f"{HEIM}/.local/state"

KATEGORIEN = ["spiele", "internet", "grafik", "medien", "buero", "entwicklung",
              "bildung", "werkzeuge", "terminal", "system", "sonstiges"]

# Reihenfolge = Vorrang: ein Spiel bleibt ein Spiel, auch wenn es „Education“ trägt.
_ZUORDNUNG = [
    ("spiele", {"Game"}),
    ("entwicklung", {"Development", "IDE"}),
    ("grafik", {"Graphics", "Photography"}),
    ("internet", {"Network", "WebBrowser", "Email", "Chat"}),
    ("medien", {"AudioVideo", "Audio", "Video", "Player", "Music"}),
    ("buero", {"Office"}),
    ("bildung", {"Education", "Science"}),
    ("system", {"System", "Settings", "DesktopSettings", "HardwareSettings", "PackageManager"}),
    ("werkzeuge", {"Utility", "Accessibility", "Core"}),
]


def eintrag(id, name, quelle, **mehr):
    """Ein Inventar-Eintrag. Bewusst ein einfaches dict: direkt als JSON speicherbar."""
    e = {
        "id": id, "name": name, "quelle": quelle, "kategorie": "sonstiges",
        "version": "", "groesse": 0, "beschreibung": "", "datum": 0,
        "orte": [],            # [{"art": "Programm", "pfad": "/usr/bin/x"}]
        "icon": "",            # Name im Symbolthema oder Dateipfad
        "vorinstalliert": False,
        "schutz": "",          # Grund, falls nicht entfernbar
        "launcher": "",        # gesetzt = nur über diesen Launcher entfernbar
        "namen": [],           # Namen für die Suche nach Rückständen
        "daten": {},           # was die jeweilige Quelle zum Entfernen braucht
    }
    e.update(mehr)
    return e


def befehl(args, timeout=60, env=None):
    """Führt einen Befehl aus. Gibt (code, ausgabe, fehler) zurück, wirft nie."""
    umgebung = dict(os.environ, LC_ALL="C.UTF-8", LANGUAGE="C")
    umgebung.update(env or {})
    try:
        p = subprocess.run(args, capture_output=True, text=True, errors="replace",
                           timeout=timeout, env=umgebung, stdin=subprocess.DEVNULL)
        return p.returncode, p.stdout, p.stderr
    except (OSError, subprocess.TimeoutExpired) as f:
        return 127, "", str(f)


def vorhanden(programm):
    return shutil.which(programm) is not None


def groesse(pfad):
    """Belegter Platz in Bytes, ohne Verknüpfungen zu folgen."""
    try:
        st = os.lstat(pfad)
    except OSError:
        return 0
    summe = st.st_blocks * 512
    if not os.path.isdir(pfad) or os.path.islink(pfad):
        return summe
    stapel, gesehen = [pfad], set()
    while stapel:
        try:
            with os.scandir(stapel.pop()) as inhalt:
                for x in inhalt:
                    try:
                        s = x.stat(follow_symlinks=False)
                    except OSError:
                        continue
                    if s.st_nlink > 1 and not x.is_dir(follow_symlinks=False):
                        if (s.st_dev, s.st_ino) in gesehen:
                            continue
                        gesehen.add((s.st_dev, s.st_ino))
                    summe += s.st_blocks * 512
                    if x.is_dir(follow_symlinks=False):
                        stapel.append(x.path)
        except OSError:
            pass
    return summe


def aenderung(pfad):
    try:
        return int(os.stat(pfad).st_mtime)
    except OSError:
        return 0


def desktop_datei(pfad):
    """Liest [Desktop Entry]. Gibt dict oder None."""
    p = configparser.RawConfigParser(strict=False, interpolation=None, delimiters=("=",),
                                     comment_prefixes=("#",))
    p.optionxform = str
    try:
        with open(pfad, encoding="utf-8", errors="replace") as f:
            p.read_file(f)
        d = dict(p.items("Desktop Entry"))
    except (OSError, configparser.Error):
        return None
    d["_pfad"] = pfad
    d["_id"] = os.path.basename(pfad)[:-len(".desktop")]
    return d


def text(d, feld):
    """Deutscher Text, sonst Originaltext."""
    return (d.get(feld + "[de]") or d.get(feld + "[de_DE]") or d.get(feld) or "").strip()


def sichtbar(d):
    return (d.get("Type", "Application") == "Application" and d.get("Exec")
            and d.get("NoDisplay", "").lower() != "true" and d.get("Hidden", "").lower() != "true")


def kategorie(d):
    teile = set(filter(None, d.get("Categories", "").split(";")))
    # Reine Einstellungs-Dialoge gehören zu System, auch mit weiteren Kategorien.
    if "Settings" in teile and "Game" not in teile:
        return "system"
    for name, merkmale in _ZUORDNUNG:
        if teile & merkmale:
            return name
    return "sonstiges"


def exec_teile(d):
    """Exec-Zeile als Liste, ohne env-Vorspann und Platzhalter."""
    try:
        teile = shlex.split(d.get("Exec", ""))
    except ValueError:
        teile = d.get("Exec", "").split()
    teile = [t for t in teile if not re.fullmatch(r"%[a-zA-Z]", t)]
    while teile and (os.path.basename(teile[0]) == "env" or re.match(r"^[A-Za-z_]\w*=", teile[0])):
        teile.pop(0)
    return teile


_HUELLEN = {"sh", "bash", "python3", "python", "java", "wine", "flatpak", "snap", "pkexec", "sudo",
            "gamemoderun", "mangohud", "perl", "nohup", "gtk-launch", "xdg-open"}


def programm(d):
    """Absoluter Pfad des gestarteten Programms, '' wenn nicht gefunden."""
    teile = exec_teile(d)
    if not teile:
        return ""
    kandidaten = [teile[0]]
    if os.path.basename(teile[0]) in _HUELLEN:
        kandidaten = [t for t in teile[1:] if t.startswith("/")] + kandidaten
    for k in kandidaten:
        if k.startswith("/") and os.path.exists(k):
            return k
        gefunden = shutil.which(k) or shutil.which(k, path="/usr/games:/usr/local/games:/usr/bin:/usr/sbin")
        if gefunden:
            return gefunden
    return ""


def namen_aus(d, *mehr):
    """Namen, unter denen ein Programm Ordner im Home-Verzeichnis anlegt."""
    n = set(mehr)
    n.add(d["_id"])
    if d["_id"].count(".") >= 2:
        n.add(d["_id"].split(".")[-1])
    teile = exec_teile(d)
    if teile and os.path.basename(teile[0]) not in _HUELLEN:
        n.add(re.sub(r"\.(sh|py|bin|x86_64|appimage)$", "", os.path.basename(teile[0]), flags=re.I))
    if d.get("StartupWMClass"):
        n.add(d["StartupWMClass"])
    return sorted(filter(None, n))


def starter_dateien(basis):
    """Alle .desktop-Dateien unter einem Ordner."""
    for wurzel, _, dateien in os.walk(basis):
        for x in sorted(dateien):
            if x.endswith(".desktop"):
                yield os.path.join(wurzel, x)


def schreibtisch():
    pfad = ""
    try:
        with open(f"{KONFIG}/user-dirs.dirs", encoding="utf-8") as f:
            m = re.search(r'^XDG_DESKTOP_DIR="(.*)"', f.read(), re.M)
            pfad = m.group(1).replace("$HOME", HEIM) if m else ""
    except OSError:
        pass
    return pfad or f"{HEIM}/Desktop"
