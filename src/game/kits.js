/**
 * Zeitwerkzeuge von Steinzeit (`fire`), Antike (`beam`), Seefahrt (`horn`), Moderne (`holo`) und Zukunft (`grav`).
 * Die Regeln stehen als reine Zustandsmaschinen in `world/kits.js`; hier werden sie an Lio, Kacheln und
 * Gegner angeschlossen. In den Rätselräumen ihres Dungeons (`def.kit`, `pz` = Baukasten) lösen sie Rätsel,
 * überall sonst sind sie Kampf- und Hilfswerkzeuge.
 *
 * Zustand des Raums: `game.kit` = { id, k, w, m, s, pz, solved }. Er beginnt bei jedem Betreten von vorn.
 */
import { noise, sfx, tone } from '../audio/audio.js';
import { RH, RW, TS } from '../core/config.js';
import { game } from '../core/state.js';
import { WEAK } from '../entities/bosscore.js';
import { burst, floatTxt, hitEnemy } from '../entities/combat.js';
import { setTile } from '../render/chunks.js';
import { GLUT, KITS, cell, goals, marks, plain, rays, solvable, starAt } from '../world/kits.js';
import { KFL, KSO, PIT, SOLID, WA } from '../world/tiles.js';
import { gateStep } from './gate.js';
import { store } from '../core/save.js';
import { mkEnemy } from '../entities/enemies.js';
import { blowBoats } from './drift.js';
import { hallSelf, hallUse } from './hall.js';
import { moment } from '../render/fx.js';
import { DIRV, fireAt, nearDoor, solveRoom } from './tools.js';

const COOL = 0.35,
  FLOAT_V = 230;
export const isKit = (id) => id in KITS;

const at = (x, y) => {
  const w = game.world;
  return x < 0 || y < 0 || x >= w.w || y >= w.h ? -1 : w.t[y * w.w + x];
};
const tileOf = () => [Math.floor(game.P.x / TS), Math.floor(game.P.y / TS)];
/**
 * Wo gerade gerätselt wird: im Raum eines Dungeons (`def.kit`) oder auf einem Feld draußen (`w.fields`, gesetzt mit
 * `k.field` in world/grow.js). `ox`, `oy` = Kachel des ersten Felds.
 */
function place() {
  const w = game.world,
    r = game.room;
  if (w.def)
    return w.def.kit && r
      ? {
          k: r.k,
          id: w.def.kit,
          ox: r.x * RW + 1,
          oy: r.y * RH + 1,
          m: r.def.m,
          pz: r.def.pz === w.def.kit,
          def: r.def,
        }
      : null;
  const [x, y] = tileOf(),
    f = w.fields?.find((q) => x > q.ox - 3 && y > q.oy - 3 && x < q.ox + 15 && y < q.oy + 11);
  return f ? { ...f, pz: true, field: 1, def: f } : null;
}
let org = { ox: 0, oy: 0 };
/** Feld (0…116) einer Weltkachel im aktuellen Raum, oder -1. */
const toCell = (x, y) => {
  if (!org) return -1;
  const a = x - org.ox,
    b = y - org.oy;
  return a < 0 || b < 0 || a > 12 || b > 8 ? -1 : b * 13 + a;
};
/** Weltkachel eines Felds. */
export const toTile = (i) => [org.ox + (i % 13), org.oy + Math.floor(i / 13)];
const mid = (i) => toTile(i).map((v) => (v + 0.5) * TS);
const lioOn = (x, y) =>
  Math.abs(game.P.x - (x + 0.5) * TS) < 12.5 && Math.abs(game.P.y - (y + 0.5) * TS) < 12.5;

/** Raum, den Lio für den Meisterstern noch einmal spielt, und Raum, in dem schon etwas erwacht ist. */
let again = '',
  woke = '';
const roomId = (k) => game.world.id + ':' + k;
export const starKey = (w, k) => 'mz_' + w + '_' + k.replace(',', '_');

