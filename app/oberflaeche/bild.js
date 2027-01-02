"use strict";
/* Alle Bilder entstehen hier aus Code: Kristalle, Zeichen und die Stadt. Der Speicherkern wohnt in kern.js. */
const KAT = {
  alle:        ["Alles", "#f3f4ff"],
  spiele:      ["Spiele", "#ff6b7d"],
  internet:    ["Internet", "#5bb8ff"],
  grafik:      ["Grafik", "#ff9ee0"],
  medien:      ["Musik & Video", "#c58bff"],
  buero:       ["Büro", "#ffd66b"],
  entwicklung: ["Entwicklung", "#6fe0ea"],
  bildung:     ["Bildung", "#ffa95c"],
  werkzeuge:   ["Werkzeuge", "#b7c3d9"],
  terminal:    ["Terminal", "#86efa0"],
  system:      ["System", "#8ea0ff"],
  sonstiges:   ["Sonstiges", "#d8b48a"],
};

const ZEICHEN = {
  alle: "..#######..|.#.......#.|#.#######.#|#.#.....#.#|###########|#....#....#|#...###...#|#....#....#|#.........#|###########|...........",
  spiele: "...........|..##...##..|.#########.|###.###.#.#|##...###.##|###.###.#.#|###########|###.....###|##.......##|...........|...........",
  internet: "...#####...|..#.#.#.#..|.#..#.#..#.|#########.#|#...#.#...#|###########|#...#.#...#|#.#########|.#..#.#..#.|..#.#.#.#..|...#####...",
  grafik: ".........##|........###|.......###.|......###..|.....###...|..##.##....|.####.#....|.#####.....|######.....|#####......|.##........",
  medien: "....#######|....#######|....#.....#|....#.....#|....#.....#|....#.....#|..###...###|.####..####|.####..####|..##....##.|...........",
  buero: ".#######...|.#.....##..|.#.###.###.|.#.......#.|.#.#####.#.|.#.......#.|.#.#####.#.|.#.......#.|.#.###...#.|.#.......#.|.#########.",
  entwicklung: "...........|..##...##..|.##.....##.|##...#...##|##..##...##|##..#....##|##.##....##|.##.....##.|..##...##..|...........|...........",
  bildung: "...........|###.....###|#..##.##..#|#....#....#|#.##.#.##.#|#....#....#|#.##.#.##.#|#....#....#|###..#..###|...#####...|...........",
  werkzeuge: "..##.......|#..##......|##..##.....|.#####.....|..#####....|....####...|.....####..|......####.|.......#.##|........###|.........#.",
  terminal: "###########|#.........#|#.#.......#|#..#......#|#...#.....#|#..#......#|#.#..####.#|#.........#|###########|...#####...|...........",
  system: "....###....|.##.###.##.|.#########.|..###.###..|####...####|###.....###|####...####|..###.###..|.#########.|.##.###.##.|....###....",
  sonstiges: "...........|.#########.|#.........#|###########|#....#....#|#...###...#|#...#.#...#|#...###...#|#.........#|###########|...........",
};

function leinwand(b, h) { const c = document.createElement("canvas"); c.width = b; c.height = h; return c; }
function misch(hex, ziel, t) {
  const z = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), a = z(hex), b = z(ziel);
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

function zeichen(name, farbe) {
  const c = leinwand(12, 12), g = c.getContext("2d");
  ZEICHEN[name].split("|").forEach((z, y) => [...z].forEach((p, x) => {
    if (p !== "#") return;
    g.fillStyle = "#000a"; g.fillRect(x + 1, y + 1, 1, 1);
    g.fillStyle = y < 4 ? misch(farbe, "#ffffff", .45) : y > 7 ? misch(farbe, "#000000", .22) : farbe;
    g.fillRect(x, y, 1, 1);
  }));
  return c;
}

