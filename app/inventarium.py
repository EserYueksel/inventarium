#!/usr/bin/python3
"""Inventarium – Programmübersicht und Aufräumer für Linux Mint.

Aufbau: Dieses Fenster zeigt die Oberfläche (oberflaeche/index.html) in WebKit an.
Die Oberfläche schickt Aufträge {id, was, ...}; die Klasse Dienst führt sie im
Hintergrund aus und antwortet. Gelöscht wird nur, was vorher in einem Plan stand.
"""
import base64
import json
import os
import re
import shutil
import signal
import sys
import threading
import time
import traceback

sys.dont_write_bytecode = True
# Mit NVIDIA-Treibern bleibt WebKit sonst auf manchen Rechnern schwarz oder leer
os.environ.setdefault("WEBKIT_DISABLE_DMABUF_RENDERER", "1")

from kern import chronik, demo, einzelheiten, entfernen, spuren, update  # noqa: E402
from kern.modell import HEIM, befehl  # noqa: E402
from kern.quellen import ALLE  # noqa: E402

HIER = os.path.dirname(os.path.abspath(__file__))
KENNUNG = "io.github.eseryueksel.inventarium"


def scannen(melden=lambda *_: None):
    """Alle Quellen nacheinander. Fällt eine aus, laufen die anderen weiter."""
    eintraege, fehler = [], []
    for nr, quelle in enumerate(ALLE):
        melden({"nr": nr, "titel": quelle.TITEL, "stand": "sucht"})
        try:
            neu = quelle.scannen(eintraege)
        except Exception:      # noqa: BLE001 – eine kaputte Quelle darf den Scan nicht beenden
            traceback.print_exc()
            neu = []
            fehler.append(quelle.TITEL)
        eintraege += neu
        melden({"nr": nr, "titel": quelle.TITEL, "stand": "fertig", "anzahl": len(neu)})
    nr = len(ALLE)
    melden({"nr": nr, "titel": einzelheiten.TITEL, "stand": "sucht"})
    einzelheiten.ergaenzen(eintraege)
    melden({"nr": nr, "titel": einzelheiten.TITEL, "stand": "fertig", "anzahl": sum(len(e["ablage"]) for e in eintraege)})
    return eintraege, fehler


