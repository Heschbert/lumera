/**
 * Kleine Bühne für Story-Szenen (Story S1/S2): blendet um, stellt Lio und Gastfiguren auf, versteckt die
 * übrigen Bewohner in der Nähe und räumt danach wieder auf.
 */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { transition } from './flow.js';

/** Aussehen Morrhans als Figur (wie in der Nacht der Leere). */
export const MORRHAN = { id: 'morrhan', name: 'Morrhan', col: '#1d1828', hair: '#0e0b16' };

/**
 * @param {{x:number, y:number, dir?:number, night?:number, keep?:string[], cast?:object[], move?:object}} o
 *   Platz für Lio (Felder), Dunkelheit (`dusk`: Abendlicht), sichtbare Bewohner, Gäste, verschobene Bewohner {id: [x, y]}
 * @param {(end:(next?:()=>void)=>void)=>void} play läuft nach dem Umblenden; `end` räumt auf
 */
export function stage(o, play) {
  transition(() => {
    const w = game.world,
      P = game.P,
      old = { x: P.x, y: P.y, night: game.night },
      keep = o.keep || [],
      moved = [];
    P.x = o.x * TS;
    P.y = o.y * TS;
    P.dir = o.dir ?? 1;
    game.night = o.night || 0;
    game.dusk = o.dusk ? 1 : 0;
    // Blickpunkt: Mitte zwischen Lio und den Gästen
    const all = [
        [o.x, o.y],
        ...(o.cast || []).map((c) => [c.x, c.y]),
        ...Object.values(o.move || {}),
      ],
      ys = all.map((a) => a[1]);
    game.stageFocus = {
      x: (all.reduce((n, a) => n + a[0], 0) / all.length) * TS,
      y: ((Math.min(...ys) + Math.max(...ys)) / 2) * TS,
      low: Math.max(...ys) * TS,
    };
    game.ents = game.ents.filter((e) => e.boss);
    const hid = w.npcs.filter((n) => !n.hidden && !keep.includes(n.id));
    hid.forEach((n) => (n.hidden = 1));
    for (const [id, [x, y]] of Object.entries(o.move || {})) {
      const n = w.npcs.find((m) => m.id === id);
      if (n) (moved.push([n, n.x, n.y]), (n.x = x), (n.y = y));
    }
    const cast = (o.cast || []).map((c) => ({ ...c, guest: 1 }));
    w.npcs.push(...cast);
    const end = (next) =>
      transition(() => {
        w.npcs = w.npcs.filter((n) => !cast.includes(n));
        hid.forEach((n) => delete n.hidden);
        moved.forEach(([n, x, y]) => ((n.x = x), (n.y = y)));
        game.night = old.night;
        game.dusk = 0;
        game.stageFocus = null;
        game.vortexIn = true; // steht Lio im Strudel, soll er nicht gleich reisen
        if (!o.stay) ((P.x = old.x), (P.y = old.y));
        next && setTimeout(next, 350);
      });
    setTimeout(() => play(end), 450);
  });
}
