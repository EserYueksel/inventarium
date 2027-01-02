"""Malt alle Bilder für die README aus den Pixelgrafiken der App (app/oberflaeche/bild.js).

Braucht: pip install playwright pillow, dazu Chrome. Aufruf: python3 docs/bilder-malen.py
Die Bildschirmfotos (app-*.png) entstehen getrennt mit tests/bild.py --demo.
"""
import base64
import io
import pathlib

from PIL import Image
from playwright.sync_api import sync_playwright

WURZEL = pathlib.Path(__file__).resolve().parent.parent
ZIEL = WURZEL / "docs/bilder"
BILDER_JE_SEKUNDE = 10

SEITE = """<!DOCTYPE html><meta charset=utf-8><style>
@font-face{font-family:Pixelify;font-weight:700;src:url(app/oberflaeche/schrift/pixelify-sans-latin-700-normal.woff2)}
@font-face{font-family:Jersey;src:url(app/oberflaeche/schrift/jersey-15-latin-400-normal.woff2)}
body{margin:0;font:700 20px Pixelify}canvas{display:block}</style><p>Äx</p>
<script src="app/oberflaeche/bild.js"></script>
<script src="mac/oberflaeche/kern.js"></script>
<script>
Buehne.an = false;
const flaeche = (b, h) => { const c = document.createElement("canvas"); c.style.cssText = `width:${b}px;height:${h}px`; document.body.append(c); return c; };
const daten = c => c.toDataURL();
function schrift(g, text, x, y, gr, farbe, tiefen = []) {      // harte Pixelkanten: zeichnen, dann Alpha abschneiden
  const c = leinwand(g.canvas.width, gr * 2), k = c.getContext("2d"); k.font = `700 ${gr}px Pixelify`; k.textBaseline = "top"; k.textAlign = "center"; k.fillStyle = "#fff"; k.fillText(text, x, 2);
  const d = k.getImageData(0, 0, c.width, c.height); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0; k.putImageData(d, 0, 0);
  const ebene = f => { const e = leinwand(c.width, c.height), q = e.getContext("2d"); q.drawImage(c, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = f; q.fillRect(0, 0, e.width, e.height); return e; };
  tiefen.forEach((f, i) => g.drawImage(ebene(f), 0, y + tiefen.length - i)); g.drawImage(ebene(farbe), 0, y);
}
let stadt, werk = {};
function kopf(i, n) {
  if (!stadt) { stadt = new Stadt(flaeche(1280, 420)); stadt.bauen(); stadt.b0 = luftschiff; }
  const t = i / 10, p = i / n * 2 * Math.PI, g = stadt.c.getContext("2d");
  const altes = luftschiff; luftschiff = (g, x, y, t) => altes(g, stadt.b * .73 + Math.sin(p) * 7, stadt.h * .47, p);   // schwebt auf der Stelle, damit die Schleife nicht springt
  stadt.malen(t + 2); luftschiff = altes;
  schrift(g, "Inventarium", stadt.b / 2, 30, 66, "#fff6d8", ["#1c0f22", "#7a4a1c", "#7a4a1c", "#d9a441", "#d9a441"]);
  return daten(stadt.c);
}
function szene(art, i) {
  if (!werk[art]) { const c = flaeche(1040, 225); werk[art] = art === "lampe" ? new Stadt(c) : new Werkstatt(c, art !== "ruhe"); werk[art].art = art; werk[art].zahlen = { spiele: 9, internet: 12, grafik: 6, medien: 8, buero: 7, entwicklung: 4, bildung: 2, werkzeuge: 9, terminal: 14, system: 11, sonstiges: 3 }; }
  const s = werk[art], T = { lampe: 4 * Math.PI, besen: 2 * Math.PI / 1.1, jubel: 4, ruhe: 9 }[art];
  if (art === "ruhe") { const k = Object.keys(KAT).slice(1); s.wahl = k[Math.floor(i / 9) % 11]; s.x = s.ziel = s.b ? 17 + (Math.floor(i / 9) % 11) * 16 : 17; }
  if (art === "besen") { let z = 7 + i; Math.random = () => (z = (z * 16807) % 2147483647) / 2147483647; }
  s.malen(art === "jubel" ? i / 10 : (art === "lampe" ? i / 5 : i / 10) + 1); return daten(s.c);
}
let kern;
function kernbild(i, n) {                                    // Speicherkern des Macs: Kristall wechselt durch die Kategorien
  if (!kern) { kern = new Speicherkern(flaeche(1280, 460), true); kern.platz = .5; kern.setzen(.62, .36); kern.ist = .62; kern.istP = .36; kern.tempo = 2; kern.dreh = 0; }
  let z = 99 + i * 7; Math.random = () => (z = (z * 16807) % 2147483647) / 2147483647;
  const k = Object.keys(KAT).slice(1); kern.wahl = k[Math.floor(i / n * 7) % 7]; Buehne.an = true; kern.malen(i / 10 + 1); Buehne.an = false; return daten(kern.c);
}
function rahmen(g, b, h, oben = "#1b2fa8", mitte = "#0d1566", unten = "#04062b") {
  const v = g.createLinearGradient(0, 0, b, h); v.addColorStop(0, oben); v.addColorStop(.5, mitte); v.addColorStop(1, unten);
  const e = (x, y, w, k, f) => { g.fillStyle = f; g.fillRect(x + 1, y, w - 2, k); g.fillRect(x, y + 1, w, k - 2); };
  e(0, 0, b, h, "#1a1c2c"); e(1, 1, b - 2, h - 2, "#d9ddec"); e(2, 2, b - 4, h - 4, "#454c70"); e(3, 3, b - 6, h - 6, v);
}
function knopf(text, b, zeiger) {                            // Rahmen grob, Schrift in voller Auflösung
  const k = leinwand(b, 24), q = k.getContext("2d"); rahmen(q, b, 24); if (zeiger) kristall(q, 8, 5, "#86efa0");
  const c = leinwand(b * 3, 72), g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(k, 0, 0, b * 3, 72);
  g.font = "36px Jersey"; g.textAlign = "center"; g.textBaseline = "middle"; const x = (b / 2 + (zeiger ? 9 : 0)) * 3;
  g.fillStyle = "#02031a"; g.fillText(text, x + 3, 39); g.fillStyle = zeiger ? "#ffd66b" : "#ffffff"; g.fillText(text, x, 36); return daten(c);
}
function kachel(name, farbe) { const c = leinwand(20, 20), g = c.getContext("2d"); rahmen(g, 20, 20); g.drawImage(zeichen(name, farbe), 4, 4); return daten(c); }
function stein(farbe) { const c = leinwand(13, 16); kristall(c.getContext("2d"), 1, 1, farbe); return daten(c); }
function kurbel() { const c = leinwand(40, 42), g = c.getContext("2d"); malKurbel(g, 18, 41, 1.5, "ruhe"); return daten(c); }
</script>"""


