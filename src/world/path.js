/** Wege auf der Kachelkarte: nächster fester Boden und kürzester Fußweg (ohne DOM, ohne Spielzustand). */
import { SOLID, VOR, WA } from './tiles.js';

/** Kann man auf dieses Feld treten, ohne Werkzeug, ohne zu schwimmen und ohne in den Strudel zu geraten? */
export function walkable(w, x, y) {
  if (x < 0 || y < 0 || x >= w.w || y >= w.h) return false;
  const t = w.t[y * w.w + x];
  return t !== WA && t !== VOR && !SOLID.has(t);
}

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/**
 * Breitensuche ab Feld (x, y) bis `goal(x, y)` zutrifft. Liefert die Felder ohne das erste, sonst null.
 * @param {(x:number, y:number)=>boolean} goal @param {(x:number, y:number)=>boolean} free
 */
export function route(x, y, goal, free, max = 30) {
  const from = new Map([[x + ',' + y, null]]);
  let ring = [[x, y]];
  for (let n = 0; n <= max && ring.length; n++) {
    const next = [];
    for (const c of ring) {
      if (goal(c[0], c[1])) {
        const out = [];
        for (let k = c; from.get(k.join()); k = from.get(k.join())) out.unshift(k);
        return out;
      }
      for (const [a, b] of DIRS) {
        const k = [c[0] + a, c[1] + b];
        if (from.has(k.join()) || !free(k[0], k[1])) continue;
        from.set(k.join(), c);
        next.push(k);
      }
    }
    ring = next;
  }
  return null;
}

/** Gespeicherter Ort `p` (Felder); liegt er im Wasser oder in einer Wand, das nächste feste Feld. */
export function landSpot(w, p) {
  const x = Math.floor(p.x),
    y = Math.floor(p.y),
    t = w.t[y * w.w + x];
  if (t !== WA && !SOLID.has(t)) return p;
  const way = route(
    x,
    y,
    (a, b) => walkable(w, a, b),
    (a, b) => a >= 0 && b >= 0 && a < w.w && b < w.h,
    40,
  );
  const at = way && way[way.length - 1];
  return at ? { x: at[0] + 0.5, y: at[1] + 0.5 } : w.start;
}
