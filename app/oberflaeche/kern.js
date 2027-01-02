"use strict";
/* Der Speicherkern: eine alte Maschine mit Glastank. Der Füllstand ist die belegte Platte,
   die helle untere Schicht sind die Programme, der Kristall trägt die Farbe der gewählten Kategorie. */
function kernKristall(g, mx, my, gr, farbe, dreh) {
  const hoch = gr * 1.75 | 0, kante = gr * .95;
  for (let y = -hoch; y <= hoch; y++) {
    const r = Math.abs(y) < kante ? gr : gr * (hoch - Math.abs(y)) / (hoch - kante), w = Math.round(r); if (w < 0) continue;
    for (let x = -w; x <= w; x++) {
      const winkel = Math.asin(Math.max(-1, Math.min(1, x / (r || 1)))) + dreh, flaeche = Math.floor(winkel / (Math.PI / 3)), n = (flaeche + .5) * Math.PI / 3 - dreh;
      let t = Math.cos(n + .75) * .62 - .1 + (y < -kante ? .24 : y > kante ? -.26 : 0);
      if (x === -w || x === w) t = -.72; else if (Math.abs(Math.abs(y) - kante) < .6) t += .25;
      g.fillStyle = misch(farbe, t < 0 ? "#05061a" : "#ffffff", Math.min(.85, Math.abs(t))); g.fillRect(mx + x, my + y, 1, 1);
    }
  }
}

