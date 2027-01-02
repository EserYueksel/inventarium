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
function vorZeit(t) { return t < 0 ? "unbekannt" : t === 0 ? "heute" : t === 1 ? "gestern" : t < 14 ? `vor ${t} Tagen` : t < 60 ? `vor ${Math.round(t / 7)} Wochen` : t < 365 ? `vor ${Math.round(t / 30)} Monaten` : t < 700 ? "vor über 1 Jahr" : `vor ${Math.round(t / 365)} Jahren`; }
const kurz = p => Z.heim && p.startsWith(Z.heim + "/") ? "~" + p.slice(Z.heim.length) : p;
const datum = s => new Date(s * 1000).toLocaleDateString("de-DE", { day: "numeric", month: "short", year: "numeric" });
const summe = l => l.reduce((s, a) => s + a.summe, 0);

/* ---------- Zustand ---------- */
const HERKUNFT = { store: ["App Store", "#8fd0ff"], direkt: ["Direkt geladen", "#ffe08f"], brew: ["Homebrew", "#ffb27a"], steam: ["Steam", "#b9c8ff"], macos: ["Von macOS", "#d9ddec"] };
const SCHNELL = { a: "Apple-Chip", u: "Apple-Chip und Intel", i: "Intel, läuft übersetzt", "": "nicht erkennbar" };
let ALLE = [], APPS = [], MACOS = [], platte = { gesamt: 1, frei: 1 }, eigenes = { notizen: {}, kategorien: {}, farbe: "mitternacht", ton: false, voll: true, updates: true };
let merkUhr = 0;
function merken() { clearTimeout(merkUhr); merkUhr = setTimeout(() => frag("merken", { wert: eigenes }).catch(() => hilfe("Das ließ sich gerade nicht speichern.")), 300); }
function uebernehmen(r) {
  const tage = s => s ? Math.max(0, Math.floor((Date.now() / 1000 - s) / 86400)) : -1;
  ALLE = r.apps.map(a => ({ ...a, summe: a.p + a.d + a.c, nutzung: tage(a.benutzt), da: tage(a.seit), kat: KAT[eigenes.kategorien[a.id]] ? eigenes.kategorien[a.id] : KAT[a.kat] ? a.kat : "sonstiges" }));
  APPS = ALLE.filter(a => a.her !== "macos"); MACOS = ALLE.filter(a => a.her === "macos");
  platte = r.platte; Z.vollzugriff = r.vollzugriff; Z.zeit = r.zeit;
}
const BLICKE = {
  gross: ["Die 5 größten", "#ff6b7d", () => [...APPS].sort((a, b) => b.summe - a.summe).slice(0, 5)],
  lange: ["Über 1 Jahr nicht benutzt", "#ffa95c", () => APPS.filter(a => a.nutzung >= 365)],
  neu: ["Neu in den letzten 30 Tagen", "#86efa0", () => APPS.filter(a => a.da >= 0 && a.da <= 30)],
  cache: ["Cache über 2 GB", "#6fe0ea", () => APPS.filter(a => a.c > 2e9)],
  auto: ["Startet beim Anmelden", "#c58bff", () => APPS.filter(a => a.auto)],
  intel: ["Noch für Intel gebaut", "#b7c3d9", () => APPS.filter(a => a.chip === "i")],
};
const Z = { ort: "regal", kat: "alle", blick: "", her: "", suche: "", sort: "summe", ab: true, wahl: null, heim: "", vollzugriff: true, zeit: 0 };
const FARBEN_F = ["mitternacht", "minze", "rubin", "amethyst", "schiefer"];
const hilfe = t => { $("#hilfe span").textContent = t; };

function symbol(a, px) { const e = a.bild ? el("img", { src: a.bild, alt: "" }) : zeichen(a.kat, KAT[a.kat][1]); e.style.cssText = `width:${px}px;height:${px}px`; return e; }
function stein(f, mal = 2, hell = 1) { const c = leinwand(11, 14); kristall(c.getContext("2d"), 0, 0, f, hell); c.style.cssText = `width:${11 * mal}px;height:${14 * mal}px`; return c; }
function balken(a, breite) {
  const t = [["p", "Programm"], ["d", "Daten"], ["c", "Cache"]].filter(([k]) => a[k]);
  return el("div", { klasse: "stapel", stil: breite ? `width:${breite}%` : "", title: t.map(([k, n]) => `${n} ${gr(a[k])}`).join(" · ") }, t.map(([k]) => el("i", { klasse: "s-" + k, stil: `flex:${Math.max(a[k] / a.summe, .02)}` })));
}

/* ---------- Ebene 1: Regal ---------- */
function regal() {
  Z.ort = "regal"; Object.assign(Z, { kat: "alle", blick: "", her: "", suche: "" }); kopf();
  const lange = BLICKE.lange[2]();
  hilfe(lange.length ? `${mehrzahl(lange.length, "Programm hast", "Programme hast")} du über ein Jahr nicht geöffnet. Zusammen ${gr(summe(lange))}.` : "Wähle eine Kategorie oder wirf rechts einen Blick auf Auffälliges.");
  const je = Object.keys(KAT).slice(1).map(k => [k, APPS.filter(a => a.kat === k)]), max = Math.max(1, ...je.map(([, l]) => summe(l)));
  const kachel = (k, l, tun) => el("button", { klasse: "fenster kachel", stil: `--f:${KAT[k][1]}`, onclick: tun, onmouseenter: () => { kern.wahl = k; }, onmouseleave: () => { kern.wahl = ""; }, onfocus: () => { kern.wahl = k; } },
    el("div", { klasse: "k-kopf" }, k === "alle" ? zeichenGross("alle") : stein(KAT[k][1], 2.4, l.length ? 1 : .2), el("div", {}, el("h3", {}, k === "alle" ? "Alles zeigen" : KAT[k][0]), el("small", {}, mehrzahl(l.length, "Programm", "Programme")))),
    el("div", { klasse: "k-mitte" }, el("div", { klasse: "anteil" }, el("i", { stil: `width:${k === "alle" ? 100 : Math.max(2, summe(l) / max * 100)}%` })), el("b", {}, gr(summe(l)))),
    el("div", { klasse: "k-apps" }, [...l].sort((a, b) => b.summe - a.summe).slice(0, 3).map(a => el("div", {}, symbol(a, 20), el("span", {}, a.name), el("small", {}, gr(a.summe))))));
  $("#buehne").className = "regalseite";
  $("#buehne").replaceChildren(
    el("div", { klasse: "kacheln" }, je.map(([k, l]) => kachel(k, l, () => { Ton.spiel("gut"); liste({ kat: k }); })), kachel("alle", APPS, () => { Ton.spiel("gut"); liste({}); })),
    el("div", { klasse: "rechts" }, kernFenster, el("aside", { klasse: "fenster blicke" }, el("h2", {}, "Auf einen Blick"), Object.entries(BLICKE).map(([k, [t, f, hol]]) => { const l = hol(); return el("button", { klasse: "blick", onclick: () => { Ton.spiel("gut"); liste({ blick: k }); } }, stein(f, 1.5), el("span", {}, t, el("small", {}, `${mehrzahl(l.length, "Programm", "Programme")}, ${k === "cache" ? gr(l.reduce((s, a) => s + a.c, 0)) + " Cache" : gr(summe(l))}`))); }),
      !Z.vollzugriff && el("button", { klasse: "hinweis warn zugriff", onclick: zugriff }, "Einige Datenordner sind noch verschlossen.", el("small", {}, "Hier klicken für genaue Größen")))));
}
function zeichenGross(k) { const c = zeichen(k, KAT[k][1]); c.style.cssText = "width:30px;height:30px"; return c; }

