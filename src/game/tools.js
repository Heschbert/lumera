/**
 * Werkzeuge (Enterhaken, Laterne, Kraftreif, Wendeflügel) und Raumrätsel
 * (Schiebeblöcke auf Druckplatten, Fackeln, Kristallschalter, Rätseltüren).
 *
 * Laufzeit-Zustand liegt in `game.hook`, `game.boom` und `game.P.carry`;
 * gelöste Rätsel stehen dauerhaft in `S.cleared['<welt>:<raum>:pz']`.
 */
import { moment } from '../render/fx.js';
import { gateTalk, gateTick } from './gate.js';
import { magnetBusy, magnetTick } from './magnet.js';
import { jetTick, resetBand } from './steamjet.js';
import { floating, kitTick, resetKit } from './kits.js';
import { doorFx } from './rooms.js';
import { move } from '../entities/physics.js';
import { bushCut } from './secrets.js';
import { noise, sfx, tone } from '../audio/audio.js';
import { RH, RW, TS } from '../core/config.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { burst, floatTxt, hitEnemy } from '../entities/combat.js';
import { setTile } from '../render/chunks.js';
import { say } from '../ui/dialog.js';
import {
  BKD,
  BLK,
  EIS,
  EX,
  KTOR,
  BU,
  CRY,
  CRYON,
  DRY,
  FO,
  HOOK_OVER,
  PIT,
  PLT,
  POST,
  REED,
  RK,
  SEAL,
  SOLID,
  TOL,
  TOU,
} from '../world/tiles.js';

const DIRV = [
  [0, 1],
  [0, -1],
  [-1, 0],
  [1, 0],
];
const HOOK_RANGE = 7.5 * TS;

const idx = (x, y) => y * game.world.w + x;
const tAt = (x, y) =>
  x < 0 || y < 0 || x >= game.world.w || y >= game.world.h ? -1 : game.world.t[idx(x, y)];
/** Boden unter einer Kachel (für Dungeons der Raumboden, draußen die Bodenschicht). */
const groundAt = (x, y) => game.world.g[idx(x, y)];

// ---------- Rätsel ----------

/** Schlüssel des Raums, in dem eine Kachel liegt (nur in Dungeons). */
function roomKeyOf(tx, ty) {
  if (!game.world.def) return null;
  return Math.floor(tx / RW) + ',' + Math.floor(ty / RH);
}

function roomTiles(k, fn) {
  const [rx, ry] = k.split(',').map(Number);
  for (let y = ry * RH + 1; y < ry * RH + RH - 1; y++)
    for (let x = rx * RW + 1; x < rx * RW + RW - 1; x++) fn(x, y, tAt(x, y));
}

/** Ist das Rätsel eines Raums erfüllt? */
export function puzzleSolved(k) {
  const def = game.world.def && game.world.def.rooms[k];
  if (!def || !def.pz) return false;
  if (def.pz === 'strom') return !!game.strom && game.strom.k === k && game.strom.ok;
  if (def.pz === game.world.def.kit) return !!game.kit && game.kit.k === k && game.kit.solved;
  if (def.pz === 'band') return !!game.band && game.band.k === k && game.band.ok;
  let ok = true,
    any = false;
  roomTiles(k, (x, y, t) => {
    if (def.pz === 'plates' && game.world.g[idx(x, y)] === PLT) {
      any = true;
      if (t !== BLK) ok = false;
    } else if (def.pz === 'torches' && (t === TOU || t === TOL)) {
      any = true;
      if (t === TOU) ok = false;
    } else if (def.pz === 'crystal' && (t === CRY || t === CRYON)) {
      any = true;
      if (t === CRY) ok = false;
    }
  });
  return any && ok;
}

/** Prüft das Rätsel im Raum der Kachel und löst es ggf. aus. */
function checkPuzzle(tx, ty) {
  const k = roomKeyOf(tx, ty);
  if (!k) return;
  const ck = game.world.id + ':' + k + ':pz';
  if (game.S.cleared[ck] || !puzzleSolved(k)) return;
  solveRoom(k);
}

