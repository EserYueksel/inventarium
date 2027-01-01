"""Speicher der App: Chronik, Einstellungen und letztes Inventar."""
import json
import os
import tempfile

from .modell import CACHE, KONFIG, DATEN

CHRONIK = f"{DATEN}/inventarium/chronik.json"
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


def inventar():
    i = _lesen(INVENTAR, None)
    return i if isinstance(i, dict) and i.get("format") == 1 else None


def inventar_merken(eintraege, zeit):
    _schreiben(INVENTAR, {"format": 1, "zeit": zeit, "eintraege": eintraege})