class Dienst:
    """Alles, was die Oberfläche auslösen darf. Jede Methode tu_… ist ein Auftrag."""

    def __init__(self, ereignis, demo_an=False):
        self.ereignis, self.demo = ereignis, demo_an
        self.eintraege, self.plaene, self.funde, self.neu = [], {}, [], None
        self.sperre = threading.Lock()     # immer nur ein Scan oder Entfernen zur gleichen Zeit

    # -- Übersicht
    def tu_start(self, _):
        alt = None if self.demo else chronik.inventar()
        return {"version": update.version(), "demo": self.demo, "einstellungen": chronik.einstellungen(),
                "quellen": [q.TITEL for q in ALLE] + [einzelheiten.TITEL], "veraltet": not self.demo and chronik.inventar_veraltet(),
                "eigenes": {"notizen": {}, "kategorien": {}} if self.demo else chronik.eigenes(), "platte": self.platte(), "heim": HEIM,
                "letzter": {"zeit": alt["zeit"], "anzahl": len(alt["eintraege"])} if alt else None,
                "befreit": 0 if self.demo else sum(c.get("befreit", 0) for c in chronik.lesen())}

    def platte(self):
        d = shutil.disk_usage(HEIM)
        return {"gesamt": d.total, "frei": d.free}

    def _inventar(self, fehler=()):
        return {"eintraege": self.eintraege, "platte": self.platte(), "fehler": list(fehler)}

    def tu_scan(self, _):
        if self.demo:
            for nr, q in enumerate(ALLE):
                self.ereignis("scan", {"nr": nr, "titel": q.TITEL, "stand": "sucht"})
                time.sleep(.3)
                self.ereignis("scan", {"nr": nr, "titel": q.TITEL, "stand": "fertig", "anzahl": 25 // (nr + 1)})
            self.ereignis("scan", {"nr": len(ALLE), "titel": einzelheiten.TITEL, "stand": "fertig", "anzahl": 61})
            self.eintraege = demo.eintraege()
            return self._inventar()
        self.eintraege, fehler = scannen(lambda d: self.ereignis("scan", d))
        chronik.inventar_merken(self.eintraege, int(time.time()))
        return self._inventar(fehler)

    def tu_laden(self, _):
        alt = chronik.inventar()
        self.eintraege = alt["eintraege"] if alt else []
        return self._inventar()

    # -- Entfernen
    def _finden(self, id):
        e = next((x for x in self.eintraege if x["id"] == id), None)
        if not e:
            raise RuntimeError("Dieses Programm steht nicht mehr im Inventar. Bitte neu scannen.")
        return e

    def tu_plan(self, a):
        e = self._finden(a["eintrag"])
        p = demo.plan(e) if self.demo else entfernen.planen(e, self.eintraege)
        self.plaene = {p["id"]: p}         # nur die letzte Vorschau gilt
        return {k: v for k, v in p.items() if not k.startswith("_")}

    def tu_entfernen(self, a):
        p = self.plaene.pop(a["plan"], None)
        if not p:
            raise RuntimeError("Die Vorschau ist veraltet. Bitte noch einmal öffnen.")
        e = self._finden(p["eintrag"])
        melden = lambda z: self.ereignis("arbeit", {"zeile": z})  # noqa: E731
        if self.demo:
            for x in p["programm"] + [r for i, r in enumerate(p["reste"]) if i in a["auswahl"]]:
                melden("Entferne: " + x["pfad"])
                time.sleep(.8)
            erg = {"befreit": e["groesse"] + sum(r["groesse"] for i, r in enumerate(p["reste"]) if i in a["auswahl"]),
                   "papierkorb": 0, "fehler": []}
        else:
            erg = entfernen.ausfuehren(p, e, [int(i) for i in a["auswahl"]], bool(a.get("endgueltig")), melden)
        weg = {x["name"] for x in p["pakete"]}
        self.eintraege = [x for x in self.eintraege if x["id"] != e["id"]
                          and not (x["quelle"] == "apt" and x["daten"].get("paket") in weg)]
        if not self.demo:
            chronik.inventar_merken(self.eintraege, int(time.time()))
        return dict(erg, **self._inventar())

    def tu_plan_viele(self, a):
        liste = [self._finden(i) for i in dict.fromkeys(a["eintraege"])]
        if self.demo:
            p = entfernen.planen_viele([dict(e, quelle="demo") for e in liste], [], lambda e, _: demo.plan(e))
            p["hinweise"] = ["Übungsmodus: Es wird nichts wirklich gelöscht."]
        else:
            p = entfernen.planen_viele(liste, self.eintraege)
        self.plaene = {p["id"]: p}
        return {k: [{a: b for a, b in t.items() if a != "_apt"} for t in v] if k == "teile" else v for k, v in p.items() if k != "_apt"}

    def tu_entfernen_viele(self, a):
        p = self.plaene.pop(a["plan"], None)
        if not p or "teile" not in p:
            raise RuntimeError("Die Vorschau ist veraltet. Bitte noch einmal öffnen.")
        melden = lambda z: self.ereignis("arbeit", {"zeile": z})  # noqa: E731
        wahl = {k: [int(i) for i in v] for k, v in a["auswahl"].items()}
        if self.demo:
            erg = {"befreit": 0, "papierkorb": 0, "fehler": [], "weg": [t["eintrag"] for t in p["teile"]]}
            for t in p["teile"]:
                melden("Entferne: " + t["name"])
                time.sleep(.6)
                erg["befreit"] += sum(x["groesse"] for x in t["programm"]) + sum(t["reste"][i]["groesse"] for i in wahl.get(t["eintrag"], []))
        else:
            erg = entfernen.ausfuehren_viele(p, {t["eintrag"]: self._finden(t["eintrag"]) for t in p["teile"]}, wahl, bool(a.get("endgueltig")), melden)
        weg, pakete = set(erg["weg"]), {x["name"] for x in p["pakete"]}
        if not any(t["quelle"] == "apt" and t["eintrag"] in weg for t in p["teile"]):
            pakete = set()
        self.eintraege = [x for x in self.eintraege if x["id"] not in weg and not (x["quelle"] == "apt" and x["daten"].get("paket") in pakete)]
        if not self.demo:
            chronik.inventar_merken(self.eintraege, int(time.time()))
        return dict(erg, anzahl=len(weg), **self._inventar())

    def tu_launcher(self, a):
        name = self._finden(a["eintrag"])["launcher"]
        ziel = {"Lutris": ("lutris", "net.lutris.Lutris"), "Heroic": ("heroic", "com.heroicgameslauncher.hgl")}[name]
        args = [ziel[0]] if shutil.which(ziel[0]) else ["flatpak", "run", ziel[1]]
        import subprocess
        subprocess.Popen(args, start_new_session=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return {}

    # -- Spurensuche
    def tu_spuren(self, _):
        self.funde = demo.spuren() if self.demo else spuren.suchen(self.eintraege)
        return {"funde": self.funde}

    def tu_spuren_weg(self, a):
        wahl = [f for i, f in enumerate(self.funde) if i in set(a["auswahl"])]
        melden = lambda z: self.ereignis("arbeit", {"zeile": z})  # noqa: E731
        if self.demo:
            time.sleep(1.5)
            erg = {"befreit": sum(f["groesse"] for f in wahl), "papierkorb": 0, "fehler": []}
        else:
            erg = spuren.entfernen(wahl, bool(a.get("endgueltig")), melden)
            chronik.schreiben({"zeit": int(time.time()), "name": "Spurensuche", "quelle": "spuren", "fehler": erg["fehler"],
                               "befreit": erg["befreit"], "papierkorb": erg["papierkorb"],
                               "pakete": [f["paket"] for f in wahl if "paket" in f],
                               "pfade": [f["pfad"] for f in wahl if f["pfad"]]})
        self.funde = []
        return dict(erg, platte=self.platte())

    # -- Kleinkram
    def tu_chronik(self, _):
        return {"chronik": [] if self.demo else chronik.lesen()[::-1]}

    def tu_merken(self, a):
        if not self.demo:
            chronik.eigenes_merken(a["wert"])
        return {}

    def tu_einstellen(self, a):
        return chronik.einstellen(a["werte"])

    def tu_oeffnen(self, a):
        pfad = os.path.expanduser(a["pfad"])
        if not os.path.lexists(pfad):
            raise RuntimeError("Diesen Ort gibt es nicht mehr.")
        # Nur den Ordner zeigen und die Datei markieren – niemals etwas ausführen
        code, _, _ = befehl(["gdbus", "call", "--session", "--dest", "org.freedesktop.FileManager1",
                             "--object-path", "/org/freedesktop/FileManager1", "--method",
                             "org.freedesktop.FileManager1.ShowItems", json.dumps([_uri(pfad)]), ""], timeout=15)
        if code != 0:
            befehl(["xdg-open", os.path.dirname(pfad)], timeout=15)
        return {}

    def tu_papierkorb(self, _):
        befehl(["xdg-open", "trash:///"], timeout=15)
        return {}

    # -- Updates
    def tu_update_suchen(self, _):
        self.neu = update.suchen()
        return {k: v for k, v in self.neu.items() if k not in ("url", "sha256")}

    def tu_update_einspielen(self, _):
        if not self.neu or not self.neu["neu"]:
            raise RuntimeError("Es gibt gerade kein Update.")
        update.einspielen(self.neu, lambda z: self.ereignis("arbeit", {"zeile": z}))
        return {"neustart": True}

    def tu_update_datei(self, a):
        update.datei_einspielen(update.datei_pruefen(a["pfad"]), lambda z: self.ereignis("arbeit", {"zeile": z}))
        return {"neustart": True}

    EXKLUSIV = {"scan", "entfernen", "spuren", "spuren_weg", "plan_viele", "entfernen_viele", "update_einspielen", "update_datei", "plan"}

    def ausfuehren(self, a):
        was = a.get("was", "")
        methode = getattr(self, "tu_" + was, None) if re.fullmatch(r"[a-z_]+", str(was)) else None
        if not methode:
            return False, "Unbekannter Auftrag"
        exklusiv = was in self.EXKLUSIV
        if exklusiv and not self.sperre.acquire(blocking=False):
            return False, "Es läuft noch ein anderer Vorgang."
        try:
            return True, methode(a)
        except entfernen.Abgebrochen as f:
            return False, {"abgebrochen": True, "text": str(f)}
        except Exception as f:      # noqa: BLE001 – jeder Fehler gehört als Text in die Oberfläche
            traceback.print_exc()
            return False, str(f) or type(f).__name__
        finally:
            if exklusiv:
                self.sperre.release()


def _uri(pfad):
    from urllib.parse import quote
    return "file://" + quote(pfad)


def fenster(demo_an):
    import gi
    gi.require_version("Gtk", "3.0")
    gi.require_version("Gdk", "3.0")
    gi.require_version("WebKit2", "4.1")
    from gi.repository import Gdk, GdkPixbuf, Gio, GLib, Gtk, WebKit2

    class App(Gtk.Application):
        def __init__(self):
            super().__init__(application_id=KENNUNG + (".demo" if demo_an else ""),
                             flags=Gio.ApplicationFlags.FLAGS_NONE)
            self.win = None

        def do_activate(self):
            if self.win:
                self.win.present()
                return
            self.dienst = Dienst(self.ereignis, demo_an)
            self.win = Gtk.ApplicationWindow(application=self, title="Inventarium")
            schirm = Gdk.Display.get_default().get_primary_monitor() or Gdk.Display.get_default().get_monitor(0)
            g = schirm.get_workarea()
            self.win.set_default_size(min(1280, g.width - 40), min(800, g.height - 60))
            self.win.set_size_request(900, 600)
            self.win.set_icon_name("inventarium")
            self.win.connect("delete-event", self.schliessen)
            inhalt = WebKit2.UserContentManager()
            inhalt.register_script_message_handler("inventarium")
            inhalt.connect("script-message-received::inventarium", self.auftrag)
            self.web = WebKit2.WebView.new_with_user_content_manager(inhalt)
            s = self.web.get_settings()
            s.set_enable_developer_extras("INVENTARIUM_ENTWICKLER" in os.environ)
            s.set_enable_webaudio(True)
            s.set_media_playback_requires_user_gesture(False)
            s.set_hardware_acceleration_policy(WebKit2.HardwareAccelerationPolicy.NEVER)
            farbe = Gdk.RGBA()
            farbe.parse("#05061a")
            self.web.set_background_color(farbe)
            self.seite = "file://" + os.path.join(HIER, "oberflaeche/index.html")
            self.web.connect("decide-policy", self.nur_eigene_seite)
            self.web.connect("context-menu", lambda *_: "INVENTARIUM_ENTWICKLER" not in os.environ)
            self.web.load_uri(self.seite)
            self.win.add(self.web)
            self.win.show_all()

        def nur_eigene_seite(self, _web, entscheidung, art):
            if art != WebKit2.PolicyDecisionType.RESPONSE:
                uri = entscheidung.get_navigation_action().get_request().get_uri()
                if uri.split("#")[0] != self.seite:
                    entscheidung.ignore()
                    return True
            return False

        def schliessen(self, *_):
            # Mitten in einer Entfernung das Fenster zu schließen wäre riskant
            if self.dienst.sperre.locked():
                self.js("window.nochBeschaeftigt && nochBeschaeftigt()")
                return True
            return False

        def js(self, text):
            if hasattr(self.web, "evaluate_javascript"):
                self.web.evaluate_javascript(text, -1, None, None, None, None)
            else:
                self.web.run_javascript(text, None, None)

        def ereignis(self, name, daten):
            GLib.idle_add(lambda: self.js(f"ereignis({json.dumps(name)},{json.dumps(daten)})") and False)

        def auftrag(self, _m, ergebnis):
            try:
                a = json.loads(ergebnis.get_js_value().to_string())
            except (ValueError, AttributeError):
                return
            if a.get("was") == "beenden":
                self.win.close()
                return
            if a.get("was") == "neustart":
                os.execv(sys.executable, [sys.executable, os.path.join(HIER, "inventarium.py")])
            if a.get("was") == "update_datei" and not self.datei_waehlen(a):
                self.antwort(a["id"], False, {"abgebrochen": True, "text": ""})
                return
            threading.Thread(target=self.arbeiten, args=(a,), daemon=True).start()

        def datei_waehlen(self, a):
            d = Gtk.FileChooserNative(title="Inventarium-Paket auswählen", transient_for=self.win,
                                      action=Gtk.FileChooserAction.OPEN)
            f = Gtk.FileFilter()
            f.set_name("Inventarium-Paket (.deb)")
            f.add_pattern("inventarium*.deb")
            d.add_filter(f)
            if d.run() == Gtk.ResponseType.ACCEPT:
                a["pfad"] = d.get_filename()
                return True
            return False

        def arbeiten(self, a):
            ok, daten = self.dienst.ausfuehren(a)
            GLib.idle_add(self.antwort, a.get("id"), ok, daten)

        def antwort(self, id, ok, daten):
            if ok and isinstance(daten, dict) and "eintraege" in daten:
                daten = dict(daten, eintraege=[
                    dict({k: v for k, v in e.items() if k not in ("daten", "namen")}, bild=self.symbol(e["icon"]))
                    for e in daten["eintraege"]])
            self.js(f"antwort({json.dumps(id)},{json.dumps(ok)},{json.dumps(daten)})")
            return False

        def symbol(self, name):
            """Programmsymbol als kleines Bild für die Oberfläche."""
            if not name:
                return ""
            self.symbole = getattr(self, "symbole", {})
            if name not in self.symbole:
                bild = None
                try:
                    if name.startswith("/"):
                        bild = GdkPixbuf.Pixbuf.new_from_file_at_size(name, 32, 32)
                    else:
                        thema = Gtk.IconTheme.get_default()
                        kurz = re.sub(r"\.(png|svg|xpm)$", "", name)
                        bild = thema.load_icon(kurz, 32, Gtk.IconLookupFlags.FORCE_SIZE)
                except GLib.Error:
                    pass
                self.symbole[name] = ("data:image/png;base64," + base64.b64encode(
                    bild.save_to_bufferv("png", [], [])[1]).decode()) if bild else ""
            return self.symbole[name]

    app = App()
    return app


HILFE = """Inventarium {v} – Programmübersicht und Aufräumer für Linux Mint

  inventarium            Fenster öffnen
  inventarium --demo     Übungsmodus mit erfundenen Programmen, löscht nichts
  inventarium --liste    Inventar als Text im Terminal
  inventarium --json     Inventar als JSON
  inventarium --version  Version anzeigen"""


def main():
    arg = sys.argv[1] if len(sys.argv) > 1 else ""
    if arg == "--version":
        print(update.version())
    elif arg in ("-h", "--help", "--hilfe"):
        print(HILFE.format(v=update.version()))
    elif arg == "--json":
        print(json.dumps(scannen()[0], ensure_ascii=False, indent=1))
    elif arg == "--liste":
        signal.signal(signal.SIGPIPE, signal.SIG_DFL)     # damit „| head“ sauber endet
        for e in sorted(scannen()[0], key=lambda e: (e["kategorie"], e["name"].lower())):
            print(f"{e['kategorie']:<12} {e['name'][:34]:<35} {e['quelle']:<9} {e['groesse'] / 1e6:>9.1f} MB  "
                  + (e["orte"][0]["pfad"] if e["orte"] else ""))
    elif arg in ("", "--demo"):
        sys.exit(fenster(arg == "--demo").run([]))
    else:
        print(HILFE.format(v=update.version()))
        sys.exit(2)


if __name__ == "__main__":
    main()
