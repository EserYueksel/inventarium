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
  apps() {
    const jetzt = Date.now() / 1000;
    return ROH.split("\n").map((z, i) => {
      const [name, kat, her, mb, nutzung, da, chip, extra, version, firma, text] = z.split("|"), [p, d, c] = mb.split(",").map(x => x * 1e6);
      const kennung = "de.beispiel." + name.replace(/[^A-Za-z]/g, ""), ort = (art, pfad, groesse) => ({ art, pfad, groesse, geteilt: false, gesperrt: false });
      const orte = [her === "brew" ? ort("Programm", "/opt/homebrew/Cellar/" + name.toLowerCase(), p) : her === "steam" ? ort("Spielordner", "~/Library/Application Support/Steam/steamapps/common/" + name, p) : ort("Programm", `/Applications/${name}.app`, p)];
      if (d) orte.push(ort("Daten", "~/Library/Application Support/" + name, d)); if (c) orte.push(ort("Cache", "~/Library/Caches/" + kennung, c));
      return { id: "uebung" + i, name, kat, her, p, d, c, benutzt: +nutzung < 0 ? 0 : jetzt - nutzung * 86400 - 60, seit: jetzt - da * 86400, chip, auto: extra.includes("a"), dienst: extra.includes("d"), version, firma, text, kennung, orte, bild: uebungsSymbol({ id: i, kat }) };
    });
  },
  async antworte(a) {
    const warte = ms => new Promise(f => setTimeout(f, ms)), quellen = ["Programme-Ordner", "Homebrew", "Steam-Spiele", "Ordner zuordnen", "Symbole"];
    const alles = () => ({ apps: this.apps(), zeit: Date.now() / 1000, vollzugriff: !location.hash.includes("ohne"), platte: { gesamt: 994e9, frei: 512e9 } });
    if (a.was === "start") return { version: "Übung", quellen, heim: "/Users/du", eigenes: { notizen: {}, kategorien: {}, farbe: "mitternacht", ton: false, voll: true, bewegung: true }, letzter: location.hash.includes("stand") ? { zeit: 1, anzahl: 49 } : null };
    if (a.was === "scan") { for (let nr = 0; nr < quellen.length; nr++) { ereignis("scan", { nr, stand: "sucht" }); await warte(260); ereignis("scan", { nr, stand: "fertig", anzahl: [36, 7, 5, 142, 49][nr] }); } return alles(); }
    if (a.was === "laden") return alles();
    return {};
  },
};
