"use strict";
/* Kleiner 3D-Zeichner im Stil der ersten PlayStation: wenige Flächen, harte Kanten, 15-Bit-Farben mit Punktraster. */
const M4 = {
  mal(a, b) { const r = []; for (let z = 0; z < 3; z++) for (let s = 0; s < 4; s++) r.push(a[z * 4] * b[s] + a[z * 4 + 1] * b[4 + s] + a[z * 4 + 2] * b[8 + s] + (s === 3 ? a[z * 4 + 3] : 0)); return r; },
  ort: (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z],
  gross: (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0],
  x(w) { const c = Math.cos(w), s = Math.sin(w); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; },
  y(w) { const c = Math.cos(w), s = Math.sin(w); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; },
  z(w) { const c = Math.cos(w), s = Math.sin(w); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; },
  kette: (...m) => m.reduce((a, b) => M4.mal(a, b)),
};
const RASTER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const rgb = f => [1, 3, 5].map(i => parseInt(f.slice(i, i + 2), 16));

class Poly {
  constructor(b, h) { this.b = b; this.h = h; this.c = leinwand(b, h); this.g = this.c.getContext("2d"); this.bild = this.g.createImageData(b, h); this.tiefe = new Float32Array(b * h); }
  leer() { this.bild.data.fill(0); this.tiefe.fill(-1e9); }
  fertig() { this.g.putImageData(this.bild, 0, 0); return this.c; }
  dreieck(p, q, r, f) {                     // Bildschirmpunkte [x, y, z], größeres z = näher
    const x0 = Math.max(0, Math.ceil(Math.min(p[0], q[0], r[0]))), x1 = Math.min(this.b - 1, Math.floor(Math.max(p[0], q[0], r[0]))), y0 = Math.max(0, Math.ceil(Math.min(p[1], q[1], r[1]))), y1 = Math.min(this.h - 1, Math.floor(Math.max(p[1], q[1], r[1])));
    const n = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]); if (!n) return;
    const d = this.bild.data;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const u = ((q[0] - x) * (r[1] - y) - (r[0] - x) * (q[1] - y)) / n, v = ((r[0] - x) * (p[1] - y) - (p[0] - x) * (r[1] - y)) / n, w = 1 - u - v;
      if (u < -.001 || v < -.001 || w < -.001) continue;
      const z = u * p[2] + v * q[2] + w * r[2], i = y * this.b + x; if (z <= this.tiefe[i]) continue;
      this.tiefe[i] = z; const t = RASTER[y & 3][x & 3] / 2 - 4;
      for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.max(0, Math.min(255, Math.round((f[k] + t) / 8) * 8));
      d[i * 4 + 3] = 255;
    }
  }
  /* Körper: Punkte und Flächen, m = Lage, farbe = Hex, leucht = ohne Schatten */
  koerper(k, m, farbe, leucht) {
    const c = Array.isArray(farbe) ? farbe : rgb(farbe), p = k.p.map(([x, y, z]) => [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]]);
    for (const f of k.f) {
      const [a, b, d] = [p[f[0]], p[f[1]], p[f[2]]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
      if (n[2] / l < -.02) continue;       // Rückseite
      const hell = leucht ? 1 : .54 + .62 * Math.max(0, (n[0] * -.45 + n[1] * .62 + n[2] * .64) / l), kalt = leucht ? 0 : Math.max(0, -n[0] / l) * 0 + Math.max(0, n[0] / l) * 26;
      const farb = [c[0] * hell, c[1] * hell + kalt * .4, c[2] * hell + kalt], s = f.map(i => [this.mx + p[i][0], this.my - p[i][1], p[i][2]]);
      for (let i = 2; i < s.length; i++) this.dreieck(s[0], s[i - 1], s[i], farb);
    }
  }
}
/* Prisma oder Kegelstumpf: n Ecken, unten (rx, rz), oben (ox, oz), Höhe h, Mitte unten bei 0 */
function stumpf(n, rx, rz, ox, oz, h, dreh = 0) {
  const p = [], f = [], w = i => (i + dreh) / n * 2 * Math.PI;
  for (let i = 0; i < n; i++) p.push([Math.sin(w(i)) * rx, 0, Math.cos(w(i)) * rz]);
  for (let i = 0; i < n; i++) p.push([Math.sin(w(i)) * ox, h, Math.cos(w(i)) * oz]);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([i, j, n + j, n + i]); }
  f.push([...Array(n).keys()].reverse(), [...Array(n).keys()].map(i => n + i)); return { p, f };
}
const kiste3 = (x, y, z) => stumpf(4, x * Math.SQRT1_2, z * Math.SQRT1_2, x * Math.SQRT1_2, z * Math.SQRT1_2, y, .5);
const SPLITTER = (() => { const p = [[0, -1.5, 0]], n = 6; for (const y of [-.72, .72]) for (let i = 0; i < n; i++) p.push([Math.sin(i / n * 6.2832) * .72, y, Math.cos(i / n * 6.2832) * .72]); p.push([0, 1.5, 0]);
  const f = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([0, 1 + j, 1 + i], [1 + i, 1 + j, 7 + j, 7 + i], [7 + i, 7 + j, 13]); } return { p, f }; })();

