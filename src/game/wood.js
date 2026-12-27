/**
 * Kapitel 0: der Waldpfad zum Moostempel (`world/wood.js`), zugleich die erste Übung. Ein Reh läuft vor Lio her, und
 * jeder Abschnitt bringt genau eines bei, ohne das Spiel anzuhalten (Zuruf unten im Bild, `r.call`):
 *   folgen → durch einen Staubschwaden rollen → ein Grauling vor ihm: zuschlagen → einer hinter ihm: umdrehen
 *   → unter der Eiche kippt der Wald, einer vorn, einer hinten → Lichtung: zwei wollen das Reh.
 * Ein zerschlagener Grauling gibt seiner Umgebung die Farbe zurück (`r.pools`). Erreicht einer das Reh, steht es für
 * immer grau am Weg (`c0_deer` gerettet, `c0_deer_lost` verloren).
 */
import { noise, playScene, sfx, tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst } from '../entities/combat.js';
import { mkEnemy } from '../entities/enemies.js';
import { say } from '../ui/dialog.js';
import {
  BANDS,
  BAND_R,
  FIRST,
  GLADE_S,
  LONG,
  SECOND,
  TURN,
  WOOD_W,
  genWood,
  nearWay,
  onWay,
} from '../world/wood.js';
import { enterWorld } from './flow.js';
import { endRun, halt } from './run.js';

/** Tempo der Graulinge: von hinten etwas schneller als Lio, auf das Reh zu langsam. */
const CREEP = 112,
  STALK = 19,
  /** So weit läuft das Reh voraus. */
  LEAD = 92,
  /** Sekunden, in denen ein Grauling aus dem Boden wächst. */
  RISE = 0.8;
const ease = (a, b, k) => a + (b - a) * Math.min(1, k);

/** Zuruf unten im Bild; `sub` kleiner darunter. */
const call = (r, tx, sub = '', life = 4) => (r.call = { tx, sub, t: 0, life });
const quiet = (r) => r.call && (r.call.life = Math.min(r.call.life, r.call.t + 0.4));

export const wood = {
  flag: 'c0_wood',
  dir: 2,
  gen: genWood,
  gate: (S, w, x, y) =>
    w.id === 'over' &&
    S.items.sword &&
    !S.flags.c0_wood &&
    !S.done.moss &&
    !S.flags.c0_night &&
    Math.abs(x - 19) < 5 &&
    y > 15 &&
    y < 29,
  init: () => ({
    s: 0,
    look: 0,
    pale: 0,
    edge: (WOOD_W + 8) * TS,
    pools: [],
    bits: [],
    foes: [],
    done: {},
    bump: [],
    deer: { s: 70, x: 0, y: 0, v: 0, gait: 0, up: 0, head: 0, left: true, idle: 0, st: 0, off: 0 },
  }),
  begin(r) {
    call(r, 'Ein Reh. Es kennt den Weg.', 'Folge ihm', 5);
  },
  tick(r, dt) {
    const P = game.P;
    r.s = nearWay(P.x, P.y).s;
    // Die Kamera schaut voraus; ist einer hinter Lio, schaut sie zurück, sonst stünde er unter den Tasten rechts
    const behind = r.foes.some((e) => !e.prey && nearWay(e.x, e.y).s < r.s - 24);
    r.look = ease(r.look, behind ? 52 : r.pair && !r.free ? 10 : -16, dt * (behind ? 3 : 1.2));
    if (r.call && (r.call.t += dt) > r.call.life) r.call = null;
    // Das Grau rollt nach; nach der Eiche ist es überall
    r.edge = Math.min(r.edge, P.x + 150);
    if (r.turn) r.pale = Math.min(1, r.pale + dt / 3.4);
    for (const p of r.pools) p.t += dt;
    bits(r, dt);
    deer(r, dt);
    bands(r);
    for (const e of [...r.foes]) if (e.hp <= 0) shatter(r, e);
    script(r);
    if (r.free && r.s > LONG - 26) endRun();
  },
  reset(r) {
    // Zurück am Halt: Was danach kommt, beginnt von vorn
    r.foes = [];
    r.pair = null;
    for (const k of Object.keys(r.done))
      if (r.done[k] >= nearWay(r.at.x * TS, r.at.y * TS).s - 4) delete r.done[k];
    if (r.deer.st !== 2)
      Object.assign(r.deer, { s: nearWay(r.at.x * TS, r.at.y * TS).s + 60, v: 0 });
  },
  land(r) {
    game.S.flags[r.deer.st === 1 ? 'c0_deer' : 'c0_deer_lost'] = 1;
    const e = game.over.ent.find((n) => n.d === 'moss'),
      x = e.x + 0.5,
      y = e.y + 2.6;
    enterWorld(game.over, x, y, 1);
    game.S.pos = { x, y };
    say([
      r.deer.st === 1
        ? '|Der Moostempel. Hinter dir raschelt es noch einmal, leicht und schnell. Das Reh ist fort, und es hat seine Farbe behalten.'
        : '|Der Moostempel. Das Reh steht noch am Weg, grau bis in die Augen. Es weiß nicht mehr, dass es laufen kann.',
    ]);
  },
};

