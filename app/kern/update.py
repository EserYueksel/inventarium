"""Updates: neue Version bei GitHub finden, prüfen, einspielen. Oder aus einer .deb-Datei."""
import hashlib
import json
import os
import re
import ssl
import urllib.error
import urllib.request

from .entfernen import als_root
from .modell import CACHE, befehl

REPO = "EserYueksel/inventarium"
API = os.environ.get("INVENTARIUM_UPDATE_URL") or f"https://api.github.com/repos/{REPO}/releases/latest"
ERLAUBT = re.compile(r"^https://(github\.com|objects\.githubusercontent\.com|release-assets\.githubusercontent\.com)/"
                     if "INVENTARIUM_UPDATE_URL" not in os.environ else r"^https?://")


def version():
    hier = os.path.dirname(os.path.abspath(__file__))
    for p in ("../VERSION", "../../VERSION"):
        try:
            with open(os.path.join(hier, p)) as f:
                return f.read().strip()
        except OSError:
            pass
    return "0.0.0"


def zahl(v):
    return tuple(int(x) for x in re.findall(r"\d+", v)[:3])


def _holen(url, grenze):
    a = urllib.request.Request(url, headers={"User-Agent": "Inventarium/" + version()})
    with urllib.request.urlopen(a, timeout=20, context=ssl.create_default_context()) as r:
        daten = r.read(grenze + 1)
    if len(daten) > grenze:
        raise RuntimeError("Die Update-Datei ist unerwartet groß")
    return daten


def suchen():
    """{'neu': bool, 'version', 'notizen', 'url', 'sha256'} – oder 'text' mit dem Grund, warum nicht."""
    try:
        r = json.loads(_holen(API, 2_000_000))
    except urllib.error.HTTPError as f:
        return {"neu": False, "text": "Online ist noch keine Version veröffentlicht." if f.code == 404
                else f"GitHub antwortet gerade nicht richtig (Fehler {f.code})."}
    except (OSError, ValueError):
        return {"neu": False, "text": "Keine Verbindung zu GitHub."}
    v = str(r.get("tag_name", "")).lstrip("v")
    deb = next((a for a in r.get("assets", []) if str(a.get("name", "")).endswith(".deb")), None)
    if not deb or not zahl(v) or zahl(v) <= zahl(version()):
        return {"neu": False, "text": f"Du hast die neueste Version ({version()})."}
    return {"neu": True, "version": v, "notizen": str(r.get("body") or "")[:3000],
            "url": str(deb.get("browser_download_url", "")), "sha256": str(deb.get("digest") or "").replace("sha256:", "")}


def einspielen(u, melden):
    if not ERLAUBT.match(u["url"]) or not re.fullmatch(r"[0-9a-f]{64}", u["sha256"]):
        raise RuntimeError("Das Update hat keine gültige Prüfsumme und wird deshalb nicht installiert")
    melden("Lade Version " + u["version"])
    daten = _holen(u["url"], 60_000_000)
    if hashlib.sha256(daten).hexdigest() != u["sha256"]:
        raise RuntimeError("Die Prüfsumme stimmt nicht. Das Update wurde verworfen")
    os.makedirs(f"{CACHE}/inventarium", exist_ok=True)
    pfad = f"{CACHE}/inventarium/update.deb"
    with open(pfad, "wb") as f:
        f.write(daten)
    try:
        als_root({"aktion": "update", "deb": pfad, "sha256": u["sha256"]}, melden)
    finally:
        os.unlink(pfad)


def datei_pruefen(pfad):
    _, aus, _ = befehl(["dpkg-deb", "-f", pfad, "Package", "Version"])
    f = dict(z.split(": ", 1) for z in aus.splitlines() if ": " in z)
    if f.get("Package") != "inventarium":
        raise RuntimeError("Das ist kein Inventarium-Paket")
    with open(pfad, "rb") as d:
        return {"version": f.get("Version", "?"), "deb": pfad, "sha256": hashlib.sha256(d.read()).hexdigest(),
                "aelter": zahl(f.get("Version", "0")) < zahl(version())}


def datei_einspielen(u, melden):
    als_root({"aktion": "update", "deb": u["deb"], "sha256": u["sha256"]}, melden)