/* ---------- Ebene 2: Liste ---------- */
const SPALTEN = { name: "Name", her: "Herkunft", nutzung: "Zuletzt", summe: "Größe" };
const grundmenge = () => Z.her === "macos" ? MACOS : Z.blick ? BLICKE[Z.blick][2]() : APPS;
function treffer() {
  const s = Z.suche.toLowerCase(), l = grundmenge().filter(a => (Z.kat === "alle" || a.kat === Z.kat) && (!Z.her || a.her === Z.her)
    && (!s || [a.name, a.text, a.firma, a.kennung, eigenes.notizen[a.id] || "", KAT[a.kat][0], ...a.orte.map(o => o[1])].join("\n").toLowerCase().includes(s)));
  const v = { name: (a, b) => a.name.localeCompare(b.name, "de"), her: (a, b) => HERKUNFT[a.her][0].localeCompare(HERKUNFT[b.her][0]) || a.name.localeCompare(b.name, "de"), nutzung: (a, b) => (a.nutzung < 0) - (b.nutzung < 0) ? 0 : a.nutzung - b.nutzung, summe: (a, b) => a.summe - b.summe }[Z.sort];
  l.sort((a, b) => Z.ab ? v(b, a) : v(a, b));
  return Z.sort === "nutzung" ? [...l.filter(a => a.nutzung >= 0), ...l.filter(a => a.nutzung < 0)] : l;
}
function liste(neu) {
  Object.assign(Z, { ort: "liste" }, neu); kopf();
  const feld = el("input", { type: "search", placeholder: "Suchen: Name, Notiz, Hersteller, Ordner …", "aria-label": "Suchen", oninput: ev => { Z.suche = ev.target.value; zeichne(); } }); feld.value = Z.suche;
  const kat = el("nav", { klasse: "fenster kategorien", "aria-label": "Kategorien" }), filter = el("div", { klasse: "filter" }), spalten = el("div", { klasse: "spalten" }), rolle = el("div", { klasse: "liste" }), fuss = el("div", { klasse: "fuss" }), karte = el("aside", { klasse: "fenster detail karte" });
  function zeichne() {
    const grund = grundmenge();
    kat.replaceChildren(...Object.entries(KAT).map(([k, [t, f]]) => { const n = k === "alle" ? grund.length : grund.filter(a => a.kat === k).length;
      return el("button", { klasse: "zeile" + (k === Z.kat ? " an" : "") + (n ? "" : " zu"), onclick: () => { Ton.spiel("gut"); Z.kat = k; zeichne(); } }, zeichen(k, f), el("span", {}, t), el("b", { klasse: "zahl" }, n)); }));
    filter.replaceChildren(...[["", ["Alle", "#f3f4ff"]], ...Object.entries(HERKUNFT).filter(([k]) => ALLE.some(a => a.her === k))].map(([k, [t, f]]) => el("button", { klasse: "chip" + (Z.her === k ? " aktiv" : ""), stil: `--q:${f}`, "aria-pressed": String(Z.her === k), onclick: () => { Ton.spiel("zeiger"); Z.her = k; if (k === "macos") { Z.blick = ""; Z.kat = "alle"; } zeichne(); } }, t)),
      el("button", { klasse: "chip dichte", title: "Wechselt zwischen wenig und viel je Zeile", onclick: () => { Ton.spiel("zeiger"); eigenes.voll = !eigenes.voll; merken(); zeichne(); } }, eigenes.voll ? "Ausführlich" : "Kompakt"));
    if (Z.blick && Z.her !== "macos") filter.prepend(el("button", { klasse: "chip blickchip", title: "Diesen Blick aufheben", onclick: () => { Ton.spiel("zurueck"); Z.blick = ""; zeichne(); kopf(); } }, BLICKE[Z.blick][0] + "  ×"));
    spalten.replaceChildren(...Object.entries(SPALTEN).map(([k, t]) => el("button", { klasse: "sp-" + k + (Z.sort === k ? " gold" : ""), onclick: () => { Ton.spiel("zeiger"); if (Z.sort === k) Z.ab = !Z.ab; else { Z.sort = k; Z.ab = k === "summe" || k === "nutzung"; } zeichne(); } }, t, Z.sort === k && el("i", { klasse: Z.ab ? "ab" : "auf" }))));
    const l = treffer(), max = Math.max(1, ...l.map(a => a.summe)); if (!l.some(a => a.id === Z.wahl)) Z.wahl = l.length ? l[0].id : null;
    rolle.classList.toggle("voll", eigenes.voll); rolle.classList.toggle("wahlbar", !!Z.mehr);
    rolle.replaceChildren(...l.map(a => el("button", { klasse: "zeile" + (a.id === Z.wahl ? " an" : ""), "data-id": a.id, tabindex: "-1", role: Z.mehr ? "checkbox" : false, "aria-checked": Z.mehr ? String(Z.mehr.has(a.id)) : false, onclick: () => { waehl(a.id); if (Z.mehr) umschalten(a); } },
      Z.mehr && a.her !== "macos" && el("span", { klasse: "kasten" }),
      symbol(a, eigenes.voll ? 32 : 24), el("span", { klasse: "name" }, a.name, eigenes.notizen[a.id] && el("em", { title: eigenes.notizen[a.id] }, " ✎"), eigenes.voll && el("small", {}, a.text || [a.firma, a.version].filter(Boolean).join(", ") || " ")),
      el("span", { klasse: "sp-her", stil: `color:${HERKUNFT[a.her][1]}` }, HERKUNFT[a.her][0]), el("span", { klasse: "sp-nutzung" + (a.nutzung >= 365 ? " alt" : "") }, vorZeit(a.nutzung)),
      el("span", { klasse: "sp-summe" }, gr(a.summe), eigenes.voll && balken(a, Math.max(14, a.summe / max * 100))))));
    if (!l.length) rolle.append(el("div", { klasse: "leer" }, "Hier passt nichts zu deiner Auswahl."));
    fuss.replaceChildren(el("span", {}, mehrzahl(l.length, "Programm", "Programme")), el("b", {}, gr(summe(l)))); kern.wahl = Z.kat; zeigKarte();
  }
  const umschalten = a => { if (a.her === "macos") return; Z.mehr.has(a.id) ? Z.mehr.delete(a.id) : Z.mehr.add(a.id); Ton.spiel("zeiger"); haekchen(); };
  function haekchen() { rolle.querySelectorAll(".zeile").forEach(z => z.setAttribute("aria-checked", Z.mehr.has(z.dataset.id))); zeigKarte(); }
  function waehl(id) { if (id !== Z.wahl) Ton.spiel("zeiger"); Z.wahl = id; rolle.querySelectorAll(".zeile").forEach(z => { const w = z.dataset.id === id; z.classList.toggle("an", w); if (w) z.scrollIntoView({ block: "nearest" }); }); zeigKarte(); }

  /* ---------- Ebene 3: Karte ---------- */
  function zeigKarte() {
    if (Z.mehr) {
      const gewaehlt = APPS.filter(x => Z.mehr.has(x.id));
      sammelKarte(karte, gewaehlt, { symbol: a => symbol(a, 24), groesse: a => a.summe, weg: umschalten, alle: () => { treffer().forEach(a => a.her === "macos" || Z.mehr.add(a.id)); Ton.spiel("gut"); haekchen(); }, keine: () => { Z.mehr.clear(); Ton.spiel("zurueck"); haekchen(); },
        fertig: () => { Z.mehr = null; Ton.spiel("zurueck"); zeichne(); }, los: () => vorschauViele(gewaehlt) });
      return;
    }
    const a = ALLE.find(x => x.id === Z.wahl); if (!a) { karte.replaceChildren(el("div", { klasse: "leer" }, "Kein Programm ausgewählt.")); return; }
    hilfe(a.text || [a.name, a.firma && "von " + a.firma].filter(Boolean).join(" ")); karte.scrollTop = 0;
    const notiz = el("textarea", { rows: 2, placeholder: "Zum Beispiel: brauche ich für die Arbeit", "aria-label": "Notiz", oninput: ev => { const t = ev.target.value.trim(); if (t) eigenes.notizen[a.id] = t; else delete eigenes.notizen[a.id]; merken(); }, onchange: zeichne }); notiz.value = eigenes.notizen[a.id] || "";
    const wahl = el("select", { "aria-label": "Kategorie ändern", onchange: ev => { a.kat = eigenes.kategorien[a.id] = ev.target.value; merken(); if (Z.kat !== "alle") Z.kat = a.kat; Ton.spiel("gut"); werte(); zeichne(); } }, Object.entries(KAT).slice(1).map(([k, [t]]) => el("option", { value: k, selected: k === a.kat }, t)));
    const abschnitt = (t, ...k) => el("section", {}, el("h3", {}, t), ...k), paar = l => el("dl", { klasse: "angaben" }, l.flatMap(([x, y]) => [el("dt", {}, x), el("dd", {}, y)]));
    karte.replaceChildren(...[
      el("div", { klasse: "kopf" }, el("div", { klasse: "bild" }, symbol(a, 64)), el("div", {}, el("h2", { klasse: a.name.split(" ").some(w => w.length > 11) ? "lang" : "" }, a.name), el("small", {}, a.firma || HERKUNFT[a.her][0]))),
      abschnitt("Speicher", el("div", { klasse: "gesamt" }, gr(a.summe)), balken(a), el("div", { klasse: "legende" }, [["p", "Programm"], ["d", "Daten"], ["c", "Cache"]].map(([k, t]) => el("span", {}, el("i", { klasse: "s-" + k }), t, el("b", {}, gr(a[k])))))),
      abschnitt("Angaben", paar([["Herkunft", HERKUNFT[a.her][0]], ["Version", a.version || "–"], ["Installiert", a.seit ? datum(a.seit) : "unbekannt"], ["Zuletzt benutzt", vorZeit(a.nutzung)], ["Gebaut für", SCHNELL[a.chip]], ["Autostart", a.auto ? "ja" : "nicht erkannt"], ["Dienst", a.dienst ? "ja" : "nein"]])),
      abschnitt("Kategorie", wahl),
      abschnitt("Liegt in", a.orte.map(o => el("button", { klasse: "ort", title: "Im Finder zeigen", onclick: () => zeigen(o.pfad) }, el("b", {}, o.art, el("i", {}, o.gesperrt ? "verschlossen" : o.groesse ? gr(o.groesse) : "")), el("span", {}, kurz(o.pfad)), o.geteilt && el("em", {}, "Teilt es sich mit anderen Programmen, zählt hier nicht mit"))), a.kennung && el("div", { klasse: "kennung" }, a.kennung)),
      abschnitt("Deine Notiz", notiz),
      a.her !== "macos" && el("div", { klasse: "weg paar" }, el("button", { klasse: "knopf", title: "Mehrere Programme ankreuzen und zusammen entfernen", onclick: () => { Z.mehr = new Set([a.id]); Ton.spiel("gut"); zeichne(); } }, "Mehrere"), el("button", { klasse: "knopf los", onclick: () => vorschau(a) }, "Entfernen …"))].filter(Boolean));
  }
  liste.taste = ev => {
    if (ev.target.matches("textarea,select")) { if (ev.key === "Escape") ev.target.blur(); return; }
    const l = treffer(), i = l.findIndex(a => a.id === Z.wahl), s = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8 }[ev.key], k = Object.keys(KAT);
    if (s && l.length) { waehl(l[Math.max(0, Math.min(l.length - 1, i + s))].id); return true; }
    if (Z.mehr && ev.target !== feld) { if (ev.key === "Escape") { Z.mehr = null; Ton.spiel("zurueck"); zeichne(); return true; } if (ev.key === " " && !ev.target.closest("button:not(.zeile)") && i >= 0) { umschalten(l[i]); return true; } if (ev.key === "Delete" && Z.mehr.size) { vorschauViele(APPS.filter(x => Z.mehr.has(x.id))); return true; } }
    if (ev.key === "Escape") { if (Z.suche) { Z.suche = feld.value = ""; zeichne(); } else { Ton.spiel("zurueck"); regal(); } return true; }
    if (ev.target === feld) return;
    if (ev.key === "Delete" && i >= 0 && l[i].her !== "macos") { vorschau(l[i]); return true; }
    if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") { Z.kat = k[(k.indexOf(Z.kat) + (ev.key === "ArrowLeft" ? 11 : 1)) % 12]; Ton.spiel("gut"); zeichne(); return true; }
    if (ev.key === "/") { feld.focus(); return true; }
  };
  $("#buehne").className = "listenseite";
  $("#buehne").replaceChildren(el("div", { klasse: "links" }, kat, kernFenster), el("section", { klasse: "fenster regal" }, el("div", { klasse: "werkzeug" }, feld), filter, spalten, rolle, fuss), karte);
  zeichne();
}