function setup() {
  const r = place(),
    old = game.kit;
  game.kit = null;
  org = r;
  if (!r) return;
  const m = r.m || Array(9).fill('.............'),
    K = KITS[r.id],
    pz = r.pz,
    replay = again === roomId(r.k),
    solved = pz && !replay && !!game.S.cleared[roomId(r.k) + ':pz'];
  again = '';
  const s = solved ? K.done(m) : K.init(m);
  if (r.id === 'fire' && old?.w === game.world && !r.field) s.fl = old.s.fl;
  game.kit = {
    id: r.id,
    k: r.k,
    field: r.field,
    def: r.def,
    w: game.world,
    m,
    s,
    pz,
    solved,
    replay,
    n: 0,
    i: -1,
    from: [game.P.x, game.P.y],
  };
  if (pz && r.def.par) game.kit.star = starAt(r.def.par);
  // ohne Feuerstelle im Raum brennt die Fackel weiter
  game.kit.endless = r.id === 'fire' && !m.join('').includes('f');
  boats(true);
  sync();
}

/** Kacheln nach dem Zustand stellen; nichts wird fest, solange Lio darauf steht. */
function sync() {
  const q = game.kit,
    K = KITS[q.id],
    lio = toCell(...tileOf());
  q.m.forEach((row, y) =>
    [...row].forEach((c, x) => {
      const kind = K.chars[c];
      if (!kind || kind === 'pit') return;
      const i = y * 13 + x,
        [tx, ty] = toTile(i),
        free = q.field ? game.world.g[ty * game.world.w + tx] : KFL,
        want = kind === 'solid' && K.solid(q.m, q.s, i, lio) ? KSO : free;
      if (at(tx, ty) === want || (want === KSO && lioOn(tx, ty))) return;
      setTile(game.world, tx, ty, want);
    }),
  );
}

/** Neuer Zustand; `move`: Lio hat das Werkzeug benutzt (zählt als Zug). */
function apply(s, move = true) {
  const q = game.kit,
    K = KITS[q.id],
    had = marks(q.id, q.s);
  q.s = plain(s);
  sync();
  if (!q.pz || q.solved) return;
  if (move) q.n++;
  progress(q, had);
  if (!K.won(q.m, q.s)) {
    // Verfahren? Dann leuchtet „Raum neu“ auf (ui/roombtn.js), und ein Tipp sagt es
    q.dead = !solvable(q.id, q.m, q.s, s.at ?? toCell(...tileOf()));
    return;
  }
  q.dead = false;
  q.solved = true;
  if (q.field) solveField(q);
  else solveRoom(q.k);
  finish(q);
  if (q.id === 'holo') sync();
  const tx = !q.field && gateStep(q.k);
  if (tx) floatTxt(game.P.x, game.P.y - 34, tx, '#ffe680');
}

/** Rätselfeld draußen gelöst: merken, Truhe zeigen (`hidden: '<feld>:pz'`). */
function solveField(q) {
  game.S.cleared[roomId(q.k) + ':pz'] = 1;
  const c = game.world.chests.find((n) => n.hidden === q.k + ':pz');
  if (c) burst(c.x * TS, c.y * TS, '#ffe78a', 20, 60);
  sfx.secret();
  moment('solve');
  game.shake = 0.15;
  store();
}
/** Ist das Rätselfeld `k` der aktuellen Welt gelöst? */
export const fieldDone = (k) => !!game.S.cleared[roomId(k) + ':pz'];

const SCALE = [294, 349, 392, 440, 523, 587];
/** Ein Teilziel ist geschafft: Klang steigt mit jedem Schritt, Licht am Ziel; auf halbem Weg kann etwas erwachen. */
function progress(q, had) {
  const now = marks(q.id, q.s),
    all = goals(q.id, q.m).length;
  if (now.length <= had.length) return;
  for (const i of now.filter((v) => !had.includes(v))) {
    const [x, y] = mid(i);
    burst(x, y, '#ffe9a8', 18, 70, 0.7, 2.4, -30);
    game.parts.push({ x, y, vx: 0, vy: 0, life: 0.5, ml: 0.5, col: 'lring', sz: 60 });
    if (now.length < all) floatTxt(x, y - 12, `${now.length} von ${all}`, '#ffe680');
  }
  tone(SCALE[Math.min(now.length, 6) - 1], 0.35, 'sine', 0.045);
  const wake = q.def.wake;
  if (!wake || woke === roomId(q.k) || now.length < all / 2 || now.length >= all) return;
  woke = roomId(q.k);
  // Das Licht weckt, was hier geschlafen hat: weit weg von Lio, auf freiem Boden
  const free = [];
  q.m.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== '.' || x < 1 || x > 11 || y < 1 || y > 7) return;
      const [px, py] = mid(y * 13 + x),
        d = Math.hypot(px - game.P.x, py - game.P.y);
      if (d > 56) free.push([d, px, py]);
    }),
  );
  free.sort((a, b) => a[0] - b[0]);
  wake.forEach((t, n) => {
    const at = free[Math.floor(((n + 0.5) / wake.length) * free.length)];
    if (!at) return;
    const e = mkEnemy(t, at[1], at[2]);
    game.ents.push(e);
    burst(e.x, e.y, '#8a5ac8', 26, 80, 0.8, 3);
  });
  moment('shadow', game.P.x, game.P.y);
  floatTxt(game.P.x, noteY(game.P.y) - 12, 'Etwas ist aufgewacht!', '#d8a8ff');
}

