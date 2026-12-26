/**
 * Die Flutkammer der Nebelgrotte (Räume 3,2 und 4,2 als eine Halle, 28 × 9 Felder innen): In der Mitte liegt ein
 * Becken. Erst ist es trocken, dann steigt die Flut, und zwei Laternenboote schwimmen auf. Hängen beide an den Ketten
 * des Siels, läuft das Wasser ab. Ablauf in `game/tide.js`, die Regel der Boote ist die des Sturmhorns (`kits.js`).
 */
import { RH, RW } from '../core/config.js';

export const HALL = '3,2';
/** Das Becken: 13 × 9 Felder, Ecke in Kacheln der Welt. */
export const BASIN = { ox: 3 * RW + 9, oy: 2 * RH + 1, w: 13, h: 9 };
export const BASIN_MAP = [
  'wwwwwwDowwwww',
  'wwwwowwwwowww',
  'owwwwwwwwwwww',
  'wwwwwwwwwwwww',
  'wwwwwwwLwwwww',
  'wwwwwwwwwwwww',
  'wwwwwwwLwwwww',
  'wwwwwwwwwwoww',
  'wwwwwwDw@wwww',
];
