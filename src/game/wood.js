/**
 * Kapitel 0: der Waldpfad zum Moostempel (`world/wood.js`). Ein Reh kennt den Weg und läuft voraus. Hinter Lio verliert
 * der Wald seine Farbe, und darin geht etwas: Graulinge (`entities/grau.js`) kommen nur näher, solange Lio wegsieht.
 * Unter der alten Eiche kippt der ganze Wald, dann sind es zwei. Auf der Lichtung vor dem Tempel wollen sie das Reh.
 * Erreicht es einer, steht es für immer grau am Weg (`c0_deer` gerettet, `c0_deer_lost` verloren).
 */
import { noise, playScene, sfx, tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from '../entities/combat.js';
import { mkEnemy } from '../entities/enemies.js';
import { say } from '../ui/dialog.js';
import { GLADE, TURN_X, WAY, WOOD_END, genWood } from '../world/wood.js';
import { enterWorld } from './flow.js';
import { endRun, halt } from './run.js';

/** Tempo der Graulinge auf dem Weg: etwas schneller als Lio, einholen dauert viele Sekunden. */
const CREEP = 120,
  /** auf das Reh zu: langsam, Lio hat Zeit für beide. */
  STALK = 21,
  BEHIND = 16,
  /** Pause, bis der nächste aus dem Grau tritt. */
  AGAIN = 4,
  RUN = 128;
const near = (o, r) => Math.hypot(o.x * TS - game.P.x, o.y * TS - game.P.y) < r;

export const wood = {
  flag: 'c0_wood',
  dir: 3,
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
    pale: 0,
    edge: -6 * TS,
    hist: [],
    wait: 0,
    met: 0,
    deer: { x: WAY[1][0], y: WAY[1][1], i: 1, st: 0, hop: 0 },
  }),
  begin() {
    say([
      '|Der Waldpfad. Zwischen den Stämmen steht ein Reh und sieht dich an. Es kennt den Weg.',
      '|Hinter dir wird der Wald grau. Und etwas darin geht, wenn du gehst.',
    ]);
  },
  tick(r, dt) {
    const P = game.P,
      last = r.hist[r.hist.length - 1];
    if (!last || Math.hypot(P.x - last.x, P.y - last.y) > 8) r.hist.push({ x: P.x, y: P.y });
    // Das Grau folgt ihm; nach der Eiche ist es überall
    r.edge = Math.max(r.edge, P.x - 130);
    if (r.turn) r.pale = Math.min(1, r.pale + dt / 3);
    else if (P.x > TURN_X * TS) turn(r);
    deer(r, dt);
    if (r.glade) glade(r);
    else follow(r, dt);
    // Halte: jede Biegung
    for (const [x, y] of WAY) if (x > r.at.x + 1 && near({ x, y }, 40)) halt(r, x, y);
    if (r.free && near(WOOD_END, 34)) endRun();
  },
  reset(r) {
    r.wait = 3;
    r.hist = [];
    if (r.glade && !r.free) {
      // Die Lichtung beginnt von vorn, solange das Reh noch lebt
      r.glade = 0;
      r.deer.near = 0;
    }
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

/** Ein Grauling tritt dort aus dem Staub, wo Lio eben noch war. */
function spawn(r, back) {
  const h = r.hist[Math.max(0, r.hist.length - back)];
  if (!h) return null;
  const e = Object.assign(mkEnemy('grau', h.x, h.y), { thru: 1, sp: CREEP, cool: 0.5 });
  e.hp = e.max = Math.min(e.max, 1);
  game.ents.push(e);
  burst(h.x, h.y, '#9a9aa4', 26, 50, 1.1, 2.8);
  noise(0.7, 0.06, 320);
  return e;
}

function follow(r, dt) {
  const n = game.ents.filter((e) => e.hp > 0).length;
  if (n >= (r.turn ? 2 : 1) || r.free) return;
  if ((r.wait -= dt) > 0 || r.hist.length < BEHIND || r.deer.near) return;
  const e = spawn(r, BEHIND + n * 9);
  if (!e) return;
  r.wait = AGAIN;
  if (!r.met) {
    r.met = 1;
    floatTxt(game.P.x, game.P.y - 30, 'Hinter dir!', '#ffd0a0');
  }
}

/** Wendepunkt: Die Eiche verliert ihre Blätter, und mit ihr der ganze Wald die Farbe. */
function turn(r) {
  r.turn = 1;
  r.turnAt = game.tm;
  r.wait = Math.min(r.wait, 2.5);
  game.shake = 0.35;
  tone(72, 2, 'sine', 0.07, -20);
  noise(1.8, 0.09, 520);
  playScene('dread');
  floatTxt(game.P.x, game.P.y - 34, 'Der ganze Wald …', '#d8d8e4');
}

/** Das Reh: wartet, bis Lio da ist, dann springt es zur nächsten Biegung. */
function deer(r, dt) {
  const D = r.deer;
  if (D.st === 2) return;
  const goal = D.st === 1 ? [WOOD_END.x + 6, WOOD_END.y - 9] : WAY[D.i],
    dx = goal[0] - D.x,
    dy = goal[1] - D.y,
    d = Math.hypot(dx, dy);
  if (d > 0.15) {
    const v = Math.min(d, (RUN / TS) * dt);
    D.x += (dx / d) * v;
    D.y += (dy / d) * v;
    D.left = dx < 0;
    D.hop += dt * 9;
    return;
  }
  D.hop = 0;
  D.left = game.P.x < D.x * TS;
  if (D.st) return;
  if (D.x >= GLADE.x - 0.5) {
    D.near = 1;
    if (!r.glade && near(D, 104)) startGlade(r);
  } else if (near(D, 74)) D.i++;
}

function startGlade(r) {
  const D = r.deer;
  r.glade = 1;
  game.ents = [];
  // links unten und rechts oben: Lio kann immer nur einen ansehen
  r.pair = [
    [-6, 3.4],
    [6, -3.6],
  ].map(([a, b]) => {
    const e = mkEnemy('grau', (D.x + a) * TS, (D.y + b) * TS);
    Object.assign(e, { thru: 1, cool: 0.8, sp: STALK, prey: { x: D.x * TS, y: D.y * TS } });
    e.hp = e.max = Math.min(e.max, 1);
    game.ents.push(e);
    burst(e.x, e.y, '#9a9aa4', 30, 60, 1.1, 2.8);
    return e;
  });
  tone(330, 1.2, 'sine', 0.05, -120);
  noise(0.9, 0.08, 300);
  floatTxt(D.x * TS, D.y * TS - 28, 'Sie wollen das Reh!', '#ffd0a0');
}

function glade(r) {
  if (r.free) return;
  const D = r.deer,
    left = r.pair.filter((e) => e.hp > 0);
  if (left.some((e) => Math.hypot(e.x - D.x * TS, e.y - D.y * TS) < 15)) {
    D.st = 2;
    r.free = 1;
    for (const e of left) e.hp = 0;
    burst(D.x * TS, D.y * TS, '#9a9aa4', 50, 60, 1.6, 3, -20);
    tone(220, 1.6, 'sine', 0.06, -160);
    sfx.door();
    game.grief = 3;
    floatTxt(D.x * TS, D.y * TS - 28, '…', '#c8c8d2');
  } else if (!left.length) {
    D.st = 1;
    r.free = 1;
    sfx.secret();
    burst(D.x * TS, D.y * TS - 6, '#ffe9a0', 24, 70);
    floatTxt(D.x * TS, D.y * TS - 28, 'Lauf!', '#9fe8a0');
  }
}