/* ---------- Rahmen ---------- */
function kopf() {
  const k = (t, an, tun) => el("button", { klasse: an ? "an" : "", "aria-current": an ? "page" : false, onclick: () => { Ton.spiel("gut"); tun(); } }, t);
  $("#tabs").replaceChildren(k("Regal", Z.ort === "regal", regal), k("Liste", Z.ort === "liste", () => liste({})), k("Spurensuche", Z.ort === "spuren", spuren), k("Chronik", Z.ort === "chronik", chronik));
  $("#knoepfe").replaceChildren(...(Z.update && Z.update.neu ? [el("button", { klasse: "neu", onclick: updateDialog }, "Update da!")] : []), el("button", { onclick: einstellungen }, "Einstellungen"));
}
/* ---------- Chronik ---------- */
async function chronik() {
  Z.ort = "chronik"; kopf(); kern.wahl = ""; hilfe("Was du entfernt hast und wo es lag.");
  const rolle = el("div", { klasse: "rolle" }); $("#buehne").className = "spurenseite";
  const karte = el("aside", { klasse: "fenster erklaert" }); $("#buehne").replaceChildren(el("section", { klasse: "fenster seite" }, el("h2", {}, "Chronik"), rolle), el("div", { klasse: "rechts" }, kernFenster, karte));
  const { chronik: c } = await frag("chronik"); if (!rolle.isConnected) return;
  const wann = t => new Date(t * 1000).toLocaleString("de-DE", { dateStyle: "long", timeStyle: "short" }), zusammen = c.reduce((s, x) => s + x.papierkorb + x.befreit, 0);
  rolle.replaceChildren(...c.map(x => el("section", { klasse: "spur" }, el("header", {}, stein("#8fd0ff", 1.5), el("h3", {}, x.name), el("small", {}, wann(x.zeit)), el("b", {}, gr(x.papierkorb + x.befreit))),
    el("div", { klasse: "fest" }, el("span", {}, x.papierkorb > 0 || !x.befreit ? "In den Papierkorb gelegt" : "Von Homebrew gelöscht", x.orte.map(o => el("small", {}, kurz(o))))))));
  if (!c.length) rolle.append(el("div", { klasse: "leer" }, "Noch ist die Chronik leer."));
  karte.replaceChildren(el("h2", {}, "Etwas zurückholen"), el("p", {}, "Solange der Papierkorb nicht geleert ist, liegt es noch dort. Zieh es einfach an den Ort zurück, der hier steht."), el("button", { klasse: "knopf", onclick: () => frag("papierkorb") }, "Papierkorb öffnen"), c.length > 0 && el("p", {}, "Insgesamt aufgeräumt: ", el("b", { klasse: "gold" }, gr(zusammen))) || "");
}