/** Rätsel des Raums `k` gelöst: merken, Rätseltüren öffnen, Truhe zeigen. */
export function solveRoom(k) {
  const id = game.world.id;
  game.S.cleared[id + ':' + k + ':pz'] = 1;
  // Stahltor (`h`): fällt auf, sobald alle Hauptleitungen umgelegt sind
  const main = game.world.def.main;
  if (main && main.every((m) => game.S.cleared[id + ':' + m + ':pz']))
    for (const d of game.world.doors)
      if (d.ty === 'h') d.tiles.forEach(([x, y]) => setTile(game.world, x, y, FO, true));
  for (const d of game.world.doors) {
    if (d.ty === 'q' && (d.a === k || d.b === k)) {
      d.tiles.forEach(([x, y]) => setTile(game.world, x, y, FO, true));
      doorFx(d.tiles);
    }
  }
  const c = game.world.chests.find((c) => c.hidden === k + ':pz');
  if (c) burst(c.x * TS, c.y * TS, '#ffe78a', 20, 60);
  sfx.secret();
  game.shake = 0.15;
  store();
}

/** Setzt verschobene Blöcke eines ungelösten Raums an ihren Platz zurück. */
export function resetBlocks(k, force = false) {
  if (force) (resetBand(), resetKit());
  const w = game.world;
  if (!w.blocks || !w.def || !w.def.rooms[k]) return;
  if (!force && !['plates', 'strom'].includes(w.def.rooms[k].pz)) return;
  if (!force && game.S.cleared[w.id + ':' + k + ':pz']) return;
  const orig = w.blocks.filter((b) => b.k === k);
  if (!orig.length) return;
  game.strom = null;
  roomTiles(k, (x, y, t) => {
    if (t === BLK || t === EIS) setTile(w, x, y, groundAt(x, y));
  });
  orig.forEach((b) => setTile(w, b.x, b.y, b.t || BLK));
}

export function hitCrystal(tx, ty) {
  if (tAt(tx, ty) !== CRY) return false;
  // Zeitkristalle (#89): leuchten nur `timed` Sekunden (nicht gespeichert), bis alle zugleich brennen
  const k = roomKeyOf(tx, ty),
    def = k && game.world.def.rooms[k];
  const timed = def && def.timed && !game.S.cleared[game.world.id + ':' + k + ':pz'];
  setTile(game.world, tx, ty, CRYON, !timed);
  if (timed) (game.cryLit ||= {})[tx + ',' + ty] = { t: game.tm, max: def.timed, k, w: game.world };
  burst((tx + 0.5) * TS, (ty + 0.5) * TS, '#4ae0a0', 14, 60);
  tone(880, 0.15, 'triangle', 0.05, 300);
  tone(1320, 0.2, 'sine', 0.04, 0, 0.08);
  checkPuzzle(tx, ty);
  return true;
}

function burnDry(tx, ty) {
  setTile(game.world, tx, ty, groundAt(tx, ty), true);
  for (let i = 0; i < 3; i++)
    burst((tx + 0.5) * TS, (ty + 0.5) * TS, i ? '#ffb24a' : '#ff6a3a', 10, 50, 0.7, 2, -40);
  noise(0.4, 0.06, 1200);
}

/** Feuer an einer Kachel (Laterne, Bombe): entzündet Fackeln, verbrennt Gestrüpp. */
export function fireAt(tx, ty) {
  const t = tAt(tx, ty);
  if (t === TOU) {
    setTile(game.world, tx, ty, TOL, true);
    burst((tx + 0.5) * TS, ty * TS + 3, '#ffb24a', 12, 40);
    tone(520, 0.2, 'sawtooth', 0.03, 400);
    checkPuzzle(tx, ty);
    store();
    return true;
  }
  if (t === DRY) {
    burnDry(tx, ty);
    store();
    return true;
  }
  return false;
}

