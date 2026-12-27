/**
 * Dämmerer (Kapitel 5): ein Schatten, den Eddas Netz übrig lässt. Im Dunkeln ist er nur Rauch und schlägt trotzdem zu.
 * Erst in einem Lichtkreis wird er fest. In Räumen mit Dämmerern pendeln Lampen (`pools`); dort wartet man auf ihn.
 */
import { sfx, tone } from '../audio/audio.js';
import { RH, RW, TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from './combat.js';
import { move } from './physics.js';

export const POOL = 40;
/** Lichtkreise im aktuellen Raum: drei Lampen, die langsam pendeln. */
export function pools() {
  const r = game.room;
  if (!r || !game.ents.some((e) => e.t === 'dusk' && e.hp > 0)) return [];
  const x = (r.x * RW + RW / 2) * TS,
    y = (r.y * RH + RH / 2) * TS,
    t = game.tm * 0.45;
  return [0, 1, 2].map((k) => ({
    x: x + Math.sin(t + k * 2.1) * 78,
    y: y + Math.cos(t * 0.8 + k * 2.1) * 38,
    r: POOL,
  }));
}
export const lit = (o) => pools().some((p) => Math.hypot(p.x - o.x, p.y - o.y) < p.r + 4);

export function duskWard(e, src) {
  if (e.solid > 0 || src === 'light' || src === 'bomb') return false;
  burst(e.x, e.y, 'rgba(60,40,90,.7)', 7, 40, 0.5, 3);
  if (game.tm - (e.said ?? -9) > 2.5) {
    e.said = game.tm;
    floatTxt(e.x, e.y - 18, 'Nur Schatten … lock ihn ins Licht', '#c8b8e8');
    tone(150, 0.12, 'sine', 0.03);
  }
  e.inv = 0.2;
  return true;
}

export function duskAI(e, dt, { dist, ang }) {
  e.cool -= dt;
  const inLight = lit(e);
  if (inLight && !(e.solid > 0)) {
    burst(e.x, e.y, '#ffe9a0', 12, 50, 0.5, 2);
    tone(520, 0.2, 'triangle', 0.03, -160);
  }
  e.solid = inLight ? 1.1 : Math.max(0, (e.solid || 0) - dt);
  if (e.st === 'wind') {
    if (e.tt > 0) return;
    e.st = 'lunge';
    e.tt = 0.42;
    e.dir = e.la;
    sfx.wind();
    return;
  }
  if (e.st === 'lunge') {
    const r = move(e, Math.cos(e.dir) * 196 * dt, Math.sin(e.dir) * 196 * dt);
    if (Math.random() < 0.7) burst(e.x, e.y + 4, 'rgba(60,40,90,.7)', 1, 20, 0.5, 3);
    if (e.tt > 0 && !r.hitX && !r.hitY) return;
    e.st = 'rest';
    e.tt = 1.3;
    return;
  }
  if (e.st === 'rest') {
    if (e.tt <= 0) ((e.st = 'idle'), (e.cool = 1.5 + Math.random()));
    return;
  }
  if (dist > 200) return;
  // im Licht weicht er zurück, im Dunkeln schleicht er heran
  e.turn ||= Math.random() < 0.5 ? 1 : -1;
  const pull = inLight ? -1.3 : Math.max(-1, Math.min(1, (dist - 58) / 24)),
    side = e.turn * (1 - Math.min(1, Math.abs(pull))) * 0.9,
    r = move(e, (Math.cos(ang) * pull - Math.sin(ang) * side) * e.sp * dt, 0),
    q = move(e, 0, (Math.sin(ang) * pull + Math.cos(ang) * side) * e.sp * dt);
  if (r.hitX || q.hitY) e.turn *= -1;
  if (e.cool > 0 || dist > 92 || inLight) return;
  e.st = 'wind';
  e.tt = 0.7;
  e.la = ang;
  tone(96, 0.5, 'sine', 0.05, 40);
}
