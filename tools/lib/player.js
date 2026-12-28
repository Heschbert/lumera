/**
 * Testspieler (läuft im Browser, geladen von `tools/tester.mjs`): spielt Lumera wie ein Mensch am Handy.
 * Er steuert über den Bildschirm-Joystick, läuft jeden Weg, sieht Gefahr erst nach einer Schrecksekunde, verliert Leben
 * und fällt. Nichts wird übersprungen oder geschenkt; was er nicht selbst kann, landet in `log.skipped`.
 * Die Zeit läuft im Zeitraffer: `advance(n)` rechnet n Bilder und hält an, sobald ein Bild gewünscht ist (`shot`).
 */
import * as dialog from '/src/ui/dialog.js';
import { RH, RW, TS } from '/src/core/config.js';
import { armored } from '/src/entities/bosscore.js';
import { bestOpen } from '/tools/lib/explore.js';
import { fxTick, introOn, timeScale } from '/src/render/fx.js';
import { HALLS, HW } from '/src/world/halls.js';
import { hallDoors, solveHall } from '/tests/unit/helpers/halls.js';
import { inp } from '/src/input/input.js';
import { KINDS } from '/src/world/riddles.js';
import { KITS, next } from '/src/world/kits.js';
import { mainProgress } from '/src/game/quests.js';
import { npcShown } from '/src/world/epochs.js';
import { RIDDLES } from '/src/world/riddlebook.js';
import { SPOTS } from '/src/game/evening.js';
import { sceneOn } from '/src/game/beat.js';
import { sheltered } from '/src/world/storm.js';
import { wallBetween } from '/src/entities/physics.js';
import { visibleNpcs } from '/src/game/story.js';
import * as T from '/src/world/tiles.js';

const D = window.__dbg,
  DT = 1 / 30,
  /** Schrecksekunde, bis der Spieler auf eine Gefahr reagiert. */
  REACT = 0.22,
  /** Lesetempo: Zeichen je Sekunde, dazu ein Augenblick je Seite. */
  CPS = 18,
  PAGE = 0.7,
  DANGER = ['charge', 'dash', 'lunge', 'strike', 'spin', 'slam', 'rise'],
  DIRS = [
    [0, 1],
    [0, -1],
    [-1, 0],
    [1, 0],
  ];
const opt = { pick: 'first', to: 99 };
export const log = { stages: [], text: [], skipped: [], stop: '' };
let stage = null,
  shot = null,
  brain = null,
  finished = false;

// ---------- Uhr: Zeitraffer statt Echtzeit ----------
let now = performance.now(),
  timers = [],
  frames = [],
  ids = 1;
export function takeClock() {
  performance.now = () => now;
  window.setTimeout = (f, ms = 0, ...a) => (timers.push({ id: ids, at: now + ms, f, a }), ids++);
  window.clearTimeout = (id) => void (timers = timers.filter((t) => t.id !== id));
  window.requestAnimationFrame = (f) => (frames.push({ id: ids, f }), ids++);
  window.cancelAnimationFrame = (id) => void (frames = frames.filter((t) => t.id !== id));
  // Der Joystick wird mit gebauten Zeigern bedient, die der Browser nicht festhalten kann
  Element.prototype.setPointerCapture = () => {};
}
function runFrames() {
  const q = frames;
  frames = [];
  for (const { f } of q) f(now);
}

// ---------- Hände ----------
const joyEl = document.getElementById('joy');
let held = false;
const finger = (type, x, y) =>
  joyEl.dispatchEvent(
    new PointerEvent(type, { pointerId: 9, clientX: x, clientY: y, bubbles: true }),
  );
function stick(x, y) {
  const l = Math.hypot(x, y);
  if (l < 0.1) {
    if (held) finger('pointerup', 120, 260);
    held = false;
    return;
  }
  if (!held) finger('pointerdown', 120, 260);
  held = true;
  const k = Math.min(1, l) / l;
  finger('pointermove', 120 + x * k * 30, 260 + y * k * 30);
}

// ---------- Augen ----------
const tile = () => [Math.floor(D.P.x / TS), Math.floor(D.P.y / TS)];
const tAt = (x, y) => {
  const w = D.world;
  return x < 0 || y < 0 || x >= w.w || y >= w.h ? -1 : w.t[y * w.w + x];
};
const dist = (o) => Math.hypot(o.x - D.P.x, o.y - D.P.y);
/** Gegner, die gerade zählen. `skipFor`: hinter einer Mauer, der Spieler lässt sie eine Weile links liegen. */
const alive = () =>
  D.game.ents.filter((e) => e.hp > 0 && !e.hide && !(e.flee > 0) && !(skipFor.get(e) > D.game.tm));
const skipFor = new WeakMap();
const roomKey = () => D.game.room?.k;

/** Felder, auf denen Figuren oder Truhen stehen: Lio muss außen herum. Einmal je Bild gemerkt. */
let crowdAt = -1,
  crowd = new Set();
function crowded(x, y) {
  if (crowdAt !== now) {
    crowdAt = now;
    crowd = new Set();
    const w = D.world,
      shown = w.chests.filter((c) => !c.hidden || D.S.cleared[w.id + ':' + c.hidden]);
    for (const n of [...visibleNpcs(), ...shown])
      for (let b = -1; b < 2; b++)
        for (let a = -1; a < 2; a++) {
          const cx = Math.floor(n.x) + a,
            cy = Math.floor(n.y) + b;
          if (Math.abs(cx + 0.5 - n.x) < 0.7 && Math.abs(cy + 0.5 - n.y) < 0.7)
            crowd.add(cx + ',' + cy);
        }
  }
  return crowd.has(x + ',' + y);
}

