"use strict";
/* ---------- Draht zum Programm ---------- */
const offen = new Map(); let laufnr = 0;
function frag(was, mehr = {}) {
  return new Promise((gut, schlecht) => {
    const id = ++laufnr; offen.set(id, [gut, schlecht]);
    window.webkit.messageHandlers.inventarium.postMessage(JSON.stringify({ id, was, ...mehr }));
  });
}
function antwort(id, ok, daten) { const p = offen.get(id); offen.delete(id); if (p) ok ? p[0](daten) : p[1](daten); }
const hoerer = {};
function ereignis(name, daten) { if (hoerer[name]) hoerer[name](daten); }

/* ---------- Werkzeug ---------- */
const $ = s => document.querySelector(s);
function el(tag, eig = {}, ...kinder) {          // Texte landen immer als Text, nie als HTML
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(eig)) {
    if (k === "klasse") e.className = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "stil") e.style.cssText = v; else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kinder.flat().filter(k => k != null && k !== false));  return e;
}
function gr(b) {
  if (!b) return "–";
  const e = ["B", "KB", "MB", "GB", "TB"]; let i = 0; while (b >= 1000 && i < 4) { b /= 1000; i++; }
  return b.toLocaleString("de-DE", { maximumFractionDigits: b < 10 && i > 2 ? 1 : 0 }) + " " + e[i];
}
const tag = s => s ? new Date(s * 1000).toLocaleDateString("de-DE", { day: "numeric", month: "short", year: "numeric" }) : "–";
const kurz = p => Z.heim && p.startsWith(Z.heim + "/") ? "~" + p.slice(Z.heim.length) : p;
const fehlertext = f => typeof f === "string" ? f : f && f.text !== undefined ? f.text : String(f && f.message || f);

const QUELLE = { apt: ["Mint-Paket", "#9ff0b4"], flatpak: ["Flatpak", "#8fd0ff"], snap: ["Snap", "#ffb27a"], steam: ["Steam", "#b9c8ff"],
  launcher: ["Launcher", "#ffcf8f"], wine: ["Windows", "#ff9fb0"], appimage: ["AppImage", "#e5b8ff"], eigene: ["Von Hand", "#ffe08f"], webapp: ["Web-App", "#8ff0ea"] };
const Z = { eintraege: [], kat: "alle", suche: "", sortierung: "name", nurEigene: false, wahl: null, bereich: "", einst: {}, heim: "", befreit: 0, blick: "" };
let eigenes = { notizen: {}, kategorien: {} }, merkUhr = 0;
function merken() { clearTimeout(merkUhr); merkUhr = setTimeout(() => frag("merken", { wert: eigenes }).catch(() => hilfe("Das ließ sich gerade nicht speichern.")), 300); }
const stadt = new Stadt($("#titelbild")), scankern = new Speicherkern($("#scanbild"), true), kern = new Speicherkern($("#kern"));
scankern.tempo = 4;

function zeig(id) {
  for (const s of ["titel", "suche", "haupt"]) $("#" + s).hidden = s !== id;
  [[stadt, "titel"], [scankern, "suche"], [kern, "haupt"]].forEach(([s, n]) => n === id ? Buehne.dazu(s) : Buehne.weg(s));
}
function hilfe(t) { $("#hilfe").textContent = t; }

/* Menü mit Kristall-Zeiger: Maus und Pfeiltasten */
function menue(ort, punkte) {
  ort.replaceChildren(...punkte.map(p => p === "-" ? el("hr") : el("button", {
    klasse: p.klasse || "", disabled: p.aus, onclick: () => { Ton.spiel("gut"); p.tun(); },
    onmouseenter: ev => zeiger(ort, ev.currentTarget), onfocus: ev => zeiger(ort, ev.currentTarget),
  }, p.text)));
}
function zeiger(ort, knopf) {
  if (knopf.classList.contains("an") || knopf.disabled) return;
  ort.querySelectorAll(".an").forEach(k => k.classList.remove("an")); knopf.classList.add("an"); Ton.spiel("zeiger");
}

/* ---------- Titel ---------- */
async function start() {
  const s = await frag("start"); Object.assign(Z, { einst: s.einstellungen, heim: s.heim, befreit: s.befreit, platte: s.platte, quellen: s.quellen, version: s.version, demo: s.demo });
  eigenes = s.eigenes; anwenden();
  if (Z.einst.update_suche && !s.demo) frag("update_suchen").then(u => { Z.update = u; if (u.neu && Z.bereich) befehle(); }).catch(() => {});
  if (s.letzter && s.letzter.anzahl) { Z.stand = s.letzter.zeit; uebernehmen(await frag("laden")); bereich("regal"); return; }
  if (s.veraltet) { scannen(); return; }      // Inventar einer älteren Fassung: einmal neu erfassen     // schon gescannt: direkt hinein
  zeig("titel"); $("#version").textContent = (s.demo ? "Übungsmodus · " : "") + "Version " + s.version;
  menue($("#titelmenue"), [{ text: "System scannen", tun: scannen }, { text: "Beenden", tun: () => frag("beenden") }]);
  $("#titelmenue button").focus(); $("#titelmenue button").classList.add("an");
}
function anwenden() {
  document.documentElement.dataset.farbe = Z.einst.farbe; document.body.classList.toggle("ruhig", !Z.einst.bewegung);
  $("#scanlinien").hidden = !Z.einst.scanlinien; Ton.stellen(Z.einst.ton); Buehne.an = Z.einst.bewegung;
}

