/**
 * Der Schneesturm (Kapitel 1, `game/storm.js`): Krohs Spur vom Lager zur Bärenhöhle, bei Nacht, gegen den Ostwind.
 * Ein Zeichen sind zwei Felder. Felsen und Schneewehen geben Windschatten auf ihrer Westseite.
 */
import { PI, RO, SN } from './tiles.js';
import { mkWorld } from './world.js';

const CELL = 2;
/** # Fels · T Tannen · S Start · G Höhle · f kalte Feuerstelle · F die drei Feuer am Schluss · s Spur · k Krohs Speer */
export const TRAIL = [
  '################################################',
  '###TTTT####...####TTTTTT#####........###########',
  '##TT..TT##......##TT....TT#....F......##########',
  '#T......TT..f....#T......T.............####G####',
  '#....#...T.....#..T..s.....s...............s.###',
  '#..s......s...s.......#......f.......F.......###',
  '#S....s...#........s.......#......s..........###',
  '#...#....TT....#..TT......TT..s.......F.....####',
  '##.....TTTT.k....TTTT....TTTT....#.....#.#######',
  '####TTTT##TT...TTT##TTTTTT##TTT....T############',
  '##########TTTTTT####TTTT######TTTTTTT###########',
  '################################################',
];
const spots = (c) => {
  const o = [];
  TRAIL.forEach((r, y) =>
    [...r].forEach((q, x) => q === c && o.push({ x: (x + 0.5) * CELL, y: (y + 0.5) * CELL })),
  );
  return o;
};
export const HEARTHS = spots('f').sort((a, b) => a.x - b.x);
export const LAST_FIRES = spots('F').sort((a, b) => a.x - b.x);
export const PRINTS = spots('s').sort((a, b) => a.x - b.x);
export const SPEAR = spots('k')[0];
export const CAVE = spots('G')[0];
export const TRAIL_START = spots('S')[0];
/** Ab hier (Feld x) wartet das Rudel. */
export const PACK_X = LAST_FIRES[0].x - 9;

export function genStorm() {
  const W = TRAIL[0].length * CELL,
    H = TRAIL.length * CELL,
    w = mkWorld('storm', W, H, SN);
  w.inside = 'storm';
  w.pal = null;
  w.name = 'Der Schneesturm';
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = TRAIL[Math.floor(y / CELL)][Math.floor(x / CELL)];
      if (c === '#') w.t[y * W + x] = RO;
      if (c === 'T' && (x + y) % 2 === 0) w.t[y * W + x] = PI;
    }
  w.start = TRAIL_START;
  w.ent = [];
  w.doors = [];
  w.acts = {};
  return w;
}

/** Steht (x, y) im Windschatten? Ein Fels, Baum oder die Karte selbst innerhalb von drei Feldern im Osten. */
export function sheltered(w, x, y) {
  for (let d = 1; d <= 3; d++) {
    const t = w.t[Math.floor(y) * w.w + Math.floor(x) + d];
    if (t === RO || t === PI) return true;
  }
  return false;
}
