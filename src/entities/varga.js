/**
 * Admiralin Varga im Duell auf ihrem Deck (Kapitel 3, Ablauf in `game/varga.js`). Drei Absichten, jede vorher zu sehen:
 *   Ausfall     sie zittert, dann stößt sie zu (ab der Hälfte zweimal) und steht danach offen
 *   Deckung     Säbel quer, auch nach drei Hieben am Stück: Schläge von vorn prallen ab, und sie stößt sofort nach. Das Sturmhorn bricht die Deckung
 *   Breitseite  sie hebt den Säbel, die Schiffe im Nebel feuern: Ringe zeigen, wo es einschlägt
 */
import { noise, sfx, tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from './combat.js';
import { move } from './physics.js';

const REACH = 58;
const turnTo = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** Treffer (aus `hitEnemy`): wahr, wenn er an der Deckung abprallt. */
export function vargaWard(e, src, fx, fy) {
  if (e.st !== 'guard') {
    // drei Hiebe am Stück lässt sie zu, dann geht sie in Deckung (nicht, solange sie offen steht)
    if (e.st === 'walk' && src !== 'horn' && (e.took = (e.took || 0) + 1) >= 3)
      cover(e, Math.atan2(fy - e.y, fx - e.x));
    return false;
  }
  if (src === 'horn') {
    floatTxt(e.x, e.y - 20, 'Deckung gebrochen!', '#ffe680');
    e.st = 'open';
    e.soak = 1;
    e.tt = 1.8;
    return false;
  }
  if (Math.abs(turnTo(Math.atan2(fy - e.y, fx - e.x), e.la)) > 1.7) return false;
  e.inv = 0.25;
  sfx.door();
  burst(e.x + Math.cos(e.la) * 8, e.y + Math.sin(e.la) * 8, '#ffe9a8', 10, 90, 0.3, 1.6);
  floatTxt(e.x, e.y - 20, 'Pariert!', '#d8dce8');
  aim(e, 0.42);
  return true;
}

function cover(e, a) {
  e.took = 0;
  e.st = 'guard';
  e.tt = 1.7;
  e.la = a;
}

function aim(e, t) {
  e.st = 'wind';
  e.tt = t;
  e.la = Math.atan2(game.P.y - e.y, game.P.x - e.x);
}

/** Einschläge auf dem Deck; der erste folgt Lio ein Stück. */
function broadside(e) {
  const a = e.deck || { x0: 0, y0: 0, x1: 99, y1: 99 },
    P = game.P,
    n = e.hp < e.max / 2 ? 6 : 4;
  for (let i = 0; i < n; i++) {
    const x = i ? P.x + (Math.random() - 0.5) * 120 : P.x,
      y = i ? P.y + (Math.random() - 0.5) * 90 : P.y,
      warn = 1.15 + i * 0.22;
    game.shots.push({
      k: 'cannon',
      x: Math.max(a.x0 * TS, Math.min(a.x1 * TS, x)),
      y: Math.max(a.y0 * TS, Math.min(a.y1 * TS, y)),
      vx: 0,
      vy: 0,
      warn,
      wmax: warn,
      life: 0.4,
      full: 0.4,
      area: 13,
      dmg: 2,
    });
  }
  noise(0.9, 0.09, 180);
  tone(80, 0.8, 'sine', 0.08, -20);
}

export function vargaAI(e, dt, { dist, ang }) {
  e.cool -= dt;
  e.shoot = (e.shoot ?? 5) - dt;
  // nur wenn sie offen steht, sitzt der Hieb ganz; sonst fängt ihr Säbel das meiste ab
  e.soak = e.st === 'open' ? 1 : 0.35;
  const late = e.hp < e.max / 2;
  switch (e.st) {
    case 'wind':
      if (e.tt > 0) return;
      e.st = 'lunge';
      e.tt = 0.3;
      e.dir = e.la;
      sfx.wind();
      return;
    case 'lunge': {
      const r = move(e, Math.cos(e.dir) * 215 * dt, Math.sin(e.dir) * 215 * dt);
      if (e.tt > 0 && !r.hitX && !r.hitY) return;
      if (late && !e.twice) {
        e.twice = 1;
        return aim(e, 0.32);
      }
      e.twice = 0;
      e.st = 'open';
      e.tt = late ? 0.9 : 1.2;
      return;
    }
    case 'open':
      if (e.tt <= 0) ((e.st = 'walk'), (e.cool = late ? 0.6 : 1));
      return;
    case 'guard':
      // sie dreht sich mit, aber langsamer, als Lio um sie herumläuft
      e.la += Math.max(-1.5 * dt, Math.min(1.5 * dt, turnTo(ang, e.la)));
      if (e.tt <= 0) aim(e, 0.4);
      return;
    case 'call':
      if (e.tt > 0) return;
      broadside(e);
      e.st = 'walk';
      e.cool = 1.4;
      return;
  }
  e.st = 'walk';
  if (e.shoot <= 0) {
    e.shoot = late ? 7 : 9;
    e.st = 'call';
    e.tt = 0.8;
    e.la = ang;
    floatTxt(e.x, e.y - 22, 'Feuer!', '#ff9a7a');
    return;
  }
  if (dist > REACH * 0.7) {
    move(e, Math.cos(ang) * e.sp * dt, 0);
    move(e, 0, Math.sin(ang) * e.sp * dt);
  }
  if (e.cool > 0 || dist > REACH) return;
  if (Math.random() < 0.45) cover(e, ang);
  else aim(e, 0.5);
}