/* ---------- Scan ---------- */
async function scannen() {
  Object.assign(scankern, { ist: 0, istP: 0, belegt: 0, programme: 0, wahl: "" }); zeig("suche"); const bunt = ["terminal", "internet", "system", "spiele", "medien", "buero", "grafik", "entwicklung"];
  const zeilen = Z.quellen.map(t => el("div", { klasse: "balken" }, el("span", {}, t), el("div", { klasse: "rinne" }, el("i")), el("b", {}, "")));
  $("#scanliste").replaceChildren(...zeilen);
  hoerer.scan = d => { scankern.wahl = bunt[d.nr % 8]; scankern.belegt = (d.nr + (d.stand === "sucht" ? .3 : 1)) / zeilen.length * .78; scankern.programme = scankern.belegt * .5; const z = zeilen[d.nr]; z.offsetWidth; z.className = "balken " + (d.stand === "sucht" ? "laeuft" : "fertig"); if (d.stand === "fertig") { z.lastChild.textContent = d.anzahl; if (d.anzahl) Ton.spiel("fund"); } };
  try {
    const r = await frag("scan"); await new Promise(f => setTimeout(f, 450));
    Z.stand = Date.now() / 1000; uebernehmen(r); bereich("regal");
    if (r.fehler.length) hilfe("Nicht lesbar war: " + r.fehler.join(", ") + ". Alles andere ist vollständig.");
  } catch (f) { Z.eintraege.length ? bereich("inventar") : zeig("titel"); meldung("Der Scan hat nicht geklappt", fehlertext(f)); }
}
function uebernehmen(r) {
  Z.eintraege = r.eintraege.map(e => { const d = e.daten_gr || 0, c = e.cache_gr || 0, kat = KAT[eigenes.kategorien[e.id]] ? eigenes.kategorien[e.id] : e.kategorie; return { ...e, kategorie: kat, kat, p: e.groesse, d, c, summe: e.groesse + d + c }; }); Z.platte = r.platte; if (!Z.eintraege.some(e => e.id === Z.wahl)) Z.wahl = null; }

/* ---------- Rahmen ---------- */
const alt = e => (Date.now() / 1000 - e.seit) / 86400, eigeneApps = () => Z.eintraege.filter(e => !e.vorinstalliert && !e.schutz);
const BLICKE = {
  gross: ["Die 5 größten", "#ff6b7d", () => [...Z.eintraege].sort((a, b) => b.summe - a.summe).slice(0, 5)],
  lange: ["Über 1 Jahr installiert", "#ffa95c", () => eigeneApps().filter(e => e.seit && alt(e) >= 365)],
  neu: ["Neu in den letzten 30 Tagen", "#86efa0", () => eigeneApps().filter(e => e.seit && alt(e) <= 30)],
  cache: ["Cache über 500 MB", "#6fe0ea", () => Z.eintraege.filter(e => e.c > 5e8), true],
  auto: ["Startet beim Anmelden", "#c58bff", () => Z.eintraege.filter(e => e.autostart)],
  eigen: ["Nicht von Mint mitgebracht", "#b7c3d9", eigeneApps],
};
const BEREICHE = { regal: "Regal", inventar: "Liste", spuren: "Spurensuche", chronik: "Chronik", einstellungen: "Einstellungen" };
function befehle() {
  const n = Z.update && Z.update.neu;
  menue($("#befehle"), [...Object.entries(BEREICHE).map(([k, t]) => ({ text: t, tun: () => bereich(k) })), "-",
    { text: n ? "Update da!" : "Update", klasse: n ? "neu" : "", tun: updateDialog }, "-", { text: "Beenden", tun: () => frag("beenden") }]);
  const i = Object.keys(BEREICHE).indexOf(Z.bereich); $("#befehle").children[i].classList.add("an");
}
function bereich(k) { Z.bereich = k; zeig("haupt"); befehle(); werte(); ({ regal, inventar, spuren: spurenSeite, chronik, einstellungen })[k](); }
function stufe(b) { return 1 + Math.floor(Math.log2(1 + b / 1e9)); }
function werte() {
  const p = Z.platte, voll = 1 - p.frei / p.gesamt;
  const apps = Math.min(p.gesamt - p.frei, Z.eintraege.reduce((s, e) => s + e.summe, 0)); kern.setzen(voll, apps / p.gesamt);
  $("#werte").replaceChildren(...[["Frei", gr(p.frei)], ["Belegt", Math.round(voll * 100) + " %"], ["Programme", Z.eintraege.length], ["Ordnung", "Stufe " + stufe(Z.befreit)], ["Befreit", Z.befreit ? gr(Z.befreit) : "0 GB"]].flatMap(([a, b]) => [el("dt", {}, a), el("dd", {}, b)]));
}

/* ---------- Regal ---------- */
function regal() {
  const auf = w => { Object.assign(Z, { kat: "alle", blick: "", suche: "", wahl: null, nurEigene: false }, w); if (w.blick || w.kat) Z.sortierung = "groesse"; bereich("inventar"); };
  const gross = BLICKE.cache[2](); kern.wahl = "";
  hilfe(gross.length ? `${mehrzahl(gross.length, "Programm hält", "Programme halten")} zusammen ${gr(gross.reduce((s, e) => s + e.c, 0))} Zwischenspeicher.` : "Wähle eine Kategorie oder wirf rechts einen Blick auf Auffälliges.");
  $("#buehne").className = "unterregal";
  $("#buehne").replaceChildren(regalKacheln(Z.eintraege, e => { const b = bild(e); b.style.cssText = "width:20px;height:20px"; return b; }, kat => auf({ kat })), regalBlicke(BLICKE, blick => auf({ blick })));
}