/* Geschliffener Kristall, 11×15, mit Licht von links oben. */
function kristall(g, x, y, farbe, hell = 1) {
  const reihen = [[5, 1], [4, 3], [3, 5], [2, 7], [1, 9], [1, 9], [1, 9], [1, 9], [1, 9], [1, 9], [2, 7], [3, 5], [4, 3], [5, 1]];
  const f = t => misch(misch(farbe, t < 0 ? "#05061a" : "#ffffff", Math.abs(t)), "#14163a", 1 - hell);
  reihen.forEach(([a, b], i) => {
    for (let p = 0; p < b; p++) {
      const s = (a + p - 1) / 9;
      let t = s < .34 ? .45 : s < .67 ? 0 : -.38;
      if (i < 4) t += .2; if (i > 9) t -= .25;
      if (p === 0 || p === b - 1) t = -.68;
      g.fillStyle = f(Math.max(-1, Math.min(1, t)));
      g.fillRect(x + a + p, y + i, 1, 1);
    }
  });
  if (hell > .6) { g.fillStyle = "#fff"; g.fillRect(x + 3, y + 4, 1, 3); g.fillRect(x + 4, y + 3, 1, 1); }
}

/* Auswahl-Zeiger: liegender Kristallsplitter */
(() => {
  const c = leinwand(13, 10), g = c.getContext("2d");
  const r = [[2, 3], [1, 6], [0, 9], [0, 11], [0, 13], [0, 13], [0, 11], [0, 9], [1, 6], [2, 3]];
  r.forEach(([a, b], y) => {
    for (let x = a; x < a + b && x < 13; x++) {
      const rand = y === 0 || y === 9 || x === a || x === a + b - 1;
      g.fillStyle = rand ? "#3c2208" : y < 4 ? "#fff3b8" : y < 6 ? "#ffc94d" : "#c9781f";
      g.fillRect(x, y, 1, 1);
    }
  });
  g.fillStyle = "#fff"; g.fillRect(3, 2, 3, 1);
  document.documentElement.style.setProperty("--zeiger", `url(${c.toDataURL()})`);
})();

/* ---------- Szenen ---------- */
function zufall(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function raster(g, b, h, farben) {   // Farbverlauf mit Punktraster wie auf alten Konsolen
  const M = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], n = farben.length - 1;
  const bild = g.createImageData(b, h), z = farben.map(f => [1, 3, 5].map(i => parseInt(f.slice(i, i + 2), 16)));
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
    const v = y / h * n, i = Math.min(n, Math.floor(v) + (v % 1 > (M[y % 4][x % 4] + .5) / 16 ? 1 : 0)), o = (y * b + x) * 4;
    bild.data.set([...z[i], 255], o);
  }
  g.putImageData(bild, 0, 0);
}

function haeuser(g, b, boden, saat, farbe, kante, min, max, fenster) {
  const r = zufall(saat), licht = [];
  for (let x = -8; x < b;) {
    const w = 12 + Math.floor(r() * 24), h = min + Math.floor(r() * (max - min)), y = boden - h;
    g.fillStyle = farbe; g.fillRect(x, y, w, h);
    g.fillStyle = kante; g.fillRect(x, y, 1, h); g.fillRect(x, y, w, 1);
    const dach = r();
    g.fillStyle = farbe;
    if (dach < .25) { g.fillRect(x + 3, y - 5, 4, 5); g.fillRect(x + 2, y - 6, 6, 1); }              // Schornstein
    else if (dach < .45) { g.fillRect(x + w / 2 | 0, y - 11, 1, 11); licht.push([x + (w / 2 | 0), y - 12, "#ff6b7d", 2]); }
    else if (dach < .6) for (let i = 0; i < w / 2; i++) g.fillRect(x + i, y - i / 2 | 0, w - 2 * i, 1);   // Giebel
    else if (dach < .72) { g.fillRect(x + 3, y - 8, 9, 6); g.fillRect(x + 4, y - 2, 1, 2); g.fillRect(x + 10, y - 2, 1, 2); } // Wassertank
    if (fenster) for (let fy = y + 4; fy < boden - 4; fy += 5) for (let fx = x + 3; fx < x + w - 3; fx += 4) if (r() < .42) {
      g.fillStyle = r() < .7 ? "#e9a94a" : "#7fd6d0"; g.fillRect(fx, fy, 2, 2);
      if (r() < .1) licht.push([fx, fy, farbe, 1]);
    }
    x += w + (r() < .3 ? 3 : 0);
  }
  return licht;
}

