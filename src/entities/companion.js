/**
 * Der aktive Begleiter in der Welt: folgt Lio, greift Gegner in der Nähe an,
 * nimmt Schaden und fällt aus, statt zu sterben. Fenn wittert Truhen.
 */
import { sfx } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import {
  COMPANIONS,
  SPECIAL_AT,
  addBond,
  bondLevel,
  compDamage,
  compStats,
} from '../game/companions.js';
import { burst, floatTxt, hitEnemy } from './combat.js';
import { move } from './physics.js';

const DOWN_TIME = 12;

const special = (id) => bondLevel(game.S.comp.have[id]?.bond || 0) >= SPECIAL_AT;
const alive = (e) => e.hp > 0 && !e.dead && !e.hide;

/** Linie von Begleiter zu Ziel als kurzer Lichtstrahl (Harpune, Strom, Laser). */
function beam(c, e, col) {
  const n = 6;
  for (let i = 0; i <= n; i++)
    game.parts.push({
      x: c.x + ((e.x - c.x) * i) / n,
      y: c.y - 4 + ((e.y - c.y + 4) * i) / n,
      vx: 0,
      vy: 0,
      life: 0.18,
      ml: 0.18,
      col,
      sz: 2,
    });
}

/** Ein Angriff des Begleiters auf `e`. */
function attack(c, d, e) {
  const st = compStats(c.id);
  const sp = special(c.id);
  c.atk = 0.25;
  c.dir = Math.atan2(e.y - c.y, e.x - c.x);
  const hit = (t, kb = 0.6) => hitEnemy(t, st.dmg, c.x, c.y, 'comp', kb);
  if (c.id === 'kessel') {
    burst(c.x, c.y, 'rgba(230,230,240,.8)', 16, 90, 0.5, 3);
    for (const t of game.ents)
      if (alive(t) && Math.hypot(t.x - c.x, t.y - c.y) < d.range + t.r) hit(t, sp ? 2 : 1);
    return;
  }
  if (d.range > 30) {
    beam(c, e, c.id === 'ida' ? '#bfe6ff' : c.id === 'robbi' ? '#ff6a6a' : '#e8e0c0');
    hit(e, 0.3);
    if (c.id === 'ida') e.stun = Math.max(e.stun || 0, 0.8);
    if (sp && (c.id === 'ida' || c.id === 'maren')) {
      const next = game.ents.find(
        (t) => t !== e && alive(t) && Math.hypot(t.x - e.x, t.y - e.y) < 40,
      );
      if (next) {
        beam(e, next, c.id === 'ida' ? '#bfe6ff' : '#e8e0c0');
        hit(next, 0.3);
      }
    }
    return;
  }
  hit(e);
  if (sp && (c.id === 'fenn' || c.id === 'kira')) e.stun = Math.max(e.stun || 0, 0.6);
}

/** Nächster Gegner in Reichweite von Lio. */
function findTarget(c) {
  let best = null,
    bd = 1e9;
  for (const e of game.ents) {
    if (!alive(e)) continue;
    const dp = Math.hypot(e.x - game.P.x, e.y - game.P.y);
    const dc = Math.hypot(e.x - c.x, e.y - c.y);
    if (dp > 110 || dc > 150) continue;
    if (dc < bd) {
      bd = dc;
      best = e;
    }
  }
  return best;
}

/** Läuft in Richtung (tx, ty), bis Abstand `stop` erreicht ist. */
function walkTo(c, tx, ty, sp, stop, dt) {
  const dx = tx - c.x,
    dy = ty - c.y,
    dist = Math.hypot(dx, dy);
  if (dist <= stop) return false;
  const v = Math.min(sp * (dist > 60 ? 1.4 : 1), (dist - stop) / dt);
  const ox = c.x,
    oy = c.y;
  move(c, (dx / dist) * v * dt, 0);
  move(c, 0, (dy / dist) * v * dt);
  c.dir = Math.atan2(dy, dx);
  return Math.hypot(c.x - ox, c.y - oy) > 0.2;
}

/** Neben Lio auftauchen (nach Raum- oder Weltwechsel, wenn er festhängt). */
function catchUp(c) {
  const a = (game.P.ang || Math.PI / 2) + Math.PI;
  c.x = game.P.x + Math.cos(a) * 12;
  c.y = game.P.y + Math.sin(a) * 12;
  c.stuck = 0;
}