/** Höhe einer Meldung über Lio; in den oberen Reihen eines Raums unter ihm, sonst schneidet der Bildrand sie ab. */
const noteY = (y) => (y % (RH * TS) < 4.5 * TS ? y + 30 : y - 22);

/** Gelöst: Zeitlupe und Licht. Mit wenigen Zügen gibt es den Meisterstern und eine Belohnung. */
function finish(q) {
  const S = game.S,
    P = game.P,
    key = starKey(game.world.id, q.k);
  const star = q.star && q.n <= q.star;
  if (star) moment('master', P.x, P.y);
  (star ? [392, 494, 587, 784] : [294, 370, 440]).forEach((f, n) =>
    tone(f, 0.5, 'sine', 0.04, 0, 0.12 + n * 0.11),
  );
  if (!star) {
    if (q.star) floatTxt(P.x, noteY(P.y), `Gelöst in ${q.n} Zügen`, '#fff3c4');
    return;
  }
  if (S.flags[key]) return floatTxt(P.x, noteY(P.y), '★ Meisterhaft!', '#ffd77a');
  S.flags[key] = 1;
  const rooms = Object.entries(game.world.def.rooms).filter(([, r]) => r.par),
    all = rooms.every(([k]) => S.flags[starKey(game.world.id, k)]);
  S.sparks = Math.min(9999, S.sparks + 30);
  S.ore += all ? 3 : 1;
  floatTxt(P.x, noteY(P.y), `★ Meisterhaft! +30 Funken, +${all ? 3 : 1} Gluterz`, '#ffd77a');
  store();
}

/** Fehlt in diesem gelösten Raum noch der Meisterstern? */
export const starOpen = () => {
  const q = game.kit;
  return !!(q?.star && q.solved && !game.S.flags[starKey(game.world.id, q.k)]);
};
/** Gelösten Raum für den Stern noch einmal spielen: Türen bleiben offen, beim Verlassen ist alles wieder gelöst. */
export const replayKit = () => (again = roomId(game.kit.k));

/** Laternenboote gleiten zu ihrem Feld (nur fürs Bild). */
function boats(jump, sunk = []) {
  const q = game.kit;
  if (q.id !== 'horn') return;
  q.b = q.s.b.map((v, j) => {
    const [x, y] = mid(v < 0 ? -1 - v : v),
      o = q.b?.[j];
    return jump || !o || sunk.includes(j) ? { x, y, tx: x, ty: y } : { ...o, tx: x, ty: y };
  });
}

/** Gegner vor Lio treffen: `len` weit, `side` breit. */
function front(len, side, fn) {
  const P = game.P,
    [dx, dy] = DIRV[P.dir];
  for (const e of game.ents) {
    if (e.hp <= 0 || e.hide) continue;
    const ex = e.x - P.x,
      ey = e.y - P.y,
      along = ex * dx + ey * dy;
    if (along > -6 && along < len + e.r && Math.abs(ex * dy) + Math.abs(ey * dx) < side + e.r)
      fn(e);
  }
}
const weak = (e, src) => !e.boss || (WEAK[e.t] || []).includes(src);

