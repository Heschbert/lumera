/**
 * Die gesperrte U-Bahn (Kapitel 6, `game/tube.js`): von links nach rechts unter dem Bauzaun hindurch bis unter den
 * Fernsehturm. Ein Zeichen sind zwei Felder.
 */
import { DW, FO } from './tiles.js';
import { PAL, mkWorld } from './world.js';

export const CELL = 2;
/** # Wand · r Gleis (quer, hier fahren Züge) · z jemand schläft · S Start · E Ausgang */
export const TUNNEL = [
  '################################################################',
  '#.........rr........z.rr......##rr..........rr.....#z.rr.......#',
  '#...#..#..rr..#.......rr...#....rr...#....#.rr...#....rr..#....#',
  '#.........rr......#...rr...#....rr..........rr...#....rr.......#',
  '#.S.......rr..#.......rr...###..rr..#...#...rr........rr....E..#',
  '#.........rr......#...rr...#....rr..........rr...#....rr.......#',
  '#...#..#..rr..#.......rr...#....rr...#....#.rr...#....rr..#....#',
  '#.........rr..........rr......##rr.....z....rr...#....rr.......#',
  '################################################################',
];
const spots = (c) => {
  const o = [];
  TUNNEL.forEach((r, y) =>
    [...r].forEach((q, x) => q === c && o.push({ x: (x + 0.5) * CELL, y: (y + 0.5) * CELL })),
  );
  return o.sort((a, b) => a.x - b.x);
};
export const TUBE_START = spots('S')[0];
export const TUBE_END = spots('E')[0];
export const SLEEPERS = spots('z');
/** Mitte der Gleise (Felder). */
export const TRACKS = [10, 22, 32, 44, 54].map((x) => (x + 1) * CELL);
/** Hier schlägt der Alarm an. */
export const ALARM_X = 35.5 * CELL;
/** Drohnen: Mitte, Ausschlag und Tempo ihrer Runde (Felder). */
export const PATROL = [
  { x: 14, y: 9, rx: 5, ry: 5.4, v: 0.7 },
  { x: 33, y: 5.5, rx: 7, ry: 2.6, v: 0.8 },
  { x: 33, y: 12.5, rx: 7, ry: 2.6, v: -0.8 },
  { x: 50, y: 9, rx: 3.4, ry: 5.6, v: 0.75 },
  { x: 59.5, y: 9, rx: 2.4, ry: 5.6, v: -0.9 },
];

export function genTube() {
  const W = TUNNEL[0].length * CELL,
    H = TUNNEL.length * CELL,
    w = mkWorld('tube', W, H, FO);
  w.inside = 'tube';
  w.pal = { ...PAL.tv, dark: 0.5, name: 'Linie 7, gesperrt' };
  w.name = 'Linie 7, gesperrt';
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (TUNNEL[Math.floor(y / CELL)][Math.floor(x / CELL)] === '#') w.t[y * W + x] = DW;
  w.start = TUBE_START;
  w.ent = [];
  w.doors = [];
  w.acts = {};
  return w;
}
