/**
 * Der Waldpfad zum Moostempel (Kapitel 0, `game/wood.js`): ein gewundener Weg von West nach Ost durch dichten Wald.
 * Der Weg ist eine Linie aus Punkten (Felder), ringsum freigeschnitten; das Reh läuft genau auf ihr.
 */
import { DG, PA, TR } from './tiles.js';
import { mkWorld } from './world.js';

export const WOOD_W = 94,
  WOOD_H = 26;
/** Der Weg: Biegungen von Start bis Tempellichtung. */
export const WAY = [
  [5, 14],
  [14, 14],
  [22, 8],
  [32, 8],
  [40, 16],
  [50, 17],
  [59, 10],
  [68, 9],
  [77, 14],
  [88, 14],
];
export const WOOD_START = { x: 5, y: 14 };
/** Unter der alten Eiche kippt der Wald. */
export const OAK = { x: 45, y: 11.6 };
export const TURN_X = 43;
/** Lichtung vor dem Tempel: Hier bleibt das Reh stehen. */
export const GLADE = { x: 77, y: 14 };
export const WOOD_END = { x: 88, y: 14 };
/** Lichtungen: Mitte und Halbmesser. */
const OPEN = [
  [45, 16, 4.6],
  [77, 14, 6],
  [88, 14, 3],
];

/** Abstand eines Punkts zum Weg (Felder). */
export function offWay(x, y) {
  let best = 99;
  for (let i = 1; i < WAY.length; i++) {
    const [ax, ay] = WAY[i - 1],
      [bx, by] = WAY[i],
      dx = bx - ax,
      dy = by - ay,
      k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - ax - dx * k, y - ay - dy * k));
  }
  return best;
}

export function genWood() {
  const w = mkWorld('wood', WOOD_W, WOOD_H, DG);
  w.inside = 'wood';
  w.pal = null;
  w.name = 'Der Waldpfad';
  for (let y = 0; y < WOOD_H; y++)
    for (let x = 0; x < WOOD_W; x++) {
      const i = y * WOOD_W + x,
        d = offWay(x + 0.5, y + 0.5),
        free = OPEN.some(([a, b, r]) => Math.hypot(x + 0.5 - a, y + 0.5 - b) < r);
      if (d > 2.5 && !free) w.t[i] = TR;
      else if (d < 1) w.t[i] = w.g[i] = PA;
    }
  w.start = WOOD_START;
  w.ent = [];
  w.doors = [];
  w.acts = {};
  return w;
}
