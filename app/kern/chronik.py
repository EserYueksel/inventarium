"""Speicher der App: Chronik, Einstellungen und letztes Inventar."""
import json
import os
import tempfile

from .modell import CACHE, DATEN, KATEGORIEN, KONFIG

CHRONIK = f"{DATEN}/inventarium/chronik.json"
EIGENES = f"{KONFIG}/inventarium/eigenes.json"
EINSTELLUNGEN = f"{KONFIG}/inventarium/einstellungen.json"
INVENTAR = f"{CACHE}/inventarium/inventar.json"
STANDARD = {"ton": True, "bewegung": True, "scanlinien": False, "farbe": "mitternacht", "update_suche": True}


def _lesen(pfad, sonst):
    try:
        with open(pfad, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return sonst


def _schreiben(pfad, daten):
    os.makedirs(os.path.dirname(pfad), exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(pfad))
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(daten, f, ensure_ascii=False)
    os.replace(tmp, pfad)


def lesen():
    c = _lesen(CHRONIK, [])
    return c if isinstance(c, list) else []


def schreiben(satz):
    _schreiben(CHRONIK, (lesen() + [satz])[-500:])


def einstellungen():
    gespeichert = _lesen(EINSTELLUNGEN, {})
    e = dict(STANDARD)
    e.update({k: v for k, v in gespeichert.items() if k in STANDARD and type(v) is type(STANDARD[k])}
             if isinstance(gespeichert, dict) else {})
    return e


def einstellen(neu):
    e = einstellungen()
    e.update({k: v for k, v in neu.items() if k in STANDARD and type(v) is type(STANDARD[k])})
    _schreiben(EINSTELLUNGEN, e)
    return e


def eigenes():
    """Notizen und selbst gewählte Kategorien, jeweils Kennung -> Text."""
    g = _lesen(EIGENES, {})
    g = g if isinstance(g, dict) else {}
    return {k: {a: b for a, b in g.get(k, {}).items() if isinstance(b, str)} if isinstance(g.get(k), dict) else {}
            for k in ("notizen", "kategorien")}


def eigenes_merken(neu):
    _schreiben(EIGENES, {"notizen": {str(a): str(b)[:2000] for a, b in neu["notizen"].items()},
                         "kategorien": {str(a): b for a, b in neu["kategorien"].items() if b in KATEGORIEN}})


FORMAT = 2


def inventar():
    i = _lesen(INVENTAR, None)
    return i if isinstance(i, dict) and i.get("format") == FORMAT else None


def inventar_veraltet():
    """Es gibt ein Inventar, aber aus einer älteren Fassung, der Angaben fehlen."""
    return inventar() is None and os.path.exists(INVENTAR)


def inventar_merken(eintraege, zeit):
    _schreiben(INVENTAR, {"format": FORMAT, "zeit": zeit, "eintraege": eintraege})
