"use strict";
/* Hintergrund für Titel und Scan: ein Steg in der Oberstadt bei Regen. Und die Figur im Menüfenster. */
function schein(g, x, y, r, farbe) { for (let i = 3; i > 0; i--) { g.fillStyle = farbe + ["", "2e", "1c", "10"][i]; const k = r * i / 3 | 0; g.fillRect(x - k | 0, y - (k * .55) | 0, k * 2, k * 1.1 | 0); g.fillRect(x - (k * .6) | 0, y - k * .9 | 0, k * 1.2 | 0, k * 1.8 | 0); } }

class Oberstadt {
  constructor(c, kampf) { this.c = c; this.kampf = kampf; this.art = "ruhe"; this.treffer = 0; this.zahlen = []; this.rest = 1; }
  bauen() {
    const r = this.c.getBoundingClientRect(), f = Math.max(2, Math.round(r.height / 240)), b = Math.ceil(r.width / f), h = Math.ceil(r.height / f);
    if (this.b === b && this.h === h) return; Object.assign(this, { b, h, boden: h - (this.kampf ? Math.ceil(232 / f) + 26 : 34) }); this.c.width = b; this.c.height = h; this.poly = new Poly(b, h);
    const s = this.still = leinwand(b, h), g = s.getContext("2d"), u = this.boden, q = (f, x, y, w, k) => { g.fillStyle = f; g.fillRect(x | 0, y | 0, w | 0, k | 0); };
    raster(g, b, h, ["#04070f", "#07131f", "#0c2431", "#173945", "#3a4a4c", "#6b5644"]);
    haeuser(g, b, u, 11, "#0e202b", "#183340", 70, 128, false); this.licht = haeuser(g, b, u, 29, "#0a1720", "#15303a", 44, 100, true);
    // Großer Lüfter in einer Wand aus Blechen
    const wx = b * .5 | 0, wy = u - 62; this.luefter = [wx, wy];
    for (let y = u - 112; y < u; y += 14) for (let x = wx - 84; x < wx + 84; x += 24) { q("#1b2a30", x, y, 24, 14); q("#2b3f45", x, y, 23, 1); q("#121d22", x, y + 13, 24, 1); q("#40565a", x + 2, y + 3, 1, 1); q("#40565a", x + 20, y + 3, 1, 1); if ((x * 7 + y * 3) % 11 < 2) q("#5a3a2a", x + 6, y + 5, 9, 6); }
    for (let y = -43; y <= 43; y++) for (let x = -43; x <= 43; x++) { const d = Math.hypot(x, y); if (d < 43) q(d > 40 ? "#6b7b76" : d > 37 ? "#39494b" : "#060b0f", wx + x, wy + y, 1, 1); }
    // Rohre
    for (const [y, d] of [[u - 124, 7], [u - 20, 5]]) { q("#141d20", 0, y, b, d + 2); q("#5f4a3a", 0, y + 1, b, d); q("#a07a55", 0, y + 1, b, 1); q("#3b2c24", 0, y + d - 1, b, 1); for (let x = 20; x < b; x += 70) { q("#141d20", x, y - 1, 7, d + 4); q("#8a6a4c", x + 1, y, 5, d + 2); } }
    for (const x of [wx - 108, wx + 100]) { q("#141d20", x - 1, 0, 12, u); q("#4d5c5c", x, 0, 10, u); q("#7f9290", x + 2, 0, 2, u); q("#2c3839", x + 8, 0, 2, u); for (let y = 10; y < u; y += 40) q("#8a6a4c", x - 2, y, 14, 4); }
    // Leuchtschilder mit den Zeichen der Kategorien
    const schild = (k, x, y) => { q("#0b1216", x - 1, y - 1, 24, 28); q("#1f2b30", x, y, 22, 26); q(KAT[k][1], x + 1, y + 1, 20, 1); q(KAT[k][1], x + 1, y + 24, 20, 1); g.drawImage(zeichen(k, KAT[k][1]), x + 5, y + 7); }; this.schilder = [];
    [["spiele", .1, 84], ["medien", .19, 58], ["grafik", .8, 76], ["buero", .9, 52]].forEach(([k, x, y]) => { schild(k, b * x | 0, u - y); this.schilder.push([b * x + 11, u - y + 13, KAT[k][1]]); });
    // Steg aus Gitterplatten
    q("#0a1013", 0, u, b, h - u); for (let y = 0, d = 5; u + y < h; y += d, d += 2) { q(y ? "#26343a" : "#7d8f8b", 0, u + y, b, y ? d - 1 : 2); q("#3a4c52", 0, u + y + (y ? 0 : 2), b, 1); for (let x = -((y * 5) % 30); x < b; x += 30 + y / 3) q("#131c20", x, u + y, 2, d); for (let x = 8 - ((y * 5) % 30); x < b; x += 6) if (y && (x * 13 + y) % 5) q("#1a262b", x, u + y + d / 2, 3, 1); }
    for (let x = 0; x < b; x += 16) { q("#d6a03a", x, u + 3, 8, 2); q("#1a1a1a", x + 8, u + 3, 8, 2); }
  }
  schlag(text) { this.treffer = 1; this.zahlen.push({ text, t: 0, x: [-26, 20, -4, 34, -40][this.nr = ((this.nr || 0) + 1) % 5] }); }
  malen(t) {
    this.bauen(); const g = this.c.getContext("2d"), { b, h, boden: u } = this; g.drawImage(this.still, 0, 0);
    this.licht.forEach(([x, y, f], i) => { if ((t * .25 + i * .7) % 5 < 1) { g.fillStyle = f; g.fillRect(x, y, 2, 2); } });
    const [lx, ly] = this.luefter; g.fillStyle = "#1d3f45"; for (let y = -30; y <= 30; y++) { const r = Math.sqrt(900 - y * y) | 0; g.fillRect(lx - r, ly + y, r * 2, 1); }
    for (let i = 0; i < 5; i++) { const w = t * (this.kampf ? 2.6 : .9) + i * 1.2566; g.fillStyle = i % 2 ? "#151f22" : "#1b282c"; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + Math.cos(w) * 37, ly + Math.sin(w) * 37); g.lineTo(lx + Math.cos(w + .7) * 37, ly + Math.sin(w + .7) * 37); g.fill(); }
    g.fillStyle = "#4d5c5c"; g.fillRect(lx - 4, ly - 4, 8, 8); g.fillStyle = "#8fa19d"; g.fillRect(lx - 3, ly - 3, 4, 2);
    this.schilder.forEach(([x, y, f], i) => { if ((t * 1.3 + i * 1.7) % 7 > .25) schein(g, x, y, 24, f); });
    for (let i = 0; i < 4; i++) { const k = (t * .35 + i * .25) % 1, x = [b * .28, b * .7][i % 2] + Math.sin(k * 5 + i) * 5; g.fillStyle = `rgba(190,215,215,${.2 * (1 - k)})`; const r = 4 + k * 15; g.fillRect(x - r / 2 | 0, u - 22 - k * 62 | 0, r | 0, r * .7 | 0); }
    const p = this.poly; p.leer(); let licht;
    if (this.kampf) {
      this.treffer = Math.max(0, this.treffer - .09); const kx = b * .27 + (this.treffer > 0 ? Math.sin(t * 70) * 4 * this.treffer : 0), ky = u - 44 + Math.sin(t * 1.8) * 4;
      g.fillStyle = "#0007"; g.fillRect(b * .27 - 20, u + 9, 40, 5); schein(g, kx, ky, 46, "#8fffd0");
      p.mx = kx; p.my = ky; const f = Object.keys(KAT).slice(1).map(k => KAT[k][1]), rest = Math.ceil(this.rest * 7);
      splitter3(p, 0, 0, 20, this.treffer > .5 ? "#ffffff" : "#62e0b4", t * 1.1, .12); for (let i = 0; i < rest; i++) { const w = t * 1.3 + i / 7 * 6.283; p.mx = kx + Math.cos(w) * 40; p.my = ky + Math.sin(w) * 11; p.koerper(SPLITTER, M4.kette(M4.ort(0, 0, Math.sin(w) * 40), M4.y(t * 2 + i), M4.gross(5)), f[i * 3 % 11]); }
      licht = ilva(p, b * .74, u + 22, 1.35, t, this.art, -.95);
    } else { licht = ilva(p, b * .22, u + 20, 1.5, t, this.art, .5); p.mx = b * .8; p.my = u - 24 + Math.sin(t * 1.6) * 3; splitter3(p, 0, 0, 15, "#62e0b4", t * .9, .14); schein(g, p.mx, p.my, 34, "#8fffd0"); }
    g.fillStyle = "#0006"; g.fillRect((this.kampf ? b * .74 : b * .22) - 15, u + 19, 30, 5); schein(g, licht[0], licht[1], 40, "#ffe07a"); g.drawImage(p.fertig(), 0, 0);
    g.fillStyle = "#a9c6d055"; for (let i = 0; i < 90; i++) { const x = (i * 71.3 + t * 46) % (b + 20) - 10, y = (i * 47.9 + t * 300) % h; g.fillRect(x | 0, y | 0, 1, 5); }
    this.zahlen = this.zahlen.filter(z => { z.t += .05; const y = Math.max(38, u - 78) - Math.abs(Math.sin(Math.min(z.t * 2.4, 3.14))) * 22; g.font = "22px Jersey"; g.textAlign = "center"; g.fillStyle = "#0a0f16"; g.fillText(z.text, b * .27 + z.x + 1, y + 2); g.fillStyle = "#fff"; g.fillText(z.text, b * .27 + z.x, y); return z.t < 1.9; });
  }
}

