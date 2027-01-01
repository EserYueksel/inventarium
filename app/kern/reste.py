"""Findet, was ein Programm im Home-Ordner hinterlässt.

Arten:  cache        – Zwischenspeicher, ohne Verlust löschbar
        einstellung  – Einstellungen
        starter      – Verknüpfungen, Autostart
        daten        – kann Persönliches enthalten (Profile, Mails, Spielstände)
Gesucht wird nur nach genau passenden Namen, nie nach Teilwörtern.
"""
import os
import re

from .modell import CACHE, DATEN, HEIM, KONFIG, ZUSTAND, aenderung, groesse, schreibtisch
from .pfade import darf_weg
from .quellen import steam

# Namen, hinter denen sich Gemeinsames verbergen könnte
ZU_ALLGEMEIN = set("""app apps application data config cache bin python python3 java node electron browser player editor
settings launcher update updater system desktop gnome gtk gtk20 gtk30 gtk40 qt kde cinnamon nemo mint linuxmint dconf pulse
pulseaudio systemd autostart applications icons themes fonts trash keyrings flatpak ibus menus mime user local share
state env home run main start game games client server tools utility nvidia mesa steam wine lutris heroic ssh gnupg gnome
mozilla google microsoft session default common""".split())

# Programme, deren Ordner anders heißen als sie selbst: Name -> [(Pfad, Art)]
BEKANNT = {
    "firefox": [("~/.mozilla/firefox", "daten"), ("C/mozilla/firefox", "cache")],
    "thunderbird": [("~/.thunderbird", "daten"), ("C/thunderbird", "cache")],
    "googlechrome": [("K/google-chrome", "daten"), ("C/google-chrome", "cache")],
    "googlechromestable": [("K/google-chrome", "daten"), ("C/google-chrome", "cache")],
    "chromium": [("K/chromium", "daten"), ("C/chromium", "cache")],
    "bravebrowser": [("K/BraveSoftware", "daten"), ("C/BraveSoftware", "cache")],
    "microsoftedgestable": [("K/microsoft-edge", "daten"), ("C/microsoft-edge", "cache")],
    "vivaldistable": [("K/vivaldi", "daten"), ("C/vivaldi", "cache")],
    "code": [("K/Code", "einstellung"), ("~/.vscode", "einstellung")],
    "codium": [("K/VSCodium", "einstellung"), ("~/.vscode-oss", "einstellung")],
    "gimp": [("K/GIMP", "einstellung"), ("C/gimp", "cache")],
    "libreoffice": [("K/libreoffice", "einstellung")],
    "signaldesktop": [("K/Signal", "daten")],
    "telegramdesktop": [("D/TelegramDesktop", "daten")],
    "discord": [("K/discord", "daten")],
    "spotifyclient": [("K/spotify", "daten"), ("C/spotify", "cache")],
    "obsstudio": [("K/obs-studio", "einstellung")],
    "minecraftlauncher": [("~/.minecraft", "daten")],
    "transmissiongtk": [("K/transmission", "einstellung")],
    "virtualbox": [("K/VirtualBox", "einstellung")],
    "zoom": [("~/.zoom", "daten"), ("K/zoomus.conf", "einstellung")],
    "anydesk": [("~/.anydesk", "einstellung")],
    "teamviewer": [("K/teamviewer", "einstellung"), ("D/teamviewer15", "daten")],
    "filezilla": [("K/filezilla", "daten")],
    "dropbox": [("~/.dropbox", "daten"), ("~/.dropbox-dist", "cache")],
    "androidstudio": [("K/Google", "einstellung"), ("C/Google", "cache")],
}
# In ~/.config liegende Ordner mit Konten, Chats oder Profilen
PROFIL = {"googlechrome", "chromium", "signal", "signaldesktop", "discord", "slack", "bravebrowser", "vivaldi",
          "opera", "element", "obsidian", "joplindesktop", "keepassxc", "bitwarden", "evolution", "whatsapp"}


def norm(t):
    return re.sub(r"[-_. ]", "", t.lower())


def namen(e):
    return {n for n in map(norm, e["namen"]) if len(n) >= 3 and n not in ZU_ALLGEMEIN}


