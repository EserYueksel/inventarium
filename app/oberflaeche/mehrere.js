"use strict";
/* Mehrere Programme auf einmal: gemeinsam für Linux und Mac.
   Die Anwendung liefert einen vereinheitlichten Plan:
   { teile: [{ id, name, symbol, fest: [{ text, pfad, groesse }], reste: [{ nr, text, pfad, groesse, stufe, gold }], bleibt: [{ text, pfad, grund }] }],
     ausgelassen: [{ name, grund }], hinweise: [], zusatz: { text, groesse }, laeuft: [Namen] }
   stufe: normal = gefahrlos, alles = kann Persönliches enthalten, frage = nie von selbst angekreuzt */
const STUFEN_ALLE = { programm: ["Nur Programme", "Einstellungen bleiben", []], normal: ["Gründlich", "mit Cache und Einstellungen", ["normal"]], alles: ["Restlos", "auch persönliche Daten", ["normal", "alles"]] };

/* Ersetzt die Karte rechts, solange angekreuzt wird */
function sammelKarte(karte, liste, { symbol, groesse, weg, alle, keine, fertig, los }) {
  hilfe("Kreuze an, was weg soll. Entfernt wird erst nach der Vorschau.");
  karte.replaceChildren(
    el("div", { klasse: "sammelkopf" }, el("h2", {}, liste.length ? `${liste.length} gewählt` : "Noch nichts gewählt"), el("b", {}, liste.length ? gr(liste.reduce((s, e) => s + groesse(e), 0)) : "")),
    el("div", { klasse: "reihe links-b" }, el("button", { klasse: "knopf", onclick: alle }, "Alle hier"), el("button", { klasse: "knopf", disabled: !liste.length, onclick: keine }, "Keins")),
    el("div", { klasse: "sammelliste" }, [...liste].sort((a, b) => groesse(b) - groesse(a)).map(e => el("button", { klasse: "haken", title: "Wieder abwählen", onclick: () => weg(e) }, symbol(e), el("span", { klasse: "text" }, e.name), el("span", { klasse: "gr" }, gr(groesse(e)))))),
    el("div", { klasse: "weg unten" }, el("button", { klasse: "knopf", onclick: fertig }, "Fertig"), el("button", { klasse: "knopf los", disabled: !liste.length, onclick: los }, "Entfernen …")));
}

/* Eine Vorschau für alle. los bekommt { id: [Nummern der angekreuzten Reste] } */
function sammelVorschau(p, { knopf, beenden, unten, los }) {
  const ab = el("button", { klasse: "knopf fokus", onclick: schliessen }, "Abbrechen"), n = p.teile.length;
  const aus = p.ausgelassen.length > 0 && el("div", { klasse: "hinweis warn" }, `${p.ausgelassen.length === 1 ? "Eins bleibt" : p.ausgelassen.length + " bleiben"} da:`, p.ausgelassen.map(x => el("div", {}, el("b", {}, x.name + ": "), x.grund)));
  if (!n) { Ton.spiel("nein"); dialog(el("h2", {}, "Davon lässt sich nichts entfernen"), el("div", { klasse: "rolle" }, aus), el("div", { klasse: "reihe" }, ab)); return; }
  let stufe = "normal"; const an = new Map(), fest = p.teile.reduce((s, t) => s + t.fest.reduce((u, x) => u + x.groesse, 0), 0) + (p.zusatz ? p.zusatz.groesse : 0), gesamt = el("div", { klasse: "summe" });
  const zeilen = [], alleReste = p.teile.flatMap(t => t.reste.map(r => ({ t, r, k: t.id + "\n" + r.nr })));
  const bloecke = p.teile.map(t => el("section", { klasse: "spur" }, el("header", {}, t.symbol, el("h3", {}, t.name), el("b", {}, gr(t.fest.reduce((s, x) => s + x.groesse, 0)))),
    t.fest.map(x => el("div", { klasse: "fest" }, el("span", {}, x.text, x.pfad && el("small", {}, kurz(x.pfad))))),
    alleReste.filter(x => x.t === t).map(x => { const z = haken(false, x.r.text, kurz(x.r.pfad), x.r.groesse ? gr(x.r.groesse) : "", x.r.gold || "", w => { an.set(x.k, w); rechne(); }); zeilen.push([z, x]); return z; }),
    t.bleibt.map(x => el("div", { klasse: "fest" }, el("span", { klasse: "leise" }, "Bleibt: " + x.text, el("small", {}, kurz(x.pfad)), el("small", {}, x.grund))))));
  const soll = (k, r) => STUFEN_ALLE[k][2].includes(r.stufe), stufen = Object.entries(STUFEN_ALLE).map(([k, [t, u]]) => el("button", { klasse: "knopf", "data-k": k, onclick: () => { setze(k); Ton.spiel("gut"); } }, t, el("small", {}, u)));
  function setze(k) { stufe = k; alleReste.forEach(x => an.set(x.k, soll(k, x.r))); rechne(); }
  function rechne() {
    zeilen.forEach(([z, x]) => z.setAttribute("aria-checked", !!an.get(x.k)));
    stufen.forEach(s => s.classList.toggle("aktiv", s.dataset.k === stufe && alleReste.every(x => !!an.get(x.k) === soll(stufe, x.r))));
    gesamt.replaceChildren("Zusammen ", el("b", {}, gr(fest + alleReste.reduce((s, x) => s + (an.get(x.k) ? x.r.groesse : 0), 0))));
  }
  const laeuft = p.laeuft.length > 0 && el("div", { klasse: "hinweis warn laeuft" }, el("span", {}, (p.laeuft.length === 1 ? "Läuft gerade: " : "Laufen gerade: ") + p.laeuft.join(", ") + "."), beenden && el("button", { klasse: "knopf", onclick: beenden }, "Jetzt beenden"));
  Ton.spiel("gut");
  dialog(el("h2", {}, n === 1 ? "1 Programm entfernen" : `${n} Programme entfernen`), alleReste.length ? el("div", { klasse: "stufen" }, stufen) : null,
    el("div", { klasse: "rolle sammelrolle" }, laeuft, aus, p.hinweise.map(h => el("div", { klasse: "hinweis" }, h)), bloecke, p.zusatz && el("div", { klasse: "pakete" }, p.zusatz.text)), unten || null,
    el("div", { klasse: "reihe" }, gesamt, ab, el("button", { klasse: "knopf los", disabled: !!(beenden && p.laeuft.length), onclick: () => los(Object.fromEntries(p.teile.map(t => [t.id, t.reste.filter(r => an.get(t.id + "\n" + r.nr)).map(r => r.nr)]))) }, knopf)));
  $("#dialog").classList.add("breit"); setze("normal");
}
