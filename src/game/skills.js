/**
 * Licht-Fähigkeiten auf der blauen Lichtkugel: Lichtschlag, Heilung und Laterne.
 * Licht (`S.lp`) fließt von selbst nach; wie viel es gibt und kostet, steht in
 * game/progress.js. Gewirkt wird mit dem Knopf `bL` (Tastatur: F), die Fähigkeit
 * auf der Kugel (`S.skill`) wählt man im Menü unter Held → Segen.
 */
import { noise, tone } from '../audio/audio.js';
import { game } from '../core/state.js';
import { burst, floatTxt, hitEnemy } from '../entities/combat.js';
import { boltPower, heal, lightRegen, maxLight, rank, skillCost } from './progress.js';

/** Reichweite von Lichtschlag und Laterne in Pixeln. */
const BOLT_R = 48;
const LAMP_R = 64;

/** Licht nachfüllen und die Laterne herunterzählen. */
export function lightTick(dt) {
  const S = game.S,
    m = maxLight(S);
  S.lp = Math.min(m, (S.lp ?? m) + lightRegen(S) * dt);
  if (game.P.lamp > 0) {
    game.P.lamp = Math.max(0, game.P.lamp - dt);
    if (Math.random() < dt * 12) {
      const a = Math.random() * 7;
      game.parts.push({
        x: game.P.x + Math.cos(a) * LAMP_R * 0.8,
        y: game.P.y + Math.sin(a) * LAMP_R * 0.8,
        vx: 0,
        vy: -12,
        life: 0.8,
        ml: 0.8,
        col: '#bfe4ff',
        sz: 2,
        glow: 1,
      });
    }
  }
}

/** Ring aus Licht als Partikel (siehe render/scene.js, `lring`). */
function ring(sz, life = 0.4) {
  game.parts.push({ x: game.P.x, y: game.P.y, vx: 0, vy: 0, life, ml: life, col: 'lring', sz });
}

/** Gegner in Reichweite um Lio. */
const near = (r) =>
  game.ents.filter(
    (e) => e.hp > 0 && !e.hide && Math.hypot(e.x - game.P.x, e.y - game.P.y) < r + e.r,
  );

/**
 * Die Fähigkeit auf der Lichtkugel wirken.
 * @returns {boolean} ob gewirkt wurde
 */
export function castSkill() {
  const S = game.S,
    P = game.P,
    id = S.skill;
  if (!id || !rank(id)) {
    floatTxt(P.x, P.y - 22, 'Noch keine Fähigkeit', '#9ad0ff');
    return false;
  }
  const c = skillCost(id);
  if ((S.lp ?? 0) < c) {
    floatTxt(P.x, P.y - 22, 'Zu wenig Licht', '#7aa8ff');
    tone(180, 0.12, 'sine', 0.04, -60);
    return false;
  }
  S.lp -= c;
  if (id === 'bolt') {
    ring(BOLT_R * 2, 0.4);
    burst(P.x, P.y, '#cfe8ff', 24, 160, 0.45, 2);
    tone(440, 0.18, 'triangle', 0.05, 300);
    noise(0.2, 0.06, 3000);
    game.shake = Math.max(game.shake, 0.08);
    const hit = near(BOLT_R);
    for (const e of hit) hitEnemy(e, boltPower(), P.x, P.y, 'light', 1.3);
    // Kettenlicht (#93): springt von getroffenen Gegnern auf weitere außerhalb des Rings
    let jumps = rank('chain');
    for (const e of game.ents) {
      if (jumps <= 0) break;
      if (e.hp <= 0 || hit.includes(e)) continue;
      const from = hit.find((h) => Math.hypot(h.x - e.x, h.y - e.y) < 90);
      if (!from) continue;
      jumps--;
      for (let k = 1; k < 6; k++)
        burst(
          from.x + ((e.x - from.x) * k) / 6,
          from.y + ((e.y - from.y) * k) / 6,
          '#cfe8ff',
          2,
          20,
          0.3,
          1.5,
        );
      hitEnemy(e, boltPower() * 0.6, from.x, from.y, 'light', 1);
    }
  } else if (id === 'mend') {
    heal(0.1 + 0.05 * rank('mend'));
    burst(P.x, P.y, '#9affc8', 18, 60, 0.7, 2, -40);
    floatTxt(P.x, P.y - 24, 'Heilung', '#9affc8');
    [0, 0.08, 0.16].forEach((d, i) => tone(520 + i * 130, 0.14, 'sine', 0.04, 0, d));
  } else if (id === 'lantern') {
    const r = rank('lantern');
    P.lamp = 4 + 2 * r;
    ring(LAMP_R * 2, 0.6);
    tone(660, 0.3, 'sine', 0.05, 220);
    for (const e of near(LAMP_R)) {
      if (e.boss) continue;
      e.stun = Math.max(e.stun || 0, 1 + 0.5 * r);
      burst(e.x, e.y, '#bfe4ff', 6, 40);
    }
  }
  return true;
}