class Speicherkern {
  constructor(c, gross = false) { Object.assign(this, { c, gross, belegt: 0, programme: 0, ist: 0, istP: 0, wahl: "", farbe: "#dff3ff", tempo: 1, dreh: 0, blasen: [], dampf: [] }); }
  setzen(belegt, programme) { this.belegt = belegt; this.programme = programme; }
  saft() { return this.belegt > .92 ? ["#ff6b5e", "#a82a35", "#ffc2b0"] : this.belegt > .8 ? ["#ffc24d", "#a8691d", "#fff0b8"] : ["#4fe3a4", "#1d8f86", "#d3ffe6"]; }
  bauen() {
    const r = this.c.getBoundingClientRect(); if (r.width < 8 || r.height < 8) return false;
    const f = Math.max(2, Math.floor(Math.min(r.width / (this.gross ? 200 : 88), r.height / (this.gross ? 150 : 84)))), b = Math.ceil(r.width / f), h = Math.ceil(r.height / f);
    if (this.b === b && this.h === h) return true; Object.assign(this, { b, h }); this.c.width = b; this.c.height = h;
    const mx = this.mx = this.gross ? Math.round(b * (this.platz || .27)) : b >> 1, tb = this.gross ? 34 : Math.min(25, b * .29 | 0), oben = this.gross ? 34 : 17, unten = h - (this.gross ? 36 : 19);
    Object.assign(this, { tb, oben, unten });
    const s = this.still = leinwand(b, h), g = s.getContext("2d"), q = (f, x, y, w, k) => { g.fillStyle = f; g.fillRect(x | 0, y | 0, w | 0, k | 0); }, z = zufall(31);
    // Wand aus genieteten Blechen
    for (let y = 0; y < h; y += 16) for (let x = -(y / 16 % 2) * 14; x < b; x += 28) { const d = z(); q(d < .15 ? "#2b3350" : d < .3 ? "#1d243c" : "#232a45", x, y, 27, 15); q("#35405f", x, y, 27, 1); q("#131829", x, y + 15, 28, 1); q("#131829", x + 27, y, 1, 16); q("#46527a", x + 2, y + 2, 1, 1); q("#46527a", x + 24, y + 2, 1, 1); if (d > .93) q("#51392f", x + 6, y + 6, 11, 5); }
    const rohrV = (x, y, k, d = 6) => { q("#1a1216", x - 1, y, d + 2, k); q("#8a5638", x, y, d, k); q("#d99a60", x + 1, y, 1, k); q("#57332a", x + d - 2, y, 2, k); }, rohrH = (x, y, w, d = 6) => { q("#1a1216", x, y - 1, w, d + 2); q("#8a5638", x, y, w, d); q("#d99a60", x, y + 1, w, 1); q("#57332a", x, y + d - 2, w, 2); }, ring = (x, y, w, k) => { q("#1a1216", x - 1, y - 1, w + 2, k + 2); q("#b9793f", x, y, w, k); q("#f0c07a", x, y, w, 1); q("#6e4326", x, y + k - 1, w, 1); };
    // Rohre an den Seiten
    rohrH(0, oben - 8, mx - tb + 2); rohrH(mx + tb - 2, oben - 8, b); for (const x of [mx - tb - 11, mx + tb + 5]) { rohrV(x, oben - 2, unten - oben + 4); for (let y = oben + 10; y < unten; y += 24) ring(x - 1, y, 8, 3); }
    rohrH(0, unten + 4, mx - tb); rohrH(mx + tb, unten + 4, b); for (const x of [mx - tb - 12, mx + tb + 4]) { ring(x, oben - 10, 10, 10); ring(x, unten + 2, 10, 10); }
    if (this.gross) { for (let x = mx + tb + 40; x < b; x += 74) { rohrV(x, 0, h, 8); for (let y = 14; y < h; y += 42) ring(x - 2, y, 12, 4); } q("#0d1120", 0, h - 12, b, 12); for (let x = 0; x < b; x += 16) { q("#d6a03a", x, h - 12, 8, 3); q("#1a1a1a", x + 8, h - 12, 8, 3); } for (let x = 0; x < b; x += 26) { q("#2c3654", x, h - 9, 25, 8); q("#414d70", x, h - 9, 25, 1); } }
    // Kopf und Fuß der Maschine
    q("#0a0d1a", mx - tb - 3, oben - 13, tb * 2 + 6, 14); q("#4b5878", mx - tb - 2, oben - 12, tb * 2 + 4, 12); q("#8b9ac0", mx - tb - 2, oben - 12, tb * 2 + 4, 1); q("#2c3654", mx - tb - 2, oben - 3, tb * 2 + 4, 3); q("#0a0d1a", mx - tb * .6, oben - 17, tb * 1.2, 5); q("#6b7aa0", mx - tb * .6 + 1, oben - 16, tb * 1.2 - 2, 4);
    for (let i = 0; i < 5; i++) q("#10152a", mx - tb + 4 + i * (tb * 2 - 8) / 5, oben - 9, (tb * 2 - 8) / 5 - 2, 4);
    q("#0a0d1a", mx - tb - 5, unten - 1, tb * 2 + 10, 17); q("#4b5878", mx - tb - 4, unten, tb * 2 + 8, 15); q("#8b9ac0", mx - tb - 4, unten, tb * 2 + 8, 1); q("#2c3654", mx - tb - 4, unten + 11, tb * 2 + 8, 4); if (this.gross) { q("#0a0d1a", mx - tb - 9, unten + 15, tb * 2 + 18, 10); q("#39445f", mx - tb - 8, unten + 15, tb * 2 + 16, 9); }
    ring(mx - tb - 1, oben, tb * 2 + 2, 3); ring(mx - tb - 1, unten - 3, tb * 2 + 2, 3);
    // Innenraum des Tanks
    for (let y = oben + 4; y < unten - 4; y++) for (let x = -tb + 1; x < tb; x++) q(misch("#0b1230", "#1b2a55", Math.max(0, 1 - Math.abs(x / tb + .25) * 1.5)), mx + x, y, 1, 1);
    return true;
  }
  malen(t) {
    if (!this.bauen()) return; const g = this.c.getContext("2d"), { b, mx, tb, oben, unten } = this, dt = Math.min(.1, t - (this.alt || t)); this.alt = t;
    g.drawImage(this.still, 0, 0); const q = (f, x, y, w, k) => { g.fillStyle = f; g.fillRect(x | 0, y | 0, w | 0, k | 0); };
    const zug = Buehne.an ? Math.min(1, dt * 2.2) : 1; this.ist += (this.belegt - this.ist) * zug; this.istP += (this.programme - this.istP) * zug; this.dreh += dt * .8 * this.tempo;
    const ziel = this.wahl && KAT[this.wahl] && this.wahl !== "alle" ? KAT[this.wahl][1] : "#dff3ff"; this.farbe = Buehne.an ? misch(this.farbe, ziel, Math.min(1, dt * 7)) : ziel;
    const [hell, dunkel, glanz] = this.saft(), o = oben + 4, u = unten - 4, hoch = u - o, pegel = u - hoch * this.ist, schicht = u - hoch * Math.min(this.ist, this.istP);
    for (let x = -tb + 1; x < tb; x++) {
      const welle = Math.round(Math.sin(x * .22 + t * 2.1) * .9 + Math.sin(x * .11 - t * 1.3) * .8), y0 = Math.max(o, Math.round(pegel) + welle), rund = 1 - Math.abs(x / tb + .2) * .9, y1 = Math.max(y0, Math.round(schicht) + Math.round(Math.sin(x * .16 - t) * .7));
      q(misch(dunkel, "#05061a", .28 - rund * .28) + "e6", mx + x, y0, 1, y1 - y0); q(misch(hell, dunkel, .62 - rund * .5) + "e0", mx + x, y1, 1, u - y1); q(glanz, mx + x, y0, 1, 1); if (y1 > y0 + 2) q(hell, mx + x, y1, 1, 1);
    }
    // Kristall mit Schein
    const gr = Math.min(tb * .42, hoch * .17) | 0, ky = (o + u) / 2 + Math.sin(t * 1.5) * 2; for (let i = 3; i > 0; i--) { const r = gr * (1 + i * .42); g.fillStyle = this.farbe + ["", "30", "20", "12"][i]; g.fillRect(mx - r * .7 | 0, ky - r * 1.5 | 0, r * 1.4 | 0, r * 3 | 0); g.fillRect(mx - r | 0, ky - r | 0, r * 2 | 0, r * 2 | 0); } kernKristall(g, mx, ky | 0, gr, this.farbe, this.dreh);
    if (dt && Math.random() < .16 * this.tempo) this.blasen.push([mx + (Math.random() - .5) * tb * 1.7, u - 1, Math.random() < .3 ? 2 : 1]); this.blasen = this.blasen.filter(x => { x[1] -= 14 * dt * (1 + this.tempo * .5); x[0] += Math.sin(t * 5 + x[1]) * .12; if (x[1] < pegel + 2) return false; q(glanz + "c0", x[0], x[1], x[2], x[2]); return true; });
    // Glas: Glanzlicht und Skala
    q("#ffffff3c", mx - tb + 4, o + 2, 2, hoch - 6); q("#ffffff1e", mx - tb + 7, o + 2, 1, hoch - 14); q("#ffffff16", mx + tb - 5, o + 2, 2, hoch - 6); for (let i = 1; i < 10; i++) q(i === 5 ? "#ffffffb0" : "#ffffff60", mx + tb - (i % 5 ? 4 : 7), u - hoch * i / 10, i % 5 ? 3 : 6, 1); q("#0a0d1a", mx - tb, o, 1, hoch); q("#0a0d1a", mx + tb - 1, o, 1, hoch);
    // Lämpchen und Dampf
    for (let i = 0; i < 5; i++) q((t * (.8 + this.tempo * .5) + i * .37) % 1.7 < 1 ? [hell, "#ffd66b", "#5bb8ff", hell, "#ff9ee0"][i] : "#1a2038", mx - 12 + i * 6, unten + 5, 3, 3);
    if (dt && Math.random() < .05 * this.tempo) this.dampf.push([mx + (Math.random() < .5 ? -tb - 8 : tb + 8), oben - 11, 0]); this.dampf = this.dampf.filter(d => { d[2] += dt * .8; d[1] -= dt * 11; const r = 2 + d[2] * 7; g.fillStyle = `rgba(214,226,255,${.3 * (1 - d[2])})`; g.fillRect(d[0] - r / 2 | 0, d[1] | 0, r | 0, r * .8 | 0); return d[2] < 1; });
  }
}