function luftschiff(g, x, y, t) {
  x |= 0; y = (y + Math.sin(t) * 2) | 0;
  const r = [[10, 22], [6, 31], [3, 38], [1, 42], [0, 44], [0, 44], [1, 42], [3, 38], [7, 30], [13, 18]];
  r.forEach(([a, w], i) => {
    g.fillStyle = i < 3 ? "#d98a6a" : i < 6 ? "#a8495a" : "#5e2447"; g.fillRect(x + a, y + i, w, 1);
    g.fillStyle = i < 3 ? "#f3c48c" : "#00000022"; for (const s of [13, 22, 31]) g.fillRect(x + s, y + i, 1, 1);
  });
  g.fillStyle = "#5e2447"; g.fillRect(x + 41, y - 2, 6, 5); g.fillRect(x + 41, y + 7, 6, 5);
  g.fillStyle = "#3a2036"; g.fillRect(x + 15, y + 11, 15, 4); g.fillStyle = "#ffd66b"; for (const f of [17, 20, 23, 26]) g.fillRect(x + f, y + 12, 2, 1);
  g.fillStyle = "#cfd6ee"; const p = Math.floor(t * 14) % 2; g.fillRect(x + 31, y + (p ? 10 : 12), 1, p ? 6 : 2);
}

/* Titel: Dachterrasse über der nächtlichen Stadt */
class Stadt {
  constructor(c) { this.c = c; }
  bauen() {
    const r = this.c.getBoundingClientRect(), f = Math.max(2, Math.round(r.height / 210));
    const b = Math.ceil(r.width / f), h = Math.ceil(r.height / f);
    if (this.b === b && this.h === h) return;
    Object.assign(this, { b, h }); this.c.width = b; this.c.height = h;
    const s = this.still = leinwand(b, h), g = s.getContext("2d");
    raster(g, b, h, ["#060824", "#0c1142", "#1d1b5e", "#43296f", "#8a3d6d", "#d0665c"]);
    const z = zufall(77); this.sterne = [];
    for (let i = 0; i < b * h / 420; i++) this.sterne.push([z() * b | 0, z() * h * .5 | 0, z() * 6.3, z() < .15]);
    // Mond mit Kratern
    const mx = b * .91 | 0, my = h * .36 | 0;
    for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) {
      const d = x * x + y * y; if (d > 172) continue;
      const schatten = (x + 5) ** 2 + (y + 4) ** 2 > 190;
      const krater = [[-4, -3, 9], [4, 2, 5], [-2, 6, 6], [5, -6, 3]].some(([a, c, q]) => (x - a) ** 2 + (y - c) ** 2 < q);
      g.fillStyle = schatten ? "#c9a7a4" : krater ? "#e6cfae" : "#fff1cf"; g.fillRect(mx + x, my + y, 1, 1);
    }
    const boden = h - 30;
    haeuser(g, b, boden, 5, "#3a2a66", "#58407f", 40, 74, false);
    this.licht = haeuser(g, b, boden, 21, "#21194a", "#3c2f6c", 24, 58, true);
    this.licht.push(...haeuser(g, b, boden + 4, 42, "#120f31", "#2a2552", 10, 32, true));
    // Terrasse
    g.fillStyle = "#1a1230"; g.fillRect(0, boden, b, 30);
    for (let y = 0; y < 30; y += 6) for (let x = -(y % 12); x < b; x += 24) {
      g.fillStyle = (x / 24 + y / 6 | 0) % 2 ? "#4b3040" : "#54364a"; g.fillRect(x, boden + 4 + y, 23, 5);
      g.fillStyle = "#6d4756"; g.fillRect(x, boden + 4 + y, 23, 1);
    }
    g.fillStyle = "#c07a4a"; g.fillRect(0, boden + 1, b, 2); g.fillStyle = "#f0b46a"; g.fillRect(0, boden + 1, b, 1);
    // Geländer
    g.fillStyle = "#3a2438"; for (let x = 6; x < b; x += 22) { g.fillRect(x, boden - 13, 2, 14); g.fillStyle = "#8a5a55"; g.fillRect(x, boden - 13, 1, 14); g.fillStyle = "#3a2438"; }
    g.fillRect(0, boden - 14, b, 3); g.fillStyle = "#a86d58"; g.fillRect(0, boden - 14, b, 1);
    // Kisten und Pflanzen
    const kiste = (x, y, w) => { g.fillStyle = "#2a1620"; g.fillRect(x, y, w, w); g.fillStyle = "#a8683a"; g.fillRect(x + 1, y + 1, w - 2, w - 2);
      g.fillStyle = "#d69550"; g.fillRect(x + 1, y + 1, w - 2, 2); g.fillStyle = "#6e3f28"; g.fillRect(x + 1, y + w - 4, w - 2, 3); for (let i = 3; i < w - 3; i++) g.fillRect(x + i, y + i, 2, 1); };
    const bx = b * .13 | 0; kiste(bx, h - 32, 20); kiste(bx + 22, h - 27, 15); kiste(bx + 5, h - 46, 14);
    const px = b * .88 | 0; g.fillStyle = "#9c4a3a"; g.fillRect(px, h - 22, 14, 11); g.fillStyle = "#d1705a"; g.fillRect(px - 1, h - 23, 16, 3);
    const q = zufall(9); for (let i = 0; i < 60; i++) { g.fillStyle = ["#2f7a54", "#47a86c", "#1d5241", "#8fdc8c"][q() * 4 | 0]; const w = q() * 6.3, d = q() * 11; g.fillRect(px + 7 + Math.cos(w) * d | 0, h - 31 + Math.sin(w) * d * .8 | 0, 3, 2); }
    this.boden = boden;
  }
  malen(t) {
    this.bauen();
    const g = this.c.getContext("2d"), { b, h, boden } = this;
    g.drawImage(this.still, 0, 0);
    for (const [x, y, p, gross] of this.sterne) { const a = Math.sin(t * 1.6 + p); if (a < -.4) continue; g.fillStyle = a > .6 ? "#fff" : "#8f9be0"; g.fillRect(x, y, 1, 1); if (gross && a > .7) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } }
    luftschiff(g, b + 50 - (t * 5 + b * .35) % (b + 120), h * .4, t);
    this.licht.forEach(([x, y, f, takt], i) => { if (takt === 2 ? (t + i) % 2 < 1 : (t * .25 + i * .7) % 5 < 1) { g.fillStyle = f; g.fillRect(x, y, 2, 2); } });
    for (let i = 0; i < 26; i++) {       // leuchtende Funken steigen aus der Stadt auf
      const x = (i * 97 + Math.sin(t * .6 + i) * 9) % b, y = boden - ((t * (5 + i % 5) + i * 31) % 90);
      g.fillStyle = y < boden - 60 ? "#3c8f86" : "#86efa0"; g.fillRect(x | 0, y | 0, 1, 1);
    }
    const ky = h - 31 + Math.sin(t * 2) * 2; // schwebender Kristall auf der Kiste
    g.fillStyle = "#86efa022"; g.fillRect(b * .13 + 24 | 0, ky - 15 | 0, 13, 19); g.fillRect(b * .13 + 21 | 0, ky - 11 | 0, 19, 11);
    kristall(g, b * .13 + 25 | 0, ky - 13 | 0, "#86efa0");
  }
}

/* Eine Uhr für alle Szenen: 20 Bilder je Sekunde, steht still, wenn nichts zu sehen ist. */
const Buehne = {
  szenen: new Set(), an: true, letzte: 0,
  dazu(s) { this.szenen.add(s); s.malen(performance.now() / 1000); },
  weg(s) { this.szenen.delete(s); },
  lauf(ms) {
    requestAnimationFrame(Buehne.lauf);      // zuerst: ein Fehler in einer Szene hält die anderen nicht an
    if (Buehne.an && !document.hidden && ms - Buehne.letzte > 48) { Buehne.letzte = ms; Buehne.szenen.forEach(s => s.malen(ms / 1000)); }
  },
};
requestAnimationFrame(Buehne.lauf);
/* Ohne Bewegung steht das Bild still, muss Füllstand und Farbe aber trotzdem zeigen */
setInterval(() => { if (!Buehne.an) Buehne.szenen.forEach(s => s.malen(1)); }, 400);
addEventListener("resize", () => Buehne.szenen.forEach(s => s.malen(performance.now() / 1000)));