/** Kosten, ein Feld zu betreten; 0 = geht nicht. */
function cost(x, y, goal) {
  const t = tAt(x, y),
    it = D.S.items;
  if (t < 0) return 0;
  if (goal && goal[0] === x && goal[1] === y) return 1;
  if (crowded(x, y)) return 0;
  if (t === T.BU || t === T.REED) return it.sword ? 4 : 0;
  if (t === T.BO || t === T.CR) return it.bombs && D.S.bombs > 0 ? 12 : 0;
  if (t === T.WA) return it.fins ? 1.4 : 0;
  if (t === T.VOR || t === T.EX || t === T.EN || t === T.CV || t === T.DOOR) return 0;
  return T.SOLID.has(t) ? 0 : 1;
}
/** Kürzester Weg (Dijkstra) von Lio zu einem Feld, für das `is` gilt. Liefert Felder oder null. */
function path(is, goal) {
  const w = D.world,
    s = tile(),
    I = (x, y) => y * w.w + x,
    seen = new Map([[I(...s), { c: 0, p: null, at: s }]]),
    rings = [[s]];
  for (let c = 0; c < rings.length && c < 4000; c++)
    for (const at of rings[c] || []) {
      const me = seen.get(I(...at));
      if (Math.round(me.c * 2) !== c) continue;
      if (is(at[0], at[1])) {
        const out = [];
        for (let q = me; q.p !== null; q = seen.get(q.p)) out.unshift(q.at);
        return out;
      }
      for (const [a, b] of DIRS) {
        const n = [at[0] + a, at[1] + b],
          k = cost(n[0], n[1], goal);
        if (!k) continue;
        const nc = me.c + k,
          old = seen.get(I(...n));
        if (old && old.c <= nc) continue;
        seen.set(I(...n), { c: nc, p: I(...at), at: n });
        (rings[Math.round(nc * 2)] ||= []).push(n);
      }
    }
  return null;
}

// ---------- Handlungen (Generatoren: ein `yield` je Bild) ----------
const rest = function* (s) {
  for (let i = 0; i < s / DT; i++) yield [0, 0];
};
const flick = function* (dx, dy) {
  yield [dx, dy];
  yield [dx, dy];
  yield [0, 0];
};
const pressA = function* () {
  inp.ap = 1;
  yield [0, 0];
};

let fear = 0;
/** Fluchtrichtung aus allem, was gleich trifft: [x, y, sofort] oder null. */
function danger() {
  const P = D.P;
  let ex = 0,
    ey = 0,
    roll = false;
  const away = (x, y, w, side) => {
    const l = Math.hypot(P.x - x, P.y - y) || 1;
    let ux = (P.x - x) / l,
      uy = (P.y - y) / l;
    if (side) [ux, uy] = [-uy, ux];
    ex += ux * w;
    ey += uy * w;
  };
  for (const e of alive()) {
    const d = dist(e);
    if (d < e.r + 70 && DANGER.includes(e.st)) (away(e.x, e.y, 1, true), (roll = true));
    else if (d < e.r + 40 && e.st === 'wind') {
      away(e.x, e.y, 1, e.mv === 'charge');
      if (e.tt < 0.25) roll = true;
    }
    if (e.boss && e.wave > 0 && d < 58 + e.r) (away(e.x, e.y, 2), (roll ||= e.wave < 0.3));
  }
  for (const s of D.game.shots) {
    if (s.mine || s.pl) continue;
    const d = dist(s);
    if (s.warn > 0 && d < (s.area || 14) + 10) (away(s.x, s.y, 1), (roll ||= s.warn < 0.2));
    else if (!s.warn && (s.vx || s.vy) && d < 40) {
      if ((P.x - s.x) * s.vx + (P.y - s.y) * s.vy <= 0) continue;
      const l = Math.hypot(s.vx, s.vy);
      ex -= s.vy / l;
      ey += s.vx / l;
      roll = true;
    }
  }
  return ex || ey ? [ex, ey, roll] : null;
}
/** Ein Bild kämpfen: ausweichen (nach der Schrecksekunde), sonst Abstand halten und zuschlagen. */
let swing = 0;
function fightFrame(foe) {
  const P = D.P,
    S = D.S,
    g = danger();
  if (S.pots > 0 && S.hp < S.max * 0.35) inp.hp = 1;
  fear = g ? fear + DT : 0;
  if (g && fear > REACT) {
    if (g[2] && P.rcd <= 0) inp.rp = 1;
    return [g[0], g[1]];
  }
  swing -= DT;
  const d = dist(foe),
    dx = (foe.x - P.x) / (d || 1),
    dy = (foe.y - P.y) / (d || 1);
  // Panzer: Wer das Werkzeug der Zeit hat, benutzt es
  if (foe.boss && armored(foe) && S.sel === 'fire' && S.items.fire && !(foe.shut > 0)) {
    const q = D.game.kit;
    if (q && !q.endless && !(q.s.fl > 0)) {
      const f = q.m.flatMap((r, y) => [...r].map((c, x) => [c, x, y])).filter((c) => c[0] === 'f'),
        at = f
          .map(([, x, y]) => ({
            x: (D.game.room.x * RW + 1.5 + x) * TS,
            y: (D.game.room.y * RH + 1.5 + y) * TS,
          }))
          .sort((a, b) => dist(a) - dist(b))[0];
      if (at) return [at.x - P.x, at.y - P.y];
    }
    const line = Math.min(Math.abs(foe.x - P.x), Math.abs(foe.y - P.y)) < foe.r + 4;
    if (d < foe.r + 22 && line && swing <= 0) {
      inp.bp = 1;
      swing = 0.4;
      return [dx, dy];
    }
    return d > foe.r + 14 ? [dx, dy] : [0, 0];
  }
  if (d < foe.r + 19 && swing <= 0) {
    inp.ap = 1;
    swing = 0.24;
    return [dx, dy];
  }
  if (d > foe.r + 17) return [dx, dy];
  return d < foe.r + 8 ? [-dx, -dy] : [0, 0];
}
/** Gegner in der Nähe zuerst. Kommt einer nicht näher (Wand dazwischen), geht der Spieler weiter. */
const fights = function* (near = 62) {
  const t0 = D.game.tm;
  let foe,
    at = [D.P.x, D.P.y],
    since = t0,
    turn = 1;
  while (
    D.game.tm - t0 < 90 &&
    (foe = alive()
      .filter((e) => dist(e) < near)
      .sort((a, b) => dist(a) - dist(b))[0])
  ) {
    // Mauer dazwischen: außen herum, oder, wenn kein Weg hinführt, stehen lassen
    if (!foe.boss && wallBetween(D.P.x, D.P.y, foe.x, foe.y, foe.fly)) {
      const [x, y] = [Math.floor(foe.x / TS), Math.floor(foe.y / TS)],
        way = path((a, b) => Math.abs(a - x) + Math.abs(b - y) < 2);
      if (!way?.length || way.length > 14 || D.game.tm - t0 > 20) {
        skipFor.set(foe, D.game.tm + 6);
        continue;
      }
      yield toward(way);
      continue;
    }
    // Truhe oder Säule im Weg: Wer nicht vom Fleck kommt, geht einen Bogen
    if (Math.hypot(D.P.x - at[0], D.P.y - at[1]) > 5 || dist(foe) < foe.r + 19)
      ((at = [D.P.x, D.P.y]), (since = D.game.tm));
    if (D.game.tm - since > 0.8) {
      const a = Math.atan2(foe.y - D.P.y, foe.x - D.P.x) + turn * 1.7;
      for (let t = 0; t < 0.55; t += DT) yield [Math.cos(a), Math.sin(a)];
      ((at = [D.P.x, D.P.y]), (since = D.game.tm), (turn = -turn));
      continue;
    }
    yield fightFrame(foe);
  }
};