/* ---------- Liste ---------- */
function passend(mitKat = true) {
  const s = Z.suche.toLowerCase();
  return (Z.blick ? BLICKE[Z.blick][2]() : Z.eintraege).filter(e => (!mitKat || Z.kat === "alle" || e.kategorie === Z.kat) && (!Z.nurEigene || !e.vorinstalliert && !e.schutz)
    && (!s || [e.name, e.beschreibung, e.id, eigenes.notizen[e.id] || "", ...e.orte.map(o => o.pfad)].join("\n").toLowerCase().includes(s)))
    .sort((a, b) => Z.sortierung === "groesse" ? b.summe - a.summe : Z.sortierung === "datum" ? b.seit - a.seit : a.name.localeCompare(b.name, "de", { sensitivity: "base" }));
}
const SORT = { name: "Name", groesse: "Größe", datum: "Datum" };
function bild(e) { return e.bild ? el("img", { src: e.bild, alt: "" }) : zeichen(e.kategorie, KAT[e.kategorie][1]); }

function inventar() {
  hilfe("Wähle links eine Kategorie und in der Mitte ein Programm.");
  const kat = el("nav", { klasse: "fenster kategorien", "aria-label": "Kategorien" }), liste = el("div", { klasse: "liste", tabindex: "-1" }), detail = el("aside", { klasse: "fenster detail karte" });
  const feld = el("input", { type: "search", placeholder: "Suchen …", "aria-label": "Programme durchsuchen", value: Z.suche, oninput: ev => { Z.suche = ev.target.value; zeichne(); } });
  const sort = el("button", { klasse: "knopf", title: "Sortierung wechseln", onclick: () => { const k = Object.keys(SORT); Z.sortierung = k[(k.indexOf(Z.sortierung) + 1) % 3]; Ton.spiel("zeiger"); zeichne(); } });
  const eigen = el("button", { klasse: "knopf", title: "Blendet aus, was Linux Mint mitgebracht hat", onclick: () => { Z.nurEigene = !Z.nurEigene; Ton.spiel("zeiger"); zeichne(); } }, "Nur eigene");
  const umschalten = e => { if (e.schutz) return; Z.mehr.has(e.id) ? Z.mehr.delete(e.id) : Z.mehr.add(e.id); Ton.spiel("zeiger"); haekchen(); };
  function haekchen() { liste.querySelectorAll(".zeile").forEach(z => z.setAttribute("aria-checked", Z.mehr.has(z.dataset.id))); zeigDetail(); }
  const blickzeile = el("div", { klasse: "filter" });
  function zeichne() {
    blickzeile.hidden = !Z.blick; if (Z.blick) blickzeile.replaceChildren(el("button", { klasse: "chip blickchip", title: "Diesen Blick aufheben", onclick: () => { Ton.spiel("zurueck"); Z.blick = ""; zeichne(); } }, BLICKE[Z.blick][0] + "  ×"));
    sort.textContent = "Nach " + SORT[Z.sortierung]; eigen.classList.toggle("aktiv", Z.nurEigene); eigen.setAttribute("aria-pressed", Z.nurEigene);
    liste.classList.toggle("wahlbar", !!Z.mehr);
    const ohne = passend(false);
    kat.replaceChildren(...Object.entries(KAT).map(([k, [t, f]]) => {
      const n = k === "alle" ? ohne.length : ohne.filter(e => e.kategorie === k).length;
      return el("button", { klasse: "zeile" + (k === Z.kat ? " an" : "") + (n ? "" : " zu"), onclick: () => { Z.kat = k; Z.wahl = null; Ton.spiel("gut"); zeichne(); } }, zeichen(k, f), el("span", {}, t), el("b", { klasse: "zahl" }, n));
    }));
    kern.wahl = Z.kat;
    const l = passend();
    if (!l.some(e => e.id === Z.wahl)) Z.wahl = l.length ? l[0].id : null;
    liste.replaceChildren(...l.map(e => el("button", { klasse: "zeile" + (e.schutz ? " zu" : "") + (e.id === Z.wahl ? " an" : ""), "data-id": e.id, tabindex: "-1", role: Z.mehr ? "checkbox" : false, "aria-checked": Z.mehr ? String(Z.mehr.has(e.id)) : false, onclick: () => { waehl(e.id); if (Z.mehr) umschalten(e); }, ondblclick: () => Z.mehr || vorschau(e) },
      Z.mehr && !e.schutz && el("span", { klasse: "kasten" }), el("div", { klasse: "bild" }, bild(e)), el("span", { klasse: "name" }, e.name, eigenes.notizen[e.id] && el("span", { klasse: "gold", title: eigenes.notizen[e.id] }, " ✎")), el("span", { klasse: "marke", stil: `--q:${QUELLE[e.quelle][1]}` }, QUELLE[e.quelle][0]), el("span", { klasse: "gr" }, gr(e.summe)))));
    if (!l.length) liste.append(el("div", { klasse: "leer" }, Z.suche ? `Nichts gefunden für „${Z.suche}“.` : "In diesem Fach liegt nichts."));
    zeigDetail();
  }
  function waehl(id) {
    if (id !== Z.wahl) Ton.spiel("zeiger"); Z.wahl = id;
    liste.querySelectorAll(".zeile").forEach(z => { const w = z.dataset.id === id; z.classList.toggle("an", w); if (w) z.scrollIntoView({ block: "nearest" }); });
    zeigDetail();
  }
  function zeigDetail() {
    if (Z.mehr) {
      const gewaehlt = Z.eintraege.filter(x => Z.mehr.has(x.id));
      sammelKarte(detail, gewaehlt, { symbol: bild, groesse: e => e.summe, weg: umschalten, alle: () => { passend().forEach(e => e.schutz || Z.mehr.add(e.id)); Ton.spiel("gut"); haekchen(); }, keine: () => { Z.mehr.clear(); Ton.spiel("zurueck"); haekchen(); },
        fertig: () => { Z.mehr = null; Ton.spiel("zurueck"); zeichne(); }, los: () => vorschauViele(gewaehlt) });
      return;
    }
    const e = Z.eintraege.find(x => x.id === Z.wahl);
    if (!e) { detail.replaceChildren(el("div", { klasse: "leer" }, "Kein Programm ausgewählt.")); return; }
    hilfe(e.beschreibung || e.name);
    detail.scrollTop = 0;
    detail.replaceChildren(
      el("div", { klasse: "kopf" }, el("div", { klasse: "bild" }, bild(e)), el("div", {}, el("h2", { klasse: e.name.split(" ").some(w => w.length > 11) ? "lang" : "" }, e.name), el("small", {}, KAT[e.kategorie][0]))),
      el("section", {}, el("h3", {}, "Speicher"), el("div", { klasse: "gesamt" }, gr(e.summe)), e.summe > 0 && balken(e), legende(e)),
      el("section", {}, el("h3", {}, "Angaben"), el("dl", { klasse: "angaben" }, ...[["Herkunft", QUELLE[e.quelle][0] + (e.vorinstalliert ? ", von Mint" : "")], ["Version", e.version || "–"], ["Installiert", e.vorinstalliert ? "mit Mint" : tag(e.seit)], ["Aktualisiert", tag(e.datum)], ["Autostart", e.autostart ? "ja" : "nein"]].flatMap(([a, b]) => [el("dt", {}, a), el("dd", {}, b)]))),
      el("section", {}, el("h3", {}, "Kategorie"), kategorieFeld(e, k => { e.kat = e.kategorie = eigenes.kategorien[e.id] = k; merken(); if (Z.kat !== "alle") Z.kat = k; Ton.spiel("gut"); zeichne(); })),
      el("section", {}, el("h3", {}, "Liegt in"), [...e.orte, ...(e.ablage || [])].map(o => el("button", { klasse: "ort", title: "Im Dateimanager zeigen", onclick: () => oeffnen(o.pfad) }, el("b", {}, o.art, el("i", {}, o.groesse ? gr(o.groesse) : "")), el("span", {}, kurz(o.pfad)), o.geteilt && el("em", {}, `Nutzt auch ${o.geteilt}, zählt hier nicht mit`)))),
      el("section", {}, el("h3", {}, "Deine Notiz"), notizFeld(e, eigenes, merken, zeichne)),
      e.schutz ? el("div", { klasse: "hinweis" }, "Geschützt: " + e.schutz + ".") : el("div", { klasse: "weg paar" }, el("button", { klasse: "knopf", title: "Mehrere Programme ankreuzen und zusammen entfernen", onclick: () => { Z.mehr = new Set([e.id]); Ton.spiel("gut"); zeichne(); } }, "Mehrere"), el("button", { klasse: "knopf los", onclick: () => vorschau(e) }, "Entfernen …")));
  }
  inventar.taste = ev => {
    if (ev.target.matches("textarea,select")) { if (ev.key === "Escape") { ev.target.blur(); return true; } return false; }
    const l = passend(), i = l.findIndex(e => e.id === Z.wahl), k = Object.keys(KAT);
    const schritt = { ArrowDown: 1, ArrowUp: -1, PageDown: 10, PageUp: -10 }[ev.key];
    if (schritt && l.length) { waehl(l[Math.max(0, Math.min(l.length - 1, i + schritt))].id); return true; }
    if (ev.target === feld) { if (ev.key === "Escape") { Z.suche = feld.value = ""; feld.blur(); zeichne(); return true; } return false; }
    if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") { Z.kat = k[(k.indexOf(Z.kat) + (ev.key === "ArrowLeft" ? -1 : 1) + k.length) % k.length]; Z.wahl = null; Ton.spiel("gut"); zeichne(); return true; }
    if (Z.mehr) { if (ev.key === "Escape") { Z.mehr = null; Ton.spiel("zurueck"); zeichne(); return true; } if (ev.key === " " && !ev.target.closest("button:not(.zeile)") && i >= 0) { umschalten(l[i]); return true; } if (ev.key === "Delete" && Z.mehr.size) { vorschauViele(Z.eintraege.filter(x => Z.mehr.has(x.id))); return true; } return; }
    if (ev.key === "Escape") { Ton.spiel("zurueck"); bereich("regal"); return true; }
    if ((ev.key === "Enter" && !ev.target.closest("button") || ev.key === "Delete") && i >= 0 && !l[i].schutz) { vorschau(l[i]); return true; }
    if (ev.key === "/" || ev.key === "f" && ev.ctrlKey) { feld.focus(); return true; }
  };
  $("#buehne").className = "inventar";
  $("#buehne").replaceChildren(kat, el("section", { klasse: "fenster regal" }, el("div", { klasse: "werkzeug" }, feld, sort, eigen), blickzeile, liste), detail);
  zeichne();
}
async function oeffnen(p) { try { await frag("oeffnen", { pfad: p }); } catch (f) { Ton.spiel("nein"); hilfe(fehlertext(f)); } }

