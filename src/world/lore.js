/**
 * Der brennende Stollen (Kapitel 4, `game/lore.js`): drei Gleise nebeneinander, von links nach rechts. Ein Abschnitt ist
 * vier Felder lang. Jedes Ereignis nennt je Gleis ein Zeichen.
 */
import { DW, FO } from './tiles.js';
import { PAL, mkWorld } from './world.js';

export const SEG = 4;
/** Mitte der drei Gleise (Felder). */
export const LANES = [4.6, 6.9, 9.2];
/** # Fels · f Feuer (Dampf löscht es) · = Balken (ducken) · m Verschütteter · _ Gleis fehlt · . frei */
export const TRACK = [
  [8, '#..'],
  [12, '.##'],
  [16, '#f#'],
  [20, '==='],
  [24, 'm#.'],
  [26, '#..'],
  [30, 'f.f'],
  [34, '#=='],
  [38, '.#m'],
  [40, '..#'],
  [44, '#f#'],
  [48, '==='],
  [53, '__.'],
  [57, '_._'],
  [61, '.__'],
  [65, 'f#_'],
  [69, '==='],
  [73, '#m#'],
  [75, 'f#f'],
  [79, '#f#'],
  [83, '==='],
];
export const LORE_END = 90;
/** Halte: Abschnitte, an denen es nach einem Unfall weitergeht. */
export const STOPS = [2, 22, 42, 50, 67];
/** Ab hier spannt sich die Holzbrücke über den Schacht. */
export const BRIDGE = [51, 64];

export function genLore() {
  const W = (LORE_END + 6) * SEG,
    H = 13,
    w = mkWorld('lore', W, H, FO);
  w.inside = 'lore';
  w.pal = {
    ...PAL.mine,
    f1: '#4a3c34',
    f2: '#453830',
    w: '#2c221e',
    wt: '#6a5244',
    dark: 0.62,
    name: 'Der brennende Stollen',
  };
  w.name = 'Der brennende Stollen';
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) if (y < 3 || y > 10 || x < 2) w.t[y * W + x] = DW;
  w.start = { x: STOPS[0] * SEG, y: LANES[1] };
  w.ent = [];
  w.doors = [];
  w.acts = {};
  return w;
}
