/**
 * Dampfstoß, Förderbänder, Öfen und Stampfer in der Zeche von Rußheim. Der Dampf treibt Glutloren drei Felder
 * weit, dreht Schaufelräder (kehrt die Bänder ihrer Farbe um) und wirft Gegner zurück. Ein Raum mit
 * `pz: 'band'` ist gelöst, wenn jeder Ofen eine Lore vom Band bekommen hat. Regeln: `world/band.js`,
 * Zeichnung: `render/band.js`.
 *
 * Zustand des Raums: `game.band` = { k, w, rev, lit, lores }. Er beginnt bei jedem Betreten von vorn.
 */
import { noise, sfx, tone } from '../audio/audio.js';
import { RH, RW, TS } from '../core/config.js';
import { game } from '../core/state.js';
import { WEAK } from '../entities/bosscore.js';
import { burst, floatTxt, hitEnemy, hurtPlayer } from '../entities/combat.js';
import { move } from '../entities/physics.js';
import { setTile } from '../render/chunks.js';
import { DIR, JET, beltDir, isBelt, jet } from '../world/band.js';
import { KIS, PIT, SOLID, WA } from '../world/tiles.js';
import { gateStep } from './gate.js';
import { hallUse } from './hall.js';
import { turnPipe } from './kits.js';
import { DIRV, nearDoor, solveRoom } from './tools.js';

/** Tempo der Bänder und einer angeblasenen Lore (Pixel je Sekunde). */
const BELT_V = 40,
  BLOW_V = 230,
  COOL = 0.45,
  BACK = 1.1;
/** Stampfer: Takt, davon Vorwarnung und Schlag in Sekunden. */
export const PRESS_T = 2.6,
  PRESS_WARN = 0.7,
  PRESS_HIT = 0.3;

const at = (x, y) => {
  const w = game.world;
  return x < 0 || y < 0 || x >= w.w || y >= w.h ? -1 : w.t[y * w.w + x];
};
/** Zeichen der Raumkarte im aktuellen Raum. */
export function sign(x, y) {
  const r = game.room;
  if (!r?.def.m) return '#';
  return r.def.m[y - r.y * RH - 1]?.[x - r.x * RW - 1] || '#';
}
const solvedRoom = () => !!game.S.cleared[game.world.id + ':' + game.room.k + ':pz'];

/** Steht Lio (auch nur mit der Schulter) auf dem Feld? */
const lioOn = (x, y) => {
  const P = game.P;
  return Math.abs(P.x - (x + 0.5) * TS) < 13 && Math.abs(P.y + 2 - (y + 0.5) * TS) < 13;
};

function free(x, y, belt) {
  const t = at(x, y),
    c = sign(x, y);
  if (c === 'F') return belt && !game.band.lit.has(x + ',' + y);
  if (t === PIT) return true;
  return t >= 0 && t !== WA && !SOLID.has(t) && c !== '#' && !nearDoor(x, y) && !lioOn(x, y);
}

function setup() {
  const r = game.room,
    m = r?.def.m,
    old = game.band;
  if (old && old.w === game.world)
    for (const l of old.lores) if (at(l.x, l.y) === KIS) put(l.x, l.y, false);
  game.band = null;
  if (!game.world.def?.band || !m) return;
  const b = { k: r.k, w: game.world, rev: {}, lit: new Set(), lores: [], ovens: 0, ok: false };
  const done = solvedRoom();
  game.band = b;
  m.forEach((row, yy) =>
    [...row].forEach((c, xx) => {
      const x = r.x * RW + 1 + xx,
        y = r.y * RH + 1 + yy;
      if (c === 'F') {
        b.ovens++;
        if (done) b.lit.add(x + ',' + y);
      }
      if (c !== 'K' || done) return;
      b.lores.push({ home: [x, y], x, y, px: (x + 0.5) * TS, py: (y + 0.5) * TS, v: 0, back: 0 });
      put(x, y, true);
    }),
  );
  b.ok = done;
}

/** Lore steht auf dem Feld (fest) oder nicht mehr. */
const put = (x, y, on) => setTile(game.world, x, y, on ? KIS : game.world.g[y * game.world.w + x]);

function send(l, x, y, v) {
  put(l.x, l.y, false);
  l.x = x;
  l.y = y;
  l.v = v;
  if (at(x, y) !== PIT && sign(x, y) !== 'F') put(x, y, true);
}

/** Lore ist auf ihrem Feld angekommen. */
function landed(l) {
  const b = game.band;
  if (sign(l.x, l.y) === 'F') {
    b.lit.add(l.x + ',' + l.y);
    b.lores = b.lores.filter((q) => q !== l);
    burst(l.px, l.py, '#ff9a3a', 30, 90, 0.8, 3, -50);
    tone(110, 0.5, 'sawtooth', 0.05, 60);
    noise(0.5, 0.08, 600);
    game.shake = Math.max(game.shake || 0, 0.18);
    if (game.room.def.pz === 'band' && b.lit.size >= b.ovens && !solvedRoom()) {
      b.ok = true;
      solveRoom(game.room.k);
      const tx = gateStep(game.room.k);
      if (tx) floatTxt(game.P.x, game.P.y - 22, tx, '#ffb24a');
    }
  } else if (at(l.x, l.y) === PIT) {
    l.back = BACK;
    burst(l.px, l.py, '#8a7a5a', 14, 50);
    noise(0.3, 0.07, 400);
  }
}