/* ---------- Update ---------- */
async function updateDialog() {
  const text = el("div", { klasse: "rolle" }, "Ich frage bei GitHub nach …"), reihe = el("div", { klasse: "reihe" }, el("button", { klasse: "knopf fokus", onclick: schliessen }, "Schließen")); Ton.spiel("gut");
  dialog(el("h2", {}, "Update"), text, reihe);
  let u; try { u = Z.update = await frag("update_suchen"); } catch (f) { u = { fehler: f.message }; }
  if (!text.isConnected) return;
  if (!u.neu) { text.textContent = u.fehler || `Du hast die neueste Version (${Z.version}).`; return; }
  kopf(); text.replaceChildren(el("div", { klasse: "gold" }, `Version ${u.version} ist da. Du hast ${Z.version}.`), el("div", { klasse: "notizen" }, u.notizen.replace(/\*\*/g, "").replace(/^- /gm, "· ")));
  reihe.append(el("button", { klasse: "knopf aktiv", onclick: einspielen }, "Installieren"));
}
async function einspielen() {
  arbeiten("Inventarium wird aktualisiert"); arbeitsbild.wahl = "internet";
  try { await frag("update_einspielen"); } catch (f) { meldung("Das Update hat nicht geklappt", f.message); return; }
  const neu = () => frag("neustart"); Ton.spiel("geschafft");
  dialog(el("h2", { klasse: "sieg" }, "Update installiert"), el("p", {}, "Inventarium startet jetzt neu."), el("p", { klasse: "leise" }, "Fehlen danach Größen in verschlossenen Ordnern, schalte den Festplattenvollzugriff einmal aus und wieder ein."), el("div", { klasse: "reihe" }, el("button", { klasse: "knopf fokus", onclick: neu }, "Neu starten")));
  zuMachen = neu;
}
function anwenden() { document.documentElement.dataset.farbe = FARBEN_F.includes(eigenes.farbe) ? eigenes.farbe : "mitternacht"; Ton.stellen(eigenes.ton); }
const kern = new Speicherkern(el("canvas")), kernText = el("div", { klasse: "kerntext" }), kernFenster = el("section", { klasse: "fenster kern", "aria-label": "Speicher" }, kern.c, kernText);
function werte() {
  const belegt = platte.gesamt - platte.frei, apps = summe(APPS); kern.setzen(belegt / platte.gesamt, Math.min(belegt, apps) / platte.gesamt);
  kernText.replaceChildren(el("b", {}, gr(platte.frei) + " frei"), el("span", {}, `${Math.round(belegt / platte.gesamt * 100)} % belegt`), el("span", { klasse: "nur-regal" }, el("i", { stil: `background:${kern.saft()[0]}` }), "Programme", el("em", {}, gr(apps))), el("span", { klasse: "nur-regal" }, el("i", { stil: `background:${kern.saft()[1]}` }), "Übriges", el("em", {}, gr(Math.max(0, belegt - apps)))));
}
addEventListener("keydown", ev => {
  if (!$("#schleier").hidden) { if (ev.key === "Escape" && zuMachen) zuMachen(); return; }
  if (!$("#titel").hidden) { const k = [...document.querySelectorAll("#titelmenue button:not(:disabled)")], s = { ArrowDown: 1, ArrowUp: -1 }[ev.key]; if (s) { k[(k.indexOf(document.activeElement) + s + k.length) % k.length].focus(); Ton.spiel("zeiger"); ev.preventDefault(); } return; }
  if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
  if (Z.ort === "suche") return;
  if (Z.ort === "liste") { if (liste.taste(ev)) ev.preventDefault(); return; }
  if (Z.ort === "spuren" || Z.ort === "chronik") { if (ev.key === "Escape") { Ton.spiel("zurueck"); regal(); ev.preventDefault(); } return; }
  const k = [...document.querySelectorAll(".kachel,.blick")], i = k.indexOf(document.activeElement), sp = getComputedStyle($(".kacheln")).gridTemplateColumns.split(" ").length;
  const s = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: i >= 12 ? 1 : sp, ArrowUp: i > 12 ? -1 : -sp }[ev.key];
  if (s) { k[Math.max(0, Math.min(k.length - 1, i < 0 ? 0 : i + s))].focus(); Ton.spiel("zeiger"); ev.preventDefault(); } else if (ev.key === "/") { liste({}); $("input").focus(); ev.preventDefault(); }
});
if (matchMedia("(prefers-reduced-motion:reduce)").matches) { Buehne.an = false; document.body.classList.add("ruhig"); }
/* ---------- Start und Scan ---------- */
const stadt = new Stadt($("#titelbild")), scankern = new Speicherkern($("#scanbild"), true); scankern.tempo = 4; let quellen = [];
function zeig(id) { for (const x of ["titel", "suche", "haupt"]) $("#" + x).hidden = x !== id; [[stadt, "titel"], [scankern, "suche"], [kern, "haupt"]].forEach(([x, n]) => n === id ? Buehne.dazu(x) : Buehne.weg(x)); }
function oeffnen(r) { uebernehmen(r); anwenden(); werte(); zeig("haupt"); regal(); }
async function zeigen(p) { Ton.spiel("gut"); try { await frag("zeigen", { pfad: p }); if (!draht) hilfe("In der echten App öffnet sich hier der Finder: " + p); } catch (f) { Ton.spiel("nein"); hilfe(f.message); } }
async function scannen() {
  Object.assign(scankern, { ist: 0, istP: 0, belegt: 0, programme: 0, wahl: "" }); zeig("suche"); Z.ort = "suche"; const bunt = ["internet", "terminal", "spiele", "buero", "medien"];
  const z = quellen.map(t => el("div", { klasse: "balken" }, el("span", {}, t), el("div", { klasse: "rinne" }, el("i")), el("b", {}, ""))); $("#scanliste").replaceChildren(...z);
  hoerer.scan = d => { z[d.nr].offsetWidth; z[d.nr].className = "balken " + (d.stand === "sucht" ? "laeuft" : "fertig"); scankern.wahl = bunt[d.nr % 5]; scankern.belegt = (d.nr + (d.stand === "sucht" ? .3 : 1)) / quellen.length * .78; scankern.programme = scankern.belegt * .5; if (d.stand === "fertig") { z[d.nr].lastChild.textContent = d.anzahl; if (d.anzahl) Ton.spiel("fund"); } };
  try { const r = await frag("scan"); await new Promise(f => setTimeout(f, 400)); oeffnen(r); } catch (f) { if (APPS.length) { zeig("haupt"); regal(); hilfe(f.message); } else { zeig("titel"); $("#titelhinweis").textContent = f.message; } }
}
let arbeitsbild = null, zuMachen = null;      // zuMachen: was Escape tut; null, solange gearbeitet wird
function dialog(...k) { if (arbeitsbild) { Buehne.weg(arbeitsbild); arbeitsbild = null; } zuMachen = schliessen; $("#dialog").className = "fenster"; $("#dialog").replaceChildren(...k.filter(Boolean)); $("#schleier").hidden = false; const b = $("#dialog .fokus") || $("#dialog .knopf"); if (b) b.focus(); }
function schliessen() { if (arbeitsbild) { Buehne.weg(arbeitsbild); arbeitsbild = null; } $("#schleier").hidden = true; Ton.spiel("zurueck"); }
function meldung(titel, text) { Ton.spiel("nein"); dialog(el("h2", {}, titel), el("p", {}, text), el("div", { klasse: "reihe" }, el("button", { klasse: "knopf fokus", onclick: schliessen }, "Schließen"))); }