/** Richtung zum nächsten Feld des Wegs; Ecken schneidet er nur, wo Platz ist. */
function toward(way) {
  const P = D.P,
    [cx, cy] = tile();
  let [x, y] = way[0];
  if (way[1]) {
    const [a, b] = way[1];
    if (a !== cx && b !== cy && cost(a, cy) === 1 && cost(cx, b) === 1 && cost(a, b) === 1)
      [x, y] = [a, b];
  }
  const dx = (x + 0.5) * TS - P.x,
    dy = (y + 0.5) * TS - P.y;
  // erst in die Spur, dann vorwärts, sonst bleibt Lio an Kanten hängen
  if (x !== cx && y === cy && Math.abs(dy) > 3) return [dx * 0.6, dy * 2.2];
  if (y !== cy && x === cx && Math.abs(dx) > 3) return [dx * 2.2, dy * 0.6];
  return [dx, dy];
}
/**
 * Hinlaufen, bis `is(x, y)` gilt. Kämpft unterwegs, schneidet Büsche, sprengt Brocken.
 * Liefert wahr, wenn angekommen; falsch, wenn kein Weg hinführt oder Lio hängen bleibt.
 */
const walk = function* (is, { goal, calm, until } = {}) {
  let at = [D.P.x, D.P.y],
    since = D.game.tm,
    tries = 0;
  const w = D.world;
  while (D.world === w) {
    if (until?.()) return true;
    if (!calm) yield* fights();
    if (D.world !== w) return true;
    const way = path(is, goal);
    if (!way) return false;
    if (!way.length) return true;
    if (Math.hypot(D.P.x - at[0], D.P.y - at[1]) > 14)
      ((at = [D.P.x, D.P.y]), (since = D.game.tm), (tries = 0));
    if (D.game.tm - since > 1.2 * (tries + 1) && tries < 3) {
      // klemmt: kurz in eine freie Richtung ausweichen, wie es jeder Spieler tut
      const a = (tries++ * 2 + 1) * 1.9;
      for (let i = 0; i < 9; i++) yield [Math.cos(a), Math.sin(a)];
      continue;
    }
    if (D.game.tm - since > 6) {
      if (!stage.stuck) want('haengt');
      stage.stuck = 1;
      note('hängt', `${D.world.id} ${tile()}`);
      return false;
    }
    const t = tAt(...way[0]),
      v = toward(way);
    if (t === T.BU || t === T.REED) {
      yield v;
      inp.ap = 1;
      yield* rest(0.2);
      continue;
    }
    if (t === T.BO || t === T.CR) {
      yield* bomb(way[0]);
      continue;
    }
    for (let i = 0; i < 3; i++) yield v;
  }
  return true;
};
const bomb = function* ([x, y]) {
  const S = D.S,
    was = S.sel,
    [cx, cy] = tile();
  S.sel = 'bombs';
  yield* flick(x - cx, y - cy);
  inp.bp = 1;
  yield [0, 0];
  for (let i = 0; i < 26; i++) yield [cx - x, cy - y];
  yield* rest(0.9);
  S.sel = was;
};
/** Neben einen Punkt (Felder) treten, hinsehen, A drücken. */
const use = function* (x, y) {
  for (let n = 0; n < 4; n++) {
    const ok = yield* walk((a, b) => {
      const d = Math.hypot(a + 0.5 - x, b + 0.5 - y);
      return d < 1.75 && d > 0.45;
    });
    if (!ok) return false;
    // herangehen, bis das Ziel in Griffweite ist
    for (let i = 0; i < 24; i++) {
      const dx = x * TS - D.P.x,
        dy = y * TS - D.P.y,
        d = Math.hypot(dx, dy);
      if (d < 15) break;
      yield [dx, dy];
    }
    yield* flick(x * TS - D.P.x, y * TS - D.P.y);
    const before = log.text.length + JSON.stringify(D.S.opened).length;
    yield* pressA();
    yield* rest(0.3);
    if (log.text.length + JSON.stringify(D.S.opened).length !== before || D.game.state === 'mini')
      return true;
  }
  return false;
};