const USE = {
  fire(q, i, d) {
    const P = game.P,
      [dx, dy] = DIRV[d];
    const lit = !q || q.endless || q.s.fl > 0;
    if (!lit) {
      floatTxt(P.x, P.y - 16, 'Die Fackel ist aus', '#b8b0a8');
      return tone(150, 0.1, 'sine', 0.03);
    }
    for (let n = 0; n < 9; n++)
      burst(
        P.x + dx * (8 + n * 2),
        P.y - 2 + dy * (8 + n * 2),
        n % 2 ? '#ff8a3a' : '#ffd05a',
        1,
        34,
        0.4,
        2.6,
        -40,
      );
    noise(0.18, 0.05, 1300);
    front(22, 9, (e) => {
      hitEnemy(e, 2, P.x, P.y, 'fire', 1.2);
      if (!e.boss) e.burn = 2;
    });
    const s = q && i >= 0 && KITS.fire.act(q.m, q.endless ? { ...q.s, fl: 1 } : q.s, i, d);
    if (s) {
      const [x, y] = mid(s.hit),
        ice = cell(q.m, s.hit) === 'e';
      burst(x, y, ice ? '#d8f4ff' : '#ffb24a', 24, 70, 0.7, 2.6, ice ? 0 : -50);
      tone(ice ? 600 : 360, 0.25, 'sine', 0.04, ice ? -330 : 240);
      return apply({
        ...s,
        fl: ice ? s.fl : q.m.length && (q.def.glut || game.world.def?.glut || GLUT),
      });
    }
    const [tx, ty] = tileOf();
    if (!hallUse((tx + dx + 0.5) * TS, (ty + dy + 0.5) * TS, 'fire')) fireAt(tx + dx, ty + dy);
  },
  beam(q, i, d) {
    const P = game.P,
      [dx, dy] = DIRV[d],
      s = q && i >= 0 && KITS.beam.act(q.m, q.s, i, d);
    if (s?.shot) {
      const pts = [[P.x, P.y - 3], ...s.shot.map(mid)];
      game.kitFx = { k: 'ray', pts, t: 0.7 };
      tone(440, 0.3, 'triangle', 0.05, 220);
      const hit = new Set();
      for (const [x, y] of pts.slice(1))
        for (const e of game.ents) {
          if (e.hp <= 0 || e.hide || hit.has(e) || Math.hypot(e.x - x, e.y - y) > e.r + 9) continue;
          hit.add(e);
          hitEnemy(e, 3, P.x, P.y, 'beam', 0.6);
          if (!e.boss) e.stun = 1.4;
        }
      return apply(s);
    }
    if (s) {
      const [x, y] = mid(s.turned);
      burst(x, y, '#ffe6a0', 14, 60);
      tone(520, 0.12, 'square', 0.03, 200);
      return apply(s);
    }
    if (hallUse(P.x + dx * TS, P.y + dy * TS, 'beam')) return;
    // außerhalb des Strahls: Der Spiegel blendet, was vor Lio steht
    game.kitFx = { k: 'flash', x: P.x + dx * 12, y: P.y - 3 + dy * 12, d, t: 0.25 };
    tone(600, 0.12, 'triangle', 0.03, -150);
    front(64, 14, (e) => {
      if (e.boss) return;
      hitEnemy(e, 1, P.x, P.y, 'beam', 0.2);
      e.stun = Math.max(e.stun || 0, 1.3);
    });
  },
  horn(q, i, d) {
    const P = game.P,
      [dx, dy] = DIRV[d];
    tone(196, 0.5, 'sawtooth', 0.05, 30);
    tone(294, 0.45, 'triangle', 0.04, 40, 0.05);
    noise(0.6, 0.07, 700);
    game.kitFx = { k: 'wind', d, t: 0.8 };
    front(104, 22, (e) => {
      if (e.boss) return weak(e, 'horn') && hitEnemy(e, 1, P.x, P.y, 'horn', 0);
      hitEnemy(e, 1, P.x, P.y, 'horn', 2);
      e.kx = dx * 330;
      e.ky = dy * 330;
      e.kt = 0.24;
      e.stun = Math.max(e.stun || 0, 0.8);
    });
    for (const s of game.shots) if (!s.pl) s.life = 0;
    blowBoats(d);
    const s = q?.pz && !q.solved && KITS.horn.act(q.m, q.s, i, d);
    if (!s) return;
    const old = q.s.b.filter((v) => v < 0).length;
    for (const j of s.sunk) burst(q.b[j].x, q.b[j].y, '#6ac8ff', 20, 60);
    apply(s);
    boats(false, s.sunk);
    if (q.s.b.filter((v) => v < 0).length > old) tone(660, 0.25, 'sine', 0.05, 220, 0.25);
  },
  holo(q, i) {
    if (hallSelf('holo')) return;
    const P = game.P,
      shock = (x, y) => {
        burst(x, y, '#7af0ff', 22, 90, 0.5, 2.4);
        game.parts.push({ x, y, vx: 0, vy: 0, life: 0.35, ml: 0.35, col: 'lring', sz: 70 });
        for (const e of game.ents)
          if (e.hp > 0 && !e.hide && Math.hypot(e.x - x, e.y - y) < 36 + e.r) {
            hitEnemy(e, 3, x, y, 'holo', 1.2);
            if (!e.boss) e.stun = 1;
          }
      };
    const [tx, ty] = tileOf(),
      here = { x: (tx + 0.5) * TS, y: (ty + 0.5) * TS };
    if (q?.pz) {
      const s = KITS.holo.act(q.m, q.s, i);
      if (!s) return tone(150, 0.1, 'square', 0.03);
      const h = game.holo;
      if (s.h < 0) game.holo = null;
      else game.holo = { ...here, w: game.world, k: q.k };
      if (s.at !== undefined) {
        [P.x, P.y] = mid(s.at);
        P.inv = Math.max(P.inv, 0.5);
        q.i = s.at;
        shock(h.x, h.y);
        shock(here.x, here.y);
      }
      tone(s.h < 0 ? 400 : 700, 0.15, 'square', 0.03, s.h < 0 ? -200 : 300);
      return apply(s);
    }
    const h = game.holo;
    if (!h) {
      game.holo = { ...here, w: game.world, k: game.room?.k };
      return tone(700, 0.15, 'square', 0.03, 300);
    }
    if (Math.hypot(h.x - P.x, h.y - P.y) < 22) {
      game.holo = null;
      return tone(400, 0.15, 'square', 0.03, -200);
    }
    game.holo = { ...h, ...here };
    shock(h.x, h.y);
    shock(P.x, P.y);
    P.x = h.x;
    P.y = h.y;
    P.inv = Math.max(P.inv, 0.5);
    tone(700, 0.2, 'square', 0.03, 500);
  },
  grav(q, i, d) {
    const P = game.P,
      [dx, dy] = DIRV[d],
      [tx, ty] = tileOf();
    let s = null,
      ex = tx,
      ey = ty;
    if (hallUse(P.x + dx * TS, P.y + dy * TS, 'grav')) return;
    if (q?.pz) {
      s = KITS.grav.act(q.m, q.s, i, d);
      if (s) [ex, ey] = toTile(s.at);
    } else {
      const over = q?.id === 'grav';
      let lx = tx,
        ly = ty;
      for (let n = 0; n < (over ? 14 : 7); n++) {
        const x = lx + dx,
          y = ly + dy,
          t = at(x, y);
        if (t < 0 || t === WA || (SOLID.has(t) && !(over && t === PIT)) || nearDoor(x, y)) break;
        if (game.world.chests.some((c) => Math.floor(c.x) === x && Math.floor(c.y) === y)) break;
        lx = x;
        ly = y;
        if (t !== PIT) [ex, ey] = [x, y];
      }
    }
    if (ex === tx && ey === ty) {
      floatTxt(P.x, P.y - 16, 'Kein Halt', '#b8c4d8');
      return tone(150, 0.12, 'sine', 0.03);
    }
    tone(220, 0.35, 'sine', 0.05, 300);
    game.floatTo = { x: (ex + 0.5) * TS, y: (ey + 0.5) * TS, s, w: game.world, hit: new Set() };
  },
};

