/**
 * Doggo in der Welt (#33): läuft schräg hinter Lio her, setzt sich, wenn Lio
 * stehen bleibt, und legt sich nach einer Weile hin. Bei Gegnern bellt er erst
 * und beißt dann; im Kampf fällt er nur aus. Außerhalb des Kampfes wittert er
 * Truhen und schnüffelt am Boden. Lio kann ihn mit A streicheln.
 */
import { chestWaits } from '../world/epochs.js';
import { digUp, nearDig } from '../game/dig.js';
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
  careState,
  petDoggo,
  treatDrop,
} from '../game/companions.js';
import { burst, floatTxt, hitEnemy } from './combat.js';
import { move } from './physics.js';

const DOWN_TIME = 12;

const special = (id) => bondLevel(game.S.comp.have[id]?.bond || 0) >= SPECIAL_AT;
const alive = (e) => e.hp > 0 && !e.dead && !e.hide;

/** Kleine Herzchen über Doggo. */
function hearts(c, n = 3) {
  for (let i = 0; i < n; i++)
    game.parts.push({
      x: c.x + (Math.random() - 0.5) * 8,
      y: c.y - 10,
      vx: (Math.random() - 0.5) * 14,
      vy: -22 - Math.random() * 14,
      life: 0.9,
      ml: 0.9,
      col: '#ff7aa8',
      sz: 2,
    });
}

/** Ein Biss auf `e`. */
function attack(c, e) {
  const st = compStats(c.id);
  c.atk = 0.25;
  c.dir = Math.atan2(e.y - c.y, e.x - c.x);
  // satt und froh beißt er fester (#68)
  hitEnemy(e, st.dmg * (careState(c.id) === 'happy' ? 1.25 : 1), c.x, c.y, 'comp', 0.6);
  if (special(c.id)) e.stun = Math.max(e.stun || 0, 0.6);
}

/** Nächster Gegner in Reichweite von Lio. */
function findTarget(c) {
  let best = null,
    bd = 1e9;
  for (const e of game.ents) {
    if (!alive(e) || e.t === 'dummy') continue;
    const dp = Math.hypot(e.x - game.P.x, e.y - game.P.y);
    const dc = Math.hypot(e.x - c.x, e.y - c.y);
    // nur Gegner, die Lio wirklich nahe kommen (#68)
    if (dp > 72 || dc > 120) continue;
    if (dc < bd) {
      bd = dc;
      best = e;
    }
  }
  return best;
}

/** Läuft in Richtung (tx, ty), bis Abstand `stop` erreicht ist; weich abbremsen. */
function walkTo(c, tx, ty, sp, stop, dt) {
  const dx = tx - c.x,
    dy = ty - c.y,
    dist = Math.hypot(dx, dy);
  if (dist <= stop) {
    c.v = 0;
    return false;
  }
  // weit weg: rennen; nah dran: traben – Tempo gleitet statt zu springen (#68)
  const want = sp * Math.min(1.5, Math.max(0.55, dist / 50));
  c.v = (c.v || 0) + (want - (c.v || 0)) * Math.min(1, dt * 5);
  const v = Math.min(c.v, (dist - stop) / dt);
  const ox = c.x,
    oy = c.y;
  move(c, (dx / dist) * v * dt, 0);
  move(c, 0, (dy / dist) * v * dt);
  c.dir = Math.atan2(dy, dx);
  c.speed = v;
  return Math.hypot(c.x - ox, c.y - oy) > 0.2;
}

/** Neben Lio auftauchen (nach Raum- oder Weltwechsel, wenn er festhängt). */
function catchUp(c) {
  const a = (game.P.ang || Math.PI / 2) + Math.PI + c.side * 0.6;
  c.x = game.P.x + Math.cos(a) * 14;
  c.y = game.P.y + Math.sin(a) * 14;
  c.stuck = 0;
  c.pose = 'stand';
  c.idle = 0;
  burst(c.x, c.y + 4, 'rgba(220,210,190,.7)', 6, 30, 0.4, 2);
}

/** Unentdeckte Truhe in der Nähe suchen und anzeigen. */
function sniff(c, dt) {
  // vernachlässigt wittert er nichts (#68)
  if (careState(c.id) === 'sad') return null;
  c.sniff -= dt;
  if (c.sniff > 0) return c.chest;
  c.sniff = 4;
  const w = game.world;
  let best = null,
    bd = 7 * TS;
  for (const ch of w.chests || []) {
    if (game.S.opened[ch.id] || chestWaits(ch, game.S)) continue;
    if (ch.hidden && !game.S.cleared[w.id + ':' + ch.hidden]) continue;
    const d = Math.hypot(ch.x * TS - game.P.x, ch.y * TS - game.P.y);
    if (d < bd) {
      bd = d;
      best = ch;
    }
  }
  if (best && best !== c.chest) {
    floatTxt(c.x, c.y - 14, 'Wuff!', '#ffe0a0');
    c.bark = 0.5;
    sfx.bark();
  }
  c.chest = best;
  return best;
}