// ---------- Rätsel ----------
/** Fackelrätsel: Der Spieler kennt die Regel und plant ab dem jetzigen Zustand (Breitensuche). */
function firePlan(q, from) {
  const K = KITS.fire,
    glut = q.def.glut || D.world.def?.glut,
    solid = (s, i) => {
      const c = q.m[Math.floor(i / 13)][i % 13],
        k = K.chars[c];
      return k ? k === 'pit' || (k === 'solid' && K.solid(q.m, s, i, i)) : c === '#';
    },
    s0 = { ...q.s },
    seen = new Set([JSON.stringify(s0) + from]);
  let layer = [{ s: s0, i: from, p: null }];
  while (layer.length && seen.size < 150000) {
    const nx = [];
    for (const o of layer)
      for (let d = 0; d < 4; d++) {
        const n = next(o.i, d);
        if (n < 0) continue;
        const act = solid(o.s, n),
          s = act ? K.act(q.m, o.s, o.i, d) : K.step(q.m, o.s, n, glut);
        if (!s) continue;
        const m = { s, i: act ? o.i : n, d, act, p: o };
        if (K.won(q.m, s)) {
          const out = [];
          for (let r = m; r.p; r = r.p) out.unshift(r);
          return out;
        }
        const k = JSON.stringify({ ...s, hit: 0 }) + m.i;
        if (seen.has(k)) continue;
        seen.add(k);
        nx.push(m);
      }
    layer = nx;
  }
  return null;
}
const puzzleFire = function* () {
  const q = D.game.kit,
    [ox, oy] = q.field ? [q.def.ox, q.def.oy] : [D.game.room.x * RW + 1, D.game.room.y * RH + 1];
  want('raetsel');
  D.S.sel = 'fire';
  for (let n = 0; n < 60 && D.game.kit === q && !q.solved; n++) {
    yield* fights();
    const [x, y] = tile(),
      i = (y - oy) * 13 + x - ox;
    if (x < ox || y < oy || x > ox + 12 || y > oy + 8) {
      if (!(yield* walk((a, b) => a >= ox && b >= oy && a <= ox + 12 && b <= oy + 8))) return false;
      continue;
    }
    const plan = firePlan(q, i);
    if (!plan) {
      note('Rätsel verfahren', q.k);
      return false;
    }
    if (n === 0) note('Rätsel', `${D.world.id} ${q.k}: kürzester Weg ${plan.length} Schritte`);
    // Nachdenken: einmal überlegen, dann zügig
    yield* rest(n ? 0.3 : 2 + plan.filter((m) => m.act).length);
    for (const m of plan) {
      if (alive().some((e) => dist(e) < 50)) break;
      if (m.act) {
        yield* flick(...[...DIRS[m.d]].map((v) => v * 0.5));
        D.S.sel = 'fire';
        inp.bp = 1;
        yield* rest(0.4);
        break;
      }
      const gx = (ox + (m.i % 13) + 0.5) * TS,
        gy = (oy + Math.floor(m.i / 13) + 0.5) * TS;
      for (let k = 0; k < 40 && Math.hypot(gx - D.P.x, gy - D.P.y) > 3; k++)
        yield [(gx - D.P.x) / 5, (gy - D.P.y) / 5];
      if (Math.hypot(gx - D.P.x, gy - D.P.y) > 5) break;
    }
  }
  return q.solved;
};
const puzzleHall = function* () {
  const id = D.world.id,
    H = HALLS[id],
    h = D.game.hall,
    [hx, hy] = H.k.split(',').map(Number),
    at = (i) => [hx * RW + 1 + (i % HW), hy * RH + 1 + Math.floor(i / HW)],
    [from, ...to] = hallDoors(id, D.DUN[id].doors),
    plan = solveHall(H, from, to);
  want('halle');
  note('Rätsel', `${id} Halle: ${plan.steps} Handgriffe`);
  yield* rest(4);
  for (const m of plan.path) {
    if (!m || m[1] === 'wait' || m[1] === 'self') return false;
    for (let n = 0; n < 3; n++) {
      const [x, y] = at(m[0]),
        was = JSON.stringify(h.st);
      if (!(yield* walk((a, b) => a === x && b === y))) return false;
      if (m.length === 1) break;
      const [u, v] = at(m[1]);
      yield* flick((u - x) * 0.5, (v - y) * 0.5);
      if (H.tool && H.tool !== 'any') ((D.S.sel = H.tool), (inp.bp = 1));
      else inp.ap = 1;
      yield* rest(1.8);
      if (JSON.stringify(h.st) !== was) break;
    }
  }
  return h.solved;
};

