"use strict";
/* ---------- Draht zum Mac-Teil. Ohne ihn (im Browser) antwortet der Übungsmodus. ---------- */
const draht = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.inventarium, offen = new Map(), hoerer = {};
let laufnr = 0;
function frag(was, mehr = {}) {
  if (!draht) return Uebung.antworte({ was, ...mehr });
  return new Promise((gut, schlecht) => { const id = ++laufnr; offen.set(id, [gut, schlecht]); draht.postMessage(JSON.stringify({ id, was, ...mehr })); });
}
function antwort(id, ok, daten) { const p = offen.get(id); offen.delete(id); if (p) ok ? p[0](daten) : p[1](new Error(daten)); }
function ereignis(name, daten) { if (hoerer[name]) hoerer[name](daten); }

/* ---------- Werkzeug ---------- */
const $ = s => document.querySelector(s);
function el(tag, eig = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(eig)) {
    if (k === "klasse") e.className = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "stil") e.style.cssText = v; else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kinder.flat().filter(k => k != null && k !== false)); return e;
}
function gr(b) { const e = ["B", "KB", "MB", "GB", "TB"]; let i = 0; while (b >= 1000 && i < 4) { b /= 1000; i++; } return b ? b.toLocaleString("de-DE", { maximumFractionDigits: b < 10 && i > 2 ? 1 : 0 }) + " " + e[i] : "–"; }
const mehrzahl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
function vorZeit(t) { return t < 0 ? "unbekannt" : t === 0 ? "heute" : t === 1 ? "gestern" : t < 14 ? `vor ${t} Tagen` : t < 60 ? `vor ${Math.round(t / 7)} Wochen` : t < 365 ? `vor ${Math.round(t / 30)} Monaten` : t < 700 ? "vor über 1 Jahr" : `vor ${Math.floor(t / 365)} Jahren`; }
const kurz = p => Z.heim && p.startsWith(Z.heim + "/") ? "~" + p.slice(Z.heim.length) : p;
const datum = s => new Date(s * 1000).toLocaleDateString("de-DE", { day: "numeric", month: "short", year: "numeric" });
const summe = l => l.reduce((s, a) => s + a.summe, 0);

