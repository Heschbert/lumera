/** Die leere Arena bei Nacht (Kapitel 2, `game/lied.js`): derselbe Bau wie in Aurelia (`arena.js`), an derselben Stelle, ohne Stadt. */
import { ARENA, onSand } from './arena.js';
import { G, LM, SA } from './tiles.js';
import { mkWorld } from './world.js';

/** Wer im Sand liegt (Felder), in dieser Reihenfolge. Der letzte ist ein Kind. */
export const FALLEN = [
  { x: 9, y: 35.3, col: '#8a3a2a', hair: '#3a2210' },
  { x: 18.6, y: 31, col: '#3a5a7a', hair: '#7a5230' },
  { x: 9.8, y: 30.4, col: '#b0503a', hair: '#6b3d1c', kid: 1 },
];
export const SEAT = { x: ARENA.x, y: ARENA.y - ARENA.ry + 1.4 };
export const LIED_START = { x: ARENA.x, y: 40.4 };

export function genLied() {
  const w = mkWorld('lied', 27, 46, G);
  w.inside = 'lied';
  w.pal = null;
  w.name = 'Die leere Arena';
  for (let y = 0; y < w.h; y++)
    for (let x = 0; x < w.w; x++) {
      const gate = x >= ARENA.gx0 && x < ARENA.gx1 && y > ARENA.y && y < ARENA.bars + 1,
        sand = onSand(x + 0.5, y + 0.5) || gate;
      w.g[y * w.w + x] = sand ? SA : G;
      w.t[y * w.w + x] = sand ? SA : LM;
    }
  w.lm = [{ k: 'arena', x: 2, y: 23 }];
  w.start = LIED_START;
  w.ent = [];
  w.doors = [];
  w.acts = {};
  return w;
}
