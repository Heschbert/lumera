/** Testspieler: nächste sichtbare, ungeöffnete Truhe, zu der ein Weg führt (bevorzugt im selben Raum). */
import { RH, RW, TS } from '/src/core/config.js';

export function bestOpen(w, S, path, bad) {
  const P = window.__dbg.P,
    room = (x, y) => Math.floor(x / RW) + ',' + Math.floor(y / RH),
    here = room(P.x / TS, P.y / TS);
  return w.chests
    .filter(
      (c) => !S.opened[c.id] && !bad.has(c.id) && (!c.hidden || S.cleared[w.id + ':' + c.hidden]),
    )
    .sort(
      (a, b) =>
        (room(b.x, b.y) === here) - (room(a.x, a.y) === here) ||
        Math.hypot(a.x * TS - P.x, a.y * TS - P.y) - Math.hypot(b.x * TS - P.x, b.y * TS - P.y),
    )
    .find((c) => path((a, b) => Math.hypot(a + 0.5 - c.x, b + 0.5 - c.y) < 1.3));
}
