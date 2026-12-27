/**
 * Grauling (Kapitel 0): ein Stück Vergessen in Gestalt. Er kommt nur näher, solange Lio wegsieht. Sieht Lio ihn an,
 * erstarrt er zu Stein, und nur dann trifft ihn die Klinge. Im Waldpfad (`game/wood.js`) geht er durch Bäume
 * (`e.thru`) oder auf das Reh zu (`e.prey`), im Moostempel folgt er Lio von Raum zu Raum nicht.
 */
import { noise, sfx, tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst, floatTxt, hurtPlayer } from './combat.js';
import { move, wallBetween } from './physics.js';

const VIEW = 210,
  /** Halber Blickwinkel als Kosinus: rund 72 Grad nach jeder Seite. */
  WIDE = 0.3,
  GRAB = 20;
const LOOK = [
  [0, 1],
  [0, -1],
  [-1, 0],
  [1, 0],
];

/** Sieht Lio diese Stelle (Pixel) gerade an? */
export function looksAt(P, x, y, r = VIEW) {
  const dx = x - P.x,
    dy = y - P.y,
    d = Math.hypot(dx, dy),
    [lx, ly] = LOOK[P.dir];
  return d < r && (d < 1 || (dx * lx + dy * ly) / d > WIDE);
}

const sees = (e) =>
  looksAt(game.P, e.x, e.y) && (e.thru || !wallBetween(game.P.x, game.P.y - 2, e.x, e.y, true));

export function grauWard(e, src) {
  if (e.still || src === 'bomb') return false;
  burst(e.x, e.y, '#a4a4b2', 9, 50, 0.6, 2.4);
  if (game.tm - (e.said ?? -9) > 2.5) {
    e.said = game.tm;
    floatTxt(e.x, e.y - 24, 'Nur Staub … sieh ihn an!', '#d8d8e4');
  }
  e.inv = 0.2;
  return true;
}

export function grauAI(e, dt) {
  const P = game.P,
    was = e.still;
  e.still = sees(e);
  e.cool = Math.max(0, (e.cool || 0) - dt);
  if (e.still) {
    if (!was) {
      tone(300, 0.12, 'triangle', 0.035, -140);
      burst(e.x, e.y + 6, '#c8c8d2', 5, 26, 0.5, 1.8);
    }
    e.st = 'idle';
    return;
  }
  const o = e.prey || P,
    dx = o.x - e.x,
    dy = o.y - e.y,
    d = Math.hypot(dx, dy) || 1;
  // Er holt aus: ein Atemzug Zeit, sich umzudrehen
  if (e.st === 'wind') {
    // Im Wald bleibt er dabei dicht hinter Lio: Weglaufen hilft nicht, nur hinsehen
    if (e.thru && d > 12) {
      e.x += (dx / d) * Math.min(d - 12, e.sp * dt);
      e.y += (dy / d) * Math.min(d - 12, e.sp * dt);
    }
    if (e.tt > 0) return;
    e.st = 'idle';
    e.cool = 1.8;
    if (!e.prey && d < GRAB + 8) {
      hurtPlayer(e.dmg, e.x, e.y);
      burst(P.x, P.y, '#9a9aa4', 16, 50, 0.9, 2.4);
      sfx.door();
    }
    return;
  }
  if ((d > 300 && !e.thru) || e.cool > 0) return;
  if (d < GRAB && !e.prey) {
    e.st = 'wind';
    e.tt = 0.7;
    return;
  }
  const v = e.sp * dt;
  if (e.thru) {
    e.x += (dx / d) * v;
    e.y += (dy / d) * v;
  } else {
    move(e, (dx / d) * v, 0);
    move(e, 0, (dy / d) * v);
  }
  // Schritte wie trockenes Laub, lauter, je näher
  e.walk = (e.walk || 0) + v;
  if (e.walk > 15) {
    e.walk = 0;
    e.foot = !e.foot;
    noise(0.09, 0.015 + 0.05 * Math.max(0, 1 - d / (9 * TS)), e.foot ? 1500 : 1100);
  }
}