/* ---------- Dialoge ---------- */
let zuMachen = null, vorher = null;
function dialog(...inhalt) { if ($("#schleier").hidden) vorher = document.activeElement; $("#dialog").replaceChildren(...inhalt.filter(Boolean)); $("#schleier").hidden = false; zuMachen = schliessen; const k = $("#dialog .fokus") || $("#dialog button"); if (k) k.focus(); }
function schliessen() { $("#schleier").hidden = true; zuMachen = null; if (arbeitsbild) { Buehne.weg(arbeitsbild); arbeitsbild = null; } Ton.spiel("zurueck"); if (vorher && vorher.isConnected) vorher.focus(); }
function meldung(titel, text) { Ton.spiel("nein"); dialog(el("h2", {}, titel), el("p", {}, text), el("div", { klasse: "reihe" }, el("button", { klasse: "knopf fokus", onclick: schliessen }, "Schließen"))); }
function nochBeschaeftigt() { Ton.spiel("nein"); hilfe("Es wird noch aufgeräumt. Bitte warte einen Moment."); const s = $("#arbeitstext"); if (s) s.textContent = "Bitte noch nicht schließen, gleich geschafft"; }

function haken(an, kopf, klein, rechts, gold, tun) {
  const k = el("button", { klasse: "haken", role: "checkbox", "aria-checked": String(an), onclick: () => { const n = k.getAttribute("aria-checked") !== "true"; k.setAttribute("aria-checked", n); Ton.spiel("zeiger"); tun(n); } },
    el("span", { klasse: "kasten" }), el("span", { klasse: "text" }, kopf, klein && el("small", {}, klein), gold && el("em", {}, gold)), el("span", { klasse: "gr" }, rechts));
  return k;
}