// ---------- Dungeon ----------
const dungeon = function* () {
  const w = D.world,
    H = HALLS[w.id],
    bad = new Set();
  let idle = 0,
    halls = 0;
  while (D.world === w && !finished) {
    yield [0, 0];
    const S = D.S,
      k = roomKey(),
      def = D.game.room?.def,
      n = alive().length;
    if (n) {
      yield* fights(400);
      continue;
    }
    const loot = D.game.pick.find((p) => !p.got && !bad.has(p));
    if (loot) {
      const [x, y] = [Math.floor(loot.x / TS), Math.floor(loot.y / TS)];
      if (!(yield* walk((a, b) => a === x && b === y))) bad.add(loot);
      yield* rest(0.2);
      if (D.game.pick.includes(loot) && (loot.tries = (loot.tries || 0) + 1) > 3) bad.add(loot);
      continue;
    }
    const kit = D.game.kit,
      pz = kit && kit.pz && !kit.solved && kit.w === w;
    if (pz && !bad.has(k)) {
      if (kit.id !== 'fire' || !(yield* puzzleFire())) {
        if (D.world !== w || D.game.state !== 'play') continue;
        if (kit.id !== 'fire') skip(`Rätselraum ${w.id} ${k}`, w.id + ':' + k + ':pz');
        bad.add(k);
      }
      continue;
    }
    // Halle: erst ein Bild später ist sie aufgebaut
    if (H && !D.game.hall && (k === H.k || k === H.east)) {
      yield* rest(0.1);
      if (!D.game.hall && ++idle > 20) return fail(`Halle ${w.id} baut sich nicht auf`);
      continue;
    }
    if (D.game.hall && !D.game.hall.solved && !bad.has(k)) {
      const h = D.game.hall,
        done = yield* puzzleHall();
      // hinausgelaufen (etwa im Kampf): Die Halle steht wieder auf Anfang, also noch einmal
      if (!done && (D.game.hall === h || (halls = halls + 1) > 3)) bad.add(k);
      continue;
    }
    const chest = bestOpen(w, S, path, bad);
    if (chest) {
      if (!(yield* use(chest.x, chest.y))) bad.add(chest.id);
      yield* rest(0.4);
      continue;
    }
    const inRoom = (a, b) => {
      const x = Math.floor(a / RW),
        y = Math.floor(b / RH),
        r = w.def.rooms[x + ',' + y],
        ix = a - x * RW,
        iy = b - y * RH;
      // nach einem Fall noch einmal zum Boss
      const seen = S.visited[`${w.id}:${x},${y}`],
        hall = H && x + ',' + y === H.k && !S.cleared[`${w.id}:${H.done}:pz`] && !bad.has(H.k);
      const open = r && (r.boss ? !S.done[w.id] : !seen || hall);
      return open && ix > 1 && iy > 1 && ix < RW - 2 && iy < RH - 2;
    };
    const boss = (a, b) => w.def.rooms[Math.floor(a / RW) + ',' + Math.floor(b / RH)]?.boss;
    const quiet = (a, b) => inRoom(a, b) && !boss(a, b);
    if (path(quiet)) {
      yield* walk(quiet, { until: () => roomKey() !== k && alive().length > 0 });
      continue;
    }
    // Türen, die sich mit A öffnen: Schlüssel oder Wächteramulett
    const door = w.doors.find(
      (d) =>
        !bad.has(d) &&
        d.tiles.some(([x, y]) => {
          const t = tAt(x, y),
            can = (t === T.LK && S.keys[w.id] > 0) || (t === T.BKD && S.bkeys[w.id]);
          return can && path((a, b) => Math.abs(a - x) + Math.abs(b - y) === 1);
        }),
    );
    if (door) {
      const [x, y] = door.tiles.find(([a, b]) =>
        path((p, q) => Math.abs(a - p) + Math.abs(b - q) === 1),
      );
      if (tAt(x, y) === T.BKD) want('waechtertor');
      yield* walk((a, b) => Math.abs(a - x) + Math.abs(b - y) === 1);
      const [a, b] = tile();
      yield* flick(x - a, y - b);
      yield* pressA();
      yield* rest(0.6);
      if (tAt(x, y) === T.LK || tAt(x, y) === T.BKD) bad.add(door);
      continue;
    }
    if (path((a, b) => inRoom(a, b))) {
      yield* walk((a, b) => inRoom(a, b));
      yield* rest(0.5);
      continue;
    }
    // zurück durch schon bekannte Räume führt `path` von selbst; geht nichts mehr, ist es eine Sackgasse
    if (def?.boss || ++idle < 40) {
      yield* rest(0.25);
      const [cx, cy] = [D.game.room.x * RW + 7, D.game.room.y * RH + 6];
      if (def?.boss) yield* walk((a, b) => a === cx && b === cy);
      continue;
    }
    return fail(`Dungeon ${w.id}: weiß im Raum ${k} nicht weiter`);
  }
};

// ---------- Große Spielszenen ----------
const RUN = {
  storm: function* (r) {
    const { CAVE } = await_.storm;
    while (D.game.run === r && !r.ending) {
      const goal =
        [
          ...r.fires.filter((f) => !f.on && f.x * TS > D.P.x - 40),
          ...r.last.filter((f) => !f.on),
        ].sort((a, b) => a.x - b.x)[0] || (r.won ? CAVE : r.last[0]);
      // Heult der Wind, sucht er Schutz und wartet den Stoß ab
      if (r.phase && !r.won && !r.lee) {
        const way = path((x, y) => sheltered(r.w, x + 0.5, y + 0.5));
        if (way && way.length && way.length < 9) {
          yield toward(way);
          continue;
        }
      }
      if (r.phase === 2 && r.lee && !r.won) {
        yield [0, 0];
        continue;
      }
      const foe = alive()
        .filter((e) => dist(e) < 30)
        .sort((a, b) => dist(a) - dist(b))[0];
      if (foe) {
        yield fightFrame(foe);
        continue;
      }
      const way = path((x, y) => Math.hypot(x + 0.5 - goal.x, y + 0.5 - goal.y) < 1.5);
      yield way?.length ? toward(way) : [goal.x * TS - D.P.x, goal.y * TS - D.P.y];
    }
  },
};
/** Waldpfad: dem Reh nach, durch die Schwaden rollen, Graulinge ansehen und schlagen, auf der Lichtung das Reh schützen. */
RUN.wood = function* (r) {
  const { BANDS, nearWay, onWay } = await_.wood;
  while (D.game.run === r && !r.ending) {
    const s = nearWay(D.P.x, D.P.y).s,
      toDeer = (e) => (e.prey ? Math.hypot(e.x - r.deer.x, e.y - r.deer.y) : dist(e)),
      foe = r.foes.filter((e) => e.hp > 0).sort((a, b) => toDeer(a) - toDeer(b))[0];
    if (foe) {
      yield fightFrame(foe);
      continue;
    }
    if (BANDS.some((b) => b > s && b - s < 34)) inp.rp = 1;
    const p = onWay(s + 26);
    yield [p.x - D.P.x, p.y - D.P.y];
  }
};
/** Katzenrevier: von Gras zu Gras, still stehen, sobald sie sich regt; danach nach Westen, Sprüngen ausweichen. */
RUN.lair = function* (r) {
  const { CAT, GRASS, NEST } = await_.lair,
    stops = [...GRASS, { x: NEST.x + 0.6, y: NEST.y + 0.6 }];
  let see = 0,
    was = '',
    pic = 0;
  const go = (x, y) => {
    const way = path((a, b) => a === Math.floor(x) && b === Math.floor(y));
    return way?.length ? toward(way) : [x * TS - D.P.x, y * TS - D.P.y];
  };
  while (D.game.run === r && !r.ending) {
    if (r.st !== was) ((was = r.st), want('revier-' + was));
    if (r.nap === 'look' && !pic) ((pic = 1), want('revier-blick'));
    if (r.st === 'sneak') {
      see = r.nap === 'calm' ? 0 : see + DT;
      const x = D.P.x / TS,
        next = stops.find((s) => s.x > x + 0.8);
      const slow = r.cover >= 0 && r.grass && r.nap === 'calm' && r.nt < 1;
      yield (r.told && see > REACT) || slow
        ? [0, 0]
        : next && x < CAT.x - 2
          ? go(next.x, next.y)
          : go(stops[3].x, stops[3].y);
    } else if (r.st === 'flee') {
      const g = danger();
      fear = g ? fear + DT : 0;
      if (g && fear > REACT) {
        if (g[2] && D.P.rcd <= 0) inp.rp = 1;
        yield [g[0], g[1]];
      } else if (opt.pick === 'last' && r.cat?.hp > 0) yield fightFrame(r.cat);
      else yield go(4.5, 9);
    } else yield [0, 0];
  }
};
/** Leere Arena: dem Lied nach, zu jedem im Sand, dann zu Morrhan. */
RUN.lied = function* (r) {
  while (D.game.run === r && !r.ending) {
    const b =
      r.body && !r.body.done ? r.body.o : r.i >= 3 ? r.m : r.i < 0 ? { x: 13.5, y: 34 } : null;
    if (r.i !== r.pic) ((r.pic = r.i), want('lied-' + r.i));
    yield b && Math.hypot(b.x * TS - D.P.x, b.y * TS - D.P.y) > 12
      ? [b.x * TS - D.P.x, b.y * TS - D.P.y]
      : [0, 0];
  }
};
const await_ = {
  lair: await import('/src/world/lair.js'),
  wood: await import('/src/world/wood.js'),
  storm: await import('/src/world/storm.js'),
};

