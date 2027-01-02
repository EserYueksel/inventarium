"""Automatische Tests. Alles läuft in einem erfundenen Home-Ordner."""
import gzip, json, os, subprocess, sys, tempfile, time, unittest
import unittest.mock

HEIM = os.path.realpath(tempfile.mkdtemp())
os.environ.update(HOME=HEIM, PYTHONDONTWRITEBYTECODE="1")
for v in ("XDG_CONFIG_HOME", "XDG_DATA_HOME", "XDG_CACHE_HOME", "XDG_STATE_HOME"):
    os.environ.pop(v, None)
WURZEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(WURZEL, "app"))
from kern import chronik, einzelheiten, entfernen, pfade, reste, schutz, spuren, update  # noqa: E402
from kern.modell import eintrag, kategorie, programm  # noqa: E402
from kern.quellen import appimage, eigene, flatpak, launcher, steam, wine  # noqa: E402


def leg(pfad, inhalt="x"):
    p = os.path.join(HEIM, pfad)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w") as f:
        f.write(inhalt)
    return p


PLATTE = os.path.realpath(tempfile.mkdtemp())


def steam_bauen():
    s = ".local/share/Steam/steamapps"
    leg(f"{s}/libraryfolders.vdf", '"libraryfolders"\n{\n "0"\n {\n  "path" "%s/.local/share/Steam"\n }\n "1"\n {\n  "path" "%s"\n }\n}' % (HEIM, PLATTE))
    def spiel(basis, nr, name, ordner):
        leg(f"{basis}/appmanifest_{nr}.acf", f'"AppState"\n{{\n "appid" "{nr}"\n "name" "{name}"\n "installdir" "{ordner}"\n "SizeOnDisk" "5000"\n}}')
        leg(f"{basis}/common/{ordner}/spiel.bin")
    spiel(s, 10, 'Held \\"Zwei\\"', "Held")
    spiel(s, 20, "Proton 10.0", "Proton 10.0")
    spiel(f"{PLATTE}/steamapps", 30, "Ferne", "Ferne")
    spiel(s, 40, "Böse", "..")
    for a in ("compatdata", "shadercache"):
        leg(f"{s}/{a}/10/f"); leg(f"{s}/{a}/999/f"); leg(f"{s}/{a}/3000000000/f")
    leg(".local/share/Steam/userdata/5/10/stand")
    leg(".local/share/applications/Held.desktop", "[Desktop Entry]\nType=Application\nName=Held\nExec=steam steam://rungameid/10\n")