async function vorschau(e) {
  if (e.schutz || vorschau.laeuft) return;
  vorschau.laeuft = true; hilfe(`Ich prüfe, was an ${e.name} alles hängt …`); let p;
  try { p = await frag("plan", { eintrag: e.id }); } catch (f) { meldung("Die Vorschau hat nicht geklappt", fehlertext(f)); return; } finally { vorschau.laeuft = false; }
  hilfe(e.beschreibung || e.name); Ton.spiel("gut");
  const kopf = el("div", { klasse: "kopf" }, el("div", { klasse: "bild" }, bild(e)), el("div", {}, el("h2", {}, e.name + " entfernen"), el("small", {}, QUELLE[e.quelle][0] + (e.version ? ", Version " + e.version : ""))));
  const ab = el("button", { klasse: "knopf fokus", onclick: schliessen }, "Abbrechen"), hinweise = p.hinweise.map(h => el("div", { klasse: "hinweis warn" }, h));
  if (p.sperre) { Ton.spiel("nein"); dialog(kopf, el("div", { klasse: "rolle" }, el("div", { klasse: "hinweis stopp" }, p.sperre)), el("div", { klasse: "reihe" }, ab)); return; }
  if (p.launcher) { dialog(kopf, el("div", { klasse: "rolle" }, ...hinweise), el("div", { klasse: "reihe" }, ab, el("button", { klasse: "knopf", onclick: () => { frag("launcher", { eintrag: e.id }).catch(() => {}); schliessen(); } }, p.launcher + " öffnen"))); return; }

  const wahl = new Set(); let endgueltig = false, stufeAn = "normal";
  const programm = p.pakete.reduce((s, x) => s + x.groesse, 0) + p.programm.reduce((s, x) => s + x.groesse, 0);
  const STUFEN = { programm: ["Nur Programm", "Einstellungen bleiben", []], normal: ["Gründlich", "mit Cache und Einstellungen", ["cache", "einstellung", "starter"]], alles: ["Restlos", "auch persönliche Daten", ["cache", "einstellung", "starter", "daten"]] };
  const summe = el("div", { klasse: "summe" }), los = el("button", { klasse: "knopf los", onclick: () => entfernen(e, p, [...wahl], endgueltig) }, "Entfernen");
  const zeilen = p.reste.map((r, i) => haken(false, r.text, kurz(r.pfad), gr(r.groesse), r.geteilt ? `Nutzt auch ${r.geteilt}` : r.art === "daten" ? "Kann Persönliches enthalten" : "", n => { n ? wahl.add(i) : wahl.delete(i); rechne(); }));
  const stufen = Object.entries(STUFEN).map(([k, [t, u]]) => el("button", { klasse: "knopf", "data-k": k, onclick: () => { setze(k); Ton.spiel("gut"); } }, t, el("small", {}, u)));
  function setze(k) { stufeAn = k; wahl.clear(); p.reste.forEach((r, i) => { if (!r.geteilt && STUFEN[k][2].includes(r.art)) wahl.add(i); }); rechne(); }
  function rechne() {
    zeilen.forEach((z, i) => z.setAttribute("aria-checked", wahl.has(i)));
    const passt = k => p.reste.every((r, i) => wahl.has(i) === (!r.geteilt && STUFEN[k][2].includes(r.art)));
    stufen.forEach(s => s.classList.toggle("aktiv", s.dataset.k === stufeAn && passt(stufeAn)));
    summe.replaceChildren("Befreit etwa ", el("b", {}, gr(programm + [...wahl].reduce((s, i) => s + p.reste[i].groesse, 0))));
  }
  const nebenbei = p.pakete.filter(x => !x.ziel);
  dialog(kopf,
    p.reste.length ? el("div", { klasse: "stufen" }, ...stufen) : null,
    el("div", { klasse: "rolle" },
      p.laeuft && el("div", { klasse: "hinweis warn" }, `${e.name} läuft gerade. Schließe es am besten, bevor du es entfernst.`),
      p.auch.length ? el("div", { klasse: "hinweis warn" }, "Verschwindet mit: " + p.auch.join(", ")) : null, ...hinweise,
      el("div", {}, el("div", { klasse: "zwischen" }, "Programm"),
        ...p.pakete.filter(x => x.ziel).map(x => el("div", {}, `Paket ${x.name} (${gr(x.groesse)})`)), ...p.programm.map(x => el("div", { klasse: "pfad" }, `${kurz(x.pfad)} (${gr(x.groesse)})`)),
        nebenbei.length ? el("div", { klasse: "pakete" }, `Dazu ${nebenbei.length} ${nebenbei.length === 1 ? "Baustein, den" : "Bausteine, die"} danach nichts mehr braucht: ` + nebenbei.map(x => x.name).join(", ")) : null),
      el("div", {}, el("div", { klasse: "zwischen" }, "Rückstände in deinem Ordner"), ...(zeilen.length ? zeilen : [el("div", { klasse: "pakete" }, "Keine gefunden.")]))),
    haken(false, "Endgültig löschen", "Ohne Haken wandern Einstellungen und Daten in den Papierkorb und lassen sich zurückholen.", "", "", n => { endgueltig = n; }),
    el("div", { klasse: "reihe" }, summe, ab, los));
  setze("normal");
}

