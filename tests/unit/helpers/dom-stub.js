/**
 * Minimaler Browser-Ersatz für Unit-Tests von Modulen, die beim Laden DOM, Canvas oder
 * Web Audio anfassen (z. B. entities/combat.js). Jede Eigenschaft ist ein harmloser
 * Platzhalter: aufrufbar, beliebig tief, liefert wieder einen Platzhalter.
 * Nur für Logik-Tests – gezeichnet oder abgespielt wird nichts.
 */
const dummy = () =>
  new Proxy(function () {}, {
    get: (t, k) => {
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === Symbol.iterator) return function* () {};
      if (k === 'then') return undefined;
      if (!(k in t)) t[k] = dummy();
      return t[k];
    },
    set: (t, k, v) => ((t[k] = v), true),
    apply: () => dummy(),
    construct: () => dummy(),
  });

for (const k of ['document', 'window', 'navigator', 'localStorage', 'AudioContext', 'Image'])
  if (!(k in globalThis)) globalThis[k] = dummy();
for (const k of ['addEventListener', 'removeEventListener', 'requestAnimationFrame'])
  if (!(k in globalThis)) globalThis[k] = () => {};
globalThis.innerWidth ??= 844;
globalThis.innerHeight ??= 390;
globalThis.devicePixelRatio ??= 1;
