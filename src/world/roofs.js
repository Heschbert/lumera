/**
 * Über die Dächer von Volthafen (Kapitel 5, `game/roofs.js`): von unten nach oben, vom Fernmeldeamt zum Kraftwerk.
 * Ein Zeichen sind zwei Felder.
 */
import { DW, FO, PIT } from './tiles.js';
import { PAL, mkWorld } from './world.js';

export const CELL = 2;
/** . Dach · # Schornstein · = Steg · a–c Fensterputzer-Gondel (Magnet) · L Leuchtreklame · p jemand im Dunkeln · S E */
export const CHART = [
  '                ',
  '     ......     ',
  '     ..E...     ',
  '     ..L...     ',
  '       =        ',
  '       =        ',
  '  .......#...   ',
  '  p#...L.....   ',
  '  ..........#   ',
  '         c      ',
  '         c      ',
  '         c      ',
  '        .....   ',
  ' ...====..L..   ',
  ' .p.    ...#.   ',
  ' ...    .....   ',
  '         =      ',
  '         =      ',
  '    ........    ',
  '    .L....#.    ',
  '    ......##    ',
  '      b         ',
  '      b         ',
  '      b         ',
  '   .......      ',
  '   ..#..L.====..',
  '   .......    p.',
  '   .......    ..',
  '     =          ',
  '     =          ',
  '  ........      ',
  '  .L...#..      ',
  '  ..#.....      ',
  '       a        ',
  '       a        ',
  '   .........    ',
  '   ..#...L..    ',
  '   .....S...    ',
  '                ',
  '                ',
];
const spots = (c) => {
  const o = [];
  CHART.forEach((r, y) =>
    [...r].forEach((q, x) => q === c && o.push({ x: (x + 0.5) * CELL, y: (y + 0.5) * CELL })),
  );
  return o.sort((a, b) => b.y - a.y);
};
export const ROOF_START = spots('S')[0];
export const ROOF_END = spots('E')[0];
export const SIGNS = spots('L');
export const LOST = spots('p');
/** Gondeln: unterstes Feld (dort steht der Haken) und alle Felder. */
export const LIFTS = ['a', 'b', 'c'].map((c) => {
  const all = spots(c);
  return { c, x: all[0].x, y: all[0].y, all };
});

export function genRoofs() {
  const W = CHART[0].length * CELL,
    H = CHART.length * CELL,
    w = mkWorld('roofs', W, H, FO);
  w.inside = 'roofs';
  w.pal = { ...PAL.plant, name: 'Über den Dächern' };
  w.name = 'Über den Dächern';
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = CHART[Math.floor(y / CELL)][Math.floor(x / CELL)];
      if (c === ' ' || 'abc'.includes(c)) w.t[y * W + x] = PIT;
      if (c === '#') w.t[y * W + x] = DW;
    }
  w.start = ROOF_START;
  w.ent = [];
  w.doors = [];
  w.acts = {};
  return w;
}