// ---------- Der Kopf: Ziel lesen, hingehen ----------
const goalNow = () => {
  const m = mainProgress(D.S);
  if (!m.cur) return null;
  const at = typeof m.cur.at === 'function' ? m.cur.at(D.S) : m.cur.at;
  return { ch: m.ch, short: m.cur.short, at };
};
const nightOn = () => !!(D.game.evening || D.game.nightAct || D.game.flee || D.game.nightAldren);
/** Der letzte Abend und die Nacht der Leere: mit Mira gehen, zu ihr, mit ihr fliehen, zu Aldren. */
function nightWay() {
  const g = D.game,
    f = g.flee,
    n = (id) => D.world.npcs.find((q) => q.id === id),
    to = (x, y) => [x * TS - D.P.x, y * TS - D.P.y];
  if (g.evening) {
    if (g.evening.i !== g.evening.pic) ((g.evening.pic = g.evening.i), want('abend'));
    const s = SPOTS[g.evening.i];
    if (!s) return [0, 0];
    // erst zur Leiter, dann durch die Lücke in der Klippe
    return D.P.y < 61.3 * TS && Math.abs(D.P.x - 27.5 * TS) > 5 ? to(27.5, 60.6) : to(s.x, s.y);
  }
  if (f && !f.pic && f.t > 3) ((f.pic = 1), want('flucht'));
  if (f) return f.hand ? [1, (62 * TS - D.P.y) / 40] : f.hold > 0 ? [0, 0] : to(f.mira.x, f.mira.y);
  const m = n(g.nightAct ? 'mira' : 'aldren');
  return to(m.x, m.y);
}
const think = function* () {
  let miss = 0,
    last = '';
  while (!finished) {
    yield [0, 0];
    const w = D.world,
      r = D.game.run,
      g = goalNow();
    if (r && !r.over) {
      if (RUN[r.id]) yield* RUN[r.id](r);
      else return fail(`Spielszene „${r.id}“ kann der Testspieler noch nicht`);
      continue;
    }
    if (D.game.fadeDir || D.game.state !== 'play' || !g) continue;
    if (nightOn()) {
      while (nightOn() && D.game.state === 'play') yield nightWay();
      continue;
    }
    if (g.ch > opt.to) return void (finished = true);
    if (g.short !== last) ((last = g.short), (miss = 0));
    if (w.def) {
      yield* dungeon();
      continue;
    }
    if (++miss > 14) return fail(`kein Fortschritt bei „${g.short}“ (${w.id} ${tile()})`);
    yield* fights();
    let ok = true;
    if (w.id.startsWith('in:')) {
      const q = w.goal?.(D.S);
      if (q) ok = yield* use(...q);
      else {
        const k = w.t.indexOf(T.EX),
          e = [k % w.w, Math.floor(k / w.w)];
        ok = yield* walk((a, b) => a === e[0] && b === e[1], { goal: e });
      }
    } else if (typeof g.at === 'string') {
      if (g.at !== 'vortex' && !w.ent?.some((n) => n.d === g.at))
        return fail(`„${g.short}“: kein Eingang ${g.at} in ${w.id}`);
      const e = g.at === 'vortex' ? w.vortex : w.ent.find((n) => n.d === g.at),
        f = (w.fields || []).find(
          (q) =>
            !D.S.cleared[`${w.id}:${q.k}:pz`] && Math.hypot(q.ox + 6 - e.x, q.oy + 4 - e.y) < 14,
        );
      if (f) {
        const [sx, sy] = f.start || [6, 8];
        ok = yield* walk((a, b) => a === f.ox + sx && b === f.oy + sy);
        yield* rest(0.3);
        const q = D.game.kit;
        if (q && !q.solved) {
          if (q.id !== 'fire') skip(`Rätselfeld ${w.id} ${f.k}`, `${w.id}:${f.k}:pz`);
          else ok = yield* puzzleFire();
        }
      } else ok = yield* walk((a, b) => a === e.x && b === e.y, { goal: [e.x, e.y] });
    } else if (g.at) {
      const [x, y] = g.at,
        n = w.npcs
          .filter((q) => !q.hid && npcShown(q, D.S) && Math.hypot(q.x - x, q.y - y) < 1.6)
          .sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0],
        thing = Object.keys(w.acts || {})
          .map((k) => k.split(',').map((v) => +v + 0.5))
          .filter(([a, b]) => Math.hypot(a - x, b - y) < 1.6)
          .sort((p, q) => Math.hypot(p[0] - x, p[1] - y) - Math.hypot(q[0] - x, q[1] - y))[0];
      ok = yield* use(...(n ? [n.x, n.y] : thing || [x, y]));
      // Ziel ist ein Ort, an dem etwas beginnt (Tor, Lichtung): draufstellen
      if (!ok && !n)
        ok = yield* walk((a, b) => a === Math.floor(x) && b === Math.floor(y), {
          until: () => !!D.game.fadeDir,
        });
    } else return fail(`„${g.short}“ hat keinen Ort`);
    yield* rest(0.4);
    void ok;
  }
};

