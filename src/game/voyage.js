/**
 * Die Fahrt durch das Graue Meer (Kapitel 3): Lio steht am Ruder der „Morgenstern“. Der Joystick steuert, A oder B bläst
 * ins Sturmhorn: Der Nebel reißt auf, und Geisterschiffe treiben ab. Bricks Worte zeigen den Weg (`world/voyage.js`).
 * Der Rumpf hält fünf Stöße aus; danach geht es an der letzten Boje weiter. Unterwegs treiben Schiffbrüchige im Wasser:
 * Wer an ihnen vorbeifährt, verliert sie (`sea_fish`: jemand gerettet, `sea_fish_all`: alle). In der Strömung taucht der
 * Schattenkraken auf (`s.beast`): Arme brechen aus dem Wasser, erst brodelt es, dann schlagen sie zu; das Horn treibt sie
 * zurück. Zustand: `game.sail`.
 */
import { noise, playScene, sfx, tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from '../entities/combat.js';
import { bark } from '../render/barks.js';
import { buildLayer, setTile } from '../render/chunks.js';
import { say } from '../ui/dialog.js';
import { SEA_GATE, seaAt } from '../world/sea.js';
import { CB, WA } from '../world/tiles.js';
import {
  BUOYS,
  CALLS,
  CASTAWAYS,
  GHOSTS,
  GOAL,
  START,
  WHIRL,
  currentAt,
  genVoyage,
} from '../world/voyage.js';
import { clampCam } from './camera.js';
import { enterWorld, transition } from './flow.js';

/** Stöße, die der Rumpf aushält. */
export const HULL = 5;
const SPEED = 50,
  R = 9,
  HORN_CD = 1.5,
  HORN_R = 150,
  /** Arme des Kraken: Brodeln (Warnung), Schlag, Ruhe. */
  ARM_WARN = 1.5,
  ARM_HIT = 1.1,
  ARM_R = 24,
  SCARED = 5,
  /** So lange bleibt der Nebel nach einem Stoß offen. */
  CLEAR_T = 7;

/** Leinen los. */
export function startVoyage() {
  transition(() => {
    const w = genVoyage();
    buildLayer(w);
    enterWorld(w, START.x, START.y, 1);
    const S = game.S;
    if (S.items.horn) S.sel = 'horn';
    game.sail = {
      w,
      x: START.x * TS,
      y: START.y * TS,
      vx: 0,
      vy: 0,
      a: -Math.PI / 2,
      hull: HULL,
      inv: 0,
      cd: 0,
      t: 0,
      at: START,
      clear: [],
      saved: 0,
      said: new Set(),
      men: CASTAWAYS.map((m) => ({ x: m.x * TS, y: m.y * TS })),
      buoys: BUOYS.map((b) => ({ x: b.x * TS, y: b.y * TS, on: 0 })),
      ghosts: GHOSTS.map((g, i) => ({
        x: g.x * TS,
        y: g.y * TS,
        x0: g.x * TS,
        y0: g.y * TS,
        vx: 0,
        vy: 0,
        i,
        calm: 0,
      })),
    };
    playScene('dread');
    clampCam(true);
    say([
      'Maren|Du steuerst. Wenn du vor Nebel nichts siehst, blas ins Horn. Und denk an Bricks Weg: Nordnordost, an der zweiten Felsnase rechts.',
    ]);
  }, 1);
}

const blockedAt = (w, x, y) => w.t[Math.floor(y / TS) * w.w + Math.floor(x / TS)] !== WA;
/** Stößt ein Rumpf an dieser Stelle an Fels? */
const rock = (w, x, y, r = R) => {
  for (let k = 0; k < 8; k++)
    if (blockedAt(w, x + Math.cos(k * 0.785) * r, y + Math.sin(k * 0.785) * r)) return true;
  return false;
};

/** Ein Bild auf See (aus `update.js`, statt Lios Bewegung). `ix`, `iy`: Steuer, `blow`: Horn. */
export function sailTick(dt, ix, iy, blow) {
  const s = game.sail,
    P = game.P;
  if (s.done) return;
  s.t += dt;
  s.cd -= dt;
  s.inv -= dt;
  const k = Math.min(1, dt * 1.5),
    on = Math.hypot(ix, iy) > 0.15;
  let tx = on ? ix * SPEED : 0,
    ty = on ? iy * SPEED : 0;
  if (currentAt(s.x / TS, s.y / TS)) tx -= 24;
  // Strudel zieht
  const wx = WHIRL.x * TS - s.x,
    wy = WHIRL.y * TS - s.y,
    wd = Math.hypot(wx, wy);
  if (wd < 90) {
    tx += ((wx - wy * 0.7) / wd) * (90 - wd) * 0.42;
    ty += ((wy + wx * 0.7) / wd) * (90 - wd) * 0.42;
    if (wd < 14) crash(1, -wx / wd, -wy / wd);
  }
  s.vx += (tx - s.vx) * k;
  s.vy += (ty - s.vy) * k;
  if (on) {
    const d = Math.atan2(Math.sin(Math.atan2(iy, ix) - s.a), Math.cos(Math.atan2(iy, ix) - s.a));
    s.a += Math.max(-2.6 * dt, Math.min(2.6 * dt, d));
  }
  const v = Math.hypot(s.vx, s.vy),
    nx = s.x + s.vx * dt,
    ny = s.y + s.vy * dt;
  if (!rock(s.w, nx, s.y)) s.x = nx;
  else ((s.vx *= -0.35), v > 34 && crash(1, 0, 0));
  if (!rock(s.w, s.x, ny)) s.y = ny;
  else ((s.vy *= -0.35), v > 34 && crash(1, 0, 0));
  P.x = s.x;
  P.y = s.y;
  P.vx = s.vx;
  P.vy = s.vy;
  if (Math.random() < v / 160)
    burst(s.x - Math.cos(s.a) * 15, s.y - Math.sin(s.a) * 15, 'rgba(225,240,248,.6)', 1, 10, 1, 2);
  if (blow && s.cd <= 0) horn(s);
  for (const c of s.clear) c.t -= dt;
  s.clear = s.clear.filter((c) => c.t > 0);
  ghosts(s, dt);
  beast(s, dt);
  sights(s);
}

function horn(s) {
  s.cd = HORN_CD;
  s.blast = game.tm;
  tone(147, 0.9, 'sawtooth', 0.05, 12);
  tone(220, 0.8, 'triangle', 0.045, 18, 0.06);
  noise(0.8, 0.06, 600);
  for (const [d, r] of [
    [44, 52],
    [100, 62],
  ])
    s.clear.push({ x: s.x + Math.cos(s.a) * d, y: s.y + Math.sin(s.a) * d, r, t: CLEAR_T });
  // Der Kraken hört es unter Wasser: Alle Arme in Reichweite sinken zurück
  if (s.beast) {
    let n = 0;
    for (const a of s.beast.arms)
      if (Math.hypot(a.x - s.x, a.y - s.y) < HORN_R) ((a.gone = 0.6), n++);
    if (n) {
      s.beast.calm = SCARED;
      tone(64, 1.2, 'sawtooth', 0.05, -24);
      floatTxt(s.x, s.y - 34, 'Er taucht weg!', '#9fe8a0');
    }
  }
  for (const g of s.ghosts) {
    const dx = g.x - s.x,
      dy = g.y - s.y,
      d = Math.hypot(dx, dy) || 1;
    if (d > HORN_R || (dx * Math.cos(s.a) + dy * Math.sin(s.a)) / d < 0.55) continue;
    g.vx = (dx / d) * 105;
    g.vy = (dy / d) * 105;
    g.calm = 6;
  }
}

/** Die Schiffe der Flotte: treiben um ihren Platz, und was sich bewegt, zieht sie an. */
function ghosts(s, dt) {
  for (const g of s.ghosts) {
    g.calm -= dt;
    const dx = s.x - g.x,
      dy = s.y - g.y,
      d = Math.hypot(dx, dy) || 1;
    let tx = g.x0 + Math.sin(s.t * 0.4 + g.i * 2) * 26 - g.x,
      ty = g.y0 + Math.cos(s.t * 0.31 + g.i) * 18 - g.y;
    const h = Math.hypot(tx, ty) || 1,
      sp = Math.min(20, h);
    tx = (tx / h) * sp;
    ty = (ty / h) * sp;
    if (g.calm > 0) tx = ty = 0;
    else if (d < 105) {
      tx = (dx / d) * 31;
      ty = (dy / d) * 31;
    }
    const k = Math.min(1, dt * 1.1);
    g.vx += (tx - g.vx) * k;
    g.vy += (ty - g.vy) * k;
    if (!rock(s.w, g.x + g.vx * dt, g.y, 8)) g.x += g.vx * dt;
    else g.vx = 0;
    if (!rock(s.w, g.x, g.y + g.vy * dt, 8)) g.y += g.vy * dt;
    else g.vy = 0;
    if (d < 19) {
      g.vx = (-dx / d) * 60;
      g.vy = (-dy / d) * 60;
      g.calm = 2.5;
      crash(1, dx / d, dy / d);
    }
  }
}

/** Der Schattenkraken: folgt der „Morgenstern“ unter Wasser, sobald sie in die Strömung kommt. */
function beast(s, dt) {
  const y = s.y / TS / 2;
  if (!s.beast) {
    if (y > 13.2 || s.x / TS / 2 < 14.5) return;
    s.beast = { arms: [], next: 2.6, calm: 0, n: 0 };
    game.shake = 0.5;
    tone(52, 2.2, 'sawtooth', 0.07, -14);
    noise(1.8, 0.1, 140);
    playScene('escape');
    bark(ship(s), 'Jonte: Unter uns. Da ist etwas unter uns!', 3.4);
    return;
  }
  const b = s.beast;
  b.t = (b.t || 0) + dt;
  b.calm = Math.max(0, b.calm - dt);
  if (b.calm <= 0) b.next -= dt;
  if (b.next <= 0) {
    // Der Arm kommt dort hoch, wohin das Schiff fährt
    b.next = 2.5;
    const k = b.n++ % 3,
      off = [0, 0.9, -0.9][k],
      a = Math.atan2(s.vy, s.vx) + off,
      d = 26 + Math.hypot(s.vx, s.vy) * 1.1;
    const x = s.x + Math.cos(a) * d,
      yy = s.y + Math.sin(a) * d;
    if (!rock(s.w, x, yy, 4)) {
      b.arms.push({ x, y: yy, t: 0, side: Math.random() < 0.5 ? 1 : -1 });
      tone(88, 1.2, 'sine', 0.05, 50);
    }
  }
  for (const a of b.arms) {
    if (a.gone !== undefined) {
      a.gone -= dt;
      continue;
    }
    const was = a.t;
    a.t += dt;
    if (was < ARM_WARN && a.t >= ARM_WARN) {
      noise(0.6, 0.12, 420);
      game.shake = Math.max(game.shake, 0.25);
      burst(a.x, a.y, 'rgba(225,240,248,.8)', 26, 110, 0.9, 3, 60);
      const dx = s.x - a.x,
        dy = s.y - a.y,
        l = Math.hypot(dx, dy) || 1;
      if (l < ARM_R + R) crash(1, dx / l, dy / l);
    }
  }
  b.arms = b.arms.filter((a) => (a.gone !== undefined ? a.gone > 0 : a.t < ARM_WARN + ARM_HIT));
}
/** Phase eines Arms fürs Bild: [brodelt 0…1, steht 0…1]. */
export const armPhase = (a) => [
  Math.min(1, a.t / ARM_WARN),
  a.gone !== undefined
    ? Math.max(0, a.gone / 0.6) * (a.t > ARM_WARN ? 1 : 0)
    : Math.max(0, Math.min(1, (a.t - ARM_WARN) * 7, (ARM_WARN + ARM_HIT - a.t) * 3)),
];

/** Der Rumpf bekommt einen Stoß. */
function crash(n, kx, ky) {
  const s = game.sail;
  if (s.inv > 0) return;
  s.inv = 1.4;
  s.vx += kx * 55;
  s.vy += ky * 55;
  s.hull -= n;
  game.shake = 0.35;
  sfx.door();
  burst(s.x, s.y, '#8a5a34', 14, 70, 0.8, 2.4);
  if (s.hull > 0) return;
  // Leck: zurück zur letzten Boje, der Rumpf wird geflickt
  s.done = true;
  sfx.bomb();
  transition(() => {
    Object.assign(s, { x: s.at.x * TS, y: s.at.y * TS, vx: 0, vy: 0, hull: HULL, inv: 2 });
    s.done = false;
    s.clear = [];
    if (s.beast) Object.assign(s.beast, { arms: [], next: 3 });
    for (const g of s.ghosts) Object.assign(g, { x: g.x0, y: g.y0, vx: 0, vy: 0 });
    game.P.x = s.x;
    game.P.y = s.y;
    clampCam(true);
    bark(ship(s), 'Maren: Das Schiff ist geflickt. Noch mal von der Boje aus.', 4);
  }, 0.7);
}

/** Sprechblasen hängen am Schiff. */
const ship = (s) => ({
  get px() {
    return s.x;
  },
  get py() {
    return s.y - 14;
  },
});

/** Bojen, Schiffbrüchige, Zurufe und das Ziel. */
function sights(s) {
  const near = (o, r) => Math.hypot(o.x - s.x, o.y - s.y) < r;
  for (const b of s.buoys)
    if (!b.on && near(b, 46)) {
      b.on = 1;
      s.at = { x: b.x / TS, y: b.y / TS + 1.6 };
      sfx.step();
      floatTxt(b.x, b.y - 16, 'Boje entzündet', '#ffe0a0');
    }
  for (const m of [...s.men])
    if (near(m, 28)) {
      s.men = s.men.filter((n) => n !== m);
      s.saved++;
      sfx.pick();
      floatTxt(m.x, m.y - 12, 'An Bord!', '#9fe8a0');
    } else if (near(m, 80) && !m.cry) {
      m.cry = 1;
      bark({ px: m.x, py: m.y }, 'Hierher! Bitte!', 3);
    }
  const cx = s.x / TS / 2,
    cy = s.y / TS / 2;
  CALLS.forEach((c, i) => {
    if (s.said.has(i) || cx < c.x0 || cx > c.x1 || Math.abs(cy - c.y - 0.5) > 1.2) return;
    s.said.add(i);
    bark(ship(s), `${c.who}: ${c.t}`, 3.6);
  });
  // erst wenn der Ortsname verblasst ist
  if (s.t > 3.2 && !s.said.has('schuss')) {
    s.said.add('schuss');
    bark(ship(s), 'Maren: Nicht schießen! Da sind unsere Leute drauf.', 5);
  }
  if (near({ x: GOAL.x * TS, y: GOAL.y * TS }, 56)) landVoyage();
}

/** Angekommen: Lio geht am Steg vor der Nebelgrotte an Land, der Schlagbaum dahinter ist jetzt offen. */
export function landVoyage() {
  const s = game.sail,
    S = game.S;
  s.done = true;
  S.flags.sea_sail = 1;
  if (s.saved) S.flags.sea_fish = 1;
  if (s.saved === CASTAWAYS.length) S.flags.sea_fish_all = 1;
  const [x, y] = seaAt(30.5, 13.4);
  S.pos = { x, y };
  store();
  sfx.secret();
  transition(() => {
    game.sail = null;
    for (const [a, b] of SEA_GATE) setTile(game.over, a, b, CB);
    enterWorld(game.over, x, y, 1);
    const all = CASTAWAYS.length,
      n = s.saved;
    say([
      n === all
        ? 'Maren|Wir haben alle vier Schiffbrüchigen aus dem Nebel geholt. Das hat noch keiner geschafft. Und da vorn liegt Vargas Schiff.'
        : n
          ? `Maren|${['', 'Einen Schiffbrüchigen', 'Zwei Schiffbrüchige', 'Drei Schiffbrüchige'][n]} haben wir gerettet. Die anderen sind noch im Nebel. … Da vorn liegt Vargas Schiff. Geh jetzt.`
          : 'Maren|Im Nebel haben Schiffbrüchige gerufen. Wir sind an allen vorbeigefahren. … Da vorn liegt Vargas Schiff. Geh jetzt.',
    ]);
  }, 1);
}