/* ---------- Entfernen: erst die Vorschau, dann die Arbeit ---------- */
function haken(an, kopf, klein, rechts, gold, tun) {
  const k = el("button", { klasse: "haken", role: "checkbox", "aria-checked": String(an), onclick: () => { const n = k.getAttribute("aria-checked") !== "true"; k.setAttribute("aria-checked", n); Ton.spiel("zeiger"); tun(n); } },
    el("span", { klasse: "kasten" }), el("span", { klasse: "text" }, kopf, klein && el("small", {}, klein), gold && el("em", {}, gold)), el("span", { klasse: "gr" }, rechts));
  return k;
}
const STUFEN = { programm: ["Nur Programm", "Einstellungen bleiben", []], normal: ["Gründlich", "mit Cache und Einstellungen", ["normal"]], alles: ["Restlos", "auch persönliche Daten", ["normal", "alles"]] };
async function vorschau(a, beenden) {
  if (vorschau.laeuft) return;
  vorschau.laeuft = true; hilfe(`Ich prüfe, was an ${a.name} alles hängt …`); let p;
  try { p = await frag(beenden ? "programm_beenden" : "plan", { programm: a.id }); } catch (f) { meldung("Das hat nicht geklappt", f.message); return; } finally { vorschau.laeuft = false; }
  hilfe(a.text || a.name); Ton.spiel(p.sperre ? "nein" : "gut");
  const kopf = el("div", { klasse: "kopf" }, el("div", { klasse: "bild" }, symbol(a, 48)), el("div", {}, el("h2", {}, a.name + " entfernen"), el("small", {}, HERKUNFT[a.her][0] + (a.version ? ", Version " + a.version : ""))));
  const ab = el("button", { klasse: "knopf fokus", onclick: schliessen }, "Abbrechen");
  if (p.sperre) { dialog(kopf, el("div", { klasse: "hinweis stopp" }, p.sperre), el("div", { klasse: "reihe" }, ab)); return; }
  const wahl = new Set(), mit = p.reste.map((r, i) => [r, i]).filter(([r]) => r.stufe !== "bleibt"), bleibt = p.reste.filter(r => r.stufe === "bleibt"); let stufe = "normal";
  const fest = p.haupt.reduce((s, x) => s + x.groesse, 0), gesamt = el("div", { klasse: "summe" }), passt = k => mit.every(([r, i]) => wahl.has(i) === STUFEN[k][2].includes(r.stufe));
  const zeilen = mit.map(([r, i]) => haken(false, r.art, kurz(r.pfad), r.groesse ? gr(r.groesse) : "", r.stufe === "alles" ? "Kann Persönliches enthalten" : "", n => { n ? wahl.add(i) : wahl.delete(i); rechne(); }));
  const stufen = Object.entries(STUFEN).map(([k, [t, u]]) => el("button", { klasse: "knopf", onclick: () => { setze(k); Ton.spiel("gut"); } }, t, el("small", {}, u)));
  function setze(k) { stufe = k; wahl.clear(); mit.forEach(([r, i]) => { if (STUFEN[k][2].includes(r.stufe)) wahl.add(i); }); rechne(); }
  function rechne() { zeilen.forEach((z, n) => z.setAttribute("aria-checked", wahl.has(mit[n][1]))); stufen.forEach((s, n) => { const k = Object.keys(STUFEN)[n]; s.classList.toggle("aktiv", k === stufe && passt(k)); }); gesamt.replaceChildren("Zusammen ", el("b", {}, gr(fest + [...wahl].reduce((s, i) => s + p.reste[i].groesse, 0)))); }
  const titel = t => el("div", { klasse: "zwischen" }, t);
  dialog(kopf, mit.length > 0 && el("div", { klasse: "stufen" }, stufen),
    el("div", { klasse: "rolle" },
      p.laeuft && el("div", { klasse: "hinweis warn laeuft" }, el("span", {}, `${a.name} läuft gerade.`), el("button", { klasse: "knopf", onclick: () => vorschau(a, true) }, "Jetzt beenden")),
      p.hinweise.map(h => el("div", { klasse: "hinweis" }, h)),
      el("div", {}, titel("Das geht"), p.haupt.map(x => el("div", { klasse: "fest" }, el("span", {}, x.art, el("small", {}, kurz(x.pfad))), el("b", {}, x.groesse ? gr(x.groesse) : "")))),
      zeilen.length > 0 && el("div", {}, titel("Was es hinterlassen würde"), zeilen),
      bleibt.length > 0 && el("div", {}, titel("Das bleibt"), bleibt.map(x => el("div", { klasse: "fest zu" }, el("span", {}, x.art, el("small", {}, kurz(x.pfad)), el("em", {}, x.grund))))) ),
    el("div", { klasse: "reihe" }, gesamt, ab, el("button", { klasse: "knopf los", disabled: p.laeuft, onclick: () => entfernen(a, p, [...wahl]) }, p.brew.length ? "Entfernen" : "In den Papierkorb")));
  $("#dialog").className = "fenster breit"; setze("normal");
}
/* Mehrere auf einmal: gemeinsame Vorschau aus mehrere.js */
async function vorschauViele(l, beenden) {
  if (vorschau.laeuft) return;
  vorschau.laeuft = true; hilfe("Ich prüfe, was an deiner Auswahl alles hängt …"); let s;
  try { s = await frag(beenden ? "viele_beenden" : "plan_viele", { programme: l.map(a => a.id) }); } catch (f) { meldung("Das hat nicht geklappt", f.message); return; } finally { vorschau.laeuft = false; }
  const brew = s.teile.filter(t => t.plan.brew.length).map(t => t.name), hinweise = [...new Set(s.teile.filter(t => !t.plan.brew.length).flatMap(t => t.plan.hinweise))];
  if (brew.length) hinweise.push("Ohne Papierkorb, weil Homebrew sie selbst löscht: " + brew.join(", "));
  sammelVorschau({ hinweise, ausgelassen: s.ausgelassen, laeuft: s.teile.filter(t => t.plan.laeuft).map(t => t.name), zusatz: null,
    teile: s.teile.map(({ name, plan: p }) => ({ id: p.app, name, symbol: symbol(ALLE.find(a => a.id === p.app), 28), fest: p.haupt.map(x => ({ text: x.art, pfad: x.pfad, groesse: x.groesse })),
      reste: p.reste.map((r, nr) => ({ nr, text: r.art, pfad: r.pfad, groesse: r.groesse, stufe: r.stufe, gold: r.stufe === "alles" ? "Kann Persönliches enthalten" : "" })).filter(r => r.stufe !== "bleibt"), bleibt: p.reste.filter(r => r.stufe === "bleibt").map(r => ({ text: r.art, pfad: r.pfad, grund: r.grund })) })) },
  { knopf: brew.length ? "Entfernen" : "In den Papierkorb", beenden: () => vorschauViele(l, true),
    los: async auswahl => {
      arbeiten(`${s.teile.length} Programme werden entfernt`);
      try { const r = await frag("entfernen_viele", { plan: s.id, auswahl }); uebernehmen(r); werte(); r.ids.forEach(id => { delete eigenes.notizen[id]; delete eigenes.kategorien[id]; }); merken(); Z.mehr = null; ergebnis(r.ids.length === 1 ? "1 Programm ist weg" : `${r.ids.length} Programme sind weg`, r, () => liste({})); }
      catch (f) { meldung("Nicht entfernt", f.message); } } });
}
/* Der Speicherkern im Dialog startet beim jetzigen Füllstand */
function tank(c, tempo) { const k = new Speicherkern(c); Object.assign(k, { ist: kern.belegt, istP: kern.programme, belegt: kern.belegt, programme: kern.programme, tempo }); return k; }
function arbeiten(titel) {
  const c = el("canvas", { klasse: "arbeit" }), prot = el("div", { klasse: "protokoll" });
  dialog(el("h2", {}, titel), c, prot); zuMachen = null; arbeitsbild = tank(c, 5); arbeitsbild.wahl = "spiele"; Buehne.dazu(arbeitsbild);
  hoerer.arbeit = d => { prot.append(el("div", {}, d.zeile)); while (prot.children.length > 5) prot.firstChild.remove(); Ton.spiel("besen"); };
}
function ergebnis(titel, r, danach) {
  const c = el("canvas", { klasse: "arbeit" }), fertig = () => { schliessen(); danach(); }, belegt = platte.gesamt - platte.frei, ohne = Math.max(0, belegt - r.papierkorb);
  Ton.spiel("geschafft");
  dialog(el("h2", { klasse: "sieg" }, titel), c,
    el("div", { klasse: "beute" }, r.befreit > 0 && [el("span", {}, "Platz befreit"), el("b", { klasse: "gold" }, gr(r.befreit))], r.papierkorb > 0 && [el("span", {}, "Im Papierkorb"), el("b", { klasse: "gold" }, gr(r.papierkorb))]),
    r.papierkorb > 0 && el("p", { klasse: "leise" }, "Der Platz wird frei, sobald du den Papierkorb leerst. Bis dahin kannst du alles zurückholen."),
    r.fehler.length > 0 && el("div", { klasse: "hinweis warn" }, "Nicht entfernt: " + r.fehler.join(" · ")),
    el("div", { klasse: "reihe" }, r.papierkorb > 0 && el("button", { klasse: "knopf", onclick: () => frag("papierkorb") }, "Papierkorb öffnen"), el("button", { klasse: "knopf fokus", onclick: fertig }, "Weiter")));
  zuMachen = fertig; arbeitsbild = tank(c, 2); arbeitsbild.setzen(ohne / platte.gesamt, Math.min(ohne, summe(APPS)) / platte.gesamt); arbeitsbild.wahl = "terminal"; Buehne.dazu(arbeitsbild);
}
async function entfernen(a, p, auswahl) {
  arbeiten(`${a.name} wird entfernt`);
  try { const r = await frag("entfernen", { plan: p.id, auswahl }); uebernehmen(r); werte(); delete eigenes.notizen[a.id]; delete eigenes.kategorien[a.id]; merken(); ergebnis(a.name + " ist weg", r, () => liste({})); }
  catch (f) { meldung("Nicht entfernt", f.message); }
}