/** Einmalige Ereignisse nach Strecke; jedes setzt vorher einen Halt. */
function at(r, id, s) {
  if (r.done[id] !== undefined || r.s < s) return false;
  r.done[id] = s;
  const p = onWay(Math.max(0, s - 6));
  halt(r, p.x / TS, p.y / TS);
  return true;
}

function script(r) {
  if (at(r, 'roll', BANDS[0] - 96)) call(r, 'Staub liegt über dem Weg.', 'Roll hindurch: Rolle', 9);
  if (at(r, 'one', FIRST)) {
    rise(r, r.s + 74, 1);
    call(r, 'Ein Grauling. Angesehen steht er still.', 'Geh hin und schlag zu: A', 9);
  }
  if (r.done.one !== undefined && !r.foes.length && at(r, 'two', SECOND)) {
    rise(r, r.s - 60, 0); // nah genug, dass ihn die Tasten rechts nicht verdecken
    call(r, 'Hinter dir!', 'Dreh dich um, bevor er da ist', 6);
  }
  if (at(r, 'turn', TURN)) {
    turn(r);
    call(r, 'Der ganze Wald …', '', 3.2);
  }
  if (r.turn && r.pale > 0.75 && r.s < BANDS[1] - 60 && at(r, 'both', TURN)) {
    rise(r, r.s + 82, 1);
    rise(r, r.s - 62, 0);
    call(r, 'Einer vor dir, einer hinter dir.', '', 4);
  }
  if (at(r, 'roll2', BANDS[1] - 80)) call(r, 'Noch ein Schwaden.', '', 2.6);
  if (r.done.glade === undefined && r.deer.s > GLADE_S - 6 && at(r, 'glade', GLADE_S - 118))
    glade(r);
  if (r.pair && !r.free) gladeTick(r);
}

/** Ein Grauling wächst aus dem Boden, bei Strecke `s`; `front`: Lio sieht ihn kommen. */
function rise(r, s, front, o = {}) {
  const p = o.x === undefined ? onWay(Math.max(8, s)) : o,
    e = mkEnemy('grau', p.x, p.y);
  Object.assign(e, {
    thru: 1,
    sp: o.prey ? STALK : CREEP,
    cool: RISE + (front ? 0 : 0.35),
    born: game.tm,
  });
  if (o.prey) e.prey = o.prey;
  e.hp = e.max = Math.min(e.max, 1);
  game.ents.push(e);
  r.foes.push(e);
  burst(p.x, p.y + 6, '#8a8a96', 22, 46, 1, 2.6);
  noise(0.8, front ? 0.05 : 0.08, 280);
  tone(110, 0.8, 'sine', 0.045, -40);
  return e;
}

/** Er zerspringt, und wo er stand, kehrt die Farbe zurück. */
function shatter(r, e) {
  r.foes = r.foes.filter((f) => f !== e);
  if (e.gone) return;
  quiet(r);
  r.pools.push({ x: e.x, y: e.y, t: 0, r: 64 });
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * 6.28 + Math.random() * 0.4,
      v = 40 + Math.random() * 90;
    r.bits.push({
      x: e.x,
      y: e.y - 4 - Math.random() * 18,
      z: 0,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v * 0.6,
      vz: 60 + Math.random() * 90,
      a: Math.random() * 6,
      w: (Math.random() - 0.5) * 14,
      sz: 1.6 + Math.random() * 3,
      t: 0,
    });
  }
  noise(0.3, 0.1, 1900);
  tone(520, 0.5, 'triangle', 0.05, 180);
  tone(780, 0.6, 'sine', 0.035, 120, 0.08);
}
function bits(r, dt) {
  for (const b of r.bits) {
    b.t += dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    b.vz -= 420 * dt;
    b.a += b.w * dt;
    if (b.z < 0) ((b.z = 0), (b.vz *= -0.3), (b.vx *= 0.5), (b.vy *= 0.5), (b.w *= 0.4));
  }
  r.bits = r.bits.filter((b) => b.t < 1.5);
}

/** Wendepunkt: Die Eiche verliert ihre Blätter, und mit ihr der ganze Wald die Farbe. */
function turn(r) {
  r.turn = 1;
  r.turnAt = game.tm;
  game.shake = 0.3;
  tone(72, 2.4, 'sine', 0.07, -20);
  noise(2.2, 0.09, 520);
  playScene('dread');
}