// ---------- Protokoll ----------
const r1 = (v) => Math.round(v * 10) / 10;
function want(name) {
  if (!shot) shot = `${String(log.stages.length).padStart(2, '0')}-${name}`;
}
const note = (what, tx = '') => stage?.notes.push(`${r1(D.game.tm)} s ${what}${tx && ': ' + tx}`);
function fail(tx) {
  log.stop = tx;
  // Lage beim Steckenbleiben: Wer oder was ist in der Nähe?
  const P = D.P,
    near = (o, k) => Math.hypot(o.x * k - P.x, o.y * k - P.y) < 48;
  log.where = {
    lio: [r1(P.x / TS), r1(P.y / TS)],
    welt: D.world.id,
    geloest: Object.keys(D.S.cleared).filter((k) => k.startsWith(D.world.id)),
    karte: D.world.def
      ? Array.from({ length: 12 }, (_, b) =>
          Array.from({ length: 30 }, (_, a) =>
            tAt(Math.floor(P.x / TS / RW) * 0 + a, Math.floor(P.y / TS / RH) * RH + b - 1),
          ).join(' '),
        )
      : undefined,
    figuren: visibleNpcs()
      .filter((n) => near(n, TS))
      .map((n) => `${n.id} ${r1(n.x)},${r1(n.y)}`),
    gegner: D.game.ents
      .filter((e) => e.hp > 0)
      .map((e) => `${e.t} ${r1(e.x / TS)},${r1(e.y / TS)} ${e.st} ${r1(e.hp)}`),
  };
  finished = true;
  shot = null;
  want('stopp');
}
/** Was der Testspieler nicht selbst spielen kann, gilt als gelöst und wird gemeldet. */
function skip(tx, key) {
  log.skipped.push(tx);
  D.S.cleared[key] = 1;
}
function begin(g) {
  stage = {
    ch: g.ch,
    name: g.short,
    from: D.game.tm,
    lauf: 0,
    kampf: 0,
    raetsel: 0,
    szene: 0,
    lesen: 0,
    leer: 0,
    weg: 0,
    boss: 0,
    zeichen: 0,
    seiten: 0,
    schaden: 0,
    treffer: {},
    falls: 0,
    tode: 0,
    hpMin: 1,
    notes: [],
  };
  log.stages.push(stage);
  calm = 0;
  pic = 1.2;
}
const asked = {};
let calm = 0,
  pic = 0,
  hp = 0,
  pos = null,
  page = null,
  falls = 0,
  deadAt = 0,
  bossSeen = null,
  fought = false,
  frozen = 0;

/** Dialog: lesen (Zeit nach Textlänge), weitertippen, antworten. */
let film = 3,
  hall = null,
  pictured,
  readTill = 0;
function readPage() {
  const d = dialog.dlg,
    p = d.pages[d.i];
  if (p !== page) {
    page = p;
    readTill = now + (PAGE + p.tx.length / CPS) * 1000;
    const s = PAGE + p.tx.length / CPS;
    stage.lesen += s;
    stage.zeichen += p.tx.length;
    stage.seiten++;
    calm = 0;
    log.text.push(`[${stage.ch} ${stage.name}] ${p.who ? p.who + ': ' : ''}${p.tx}`);
  }
  if (shot) return;
  if (d.n < p.tx.length) return dialog.dlgAdvance();
  if (now < readTill) return;
  const ch = [...document.querySelectorAll('#dlg .ch button')];
  if (!ch.length) return dialog.dlgAdvance();
  // Bild erst, wenn Text und Antworten ganz dastehen
  if (pictured !== p) {
    pictured = p;
    return want('frage');
  }
  const n = (asked[p.tx] = (asked[p.tx] || 0) + 1),
    tones = ch.some((b) => /tone-/.test(b.className)),
    // Übungshof ablehnen: Er ist freiwillig und hat eine eigene Steuerungsschule
    b = /Zeig mir im Hof/.test(p.tx)
      ? ch[ch.length - 1]
      : tones
        ? opt.pick === 'last'
          ? ch[ch.length - 1]
          : ch[0]
        : ch[(n - 1) % ch.length];
  now += 600;
  log.text.push('    » ' + b.innerText.replace(/\s+/g, ' '));
  b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
}
/** Minispiele: Feuerbohren von Hand, Denkrätsel zeigen und mit den Tipps des Spiels lösen. */
let rub = 0;
function playMini() {
  const m = window.__mini;
  if (!m) return;
  if (!m.seen) {
    m.seen = 1;
    m.t = 0;
    runFrames();
    want('spiel-' + m.id);
    if (m.riddle) {
      const r = RIDDLES[m.id],
        K = KINDS[r.kind];
      let s = K.init(r),
        n = 0;
      while (!K.won(r, s) && n++ < 40) s = K.tip(r, s);
      note('Denkrätsel', `${m.id}, ${n} Züge, nicht von Hand gespielt`);
      log.skipped.push(`Denkrätsel „${m.id}“ (${n} Züge)`);
      stage.raetsel += 5 + n * 3;
    }
    return;
  }
  m.t += DT;
  if (m.riddle) {
    if (m.t < 0.3) return;
    window.__mini = null;
    [...document.querySelectorAll('button')]
      .find((b) => b.innerText.trim() === 'Aufhören')
      ?.click();
    m.won(0);
    return;
  }
  if (m.id === 'fire' && (rub += DT) > 0.15) {
    rub = 0;
    m.d = !m.d;
    const code = m.d ? 'ArrowLeft' : 'ArrowRight';
    dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
    dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
  }
  if (m.t > 60) fail(`Minispiel ${m.id} nicht geschafft`);
}