/* ---------- Zustand ---------- */
const HERKUNFT = { store: "App Store", direkt: "Direkt geladen", brew: "Homebrew", steam: "Steam", macos: "Von macOS" };
const CHIP = { a: "Apple-Chip", u: "Apple-Chip und Intel", i: "Intel, läuft übersetzt", "": "nicht erkennbar" };
const FARBEN_F = { mitternacht: ["Mitternacht", "#2740b8", "#050731"], minze: ["Minze", "#14775f", "#021914"], rubin: ["Rubin", "#96244c", "#1e0410"], amethyst: ["Amethyst", "#6030ae", "#110527"], schiefer: ["Schiefer", "#4e596e", "#0c0f15"] };
let ALLE = [], APPS = [], MACOS = [], platte = { gesamt: 1, frei: 1 }, eigenes = { notizen: {}, kategorien: {}, farbe: "mitternacht", ton: false, voll: true, bewegung: true };
const Z = { ort: "", kat: "alle", tipp: "", her: "", suche: "", sort: "summe", ab: true, wahl: null, reiter: 0, held: 0, heim: "", vollzugriff: true, zeit: 0, seite: null };
let merkUhr = 0;
function merken() { clearTimeout(merkUhr); merkUhr = setTimeout(() => frag("merken", { wert: eigenes }).catch(() => hilfe("Das ließ sich gerade nicht speichern.")), 300); }
function uebernehmen(r) {
  const tage = s => s ? Math.max(0, Math.floor((Date.now() / 1000 - s) / 86400)) : -1;
  ALLE = r.apps.map(a => ({ ...a, summe: a.p + a.d + a.c, nutzung: tage(a.benutzt), da: tage(a.seit), kat: KAT[eigenes.kategorien[a.id]] ? eigenes.kategorien[a.id] : KAT[a.kat] ? a.kat : "sonstiges" }));
  APPS = ALLE.filter(a => a.her !== "macos"); MACOS = ALLE.filter(a => a.her === "macos"); platte = r.platte; Z.vollzugriff = r.vollzugriff; Z.zeit = r.zeit;
}
const TIPPS = {
  gross: ["Die 5 größten", "Hier liegt am meisten Platz.", "#ff6b7d", () => [...APPS].sort((a, b) => b.summe - a.summe).slice(0, 5)],
  lange: ["Über 1 Jahr nicht benutzt", "Vielleicht kann davon etwas weg.", "#ffa95c", () => APPS.filter(a => a.nutzung >= 365)],
  cache: ["Viel Zwischenspeicher", "Mehr als 2 GB, die sich von selbst wieder füllen.", "#6fe0ea", () => APPS.filter(a => a.c > 2e9)],
  neu: ["Neu in den letzten 30 Tagen", "Erkennst du alles wieder?", "#86efa0", () => APPS.filter(a => a.da >= 0 && a.da <= 30)],
  auto: ["Startet beim Anmelden", "Läuft los, bevor du etwas öffnest.", "#c58bff", () => APPS.filter(a => a.auto)],
  intel: ["Noch für Intel gebaut", "Läuft auf Apple-Chips nur übersetzt.", "#b7c3d9", () => APPS.filter(a => a.chip === "i")],
};
const hilfe = t => { $("#hilfe span").textContent = t; }, ortName = t => { $("#ort").textContent = t; };
const symbol = a => a.bild ? el("img", { src: a.bild, alt: "" }) : zeichen(a.kat, KAT[a.kat][1]);
const kristall3 = f => el("div", { klasse: "dreh", stil: `background-image:url(${drehStreifen(f)})` });
function saeule(l, breite = 100) { const t = ["p", "d", "c"].map(k => [k, l.reduce((s, a) => s + a[k], 0)]), s = t.reduce((x, [, g]) => x + g, 0) || 1; return el("div", { klasse: "saeule", stil: `width:${breite}%` }, t.filter(([, g]) => g).map(([k, g]) => el("i", { klasse: "s-" + k, stil: `flex:${Math.max(g / s, .02)}` }))); }
const bildnis = new Bildnis(document.createElement("canvas"));
function seite(name, klasse, ...k) { Z.ort = name; if (name !== "status") Buehne.weg(bildnis); $("#buehne").className = klasse; $("#buehne").replaceChildren(...k); }
function bewege(liste, ev, wahl) { const s = { ArrowDown: 1, ArrowUp: -1 }[ev.key]; if (!s || !liste.length) return false; const i = liste.findIndex(x => x === wahl()); liste[(i + s + liste.length) % liste.length].focus(); return true; }

/* ---------- Übersicht ---------- */
function status() {
  Object.assign(Z, { tipp: "", her: "", suche: "", kat: "alle" }); ortName("Übersicht");
  const gruppen = Object.keys(KAT).slice(1).map(k => [k, APPS.filter(a => a.kat === k)]).filter(([, l]) => l.length).sort((a, b) => summe(b[1]) - summe(a[1])), max = Math.max(1, ...gruppen.map(([, l]) => summe(l)));
  const sagen = l => { const g = [...l].sort((a, b) => b.summe - a.summe).slice(0, 3); hilfe("Am größten: " + g.map(a => `${a.name} (${gr(a.summe)})`).join(", ")); };
  const zeig = (b, l, i) => { trupp.querySelectorAll(".an").forEach(x => x.classList.remove("an")); b.classList.add("an"); if (Z.held !== i) Ton.spiel("zeiger"); Z.held = i; sagen(l); };
  const helden = gruppen.map(([k, l], i) => el("button", { klasse: "held", onclick: () => { Ton.spiel("gut"); liste({ kat: k }); }, onmouseenter: ev => zeig(ev.currentTarget, l, i), onfocus: ev => zeig(ev.currentTarget, l, i) },
    kristall3(KAT[k][1]), el("h3", {}, KAT[k][0]), el("span", { klasse: "menge" }, mehrzahl(l.length, "Programm", "Programme")), saeule(l, Math.max(7, summe(l) / max * 100)), el("span", { klasse: "gr" }, gr(summe(l)))));
  const trupp = el("nav", { klasse: "fenster trupp", "aria-label": "Kategorien" }, helden, el("div", { klasse: "farbhilfe" }, [["p", "Programm"], ["d", "Daten"], ["c", "Cache"]].map(([k, t]) => el("span", {}, el("i", { klasse: "s-" + k }), t))));
  const befehl = (t, tun) => el("button", { onclick: () => { Ton.spiel("gut"); tun(); } }, t), tage = Math.floor((Date.now() / 1000 - Z.zeit) / 86400);
  const menue = el("nav", { klasse: "fenster befehle menue", "aria-label": "Befehle" }, befehl("Alle Programme", () => liste({})), befehl("Suchen", () => { liste({}); $(".kopfzeile input").focus(); }), befehl("Tipps", tipps), befehl("Einstellungen", einstellungen));
  seite("status", "status", trupp, menue, el("div", { klasse: "unten" }, el("div", { klasse: "fenster portrait" }, bildnis.c, el("p", {}, "Ilva")),
    el("dl", { klasse: "fenster zaehler" }, [["Programme", APPS.length], ["Belegt", gr(summe(APPS))], ["Frei", gr(platte.frei)], ["Gescannt", draht ? vorZeit(Math.max(0, tage)) : "Übung"]].flatMap(([a, b]) => [el("dt", {}, a), el("dd", {}, b)]))));
  Buehne.dazu(bildnis); Z.seite = ev => { if (ev.key === "ArrowRight" && helden.includes(document.activeElement)) { menue.firstChild.focus(); return true; } if (ev.key === "ArrowLeft" && menue.contains(document.activeElement)) { (helden[Z.held] || helden[0]).focus(); return true; } if (ev.key === "/") { liste({}); $(".kopfzeile input").focus(); return true; } return bewege(menue.contains(document.activeElement) ? [...menue.children] : helden, ev, () => document.activeElement); };
  const start = helden[Math.min(Z.held, helden.length - 1)]; if (start) start.focus({ preventScroll: true }); else hilfe("Noch leer. Scanne deinen Mac in den Einstellungen.");
}

