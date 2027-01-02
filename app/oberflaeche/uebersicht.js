"use strict";
/* Regal und Karte: gemeinsam für Linux und Mac.
   Ein Programm braucht hier: name, kat, p (Programm), d (Daten), c (Cache) und summe. */
const mehrzahl = (n, a, b) => `${n} ${n === 1 ? a : b}`, summe = l => l.reduce((s, a) => s + a.summe, 0);
function zeichenGross(k) { const c = zeichen(k, KAT[k][1]); c.style.cssText = "width:30px;height:30px"; return c; }
function stein(f, mal = 2, hell = 1) { const c = leinwand(11, 14); kristall(c.getContext("2d"), 0, 0, f, hell); c.style.cssText = `width:${11 * mal}px;height:${14 * mal}px`; return c; }
const TEILE = [["p", "Programm"], ["d", "Daten"], ["c", "Cache"]];
function balken(a, breite) {
  const t = TEILE.filter(([k]) => a[k]);
  return el("div", { klasse: "stapel", stil: breite ? `width:${breite}%` : "", title: t.map(([k, n]) => `${n} ${gr(a[k])}`).join(" · ") }, t.map(([k]) => el("i", { klasse: "s-" + k, stil: `flex:${Math.max(a[k] / a.summe, .02)}` })));
}
const legende = a => el("div", { klasse: "legende" }, TEILE.map(([k, t]) => el("span", {}, el("i", { klasse: "s-" + k }), t, el("b", {}, gr(a[k])))));

/* Zwölf Kacheln: elf Kategorien und „Alles zeigen“ */
function regalKacheln(apps, symbol, oeffne) {
  const je = Object.keys(KAT).slice(1).map(k => [k, apps.filter(a => a.kat === k)]), max = Math.max(1, ...je.map(([, l]) => summe(l)));
  const kachel = (k, l) => el("button", { klasse: "fenster kachel", stil: `--f:${KAT[k][1]}`, onclick: () => { Ton.spiel("gut"); oeffne(k); }, onmouseenter: () => { kern.wahl = k; }, onmouseleave: () => { kern.wahl = ""; }, onfocus: () => { kern.wahl = k; } },
    el("div", { klasse: "k-kopf" }, k === "alle" ? zeichenGross("alle") : stein(KAT[k][1], 2.4, l.length ? 1 : .2), el("div", {}, el("h3", {}, k === "alle" ? "Alles zeigen" : KAT[k][0]), el("small", {}, mehrzahl(l.length, "Programm", "Programme")))),
    el("div", { klasse: "k-mitte" }, el("div", { klasse: "anteil" }, el("i", { stil: `width:${k === "alle" ? 100 : Math.max(2, summe(l) / max * 100)}%` })), el("b", {}, gr(summe(l)))),
    el("div", { klasse: "k-apps" }, [...l].sort((a, b) => b.summe - a.summe).slice(0, 3).map(a => el("div", {}, symbol(a), el("span", {}, a.name), el("small", {}, gr(a.summe))))));
  return el("div", { klasse: "kacheln" }, je.map(([k, l]) => kachel(k, l)), kachel("alle", apps));
}
/* blicke: { name: [Titel, Farbe, () => Liste, zählt nur den Cache] } */
function regalBlicke(blicke, oeffne, ...mehr) {
  return el("aside", { klasse: "fenster blicke" }, el("h2", {}, "Auf einen Blick"), Object.entries(blicke).map(([k, [t, f, hol, nurCache]]) => { const l = hol();
    return el("button", { klasse: "blick", onclick: () => { Ton.spiel("gut"); oeffne(k); } }, stein(f, 1.5), el("span", {}, t, el("small", {}, `${mehrzahl(l.length, "Programm", "Programme")}, ${nurCache ? gr(l.reduce((s, a) => s + a.c, 0)) + " Cache" : gr(summe(l))}`))); }), ...mehr);
}
/* Pfeiltasten im Regal. Gibt true zurück, wenn die Taste verbraucht ist */
function regalTaste(ev) {
  const k = [...document.querySelectorAll(".kachel,.blick")], i = k.indexOf(document.activeElement), sp = getComputedStyle($(".kacheln")).gridTemplateColumns.split(" ").length;
  const s = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: i >= 12 ? 1 : sp, ArrowUp: i > 12 ? -1 : -sp }[ev.key];
  if (!s) return false;
  k[Math.max(0, Math.min(k.length - 1, i < 0 ? 0 : i + s))].focus(); Ton.spiel("zeiger"); return true;
}

/* Eigenes: Notiz und Kategorie. merke() speichert, nachher() zeichnet neu */
function notizFeld(a, eigenes, merke, nachher) {
  const n = el("textarea", { rows: 2, placeholder: "Zum Beispiel: brauche ich für die Arbeit", "aria-label": "Notiz", oninput: ev => { const t = ev.target.value.trim(); if (t) eigenes.notizen[a.id] = t; else delete eigenes.notizen[a.id]; merke(); }, onchange: nachher });
  n.value = eigenes.notizen[a.id] || ""; return n;
}
function kategorieFeld(a, tun) { return el("select", { "aria-label": "Kategorie ändern", onchange: ev => tun(ev.target.value) }, Object.entries(KAT).slice(1).map(([k, [t]]) => el("option", { value: k, selected: k === a.kat }, t))); }
