/**
 * Kesselwächter (Kapitel 4): Solange Dampf im Kessel ist, prallt alles ab. Er rammt, und jeder Stoß kostet Dampf; nach
 * dem dritten steht er offen da und schnauft. Der Dampfstoß überdruckt ihn: Das Ventil platzt sofort.
 */
import { noise, sfx, tone } from '../audio/audio.js';
import { game } from '../core/state.js';
import { burst, floatTxt, hurtPlayer } from './combat.js';
import { move } from './physics.js';

const FULL = 3,
  OPEN = 3.4;
export const cold = (e) => e.open > 0;

function vent(e, tx) {
  e.open = OPEN;
  e.steam = 0;
  e.st = 'idle';
  burst(e.x, e.y - 8, '#eef2f6', 34, 100, 1, 4, -40);
  noise(0.9, 0.09, 2200);
  floatTxt(e.x, e.y - 26, tx, '#ffe680');
}

export function kesselWard(e, src) {
  if (src === 'steam') {
    if (!cold(e)) vent(e, 'Überdruck!');
    return true;
  }
  if (cold(e) || src === 'bomb') return false;
  burst(e.x, e.y - 4, '#ffd08a', 8, 60, 0.3, 2);
  tone(240, 0.1, 'square', 0.03, -90);
  if (game.tm - (e.said ?? -9) > 2.5) {
    e.said = game.tm;
    floatTxt(e.x, e.y - 24, 'Er steht unter Dampf', '#e8d8a8');
  }
  e.inv = 0.2;
  return true;
}

export function kesselAI(e, dt, { dist, ang }) {
  e.steam ??= FULL;
  e.cool -= dt;
  if (e.open > 0) {
    e.open -= dt;
    if (Math.random() < 0.3) burst(e.x, e.y - 10, 'rgba(230,236,242,.7)', 1, 20, 0.8, 3, -30);
    if (e.open <= 0) {
      e.steam = FULL;
      e.cool = 1;
      tone(110, 0.6, 'sawtooth', 0.04, 60);
    }
    return;
  }
  if (e.st === 'wind') {
    if (e.tt > 0) return;
    e.st = 'lunge';
    e.tt = 0.75;
    e.dir = e.la;
    sfx.wind(true);
    return;
  }
  if (e.st === 'lunge') {
    const r = move(e, Math.cos(e.dir) * 178 * dt, Math.sin(e.dir) * 178 * dt);
    if (Math.random() < 0.7) burst(e.x, e.y + 6, 'rgba(210,214,220,.7)', 1, 20, 0.6, 3);
    if (e.tt > 0 && !r.hitX && !r.hitY) return;
    if (r.hitX || r.hitY) game.shake = Math.max(game.shake, 0.2);
    e.steam--;
    e.st = 'idle';
    e.cool = 0.9;
    if (e.steam <= 0) vent(e, 'Kein Dampf mehr');
    return;
  }
  if (dist > 180) return;
  move(e, Math.cos(ang) * e.sp * dt, 0);
  move(e, 0, Math.sin(ang) * e.sp * dt);
  if (dist < 20) hurtPlayer(e.dmg, e.x, e.y);
  if (e.cool > 0 || dist > 120) return;
  e.st = 'wind';
  e.tt = 0.75;
  e.la = ang;
  tone(520, 0.6, 'sine', 0.035, 260);
}