/* ---------- Liste ---------- */
const menge = () => Z.her === "macos" ? MACOS : Z.tipp ? TIPPS[Z.tipp][3]() : APPS;
function treffer() {
  const s = Z.suche.toLowerCase(), l = menge().filter(a => (Z.kat === "alle" || a.kat === Z.kat) && (!Z.her || a.her === Z.her) && (!s || [a.name, a.text, a.firma, a.kennung, eigenes.notizen[a.id] || "", KAT[a.kat][0], HERKUNFT[a.her], ...a.orte.map(o => o.pfad)].join("\n").toLowerCase().includes(s)));
  const v = { name: (a, b) => a.name.localeCompare(b.name, "de"), nutzung: (a, b) => a.nutzung - b.nutzung, summe: (a, b) => a.summe - b.summe }[Z.sort]; l.sort((a, b) => Z.ab ? v(b, a) : v(a, b));
  return Z.sort === "nutzung" ? [...l.filter(a => a.nutzung >= 0), ...l.filter(a => a.nutzung < 0)] : l;
}
function liste(neu) {
  Object.assign(Z, neu);
  const titel = el("h2"), feld = el("input", { type: "search", placeholder: "Suchen", "aria-label": "Suchen nach Name, Hersteller, Notiz oder Ordner", oninput: ev => { Z.suche = ev.target.value; zeichne(); } }), spalten = el("div", { klasse: "spalten" }), rolle = el("div", { klasse: "rolle" }), karte = el("aside", { klasse: "fenster karte" }); feld.value = Z.suche;
  const her = el("select", { "aria-label": "Herkunft", onchange: ev => { Z.her = ev.target.value; if (Z.her === "macos") Object.assign(Z, { tipp: "", kat: "alle" }); Ton.spiel("zeiger"); zeichne(); } }, el("option", { value: "" }, "Jede Herkunft"), Object.entries(HERKUNFT).filter(([k]) => ALLE.some(a => a.her === k)).map(([k, t]) => el("option", { value: k, selected: k === Z.her }, t)));
  const blaettern = r => { const k = ["alle", ...Object.keys(KAT).slice(1).filter(x => menge().some(a => a.kat === x))]; Z.kat = k[(Math.max(0, k.indexOf(Z.kat)) + r + k.length) % k.length]; Ton.spiel("gut"); zeichne(); };
  const pfeil = (r, t) => el("button", { klasse: "pfeil" + (r > 0 ? " rechts" : ""), "aria-label": t, title: t, onclick: () => blaettern(r) }, el("i"));
  function zeichne() {
    const l = treffer(); if (!l.some(a => a.id === Z.wahl)) Z.wahl = l.length ? l[0].id : null;
    titel.textContent = Z.kat === "alle" ? Z.tipp ? TIPPS[Z.tipp][0] : "Alle Programme" : KAT[Z.kat][0]; ortName(`${mehrzahl(l.length, "Programm", "Programme")}, ${gr(summe(l))}`);
    spalten.replaceChildren(...[["name", "Name", "n"], ["nutzung", "Zuletzt benutzt", "z"], ["summe", "Größe", "g"]].map(([k, t, c]) => el("button", { klasse: c + (Z.sort === k ? " gold" : ""), onclick: () => { Ton.spiel("zeiger"); if (Z.sort === k) Z.ab = !Z.ab; else { Z.sort = k; Z.ab = k !== "name"; } zeichne(); } }, t, Z.sort === k && el("i", { klasse: Z.ab ? "ab" : "auf" }))));
    rolle.replaceChildren(...l.map(a => el("button", { klasse: "zeile" + (a.id === Z.wahl ? " an" : ""), "data-id": a.id, tabindex: "-1", onclick: () => waehl(a.id) }, symbol(a), el("span", { klasse: "n" }, a.name, eigenes.notizen[a.id] && el("em", { title: eigenes.notizen[a.id] }, " ·Notiz"), eigenes.voll && el("small", {}, a.text || a.firma || HERKUNFT[a.her])), el("span", { klasse: "z" + (a.nutzung >= 365 ? " alt" : "") }, a.nutzung < 0 ? "–" : vorZeit(a.nutzung)), el("span", { klasse: "g" }, gr(a.summe)))));
    if (!l.length) rolle.append(el("div", { klasse: "leer" }, "Hier passt nichts zu deiner Auswahl.")); else rolle.querySelector(".an").scrollIntoView({ block: "nearest" }); zeigKarte();
  }
  function waehl(id) { if (id !== Z.wahl) Ton.spiel("zeiger"); Z.wahl = id; rolle.querySelectorAll(".zeile").forEach(z => { const w = z.dataset.id === id; z.classList.toggle("an", w); if (w) z.scrollIntoView({ block: "nearest" }); }); zeigKarte(); }
  function zeigKarte() {
    const a = ALLE.find(x => x.id === Z.wahl); if (!a) { karte.replaceChildren(el("div", { klasse: "leer" }, "Kein Programm ausgewählt.")); return; }
    hilfe(a.text || [a.name, a.firma && "von " + a.firma].filter(Boolean).join(" "));
    const blatt = [() => [el("div", { klasse: "gesamt" }, gr(a.summe)), saeule([a]), el("div", { klasse: "legende" }, [["p", "Programm"], ["d", "Daten"], ["c", "Cache"]].map(([k, t]) => el("span", {}, el("i", { klasse: "s-" + k }), t, el("b", {}, gr(a[k]))))),
        el("dl", { klasse: "angaben" }, [["Zuletzt benutzt", vorZeit(a.nutzung)], ["Installiert", a.seit ? datum(a.seit) : "unbekannt"], ["Herkunft", HERKUNFT[a.her]], ["Version", a.version || "–"], ["Gebaut für", CHIP[a.chip]], a.auto && ["Autostart", "ja"], a.dienst && ["Hintergrunddienst", "ja"]].filter(Boolean).flatMap(([x, y]) => [el("dt", {}, x), el("dd", {}, y)]))],
      () => [...a.orte.map(o => el("button", { klasse: "ort", title: "Im Finder zeigen", onclick: () => zeigen(o.pfad) }, el("b", {}, o.art, el("i", {}, o.gesperrt ? "verschlossen" : o.groesse ? gr(o.groesse) : "")), el("span", {}, kurz(o.pfad)), o.geteilt && el("em", {}, el("small", {}, "Geteilt mit anderen, zählt hier nicht mit")))), a.kennung && el("small", {}, "Kennung: " + a.kennung)],
      () => { const n = el("textarea", { placeholder: "Zum Beispiel: brauche ich für die Arbeit", "aria-label": "Notiz", oninput: ev => { const t = ev.target.value.trim(); if (t) eigenes.notizen[a.id] = t; else delete eigenes.notizen[a.id]; merken(); }, onchange: zeichne }); n.value = eigenes.notizen[a.id] || "";
        return [el("div", { klasse: "label" }, "Deine Notiz"), n, el("div", { klasse: "label" }, "Kategorie"), el("select", { "aria-label": "Kategorie ändern", onchange: ev => { a.kat = eigenes.kategorien[a.id] = ev.target.value; merken(); if (Z.kat !== "alle") Z.kat = a.kat; Ton.spiel("gut"); zeichne(); } }, Object.entries(KAT).slice(1).map(([k, [t]]) => el("option", { value: k, selected: k === a.kat }, t)))]; }][Z.reiter]();
    karte.replaceChildren(el("div", { klasse: "kopf" }, el("div", { klasse: "bild" }, symbol(a)), el("div", {}, el("h2", {}, a.name), el("small", {}, a.firma || HERKUNFT[a.her]))),
      el("div", { klasse: "reiter" }, ["Werte", "Ordner", "Notiz"].map((t, i) => el("button", { klasse: i === Z.reiter ? "auf" : "", "aria-pressed": String(i === Z.reiter), onclick: () => { Z.reiter = i; Ton.spiel("zeiger"); zeigKarte(); } }, t))), el("div", { klasse: "blatt" }, blatt));
  }
  Z.seite = ev => {
    if (ev.target.matches("textarea,select")) { if (ev.key === "Escape") { ev.target.blur(); return true; } return false; }
    const l = treffer(), i = l.findIndex(a => a.id === Z.wahl), s = { ArrowDown: 1, ArrowUp: -1, PageDown: 9, PageUp: -9 }[ev.key]; if (s && l.length) { waehl(l[Math.max(0, Math.min(l.length - 1, i + s))].id); return true; }
    if (ev.key === "Escape" && Z.suche) { Z.suche = feld.value = ""; zeichne(); return true; } if (ev.target === feld) { if (ev.key === "Escape") zurueck(); return ev.key === "Escape"; }
    if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") { blaettern(ev.key === "ArrowLeft" ? -1 : 1); return true; } if ("123".includes(ev.key) && ev.key) { Z.reiter = +ev.key - 1; Ton.spiel("zeiger"); zeigKarte(); return true; } if (ev.key === "/") { feld.focus(); return true; }
    return false;
  };
  seite("liste", "liste2", el("div", { klasse: "fenster kopfzeile" }, rueckKnopf(), el("div", { klasse: "blaettern" }, pfeil(-1, "Vorige Kategorie"), titel, pfeil(1, "Nächste Kategorie")), feld, her), el("section", { klasse: "fenster tafel" }, spalten, rolle), karte); zeichne();
}
const rueckKnopf = () => el("button", { klasse: "knopf", onclick: zurueck }, "Zurück");
function zurueck() { Ton.spiel("zurueck"); if (Z.ort === "liste" && Z.tipp) tipps(); else status(); }

