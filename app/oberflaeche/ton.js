"use strict";
/* Kleine Töne, live erzeugt – keine Dateien. */
const Ton = (() => {
  let k = null, an = true;
  function note(hz, ab, dauer, laut = .05, form = "square") {
    const o = k.createOscillator(), g = k.createGain(), t = k.currentTime + ab;
    o.type = form; o.frequency.value = hz;
    g.gain.setValueAtTime(laut, t);
    g.gain.exponentialRampToValueAtTime(.0008, t + dauer);
    o.connect(g).connect(k.destination);
    o.start(t); o.stop(t + dauer);
  }
  const folgen = {
    zeiger: () => note(1180, 0, .05, .025),
    gut: () => { note(880, 0, .07); note(1320, .06, .1); },
    zurueck: () => { note(620, 0, .07); note(420, .05, .09); },
    nein: () => { note(190, 0, .12); note(150, .1, .18); },
    fund: () => { note(1040, 0, .05, .03); note(1560, .05, .08, .03); },
    besen: () => note(260 + Math.random() * 120, 0, .06, .02, "triangle"),
    geschafft: () => [[523, 0], [659, .11], [784, .22], [698, .36], [880, .47], [1047, .6]].forEach(
      ([h, t], i) => { note(h, t, i === 5 ? .7 : .16, .05); note(h / 2, t, i === 5 ? .7 : .16, .05, "triangle"); }),
  };
  return {
    stellen: w => { an = w; },
    spiel(name) {
      if (!an) return;
      try {
        k = k || new (window.AudioContext || window.webkitAudioContext)();
        if (k.state === "suspended") k.resume();
        folgen[name]();
      } catch (_) { /* ohne Tonausgabe geht alles andere weiter */ }
    },
  };
})();