def main():
    ZIEL.mkdir(parents=True, exist_ok=True)
    seite = WURZEL / "_bilder.html"
    seite.write_text(SEITE, encoding="utf-8")
    try:
        with sync_playwright() as p:
            chrome = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--allow-file-access-from-files", "--no-sandbox"])
            s = chrome.new_page(viewport={"width": 1400, "height": 900})
            s.goto(seite.as_uri())
            s.evaluate("Promise.all([document.fonts.load('700 20px Pixelify'), document.fonts.load('36px Jersey')]).then(()=>1)")

            def bild(js):
                return Image.open(io.BytesIO(base64.b64decode(s.evaluate(js).split(",")[1]))).convert("RGBA")

            def png(name, js, mal):
                b = bild(js)
                b.resize((b.width * mal, b.height * mal), Image.NEAREST).save(ZIEL / f"{name}.png", optimize=True)

            def gif(name, js, n, mal, takt=BILDER_JE_SEKUNDE):
                # Eine gemeinsame Palette für alle Bilder, damit nichts flimmert
                alle = [bild(js.replace("#i", str(i)).replace("#n", str(n))).convert("RGB") for i in range(n)]
                probe = Image.new("RGB", (alle[0].width, alle[0].height * 4))
                for k in range(4):
                    probe.paste(alle[k * n // 4], (0, k * alle[0].height))
                palette = probe.quantize(200, dither=Image.Dither.NONE)
                alle = [b.quantize(palette=palette, dither=Image.Dither.NONE).resize((b.width * mal, b.height * mal), Image.NEAREST) for b in alle]
                alle[0].save(ZIEL / f"{name}.gif", save_all=True, append_images=alle[1:], duration=1000 // takt, loop=0, optimize=False, disposal=1)

            gif("kopf", "kopf(#i,#n)", 60, 2)
            gif("schritt-scannen", "szene('lampe',#i)", 63, 2, 5)
            gif("schritt-stoebern", "szene('ruhe',#i)", 99, 2)
            gif("schritt-aufraeumen", "szene('besen',#i)", 57, 2)
            gif("schritt-freuen", "szene('jubel',#i)", 40, 2)
            gif("mac-kern", "kernbild(#i,#n)", 84, 3)
            for name, text, breite, an in (("knopf-laden", "Herunterladen", 98, 1), ("knopf-ueben", "Gefahrlos üben", 88, 0), ("knopf-sprache", "English", 56, 0),
                                           ("knopf-laden-en", "Download", 80, 1), ("knopf-ueben-en", "Try it safely", 80, 0), ("knopf-sprache-en", "Deutsch", 56, 0)):
                png(name, f"knopf({text!r},{breite},{an})", 1)
            for k in s.evaluate("Object.keys(KAT)"):
                png(f"zeichen-{k}", f"kachel({k!r},KAT[{k!r}][1])", 4)
                png(f"kristall-{k}", f"stein(KAT[{k!r}][1])", 3)
            png("kurbel", "kurbel()", 5)
            chrome.close()
    finally:
        seite.unlink()


if __name__ == "__main__":
    main()