/* ---------- Tipps und Einstellungen ---------- */
function tipps() {
  Object.assign(Z, { kat: "alle", her: "", suche: "" }); ortName("Tipps"); hilfe("Ilva hat nachgesehen, wo sich ein zweiter Blick lohnt.");
  const waehl = ev => { knoepfe.forEach(k => k.classList.remove("an")); ev.currentTarget.classList.add("an"); };
  const knoepfe = Object.entries(TIPPS).map(([k, [t, u, f, hol]]) => { const l = hol(); return el("button", { klasse: "tipp", onclick: () => { Ton.spiel("gut"); liste({ tipp: k, kat: "alle" }); }, onfocus: waehl, onmouseenter: waehl }, kristall3(f), el("div", {}, el("h3", {}, t), el("small", {}, l.length ? u : "Nichts gefunden.")), el("b", {}, l.length ? `${l.length} · ${k === "cache" ? gr(l.reduce((s, a) => s + a.c, 0)) : gr(summe(l))}` : "0")); });
  seite("tipps", "seite", el("section", { klasse: "fenster" }, knoepfe, !Z.vollzugriff && el("button", { klasse: "hinweis warn", stil: "margin:14px 14px 0", onclick: zugriff }, "Einige Datenordner sind noch verschlossen. Hier klicken für genaue Größen."), el("div", { stil: "margin:auto 14px 4px;align-self:flex-start;padding-top:12px" }, rueckKnopf())));
  Z.seite = ev => bewege(knoepfe, ev, () => document.activeElement); knoepfe[0].focus();
}
function einstellungen() {
  ortName("Einstellungen"); hilfe("Stell dir Inventarium so ein, wie es dir gefällt.");
  const setz = w => { Object.assign(eigenes, w); merken(); anwenden(); Ton.spiel("gut"); einstellungen(); }, zeile = (t, u, ...k) => el("div", { klasse: "wahl" }, el("div", {}, t, el("small", {}, u)), ...k);
  const schalter = (k, t, u, an = "An", aus = "Aus") => zeile(t, u, ...[[an, true], [aus, false]].map(([n, w]) => el("button", { klasse: "knopf" + (eigenes[k] === w ? " aktiv" : ""), "aria-pressed": String(eigenes[k] === w), onclick: () => setz({ [k]: w }) }, n)));
  seite("einstellungen", "seite", el("section", { klasse: "fenster" },
    zeile("Mac neu scannen", Z.zeit ? `Letzter Stand: ${new Date(Z.zeit * 1000).toLocaleString("de-DE", { dateStyle: "long", timeStyle: "short" })}` : "Noch nie gescannt", el("button", { klasse: "knopf aktiv", onclick: () => { Ton.spiel("gut"); scannen(); } }, "Neu scannen")),
    zeile("Fensterfarbe", FARBEN_F[eigenes.farbe][0], ...Object.entries(FARBEN_F).map(([k, [n, a, b]]) => el("button", { klasse: "farbe" + (eigenes.farbe === k ? " aktiv" : ""), title: n, "aria-label": n, stil: `background:linear-gradient(145deg,${a},${b})`, onclick: () => setz({ farbe: k }) }))),
    schalter("voll", "Zeilen in der Liste", "Mit oder ohne Beschreibung unter dem Namen", "Ausführlich", "Schlicht"), schalter("ton", "Töne", "Kleine Klänge beim Auswählen und Scannen"), schalter("bewegung", "Bewegung", "Aus schont den Akku"),
    zeile("Festplattenvollzugriff", Z.vollzugriff ? "Erteilt, alle Größen sind genau" : "Fehlt, manche Datenordner bleiben ungemessen", !Z.vollzugriff && el("button", { klasse: "knopf", onclick: zugriff }, "So geht es")),
    el("div", { stil: "margin:auto 14px 4px;align-self:flex-start;padding-top:12px" }, rueckKnopf()))); Z.seite = () => false;
}
function anwenden() { if (!FARBEN_F[eigenes.farbe]) eigenes.farbe = "mitternacht"; document.documentElement.dataset.farbe = eigenes.farbe; Ton.stellen(eigenes.ton); const ruhig = !eigenes.bewegung || matchMedia("(prefers-reduced-motion:reduce)").matches; Buehne.an = !ruhig; document.body.classList.toggle("ruhig", ruhig); }

