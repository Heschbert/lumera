/** Der Außenbordgang (Kapitel 7, `game/eva.js`): ein Trümmerfeld vor der Station, von links nach rechts. Maße in Feldern. */
import { DW, FO } from './tiles.js';
import { PAL, mkWorld } from './world.js';

export const EVA_W = 172,
  EVA_H = 26;
/** Wrackteile: x, y, Breite, Höhe. */
export const HULLS = [
  [0, 0, 5, 26],
  [20, 0, 5, 9],
  [30, 17, 6, 9],
  [62, 0, 4, 8],
  [64, 18, 5, 8],
  [74, 9, 6, 4],
  [100, 0, 5, 11],
  [104, 19, 5, 7],
  [140, 0, 4, 9],
  [142, 17, 4, 9],
  [150, 10, 5, 4],
  [168, 0, 4, 26],
];
/** Risse der Leere: Sie ziehen alles an. */
export const RIFTS = [
  { x: 47, y: 7 },
  { x: 87, y: 19 },
  { x: 125, y: 8 },
];
/** Rettungskapseln, je eine treibt auf einen Riss zu. */
export const PODS = [
  { x: 49, y: 18 },
  { x: 92, y: 8 },
  { x: 127, y: 19 },
];
export const TANKS = [
  { x: 27, y: 13 },
  { x: 58, y: 20 },
  { x: 83, y: 5 },
  { x: 110, y: 14 },
  { x: 135, y: 20 },
];
/** Bojen: von hier geht es nach einem Rückschlag weiter. */
export const BUOYS = [
  { x: 8, y: 13 },
  { x: 38, y: 13 },
  { x: 70, y: 15 },
  { x: 97, y: 15 },
  { x: 132, y: 13 },
];
export const HATCH_EVA = { x: 165, y: 13 };
/** Trümmer: Mitte, Ausschlag, Tempo, Größe. */
export const DEBRIS = Array.from({ length: 16 }, (_, i) => ({
  x: 26 + i * 8.6 + (i % 3),
  y: 5 + ((i * 7) % 17),
  ax: 2 + (i % 4),
  ay: 3 + ((i * 3) % 6),
  v: (0.35 + (i % 5) * 0.08) * (i % 2 ? 1 : -1),
  r: 6 + (i % 3) * 2.4,
}));

export function genEva() {
  const w = mkWorld('eva', EVA_W, EVA_H, FO);
  w.inside = 'eva';
  w.pal = { ...PAL.reactor, dark: 0.3, name: 'Außenbords' };
  w.name = 'Außenbords';
  for (const [x, y, a, b] of HULLS)
    for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) w.t[j * EVA_W + i] = DW;
  for (let i = 0; i < EVA_W; i++) w.t[i] = w.t[(EVA_H - 1) * EVA_W + i] = DW;
  w.start = BUOYS[0];
  w.ent = [];
  w.doors = [];
  w.acts = {};
  return w;
}