/** Schneidet Busch/Schilf an einer Kachel (Schwert, Wendeflügel). */
export function cutAt(tx, ty) {
  const t = tAt(tx, ty);
  if (t !== BU && t !== REED) return false;
  setTile(game.world, tx, ty, groundAt(tx, ty));
  if (t === BU) bushCut(tx, ty);
  burst((tx + 0.5) * TS, (ty + 0.5) * TS, t === REED ? '#a8c060' : '#5fbf55', 14, 70, 0.6, 2.2, 90);
  sfx.hit();
  if (Math.random() < 0.35)
    game.pick.push({
      k: Math.random() < 0.5 ? 'heart' : 'spark',
      v: 1,
      x: (tx + 0.5) * TS,
      y: (ty + 0.5) * TS,
      t: 0,
    });
  return true;
}

// ---------- Schiebeblöcke ----------

/** Liegt die Kachel auf oder direkt vor einer Tür / dem Ausgang? Dort darf kein Block hin. */
export const nearDoor = (x, y) => {
  const w = game.world;
  if (!w.def) return false;
  for (const [dx, dy] of [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const ax = x + dx,
      ay = y + dy;
    if (tAt(ax, ay) === EX) return true;
    if (w.doors && w.doors.some((d) => d.tiles.some(([a, b]) => a === ax && b === ay))) return true;
  }
  return false;
};

const pushFree = (x, y) => {
  const t = tAt(x, y);
  if (nearDoor(x, y)) return false;
  if (t < 0 || t === PIT) return t === PIT;
  if (SOLID.has(t) || t !== groundAt(x, y)) return false;
  if (game.world.chests.some((c) => Math.floor(c.x) === x && Math.floor(c.y) === y)) return false;
  return !game.ents.some(
    (e) => e.hp > 0 && Math.floor(e.x / TS) === x && Math.floor(e.y / TS) === y,
  );
};

/** Wird jedes Bild aufgerufen: drückt der Held lange genug gegen einen Block, rutscht er. */
/** Schiebeblock direkt vor dem Helden in Richtung v (mit etwas Spielraum zur Seite). */
function blockAhead(v) {
  const P = game.P;
  for (const off of [0, -6, 6]) {
    const tx = Math.floor((P.x + v[0] * 10 + (v[0] ? 0 : off)) / TS),
      ty = Math.floor((P.y + v[1] * 10 + (v[1] ? 0 : off)) / TS);
    if (tAt(tx, ty) === BLK) return [tx, ty];
  }
  return null;
}

/** Block um ein Feld in Richtung v schieben. @returns {boolean} bewegt? */
function pushBlock(tx, ty, v) {
  const nx = tx + v[0],
    ny = ty + v[1];
  if (roomKeyOf(nx, ny) !== roomKeyOf(tx, ty) || !pushFree(nx, ny)) {
    tone(140, 0.08, 'square', 0.03);
    game.P.pushFail = (game.P.pushFail || 0) + 1;
    return false;
  }
  setTile(game.world, tx, ty, groundAt(tx, ty));
  if (tAt(nx, ny) === PIT) {
    setTile(game.world, nx, ny, groundAt(nx, ny) === PIT ? FO : groundAt(nx, ny), true);
    burst((nx + 0.5) * TS, (ny + 0.5) * TS, '#8a7a5a', 16, 50);
    noise(0.3, 0.08, 500);
    floatTxt((nx + 0.5) * TS, ny * TS, 'Abgrund gefüllt', '#ffe9a8');
  } else {
    setTile(game.world, nx, ny, BLK);
    noise(0.22, 0.06, 400);
    burst((tx + 0.5) * TS, (ty + 0.5) * TS + 6, 'rgba(200,190,170,.7)', 6, 30);
  }
  checkPuzzle(nx, ny);
  return true;
}

/** A vor einem Schiebeblock: sofort schieben. */
export function tryPush() {
  const v = DIRV[game.P.dir];
  const b = blockAhead(v);
  if (!b || game.P.carry) return false;
  pushBlock(b[0], b[1], v);
  return true;
}

/**
 * Schieben durch Dagegenlaufen. Die Richtung kommt aus der stärkeren
 * Joystick-Achse (schräg drücken reicht), der Held rutscht dabei sanft
 * mittig vor den Block, und nach kurzer Zeit bewegt er sich.
 */
export function pushTick(dt, ix, iy) {
  const P = game.P;
  let v = null;
  if (Math.hypot(ix, iy) > 0.35)
    v = Math.abs(ix) >= Math.abs(iy) ? [Math.sign(ix), 0] : [0, Math.sign(iy)];
  const b = v && !P.carry ? blockAhead(v) : null;
  if (!b) {
    P.pushT = 0;
    return;
  }
  // mittig vor den Block rutschen
  if (v[0]) move(P, 0, ((b[1] + 0.5) * TS - P.y) * Math.min(1, dt * 12));
  else move(P, ((b[0] + 0.5) * TS - P.x) * Math.min(1, dt * 12), 0);
  P.pushT = (P.pushT || 0) + dt;
  if (P.pushT < 0.15) return;
  P.pushT = -0.1;
  pushBlock(b[0], b[1], v);
}

// ---------- Kraftreif ----------

/** Versucht, den schweren Stein vor dem Helden zu heben. */
export function tryLift(fx, fy) {
  const tx = Math.floor(fx / TS),
    ty = Math.floor(fy / TS);
  if (tAt(tx, ty) !== RK) return false;
  if (!game.S.items.glove) {
    say(['|Ein schwerer Stein. Mit bloßen Händen bewegt er sich keinen Millimeter.']);
    return true;
  }
  setTile(game.world, tx, ty, groundAt(tx, ty), true);
  game.P.carry = 1;
  tone(200, 0.15, 'square', 0.04, 200);
  store();
  return true;
}

export function throwCarry() {
  const P = game.P,
    v = DIRV[P.dir];
  P.carry = 0;
  game.shots.push({
    x: P.x + v[0] * 6,
    y: P.y - 8 + v[1] * 6,
    vx: v[0] * 190,
    vy: v[1] * 190,
    pl: 1,
    k: 'thrown',
    life: 0.5,
    dmg: 3,
  });
  noise(0.15, 0.06, 700);
}

// ---------- Türen mit besonderen Schlössern ----------

/** Hinweis am Wächtertor: in welcher Richtung das Amulett noch liegt. */
function amuletHint(w) {
  const base =
    'Ein Wächtertor mit einer runden, leeren Mulde. Kein Schlüssel passt hier – nur ein Wächteramulett.';
  const c = w.chests.find((c) => c.it === 'bkey' && !game.S.opened[c.id]);
  if (!c) return base;
  const dx = c.x - game.P.x / TS,
    dy = c.y - game.P.y / TS;
  const dir =
    Math.abs(dx) > Math.abs(dy) * 1.5
      ? dx > 0
        ? 'im Osten'
        : 'im Westen'
      : Math.abs(dy) > Math.abs(dx) * 1.5
        ? dy > 0
          ? 'im Süden'
          : 'im Norden'
        : (dy > 0 ? 'im Süd' : 'im Nord') + (dx > 0 ? 'osten' : 'westen');
  const how = c.id.endsWith(':c')
    ? ' Seine Wächter bewachen es – besiege sie, dann erscheint die Truhe.'
    : c.id.endsWith(':pz')
      ? ' Es liegt hinter einem Rätsel.'
      : '';
  return `${base} Es liegt ${dir} dieses Ortes.${how}`;
}

/** Wächtertor (Amulett) oder Schattensiegel (vier Linsen) vor dem Helden. */
export function tryLockDoor(fx, fy) {
  const tx = Math.floor(fx / TS),
    ty = Math.floor(fy / TS),
    t = tAt(tx, ty);
  if (t === KTOR) {
    gateTalk();
    return true;
  }
  if (t !== BKD && t !== SEAL) return false;
  const w = game.world,
    d = w.doors.find((d) => d.tiles.some(([a, b]) => a === tx && b === ty));
  const open = () => {
    (d ? d.tiles : [[tx, ty]]).forEach(([a, b]) => setTile(w, a, b, FO, true));
    doorFx(d ? d.tiles : [[tx, ty]]);
    if (t === SEAL) moment('shadow', fx, fy);
    sfx.door();
    burst(fx, fy, t === SEAL ? '#b06aff' : '#ffd24a', 20, 70);
    store();
  };
  if (t === BKD) {
    if (game.S.bkeys[w.id]) open();
    else say(['|' + amuletHint(w)]);
  } else if (game.S.lenses >= 4) {
    say(['|Die vier Linsen bündeln das Licht der Flammen. Das Schattensiegel zerspringt!']);
    game.S.flags.sealBroken = 1;
    open();
  } else {
    if (!game.S.flags.sealSeen) {
      game.S.flags.sealSeen = 1;
      store();
    }
    say([
      '|Ein Schattensiegel versperrt den Weg. Kaltes, violettes Licht pulsiert darin.',
      `|In der Mitte sind vier leere Fassungen – wie für Linsen geschliffen. (${game.S.lenses}/4)`,
      '|Vielleicht weiß jemand im Dorf mehr darüber.',
    ]);
  }
  return true;
}

// ---------- Enterhaken ----------

/**
 * Zielhilfe: Sucht in Blickrichtung (auch eine Kachel daneben, falls der Joystick nicht ganz
 * gerade war) einen Hakenpfosten, erreichbar nur über Lücken (Grube, Wasser). Findet sich dort
 * keiner, werden die anderen drei Richtungen geprüft – sonst steht man nach dem Hinhangeln
 * auf der anderen Seite fest, weil man sich nicht umdrehen kann, ohne in die Grube zu laufen.
 */
function aimHook() {
  const P = game.P,
    px = Math.floor(P.x / TS),
    py = Math.floor(P.y / TS),
    range = Math.floor(HOOK_RANGE / TS);
  const scan = (d, lat) => {
    const [vx, vy] = DIRV[d];
    for (let k = 1; k <= range; k++) {
      const x = px + vx * k - vy * lat,
        y = py + vy * k + vx * lat,
        t = tAt(x, y);
      if (t === POST) return k >= 2 || lat ? { x, y } : null;
      if (t < 0 || (SOLID.has(t) && !HOOK_OVER.has(t))) return null;
    }
    return null;
  };
  const order = [
    [P.dir, 0],
    [P.dir, -1],
    [P.dir, 1],
  ];
  for (let d = 0; d < 4; d++) if (d !== P.dir) order.push([d, 0]);
  for (const [d, lat] of order) {
    const hit = scan(d, lat);
    if (hit) return { d, lat };
  }
  return { d: P.dir, lat: 0 };
}

export function useHook() {
  if (game.hook) return;
  const { d, lat } = aimHook();
  game.P.dir = d;
  const v = DIRV[d];
  // seitlich versetzte Pfosten: Haken startet in der Spur des Pfostens
  const sx = game.P.x - v[1] * lat * TS,
    sy = game.P.y + v[0] * lat * TS;
  game.hook = { x: sx, y: sy - 2, vx: v[0], vy: v[1], d: 0, st: 'out', grab: null };
  tone(900, 0.08, 'square', 0.03, -400);
  noise(0.1, 0.04, 3000);
}

function hookTick(dt) {
  const h = game.hook,
    P = game.P;
  if (h.st === 'out') {
    const step = 330 * dt;
    h.d += step;
    h.x += h.vx * step;
    h.y += h.vy * step;
    const tx = Math.floor(h.x / TS),
      ty = Math.floor((h.y + 2) / TS),
      t = tAt(tx, ty);
    if (t === POST) {
      // Ziel: die Kachel direkt vor dem Pfosten, vom Helden aus gesehen
      const lx = tx - h.vx,
        ly = ty - h.vy;
      h.st = 'pull';
      h.tx = (lx + 0.5) * TS;
      h.ty = (ly + 0.5) * TS;
      h.x = (tx + 0.5) * TS;
      h.y = (ty + 0.5) * TS - 2;
      tone(1200, 0.05, 'square', 0.04);
      return;
    }
    if (t === CRY) hitCrystal(tx, ty);
    for (const e of game.ents) {
      if (e.hp > 0 && Math.hypot(e.x - h.x, e.y - h.y) < e.r + 4) {
        if (e.boss) hitEnemy(e, 1, P.x, P.y, 'hook', 0.3);
        else {
          e.stun = 1.6;
          hitEnemy(e, 1, P.x, P.y, 'hook', 0.4);
        }
        h.st = 'back';
        return;
      }
    }
    const p = game.pick.find((p) => !p.got && Math.hypot(p.x - h.x, p.y - h.y) < 9);
    if (p) {
      h.grab = p;
      h.st = 'back';
    }
    if (t < 0 || (SOLID.has(t) && !HOOK_OVER.has(t))) {
      h.st = 'back';
      burst(h.x, h.y, '#e8d0a0', 4, 40);
      tone(300, 0.05, 'square', 0.03);
    }
    if (h.d >= HOOK_RANGE) h.st = 'back';
  } else if (h.st === 'back') {
    const dx = P.x - h.x,
      dy = P.y - 2 - h.y,
      d = Math.hypot(dx, dy);
    if (d < 8) {
      game.hook = null;
      return;
    }
    const s = Math.min(d, 420 * dt);
    h.x += (dx / d) * s;
    h.y += (dy / d) * s;
    if (h.grab) {
      h.grab.x = h.x;
      h.grab.y = h.y;
      h.grab.t = Math.max(h.grab.t, 0.31);
    }
  } else if (h.st === 'pull') {
    const dx = h.tx - P.x,
      dy = h.ty - P.y,
      d = Math.hypot(dx, dy);
    P.inv = Math.max(P.inv, 0.1);
    P.vx = P.vy = 0;
    if (d < 4) {
      P.x = h.tx;
      P.y = h.ty;
      game.hook = null;
      return;
    }
    const s = Math.min(d, 240 * dt);
    P.x += (dx / d) * s;
    P.y += (dy / d) * s;
  }
}

/** Wird der Held gerade vom Haken gezogen? Dann keine Steuerung und keine Kollision. */
export const hookPulling = () =>
  magnetBusy() || floating() || (game.hook && game.hook.st === 'pull');

// ---------- Wendeflügel ----------

export function useBoomerang(ix, iy) {
  if (game.boom) return;
  let a = game.P.ang;
  if (Math.hypot(ix, iy) > 0.3) a = Math.atan2(iy, ix);
  game.boom = {
    x: game.P.x,
    y: game.P.y - 3,
    vx: Math.cos(a) * 210,
    vy: Math.sin(a) * 210,
    t: 0,
    back: false,
    hit: new Set(),
    grab: [],
  };
  noise(0.2, 0.04, 2200);
}

function boomTick(dt) {
  const b = game.boom,
    P = game.P;
  b.t += dt;
  if (Math.floor(b.t * 10) !== Math.floor((b.t - dt) * 10)) tone(700, 0.04, 'triangle', 0.015);
  if (!b.back && b.t > 0.48) b.back = true;
  if (b.back) {
    const dx = P.x - b.x,
      dy = P.y - 3 - b.y,
      d = Math.hypot(dx, dy);
    if (d < 9) {
      game.boom = null;
      return;
    }
    b.vx = (dx / d) * 240;
    b.vy = (dy / d) * 240;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  const tx = Math.floor(b.x / TS),
    ty = Math.floor(b.y / TS),
    t = tAt(tx, ty);
  hitCrystal(tx, ty);
  cutAt(tx, ty);
  if (!b.back && t >= 0 && SOLID.has(t) && !HOOK_OVER.has(t)) {
    b.back = true;
    burst(b.x, b.y, '#e8d0a0', 4, 40);
  }
  for (const e of game.ents) {
    if (e.hp > 0 && !b.hit.has(e) && Math.hypot(e.x - b.x, e.y - b.y) < e.r + 5) {
      b.hit.add(e);
      if (!e.boss) e.stun = 2;
      hitEnemy(e, 1, b.x - b.vx * 0.1, b.y - b.vy * 0.1, 'boom', 0.5);
      b.back = true;
    }
  }
  for (const p of game.pick)
    if (!p.got && !b.grab.includes(p) && Math.hypot(p.x - b.x, p.y - b.y) < 10) b.grab.push(p);
  for (const p of b.grab) {
    p.x = b.x;
    p.y = b.y;
    p.t = Math.max(p.t, 0.31);
  }
}

// ---------- Laterne ----------

export function useLantern() {
  const P = game.P,
    v = DIRV[P.dir];
  let did = false;
  for (const d of [10, 20]) {
    const tx = Math.floor((P.x + v[0] * d) / TS),
      ty = Math.floor((P.y + v[1] * d) / TS);
    if (fireAt(tx, ty)) {
      did = true;
      break;
    }
  }
  burst(P.x + v[0] * 12, P.y + v[1] * 12 - 2, '#ffb24a', did ? 4 : 8, 30, 0.4);
  if (!did) tone(400, 0.12, 'sawtooth', 0.02, 200);
}

/** Pro Bild: Haken und Wendeflügel bewegen. */
export function toolsTick(dt) {
  if (game.hook) hookTick(dt);
  if (game.boom) boomTick(dt);
  magnetTick(dt);
  jetTick(dt);
  kitTick(dt);
  gateTick();
}

/** Nach Weltwechsel: laufende Werkzeuge verwerfen. */
export function resetTools() {
  game.hook = null;
  game.boom = null;
  game.slide = game.strom = game.magFx = game.magPull = game.band = null;
  game.kit = game.holo = game.floatTo = game.kitFx = null;
  game.ironBack = [];
  if (game.P) {
    if (game.P.carry) floatTxt(game.P.x, game.P.y - 14, 'Stein fallen gelassen', '#fff');
    game.P.carry = 0;
  }
}

export { DIRV };

/** Jedes Bild: Zeitkristalle erlöschen wieder, solange ihr Rätsel nicht gelöst ist (#89). */
export function crystalTick() {
  const lit = game.cryLit;
  if (!lit) return;
  for (const [key, c] of Object.entries(lit)) {
    // Welt verlassen: der Dungeon wird beim Betreten neu aufgebaut, die Kristalle sind dann ohnehin aus
    if (c.w !== game.world) {
      delete lit[key];
      continue;
    }
    if (game.S.cleared[game.world.id + ':' + c.k + ':pz']) {
      // gelöst: jetzt dauerhaft
      const [x, y] = key.split(',').map(Number);
      setTile(game.world, x, y, CRYON, true);
      delete lit[key];
      continue;
    }
    if (game.tm - c.t < c.max) continue;
    const [x, y] = key.split(',').map(Number);
    if (tAt(x, y) === CRYON) {
      setTile(game.world, x, y, CRY);
      burst((x + 0.5) * TS, (y + 0.5) * TS, '#6a8a7a', 8, 30);
      tone(330, 0.12, 'sine', 0.03, -120);
    }
    delete lit[key];
  }
}
