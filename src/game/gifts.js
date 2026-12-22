/**
 * Sichtbare Wirkungen der Flammensegen (#117, #118): Klingen aus Sand, Staubwolke hinter der Rolle, Flutring,
 * Schutzlicht, Blitz bei kritischen Treffern, Brand und das zweite Aufstehen. Die Ränge stehen in
 * `game/progress.js` (`TALENTS`, `BLESSINGS`); hier steht nur, was dann passiert.
 */
import { sfx, tone } from '../audio/audio.js';
import { game } from '../core/state.js';
import { armored } from '../entities/bosscore.js';
import { burst, floatTxt, hitEnemy } from '../entities/combat.js';
import { power, rank } from './progress.js';

/** Sekunden, bis das Schutzlicht wieder da ist, und bis das Linsenlicht erneut aufhilft. */
export const WARD_CD = 12,
  RISE_CD = 240;
const DUST_R = 20,
  DUST_T = 1.6,
  BURN_T = 3;

const alive = (e) => e.hp > 0 && !e.hide && !e.ghost && !e.arena;
const ring = (x, y, sz, life = 0.45) =>
  game.parts.push({ x, y, vx: 0, vy: 0, life, ml: life, col: 'lring', sz });

/** Eine fliegende Klinge in Richtung `a` (trifft jeden Gegner einmal, löst keine Rätsel aus). */
function blade(a, dmg) {
  const P = game.P;
  game.shots.push({
    x: P.x + Math.cos(a) * 10,
    y: P.y - 2 + Math.sin(a) * 10,
    vx: Math.cos(a) * 230,
    vy: Math.sin(a) * 230,
    pl: 1,
    k: 'blade',
    life: 0.34,
    dmg,
    hits: new Set(),
  });
}

/** Dritter Kombo-Schlag (`spin` = 0) oder Rundumschlag. */
export function swingGift(spin) {
  const P = game.P;
  if (!spin && rank('wave')) blade(P.ang, 1.5);
  if (spin && rank('gale')) for (let i = 0; i < 4; i++) blade(P.ang + (i * Math.PI) / 2, 1.5);
}

/** Beginn einer Rolle: Staubwolke am alten Platz. */
export function rollGift() {
  const P = game.P;
  if (!rank('dust')) return;
  (game.dustA ||= []).push({ x: P.x, y: P.y, t: DUST_T, w: game.world, hit: new Set() });
  burst(P.x, P.y, '#d8b878', 22, 55, 0.9, 4);
}

/** Lio würde getroffen. Liefert true, wenn das Schutzlicht den Treffer schluckt. */
export function wardGift() {
  const P = game.P;
  if (!rank('ward') || P.ward > 0) return false;
  P.ward = WARD_CD;
  P.inv = 0.8;
  ring(P.x, P.y, 44);
  burst(P.x, P.y, '#bfe6ff', 16, 90, 0.5, 2);
  floatTxt(P.x, P.y - 16, 'Schutzlicht!', '#bfe6ff');
  tone(740, 0.2, 'triangle', 0.05, 300);
  return true;
}

/** Lio wurde getroffen: Der Flutring stößt alle Gegner zurück. */
export function tideGift() {
  const P = game.P;
  if (!rank('tidal')) return;
  ring(P.x, P.y, 130, 0.5);
  burst(P.x, P.y, '#6ac8ff', 26, 150, 0.5, 2.4);
  for (const e of game.ents) {
    const d = Math.hypot(e.x - P.x, e.y - P.y);
    if (!alive(e) || e.boss || d > 66) continue;
    e.kx = ((e.x - P.x) / (d || 1)) * 260;
    e.ky = ((e.y - P.y) / (d || 1)) * 260;
    e.kt = 0.2;
    e.stun = Math.max(e.stun || 0, 0.8);
  }
}

/** Lios Leben ist bei null. Liefert true, wenn ihn das Linsenlicht noch einmal aufrichtet. */
export function riseGift() {
  const S = game.S,
    P = game.P;
  if (!rank('rise') || S.time < (game.riseAt || 0)) return false;
  game.riseAt = S.time + RISE_CD;
  S.hp = Math.max(1, Math.round(S.max * 0.4));
  P.inv = 2;
  ring(P.x, P.y, 160, 0.8);
  burst(P.x, P.y, '#fff3c4', 40, 130, 0.9, 3);
  floatTxt(P.x, P.y - 22, 'Das Licht hebt dich auf!', '#ffe680');
  game.flash = 0.3;
  sfx.secret();
  return true;
}

let busy = false;
/** Nach einem Treffer von Lio: Brand legen, bei kritischen Treffern springt ein Blitz über. */
export function hitGift(e, src, crit) {
  if (busy || !['sword', 'arrow'].includes(src)) return;
  if (rank('burn') && e.hp > 0) e.burn = BURN_T;
  if (!crit || !rank('arc')) return;
  let to = null,
    best = 90;
  for (const o of game.ents) {
    const d = Math.hypot(o.x - e.x, o.y - e.y);
    if (o !== e && alive(o) && d < best) [to, best] = [o, d];
  }
  if (!to) return;
  for (let k = 1; k < 7; k++)
    burst(e.x + ((to.x - e.x) * k) / 7, e.y + ((to.y - e.y) * k) / 7, '#ffe680', 2, 16, 0.3, 1.6);
  busy = true;
  hitEnemy(to, 2, e.x, e.y, 'light', 1);
  busy = false;
}

/** Jedes Bild: Schutzlicht lädt, Staub hält Gegner fest, Brand frisst. */
export function giftTick(dt) {
  const P = game.P;
  if (P.ward > 0) P.ward -= dt;
  if (game.dustA?.length) {
    for (const c of game.dustA) {
      c.t -= dt;
      if (Math.random() < dt * 14)
        burst(
          c.x + (Math.random() - 0.5) * 26,
          c.y + (Math.random() - 0.5) * 18,
          '#d8b878',
          1,
          12,
          0.7,
          4,
        );
      for (const e of game.ents) {
        if (!alive(e) || e.boss || c.hit.has(e) || Math.hypot(e.x - c.x, e.y - c.y) > DUST_R + e.r)
          continue;
        c.hit.add(e);
        e.stun = Math.max(e.stun || 0, 1.1);
      }
    }
    game.dustA = game.dustA.filter((c) => c.t > 0 && c.w === game.world);
  }
  for (const e of game.ents) {
    if (!(e.burn > 0)) continue;
    e.burn -= dt;
    if (!alive(e)) e.burn = 0;
    else if (Math.random() < dt * 16)
      burst(
        e.x + (Math.random() - 0.5) * e.r * 1.6,
        e.y - 2,
        Math.random() < 0.5 ? '#ff8a3a' : '#ffd05a',
        1,
        10,
        0.5,
        2.4,
        -60,
      );
    e.burnT = (e.burnT ?? 0.5) - dt;
    if (e.burnT > 0 || !(e.burn > 0) || e.shield > 0 || armored(e)) continue;
    e.burnT = 0.5;
    const dmg = 0.25 * power('light');
    floatTxt(e.x + 5, e.y - e.r, String(Math.max(1, Math.round(dmg * 10))), '#ff9a4a');
    if (e.hp > dmg) e.hp -= dmg;
    else {
      e.inv = 0;
      hitEnemy(e, 1, e.x, e.y + 1, 'light', 0);
    }
  }
}
