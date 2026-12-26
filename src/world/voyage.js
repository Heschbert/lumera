/**
 * Die Fahrt der „Morgenstern“ durch das Graue Meer (Kapitel 3, `game/voyage.js`): Klippen, Strömung, Strudel und die
 * Schiffe der verschollenen Flotte. Ein Zeichen der Karte sind zwei Felder. Der Weg folgt Bricks Satz: Nordnordost
 * durch die Klippen, an der zweiten Felsnase rechts, gegen die Strömung halten.
 */
import { RO, WA } from './tiles.js';
import { mkWorld } from './world.js';

const CELL = 2;
/** # Fels · < Strömung nach Westen · S Start · G Ziel · B Boje · M Schiffbrüchiger · g Geisterschiff · @ Strudel */
export const CHART = [
  '####################################',
  '####################################',
  '####.............########......#####',
  '###..M............######...G....####',
  '###....@....g.....######.........###',
  '###...............#####..........###',
  '####....g..........####....B.....###',
  '####...............#####........####',
  '#####..............######.g....#####',
  '#####.........g.....#####.....######',
  '######......................########',
  '#####.B......<<<<<<<<M<<....########',
  '#####........<<<<<<g<<<<...#########',
  '######.......<<<<<<<<<<<..##########',
  '#######.....########################',
  '######.......#######################',
  '#####..........######.....##########',
  '#####................g.....#########',
  '#####..B................M..#########',
  '######...............#....##########',
  '######....##########################',
  '#####......#########################',
  '####....M....#######################',
  '###...........######################',
  '###....S......######################',
  '###...........######################',
  '####........########################',
  '####################################',
];
const spots = (c) => {
  const out = [];
  CHART.forEach((r, y) =>
    [...r].forEach((q, x) => q === c && out.push({ x: (x + 0.5) * CELL, y: (y + 0.5) * CELL })),
  );
  return out;
};

export const START = spots('S')[0];
export const GOAL = spots('G')[0];
export const BUOYS = spots('B');
export const CASTAWAYS = spots('M');
export const GHOSTS = spots('g');
export const WHIRL = spots('@')[0];
/** Strömung an dieser Stelle (Felder)? */
export const currentAt = (x, y) => CHART[Math.floor(y / CELL)]?.[Math.floor(x / CELL)] === '<';
/** Bricks Worte unterwegs, wenn die „Morgenstern“ dort zum ersten Mal vorbeikommt (Zeichen x0–x1, y). */
export const CALLS = [
  { y: 20, x0: 0, x1: 13, who: 'Brick', t: 'Erste Felsnase. Vorbeifahren.' },
  { y: 18, x0: 15, x1: 26, who: 'Brick', t: 'Das hier steht nicht auf der Karte.' },
  { y: 14, x0: 0, x1: 13, who: 'Brick', t: 'Zweite Felsnase!' },
  { y: 7, x0: 0, x1: 19, who: 'Jonte', t: 'Die Flotte. Kein Licht an Bord.' },
  { y: 12, x0: 14, x1: 24, who: 'Maren', t: 'Strömung! Gegenhalten!' },
  { y: 8, x0: 24, x1: 32, who: 'Maren', t: 'Da vorn. Das Flaggschiff.' },
];

export function genVoyage() {
  const W = CHART[0].length * CELL,
    H = CHART.length * CELL,
    w = mkWorld('voyage', W, H, WA);
  w.pal = { name: 'Das Graue Meer', dark: 0 };
  w.inside = 'voyage';
  w.openSea = 1;
  w.g.fill(WA);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (CHART[Math.floor(y / CELL)][Math.floor(x / CELL)] === '#') w.t[y * W + x] = RO;
  w.start = START;
  w.ent = [];
  w.doors = [];
  w.acts = {};
  return w;
}
