"""Windows-Programme, die in Wine-Ordnern installiert sind."""
import glob
import os
import re

from ..modell import DATEN, HEIM, aenderung, eintrag, groesse

NAME, TITEL = "wine", "Windows-Programme (Wine)"
_UNINSTALL = r"software\\microsoft\\windows\\currentversion\\uninstall" + "\\"


def _klartext(t):
    t = re.sub(r"\\x([0-9a-fA-F]{1,4})", lambda m: chr(int(m.group(1), 16)), t)
    return t.replace('\\"', '"').replace("\\\\", "\\")


def registrierung(pfad):
    """Uninstall-Einträge einer .reg-Datei: [(Schlüssel, Werte)]."""
    treffer, werte = [], None
    try:
        with open(pfad, encoding="utf-8", errors="replace") as f:
            for zeile in f:
                if zeile.startswith("["):
                    name = zeile[1:zeile.rfind("]")].replace("\\\\", "\\")
                    klein = name.lower().replace("wow6432node\\", "")
                    werte = None
                    if "\\currentversion\\uninstall\\" in klein:
                        schluessel = name.rsplit("\\", 1)[1]
                        werte = {}
                        treffer.append((_klartext(schluessel), werte))
                elif werte is not None:
                    m = re.match(r'"([^"]+)"="((?:[^"\\]|\\.)*)"', zeile)
                    if m:
                        werte[m.group(1)] = _klartext(m.group(2))
    except OSError:
        pass
    return treffer


def linux_pfad(prefix, windows):
    """C:\\Program Files\\X -> Pfad im Wine-Ordner (ohne Beachtung der Großschreibung)."""
    m = re.match(r'^"?([A-Za-z]):[\\/]+(.*?)"?$', windows.strip())
    if not m:
        return ""
    pfad = f"{prefix}/drive_c" if m.group(1).lower() == "c" else f"{prefix}/dosdevices/{m.group(1).lower()}:"
    for teil in filter(None, re.split(r"[\\/]+", m.group(2))):
        if teil == "..":
            return ""
        try:
            pfad = next(f"{pfad}/{x}" for x in os.listdir(pfad) if x.lower() == teil.lower())
        except (OSError, StopIteration):
            return ""
    return pfad


def scannen(bisher):
    ergebnis = []
    ordner = [f"{HEIM}/.wine"] + sorted(glob.glob(f"{DATEN}/wineprefixes/*"))
    for prefix in ordner:
        gesehen = set()
        for reg in ("system.reg", "user.reg"):
            for schluessel, w in registrierung(f"{prefix}/{reg}"):
                name = w.get("DisplayName", "")
                if not name or name in gesehen or re.match(r"^Wine (Gecko|Mono)", name) or "SystemComponent" in w:
                    continue
                gesehen.add(name)
                ziel = linux_pfad(prefix, w.get("InstallLocation", ""))
                # Nur echte Programmordner, nie drive_c oder „Program Files“ selbst
                if ziel and len(os.path.relpath(ziel, prefix).split("/")) < 3:
                    ziel = ""
                orte = [{"art": "Programmordner", "pfad": ziel}] if ziel else []
                ergebnis.append(eintrag(
                    f"wine:{prefix}:{schluessel}", name, NAME, kategorie="sonstiges",
                    version=w.get("DisplayVersion", ""), groesse=groesse(ziel) if ziel else 0,
                    beschreibung="Windows-Programm" + (f" von {w['Publisher']}" if w.get("Publisher") else ""),
                    datum=aenderung(ziel) if ziel else 0, icon="wine",
                    orte=orte + [{"art": "Wine-Ordner", "pfad": prefix}],
                    daten={"prefix": prefix, "schluessel": schluessel, "ordner": ziel}))
    return ergebnis
