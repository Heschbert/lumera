/**
 * Nebelgänger (Kapitel 3): die, die das Graue Meer behalten hat. Er geht im eigenen Nebel, und durch den Nebel
 * schlägt jeder Hieb ins Leere. Zwei Antworten: warten, bis er zum Schlag aus dem Nebel tritt, oder ihn mit dem
 * Sturmhorn freiblasen (`bare` Sekunden ohne Nebel).
 */
import { sfx, tone } from '../audio/audio.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from './combat.js';
import { move } from './physics.js';

export const BARE = 5;
const RING = 54,
  SEE = 150;

/** Steht er gerade im Nebel? */
export const veiled = (e) => !(e.bare > 0) && e.hp > 0 && e.st === 'idle';

/** Treffer (aus `hitEnemy`): wahr, wenn der Hieb nur Nebel trifft. */
export function mistWard(e, src) {
  if (src === 'horn') {
    if (!(e.bare > 0)) {
      burst(e.x, e.y, 'rgba(190,196,208,.8)', 34, 110, 0.9, 4);
      floatTxt(e.x, e.y - 18, 'Freigeblasen!', '#ffe680');
    }
    e.bare = BARE;
    e.st = 'idle';
    e.cool = 1.6;
    return false;
  }
  if (!veiled(e)) return false;
  burst(e.x, e.y, 'rgba(180,186,200,.6)', 7, 40, 0.5, 3);
  if (game.tm - (e.said ?? -9) > 2.5) {
    e.said = game.tm;
    floatTxt(e.x, e.y - 18, 'Nur Nebel …', '#c0c6d4');
    tone(150, 0.12, 'sine', 0.03);
  }
  e.inv = 0.2;
  return true;
}

export function mistAI(e, dt, { dist, ang }) {
  e.cool -= dt;
  if (e.bare > 0) e.bare -= dt;
  if (e.st === 'wind') {
    if (e.tt > 0) return;
    e.st = 'lunge';
    e.tt = 0.36;
    e.dir = e.la;
    sfx.wind();
    return;
  }
  if (e.st === 'lunge') {
    const v = 185 * dt,
      r = move(e, Math.cos(e.dir) * v, Math.sin(e.dir) * v);
    if (Math.random() < 0.6) burst(e.x, e.y + 4, 'rgba(180,186,200,.6)', 1, 20, 0.5, 3);
    if (e.tt > 0 && !r.hitX && !r.hitY) return;
    // ausgepumpt, ohne Nebel: jetzt zuschlagen
    e.st = 'rest';
    e.tt = 1.7;
    return;
  }
  if (e.st === 'rest') {
    if (e.tt > 0) return;
    e.st = 'idle';
    e.cool = 1.8 + Math.random() * 1.2;
    if (!(e.bare > 0)) burst(e.x, e.y, 'rgba(180,186,200,.6)', 16, 40, 0.8, 4);
    return;
  }
  e.st = 'idle';
  if (dist > SEE) {
    if (e.tt <= 0) {
      e.tt = 2 + Math.random() * 2;
      const far = Math.hypot(e.sx - e.x, e.sy - e.y) > 70;
      e.dir = far ? Math.atan2(e.sy - e.y, e.sx - e.x) : Math.random() * 6.28;
    }
    move(e, Math.cos(e.dir) * 12 * dt, Math.sin(e.dir) * 12 * dt);
    return;
  }
  // er umkreist Lio und wartet
  e.turn ||= Math.random() < 0.5 ? 1 : -1;
  const pull = Math.max(-1, Math.min(1, (dist - RING) / 24)),
    side = e.turn * (1 - Math.abs(pull)),
    dirX = Math.cos(ang) * pull - Math.sin(ang) * side,
    dirY = Math.sin(ang) * pull + Math.cos(ang) * side;
  const r = move(e, dirX * e.sp * dt, 0),
    q = move(e, 0, dirY * e.sp * dt);
  if (r.hitX || q.hitY) e.turn *= -1;
  if (e.cool > 0 || dist > 92) return;
  e.st = 'wind';
  e.tt = 0.7;
  e.la = ang;
  // Schiffsglocke, dumpf
  tone(220, 0.5, 'sine', 0.05, -20);
  tone(331, 0.4, 'sine', 0.02, -10);
}