/** Staubschwaden: Wer hineinläuft, wird zurückgeschoben; wer rollt, ist hindurch. */
function bands(r) {
  const P = game.P;
  BANDS.forEach((s, i) => {
    const d = r.s - s;
    if (Math.abs(d) > BAND_R || P.kt > 0) return;
    if (r.bump[i] > 4) return;
    if (P.roll > 0) {
      if (!r.done['past' + i]) {
        r.done['past' + i] = s;
        quiet(r);
        tone(440, 0.3, 'sine', 0.04, 160);
        burst(P.x, P.y, '#d8d8e0', 14, 60, 0.6, 2);
      }
      return;
    }
    // Er schiebt nur zurück, ohne Schaden; nach vier Versuchen lässt er Lio durch
    const n = (r.bump[i] = (r.bump[i] || 0) + 1);
    if (n > 4) return;
    const q = onWay(r.s),
      k = d < 0 ? -1 : 1;
    Object.assign(P, { kx: q.dx * 150 * k, ky: q.dy * 150 * k, kt: 0.2 });
    burst(P.x, P.y, '#a4a4b2', 12, 50, 0.7, 2.4);
    noise(0.3, 0.06, 400);
    if (n < 4) call(r, 'Zu dicht zum Laufen.', 'Roll hindurch: Rolle', 5);
  });
}

/** Das Reh läuft auf der Kurve voraus: Tempo nach Lios Abstand, mit Anlauf und Auslauf, Sprung über die Schwaden. */
function deer(r, dt) {
  const D = r.deer,
    P = game.P;
  if (D.st === 2) return;
  const scared = r.foes.some((e) => !e.prey && Math.abs(nearWay(e.x, e.y).s - D.s) < 70),
    end = D.st === 1 ? LONG + 60 : GLADE_S,
    want = D.st === 1 ? end : Math.min(end, Math.max(D.s, r.s + LEAD + (scared ? 46 : 0))),
    v = Math.max(0, Math.min(D.st === 1 ? 190 : 150, (want - D.s) * 2.4));
  D.v = ease(D.v, v < 5 ? 0 : v, dt * (v > D.v ? 5 : 3.2));
  D.s += D.v * dt;
  D.gait += dt * (D.v > 4 ? 5 + D.v * 0.055 : 0);
  const p = onWay(Math.min(D.s, LONG)),
    // es läuft nicht wie auf Schienen
    side = Math.sin(D.s * 0.021) * 9 * Math.min(1, Math.abs(D.s - GLADE_S) / 60);
  D.x = p.x - p.dy * side + p.dx * Math.max(0, D.s - LONG);
  D.y = p.y + p.dx * side + p.dy * Math.max(0, D.s - LONG);
  // Sprung über jeden Schwaden
  D.up = 0;
  for (const s of BANDS) {
    const k = (D.s - s + 34) / 68;
    if (k > 0 && k < 1) D.up = Math.sin(k * Math.PI) * 20;
  }
  D.idle = D.v < 8 ? D.idle + dt : 0;
  D.left = D.v > 8 ? p.dx < 0 : D.left;
  // im Stehen sieht es sich nach Lio um, dann äst es kurz; bei Gefahr bleibt der Kopf oben
  D.back = D.idle > 0.25 && P.x < D.x === !D.left;
  D.head = ease(
    D.head,
    D.v > 30 ? 0.5 : !r.foes.length && !r.turn && D.idle % 5 > 3 ? 2 : 0,
    dt * 6,
  );
  D.fear = r.pair && !r.free ? 1 : 0;
}

/** Lichtung: Das Reh ist vor Angst erstarrt, zwei Graulinge kommen von beiden Seiten. */
function glade(r) {
  const D = r.deer;
  r.foes.forEach((e) => ((e.gone = 1), (e.hp = 0)));
  r.pair = [
    [-86, 42],
    [92, -46],
  ].map(([a, b]) => rise(r, 0, 1, { x: D.x + a, y: D.y + b, prey: { x: D.x, y: D.y } }));
  call(r, 'Sie wollen das Reh!', 'Du kannst immer nur einen ansehen', 7);
}

function gladeTick(r) {
  const D = r.deer,
    left = r.pair.filter((e) => e.hp > 0);
  if (left.some((e) => Math.hypot(e.x - D.x, e.y - D.y) < 15)) {
    D.st = 2;
    r.free = 1;
    r.lostAt = game.tm;
    r.call = null;
    for (const e of left) ((e.gone = 1), (e.hp = 0));
    burst(D.x, D.y - 8, '#9a9aa4', 50, 60, 1.6, 3, -20);
    tone(220, 1.8, 'sine', 0.06, -170);
    sfx.door();
    game.grief = 3;
  } else if (!left.length) {
    D.st = 1;
    D.v = 40;
    r.free = 1;
    r.pools.push({ x: D.x, y: D.y, t: 0, r: 190 });
    sfx.secret();
    burst(D.x, D.y - 10, '#ffe9a0', 24, 70);
    call(r, 'Lauf!', '', 2);
  }
}
