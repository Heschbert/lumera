/**
 * Gemeinsamer Kern aller Endgegner (#73): Bosse sollen nach ihrer Vorstellung auch so wirken.
 * - Größer (Zeichnung ×1,5, Trefferzone ×1,4) und zäher (Leben ×1,55 / ×1,8 / ×2,05 nach Bedeutung).
 * - Zweite Phase ab halbem Leben (`e.p2`, sichtbar seit #31 mit „Zorn erwacht!“ und Glühen): jetzt
 *   handelt der Boss dann auch rund 30 % schneller, trifft härter und bebt beim Wechsel.
 * - Schockwelle in der zweiten Phase: ein roter Ring kündigt sie an (gut lesbar), dann trifft sie
 *   alles in der Nähe. Ausweichen: Abstand halten oder im richtigen Moment rollen.
 * Die eigenen Angriffsmuster der Bosse bleiben; dieser Kern legt sich nur darüber.
 */
import { tone } from '../audio/audio.js';
import { game } from '../core/state.js';
import { burst, hurtPlayer } from './combat.js';

export const BOSS_SIZE = 1.5,
  BOSS_HIT = 1.4,
  BOSS_HP = 1.8,
  RAGE_SPEED = 1.3,
  WAVE_WARN = 0.9,
  WAVE_R = 46;

/** Beim Erzeugen eines Bosses: größer und zäher, je nach Bedeutung (`BOSS_TIER` 1–3). */
export function bossBuff(e, tier = 1) {
  e.scale = (e.scale || 1) * BOSS_SIZE;
  e.r = Math.round(e.r * BOSS_HIT);
  e.w = e.r * 2 - 2;
  e.h = e.r * 2 - 2;
  e.hp *= BOSS_HP + (tier - 2) * 0.25;
  e.max = e.hp;
  e.rage = 0;
  e.wave = 0;
  e.waveCd = 3.5;
}

/** Zeitfaktor für die KI: in der zweiten Phase läuft alles schneller. */
export const bossTime = (e) => (e.boss && e.p2 ? RAGE_SPEED : 1);

/** Jedes Bild für Bosse: Phasenwechsel und Schockwelle. */
export function bossTick(e, dt) {
  if (!e.boss || e.hp <= 0) return;
  // Phasenwechsel (`e.p2` setzt combat.js beim Treffer): härter und kurz unverwundbar
  if (e.p2 && !e.rage) {
    e.rage = 1;
    e.dmg = (e.dmg || 2) + 1;
    e.inv = Math.max(e.inv, 1);
    e.waveCd = 1.5;
    game.shake = Math.max(game.shake || 0, 0.6);
  }
  if (!e.rage) return;
  if (e.wave > 0) {
    e.wave -= dt;
    if (e.wave <= 0) {
      // Aufschlag
      game.shake = Math.max(game.shake || 0, 0.35);
      tone(70, 0.35, 'sawtooth', 0.06, -30);
      burst(e.x, e.y, '#ff8a6a', 24, 160);
      const d = Math.hypot(game.P.x - e.x, game.P.y - e.y);
      if (d < WAVE_R + e.r && game.P.roll <= 0) hurtPlayer(e.dmg, e.x, e.y);
      e.waveCd = 3.2 + Math.random() * 1.6;
    }
    return;
  }
  e.waveCd -= dt;
  if (e.waveCd <= 0 && Math.hypot(game.P.x - e.x, game.P.y - e.y) < WAVE_R * 2.2) {
    e.wave = WAVE_WARN;
    tone(220, 0.5, 'triangle', 0.04, 140);
  }
}

/** Ankündigung der Schockwelle (im Weltkoordinatensystem, vor dem Boss gezeichnet). */
export function drawBossFx(cx, e) {
  if (!e.boss || e.hp <= 0 || !e.rage) return;
  if (e.wave > 0) {
    // Ring zieht sich zur Reichweite zusammen: je voller, desto näher der Aufschlag
    const k = 1 - e.wave / WAVE_WARN,
      R = WAVE_R + e.r;
    cx.save();
    cx.strokeStyle = `rgba(255,60,60,${0.35 + k * 0.5})`;
    cx.lineWidth = 2;
    cx.beginPath();
    cx.ellipse(e.x, e.y + e.r * 0.5, R, R * 0.6, 0, 0, 7);
    cx.stroke();
    cx.fillStyle = `rgba(255,60,60,${0.08 + k * 0.18})`;
    cx.beginPath();
    cx.ellipse(e.x, e.y + e.r * 0.5, R * k, R * 0.6 * k, 0, 0, 7);
    cx.fill();
    cx.restore();
  }
}