/** B mit einem Zeitwerkzeug. */
/** Rohre und Leitungen auf Feldern draußen: Werkzeug `tool` dreht das Stück vor Lio. Wahr, wenn eines da war. */
export function turnPipe(tool) {
  const q = game.kit,
    P = game.P;
  if (q?.id !== 'pipes' || q.def.tool !== tool || q.solved) return false;
  const i = toCell(...tileOf()),
    s = i >= 0 && KITS.pipes.act(q.m, q.s, i, P.dir);
  if (!s) return false;
  const [x, y] = mid(s.turned);
  burst(x, y, tool === 'jet' ? '#eef2f6' : '#9fe8ff', 14, 60);
  tone(tool === 'jet' ? 230 : 520, 0.14, 'square', 0.03, 90);
  apply(s);
  return true;
}

export function useKit(id) {
  const P = game.P;
  if (P.kitCd > 0 || game.floatTo) return;
  P.kitCd = COOL;
  if (game.run?.R.use) return game.run.R.use(game.run);
  const q = game.kit?.id === id ? game.kit : null;
  USE[id](q, q ? toCell(...tileOf()) : -1, P.dir);
}

/** Lio schwebt: keine Steuerung, kein Schaden, Gegner im Weg werden gerammt. */
export const floating = () => !!game.floatTo;
function floatTick(dt) {
  const f = game.floatTo,
    P = game.P;
  if (f.w !== game.world) return (game.floatTo = null);
  const gx = f.x - P.x,
    gy = f.y - P.y,
    d = Math.hypot(gx, gy),
    st = Math.min(d, FLOAT_V * dt);
  P.inv = Math.max(P.inv, 0.12);
  P.vx = P.vy = 0;
  if (d > 0.01) {
    P.x += (gx / d) * st;
    P.y += (gy / d) * st;
  }
  if (Math.random() < 0.7) burst(P.x, P.y + 6, '#b9a4ff', 1, 20, 0.4, 2);
  for (const e of game.ents) {
    if (e.hp <= 0 || e.hide || f.hit.has(e) || Math.hypot(e.x - P.x, e.y - P.y) > e.r + 9) continue;
    f.hit.add(e);
    hitEnemy(e, 3, P.x - gx, P.y - gy, 'grav', 1.6);
  }
  if (d - st > 0.01) return;
  P.x = f.x;
  P.y = f.y;
  game.floatTo = null;
  if (f.s && game.kit) {
    if (f.s.got.length > game.kit.s.got.length) sfx.secret();
    game.kit.i = f.s.at;
    apply(f.s);
  }
}

