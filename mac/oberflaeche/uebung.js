"use strict";
/* Übungsmodus: Im Browser geöffnet, ohne den Mac-Teil dahinter, zeigt die Oberfläche erfundene Programme.
   Felder: Name | Kategorie | Herkunft | Programm, Daten, Cache in MB | zuletzt benutzt vor Tagen (-1 = unbekannt)
   | installiert vor Tagen | Chip | a=Autostart d=Dienst | Version | Hersteller | Beschreibung */
const ROH = `Sternenpfad Online|spiele|steam|86400,1240,3100|2|210|u||4.2.1|Nordlicht Spiele|Rollenspiel zwischen fernen Monden
Dampfwelt Tycoon|spiele|steam|9300,85,410|41|520|i||1.18|Kesselhaus|Baue eine Stadt, die nur mit Dampf läuft
Pilzretter|spiele|direkt|410,6,0|388|700|i||0.9|Waldkante|Kleines Hüpfspiel mit großen Pilzen
Nebelküste|spiele|steam|31200,640,1900|9|64|a||2.0.4|Leuchtturm Studio|Ruhiges Abenteuer an einer Küste im Nebel
Kartenkönig|spiele|store|220,14,8|130|410|u||3.3|Blattwerk|Kartenspiele für lange Zugfahrten
Turm und Tal|spiele|steam|14800,210,520|505|900|i||1.0.7|Steinbruch Spiele|Verteidige ein Tal mit viel zu kleinen Türmen
Fuchsbrowser|internet|direkt|340,2900,4200|0|800|u|a|146.0|Fuchsbau|Browser mit sehr vielen offenen Tabs
Brieftaube|internet|store|120,6800,310|0|640|a|a|12.4|Taubenschlag|E-Mail für mehrere Postfächer
Plauderkiste|internet|direkt|410,1900,2600|1|350|a|ad|7.82|Kiste e. V.|Nachrichten und Gruppen
Wolkenfach|internet|direkt|280,140,920|0|300|a|ad|5.1|Himmelwerk|Gleicht Ordner zwischen Geräten ab
Saugnapf|internet|brew|36,4,0|220|480|u||4.0.5|Freie Gruppe|Lädt große Dateien in Ruhe herunter
Pixelschmiede|grafik|direkt|1180,420,760|3|240|a||3.0.6|Schmiede|Bilder bearbeiten, Ebene für Ebene
Lichtkasten|grafik|store|890,18400,2100|6|420|a||8.2|Blende Acht|Sortiert und entwickelt Fotos
Strichmännchen|grafik|store|95,30,12|17|90|a||2.7|Papierflieger|Schnelle Skizzen mit dem Finger
Vektorix|grafik|direkt|640,55,180|412|830|i||1.3|Kurvenreich|Logos und Zeichnungen aus Linien
Schallplatte|medien|store|160,9400,1300|0|560|a|a|6.0|Rille|Musik hören und sammeln
Filmrolle|medien|direkt|2400,31800,8700|12|180|a||11.1|Schnittraum|Videoschnitt für Urlaub und mehr
Hörbar|medien|store|88,5200,140|4|150|u||4.4|Ohrensessel|Hörbücher mit Lesezeichen
Allesspieler|medien|brew|74,3,6|26|610|u||3.0.20|Freie Gruppe|Spielt so gut wie jede Datei
Tonspur|medien|direkt|310,2200,90|71|330|a||3.7|Studio Kellerloch|Nimmt auf und schneidet Ton
Schreibstube|buero|store|1400,620,340|1|700|a||16.9|Federkiel|Briefe, Berichte und lange Texte
Zahlenwerk|buero|store|1250,210,190|2|700|a||16.9|Federkiel|Tabellen, Rechnungen und Budgets
Zettelkasten|buero|direkt|290,3400,510|0|260|a|a|1.11|Kasten und Söhne|Notizen, die sich gegenseitig kennen
Kalenderblatt|buero|store|45,60,22|0|400|a|a|9.1|Abreißer|Termine auf einen Blick
Belegbuch|buero|direkt|180,940,35|8|120|u||2.2|Soll und Haben|Ordnet Quittungen und Rechnungen
Codewerk|entwicklung|direkt|620,1700,2900|0|500|a||1.108|Klammer Zu|Schreibt und prüft Programmcode
Spielbaukasten|entwicklung|direkt|210,2600,1900|5|380|u||4.7|Freie Gruppe|Baut 2D- und 3D-Spiele
Containerhafen|entwicklung|direkt|2100,42600,5300|33|290|a|ad|4.38|Kai Neun|Startet Programme in eigenen Kisten
Bücherwurm DB|entwicklung|brew|240,1300,0|96|310|a|d|17.2|Freie Gruppe|Datenbank im Hintergrund
Vokabelheft|bildung|store|130,410,60|0|190|a||5.5|Eselsohr|Lernt Wörter mit dir, jeden Tag ein paar
Sternkarte|bildung|store|940,120,75|160|450|u||3.1|Himmelwerk|Zeigt den Nachthimmel über dir
Atlas Junior|bildung|direkt|1600,20,15|640|1100|i||2.0|Globus Verlag|Länder und Flüsse für Kinder
Packesel|werkzeuge|store|28,1,2|14|600|u||4.3|Hufeisen|Packt und entpackt Archive
Tresorfach|werkzeuge|store|150,45,18|0|720|a|a|8.9|Riegel|Merkt sich Passwörter, damit du es nicht musst
Fensterputzer|werkzeuge|direkt|22,1,0|0|210|a|a|1.6|Kantenlos|Ordnet Fenster mit einer Taste
Bildfänger|werkzeuge|direkt|64,780,30|3|140|a|a|5.0|Blende Acht|Macht Bildschirmfotos und Notizen darauf
Umrechner|werkzeuge|store|12,0,1|290|530|i||1.2|Papierflieger|Längen, Währungen und Löffel
Rippchen|terminal|brew|7,0,0|-1|400|a||14.1|Freie Gruppe|Durchsucht Dateien sehr schnell
Versionsheft|terminal|brew|54,2,0|-1|500|a||2.52|Freie Gruppe|Merkt sich jeden Stand deines Codes
Filmwerkzeug|terminal|brew|68,0,0|-1|260|a||8.0|Freie Gruppe|Wandelt Videos und Töne um
Schlangensprache|terminal|brew|310,1900,640|-1|480|a||3.14|Freie Gruppe|Programmiersprache mit vielen Paketen
Prozesswächter|terminal|brew|1,0,0|-1|22|a||3.4|Freie Gruppe|Zeigt, was den Rechner beschäftigt
Lüfterblick|system|direkt|18,3,1|0|160|a|ad|4.0|Kühlrippe|Temperaturen in der Menüleiste
Druckerhilfe|system|direkt|420,15,40|580|980|i|d|10.2|Tintenfass|Gehört zu einem Drucker, den es noch gibt
Mausgefühl|system|direkt|75,2,1|0|230|u|ad|3.0|Kühlrippe|Stellt Maustasten und Tempo ein
Spielstarter|system|steam|1350,980,1400|2|560|u|a|2026.12|Kesselhaus|Startet und aktualisiert deine Spiele
Gartenplaner|sonstiges|direkt|260,35,20|18|19|a||1.4|Grüner Daumen|Was wächst wo, und wann wird gegossen
Rezeptkiste|sonstiges|store|110,740,85|7|25|a||6.3|Löffelstiel|Rezepte sammeln und einkaufen
Stammbaum|sonstiges|direkt|190,520,10|455|860|i||7.1|Wurzelwerk|Familie über Generationen`;
const symbole = {};
function uebungsSymbol(a) {
  if (!symbole[a.id]) {
    const c = leinwand(20, 20), g = c.getContext("2d"), r = zufall(a.id * 971 + 37); r(); r();
    const hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`, h = r() * 360, h2 = h + 25 + r() * 40, alle = Object.keys(ZEICHEN);
    for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) {
      const ecke = Math.min(x, 19 - x) + Math.min(y, 19 - y); if (ecke < 3) continue;
      const rand = ecke === 3 || x === 0 || y === 0 || x === 19 || y === 19, v = (x + y) / 38;
      g.fillStyle = rand ? hsl(h2, 45, 16) : y === 1 || x === 1 ? hsl(h, 75, 78) : (v * 8 % 1) > ((x + y * 2) % 2 ? .75 : .25) ? hsl(h, 62, 56 - v * 24) : hsl(h2, 62, 50 - v * 22);
      g.fillRect(x, y, 1, 1);
    }
    const name = r() < .6 ? a.kat : alle[1 + r() * 11 | 0];
    g.drawImage(zeichen(name, "#f6f2e6"), 4, 4);
    symbole[a.id] = c.toDataURL();
  }
  return symbole[a.id];
}
const Uebung = {
  fort: new Set(), buch: [["Mondkamera", 40, 212e6, 0, ["/Applications/Mondkamera.app"]], ["teekanne", 75, 0, 18e6, ["/opt/homebrew/Cellar/teekanne"]], ["Spurensuche", 76, 3.1e9, 0, ["/Users/du/Library/Caches/de.beispiel.altbau", "/Users/du/Library/Logs/de.beispiel.altbau"]]].map(([name, t, papierkorb, befreit, orte]) => ({ name, zeit: Date.now() / 1000 - t * 86400, papierkorb, befreit, orte })), papier: 0, geputzt: false,
  funde() {
    const jetzt = Date.now() / 1000, f = (titel, art, pfad, mb, tage, sicher, text, mehr) => ({ gruppe: titel, titel, art, pfad: "/Users/du/Library/" + pfad, groesse: mb * 1e6, zuletzt: jetzt - tage * 86400, sicher, an: sicher && !/Daten/.test(art), text, brew: [], ...mehr });
    const weg = "Das Programm dazu gibt es hier nicht mehr", vage = "Vom selben Hersteller ist noch ein Programm da";
    return [f("Mondkamera", "Daten", "Application Support/Mondkamera", 6400, 720, true, weg), f("Mondkamera", "Cache", "Caches/de.beispiel.mondkamera", 1900, 720, true, weg), f("Mondkamera", "Einstellungen", "Preferences/de.beispiel.mondkamera.plist", .02, 720, true, weg),
      f("Notizfuchs", "Cache", "Caches/de.beispiel.notizfuchs", 830, 410, true, weg), f("Notizfuchs", "Hintergrunddienst", "LaunchAgents/de.beispiel.notizfuchs.plist", .01, 410, true, "Startet etwas, das fehlt"), f("Notizfuchs", "Fensterzustand", "Saved Application State/de.beispiel.notizfuchs.savedState", .3, 410, true, weg),
      f("Homebrew", "Bausteine", "", 212, 0, true, "Braucht kein Programm mehr: teekanne, zahnrad, alter-filter. Homebrew löscht sie ohne Papierkorb", { an: false, brew: ["x"], zuletzt: 0 }),
      f("Skizzenblock", "Daten", "Application Support/Skizzenblock", 540, 300, false, "Nur am Namen erkannt"), f("Druckvorlagen", "Daten", "Application Support/de.beispiel.druckvorlagen", 95, 980, false, vage)];
  },
  plan(id) {
    const a = this.apps().find(x => x.id === id), rest = (art, pfad, groesse, stufe, grund = "") => ({ art, pfad, groesse, stufe, grund }), haupt = a.orte.filter(o => /Programm|Spielordner/.test(o.art)), brew = a.her === "brew";
    const reste = a.orte.filter(o => !haupt.includes(o)).map(o => rest(o.art, o.pfad, o.groesse, o.art === "Daten" ? "alles" : "normal"));
    if (!brew) reste.push(rest("Einstellungen", "~/Library/Preferences/" + a.kennung + ".plist", 24e3, "normal"));
    if (a.dienst) reste.push(rest("Hintergrunddienst", "~/Library/LaunchAgents/" + a.kennung + ".plist", 4e3, "normal"));
    if (a.firma === "Federkiel") reste.push(rest("Gruppendaten", "~/Library/Group Containers/FEDERKIEL.office", 31e6, "bleibt", "Nutzen auch andere Programme"));
    return { id: "plan", app: id, haupt: haupt.map(o => rest(o.art, o.pfad, o.groesse, "normal")), reste, hinweise: brew ? ["Das Programm entfernt Homebrew selbst, also ohne Papierkorb."] : [], sperre: "", laeuft: location.hash.includes("laeuft") && !this.beendet, brew: brew ? ["x"] : [], brewPfad: "" };
  },
  apps() {
    const jetzt = Date.now() / 1000;
    return ROH.split("\n").map((z, i) => {
      const [name, kat, her, mb, nutzung, da, chip, extra, version, firma, text] = z.split("|"), [p, d, c] = mb.split(",").map(x => x * 1e6);
      const kennung = "de.beispiel." + name.replace(/[^A-Za-z]/g, ""), ort = (art, pfad, groesse) => ({ art, pfad, groesse, geteilt: false, gesperrt: false });
      const orte = [her === "brew" ? ort("Programm", "/opt/homebrew/Cellar/" + name.toLowerCase(), p) : her === "steam" ? ort("Spielordner", "~/Library/Application Support/Steam/steamapps/common/" + name, p) : ort("Programm", `/Applications/${name}.app`, p)];
      if (d) orte.push(ort("Daten", "~/Library/Application Support/" + name, d)); if (c) orte.push(ort("Cache", "~/Library/Caches/" + kennung, c));
      return { id: "uebung" + i, name, kat, her, p, d, c, benutzt: +nutzung < 0 ? 0 : jetzt - nutzung * 86400 - 60, seit: jetzt - da * 86400, chip, auto: extra.includes("a"), dienst: extra.includes("d"), version, firma, text, kennung, orte, bild: uebungsSymbol({ id: i, kat }) };
    }).filter(a => !this.fort.has(a.id));
  },
  async antworte(a) {
    const warte = ms => new Promise(f => setTimeout(f, ms)), quellen = ["Programme-Ordner", "Homebrew", "Steam-Spiele", "Ordner zuordnen", "Symbole"];
    const alles = () => ({ apps: this.apps(), zeit: Date.now() / 1000, vollzugriff: !location.hash.includes("ohne"), platte: { gesamt: 994e9, frei: 512e9 } });
    if (a.was === "start") return { version: "Übung", quellen, heim: "/Users/du", eigenes: { notizen: {}, kategorien: {}, farbe: "mitternacht", ton: false, voll: true }, letzter: location.hash.includes("stand") ? { zeit: 1, anzahl: 49 } : null };
    if (a.was === "scan") { for (let nr = 0; nr < quellen.length; nr++) { ereignis("scan", { nr, stand: "sucht" }); await warte(260); ereignis("scan", { nr, stand: "fertig", anzahl: [36, 7, 5, 142, 49][nr] }); } return alles(); }
    if (a.was === "laden") return alles();
    if (a.was === "chronik") return { chronik: this.buch };
    if (a.was === "update_suchen") return location.hash.includes("update") ? { neu: true, version: "9.9.9", notizen: "- **Neu:** Ein Beispiel-Update aus dem Übungsmodus.\n- Noch ein Punkt." } : { neu: false };
    if (a.was === "update_einspielen") { for (const zeile of ["Lade Version 9.9.9", "Prüfe die Datei", "Tausche die App"]) { ereignis("arbeit", { zeile }); await warte(400); } return {}; }
    if (a.was === "neustart") { location.reload(); return {}; }
    if (a.was === "plan") return this.plan(a.programm);
    if (a.was === "programm_beenden") { this.beendet = true; return this.plan(a.programm); }
    if (a.was === "plan_viele" || a.was === "viele_beenden") { if (a.was === "viele_beenden") this.beendet = true; const alle = this.apps(); this.sammel = { id: "viele", teile: a.programme.map(id => ({ name: alle.find(x => x.id === id).name, plan: this.plan(id) })), ausgelassen: [] }; this.sammel.teile.slice(1).forEach(t => { t.plan.laeuft = false; }); return this.sammel; }
    if (a.was === "entfernen_viele") { let befreit = 0, papierkorb = 0; for (const { name, plan: p } of this.sammel.teile) { ereignis("arbeit", { zeile: name }); await warte(400); const g = [...p.haupt, ...a.auswahl[p.app].map(i => p.reste[i])].reduce((s, x) => s + x.groesse, 0); if (p.brew.length) befreit += g; else papierkorb += g; this.fort.add(p.app); } return { ...alles(), befreit, papierkorb, fehler: [], ids: this.sammel.teile.map(t => t.plan.app) }; }
    if (a.was === "spuren") { await warte(500); return { funde: this.geputzt ? [] : this.funde(), vollzugriff: !location.hash.includes("ohne") }; }
    if (a.was === "entfernen") { const p = this.letzter = this.plan(Z.wahl), dran = [...p.haupt, ...a.auswahl.map(i => p.reste[i])]; for (const x of dran) { ereignis("arbeit", { zeile: x.pfad.split("/").pop() }); await warte(450); } this.fort.add(p.app); const g = dran.reduce((s, x) => s + x.groesse, 0); return { ...alles(), befreit: p.brew.length ? g : 0, papierkorb: p.brew.length ? 0 : g, fehler: [] }; }
    if (a.was === "spuren_weg") { const l = this.funde().filter((_, i) => a.auswahl.includes(i)); for (const x of l) { ereignis("arbeit", { zeile: x.pfad.split("/").pop() }); await warte(300); } this.geputzt = true; return { ...alles(), befreit: 0, papierkorb: l.reduce((s, x) => s + x.groesse, 0), fehler: [] }; }
    return {};
  },
};