/* Mehrere auf einmal: apt rechnet alles zusammen durch, deshalb genügt ein Passwort */
async function vorschauViele(liste) {
  if (vorschau.laeuft) return;
  vorschau.laeuft = true; hilfe("Ich prüfe, was an deiner Auswahl alles hängt …"); let p, endgueltig = false;
  try { p = await frag("plan_viele", { eintraege: liste.map(e => e.id) }); } catch (f) { meldung("Die Vorschau hat nicht geklappt", fehlertext(f)); return; } finally { vorschau.laeuft = false; }
  const e = id => Z.eintraege.find(x => x.id === id), neben = p.pakete.filter(x => !x.ziel);
  sammelVorschau({ hinweise: p.hinweise.concat(p.auch.length ? ["Verschwindet mit: " + p.auch.join(", ")] : []), ausgelassen: p.ausgelassen, laeuft: p.teile.filter(t => t.laeuft).map(t => t.name),
    zusatz: neben.length > 0 && { text: `Dazu ${neben.length} ${neben.length === 1 ? "Baustein, den" : "Bausteine, die"} danach nichts mehr braucht: ` + neben.map(x => x.name).join(", "), groesse: neben.reduce((s, x) => s + x.groesse, 0) },
    teile: p.teile.map(t => ({ id: t.eintrag, name: t.name, symbol: bild(e(t.eintrag)), bleibt: [], fest: [...t.pakete.map(x => ({ text: "Paket " + x.name, groesse: x.groesse })), ...t.programm.map(x => ({ text: "Programm", pfad: x.pfad, groesse: x.groesse }))],
      reste: t.reste.map((r, nr) => ({ nr, text: r.text, pfad: r.pfad, groesse: r.groesse, stufe: r.geteilt ? "frage" : r.art === "daten" ? "alles" : "normal", gold: r.geteilt ? `Nutzt auch ${r.geteilt}` : r.art === "daten" ? "Kann Persönliches enthalten" : "" })) })) },
  { knopf: "Entfernen", unten: haken(false, "Endgültig löschen", "Ohne Haken wandern Einstellungen und Daten in den Papierkorb und lassen sich zurückholen.", "", "", n => { endgueltig = n; }),
    los: async auswahl => {
      arbeiten(`${p.teile.length} Programme werden entfernt`);
      try { const r = await frag("entfernen_viele", { plan: p.id, auswahl, endgueltig }); vergessen(r.weg); uebernehmen(r); Z.mehr = null; ergebnis(r.anzahl === 1 ? "1 Programm ist weg" : `${r.anzahl} Programme sind weg`, r, () => bereich("inventar")); } catch (f) { gescheitert(f); } } });
}

