"use strict";
/* Alle Bilder entstehen hier aus Code: Kristalle, Zeichen, Kurbel und die Szenen. */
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

/* ---------- Kurbel, der kleine Werkstatt-Roboter ---------- */
const FARBEN = { k: "#22131a", H: "#ffe9ad", L: "#efb65e", B: "#cb8238", S: "#8b4c25", D: "#5d2f1e", r: "#8e1f35", R: "#d83c4c", P: "#ff8078",
  e: "#0b2c3e", E: "#123f55", g: "#86efa0", G: "#3aa86a", t: "#5c6480", T: "#8f9ab8", W: "#d5def0", n: "#343a55" };
const KURBEL = [
  ".......kkkk.......", "......kgggGk......", ".......kGGk.......", "........kn........", "........kT........",
  "....kkkkkkkkkk....", "..kkLHHHHLLBBSkk..", ".kLHHHLLLLBBBBSSk.", ".kLHkkkkkkkkkkBSk.", "kLHkeeeeeeeeeEkSSk",
  "kLLkeeeeeeeeEEkSDk", "kLBkeeeeeeeeEEkSDk", "kLBkeeeeeeeEEEkSDk", "kLBkeeeeeeEEEEkSDk", ".kBBkkkkkkkkkkBSk.",
  ".kBBBBBBBBSSSSSDk.", "..kkRPPRRRRRRrkk..", ".kRPRRRRRRRRRrrrk.", "..kkkrRRRrrrkkk...", "..kLHLkrRkBBBSk...",
  ".kLHLLkrrkBBBSSk..", ".kLLBBBkkBWWBSDk..", ".kLBBBBBBBWWSSDk..", ".kBBBBBBBSSSSDDk..", "..kSSSSSSSDDDDk...",
  "...kkkkkkkkkkk....", ".....kTtttnk......"];
const _kurbel = (() => {
  const c = leinwand(18, 27), g = c.getContext("2d");
  KURBEL.forEach((z, y) => [...z].forEach((p, x) => { if (FARBEN[p]) { g.fillStyle = FARBEN[p]; g.fillRect(x, y, 1, 1); } }));
  return c;
})();

/* x,y = Mitte unten. art: ruhe | gehen | lampe | besen | jubel */
function malKurbel(g, x, y, t, art = "ruhe", links = false) {
  const wipp = art === "jubel" ? Math.abs(Math.round(Math.sin(t * 9) * 5)) : Math.round(Math.sin(t * (art === "ruhe" ? 2.4 : 9)) * .7);
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.fillStyle = "#0006"; g.fillRect(-8, -1, 16, 2);
  if (links) g.scale(-1, 1);
  // Rad
  const ry = art === "jubel" ? -wipp : 0;
  g.fillStyle = FARBEN.k; g.fillRect(-4, -9 + ry, 8, 9); g.fillRect(-5, -8 + ry, 10, 7);
  g.fillStyle = FARBEN.t; g.fillRect(-4, -8 + ry, 8, 7);
  g.fillStyle = FARBEN.W;
  const w = art === "ruhe" ? 0 : Math.floor(t * 12) % 4;
  [[0, -3], [2, 0], [0, 2], [-3, 0]].forEach(([dx, dy], i) => { if (i % 2 === w % 2) g.fillRect(dx, dy - 5 + ry, 1, 2); });
  g.fillStyle = FARBEN.k; g.fillRect(-1, -6 + ry, 2, 2);
  const oy = -35 - wipp + (art === "jubel" ? 0 : 1);
  // hinterer Arm
  g.fillStyle = FARBEN.k; g.fillRect(-11, oy + 20, 4, 7); g.fillStyle = FARBEN.S; g.fillRect(-10, oy + 21, 2, 5);
  g.drawImage(_kurbel, -9, oy);
  // Auge: zwinkert ab und zu
  const zu = (t % 4.3) < .13, blick = art === "ruhe" ? [0, 1, 1, 0, -1, 0][Math.floor(t / 1.3) % 6] : 1;
  if (art === "jubel") {
    g.fillStyle = "#8ff3ff"; [[-4, 1], [-3, 0], [-2, 1], [1, 1], [2, 0], [3, 1]].forEach(([a, b]) => g.fillRect(a, oy + 10 + b, 1, 2));
  } else if (zu) { g.fillStyle = "#8ff3ff"; g.fillRect(-4, oy + 12, 2, 1); g.fillRect(2, oy + 12, 2, 1); }
  else for (const a of [-4, 1]) {
    g.fillStyle = "#4cc9e8"; g.fillRect(a + blick, oy + 10, 3, 4);
    g.fillStyle = "#d9fbff"; g.fillRect(a + blick, oy + 10, 2, 2);
  }
  // vorderer Arm samt Werkzeug
  const arm = (ax, ay, ex, ey) => {
    const n = Math.max(Math.abs(ex - ax), Math.abs(ey - ay));
    for (const [f, d] of [[FARBEN.k, 4], [FARBEN.L, 2]]) for (let i = 0; i <= n; i++) {
      g.fillStyle = f; g.fillRect(Math.round(ax + (ex - ax) * i / n) - d / 2, Math.round(ay + (ey - ay) * i / n) - d / 2, d, d);
    }
  };
  if (art === "besen") {
    const s = Math.round(Math.sin(t * 9) * 4);
    g.fillStyle = "#3b2012"; for (let i = 0; i < 24; i++) g.fillRect(Math.round(10 + s * i / 24), -28 + i, 3, 1);
    g.fillStyle = "#b5793d"; for (let i = 0; i < 24; i++) g.fillRect(Math.round(10 + s * i / 24) + 1, -28 + i, 1, 1);
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? "#e8c15a" : "#b98a2c"; g.fillRect(7 + s + i, -6, 1, 5 + (i % 3 === 0 ? 1 : 0)); }
    g.fillStyle = "#a02c3c"; g.fillRect(7 + s, -7, 9, 2);
    arm(6, oy + 21, 11 + Math.round(s / 3), -18);
  } else if (art === "lampe") {
    arm(6, oy + 21, 13, oy + 18);
    g.fillStyle = FARBEN.k; g.fillRect(11, oy + 18, 7, 9); g.fillStyle = "#ffe78a"; g.fillRect(12, oy + 20, 5, 6);
    g.fillStyle = "#fff"; g.fillRect(13, oy + 21, 2, 3); g.fillStyle = FARBEN.S; g.fillRect(11, oy + 18, 7, 1);
  } else if (art === "jubel") arm(6, oy + 21, 11, oy + 11);
  else { arm(6, oy + 21, 8, oy + 26); }
  g.restore();
}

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