/** Doggo streicheln (A neben ihm). */
export function petCompanion() {
  const c = game.comp;
  if (!c) return false;
  c.pet = 1.4;
  c.pose = 'sit';
  c.idle = 0;
  c.hop = 0.3;
  c.dir = Math.atan2(game.P.y - c.y, game.P.x - c.x);
  hearts(c, 4);
  sfx.pet();
  const { up } = petDoggo();
  if (up) {
    const lv = bondLevel(game.S.comp.have[c.id].bond);
    floatTxt(c.x, c.y - 18, `Bindung ${'♥'.repeat(lv)}`, '#ff8ab0');
    sfx.secret();
  }
  return true;
}

export function updCompanion(dt) {
  const c = game.comp;
  if (!c || !game.P) return;
  const d = COMPANIONS[c.id];
  c.anim += dt;
  c.inv = Math.max(0, c.inv - dt);
  c.atk = Math.max(0, c.atk - dt);
  c.bark = Math.max(0, c.bark - dt);
  c.pet = Math.max(0, c.pet - dt);
  c.hop = Math.max(0, c.hop - dt);
  c.cd -= dt;
  c.moving = false;
  c.speed = 0;
  // Schwanz wedelt mehr, wenn Lio nah ist oder er gestreichelt wird
  const dP = Math.hypot(game.P.x - c.x, game.P.y - c.y);
  c.wag += dt * (c.pet > 0 ? 22 : dP < 30 ? 12 : 6);
  // BEIZ (#104): Doggo bleibt drinnen am Eingang sitzen und schaut Lio nach
  if (game.world.inside === 'beiz' && game.world.start) {
    const sx = (game.world.start.x - 1.2) * TS,
      sy = (game.world.start.y - 0.6) * TS;
    if (!c.stay || c.stay.w !== game.world) c.stay = { w: game.world };
    c.x = sx;
    c.y = sy;
    c.pose = 'sit';
    c.dir = Math.atan2(game.P.y - c.y, game.P.x - c.x);
    return;
  }
  c.stay = null;
  if (dP > 130 || game.fadeDir) catchUp(c);
  if (c.down > 0) {
    c.down -= dt;
    c.pose = 'lie';
    if (c.down <= 0) {
      c.hp = Math.ceil(c.max / 2);
      c.pose = 'stand';
      floatTxt(c.x, c.y - 14, `${d.name} steht wieder auf`, '#bfe6ff');
    }
    return;
  }
  // Gegner berühren Doggo
  const st = compStats(c.id);
  for (const e of game.ents) {
    if (!alive(e) || c.inv > 0 || e.stun > 0 || e.kt > 0) continue;
    if (Math.hypot(e.x - c.x, e.y - c.y) < e.r + 5) {
      c.hp -= compDamage(e.dmg, st.def);
      c.inv = 1.1;
      c.near = 4;
      burst(c.x, c.y, '#ff9a8a', 5, 50);
      sfx.whine();
      if (c.hp <= 0) {
        c.hp = 0;
        c.down = DOWN_TIME;
        floatTxt(c.x, c.y - 14, `${d.name} ist erschöpft`, '#ffb0b0');
        return;
      }
    }
  }
  // Außerhalb des Kampfes erholt er sich
  c.near = Math.max(0, c.near - dt);
  if (c.near <= 0 && c.hp < c.max) c.hp = Math.min(c.max, c.hp + c.max * 0.04 * dt);
  if (c.pet > 0) return;
  const e = findTarget(c);
  if (e) {
    // erst anbellen, dann beißen
    if (c.near <= 0) {
      c.bark = 0.5;
      sfx.bark();
      c.cd = Math.max(c.cd, 0.7);
    }
    c.near = 4;
    c.pose = 'stand';
    c.idle = 0;
    const dist = Math.hypot(e.x - c.x, e.y - c.y);
    if (dist > d.range + e.r) c.moving = walkTo(c, e.x, e.y, d.sp, d.range + e.r - 2, dt);
    else if (c.cd <= 0) {
      c.cd = d.cd;
      attack(c, e);
    }
    return;
  }
  // Spürhund (#92): vergrabenen Schatz wittern, hinlaufen, scharren; mit Lio daneben ausgraben
  const dg = careState(c.id) !== 'sad' && dP < 110 ? nearDig(c.x, c.y, 8 * TS) : null;
  if (dg) {
    const sx = dg.x * TS,
      sy = dg.y * TS;
    if (c.digAt !== dg.id) {
      c.digAt = dg.id;
      c.bark = 0.5;
      sfx.bark();
      floatTxt(c.x, c.y - 14, 'Wuff! Hier riecht was!', '#ffe0a0');
    }
    c.moving = walkTo(c, sx, sy + 4, d.sp, 6, dt);
    const at = Math.hypot(c.x - sx, c.y - sy) < 40;
    if (!c.moving) {
      c.pose = 'sniff';
      c.snT = 0.3;
      if (Math.random() < dt * 8) burst(sx, sy + 4, '#a07a4a', 2, 30, 0.4, 1.5);
    }
    if ((at || !c.moving) && Math.hypot(game.P.x - sx, game.P.y - sy) < 30) digUp(dg);
    return;
  }
  // gewitterte Truhe zeigen, solange Lio in der Nähe ist
  const ch = sniff(c, dt);
  if (ch && dP < 100) {
    c.pose = 'stand';
    c.moving = walkTo(c, ch.x * TS, ch.y * TS + 10, d.sp, 12, dt);
    if (!c.moving && Math.random() < dt * 0.6) {
      c.bark = 0.4;
      floatTxt(c.x, c.y - 14, 'Wuff!', '#ffe0a0');
    }
    return;
  }
  // Lio folgen: schräg hinter ihm, Seite wechselt selten
  if (game.P.moving && Math.random() < dt * 0.08) c.side = -c.side;
  const a = (game.P.ang || Math.PI / 2) + Math.PI + c.side * 0.55;
  const tx = game.P.x + Math.cos(a) * 26,
    ty = game.P.y + Math.sin(a) * 26;
  const far = Math.hypot(tx - c.x, ty - c.y);
  // Wand im Weg, aber nah bei Lio: dann eben hier zur Ruhe kommen
  const blocked = (c.stuck || 0) > 0.4 && dP < 40;
  // vernachlässigt: träge, bleibt länger zurück und meldet sich (#68)
  const sad = careState(c.id) === 'sad';
  if (sad && (c.grumble = (c.grumble ?? 6) - dt) <= 0) {
    c.grumble = 18;
    const h = game.S.comp.have[c.id];
    floatTxt(c.x, c.y - 16, (h.food ?? 80) < 15 ? 'Hunger …' : 'Langeweile …', '#ffd0a0');
  }
  if (far > (c.pose === 'stand' ? 6 : sad ? 46 : 22) && !blocked) {
    c.pose = 'stand';
    c.idle = 0;
    c.moving = walkTo(c, tx, ty, d.sp * (sad ? 0.7 : 1), 5, dt);
    c.stuck = c.moving ? 0 : (c.stuck || 0) + dt;
    if (c.stuck > 1.5 && dP > 40) catchUp(c);
    return;
  }
  if (game.P.moving || dP >= 40) c.stuck = 0;
  // ruhig: zu Lio schauen, sich setzen, schnüffeln, hinlegen
  c.idle += dt;
  c.snT = Math.max(0, (c.snT || 0) - dt);
  if (c.snT <= 0) c.dir = Math.atan2(game.P.y - c.y, game.P.x - c.x);
  if (c.idle > 9) c.pose = 'lie';
  else if (c.snT > 0) c.pose = 'sniff';
  else if (c.idle > 1.2) {
    c.pose = 'sit';
    // ab und zu am Boden schnüffeln
    if (c.idle > 3 && Math.random() < dt * 0.25) {
      c.snT = 1.6;
      c.dir += (Math.random() - 0.5) * 2;
    }
  } else c.pose = 'stand';
}

/** Ein Gegner wurde besiegt: Bindung wächst, mehr wenn Doggo traf. */
export function compKill(bySelf) {
  const c = game.comp;
  if (!c || c.down > 0) return;
  if (addBond(c.id, bySelf ? 2 : 1)) {
    const lv = bondLevel(game.S.comp.have[c.id].bond);
    floatTxt(c.x, c.y - 18, `Bindung ${'♥'.repeat(lv)}`, '#ff8ab0');
    sfx.secret();
  }
  c.wag += 3;
  if (treatDrop()) floatTxt(c.x, c.y - 24, '+1 Leckerli', '#ffd0a0');
}
