/** Der Held: Werte, Aktionen (Angriff, Rundumschlag, Rolle, Gegenstände) und Interaktion. */
import { WAITS, riddle } from '../game/riddles.js';
import { RUNS, startRun } from '../game/run.js';
import { chestWaits } from '../world/epochs.js';
import { useMagnet } from '../game/magnet.js';
import { useJet } from '../game/steamjet.js';
import { isKit, useKit } from '../game/kits.js';
import { rollGift, swingGift } from '../game/gifts.js';
import { hallUse } from '../game/hall.js';
import { doorFx } from '../game/rooms.js';
import { rank, stat } from '../game/progress.js';
import { sfx } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { USABLE, store } from '../core/save.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from './combat.js';
import { petCompanion } from './companion.js';
import { tileAt } from './physics.js';
import { openChest } from '../game/items.js';
import { talk } from '../game/npcs.js';
import {
  throwCarry,
  tryLift,
  tryPush,
  tryLockDoor,
  useBoomerang,
  useHook,
  useLantern,
} from '../game/tools.js';
import { setTile } from '../render/chunks.js';
import { say } from '../ui/dialog.js';
import { useBeacon, visibleNpcs } from '../game/story.js';
import { BEA, DOOR, FO, LK, SG } from '../world/tiles.js';
import { enterHouse } from '../game/flow.js';
import { pick, useProp } from '../game/house.js';

export function newPlayer(x, y) {
  return {
    x,
    y,
    w: 10,
    h: 10,
    dir: 0,
    ang: Math.PI / 2,
    vx: 0,
    vy: 0,
    atk: 0,
    atkDur: 0.17,
    combo: 0,
    cT: 0,
    queue: false,
    spin: 0,
    charge: 0,
    roll: 0,
    rcd: 0,
    lt: 0,
    lx: 0,
    ly: 0,
    trail: [],
    sang: 0,
    sreach: 0,
    dmg: 2,
    hitSet: new Set(),
    inv: 0,
    kx: 0,
    ky: 0,
    kt: 0,
    anim: 0,
    moving: false,
    swim: false,
  };
}

export const dirOf = (a) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return Math.abs(c) > Math.abs(s) ? (c < 0 ? 2 : 3) : s < 0 ? 1 : 0;
};

const angDiff = (a, b) => {
  let d = a - b;
  while (d > Math.PI) d -= 6.2832;
  while (d < -Math.PI) d += 6.2832;
  return d;
};

function facingPt(d) {
  const v = [
    [0, 1],
    [0, -1],
    [-1, 0],
    [1, 0],
  ][game.P.dir];
  return [game.P.x + v[0] * d, game.P.y + v[1] * d];
}