/* ---------- Scan als Kampf ---------- */
const titelszene = new Oberstadt($("#titelbild")), kampf = new Oberstadt($("#kampfbild"), true); let quellen = [];
function zeig(id) { for (const x of ["titel", "kampf", "haupt"]) $("#" + x).hidden = x !== id; if (id !== "haupt") Buehne.weg(bildnis); [[titelszene, "titel"], [kampf, "kampf"]].forEach(([x, n]) => n === id ? Buehne.dazu(x) : Buehne.weg(x)); }
const warte = ms => new Promise(f => setTimeout(f, ms));
async function scannen() {
  Z.ort = "kampf"; Z.seite = null; if (Buehne.an) { $("#blende").hidden = false; await warte(600); } zeig("kampf"); $("#blende").hidden = true; kampf.art = "lampe"; kampf.rest = 1; kampf.zahlen = [];
  const namen = quellen.map(t => el("div", {}, el("span", {}, t), el("b", {}, ""))), balken = quellen.map(() => el("div", {}, "ZEIT", el("div", { klasse: "rinne" }, el("i")))); $("#kampfnamen").replaceChildren(...namen); $("#kampfbalken").replaceChildren(...balken); $("#kampfruf").textContent = "Ilva hebt die Laterne";
  hoerer.scan = d => { balken[d.nr].offsetWidth; const k = d.stand === "sucht" ? "laeuft" : "fertig"; namen[d.nr].className = balken[d.nr].className = k; if (k === "laeuft") $("#kampfruf").textContent = quellen[d.nr]; else { namen[d.nr].lastChild.textContent = d.anzahl; kampf.rest = 1 - (d.nr + 1) / quellen.length; kampf.schlag(String(d.anzahl)); Ton.spiel(d.anzahl ? "fund" : "nein"); } };
  try {
    const r = await frag("scan"); await warte(700); kampf.art = "jubel"; Ton.spiel("geschafft"); uebernehmen(r); $("#kampfruf").textContent = "Geschafft!";
    const weiter = () => { $("#schleier").hidden = true; bildnis.freuen(); zeig("haupt"); status(); };
    $("#kampfnamen").replaceChildren(el("div", { klasse: "fertig" }, el("span", {}, "Programme gefunden"), el("b", {}, APPS.length)), el("div", { klasse: "fertig" }, el("span", {}, "Belegter Platz"), el("b", {}, gr(summe(APPS)))), el("div", { klasse: "fertig" }, el("span", {}, "Kategorien"), el("b", {}, new Set(APPS.map(a => a.kat)).size)));
    const k = el("button", { klasse: "knopf aktiv", onclick: () => { Ton.spiel("gut"); weiter(); } }, "Zur Übersicht"); $("#kampfbalken").replaceChildren(el("p", { stil: "color:var(--text)" }, "Ab jetzt öffnet Inventarium direkt diesen Stand. Neu scannen kannst du in den Einstellungen."), el("span", {}, k)); k.focus();
  } catch (f) { if (APPS.length) { zeig("haupt"); status(); hilfe(f.message); } else { zeig("titel"); $("#titelhinweis").textContent = f.message; } }
}