let arbeitsbild = null;
/* Der Speicherkern im Dialog startet beim jetzigen Füllstand */
function tank(c, tempo) { const k = new Speicherkern(c); Object.assign(k, { ist: kern.belegt, istP: kern.programme, belegt: kern.belegt, programme: kern.programme, wahl: kern.wahl, tempo }); return k; }
function arbeiten(titel) {
  const c = el("canvas", { klasse: "arbeit" }), prot = el("div", { klasse: "protokoll" });
  dialog(el("h2", { id: "arbeitstext" }, titel), c, prot); zuMachen = null;
  arbeitsbild = tank(c, 5); Buehne.dazu(arbeitsbild);
  hoerer.arbeit = d => { prot.append(el("div", {}, d.zeile)); while (prot.children.length > 6) prot.firstChild.remove(); Ton.spiel("besen"); };
}
function ergebnis(titel, r, danach) {
  const neu = Z.befreit + r.befreit, auf = stufe(neu) > stufe(Z.befreit); Z.befreit = neu; Z.platte = r.platte;
  const c = el("canvas", { klasse: "arbeit" }); if (arbeitsbild) Buehne.weg(arbeitsbild);
  Ton.spiel("geschafft");
  const fertig = () => { schliessen(); danach(); };
  dialog(el("h2", { klasse: "sieg" }, titel), c,
    el("div", { klasse: "beute" }, el("span", {}, "Platz befreit"), el("b", { klasse: "gold" }, gr(r.befreit)), r.papierkorb ? el("span", {}, "davon im Papierkorb") : null, r.papierkorb ? el("b", {}, gr(r.papierkorb)) : null,
      el("span", {}, auf ? "Ordnung steigt!" : "Ordnung"), el("b", {}, "Stufe " + stufe(neu))),
    r.fehler.length ? el("div", { klasse: "rolle" }, el("div", { klasse: "hinweis warn" }, "Nicht entfernt: " + r.fehler.join(" · "))) : null,
    el("div", { klasse: "reihe" }, r.papierkorb ? el("button", { klasse: "knopf", onclick: () => frag("papierkorb") }, "Papierkorb öffnen") : null, el("button", { klasse: "knopf fokus", onclick: fertig }, "Weiter")));
  zuMachen = fertig; arbeitsbild = tank(c, 2); const voll = 1 - r.platte.frei / r.platte.gesamt; arbeitsbild.setzen(voll, Math.min(voll, arbeitsbild.programme)); arbeitsbild.wahl = "terminal"; Buehne.dazu(arbeitsbild);
}
function vergessen(ids) { const da = ids.filter(i => eigenes.notizen[i] || eigenes.kategorien[i]); da.forEach(i => { delete eigenes.notizen[i]; delete eigenes.kategorien[i]; }); if (da.length) merken(); }
function gescheitert(f) { schliessen(); if (f && f.abgebrochen) { if (f.text) hilfe(f.text); } else meldung("Das hat nicht geklappt", fehlertext(f)); }

async function entfernen(e, p, auswahl, endgueltig) {
  arbeiten(`${e.name} wird entfernt`);
  try { const r = await frag("entfernen", { plan: p.id, auswahl, endgueltig }); vergessen([e.id]); uebernehmen(r); ergebnis(e.name + " ist weg", r, () => bereich("inventar")); }
  catch (f) { gescheitert(f); }
}

/* ---------- Spurensuche ---------- */
async function spurenSeite() {
  const rolle = el("div", { klasse: "rolle" }, el("div", { klasse: "leer" }, "Ich suche in allen Ecken …")), fuss = el("div", { klasse: "reihe" });
  hilfe("Hier findest du Überbleibsel von Programmen, die längst weg sind.");
  $("#buehne").className = ""; $("#buehne").replaceChildren(el("section", { klasse: "fenster seite" }, el("h2", {}, "Spurensuche"), rolle, fuss));
  let funde; try { ({ funde } = await frag("spuren")); } catch (f) { rolle.replaceChildren(el("div", { klasse: "leer" }, fehlertext(f))); return; }
  if (!rolle.isConnected) return;
  const wahl = new Set(); let endgueltig = false; const summe = el("div", { klasse: "summe" });
  const los = el("button", { klasse: "knopf los", onclick: async () => {
    arbeiten("Die Spuren werden entfernt");
    try { const r = await frag("spuren_weg", { auswahl: [...wahl], endgueltig }); ergebnis("Blitzblank!", r, () => bereich("spuren")); } catch (f) { gescheitert(f); } } }, "Aufräumen");
  const rechne = () => { los.disabled = !wahl.size; summe.replaceChildren(`${wahl.size} von ${funde.length} gewählt, etwa `, el("b", {}, gr([...wahl].reduce((s, i) => s + funde[i].groesse, 0)))); };
  rolle.replaceChildren(...funde.map((f, i) => { if (f.an) wahl.add(i); return haken(f.an, f.titel, [f.text, f.pfad && kurz(f.pfad)].filter(Boolean).join(" · "), f.groesse ? gr(f.groesse) : "", f.sorte === "daten" ? "Kann Persönliches enthalten" : "", n => { n ? wahl.add(i) : wahl.delete(i); rechne(); }); }));
  if (!funde.length) rolle.append(el("div", { klasse: "leer" }, "Keine Spuren. Alles sauber!"));
  else { fuss.append(haken(false, "Endgültig löschen statt Papierkorb", "", "", "", n => { endgueltig = n; }), summe, los); rechne(); }
}

/* ---------- Chronik ---------- */
async function chronik() {
  hilfe("Alles, was du mit Inventarium entfernt hast.");
  const { chronik: c } = await frag("chronik"); if (Z.bereich !== "chronik") return;
  $("#buehne").className = ""; $("#buehne").replaceChildren(el("section", { klasse: "fenster seite" }, el("h2", {}, "Chronik"), el("div", { klasse: "rolle" },
    ...(c.length ? c.map(x => el("div", { klasse: "eintrag" }, el("span", {}, x.name), el("span", { klasse: "gold" }, gr(x.befreit)), el("small", {}, [tag(x.zeit), x.pakete.length && x.pakete.length + (x.pakete.length === 1 ? " Paket" : " Pakete"), ...x.pfade.map(kurz)].filter(Boolean).join(" · ")))) : [el("div", { klasse: "leer" }, "Noch ist die Chronik leer.")]))));
}

