"""Übungsmodus (inventarium --demo): erfundene Programme, es wird nichts angefasst."""
import time

from .modell import eintrag

_T = [  # Name, Quelle, Kategorie, MB, Version, Symbol, Ort, vorinstalliert
    ("Sternenpfad Online", "steam", "spiele", 48200, "Build 1188", "applications-games", "~/.local/share/Steam/steamapps/common/Sternenpfad", 0),
    ("Dampfwelt Tycoon", "steam", "spiele", 9300, "Build 77", "applications-games", "/media/eser/Spiele/steamapps/common/Dampfwelt", 0),
    ("Pilzretter", "eigene", "spiele", 410, "0.9", "applications-games", "~/Spiele/Pilzretter", 0),
    ("Minen", "apt", "spiele", 2, "40.1", "gnome-mines", "/usr/games/gnome-mines", 0),
    ("Firefox", "apt", "internet", 268, "146.0", "firefox", "/usr/lib/firefox", 1),
    ("Thunderbird", "apt", "internet", 240, "140.6", "thunderbird", "/usr/lib/thunderbird", 1),
    ("Signal", "flatpak", "internet", 512, "7.82", "internet-chat", "/var/lib/flatpak/app/org.signal.Signal", 0),
    ("Transmission", "apt", "internet", 6, "4.0.5", "transmission", "/usr/bin/transmission-gtk", 1),
    ("GIMP", "flatpak", "grafik", 1180, "3.0.6", "gimp", "/var/lib/flatpak/app/org.gimp.GIMP", 0),
    ("Krita", "appimage", "grafik", 390, "5.2.14", "krita", "~/Anwendungen/krita-5.2.14-x86_64.AppImage", 0),
    ("Bildbetrachter", "apt", "grafik", 4, "3.4.9", "image-viewer", "/usr/bin/xviewer", 1),
    ("VLC", "apt", "medien", 74, "3.0.20", "vlc", "/usr/bin/vlc", 0),
    ("Celluloid", "apt", "medien", 2, "0.26", "multimedia-video-player", "/usr/bin/celluloid", 1),
    ("LibreOffice Writer", "apt", "buero", 212, "24.2.7", "libreoffice-writer", "/usr/lib/libreoffice", 1),
    ("Kalender", "apt", "buero", 9, "46.1", "office-calendar", "/usr/bin/gnome-calendar", 1),
    ("Visual Studio Code", "apt", "entwicklung", 420, "1.108", "code", "/usr/share/code", 0),
    ("Godot", "eigene", "entwicklung", 160, "4.7", "applications-development", "~/Apps/Godot", 0),
    ("Notenblatt", "webapp", "medien", 0, "", "applications-multimedia", "~/.local/share/applications/webapp-Notenblatt.desktop", 0),
    ("Taschenrechner", "apt", "werkzeuge", 6, "46.1", "accessories-calculator", "/usr/bin/gnome-calculator", 1),
    ("Archivverwaltung", "apt", "werkzeuge", 5, "44.3", "file-roller", "/usr/bin/file-roller", 1),
    ("Notepad++", "wine", "sonstiges", 21, "8.8", "wine", "~/.wine/drive_c/Program Files/Notepad++", 0),
    ("htop", "apt", "terminal", 1, "3.3.0", "utilities-terminal", "/usr/bin/htop", 0),
    ("yt-dlp", "apt", "terminal", 18, "2026.12", "utilities-terminal", "/usr/bin/yt-dlp", 0),
    ("Dateien (Nemo)", "apt", "system", 11, "6.4.5", "system-file-manager", "/usr/bin/nemo", 1),
    ("Proton 10.0", "steam", "system", 1450, "Build 9", "steam", "~/.local/share/Steam/steamapps/common/Proton 10.0", 0),
]