function loreTick(l, dt) {
  if (l.back > 0) {
    l.back -= dt;
    const [x, y] = l.home;
    if (l.back > 0) return;
    if (at(x, y) === KIS || lioOn(x, y)) return (l.back = 0.2);
    Object.assign(l, { x, y, px: (x + 0.5) * TS, py: (y + 0.5) * TS, v: 0, back: 0 });
    put(x, y, true);
    burst(l.px, l.py, '#ffb24a', 14, 50);
    return;
  }
  const gx = (l.x + 0.5) * TS - l.px,
    gy = (l.y + 0.5) * TS - l.py,
    d = Math.hypot(gx, gy);
  if (l.v > 0) {
    const s = Math.min(d, l.v * dt);
    if (d > 0) {
      l.px += (gx / d) * s;
      l.py += (gy / d) * s;
    }
    if (l.v === BLOW_V)
      for (const e of game.ents) {
        if (e.hp <= 0 || e.hide || l.hit?.has(e) || Math.hypot(e.x - l.px, e.y - l.py) > e.r + 9)
          continue;
        (l.hit ||= new Set()).add(e);
        hitEnemy(e, 4, l.px - gx, l.py - gy, 'steam', 1.6);
        if (!e.boss) continue;
        // Am Automaten zerspringt die Lore und kommt an ihrem Platz neu
        burst(l.px, l.py, '#ff8a3a', 30, 140, 0.7, 3);
        sfx.bomb();
        game.shake = 0.3;
        if (at(l.x, l.y) === KIS) put(l.x, l.y, false);
        l.back = 5;
        return;
      }
    if (d - s > 0.01) return;
    l.px = (l.x + 0.5) * TS;
    l.py = (l.y + 0.5) * TS;
    l.hit = null;
    l.v = 0;
    return landed(l);
  }
  const dir = beltDir(sign(l.x, l.y), game.band.rev);
  if (!dir) return;
  const [dx, dy] = DIR[dir];
  if (free(l.x + dx, l.y + dy, true)) send(l, l.x + dx, l.y + dy, BELT_V);
}

const what = (x, y) => {
  const t = at(x, y),
    c = sign(x, y);
  if (t === KIS) return 'lore';
  if (c === 'r' || c === 'b') return c;
  return t === PIT || t === WA || (t >= 0 && !SOLID.has(t)) ? 'open' : 'wall';
};

/** Was der Dampf gerade träfe (auch für die Zielmarke); halb versetzt zählt die Nachbarspur mit. */
export function aimJet() {
  if (!game.band) return null;
  const P = game.P,
    [dx, dy] = DIRV[P.dir],
    px = Math.floor(P.x / TS),
    py = Math.floor(P.y / TS),
    off = dx ? P.y / TS - py - 0.5 : P.x / TS - px - 0.5;
  for (const lat of [0, Math.abs(off) > 0.2 ? Math.sign(off) : 0]) {
    const h = jet(
      px + (dx ? 0 : lat),
      py + (dx ? lat : 0),
      dx,
      dy,
      what,
      (x, y) => free(x, y, false),
      (x, y) => at(x, y) === PIT,
    );
    if (h) return h;
  }
  return null;
}