def _bekannt(n):
    wurzel = {"~": HEIM, "K": KONFIG, "C": CACHE, "D": DATEN}
    for pfad, art in BEKANNT.get(n, []):
        yield wurzel[pfad[0]] + pfad[1:], art


def _kinder(ordner):
    try:
        return os.listdir(ordner)
    except OSError:
        return []


_TEXT = {"cache": "Zwischenspeicher", "einstellung": "Einstellungen", "daten": "Persönliche Daten",
         "starter": "Verknüpfung"}


def _nach_namen(gesucht):
    """(Pfad, Art) aller Ordner und Dateien, deren Name genau passt."""
    for n in gesucht:
        yield from _bekannt(n)
    for basis, art in ((CACHE, "cache"), (KONFIG, "einstellung"), (DATEN, "daten"), (ZUSTAND, "einstellung")):
        for k in _kinder(basis):
            kern = norm(re.sub(r"(\.conf|\.ini|\.json|rc)$", "", k)) if not os.path.isdir(f"{basis}/{k}") else norm(k)
            if kern in gesucht or norm(k) in gesucht:
                yield f"{basis}/{k}", "daten" if art == "einstellung" and norm(k) in PROFIL else art
    for k in _kinder(HEIM):
        if k.startswith(".") and (norm(k) in gesucht or norm(re.sub(r"rc$", "", k)) in gesucht):
            yield f"{HEIM}/{k}", "daten" if os.path.isdir(f"{HEIM}/{k}") else "einstellung"
    for ordner in (f"{KONFIG}/autostart", f"{DATEN}/applications", schreibtisch()):
        for k in _kinder(ordner):
            if k.endswith(".desktop") and norm(k[:-8]) in gesucht:
                yield f"{ordner}/{k}", "starter"


def suchen(e, alle):
    """Rückstände eines Eintrags, mit Größe und Hinweis, wenn ein anderes Programm sie mitbenutzt."""
    roh = []
    q = e["quelle"]
    if q == "steam":
        roh += list(steam.reste(e))
    elif q == "flatpak":
        app = e["daten"]["app"]
        roh.append((f"{HEIM}/.var/app/{app}/cache", "cache", "Zwischenspeicher"))
        roh.append((f"{HEIM}/.var/app/{app}", "daten", "Einstellungen und persönliche Daten"))
    elif q == "wine":
        pass
    elif q == "webapp":
        roh += [(p, "daten", "Profil der Web-App") for p in e["daten"].get("profile", [])]
    else:
        roh += [(p, a, _TEXT[a]) for p, a in _nach_namen(namen(e))]
        if q == "snap":
            roh.append((f"{HEIM}/snap/{e['daten']['snap']}", "daten", "Einstellungen und persönliche Daten"))

    eigene = {o["pfad"] for o in e["orte"]} | set(e["daten"].get("starter", [])) | {e["daten"].get("ordner", "")}
    andere = [(x["name"], namen(x)) for x in alle
              if x["id"] != e["id"] and x["quelle"] in ("apt", "appimage", "eigene", "snap")]
    bibs = steam.bibliotheken() if q == "steam" else ()
    fertig, gesehen = [], set()
    for pfad, art, text in roh:
        if pfad in gesehen or (pfad in eigene and q not in ("steam", "flatpak")) or not os.path.lexists(pfad) \
                or not darf_weg(pfad, bibs):
            continue
        gesehen.add(pfad)
        kern = norm(os.path.basename(pfad))
        teilt = ""
        if q not in ("steam", "flatpak", "webapp"):
            teilt = next((n for n, m in andere if kern in m or any(p == pfad for x in m for p, _ in _bekannt(x))), "")
        fertig.append({"pfad": pfad, "art": art, "text": text, "groesse": groesse(pfad),
                       "datum": aenderung(pfad), "geteilt": teilt})
    if q == "flatpak" and len(fertig) == 2:       # Cache liegt im Datenordner: nicht doppelt zählen
        fertig[1]["groesse"] = max(0, fertig[1]["groesse"] - fertig[0]["groesse"])
    fertig.sort(key=lambda r: (["cache", "einstellung", "starter", "daten"].index(r["art"]), -r["groesse"]))
    return fertig