class Alles(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        steam_bauen()

    def test_schutz(self):
        for p in ("bash", "linux-image-6.14.0-29-generic", "cinnamon", "nemo", "grub-efi-amd64", "cryptsetup-initramfs",
                  "nvidia-driver-580", "python3", "network-manager", "inventarium", "libc6:i386", "mintupdate", "lightdm"):
            self.assertTrue(schutz.geschuetzt(p), p)
        for p in ("vlc", "gimp", "firefox", "steam-installer", "g++", "libreoffice-writer", "hypnotix", "thunderbird"):
            self.assertFalse(schutz.geschuetzt(p), p)
        for p in ("-o", "a b", "../x", "x;rm", "", "--purge"):
            self.assertFalse(schutz.PAKETNAME.match(p), p)

    def test_verbotene_pfade(self):
        leg("Dokumente/brief"); leg("Musik/lied"); leg(".ssh/id"); leg(".config/cinnamon/x")
        os.makedirs(f"{HEIM}/.local/share/applications", exist_ok=True)
        for p in (HEIM, "/", "/etc", "/usr/bin", "/home", f"{HEIM}/.config", f"{HEIM}/.local", f"{HEIM}/.local/share", f"{HEIM}/.cache",
                  f"{HEIM}/Dokumente", f"{HEIM}/Musik", f"{HEIM}/.ssh", f"{HEIM}/../x", f"{HEIM}/.config/", "relativ", f"{HEIM}/a/../.ssh",
                  f"{HEIM}/.local/share/Steam", f"{HEIM}/.local/share/Steam/steamapps/common", f"{PLATTE}/steamapps/common", f"{PLATTE}/steamapps/common/Ferne"):
            self.assertFalse(pfade.darf_weg(p), p)
        self.assertTrue(pfade.darf_weg(f"{HEIM}/.config/vlc"))
        bib = (f"{PLATTE}/steamapps",)
        self.assertTrue(pfade.darf_weg(f"{PLATTE}/steamapps/common/Ferne", bib))
        for p in ("steamapps/common", "steamapps", "steamapps/common/../..", "anderes", "steamapps/common/a/b"):
            self.assertFalse(pfade.darf_weg(f"{PLATTE}/{p}", bib), p)

    def test_verknuepfung_schuetzt_ziel(self):
        ziel = leg("wichtig/datei")
        os.makedirs(f"{HEIM}/.config", exist_ok=True)
        os.symlink(f"{HEIM}/wichtig", f"{HEIM}/.config/link")
        pfade.loeschen(f"{HEIM}/.config/link")
        self.assertTrue(os.path.exists(ziel))
        os.symlink("/etc", f"{HEIM}/.config/etc")
        self.assertFalse(pfade.darf_weg(f"{HEIM}/.config/etc/passwd"))

    def test_steam(self):
        l = steam.scannen([])
        self.assertEqual({e["name"] for e in l}, {'Held "Zwei"', "Proton 10.0", "Ferne"})
        held = next(e for e in l if "Held" in e["name"])
        p = entfernen.planen(held, l)
        self.assertEqual(p["sperre"], "")
        arten = {os.path.relpath(r["pfad"], HEIM): r["art"] for r in p["reste"]}
        self.assertEqual(arten[".local/share/Steam/userdata/5/10"], "daten")
        self.assertEqual(arten[".local/share/Steam/steamapps/compatdata/10"], "daten")
        self.assertEqual(arten[".local/share/Steam/steamapps/shadercache/10"], "cache")
        self.assertEqual(arten[".local/share/applications/Held.desktop"], "starter")
        wahl = [i for i, r in enumerate(p["reste"]) if r["art"] == "cache"]
        r = entfernen.ausfuehren(p, held, wahl, False, lambda z: None)
        self.assertEqual(r["fehler"], [])
        s = f"{HEIM}/.local/share/Steam/steamapps"
        self.assertFalse(os.path.exists(f"{s}/common/Held") or os.path.exists(f"{s}/appmanifest_10.acf") or os.path.exists(f"{s}/shadercache/10"))
        self.assertTrue(os.path.exists(f"{s}/compatdata/10") and os.path.exists(f"{s}/common/Proton 10.0"))
        # Anderes Laufwerk
        f = next(e for e in l if e["name"] == "Ferne")
        entfernen.ausfuehren(entfernen.planen(f, l), f, [], False, lambda z: None)
        self.assertFalse(os.path.exists(f"{PLATTE}/steamapps/common/Ferne"))
        # Spurensuche: 999 ist ein Rest, 3000000000 ein Nicht-Steam-Spiel
        t = {x["pfad"]: x["an"] for x in spuren.suchen(steam.scannen([]))}
        self.assertIs(t[f"{s}/compatdata/999"], False)
        self.assertIs(t[f"{s}/shadercache/999"], True)
        self.assertNotIn(f"{s}/compatdata/3000000000", t)

    def test_reste(self):
        leg(".config/vlc/vlcrc"); leg(".cache/vlc/a"); leg(".local/share/vlc/b"); leg(".config/vlc-plugins-fremd/x"); leg(".config/GIMP/3/x")
        v = eintrag("a", "VLC", "apt", namen=["vlc"], daten={"paket": "vlc"})
        g = eintrag("b", "GIMP", "apt", namen=["gimp"])
        f = {os.path.relpath(r["pfad"], HEIM): r for r in reste.suchen(v, [v, g])}
        self.assertEqual(set(f), {".config/vlc", ".cache/vlc", ".local/share/vlc"})
        self.assertFalse(any(r["geteilt"] for r in f.values()))
        zwei = eintrag("c", "VLC neu", "appimage", namen=["VLC"])
        self.assertTrue(all(r["geteilt"] == "VLC neu" for r in reste.suchen(v, [v, zwei])))
        self.assertEqual([r["pfad"] for r in reste.suchen(g, [g])], [f"{HEIM}/.config/GIMP"])
        self.assertEqual(reste.suchen(eintrag("d", "X", "apt", namen=["python3", "config", "ssh"]), []), [])

    def test_wine(self):
        os.makedirs(f"{HEIM}/.wine/drive_c/Program Files/Notepad++", exist_ok=True)
        leg(".wine/system.reg", 'WINE REGISTRY Version 2\n\n[Software\\\\Microsoft\\\\Windows\\\\CurrentVersion\\\\Uninstall\\\\Notepad++] 1\n"DisplayName"="Notepad++"\n'
            '"InstallLocation"="C:\\\\program files\\\\Notepad++"\n"DisplayVersion"="8.8"\n\n[Software\\\\Microsoft\\\\Windows\\\\CurrentVersion\\\\Uninstall\\\\X] 1\n"DisplayName"="Wurzel"\n"InstallLocation"="C:\\\\"\n'
            '\n[Software\\\\Anderes] 1\n"DisplayName"="Nein"\n')
        l = {e["name"]: e for e in wine.scannen([])}
        self.assertEqual(set(l), {"Notepad++", "Wurzel"})
        self.assertEqual(l["Notepad++"]["daten"]["ordner"], f"{HEIM}/.wine/drive_c/Program Files/Notepad++")
        self.assertEqual(l["Wurzel"]["daten"]["ordner"], "")

    def test_appimage_und_eigene(self):
        a = leg("Anwendungen/krita-5.2.14-x86_64.AppImage")
        leg(".local/share/applications/krita.desktop", f"[Desktop Entry]\nType=Application\nName=Krita\nExec={a} %F\nCategories=Graphics;\n")
        prog = leg("Spiele/Pilz/bin/pilz"); leg("Spiele/Anderes/x"); einzel = leg("bin/werkzeug")
        for d, x in (("pilz", prog), ("werkzeug", einzel), ("weg", f"{HEIM}/gibtsnicht"), ("platte", "/media/eser/Ext/spiel")):
            leg(f".local/share/applications/{d}.desktop", f"[Desktop Entry]\nType=Application\nName={d}\nExec={x}\nCategories=Game;\n")
        b = appimage.scannen([])
        self.assertEqual([(e["name"], e["version"], e["kategorie"]) for e in b], [("Krita", "5.2.14", "grafik")])
        l = {e["name"]: e for e in eigene.scannen(b) if e["id"].startswith("eigene:" + HEIM)}
        self.assertEqual(l["pilz"]["daten"]["ordner"], f"{HEIM}/Spiele/Pilz")
        self.assertEqual(l["werkzeug"]["daten"]["ordner"], "")
        self.assertNotIn("weg", l)
        self.assertEqual([n for _, n in eigene.kaputte_starter()], ["weg"])

    def test_kleinteile(self):
        self.assertEqual(flatpak.bytes_aus("1,2\u00a0GB"), 1200000000)
        self.assertEqual(kategorie({"Categories": "AudioVideo;Game;"}), "spiele")
        self.assertEqual(kategorie({"Categories": "GTK;Settings;Utility;"}), "system")
        self.assertTrue(programm({"Exec": "env A=1 sh -c x"}).endswith("sh"))
        self.assertTrue(update.zahl("1.10.0") > update.zahl("1.9.3"))
        leg(".config/heroic/legendaryConfig/legendary/installed.json", json.dumps({"A": {"title": "Epos", "install_path": HEIM + "/Spiele/Anderes", "install_size": 7}}))
        os.makedirs(HEIM + "/Spiele/Anderes", exist_ok=True)
        self.assertEqual([(e["name"], e["launcher"]) for e in launcher.scannen([])], [("Epos", "Heroic")])

    def test_mehrere(self):
        eintraege = [eintrag(f"apt:{n}", n.upper(), "apt", namen=[n], daten={"paket": n}) for n in ("eins", "zwei", "drei")]
        datei = leg("Anwendungen/app.AppImage"); leg(".config/eins/a"); leg(".cache/eins/a")
        bild = eintrag("appimage:x", "Bild", "appimage", namen=["bildx"], daten={"datei": datei, "starter": []})
        fest = eintrag("apt:bash", "Bash", "apt", schutz="Wichtig", daten={"paket": "bash"})
        alle, gefragt, auftraege = eintraege + [bild, fest], [], []

        def apt_plan(ziele):
            gefragt.append(list(ziele))
            return {"pakete": [{"name": n, "groesse": 10, "text": "", "ziel": n in ziele} for n in [*ziele, "lose", "drei"]], "neu": [], "manuell": [], "sperre": "", "hinweise": []}

        einzeln = entfernen.planen
        with unittest.mock.patch.object(entfernen.apt, "plan", apt_plan):
            p = entfernen.planen_viele([*eintraege[:2], bild, fest], alle, einzeln, apt_plan)
        self.assertEqual(gefragt[-1], ["eins", "zwei"])                     # zusammen gerechnet, nicht einzeln
        self.assertEqual([t["name"] for t in p["teile"]], ["EINS", "ZWEI", "Bild"])
        self.assertEqual([x["name"] for x in p["ausgelassen"]], ["Bash"])
        self.assertEqual(p["auch"], ["DREI"])
        wahl = {"apt:eins": [i for i, r in enumerate(p["teile"][0]["reste"])]}
        with unittest.mock.patch.object(entfernen, "als_root", lambda a, m: auftraege.append(a)):
            r = entfernen.ausfuehren_viele(p, {e["id"]: e for e in alle}, wahl, True, lambda z: None)
        self.assertEqual(len(auftraege), 1)                                 # ein Auftrag, ein Passwort
        self.assertEqual(sorted(auftraege[0]["entfernen"]), ["drei", "eins", "lose", "zwei"])
        self.assertEqual((r["weg"], r["fehler"]), (["apt:eins", "apt:zwei", "appimage:x"], []))
        self.assertGreaterEqual(r["befreit"], 40)
        self.assertFalse(os.path.exists(datei) or os.path.exists(f"{HEIM}/.config/eins"))

        # Scheitert apt, bleiben auch die Einstellungen dieser Programme
        leg(".config/eins/a"); datei = leg("Anwendungen/app.AppImage")
        with unittest.mock.patch.object(entfernen.apt, "plan", apt_plan):
            p = entfernen.planen_viele([eintraege[0], bild], alle, einzeln, apt_plan)

        def kaputt(a, m):
            raise RuntimeError("gesperrt")
        with unittest.mock.patch.object(entfernen, "als_root", kaputt):
            r = entfernen.ausfuehren_viele(p, {e["id"]: e for e in alle}, {"apt:eins": [0]}, True, lambda z: None)
        self.assertEqual((r["weg"], len(r["fehler"])), (["appimage:x"], 1))
        self.assertTrue(os.path.exists(f"{HEIM}/.config/eins/a"))

    def test_einzelheiten(self):
        heute = time.strftime("%Y-%m-%d %H:%M:%S")
        log = leg("log/dpkg.log", f"{heute} install neu:amd64 <none> 1.0\n{heute} status installed neu:amd64 1.0\n{heute} upgrade alt:amd64 1 2\n")
        with gzip.open(log + ".2.gz", "wt") as f:
            f.write("2025-01-05 10:00:00 startup archives unpack\n2025-01-05 10:00:01 install mittel:all <none> 1\nkaputt\n")
        seit, beginn = einzelheiten.installiert_seit(log + "*")
        self.assertEqual(set(seit), {"neu", "mittel"})
        self.assertEqual(time.strftime("%Y-%m-%d", time.localtime(beginn)), "2025-01-05")
        for n, mehr in (("vlc", ""), ("aus", "Hidden=true\n"), ("aus2", "X-GNOME-Autostart-enabled=false\n")):
            leg(f"auto/{n}.desktop", f"[Desktop Entry]\nType=Application\nName={n}\nExec=/usr/bin/env\n{mehr}")
        leg("auto2/aus.desktop", "[Desktop Entry]\nType=Application\nName=aus\nExec=/bin/true\n")
        self.assertEqual(einzelheiten.autostart((f"{HEIM}/auto", f"{HEIM}/auto2"))[0], {"vlc"})      # der eigene Eintrag schaltet den des Systems ab
        leg(".config/einsx/a", "x" * 9000); leg(".cache/einsx/b", "x" * 50000); leg(".config/gemeinsam/a", "x" * 9000)
        a = eintrag("apt:einsx", "Eins", "apt", namen=["einsx", "gemeinsam"], datum=5, daten={"paket": "einsx"})
        b = eintrag("apt:zweix", "Zwei", "apt", namen=["zweix", "gemeinsam"], datum=5, daten={"paket": "zweix"})
        einzelheiten.ergaenzen([a, b])
        self.assertTrue(a["cache_gr"] > a["daten_gr"] > 0)
        self.assertEqual((b["cache_gr"], b["daten_gr"]), (0, 0))              # Geteiltes zählt bei keinem
        self.assertTrue(any(x["geteilt"] for x in b["ablage"]))
        alt = leg("ausgepackt/datei"); os.utime(alt, (5, 5))
        self.assertNotEqual(einzelheiten.angelegt([alt, "/gibt/es/nicht"]).get(alt), 5)
        self.assertTrue(all("pfad" in x for x in a["ablage"]) and a["orte"] == [])

    def test_eigenes(self):
        chronik.eigenes_merken({"notizen": {"apt:a": "für die Arbeit"}, "kategorien": {"apt:a": "buero", "apt:b": "quatsch"}})
        self.assertEqual(chronik.eigenes(), {"notizen": {"apt:a": "für die Arbeit"}, "kategorien": {"apt:a": "buero"}})
        chronik._schreiben(chronik.INVENTAR, {"format": 1, "zeit": 1, "eintraege": []})
        self.assertTrue(chronik.inventar() is None and chronik.inventar_veraltet())

    def test_helfer_weist_unfug_ab(self):
        if os.geteuid() != 0:
            self.skipTest("nur als root sinnvoll")
        for a in ({"aktion": "pakete", "entfernen": ["bash"], "neu": [], "manuell": []}, {"aktion": "pakete", "entfernen": ["--yes"], "neu": [], "manuell": []},
                  {"aktion": "pakete", "entfernen": [], "neu": [], "manuell": []}, {"aktion": "ordner", "pfade": ["/opt"]}, {"aktion": "ordner", "pfade": ["/opt/../etc"]},
                  {"aktion": "ordner", "pfade": ["/usr/local/share/applications/../../x.desktop"]}, {"aktion": "update", "deb": "/etc/hostname", "sha256": "0"}, {"aktion": "main"}, []):
            p = subprocess.run([sys.executable, os.path.join(WURZEL, "paket/helfer")], input=json.dumps(a), capture_output=True, text=True)
            self.assertEqual(p.returncode, 1, a)
            self.assertIn("FEHLER", p.stdout)


if __name__ == "__main__":
    unittest.main()
