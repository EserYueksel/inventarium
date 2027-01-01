"""Startet die echte App, führt JS-Schritte aus und macht Bilder. Aufruf: bild.py [--demo] ordner schritt.js …"""
import os, sys, json, threading, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../app"))
import inventarium as I
demo = "--demo" in sys.argv
args = [a for a in sys.argv[1:] if a != "--demo"]
app = I.fenster(demo)
from gi.repository import GLib, WebKit2
def lauf():
    time.sleep(3)
    for nr, s in enumerate(args[1:]):
        js, _, warte = s.partition("@@")
        GLib.idle_add(lambda: app.js(js) and False)
        time.sleep(float(warte or 1))
        f = f"{args[0]}/{nr}.png"
        def fertig(w, r):
            w.get_snapshot_finish(r).write_to_png(f)
        GLib.idle_add(lambda: app.web.get_snapshot(WebKit2.SnapshotRegion.VISIBLE, 0, None, fertig) and False)
        time.sleep(1)
    GLib.idle_add(app.quit)
threading.Thread(target=lauf, daemon=True).start()
app.run([])
