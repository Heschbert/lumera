/**
 * Schildträger (Kapitel 2): Hinter dem großen Schild ist er von vorn unverwundbar. Er dreht sich langsam, also läuft
 * man um ihn herum, oder man blendet ihn mit dem Bronzespiegel: Dann sinkt der Schild.
 */
import { sfx, tone } from '../audio/audio.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from './combat.js';
import { move } from './physics.js';

const BLIND = 2.8,
  TURN = 1.75;
const turnTo = (a, b, max) => {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + Math.max(-max, Math.min(max, d));
};
/** Ist der Schild unten? */
export const openHoplit = (e) => e.blind > 0 || e.st === 'rest';

export function hoplitWard(e, src, fx, fy) {
  if (src === 'beam') {
    if (!(e.blind > 0)) floatTxt(e.x, e.y - 20, 'Geblendet!', '#ffe680');
    e.blind = BLIND;
    e.st = 'idle';
    return true;
  }
  if (openHoplit(e) || src === 'bomb') return false;
  const from = Math.atan2(fy - e.y, fx - e.x),
    off = Math.abs(Math.atan2(Math.sin(from - e.face), Math.cos(from - e.face)));
  if (off > 1.35) return false; // von hinten oder weit von der Seite
  burst(e.x + Math.cos(e.face) * 9, e.y + Math.sin(e.face) * 7, '#ffe0a0', 8, 60, 0.3, 2);
  tone(720, 0.09, 'square', 0.03, -200);
  if (game.tm - (e.said ?? -9) > 2.5) {
    e.said = game.tm;
    floatTxt(e.x, e.y - 20, 'Der Schild hält', '#e8d8a8');
  }
  e.inv = 0.2;
  return true;
}

export function hoplitAI(e, dt, { dist, ang }) {
  e.face ??= ang;
  e.cool -= dt;
  if (e.blind > 0) {
    e.blind -= dt;
    e.face += Math.sin(game.tm * 9) * dt * 2;
    return;
  }
  if (e.st === 'wind') {
    if (e.tt > 0) return;
    e.st = 'lunge';
    e.tt = 0.28;
    e.dir = e.face;
    sfx.wind();
    return;
  }
  if (e.st === 'lunge') {
    const r = move(e, Math.cos(e.dir) * 190 * dt, Math.sin(e.dir) * 190 * dt);
    if (e.tt > 0 && !r.hitX && !r.hitY) return;
    e.st = 'rest';
    e.tt = 1.1;
    return;
  }
  if (e.st === 'rest') {
    if (e.tt <= 0) ((e.st = 'idle'), (e.cool = 1.4 + Math.random()));
    return;
  }
  if (dist > 170) return;
  e.face = turnTo(e.face, ang, TURN * dt);
  const want = Math.max(-1, Math.min(1, (dist - 34) / 16)),
    v = e.sp * want * dt;
  move(e, Math.cos(e.face) * v, 0);
  move(e, 0, Math.sin(e.face) * v);
  const aim = Math.abs(Math.atan2(Math.sin(ang - e.face), Math.cos(ang - e.face)));
  if (e.cool > 0 || dist > 58 || aim > 0.3) return;
  e.st = 'wind';
  e.tt = 0.65;
  e.la = e.face;
  tone(170, 0.3, 'square', 0.03, 60);
}