function splitter3(poly, x, y, gr, farbe, w, kipp = .18) { poly.koerper(SPLITTER, M4.kette(M4.ort(x, y, 0), M4.z(kipp), M4.y(w), M4.gross(gr)), farbe); }

/* ---------- Ilva, die Lichtträgerin: eigene Figur, aus 30 Körpern gebaut ---------- */
const TEIL = {
  stiefel: kiste3(5.2, 4.6, 8), bein: stumpf(5, 2.3, 2.3, 2.9, 2.9, 9), rock: stumpf(8, 8.6, 7.4, 4.6, 3.9, 12), rumpf: stumpf(6, 4.4, 3.7, 6.2, 4.3, 10.5), guertel: stumpf(8, 5.1, 4.4, 5, 4.3, 2),
  schal: stumpf(7, 5.6, 5.2, 4.2, 4, 3.6), schalende: kiste3(3.2, 11, 1.2), arm: stumpf(5, 1.9, 1.9, 2.4, 2.4, 6.5), stulpe: stumpf(6, 3.1, 3.1, 2.3, 2.3, 5), hand: kiste3(4, 4.2, 4),
  kopf: stumpf(8, 5, 5, 7, 6.6, 7), stirn: stumpf(8, 7, 6.6, 5.6, 5.4, 4.5), haar: stumpf(8, 8, 7.8, 5, 4.8, 6), nacken: stumpf(7, 6.6, 5, 7.6, 6, 9), straehne: stumpf(4, .6, .5, 2.6, 1.6, 8), pony: stumpf(4, .8, .5, 2.5, 1.3, 5),
  auge: kiste3(1.7, 2.9, .5), glanz: kiste3(.8, 1, .5), braue: kiste3(2.2, .7, .5), tasche: kiste3(6.5, 6, 3.4), klappe: kiste3(6.9, 2.4, 3.9), stab: stumpf(5, .7, .7, .7, .7, 42), fuss: stumpf(6, 2.9, 2.9, 3.4, 3.4, 1.4), glas: stumpf(6, 2.6, 2.6, 2.6, 2.6, 5.4), dach: stumpf(6, 3.8, 3.8, .6, .6, 3),
};
function ilva(poly, x, boden, gr, t, art = "ruhe", dreh = -.45) {
  const atem = Math.sin(t * 2.2), jub = art === "jubel", lampe = art === "lampe", sprung = jub ? Math.abs(Math.sin(t * 5.5)) * 5 : 0;
  poly.mx = x; poly.my = boden;
  const w = M4.kette(M4.gross(gr), M4.ort(0, sprung, 0), M4.y(dreh + (jub ? Math.sin(t * 2.7) * .5 : Math.sin(t * .7) * .07)), M4.x(.1)), K = (k, m, f, l) => poly.koerper(k, M4.mal(w, m), f, l), { ort, kette } = M4;
  for (const s of [-1, 1]) { K(TEIL.stiefel, ort(s * 3.3, 0, 1), "#4a2f2a"); K(TEIL.bein, ort(s * 3.1, 4, 0), "#3a4160"); }
  const o = kette(ort(0, 12 + atem * .25, 0), M4.z(jub ? 0 : atem * .012));
  K(TEIL.rock, kette(o, ort(0, -1.5, 0)), "#c2552f"); K(TEIL.guertel, kette(o, ort(0, 9, 0)), "#5a3626"); K(kiste3(2.2, 2.2, 1), kette(o, ort(0, 8.9, 4.4)), "#f2c65a");
  K(TEIL.rumpf, kette(o, ort(0, 10.5, 0)), "#d4683a"); K(kiste3(2.6, 9, .8), kette(o, ort(0, 11, 3.9)), "#f0dfba");
  K(TEIL.tasche, kette(o, ort(-7.2, 3, .6), M4.z(.1)), "#8a5a34"); K(TEIL.klappe, kette(o, ort(-7.3, 7.2, .6), M4.z(.1)), "#a97644");
  const kopf = kette(o, ort(0, 23.4, 0), M4.y(art === "ruhe" ? Math.sin(t * .55) * .3 : 0), M4.x(lampe ? -.14 : jub ? -.1 : .02));
  K(TEIL.schal, kette(o, ort(0, 19.8, 0)), "#2f8f86"); K(TEIL.schalende, kette(o, ort(3.6, 22, -4.4), M4.x(2.75 + Math.sin(t * 3) * .1), M4.z(.25 + Math.sin(t * 2.3) * .08)), "#2a7d78");
  K(TEIL.kopf, kopf, "#eeb58e"); K(TEIL.stirn, kette(kopf, ort(0, 7, 0)), "#eeb58e");
  const HAAR = "#dfe6ef"; K(TEIL.haar, kette(kopf, ort(0, 7.6, -.9)), HAAR); K(TEIL.nacken, kette(kopf, ort(0, -.6, -3)), "#c5cfdd");
  for (const s of [-1, 1]) K(TEIL.straehne, kette(kopf, ort(s * 6.7, .4, 2), M4.z(s * -.12)), HAAR);
  for (const [px, pz, r] of [[-4.2, 5.4, .5], [-1, 6.6, .22], [2.4, 6.2, -.25], [5, 4.6, -.5]]) K(TEIL.pony, kette(kopf, ort(px, 6.2, pz), M4.z(r)), HAAR);
  const zu = t % 4.1 < .13;
  for (const s of [-1, 1]) { if (zu || jub) K(TEIL.braue, kette(kopf, ort(s * 2.7, 4.3, 6.1), M4.y(s * .35)), "#5a3626", true); else { K(TEIL.auge, kette(kopf, ort(s * 2.7, 2.9, 6.05), M4.y(s * .35)), "#1d5b63", true); K(TEIL.glanz, kette(kopf, ort(s * 2.7 - .4, 4.6, 6.5), M4.y(s * .35)), "#e9ffff", true); } }
  // Arme: links ruhig oder erhoben, rechts mit dem Lichtstab
  const arm = (s, schulter, ell, seit) => { const a = kette(o, ort(s * 6.6, 20, 0), M4.z(s * seit), M4.x(schulter)); K(TEIL.arm, kette(a, M4.x(Math.PI)), "#d4683a"); const u = kette(a, ort(0, -6, 0), M4.x(ell)); K(TEIL.stulpe, kette(u, ort(0, -5, 0)), "#8a5a34"); K(TEIL.hand, kette(u, ort(0, -8.6, 0)), "#eeb58e"); return kette(u, ort(0, -6.6, 0)); };
  arm(-1, jub ? -2.7 : lampe ? -.5 : .05 + atem * .03, jub ? -.3 : -.35, jub ? .75 : .22);
  const h = lampe ? arm(1, -1.15 + Math.sin(t * 1.7) * .09, -.5, .5) : jub ? arm(1, -2.5, -.2, .8) : arm(1, -.5 + atem * .02, -.75, .2);
  const griff = [1, 0, 0, M4.mal(w, h)[3] / gr, 0, 1, 0, M4.mal(w, h)[7] / gr, 0, 0, 1, M4.mal(w, h)[11] / gr], st = kette(M4.gross(gr), griff, M4.z(jub ? t * 9 : lampe ? -.18 : -.04), ort(0, jub ? -20 : -16, 0)), S = (k, y, f, l) => poly.koerper(k, M4.mal(st, ort(0, y, 0)), f, l);
  S(TEIL.stab, 0, "#7a5236"); S(TEIL.fuss, 41.5, "#c99a45"); S(TEIL.glas, 42.9, Math.sin(t * 7) > .7 ? "#fff2b0" : "#ffe07a", true); S(TEIL.dach, 48.3, "#c99a45");
  return [x + st[3] + st[1] * 45, boden - st[7] - st[5] * 45];       // wo das Licht sitzt
}