/* ---------- Einstellungen ---------- */
const FARBEN_F = { mitternacht: ["Mitternacht", "#1b2fa8", "#04062b"], minze: ["Minze", "#12705a", "#021713"], rubin: ["Rubin", "#8d1f46", "#1d030e"], amethyst: ["Amethyst", "#5a2aa6", "#100425"], schiefer: ["Schiefer", "#4a5468", "#0c0e14"] };
function einstellungen() {
  hilfe("Richte dir Inventarium so ein, wie es dir gefällt.");
  const setz = async w => { Object.assign(Z.einst, w); anwenden(); Ton.spiel("gut"); einstellungen(); await frag("einstellen", { werte: w }); };
  const schalter = (k, t, u) => el("div", { klasse: "wahl" }, el("div", {}, t, el("small", {}, u)), ...[["An", true], ["Aus", false]].map(([n, w]) => el("button", { klasse: "knopf" + (Z.einst[k] === w ? " aktiv" : ""), "aria-pressed": String(Z.einst[k] === w), onclick: () => setz({ [k]: w }) }, n)));
  $("#buehne").className = ""; $("#buehne").replaceChildren(el("section", { klasse: "fenster seite" }, el("h2", {}, "Einstellungen"), el("div", { klasse: "rolle" },
    el("div", { klasse: "wahl" }, el("div", {}, "System neu scannen", el("small", {}, Z.stand ? "Letzter Stand: " + new Date(Z.stand * 1000).toLocaleString("de-DE", { dateStyle: "long", timeStyle: "short" }) : "Noch nicht gescannt")), el("button", { klasse: "knopf aktiv", onclick: scannen }, "Neu scannen")),
    el("div", { klasse: "wahl" }, el("div", {}, "Fensterfarbe", el("small", {}, FARBEN_F[Z.einst.farbe] ? FARBEN_F[Z.einst.farbe][0] : "")), ...Object.entries(FARBEN_F).map(([k, [n, a, b]]) => el("button", { klasse: "farbe" + (Z.einst.farbe === k ? " aktiv" : ""), title: n, "aria-label": n, stil: `background:linear-gradient(150deg,${a},${b})`, onclick: () => setz({ farbe: k }) }))),
    schalter("ton", "Töne", "Kleine Klänge beim Auswählen und Aufräumen"), schalter("bewegung", "Bewegung", "Animationen; aus schont den Akku"), schalter("scanlinien", "Röhrenbildschirm", "Feine Linien wie am alten Fernseher"),
    schalter("update_suche", "Nach Updates sehen", "Fragt beim Start kurz bei GitHub nach"))));
}

/* ---------- Update ---------- */
async function updateDialog() {
  const text = el("div", { klasse: "rolle" }, "Ich frage nach …"), reihe = el("div", { klasse: "reihe" }, el("button", { klasse: "knopf", onclick: () => einspielen("update_datei") }, "Aus Datei …"), el("button", { klasse: "knopf fokus", onclick: schliessen }, "Schließen"));
  dialog(el("h2", {}, "Update"), text, reihe);
  let u; try { u = Z.update = await frag("update_suchen"); } catch (f) { u = { text: fehlertext(f) }; }
  if (!text.isConnected) return; befehle();
  if (!u.neu) { text.textContent = u.text; return; }
  text.replaceChildren(el("div", { klasse: "gold" }, `Version ${u.version} ist da. Du hast ${Z.version}.`), el("div", { stil: "white-space:pre-wrap" }, u.notizen));
  reihe.append(el("button", { klasse: "knopf los", onclick: () => einspielen("update_einspielen") }, "Installieren"));
}
async function einspielen(was) {
  arbeiten("Das Update wird eingespielt");
  try { await frag(was); Ton.spiel("geschafft"); dialog(el("h2", {}, "Update installiert"), el("p", {}, "Inventarium startet jetzt neu."), el("div", { klasse: "reihe" }, el("button", { klasse: "knopf fokus", onclick: () => frag("neustart") }, "Neu starten"))); zuMachen = null; }
  catch (f) { gescheitert(f); }
}

/* ---------- Tastatur ---------- */
addEventListener("keydown", ev => {
  if (!$("#schleier").hidden) {
    if (ev.key === "Escape" && zuMachen) { zuMachen(); ev.preventDefault(); return; }
    if (ev.key === "Tab" || ev.key.startsWith("Arrow")) {
      const k = [...$("#dialog").querySelectorAll("button:not(:disabled)")]; if (!k.length) { ev.preventDefault(); return; }
      const r = ev.shiftKey || ev.key === "ArrowUp" || ev.key === "ArrowLeft" ? -1 : 1; k[(k.indexOf(document.activeElement) + r + k.length) % k.length].focus(); Ton.spiel("zeiger"); ev.preventDefault();
    } return;
  }
  const m = !$("#titel").hidden ? $("#titelmenue") : ev.target.closest && ev.target.closest("#befehle");
  if (m && (ev.key === "ArrowDown" || ev.key === "ArrowUp")) {
    const k = [...m.querySelectorAll("button:not(:disabled)")], i = k.findIndex(b => b.classList.contains("an")); k[(i + (ev.key === "ArrowDown" ? 1 : -1) + k.length) % k.length].focus(); ev.preventDefault(); return;
  }
  if (!$("#haupt").hidden && Z.bereich === "regal" && !ev.ctrlKey && !ev.altKey) { if (regalTaste(ev)) ev.preventDefault(); else if (ev.key === "/") { bereich("inventar"); $("input").focus(); ev.preventDefault(); } return; }
  if (!$("#haupt").hidden && Z.bereich === "inventar" && inventar.taste && inventar.taste(ev)) ev.preventDefault();
});
document.fonts.ready.then(start);