/* ---------- Spurensuche ---------- */
async function spuren() {
  Z.ort = "spuren"; kopf(); kern.wahl = ""; hilfe("Überbleibsel von Programmen, die längst weg sind.");
  const rolle = el("div", { klasse: "rolle" }, el("div", { klasse: "leer" }, "Ich suche in allen Ecken deiner Library …")), fuss = el("div", { klasse: "reihe" });
  $("#buehne").className = "spurenseite"; $("#buehne").replaceChildren(el("section", { klasse: "fenster seite" }, el("h2", {}, "Spurensuche"), rolle, fuss), el("div", { klasse: "rechts" }, kernFenster, el("aside", { klasse: "fenster erklaert" },
    el("h2", {}, "Gut zu wissen"), el("p", {}, el("b", { klasse: "klar" }, "Sicher"), "Das Programm dazu gibt es hier nicht mehr. Gefahrloses ist schon angehakt."), el("p", {}, el("b", { klasse: "vage" }, "Unsicher"), "Könnte noch zu etwas gehören. Sieh lieber erst nach."), el("p", {}, "Alles wandert in den Papierkorb und lässt sich zurückholen. Nur Bausteine von Homebrew löscht Homebrew sofort."))));
  let r; try { r = await frag("spuren"); } catch (f) { rolle.replaceChildren(el("div", { klasse: "leer" }, f.message)); return; }
  if (!rolle.isConnected) return;
  const funde = r.funde, wahl = new Set(), gesamt = el("div", { klasse: "summe" }), tage = t => Math.max(0, Math.floor((Date.now() / 1000 - t) / 86400));
  const los = el("button", { klasse: "knopf los", onclick: async () => { arbeiten("Die Spuren werden entfernt"); try { const e = await frag("spuren_weg", { auswahl: [...wahl] }); uebernehmen(e); werte(); ergebnis("Blitzblank!", e, spuren); } catch (f) { meldung("Das hat nicht geklappt", f.message); } } }, "Aufräumen");
  const rechne = () => { los.disabled = !wahl.size; gesamt.replaceChildren(`${wahl.size} von ${funde.length} gewählt, `, el("b", {}, wahl.size ? gr([...wahl].reduce((s, i) => s + funde[i].groesse, 0)) : "0 MB")); };
  const gruppen = new Map(); funde.forEach((f, i) => { if (!gruppen.has(f.gruppe)) gruppen.set(f.gruppe, []); gruppen.get(f.gruppe).push([f, i]); });
  const bloecke = [...gruppen.values()].map(l => { const sicher = l.some(([f]) => f.sicher);
    return el("section", { klasse: "spur" }, el("header", {}, stein(sicher ? "#86efa0" : "#ffd66b", 1.5), el("h3", {}, l[0][0].titel), el("span", { klasse: "chip " + (sicher ? "klar" : "vage") }, sicher ? "Sicher" : "Unsicher"), el("b", {}, gr(l.reduce((s, [f]) => s + f.groesse, 0)))),
      l.map(([f, i]) => { if (f.an) wahl.add(i); return el("div", { klasse: "spurzeile" }, haken(f.an, f.art, f.brew.length ? "" : kurz(f.pfad), f.groesse ? gr(f.groesse) : "", [!/^Das Programm dazu/.test(f.text) && f.text, ["Daten", "Gruppendaten"].includes(f.art) && "Kann Persönliches enthalten", f.zuletzt > 0 && "zuletzt geändert " + vorZeit(tage(f.zuletzt))].filter(Boolean).join(" · "), n => { n ? wahl.add(i) : wahl.delete(i); rechne(); }), !f.brew.length && el("button", { klasse: "lupe", title: "Im Finder zeigen", "aria-label": "Im Finder zeigen", onclick: () => zeigen(f.pfad) }, "Zeigen")); })); });
  rolle.replaceChildren(...[!r.vollzugriff && el("button", { klasse: "hinweis warn zugriff", onclick: zugriff }, "In verschlossene Ordner kann ich noch nicht sehen.", el("small", {}, "Hier klicken, dann findet die Spurensuche mehr")), ...bloecke, !funde.length && el("div", { klasse: "leer" }, "Keine Spuren. Alles sauber!")].filter(Boolean));
  if (funde.length) { fuss.append(gesamt, los); rechne(); }
}
function einstellungen() {
  Ton.spiel("gut"); const neu = () => { merken(); anwenden(); einstellungen(); }, zeile = (t, u, ...k) => el("div", { klasse: "wahl" }, el("div", {}, t, el("small", {}, u)), ...k);
  const namen = { mitternacht: ["Mitternacht", "#1b2fa8", "#04062b"], minze: ["Minze", "#12705a", "#021713"], rubin: ["Rubin", "#8d1f46", "#1d030e"], amethyst: ["Amethyst", "#5a2aa6", "#100425"], schiefer: ["Schiefer", "#4a5468", "#0c0e14"] };
  dialog(el("h2", {}, "Einstellungen"),
    zeile("Mac neu scannen", Z.zeit ? "Letzter Stand: " + new Date(Z.zeit * 1000).toLocaleString("de-DE", { dateStyle: "long", timeStyle: "short" }) : "Noch nicht gescannt", el("button", { klasse: "knopf", onclick: () => { schliessen(); scannen(); } }, "Neu scannen")),
    zeile("Fensterfarbe", (namen[eigenes.farbe] || namen.mitternacht)[0], ...Object.entries(namen).map(([k, [n, a, b]]) => el("button", { klasse: "farbe" + (eigenes.farbe === k ? " aktiv" : ""), title: n, "aria-label": n, stil: `background:linear-gradient(150deg,${a},${b})`, onclick: () => { eigenes.farbe = k; neu(); } }))),
    zeile("Töne", "Kleine Klänge beim Auswählen", ...[["An", true], ["Aus", false]].map(([n, w]) => el("button", { klasse: "knopf" + (eigenes.ton === w ? " aktiv" : ""), "aria-pressed": String(eigenes.ton === w), onclick: () => { eigenes.ton = w; neu(); } }, n))),
    zeile("Festplattenvollzugriff", Z.vollzugriff ? "Erteilt, alle Größen sind genau" : "Fehlt, manche Ordner bleiben ungemessen", !Z.vollzugriff && el("button", { klasse: "knopf", onclick: zugriff }, "So geht es")),
    zeile("Nach Updates sehen", "Version " + Z.version + ". Fragt beim Start kurz bei GitHub nach", el("button", { klasse: "knopf", onclick: updateDialog }, "Jetzt"), ...[["An", true], ["Aus", false]].map(([n, w]) => el("button", { klasse: "knopf" + (eigenes.updates === w ? " aktiv" : ""), "aria-pressed": String(eigenes.updates === w), onclick: () => { eigenes.updates = w; neu(); } }, n))),
    el("div", { klasse: "reihe" }, el("button", { klasse: "knopf", onclick: schliessen }, "Fertig")));
}
function zugriff() {
  dialog(el("h2", {}, "Verschlossene Ordner öffnen"), el("p", {}, "macOS hält manche Datenordner verschlossen, vor allem die von App-Store-Programmen. Inventarium sieht sie, darf aber nicht messen, was darin liegt. Mit dem Festplattenvollzugriff werden die Größen genau, und die Spurensuche findet mehr."),
    el("ol", {}, el("li", {}, "Einstellungen öffnen und Inventarium einschalten. Fehlt es in der Liste, füge es mit dem Plus hinzu."), el("li", {}, "Inventarium beenden und neu starten."), el("li", {}, "Neu scannen.")),
    el("p", { klasse: "hinweis" }, "Das ist freiwillig. Inventarium schickt nichts weg und entfernt nur, was du in einer Vorschau bestätigst."),
    el("div", { klasse: "reihe" }, el("button", { klasse: "knopf", onclick: schliessen }, "Später"), el("button", { klasse: "knopf aktiv", onclick: () => { frag("vollzugriff"); schliessen(); } }, "Einstellungen öffnen")));
}
function waehleName(n) { const a = APPS.find(x => x.name === n); if (a) { Z.wahl = a.id; liste({ her: "", kat: "alle", blick: "" }); } }
async function start() {
  const r = await frag("start"); eigenes = { ...eigenes, ...r.eigenes }; quellen = r.quellen; Z.heim = r.heim; Z.version = r.version; anwenden();
  if (eigenes.updates) frag("update_suchen").then(u => { Z.update = u; if (u.neu && !$("#haupt").hidden) kopf(); }).catch(() => {});
  if (r.letzter && r.letzter.anzahl) { oeffnen(await frag("laden")); return; }      // schon gescannt: direkt ins Regal
  zeig("titel"); $("#version").textContent = draht ? "Version " + r.version : "Übungsmodus";
  const k = (t, tun) => el("button", { onclick: () => { Ton.spiel("gut"); tun(); }, onmouseenter: ev => ev.target.focus(), onfocus: ev => { document.querySelectorAll("#titelmenue .an").forEach(x => x.classList.remove("an")); ev.target.classList.add("an"); } }, t);
  $("#titelmenue").replaceChildren(k("Mac scannen", scannen), k("Beenden", () => frag("beenden")));
  $("#titelmenue button").focus();
}
document.fonts.ready.then(start);