/* ---------- Rest ---------- */
async function zeigen(p) { Ton.spiel("gut"); try { await frag("zeigen", { pfad: p }); if (!draht) hilfe("In der echten App öffnet sich hier der Finder."); } catch (f) { Ton.spiel("nein"); hilfe(f.message); } }
function schliessen() { $("#schleier").hidden = true; Ton.spiel("zurueck"); }
function zugriff() {
  $("#dialog").replaceChildren(el("h2", {}, "Verschlossene Ordner öffnen"), el("p", {}, "macOS hält manche Datenordner verschlossen, vor allem die von App-Store-Programmen. Mit dem Festplattenvollzugriff werden ihre Größen genau."),
    el("ol", {}, el("li", {}, "Einstellungen öffnen und Inventarium einschalten. Fehlt es in der Liste, füge es mit dem Plus hinzu."), el("li", {}, "Inventarium beenden und neu starten."), el("li", {}, "In den Einstellungen neu scannen.")), el("p", { klasse: "hinweis" }, "Das ist freiwillig. Inventarium liest nur, löscht nichts und schickt nichts weg."),
    el("div", { klasse: "reihe" }, el("button", { klasse: "knopf", onclick: schliessen }, "Später"), el("button", { klasse: "knopf aktiv", onclick: () => { frag("vollzugriff"); schliessen(); } }, "Einstellungen öffnen"))); $("#schleier").hidden = false; $("#dialog .knopf").focus();
}
function waehleName(n) { const a = ALLE.find(x => x.name === n); if (a) { Z.wahl = a.id; liste({ kat: "alle", tipp: "" }); } }
addEventListener("keydown", ev => {
  if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
  if (!$("#schleier").hidden) { if (ev.key === "Escape") schliessen(); return; }
  if (!$("#titel").hidden) { if (bewege([...$("#titelmenue").children], ev, () => document.activeElement)) ev.preventDefault(); return; }
  if (Z.seite && Z.seite(ev)) { ev.preventDefault(); return; }
  if (ev.key === "Escape" && ["liste", "tipps", "einstellungen"].includes(Z.ort)) { zurueck(); ev.preventDefault(); }
});
async function start() {
  const r = await frag("start"); eigenes = { ...eigenes, ...r.eigenes }; quellen = r.quellen; Z.heim = r.heim; anwenden();
  if (r.letzter && r.letzter.anzahl) { uebernehmen(await frag("laden")); zeig("haupt"); status(); return; }     // schon gescannt: direkt hinein
  zeig("titel"); const k = (t, tun) => el("button", { onclick: () => { Ton.spiel("gut"); tun(); }, onmouseenter: ev => ev.target.focus() }, t); $("#titelmenue").classList.add("menue"); $("#titelmenue").replaceChildren(k("Mac scannen", scannen), k("Beenden", () => frag("beenden"))); $("#titelmenue button").focus();
}
document.fonts.ready.then(start);
