/**
 * Das Katzenrevier (Kapitel 1, `game/lair.js`): ein schmales Tal in der Steppe. Am Ende schläft die Säbelzahnkatze auf dem
 * einzigen trockenen Gras weit und breit. Dazwischen stehen drei Inseln aus hohem Gras. Ein Zeichen sind zwei Felder.
 */
import { RO, SA } from './tiles.js';
import { mkWorld } from './world.js';

const CELL = 2;
/** # Fels · T dürrer Baum · S Start · g hohes Gras (Mitte einer Insel) · k Knochen · C die Katze · N ihr Nest mit dem Zunder */
export const VALLEY = [
  '################################',
  '###T#####..####T#..######..#####',
  '##T..###.....###...#.g.....#####',
  '#...........k...........#....###',
  '#.S...k.........k.........C.####',
  '#.....##...#.......g...g...N.###',
  '##...####....k#.............####',
  '###T#####T.####..T##..##..T#####',
  '################################',
];
const spots = (c) =>
  VALLEY.flatMap((r, y) =>
    [...r].flatMap((q, x) => (q === c ? [{ x: (x + 0.5) * CELL, y: (y + 0.5) * CELL }] : [])),
  );
export const LAIR_START = spots('S')[0];
export const CAT = spots('C')[0];
export const NEST = spots('N')[0];
export const BONES = spots('k');
/** Inseln aus hohem Gras: Mitte und Halbachsen in Feldern, von Westen nach Osten. */
export const GRASS = spots('g')
  .sort((a, b) => a.x - b.x)
  .map((g) => ({ ...g, rx: 1.9, ry: 1.35 }));
/** Ab hier (Feld x) hört sie Lio; hier ist auch ihr Revier zu Ende. */
export const EARSHOT = GRASS[0].x - 2.6;
export const EXIT = 5.4;

/** Steht (x, y) in Feldern im hohen Gras? */
export const inGrass = (x, y) =>
  GRASS.some((g) => ((x - g.x) / g.rx) ** 2 + ((y - g.y) / g.ry) ** 2 <= 1);

/** Atem der Katze in Sekunden: Schlaf, Regen (Vorwarnung), Schauen. */
export const NAP = { calm: 2.5, warn: 0.9, look: 1.9 };
/** Auffallen je Sekunde, solange sie schaut (bei 1 springt sie): [steht, läuft], offen und im Gras. */
const OPEN = [0.4, 1.7],
  HIDDEN = [0, 0.35];
export const notice = (moving, grass) => (grass ? HIDDEN : OPEN)[moving ? 1 : 0];

export function genLair() {
  const W = VALLEY[0].length * CELL,
    H = VALLEY.length * CELL,
    w = mkWorld('lair', W, H, SA);
  w.inside = 'lair';
  w.pal = null;
  w.name = 'Das Katzenrevier';
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = VALLEY[Math.floor(y / CELL)][Math.floor(x / CELL)];
      if (c === '#' || c === 'T') w.t[y * W + x] = RO;
    }
  w.start = LAIR_START;
  w.ent = [];
  w.doors = [];
  w.acts = {};
  return w;
}