_EXTRA = {  # Name: (Daten in MB, Cache in MB, Autostart, installiert vor Tagen)
    "Sternenpfad Online": (1240, 3100, 0, 210), "Dampfwelt Tycoon": (85, 410, 0, 520), "Pilzretter": (6, 0, 0, 700), "Firefox": (1900, 1200, 0, 800),
    "Thunderbird": (6400, 310, 0, 800), "Signal": (1900, 640, 1, 350), "GIMP": (120, 260, 0, 240), "Krita": (55, 180, 0, 19), "VLC": (3, 6, 0, 610),
    "Visual Studio Code": (1700, 2900, 0, 500), "Godot": (900, 1900, 0, 380), "Notenblatt": (140, 90, 0, 12), "Notepad++": (2, 0, 0, 455), "yt-dlp": (0, 0, 0, 25),
    "LibreOffice Writer": (38, 0, 0, 800), "Transmission": (4, 0, 1, 800), "Proton 10.0": (0, 0, 0, 90), "Minen": (0, 0, 0, 410), "htop": (0, 0, 0, 120)}


def eintraege():
    liste = []
    for i, (n, q, k, mb, v, ic, ort, vor) in enumerate(_T):
        da, ca, auto, tage = _EXTRA.get(n, (0, 0, 0, 800))
        liste.append(eintrag(
            f"demo:{i}", n, q, kategorie=k, groesse=mb << 20, version=v, icon=ic, vorinstalliert=bool(vor),
            beschreibung="Beispiel aus dem Übungsmodus", datum=int(time.time()) - i * 86400 * 9,
            orte=[{"art": "Programmordner", "pfad": ort}], namen=[n],
            schutz="Wichtig für Start, Oberfläche oder Hardware" if "Nemo" in n else "", daten={"paket": n.lower()},
            daten_gr=da << 20, cache_gr=ca << 20, autostart=bool(auto), seit=int(time.time()) - tage * 86400,
            ablage=[{"art": a, "pfad": p + n.lower().replace(" ", "-"), "groesse": g << 20, "geteilt": ""} for a, p, g in (("Persönliche Daten", "~/.local/share/", da), ("Zwischenspeicher", "~/.cache/", ca)) if g]))
    return liste


def plan(e):
    n = e["name"].lower().replace(" ", "-")
    return {"id": "demo", "name": e["name"], "eintrag": e["id"], "quelle": e["quelle"],
            "sperre": e["schutz"] and e["schutz"] + ". Inventarium lässt es deshalb in Ruhe.",
            "hinweise": ["Übungsmodus: Es wird nichts wirklich gelöscht."], "auch": [], "laeuft": False, "launcher": "",
            "pakete": [], "programm": [{"pfad": e["orte"][0]["pfad"], "groesse": e["groesse"]}],
            "reste": [] if e["schutz"] else [
                {"pfad": f"~/.cache/{n}", "art": "cache", "text": "Zwischenspeicher", "groesse": 183 << 20, "datum": 0, "geteilt": ""},
                {"pfad": f"~/.config/{n}", "art": "einstellung", "text": "Einstellungen", "groesse": 2 << 20, "datum": 0, "geteilt": ""},
                {"pfad": f"~/.local/share/{n}", "art": "daten", "text": "Persönliche Daten", "groesse": 64 << 20, "datum": 0, "geteilt": ""}]}


def spuren():
    return [
        {"art": "datei", "sorte": "starter", "titel": "Altes Malprogramm", "text": "Menüeintrag, dessen Programm es nicht mehr gibt",
         "an": True, "groesse": 4096, "pfad": "~/.local/share/applications/malen.desktop"},
        {"art": "konfig", "titel": "audacity", "text": "Systemeinstellungen eines entfernten Pakets", "an": True, "groesse": 0, "pfad": ""},
        {"art": "datei", "sorte": "cache", "titel": "Steam-Spiel Nr. 4711", "text": "Grafik-Zwischenspeicher eines entfernten Steam-Spiels",
         "an": True, "groesse": 812 << 20, "pfad": "~/.local/share/Steam/steamapps/shadercache/4711"},
        {"art": "datei", "sorte": "daten", "titel": "org.beispiel.Editor", "text": "Daten eines entfernten Flatpak-Programms",
         "an": False, "groesse": 96 << 20, "pfad": "~/.var/app/org.beispiel.Editor"}]
