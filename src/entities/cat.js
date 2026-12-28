/**
 * Säbelzahnkatze im eigenen Revier (Kapitel 1, `game/lair.js`): holt Lio ein, duckt sich und springt dorthin, wo er gleich
 * wäre. Wer rollt oder einen Fels dazwischen bringt, gewinnt Zeit. `e.home`: Sie bleibt an der Grenze ihres Reviers stehen.
 */
import { noise, sfx, tone } from '../audio/audio.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from './combat.js';
import { move } from './physics.js';

const NEAR = 74,
  CROUCH = 0.58,
  LEAP = 262,
  LEAP_T = 0.42;

export function catAI(e, dt, { dist, ang }) {
  const P = game.P;
  e.cool -= dt;
  if (e.home) return void (e.st = 'idle');
  if (e.st === 'wind') {
    if (e.tt > 0) return;
    e.st = 'lunge';
    e.tt = LEAP_T;
    sfx.wind();
    noise(0.3, 0.08, 500);
    return;
  }
  if (e.st === 'lunge') {
    const r = move(e, Math.cos(e.dir) * LEAP * dt, 0),
      q = move(e, 0, Math.sin(e.dir) * LEAP * dt),
      wall = r.hitX || q.hitY;
    if (Math.random() < 0.6) burst(e.x, e.y + 7, '#d8bc80', 1, 26, 0.4, 2);
    if (e.tt > 0 && !wall) return;
    e.st = 'rest';
    e.tt = wall ? 1.7 : 1;
    if (wall) {
      game.shake = Math.max(game.shake, 0.2);
      floatTxt(e.x, e.y - 24, 'Benommen', '#ffe680');
      sfx.door();
    }
    return;
  }
  if (e.st === 'rest') {
    if (e.tt <= 0) ((e.st = 'idle'), (e.cool = 0.5 + Math.random() * 0.5));
    return;
  }
  // weit zurück: Sie holt auf, damit man sie immer im Nacken hat
  const v = e.sp * (dist > 150 ? 1.5 : 1) * dt,
    side = e.side > 0 ? (e.turn ||= 1) * 1.2 : 0,
    r = move(e, Math.cos(ang + side) * v, 0),
    q = move(e, 0, Math.sin(ang + side) * v);
  e.side = Math.max(0, (e.side || 0) - dt);
  if ((r.hitX || q.hitY) && !e.side) ((e.side = 0.45), (e.turn = -(e.turn || 1)));
  if (e.cool > 0 || dist > NEAR) return;
  e.st = 'wind';
  e.tt = CROUCH;
  const lead = 0.3;
  e.dir = Math.atan2(P.y + (P.vy || 0) * lead - e.y, P.x + (P.vx || 0) * lead - e.x);
  tone(95, 0.5, 'sawtooth', 0.045, 45);
}