/** Rätselfeld draußen von vorn: alles zurück, Lio an seinen Rand. */
export function resetField() {
  const q = game.kit;
  if (!q?.field || q.solved) return;
  game.P.x = q.from[0];
  game.P.y = q.from[1];
  q.k = '';
  sfx.secret();
}

/** Raum neu beginnen (Menü). */
export const resetKit = () => {
  if (game.kit) game.kit.k = '';
};

/** Jedes Bild (aus `toolsTick`). */
export function kitTick(dt) {
  const P = game.P;
  if (P.kitCd > 0) P.kitCd -= dt;
  if (game.kitFx && (game.kitFx.t -= dt) <= 0) game.kitFx = null;
  if (game.floatTo) floatTick(dt);
  const h = game.holo,
    // im Rätsel zählt es zum Zustand (draußen: das Feld), sonst verschwindet es, wenn Lio weit weg ist
    far = h && !game.kit?.pz && Math.hypot(h.x - P.x, h.y - P.y) > 260;
  if (h && (h.w !== game.world || h.k !== (game.kit?.field ? game.kit.k : game.room?.k) || far))
    game.holo = null;
  const now = place();
  if (!now) return (game.kit = null);
  if (!game.kit || game.kit.k !== now.k || game.kit.w !== game.world) {
    game.holo = null;
    setup();
  }
  const q = game.kit;
  if (!q) return;
  if (q.b)
    for (const b of q.b) {
      b.x += (b.tx - b.x) * Math.min(1, dt * 5);
      b.y += (b.ty - b.y) * Math.min(1, dt * 5);
    }
  if (game.floatTo) return;
  const i = toCell(...tileOf());
  if (i === q.i || i < 0) return;
  q.i = i;
  const s = KITS[q.id].step(q.m, q.s, i, q.def.glut || game.world.def?.glut);
  if (s !== q.s) {
    const more = q.id !== 'fire';
    if (q.id === 'fire' && !s.fl && q.s.fl && !q.endless) {
      floatTxt(P.x, P.y - 18, 'Die Fackel erlischt', '#b8b0a8');
      noise(0.2, 0.04, 2400);
    }
    if (more) sfx.pick();
    apply(s, false);
  } else if (q.id === 'holo') sync();
}

/** Strahlen der Quellen im Raum als Punktlisten (fürs Bild). */
export function beamLines() {
  const q = game.kit;
  if (q?.id !== 'beam') return [];
  const src = [];
  q.m.forEach((row, y) => [...row].forEach((c, x) => 'v^<>'.includes(c) && src.push(y * 13 + x)));
  return rays(q.m, q.s).map((r, n) => [mid(src[n]), ...r.path.map(mid)]);
}
export { mid as cellMid };
