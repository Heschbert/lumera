/**
 * Kleine Bühne für Story-Szenen (Story S1/S2): blendet um, stellt Lio und Gastfiguren auf, versteckt die
 * übrigen Bewohner in der Nähe und räumt danach wieder auf.
 */
import { RH, RW, TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst } from '../entities/combat.js';
import { ask, say } from '../ui/dialog.js';
import { playScene } from '../audio/audio.js';
import { beat, fadeActor, glide } from './beat.js';
import { clampCam } from './camera.js';
import { transition } from './flow.js';

/** Aussehen Morrhans als Figur (wie in der Nacht der Leere). */
export const MORRHAN = { id: 'morrhan', name: 'Morrhan', col: '#1d1828', hair: '#0e0b16' };

/**
 * @param {{x:number, y:number, dir?:number, night?:number, keep?:string[], cast?:object[], move?:object}} o
 *   Platz für Lio (Felder), Dunkelheit (`dusk`: Abendlicht), sichtbare Bewohner, Gäste, verschobene Bewohner {id: [x, y]}
 *   `song`: Musik der Szene (`playScene`)
 * @param {(end:(next?:()=>void, cut?:boolean)=>void)=>void} play läuft nach dem Umblenden; `end` räumt auf und ruft `next`,
 *   mit `cut` noch im Schwarzen (wenn dort die nächste Szene beginnt)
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
      zoom: Math.max(...all.map((a) => Math.abs(a[0] - o.x))) < 7 ? 1.14 : 1,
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
    if (o.song !== undefined) playScene(o.song);
    clampCam(true);
    const end = (next, cut) =>
      transition(() => {
        playScene(null);
        w.npcs = w.npcs.filter((n) => !cast.includes(n));
        hid.forEach((n) => delete n.hidden);
        moved.forEach(([n, x, y]) => ((n.x = x), (n.y = y)));
        game.night = old.night;
        game.dusk = 0;
        game.stageFocus = null;
        game.vortexIn = true; // steht Lio im Strudel, soll er nicht gleich reisen
        if (!o.stay) ((P.x = old.x), (P.y = old.y));
        clampCam(true);
        if (next && cut) next();
        else if (next) beat(0.4, next);
      }, 1);
    beat(0.6, () => play(end));
  }, 1);
}

/** Aussehen der Figuren in den Szenen nach einem Endgegner (wie in ihrer Zeit). */
const LOOK = {
  kroh: { name: 'Kroh', col: '#3a3030', hair: '#1a1410' },
  pythera: { name: 'Pythera', col: '#f4f0ff', hair: '#2a2236' },
  stahl: { name: 'Baron Stahl', col: '#1a1a24', hair: '#c9c3b5' },
  nora: { name: 'Edda Volt', col: '#2a4a6a', hair: '#1a1010' },
  ida: { name: 'Ida', col: '#4a4a8a', hair: '#e8d8a0' },
  sven: { name: 'Sven', col: '#3a4a3a', hair: '#8a6a3a' },
  kira: { name: 'Kira', col: '#2a2a3a', hair: '#e04a9a' },
  brick: { name: 'Brick', col: '#151515', hair: '#0a0a0a' },
};

/**
 * Bühne im Bossraum: Nach dem Kampf wird kurz umgeblendet, dann stehen Lio und die Figuren der Szene zusammen
 * im Bild (`pose`: kneel, lie; `core`: Schattenkern in der Brust). Plätze in Feldern neben der Raummitte. Die Figuren
 * bleiben, bis Lio den Raum verlässt. Wer dazukommt, blendet auf; wer den Platz wechselt, geht dorthin. Außerhalb eines Dungeons (Tests) läuft die Szene ohne Bühne.
 * @param {object[]} cast @param {(act:(id:string, o:object|null)=>void)=>void} play `act` ändert, holt oder entfernt
 */
export function bossStage(cast, play) {
  const r = game.room,
    w = game.world;
  if (!r || !w.def) return play(() => {});
  const cx = r.x * RW + RW / 2,
    cy = r.y * RH + 3.6;
  w.npcs ||= [];
  let setup = true;
  const act = (id, o) => {
    const n = w.npcs.find((m) => m.guest && m.id === id);
    const at = o && {
      ...(o.x !== undefined && { x: cx + o.x }),
      ...(o.y !== undefined && { y: cy + o.y }),
    };
    if (!o) {
      if (!n) return;
      burst(n.x * TS, n.y * TS, '#e8dcff', 30, 60, 1, 2.5, -20);
      fadeActor(n, 0, 1.2);
    } else if (n) {
      const { alpha } = o;
      Object.assign(n, { ...o, x: n.x, y: n.y, alpha: n.alpha });
      if (at.x !== undefined || at.y !== undefined) glide(n, at.x ?? n.x, at.y ?? n.y);
      if (alpha !== undefined) fadeActor(n, alpha);
    } else {
      const m = { id, ...LOOK[id], x: cx, y: cy, guest: 1, ...o, ...at };
      w.npcs.push(m);
      if (!setup) ((m.alpha = 0.01), fadeActor(m, 1, 0.7));
    }
  };
  transition(() => {
    game.P.x = (cx - 1.5) * TS;
    game.P.y = cy * TS;
    game.P.dir = 3;
    game.shots = [];
    // Die Kulisse an der Nordwand (render/lairs.js) gehört mit ins Bild
    game.stageFocus = {
      x: cx * TS,
      y: cy * TS,
      low: cy * TS,
      head: (r.y * RH - 1.05) * TS,
      zoom: 1,
    };
    cast.forEach((c) => act(c.id, c));
    setup = false;
    playScene('grief');
    beat(0.8, () => play(act));
  }, 1);
}

/** Frage nur, wenn es etwas zu wählen gibt; sonst erzählt eine Zeile, was geschieht. */
export function askIf(tx, opts, cb) {
  if (opts.length > 1) return ask('', tx, opts, cb);
  say(['|' + tx + ' Du findest keine Worte. Dir bleibt nur die Klinge.'], () => cb(0));
}
