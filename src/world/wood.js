/**
 * Der Waldpfad zum Moostempel (Kapitel 0, `game/wood.js`): ein geschwungener Weg von rechts unten nach links oben durch
 * alten Wald, so wie Lio draußen zum Tempel läuft.
 * Der Weg ist eine glatte Kurve (`PTS`) durch die Biegungen `WAY`; Ort auf dem Weg = Strecke `s` in Pixeln. Reh, Ereignisse,
 * Staubschwaden und Bild (`render/forest.js`) richten sich alle danach.
 */
import { TS } from '../core/config.js';
import { DG, LM } from './tiles.js';
import { mkWorld } from './world.js';

export const WOOD_W = 98,
  WOOD_H = 37;
/** Biegungen (Felder). */
export const WAY = [
  [93, 25.0],
  [85, 24.52],
  [76, 19.53],
  [66, 17.63],
  [57, 21.64],
  [47, 21.54],
  [38, 15.75],
  [29, 13.96],
  [20, 16.57],
  [8, 13.05],
];
/** Kurvenpunkte alle paar Pixel: x, y (Pixel) und Strecke s. */
export const PTS = (() => {
  const o = [];
  const P = (i) => WAY[Math.max(0, Math.min(WAY.length - 1, i))];
  for (let i = 0; i < WAY.length - 1; i++)
    for (let n = 0; n < 40; n++) {
      const t = n / 40,
        [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)],
        f = (k) =>
          0.5 *
          (2 * b[k] +
            (c[k] - a[k]) * t +
            (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
            (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      o.push({ x: f(0) * TS, y: f(1) * TS, s: 0 });
    }
  const e = WAY[WAY.length - 1];
  o.push({ x: e[0] * TS, y: e[1] * TS, s: 0 });
  for (let i = 1; i < o.length; i++)
    o[i].s = o[i - 1].s + Math.hypot(o[i].x - o[i - 1].x, o[i].y - o[i - 1].y);
  return o;
})();
export const LONG = PTS[PTS.length - 1].s;

/** Punkt des Wegs bei Strecke `s`: x, y und Richtung (Einheitsvektor), alles in Pixeln. */
export function onWay(s) {
  let a = 0,
    b = PTS.length - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (PTS[m].s <= s) a = m;
    else b = m;
  }
  const p = PTS[a],
    q = PTS[b],
    l = q.s - p.s || 1,
    k = Math.max(0, Math.min(1, (s - p.s) / l));
  return {
    x: p.x + (q.x - p.x) * k,
    y: p.y + (q.y - p.y) * k,
    dx: (q.x - p.x) / l,
    dy: (q.y - p.y) / l,
  };
}

/** Nächster Punkt des Wegs zu (x, y) in Pixeln: Strecke `s`, Abstand `d` und Seite (`up`: oberhalb). */
export function nearWay(x, y) {
  let best = PTS[0],
    bd = 1e9;
  for (const p of PTS) {
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bd) ((bd = d), (best = p));
  }
  return { s: best.s, d: Math.sqrt(bd), up: y < best.y };
}
const sAt = (x) => PTS.find((p) => p.x <= x * TS).s;

/** Staubschwaden quer über den Weg: nur rollend kommt man durch. */
export const BANDS = [sAt(78), sAt(35)];
/** Halbe Breite eines Schwadens (Pixel). */
export const BAND_R = 13;
/** Ereignisse nach Strecke: erster Grauling vor Lio, zweiter hinter ihm, alte Eiche, Lichtung. */
export const FIRST = sAt(71),
  SECOND = sAt(62),
  TURN = sAt(52),
  GLADE_S = sAt(20);
export const OAK = { x: 49.5, y: 19.02 };
export const GLADE = { x: 20, y: 16.57 };
export const WOOD_START = { x: 93, y: 25.0 };
export const WOOD_END = { x: 8, y: 13.05 };
/** Lichtungen: Mitte und Halbmesser (Felder). */
export const OPEN = [
  [50, 21.27, 4.4],
  [20, 16.57, 5.4],
];
/** Begehbar bis zu diesem Abstand vom Weg (Felder). */
export const SIDE = 2.7;
export const isOpen = (x, y) =>
  nearWay(x, y).d < SIDE * TS ||
  OPEN.some(([a, b, r]) => Math.hypot(x - a * TS, y - b * TS) < r * TS);

export function genWood() {
  const w = mkWorld('wood', WOOD_W, WOOD_H, DG);
  w.inside = 'wood';
  w.pal = null;
  w.name = 'Der Waldpfad';
  for (let y = 0; y < WOOD_H; y++)
    for (let x = 0; x < WOOD_W; x++)
      if (!isOpen((x + 0.5) * TS, (y + 0.5) * TS)) w.t[y * WOOD_W + x] = LM;
  // Stamm der Eiche
  for (const a of [-1, 0, 1]) w.t[Math.floor(OAK.y - 0.6) * WOOD_W + Math.floor(OAK.x) + a] = LM;
  w.start = WOOD_START;
  w.ent = [];
  w.doors = [];
  w.acts = {};
  return w;
}
