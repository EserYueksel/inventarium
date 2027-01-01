"""Die Sicherung vor jedem Löschen: Welche Pfade dürfen überhaupt weg?"""
import os
import re
import shutil
import stat

from .modell import CACHE, DATEN, HEIM, KONFIG, ZUSTAND, schreibtisch

_ORDNER = ("Desktop Schreibtisch Downloads Dokumente Documents Bilder Pictures Musik Music Videos Vorlagen "
           "Templates Öffentlich Public Spiele Games Apps Applications Anwendungen Programme AppImages AppImage "
           "bin opt src git projects Projekte snap Dropbox Nextcloud .ssh .gnupg .local .var .var/app "
           ".local/bin .local/lib .mozilla .wine .steam .config/autostart .config/cinnamon .config/dconf "
           ".config/systemd .config/gtk-3.0 .config/gtk-4.0 .config/pulse .config/nemo").split()
_DATENORDNER = ("applications icons themes fonts flatpak keyrings Trash cinnamon nemo gvfs-metadata mime sounds "
                "backgrounds desktop-directories ice ice/profiles ice/firefox wineprefixes Steam "
                "Steam/steamapps Steam/steamapps/common").split()

VERBOTEN = {HEIM, KONFIG, DATEN, CACHE, ZUSTAND, schreibtisch()}
VERBOTEN |= {f"{HEIM}/{o}" for o in _ORDNER} | {f"{DATEN}/{o}" for o in _DATENORDNER}


def darf_weg(pfad, steam_bibliotheken=()):
    """True nur für Pfade, die im Home-Ordner oder in einer Steam-Bibliothek liegen und kein
    Sammelordner sind. Verknüpfungen in den Elternordnern werden vorher aufgelöst."""
    if not pfad.startswith("/") or os.path.normpath(pfad) != pfad or "\0" in pfad:
        return False
    echt = os.path.join(os.path.realpath(os.path.dirname(pfad)), os.path.basename(pfad))
    if pfad in VERBOTEN or echt in {os.path.realpath(v) for v in VERBOTEN}:
        return False
    for bib in steam_bibliotheken:
        # In einer Steam-Bibliothek nur Inhalte von common/, compatdata/ … sowie Listen-Dateien
        rest = os.path.relpath(echt, bib)
        if re.match(r"^((common|compatdata|shadercache|downloading)/[^/]+|workshop/(content/\d+|appworkshop_\d+\.acf)"
                    r"|appmanifest_\d+\.acf)$", rest) and ".." not in rest.split("/"):
            return True
    heim = os.path.realpath(HEIM)
    if not echt.startswith(heim + "/"):
        return False
    # Nichts löschen, was selbst einen geschützten Ordner enthält
    return not any(os.path.realpath(v).startswith(echt + "/") for v in VERBOTEN if os.path.exists(v))


def loeschen(pfad):
    """Endgültig löschen. Verknüpfungen werden nur selbst entfernt, nie ihr Ziel."""
    if os.path.islink(pfad) or not os.path.isdir(pfad):
        os.unlink(pfad)
        return

    def nochmal(funktion, p, _):
        os.chmod(os.path.dirname(p), stat.S_IRWXU)
        if not os.path.islink(p):
            os.chmod(p, stat.S_IRWXU)
        funktion(p)
    shutil.rmtree(pfad, onerror=nochmal)


def in_papierkorb(pfad):
    from gi.repository import Gio
    Gio.File.new_for_path(pfad).trash(None)
