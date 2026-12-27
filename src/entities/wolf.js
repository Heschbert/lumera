/**
 * Winterwolf (Kapitel 1): Er fürchtet das Feuer und bleibt am Rand des Lichts. Wer ihm den Rücken zukehrt oder im
 * Dunkeln steht, den springt er an. Die Glutfackel jagt ihn davon.
 */
import { sfx, tone } from '../audio/audio.js';
import { game } from '../core/state.js';
import { burst } from './combat.js';
import { move } from './physics.js';

/** Wie weit Lios Feuer reicht (Pixel); 0 = er steht im Dunkeln. */
export function fireLight() {
  const r = game.run;
  if (r?.id === 'storm') return r.glow > 0.05 ? r.light * 0.62 : 0;
  const q = game.kit;
  if (game.S.sel !== 'fire' || !game.S.items.fire) return 0;
  return !q || q.id !== 'fire' || q.endless || q.s.fl > 0 ? 44 : 0;
}

export function wolfWard(e, src) {
  if (src === 'fire') e.flee = 2.4;
  return false;
}

export function wolfAI(e, dt, { dist, ang }) {
  e.cool -= dt;
  if (e.flee > 0) {
    e.flee -= dt;
    e.st = 'idle';
    const r = move(e, -Math.cos(ang) * 92 * dt, 0),
      q = move(e, 0, -Math.sin(ang) * 92 * dt);
    if ((r.hitX || q.hitY) && dist > 150) e.hp = 0;
    return;
  }
  if (e.st === 'wind') {
    if (e.tt > 0) return;
    e.st = 'lunge';
    e.tt = 0.34;
    e.dir = e.la;
    sfx.wind();
    return;
  }
  if (e.st === 'lunge') {
    const r = move(e, Math.cos(e.dir) * 205 * dt, Math.sin(e.dir) * 205 * dt);
    if (Math.random() < 0.5) burst(e.x, e.y + 6, '#eef4fa', 1, 24, 0.4, 2);
    if (e.tt > 0 && !r.hitX && !r.hitY) return;
    e.st = 'rest';
    e.tt = 0.9;
    return;
  }
  if (e.st === 'rest') {
    if (e.tt <= 0) ((e.st = 'idle'), (e.cool = 1.6 + Math.random() * 1.4));
    return;
  }
  const light = fireLight(),
    ring = light ? light + 14 : 34,
    P = game.P;
  // Rücken: der Wolf steht dort, wohin Lio nicht schaut
  const face = [Math.PI / 2, -Math.PI / 2, Math.PI, 0][P.dir],
    behind = Math.cos(ang + Math.PI - face) < -0.25;
  e.turn ||= Math.random() < 0.5 ? 1 : -1;
  if (dist < 210) {
    const pull = Math.max(-1, Math.min(1, (dist - ring) / 20)),
      side = e.turn * (1 - Math.abs(pull) * 0.6),
      v = e.sp * (pull < 0 ? 1.7 : 1) * dt,
      r = move(e, (Math.cos(ang) * pull - Math.sin(ang) * side) * v, 0),
      q = move(e, 0, (Math.sin(ang) * pull + Math.cos(ang) * side) * v);
    if (r.hitX || q.hitY) e.turn *= -1;
  }
  if (e.cool > 0 || dist > ring + 26 || (light && !behind)) return;
  e.st = 'wind';
  e.tt = light ? 0.62 : 0.45;
  e.la = ang;
  tone(110, 0.4, 'sawtooth', 0.03, 40);
}