/* Ilva im Menüfenster */
class Bildnis {
  constructor(c) { this.c = c; this.art = "ruhe"; this.bis = 0; }
  freuen(t = 1.8) { this.art = "jubel"; this.bis = performance.now() / 1000 + t; }
  malen(t) {
    const r = this.c.getBoundingClientRect(); if (!r.height) return; const f = Math.max(2, Math.round(r.height / 92)), b = Math.ceil(r.width / f), h = Math.ceil(r.height / f);
    if (this.b !== b || this.h !== h) { Object.assign(this, { b, h }); this.c.width = b; this.c.height = h; this.poly = new Poly(b, h); }
    if (t > this.bis) this.art = "ruhe"; const g = this.c.getContext("2d"); g.clearRect(0, 0, b, h); this.poly.leer(); const gr = h / 78, l = ilva(this.poly, b * .46, h - 9, gr, t, this.art, .35);
    g.fillStyle = "#0005"; g.fillRect(b * .46 - 13 * gr, h - 10, 26 * gr, 5); schein(g, l[0], l[1], 20, "#ffe07a"); g.drawImage(this.poly.fertig(), 0, 0);
  }
}

/* Drehende Kristalle für Menüzeilen: alle Drehbilder einmal malen, dann nur noch zeigen */
const DREH = 12, _streifen = {};
function drehStreifen(farbe) {
  if (!_streifen[farbe]) { const c = leinwand(20 * DREH, 30), g = c.getContext("2d"), p = new Poly(20, 30); for (let i = 0; i < DREH; i++) { p.leer(); p.mx = 9.5; p.my = 14.5; splitter3(p, 0, 0, 8.6, farbe, i / DREH * Math.PI / 3, .16); g.drawImage(p.fertig(), i * 20, 0); } _streifen[farbe] = c.toDataURL(); }
  return _streifen[farbe];
}
(() => { const p = new Poly(28, 20); p.leer(); p.mx = 14; p.my = 10; p.koerper(SPLITTER, M4.kette(M4.z(-Math.PI / 2), M4.y(.3), M4.gross(6, 8.4, 6)), "#ffc94d"); document.documentElement.style.setProperty("--zeiger", `url(${p.fertig().toDataURL()})`); })();