/* Titel und Scan: Dachterrasse über der nächtlichen Stadt */
class Stadt {
  constructor(c) { this.c = c; this.art = "ruhe"; }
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
    const kx = this.art === "lampe" ? (b * .5 + Math.sin(t * .5) * b * .26) : b * .245, links = this.art === "lampe" && Math.cos(t * .5) < 0;
    if (this.art === "lampe") { const d = links ? -1 : 1; g.fillStyle = "#ffe78a1c"; for (let i = 0; i < 46; i++) g.fillRect(kx + d * (14 + i) | 0, h - 27 - i * .5 | 0, 1, 6 + i | 0); }
    if (!this.ohneFigur) malKurbel(g, kx, h - 10, t, this.art, links);
    const ky = h - 31 + Math.sin(t * 2) * 2; // schwebender Kristall auf der Kiste
    g.fillStyle = "#86efa022"; g.fillRect(b * .13 + 24 | 0, ky - 15 | 0, 13, 19); g.fillRect(b * .13 + 21 | 0, ky - 11 | 0, 19, 11);
    kristall(g, b * .13 + 25 | 0, ky - 13 | 0, "#86efa0");
  }
}

/* Leiste unten: Werkstatt mit einem Kristall je Kategorie. Je mehr darin steckt, desto heller. */
class Werkstatt {
  constructor(c, klein) { this.c = c; this.art = "ruhe"; this.zahlen = {}; this.staub = []; this.klein = klein; this.x = 60; this.ziel = 60; }
  bauen() {
    const r = this.c.getBoundingClientRect(), f = Math.max(2, Math.round(r.height / 62)), b = Math.ceil(r.width / f), h = Math.ceil(r.height / f);
    if (this.b === b && this.h === h) return;
    Object.assign(this, { b, h }); this.c.width = b; this.c.height = h;
    const s = this.still = leinwand(b, h), g = s.getContext("2d"), z = zufall(13);
    for (let y = 0; y < h; y += 5) for (let x = -(y / 5 % 2) * 6; x < b; x += 12) {
      const d = z(); g.fillStyle = d < .12 ? "#3a2f58" : d < .25 ? "#272048" : "#2e2650"; g.fillRect(x, y, 11, 4);
      g.fillStyle = "#413561"; g.fillRect(x, y, 11, 1); g.fillStyle = "#1a1536"; g.fillRect(x, y + 4, 12, 1); g.fillRect(x + 11, y, 1, 5);
    }
    // Rohre mit Messuhr
    g.fillStyle = "#3a1f22"; g.fillRect(0, 2, b, 5); g.fillStyle = "#a75f3a"; g.fillRect(0, 3, b, 3); g.fillStyle = "#e9a765"; g.fillRect(0, 3, b, 1);
    for (let x = 18; x < b; x += 64) { g.fillStyle = "#3a1f22"; g.fillRect(x, 1, 5, 7); g.fillStyle = "#c98050"; g.fillRect(x + 1, 2, 3, 5); }
    // Fenster
    const fx = b - 46; g.fillStyle = "#2a1620"; g.fillRect(fx, 11, 34, 27); g.fillStyle = "#151a52"; g.fillRect(fx + 2, 13, 30, 23);
    g.fillStyle = "#4a2f72"; g.fillRect(fx + 2, 27, 30, 9); g.fillStyle = "#14102f"; [[2, 8], [9, 13], [16, 6], [22, 11], [27, 7]].forEach(([a, k]) => g.fillRect(fx + a, 36 - k, 6, k));
    g.fillStyle = "#ffd66b"; [[11, 26], [13, 30], [24, 29], [4, 31]].forEach(([a, k]) => g.fillRect(fx + a, k, 1, 1)); g.fillStyle = "#fff1cf"; g.fillRect(fx + 23, 16, 4, 4);
    g.fillStyle = "#8a5638"; g.fillRect(fx + 16, 13, 2, 23); g.fillRect(fx + 2, 24, 30, 1); g.fillStyle = "#b87a4c"; g.fillRect(fx - 2, 38, 38, 3);
    // Regal
    this.regal = 34;
    if (!this.klein) { g.fillStyle = "#2a1620"; g.fillRect(8, this.regal, Math.min(b - 66, 16 * 11 + 8), 5); g.fillStyle = "#a8683a"; g.fillRect(8, this.regal, Math.min(b - 66, 16 * 11 + 8), 3); g.fillStyle = "#e0a25e"; g.fillRect(8, this.regal, Math.min(b - 66, 16 * 11 + 8), 1); }
    if (!this.klein && b > 330) this.einrichten(g, b, h);
    // Holzboden
    g.fillStyle = "#20131f"; g.fillRect(0, h - 11, b, 11);
    for (let x = 0; x < b; x += 30) { g.fillStyle = "#6e4634"; g.fillRect(x, h - 10, 29, 4); g.fillStyle = "#936046"; g.fillRect(x, h - 10, 29, 1); g.fillStyle = "#57352c"; g.fillRect(x - 14, h - 5, 29, 5); g.fillStyle = "#7b4f3c"; g.fillRect(x - 14, h - 5, 29, 1); }
  }
  /* Werkbank, Werkzeugwand, Karte und Fässer */
  einrichten(g, b, h) {
    const q = (f, x, y, w, k) => { g.fillStyle = f; g.fillRect(x, y, w, k); }, u = h - 10;
    const x = 206;
    q("#2a1620", x, 11, 62, 21); q("#5b3a3a", x + 1, 12, 60, 19); q("#6f4a44", x + 1, 12, 60, 1);       // Lochwand
    for (let i = 0; i < 60; i += 4) for (let j = 2; j < 18; j += 4) q("#472b30", x + 2 + i, 12 + j, 1, 1);
    q("#d5def0", x + 6, 14, 5, 3); q("#8f9ab8", x + 7, 17, 3, 2); q("#b5793d", x + 8, 19, 1, 9);          // Hammer
    q("#d5def0", x + 17, 14, 2, 3); q("#d5def0", x + 21, 14, 2, 3); q("#b7c3d9", x + 18, 17, 4, 2); q("#8f9ab8", x + 19, 19, 2, 9); // Schlüssel
    q("#d83c4c", x + 30, 20, 3, 8); q("#d5def0", x + 31, 14, 1, 6);                                       // Schraubendreher
    q("#ffd66b", x + 38, 19, 3, 9); q("#8f9ab8", x + 39, 14, 1, 5);
    for (let i = 0; i < 12; i++) q(i % 2 ? "#8f9ab8" : "#d5def0", x + 46 + i, 20 + (i % 2), 1, 3); q("#b5793d", x + 46, 16, 5, 4); // Säge
    const y = u - 15;                                                                                     // Werkbank
    q("#2a1620", x - 2, y, 66, 5); q("#a8683a", x - 2, y, 66, 3); q("#e0a25e", x - 2, y, 66, 1);
    for (const k of [x + 1, x + 56]) { q("#2a1620", k, y + 4, 5, 11); q("#7d4a2c", k + 1, y + 4, 3, 11); }
    q("#4b2c24", x + 6, y + 9, 50, 2); q("#8a5638", x + 20, y + 5, 20, 5); q("#ffd66b", x + 29, y + 7, 2, 1);
    q("#22131a", x + 5, y - 7, 11, 7); q("#8f9ab8", x + 6, y - 6, 9, 5); q("#86efa0", x + 7, y - 5, 5, 3); // Messgerät
    q("#d83c4c", x + 13, y - 5, 1, 1); q("#22131a", x + 25, y - 3, 12, 3); q("#cb8238", x + 26, y - 2, 10, 2); q("#ffe9ad", x + 26, y - 2, 4, 1);
    q("#22131a", x + 48, y - 9, 1, 9); q("#d83c4c", x + 43, y - 11, 8, 3); q("#ffe78a", x + 44, y - 8, 6, 1); q("#ffe78a22", x + 41, y - 7, 12, 7); // Lampe
    const fass = (k, f, d) => { q("#22131a", k, u - 17, 14, 18); q(f, k + 1, u - 16, 12, 16); q(d, k + 9, u - 16, 4, 16); q("#ffffff55", k + 3, u - 16, 1, 16); q("#3a2a2f", k, u - 13, 14, 2); q("#3a2a2f", k, u - 5, 14, 2); };
    if (b > 380) { fass(x + 76, "#3f8f7a", "#256355"); fass(x + 91, "#b0533f", "#7a3030"); q("#22131a", x + 84, u - 31, 14, 14); q("#a8683a", x + 85, u - 30, 12, 12); q("#d69550", x + 85, u - 30, 12, 2); q("#6e3f28", x + 85, u - 25, 12, 1); }
  }
  malen(t) {
    this.bauen();
    const g = this.c.getContext("2d"), { b, h } = this, dt = Math.min(.1, t - (this.alt || t)); this.alt = t;
    g.drawImage(this.still, 0, 0);
    if (!this.klein) Object.keys(KAT).slice(1).forEach((k, i) => {
      const n = this.zahlen[k] || 0, x = 12 + i * 16; if (x > b - 70) return;
      const hell = n ? Math.min(1, .62 + Math.log10(n + 1) * .25) : .14, wahl = this.wahl === k, y = this.regal - 15 - (wahl ? 3 + Math.round(Math.sin(t * 5)) : 0);
      if (n) { g.fillStyle = KAT[k][1] + (wahl ? "50" : "1e"); g.fillRect(x - 1, y - 1, 13, 15); g.fillRect(x - 3, y + 2, 17, 9); }
      kristall(g, x, y, KAT[k][1], hell);
    });
    if (this.art === "besen") {
      const m = b * .5 + Math.sin(t * 1.1) * b * .28, links = Math.cos(t * 1.1) < 0;
      if (Math.random() < .5) this.staub.push([m + (links ? -16 : 16), h - 5, Math.random() * 1.4 * (links ? -1 : 1), -Math.random() * 1.4, 1, Math.random() < .2]);
      this.staub = this.staub.filter(s => { s[0] += s[2]; s[1] += s[3]; s[3] += .03; s[4] -= .03; g.fillStyle = s[5] ? "#86efa0" : "#cdb9a4"; if (s[4] > .2) g.fillRect(s[0] | 0, s[1] | 0, s[4] > .6 ? 2 : 1, s[4] > .6 ? 2 : 1); return s[4] > 0; });
      malKurbel(g, m, h - 2, t, "besen", links); return;
    }
    if (this.art === "jubel") { malKurbel(g, b / 2, h - 2, t, "jubel"); for (let i = 0; i < 18; i++) { g.fillStyle = Object.values(KAT)[i % 11 + 1][1]; g.fillRect((i * 53 + t * 6) % b | 0, (i * 29 + t * 22) % h | 0, 2, 2); } return; }
    if (Math.abs(this.ziel - this.x) < 2) { if (t > (this.warte || 0)) { this.ziel = 20 + Math.random() * (b - 40); this.warte = t + 5 + Math.random() * 7; } }
    const weg = this.ziel - this.x, geht = Math.abs(weg) >= 2;
    if (geht) this.x += Math.sign(weg) * Math.min(Math.abs(weg), 24 * dt);
    malKurbel(g, this.x, h - 2, t, geht ? "gehen" : "ruhe", geht && weg < 0);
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
addEventListener("resize", () => Buehne.szenen.forEach(s => s.malen(performance.now() / 1000)));