function track() {
  const g = D.game,
    P = D.P,
    S = D.S,
    goal = goalNow();
  if (goal && goal.short !== stage?.name) begin(goal);
  if (!stage) return;
  if (pic > 0 && !g.fadeDir && !introOn() && (pic -= DT) <= 0) want('start');
  // Aus Sturm und Bosskampf mehrere Bilder: Dort steckt am meisten Bewegung
  if (g.state === 'play' && !dialog.dlg && !introOn() && (g.run || (g.boss && g.boss.hp > 0))) {
    if (!g.run) stage.boss += DT;
    if ((film -= DT) <= 0) ((film = 9), want(g.run ? 'szene' : 'bosskampf'));
  }
  if (S.hp < hp - 0.01) {
    const e = [...g.ents].filter((q) => q.hp > 0).sort((a, b) => dist(a) - dist(b))[0],
      by = e && dist(e) < 70 ? e.t : 'Umgebung';
    stage.schaden += hp - S.hp;
    stage.treffer[by] = (stage.treffer[by] || 0) + 1;
    calm = 0;
  }
  hp = S.hp;
  stage.hpMin = Math.min(stage.hpMin, Math.max(0, S.hp) / S.max);
  if (g.run && g.run.falls > falls) {
    stage.falls++;
    note('Rückschlag', `${g.run.id} bei ${tile()}`);
    want('rueckschlag');
  }
  falls = g.run?.falls || 0;
  if (g.boss && g.boss !== bossSeen && !introOn()) {
    bossSeen = g.boss;
    want('boss');
  }
  if (hall && hall !== g.hall && !hall.solved && S.hp > 0)
    note('Halle', 'verlassen, sie beginnt von vorn');
  hall = g.hall;
  if (pos && g.state === 'play') {
    const d = Math.hypot(P.x - pos[0], P.y - pos[1]);
    if (d < 12) stage.weg += d / TS;
  }
  pos = [P.x, P.y];
  if (dialog.dlg) return;
  const foe = alive().some((e) => dist(e) < 90);
  const kind =
    g.state === 'mini'
      ? 'raetsel'
      : g.fadeDir || introOn() || sceneOn() || g.glides?.length || g.state !== 'play'
        ? 'szene'
        : foe
          ? 'kampf'
          : (g.kit?.pz && !g.kit.solved) || (g.hall && !g.hall.solved)
            ? 'raetsel'
            : g.run
              ? 'szene'
              : 'lauf';
  // Spielbare Szenen (Schneesturm) zählen als Kampf und Spannung, nicht als Zusehen
  stage[kind === 'szene' && g.run && !g.fadeDir ? 'kampf' : kind] += DT;
  calm = kind === 'lauf' ? calm + DT : 0;
  stage.leer = Math.max(stage.leer, calm);
  if (foe && !fought && !g.run) ((fought = true), want('kampf'));
  if (!foe) fought = false;
}

/** Ein Bild. */
function step() {
  now += DT * 1000;
  const due = timers.filter((t) => t.at <= now);
  timers = timers.filter((t) => t.at > now);
  for (const t of due) t.f(...t.a);
  const g = D.game;
  if (g.state === 'mini') {
    playMini();
    runFrames();
    track();
    return;
  }
  if (g.state === 'dead') {
    if (!deadAt) {
      deadAt = now;
      stage.tode++;
      note('Gefallen', `${D.world.id} Raum ${roomKey() || tile()}, noch ${D.S.pots} Tränke`);
      want('gefallen');
      if (stage.tode >= 5) return fail(`fünfmal gefallen bei „${stage.name}“`);
    }
    D.update(DT);
    const b = document.getElementById('cont');
    if (b && now - deadAt > 3200) {
      b.click();
      deadAt = 0;
      brain = think();
    }
    return;
  }
  if (dialog.dlg) {
    stick(0, 0);
    readPage();
    D.update(DT);
    track();
    return;
  }
  const busy = g.fadeDir || introOn() || sceneOn() || g.state !== 'play';
  if (busy) stick(0, 0);
  else {
    const r = brain.next();
    stick(...(r.value || [0, 0]));
  }
  fxTick(DT, false);
  D.update(DT * timeScale());
  track();
  // Notbremse: Kommt der Spieler nie wieder an die Steuerung, hängt das Spiel
  frozen = busy && !dialog.dlg ? frozen + DT : 0;
  if (frozen > 45) fail(`45 s ohne Steuerung (${g.state}, ${D.world.id}, „${stage?.name}“)`);
  if (D.game.tm - stage.from > 600) fail(`über 10 Minuten bei „${stage.name}“`);
}
export function start(o) {
  Object.assign(opt, o);
  hp = D.S.hp;
  brain = think();
}
/** Bis zu n Bilder rechnen. Liefert { shot, finished }. */
export function advance(n) {
  shot = null;
  for (let i = 0; i < n && !shot && !finished; i++) step();
  if (shot) {
    // einmal wirklich zeichnen; eingeblendete Bilder stehen dabei schon ganz da
    if (D.game.memFx) D.game.memFx.t += 1;
    runFrames();
    runFrames();
  }
  return { shot, finished, tm: D.game.tm, stage: stage?.name };
}