export function interact() {
  if (game.P.carry) {
    throwCarry();
    return true;
  }
  const [fx, fy] = facingPt(12);
  // Mitten im Kampf schlägt A zu, statt ein Gespräch zu beginnen (#65)
  if (
    game.arena ||
    game.sink || // sinkendes Deck: A schlägt die Balken weg
    game.flee ||
    game.evening ||
    game.nightAct || // Nacht der Leere: A schlägt nach dem Fremden, Gespräche sind gesperrt
    // Strohpuppen sind keine Gefahr: Neben ihnen muss Aldren ansprechbar bleiben (#144)
    game.ents.some(
      (e) => e.hp > 0 && e.t !== 'dummy' && Math.hypot(e.x - game.P.x, e.y - game.P.y) < 56,
    )
  )
    return false;
  for (const n of visibleNpcs()) {
    // hinter Theke oder Pult reicht das Gespräch etwas weiter
    // auf dem Übungsplatz führt nur Aldren wieder hinaus: Er hört aus jeder Richtung zu (#144)
    const beside = game.arms && Math.hypot(n.x * TS - game.P.x, n.y * TS - game.P.y) < 30;
    if (beside || Math.hypot(n.x * TS - fx, n.y * TS - fy) < (game.world.inside ? 24 : 14)) {
      n.face = Math.atan2(game.P.y - n.y * TS, game.P.x - n.x * TS);
      game.talkTo = n;
      talk(n);
      return true;
    }
  }
  for (const c of game.world.chests) {
    if (c.hidden && !game.S.cleared[game.world.id + ':' + c.hidden]) continue;
    if (!game.S.opened[c.id] && Math.hypot(c.x * TS - fx, c.y * TS - fy) < 14) {
      if (chestWaits(c, game.S)) say([WAITS[c.rz || c.run] || '|Das lässt du lieber liegen.']);
      else if (c.rz) riddle(c.rz, () => openChest(c));
      else if (c.run && !game.S.flags[RUNS[c.run].flag]) startRun(c.run);
      else openChest(c);
      return true;
    }
  }
  const t = tileAt(fx, fy);
  if (t === SG) {
    const tx = Math.floor(fx / TS),
      ty = Math.floor(fy / TS),
      s = game.world.signs.find((s) => s.x === tx && s.y === ty);
    if (s) {
      say([Array.isArray(s.txt) ? pick('sign' + tx + ',' + ty, s.txt) : s.txt]);
      return true;
    }
  }
  const room = game.world.rooms?.[Math.floor(fx / TS) + ',' + Math.floor(fy / TS)];
  if (room || (t === DOOR && game.world.id === 'over'))
    return enterHouse(Math.floor(fx / TS), Math.floor(fy / TS));
  if (game.world.acts) {
    const a = game.world.acts[Math.floor(fx / TS) + ',' + Math.floor(fy / TS)];
    if (a) return useProp(a);
  }
  // Doggo streicheln: Lio schaut ihn an und steht direkt neben ihm
  const c = game.comp;
  if (
    c &&
    c.down <= 0 &&
    Math.hypot(c.x - fx, c.y - fy) < 13 &&
    !game.ents.some((e) => e.hp > 0 && Math.hypot(e.x - game.P.x, e.y - game.P.y) < 60)
  )
    return petCompanion();
  if (hallUse(fx, fy)) return true;
  if (tryLift(fx, fy) || tryLockDoor(fx, fy) || tryPush()) return true;
  if (t === BEA && useBeacon(Math.floor(fx / TS), Math.floor(fy / TS))) return true;
  if (t === LK) {
    if ((game.S.keys[game.world.id] || 0) > 0) {
      game.S.keys[game.world.id]--;
      const tx = Math.floor(fx / TS),
        ty = Math.floor(fy / TS);
      const d = game.world.doors.find((d) => d.tiles.some(([a, b]) => a === tx && b === ty));
      (d ? d.tiles : [[tx, ty]]).forEach(([a, b]) => setTile(game.world, a, b, FO, true));
      doorFx(d ? d.tiles : [[tx, ty]]);
      sfx.door();
      burst(fx, fy, '#e8c66a', 12, 60);
      store();
    } else {
      say(['|Die Tür ist verschlossen. Du brauchst einen kleinen Schlüssel.']);
    }
    return true;
  }
  return false;
}

export function attack(ix, iy) {
  if (!game.S.items.sword) return;
  if (game.P.atk > 0 || game.P.spin > 0) {
    game.P.queue = true;
    return;
  }
  let a = game.P.ang;
  if (Math.hypot(ix, iy) > 0.3) a = Math.atan2(iy, ix);
  let best = null,
    bd = 50;
  for (const e of game.ents) {
    if (e.hp <= 0) continue;
    if (e.hide) continue;
    const d = Math.hypot(e.x - game.P.x, e.y - game.P.y);
    if (d < bd) {
      const da = Math.abs(angDiff(Math.atan2(e.y - game.P.y, e.x - game.P.x), a));
      if (da < 1.3 || d < 24) {
        bd = d;
        best = e;
      }
    }
  }
  if (best) a = Math.atan2(best.y - game.P.y, best.x - game.P.x);
  game.P.ang = a;
  game.P.dir = dirOf(a);
  game.P.combo = game.P.cT > 0 ? (game.P.combo + 1) % 3 : 0;
  const c = game.P.combo;
  game.P.atkDur = c === 2 ? 0.24 : 0.16;
  game.P.atk = game.P.atkDur;
  if (c === 0) {
    game.P.a0 = a - 1.5;
    game.P.a1 = a + 1.4;
  } else if (c === 1) {
    game.P.a0 = a + 1.5;
    game.P.a1 = a - 1.4;
  } else {
    game.P.a0 = a - 0.15;
    game.P.a1 = a + 0.15;
  }
  game.P.reach = (c === 2 ? 20 : 15.5) * stat.swordReach();
  game.P.dmg = (c === 2 ? stat.finisher() : 2) + stat.swordBonus();
  game.P.kb = c === 2 ? 1.8 : 1;
  const lv = c === 2 ? 170 : 90;
  game.P.lx = Math.cos(a) * lv;
  game.P.ly = Math.sin(a) * lv;
  game.P.lt = c === 2 ? 0.1 : 0.06;
  game.P.trail = [];
  game.P.hitSet = new Set();
  if (c === 2) swingGift(0);
  sfx.sword(c);
}