/** Fenn: unentdeckte Truhe in der Nähe suchen und anzeigen. */
function sniff(c, dt) {
  c.sniff -= dt;
  if (c.sniff > 0) return c.chest;
  c.sniff = 4;
  const w = game.world;
  let best = null,
    bd = 7 * TS;
  for (const ch of w.chests || []) {
    if (game.S.opened[ch.id]) continue;
    if (ch.hidden && !game.S.cleared[w.id + ':' + ch.hidden]) continue;
    const d = Math.hypot(ch.x * TS - game.P.x, ch.y * TS - game.P.y);
    if (d < bd) {
      bd = d;
      best = ch;
    }
  }
  if (best && best !== c.chest) {
    floatTxt(c.x, c.y - 14, 'Wuff!', '#ffe0a0');
    sfx.pick();
  }
  c.chest = best;
  return best;
}

export function updCompanion(dt) {
  const c = game.comp;
  if (!c || !game.P) return;
  const d = COMPANIONS[c.id];
  c.anim += dt;
  c.inv = Math.max(0, c.inv - dt);
  c.atk = Math.max(0, c.atk - dt);
  c.cd -= dt;
  c.moving = false;
  const dP = Math.hypot(game.P.x - c.x, game.P.y - c.y);
  if (dP > 130 || game.fadeDir) catchUp(c);
  if (c.down > 0) {
    c.down -= dt;
    if (c.down <= 0) {
      c.hp = Math.ceil(c.max / 2);
      floatTxt(c.x, c.y - 14, `${d.name} steht wieder auf`, '#bfe6ff');
    }
    return;
  }
  // Gegner berühren den Begleiter
  const st = compStats(c.id);
  for (const e of game.ents) {
    if (!alive(e) || c.inv > 0 || e.stun > 0 || e.kt > 0) continue;
    if (Math.hypot(e.x - c.x, e.y - c.y) < e.r + 5) {
      let dmg = compDamage(e.dmg, st.def);
      if (c.id === 'talia' && special('talia')) dmg = Math.ceil(dmg / 2);
      c.hp -= dmg;
      c.inv = 1.1;
      c.near = 4;
      burst(c.x, c.y, '#ff9a8a', 5, 50);
      if (c.hp <= 0) {
        c.hp = 0;
        c.down = DOWN_TIME;
        floatTxt(c.x, c.y - 14, `${d.name} ist erschöpft`, '#ffb0b0');
        return;
      }
    }
  }
  // Außerhalb des Kampfes erholt sich der Begleiter
  c.near = Math.max(0, c.near - dt);
  if (c.near <= 0 && c.hp < c.max) c.hp = Math.min(c.max, c.hp + c.max * 0.04 * dt);
  // Robbi repariert Lio
  if (c.id === 'robbi' && special('robbi')) {
    c.heal -= dt;
    if (c.heal <= 0) {
      c.heal = 10;
      if (game.S.hp < game.S.max) {
        const n = Math.max(2, Math.round(game.S.max * 0.05));
        game.S.hp = Math.min(game.S.max, game.S.hp + n);
        floatTxt(game.P.x, game.P.y - 16, '+' + n, '#8affc0');
      }
    }
  }
  const e = findTarget(c);
  if (e) {
    c.near = 4;
    const dist = Math.hypot(e.x - c.x, e.y - c.y);
    if (dist > d.range + e.r) c.moving = walkTo(c, e.x, e.y, d.sp, d.range + e.r - 2, dt);
    else if (c.cd <= 0) {
      c.cd = d.cd;
      attack(c, d, e);
    }
    return;
  }
  // Fenn läuft zur gewitterten Truhe, solange Lio in der Nähe ist
  const ch = c.id === 'fenn' ? sniff(c, dt) : null;
  if (ch && dP < 100) {
    c.moving = walkTo(c, ch.x * TS, ch.y * TS + 10, d.sp, 12, dt);
    return;
  }
  // Lio folgen
  const a = (game.P.ang || Math.PI / 2) + Math.PI;
  const tx = game.P.x + Math.cos(a) * 16,
    ty = game.P.y + Math.sin(a) * 16;
  if (Math.hypot(tx - c.x, ty - c.y) > 10) {
    c.moving = walkTo(c, tx, ty, d.sp, 8, dt);
    c.stuck = c.moving ? 0 : (c.stuck || 0) + dt;
    if (c.stuck > 1.5 && dP > 40) catchUp(c);
  }
}

/** Ein Gegner wurde besiegt: Bindung wächst, mehr wenn der Begleiter traf. */
export function compKill(bySelf) {
  const c = game.comp;
  if (!c || c.down > 0) return;
  if (addBond(c.id, bySelf ? 2 : 1)) {
    const lv = bondLevel(game.S.comp.have[c.id].bond);
    floatTxt(c.x, c.y - 18, `Bindung ${'♥'.repeat(lv)}`, '#ff8ab0');
    sfx.secret();
  }
}
