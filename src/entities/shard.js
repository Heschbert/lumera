/**
 * Lichtsplitter (Kapitel 7): ein Stück der Leere, das jedes Licht fressen will, zuerst das von Lios Amulett. Im Flug ist
 * er unzerstörbar. Trifft er auf eine Wand oder einen Pfeiler, bleibt er stecken: Dann ist er offen. Wer ihn mit dem
 * Schwebegurt rammt, bricht ihn ebenfalls auf.
 */
import { noise, sfx, tone } from '../audio/audio.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from './combat.js';
import { move } from './physics.js';

const STUCK = 2.6,
  DASH = 270;
export const stuck = (e) => e.stuck > 0;

export function shardWard(e, src) {
  if (stuck(e) || src === 'bomb') return false;
  if (src === 'grav') {
    e.stuck = STUCK;
    e.st = 'idle';
    floatTxt(e.x, e.y - 20, 'Aufgebrochen!', '#ffe680');
    return false;
  }
  burst(e.x, e.y, '#c8b8ff', 8, 70, 0.3, 2);
  tone(1200, 0.08, 'triangle', 0.03, -300);
  if (game.tm - (e.said ?? -9) > 2.5) {
    e.said = game.tm;
    floatTxt(e.x, e.y - 20, 'Er zersplittert nur an Stein', '#d8d0ff');
  }
  e.inv = 0.2;
  return true;
}

export function shardAI(e, dt, { dist, ang }) {
  e.cool -= dt;
  if (e.stuck > 0) {
    e.stuck -= dt;
    if (e.stuck <= 0) e.cool = 1.2;
    return;
  }
  if (e.st === 'wind') {
    e.spin = (e.spin || 0) + dt * 22;
    if (e.tt > 0) return;
    e.st = 'lunge';
    e.tt = 0.95;
    e.dir = e.la;
    sfx.wind();
    return;
  }
  if (e.st === 'lunge') {
    const r = move(e, Math.cos(e.dir) * DASH * dt, Math.sin(e.dir) * DASH * dt);
    if (Math.random() < 0.8) burst(e.x, e.y, '#b9a4ff', 1, 20, 0.4, 2);
    if (r.hitX || r.hitY) {
      e.stuck = STUCK;
      e.st = 'idle';
      game.shake = Math.max(game.shake, 0.18);
      noise(0.25, 0.08, 1400);
      burst(e.x, e.y, '#e8e0ff', 20, 110, 0.5, 2.4);
    } else if (e.tt <= 0) ((e.st = 'idle'), (e.cool = 1.2));
    return;
  }
  // er kreist um das Licht und wartet
  if (dist > 220) return;
  e.turn ||= Math.random() < 0.5 ? 1 : -1;
  const pull = Math.max(-1, Math.min(1, (dist - 70) / 26)),
    side = e.turn * (1 - Math.abs(pull) * 0.5),
    a = move(e, (Math.cos(ang) * pull - Math.sin(ang) * side) * e.sp * dt, 0),
    b = move(e, 0, (Math.sin(ang) * pull + Math.cos(ang) * side) * e.sp * dt);
  if (a.hitX || b.hitY) e.turn *= -1;
  if (e.cool > 0 || dist > 120) return;
  e.st = 'wind';
  e.tt = 0.7;
  e.la = ang;
  tone(300, 0.6, 'sine', 0.04, 500);
}