export function spinAttack() {
  game.P.spin = 0.36;
  game.P.atk = 0;
  game.P.hitSet = new Set();
  game.P.trail = [];
  game.P.dmg = (3 + stat.swordBonus()) * stat.spinMul();
  game.P.kb = 1.6;
  swingGift(1);
  // Sog (#93): Gegner im Umkreis werden herangezogen, mitten in die Klinge
  if (rank('pull'))
    for (const e of game.ents) {
      const dx = game.P.x - e.x,
        dy = game.P.y - e.y,
        d = Math.hypot(dx, dy);
      if (e.boss || e.hp <= 0 || d > 72 || d < 14) continue;
      e.kx = (dx / d) * 190;
      e.ky = (dy / d) * 190;
      e.kt = 0.16;
      burst(e.x, e.y, '#ffe0a0', 4, 40, 0.3, 1.5);
    }
  sfx.spin();
  game.shake = 0.1;
}

export function startRoll(ix, iy) {
  let a = game.P.ang;
  if (Math.hypot(ix, iy) > 0.3) a = Math.atan2(iy, ix);
  game.P.ang = a;
  game.P.dir = dirOf(a);
  game.P.roll = 0.3;
  game.P.rx = Math.cos(a) * 205;
  game.P.ry = Math.sin(a) * 205;
  game.P.rcd = stat.rollCooldown();
  game.P.atk = 0;
  game.P.spin = 0;
  game.P.charge = 0;
  game.P.queue = false;
  rollGift();
  sfx.roll();
}

export function useItem(ix = 0, iy = 0) {
  if (game.P.carry) return;
  const sel = game.S.sel;
  if (!game.S.items[sel]) return;
  if (sel === 'hook') return useHook();
  if (sel === 'magnet') return useMagnet();
  if (sel === 'jet') return useJet();
  if (isKit(sel)) return useKit(sel);
  if (sel === 'lantern') return useLantern();
  if (sel === 'boomerang') return useBoomerang(ix, iy);
  if (game.S.sel === 'bombs' && game.S.items.bombs) {
    if (game.S.bombs <= 0) {
      floatTxt(game.P.x, game.P.y - 14, 'Keine Bomben', '#fff');
      return;
    }
    if (game.bombsA.length >= 2) return;
    game.S.bombs--;
    const [fx, fy] = facingPt(10);
    game.bombsA.push({ x: fx, y: fy, t: 1.4 });
    sfx.place();
  } else if (game.S.sel === 'bow' && game.S.items.bow) {
    if (game.S.arrows <= 0) {
      floatTxt(game.P.x, game.P.y - 14, 'Keine Pfeile', '#fff');
      return;
    }
    if (game.shots.some((s) => s.pl && s.k !== 'blade')) return;
    game.S.arrows--;
    // Acht Richtungen (auch diagonal): Joystick, sonst die letzte Laufrichtung
    let a = Math.hypot(ix, iy) > 0.3 ? Math.atan2(iy, ix) : game.P.ang;
    a = Math.round(a / (Math.PI / 4)) * (Math.PI / 4);
    const v = [Math.cos(a), Math.sin(a)];
    game.shots.push({
      x: game.P.x + v[0] * 6,
      y: game.P.y + v[1] * 6,
      vx: v[0] * 260,
      vy: v[1] * 260,
      pl: 1,
      k: 'arrow',
      life: 1.5,
      dmg: 2,
    });
    sfx.bow();
  }
}

export function swapItem() {
  const av = USABLE.filter((n) => game.S.items[n]);
  if (!av.length) return;
  const i = av.indexOf(game.S.sel);
  game.S.sel = av[(i + 1) % av.length];
  sfx.place();
}