/** B mit dem Dampfstoß. */
export function useJet() {
  const P = game.P;
  if (P.jetCd > 0) return;
  P.jetCd = COOL;
  const [dx, dy] = DIRV[P.dir];
  if (game.run?.R.use) return game.run.R.use(game.run);
  if (turnPipe('jet') || hallUse(P.x + dx * TS, P.y + dy * TS, 'jet'))
    return noise(0.3, 0.08, 1800);
  let reach = 0;
  while (
    reach < JET &&
    what(Math.floor(P.x / TS) + dx * (reach + 1), Math.floor(P.y / TS) + dy * (reach + 1)) ===
      'open'
  )
    reach++;
  noise(0.35, 0.1, 1800);
  tone(260, 0.2, 'sine', 0.03, 200);
  const h = aimJet(),
    len = h ? Math.hypot((h.x + 0.5) * TS - P.x, (h.y + 0.5) * TS - P.y) : (reach + 0.6) * TS;
  for (let i = 0; i < 16; i++) {
    const f = Math.random();
    game.parts.push({
      x: P.x + dx * (8 + f * len * 0.5) + (Math.random() - 0.5) * 6,
      y: P.y - 2 + dy * (8 + f * len * 0.5) + (Math.random() - 0.5) * 6,
      vx: dx * (70 + Math.random() * len * 1.6) + (Math.random() - 0.5) * 30,
      vy: dy * (70 + Math.random() * len * 1.6) + (Math.random() - 0.5) * 30 - 8,
      life: 0.45,
      ml: 0.45,
      col: 'rgba(235,240,245,.75)',
      sz: 3 + Math.random() * 3,
    });
  }
  const inJet = (o, r) => {
    const ex = o.x - P.x,
      ey = o.y - P.y,
      along = ex * dx + ey * dy;
    return along > -4 && along < len + r && Math.abs(ex * dy) + Math.abs(ey * dx) < r + 9;
  };
  for (const e of game.ents) {
    if (e.hp <= 0 || e.hide || !inJet(e, e.r)) continue;
    if (e.boss) {
      if ((WEAK[e.t] || []).includes('steam')) hitEnemy(e, 1, P.x, P.y, 'steam', 0);
      continue;
    }
    hitEnemy(e, 1, P.x, P.y, 'steam', 1.8);
    e.stun = Math.max(e.stun || 0, 0.9);
  }
  // Feindliche Geschosse zerstreut der Dampf
  for (const s of game.shots) if (!s.pl && inJet(s, 4)) s.life = 0;
  if (!h) return;
  if (h.wheel) {
    const b = game.band;
    b.rev[h.wheel] = !b.rev[h.wheel];
    b.spin = { [h.wheel]: game.tm };
    tone(180, 0.35, 'square', 0.035, b.rev[h.wheel] ? 220 : -80);
    burst((h.x + 0.5) * TS, (h.y + 0.5) * TS, h.wheel === 'r' ? '#ff7a6a' : '#6ab0ff', 14, 70);
    return;
  }
  const l = game.band.lores.find((q) => q.x === h.x && q.y === h.y && !(q.back > 0));
  if (!l || (h.tx === h.x && h.ty === h.y)) return tone(140, 0.08, 'square', 0.03);
  send(l, h.tx, h.ty, BLOW_V);
  noise(0.25, 0.06, 500);
}

/** Bänder nehmen alles mit, was am Boden steht. */
function carry(dt) {
  const b = game.band,
    P = game.P;
  const ride = (o, foot, mul, go) => {
    const x = Math.floor(o.x / TS),
      y = Math.floor((o.y + foot) / TS),
      d = isBelt(sign(x, y)) && beltDir(sign(x, y), b.rev);
    if (d) go(DIR[d][0] * BELT_V * mul * dt, DIR[d][1] * BELT_V * mul * dt);
  };
  const walk = (o) => (dx, dy) => (move(o, dx, 0), move(o, 0, dy));
  if (P.roll <= 0 && !(game.hook?.st === 'pull')) ride(P, 4, 1, walk(P));
  for (const e of game.ents)
    if (e.hp > 0 && !e.fly && !e.hide) ride(e, 4, e.boss ? 0.6 : 1, walk(e));
  for (const p of game.pick) if (!p.main) ride(p, 0, 1, (dx, dy) => ((p.x += dx), (p.y += dy)));
}

/** Takt eines Stampfers: Sekunden seit Beginn; Schlag am Ende der Vorwarnung. */
export const pressPhase = (x, y) => (game.tm + (x * 7 + y * 5) * 0.13) % PRESS_T;

function pressTick(dt) {
  const r = game.room;
  r.def.m.forEach((row, yy) =>
    [...row].forEach((c, xx) => {
      if (c !== 'H') return;
      const x = r.x * RW + 1 + xx,
        y = r.y * RH + 1 + yy,
        p = pressPhase(x, y);
      if (p < PRESS_WARN || p - dt >= PRESS_WARN) return;
      const cx = (x + 0.5) * TS,
        cy = (y + 0.5) * TS;
      burst(cx, cy + 5, '#b8b0a0', 8, 60, 0.4, 2);
      if (Math.hypot(game.P.x - cx, game.P.y - cy) < 130) noise(0.12, 0.05, 260);
      if (Math.abs(game.P.x - cx) < 11 && Math.abs(game.P.y + 2 - cy) < 11)
        hurtPlayer(2, cx, cy - 4);
      for (const e of game.ents)
        if (e.hp > 0 && !e.fly && !e.boss && Math.abs(e.x - cx) < 11 && Math.abs(e.y - cy) < 11)
          hitEnemy(e, 3, cx, cy - 4, 'comp', 0.5);
    }),
  );
}

/** Neustart des Raums (Menü, erneutes Betreten). */
export const resetBand = () => {
  if (game.band) game.band.k = '';
};

/** Jedes Bild (aus `toolsTick`). */
export function jetTick(dt) {
  const P = game.P;
  if (P.jetCd > 0) P.jetCd -= dt;
  const b = game.band,
    k = game.room?.k;
  if (!game.world.def?.band) return (game.band = null);
  if (!b || b.k !== k || b.w !== game.world) setup();
  if (!game.band) return;
  for (const l of [...game.band.lores]) loreTick(l, dt);
  carry(dt);
  pressTick(dt);
}
