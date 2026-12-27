/**
 * Wer spricht, ist auch zu sehen: Die Gefährten der Geschichte (Talia, Maren, Ida, Kira …) laufen nicht mit und stehen
 * oft nirgends in der Welt. Beginnt eine Dialogseite mit einem von ihnen, tritt er neben Lio und bleibt bis zum Ende
 * des Gesprächs. Läuft jedes Bild aus `update.js`; gespeichert wird nichts.
 */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { dlg, speaking } from '../ui/dialog.js';
import { walkable } from '../world/path.js';
import { fadeActor } from './beat.js';
import { visibleNpcs } from './story.js';

const LOOK = {
  Talia: { id: 'talia0', col: '#a83a2a', hair: '#2a1c12' },
  Maren: { id: 'marena', col: '#2a5a7a', hair: '#c08a3a' },
  Jonte: { id: 'jonte', col: '#4a5a6a', hair: '#2a1a10' },
  Varga: { id: 'varga', col: '#6a6a74', hair: '#d8d8d8' },
  Ida: { id: 'ida', col: '#4a4a8a', hair: '#e8d8a0' },
  Kira: { id: 'kira', col: '#2a2a3a', hair: '#e83a9a' },
};
/** So nah gilt jemand als anwesend (Felder). */
const HERE = 9;
/** Plätze neben Lio, der erste freie gewinnt. */
const SPOTS = [
  [1.5, 0],
  [-1.5, 0],
  [1.4, 0.9],
  [-1.4, 0.9],
  [1.4, -0.9],
  [-1.4, -0.9],
  [0, 1.4],
  [0, -1.4],
];

/** Freier Platz neben (x, y) in der Welt `w`, ohne jemanden zu verdecken. */
export function guestSpot(w, x, y, others = []) {
  for (const [a, b] of SPOTS) {
    const gx = x + a,
      gy = y + b;
    if (!walkable(w, Math.floor(gx), Math.floor(gy))) continue;
    if (others.some((o) => Math.hypot(o.x - gx, o.y - gy) < 1)) continue;
    return { x: gx, y: gy };
  }
  return null;
}

export function guestTick() {
  const w = game.world;
  if (!w?.npcs) return;
  if (!dlg) {
    // Gespräch vorbei: Die Gäste gehen wieder
    for (const n of w.npcs) if (n.visit === 1 && (n.visit = 2)) fadeActor(n, 0, 0.7);
    return;
  }
  const look = LOOK[dlg.pages[dlg.i]?.who];
  if (!look || game.sail || game.heroHide) return;
  const x = game.P.x / TS,
    y = game.P.y / TS,
    all = visibleNpcs();
  // Szene mit eigenem Blickziel: nur, wenn Lio selbst darin zu sehen ist
  const f = game.camFocus || game.stageFocus;
  if (f && (Math.abs(f.x / TS - x) > 9 || Math.abs(f.y / TS - y) > 4)) return;
  if (all.some((n) => speaking(n) && n.visit !== 2 && Math.hypot(n.x - x, n.y - y) < HERE)) return;
  const at = guestSpot(w, x, y, all);
  if (!at) return;
  const n = { ...look, ...at, name: dlg.pages[dlg.i].who, visit: 1, alpha: 0.01 };
  w.npcs.push(n);
  fadeActor(n, 1, 0.35);
}
