/**
 * Die Katakomben (Kapitel 2, `game/cata.js`): von der Luke hinter der Arena bis unter das Tempelarchiv. Erst schleicht
 * Lio an den Wachen vorbei, dann bricht der Bronzekoloss durch die Wand. Ein Zeichen sind zwei Felder.
 */
import { DW, FO } from './tiles.js';
import { PAL, mkWorld } from './world.js';

const CELL = 2;
/** # Mauer · S Start · v Lichtschacht · c Käfig · B hier bricht der Koloss durch · W Winde · G Gitter · E Treppe */
export const VAULT = [
  '############################################################',
  '######################################c....############..c##',
  '######..####..####..####......#######......####...#####..###',
  '######..####..####..####.v....#######.##...#####..##......##',
  '##....................#B...........##.##........#...v..#.G.#',
  '##S.......#.....#.........##.........v......#..v..#....W.GE#',
  '##.....................##......##.....##.........##....#.G.#',
  '#########..####..####..#......#######.##...###..############',
  '#########..####..####..#......#######......####..c##########',
  '############################################################',
];
const spots = (c) => {
  const o = [];
  VAULT.forEach((r, y) =>
    [...r].forEach((q, x) => q === c && o.push({ x: (x + 0.5) * CELL, y: (y + 0.5) * CELL })),
  );
  return o.sort((a, b) => a.x - b.x);
};
export const VAULT_START = spots('S')[0];
export const SHAFTS = spots('v');
export const CELLS = spots('c');
export const BREACH = spots('B')[0];
export const WINCH = spots('W')[0];
export const BARS = spots('G');
export const STAIRS = spots('E')[0];
/** Wachen: Weg hin und zurück (Felder), Tempo folgt in game/cata.js. */
export const WATCH = [
  { a: [13, 9.4], b: [23, 9.4] },
  { a: [35, 12.2], b: [25, 12.2] },
  { a: [35, 9.4], b: [43, 9.4] },
];

export function genVault() {
  const W = VAULT[0].length * CELL,
    H = VAULT.length * CELL,
    w = mkWorld('cata', W, H, FO);
  w.inside = 'cata';
  w.pal = {
    ...PAL.labyr,
    f1: '#8f8168',
    f2: '#877a62',
    w: '#4e412d',
    wt: '#b8a274',
    dark: 0.8,
    name: 'Die Katakomben',
  };
  w.name = 'Die Katakomben';
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = VAULT[Math.floor(y / CELL)][Math.floor(x / CELL)];
      if (c === '#' || c === 'G') w.t[y * W + x] = DW;
    }
  w.start = VAULT_START;
  w.ent = [];
  w.doors = [];
  w.acts = {};
  return w;
}
