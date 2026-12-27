/**
 * Kapitel 2: durch die Katakomben unter der Arena (`world/cata.js`). Teil eins ist leise: Wachen mit Lampen, Nischen,
 * der Spiegel blendet für einen Augenblick. Teil zwei ist laut: Der Bronzekoloss bricht durch die Wand und folgt Lio.
 * Nur Sonnenlicht aus den Schächten hält ihn auf. In drei Käfigen sitzen Gladiatoren; wer sie retten will, verliert
 * Vorsprung. Am Ende sperrt ein Gitter den Weg, und die Winde ist schwer.
 */
import { noise, playScene, sfx, tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { settings } from '../core/settings.js';
import { game } from '../core/state.js';
import { burst, floatTxt, hurtPlayer } from '../entities/combat.js';
import { bark } from '../render/barks.js';
import { setTile } from '../render/chunks.js';
import { say } from '../ui/dialog.js';
import { ARCHIVE_DOOR, HATCH } from '../world/aurelia.js';
import {
  BARS,
  BREACH,
  CELLS,
  SHAFTS,
  STAIRS,
  VAULT_START,
  WATCH,
  WINCH,
  genVault,
} from '../world/cata.js';
import { FO, SOLID } from '../world/tiles.js';
import { beat } from './beat.js';
import { ally } from './companions.js';
import { enterWorld } from './flow.js';
import { endRun, failRun, halt } from './run.js';

/** Sichtkegel der Wachen: Reichweite in Pixeln, halber Winkel. */
export const CONE = 92,
  WIDE = 0.44;
const WALK = 27,
  /** Tempo des Kolosses: Er holt auf, bis er Lio im Nacken sitzt, dort ist er langsamer als Lio. Zögern reicht ihm. */
  STOMP = { easy: 52, normal: 62, hard: 68 },
  HASTE = 104,
  NECK = 118,
  DAZZLE = 4.2,
  SHAFT_CD = 7,
  WIND_UP = 2.4,
  FREE = 0.75;
const near = (o, r) => Math.hypot(o.x * TS - game.P.x, o.y * TS - game.P.y) < r;
const talia = () => (ally('talia') ? 'Talia|' : '|');

/** Freie Sicht zwischen zwei Punkten (Pixel)? */
function clear(w, ax, ay, bx, by) {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 6);
  for (let k = 1; k < n; k++) {
    const x = ax + ((bx - ax) * k) / n,
      y = ay + ((by - ay) * k) / n;
    if (SOLID.has(w.t[Math.floor(y / TS) * w.w + Math.floor(x / TS)])) return false;
  }
  return true;
}

const chase = () => ({ x: BREACH.x * TS - 44, y: BREACH.y * TS, stun: 0, step: 0 });

export const cata = {
  flag: 'an_cata',
  dir: 3,
  gen: genVault,
  gate: (S, w, x, y) =>
    w.id === 'anti' &&
    S.flags.an_oracle &&
    !S.flags.an_cata &&
    !S.flags.an_sealed &&
    Math.hypot(HATCH.x - x, HATCH.y - y) < 1,
  init: () => ({
    dark: 0.86,
    light: 74,
    eye: 0,
    guards: WATCH.map((g) => ({ ...g, x: g.a[0], y: g.a[1], to: 1, rest: 0, face: 0, blind: 0 })),
    shafts: SHAFTS.map((s) => ({ ...s, off: 0 })),
    cells: CELLS.map((c) => ({ ...c, t: 0, open: 0 })),
    winch: 0,
    rocks: [],
    rockT: 3,
    boss: null,
  }),
  begin() {
    game.S.items.beam = true;
    game.S.sel = 'beam';
    say([
      talia() + 'Leise. Hier unten sitzen die, die in der Arena nicht sterben wollten.',
      talia() +
        'Nimm meinen Schild. Poliert wie ein Spiegel. Halt ihn einer Lampe entgegen, und die Wache sieht nur noch Licht.',
    ]);
  },
  tick(r, dt) {
    for (const s of r.shafts) s.off = Math.max(0, s.off - dt);
    if (!r.boss) sneak(r, dt);
    if (!r.boss && game.P.x > (BREACH.x + 5) * TS) breach(r);
    if (r.boss) hunted(r, dt);
    if (r.opened && near(STAIRS, 24)) endRun();
  },
  /** Der Spiegel (B): Schacht gegen den Koloss, sonst die Lampe der Wache. */
  use(r) {
    const P = game.P;
    game.kitFx = { k: 'flash', x: P.x, y: P.y - 4, d: P.dir, t: 0.25 };
    tone(600, 0.12, 'triangle', 0.03, -150);
    const s = r.shafts.find((q) => near(q, 25));
    if (s && r.boss) {
      if (s.off > 0) return floatTxt(P.x, P.y - 20, 'Der Schacht ist verschüttet', '#c8b898');
      if (Math.hypot(r.boss.x - P.x, r.boss.y - P.y) > 230)
        return floatTxt(P.x, P.y - 20, 'Zu weit weg', '#c8b898');
      s.off = SHAFT_CD;
      r.boss.stun = DAZZLE;
      game.kitFx = {
        k: 'ray',
        t: 0.8,
        pts: [
          [P.x, P.y - 4],
          [r.boss.x, r.boss.y - 26],
        ],
      };
      tone(440, 0.4, 'triangle', 0.05, 220);
      noise(0.7, 0.08, 300);
      floatTxt(r.boss.x, r.boss.y - 58, 'Geblendet!', '#ffe680');
      return;
    }
    for (const g of r.guards)
      if (
        Math.hypot(g.x * TS - P.x, g.y * TS - P.y) < 100 &&
        clear(r.w, P.x, P.y, g.x * TS, g.y * TS)
      ) {
        g.blind = 2.6;
        r.eye = 0;
        floatTxt(g.x * TS, g.y * TS - 24, 'Meine Augen!', '#ffe680');
      }
  },
  reset(r) {
    r.eye = 0;
    r.rocks = [];
    r.rockT = 2.5;
    for (const s of r.shafts) s.off = 0;
    if (!r.boss) return;
    // er steht wieder hinter Lio, mit etwas Abstand
    r.boss = { ...chase(), x: r.at.x * TS - 190, y: r.at.y * TS, stun: 1.6 };
    playScene('escape');
  },
  land(r) {
    const n = r.cells.filter((c) => c.open).length;
    r.cells.forEach((c, i) => c.open && (game.S.flags['an_cell_' + i] = 1));
    enterWorld(game.over, ARCHIVE_DOOR.x, ARCHIVE_DOOR.y + 0.4, 1);
    game.S.pos = { x: ARCHIVE_DOOR.x, y: ARCHIVE_DOOR.y + 0.4 };
    say([
      '|Eine Treppe, eine Bodenplatte, dann Tageslicht. Ihr steht im Hof des Tempels, hinter den Wachen.',
      n === 3
        ? talia() +
          'Alle drei. Ich habe ihre Namen gewusst. Jetzt darf ich sie auch wieder aussprechen.'
        : n
          ? talia() +
            `${n === 1 ? 'Einer ist' : 'Zwei sind'} draußen. Die anderen haben gerufen, bis der Gang still wurde.`
          : talia() + 'Drei Käfige. Sie haben gerufen, Lio. Ich höre sie noch.',
      talia() + 'Das Archiv. Bring es zu Ende, bevor das Ding hier oben auftaucht.',
    ]);
  },
};

// ---------- Teil eins: leise ----------
function sneak(r, dt) {
  const P = game.P;
  let seen = false;
  for (const g of r.guards) {
    if (g.blind > 0) {
      g.blind -= dt;
      continue;
    }
    const [tx, ty] = g.to ? g.b : g.a,
      dx = tx - g.x,
      dy = ty - g.y,
      d = Math.hypot(dx, dy);
    if (g.rest > 0) {
      g.rest -= dt;
      // er sieht sich um, bevor er kehrtmacht
      g.face = g.base + Math.sin((1.6 - g.rest) * 2.6) * 0.7;
      if (g.rest <= 0) g.to = 1 - g.to;
    } else if (d < 0.08) {
      g.rest = 1.6;
      g.base = g.face;
    } else {
      g.x += (dx / d) * (WALK / TS) * dt;
      g.y += (dy / d) * (WALK / TS) * dt;
      g.face = Math.atan2(dy, dx);
      g.anim = (g.anim || 0) + dt * 5;
    }
    const ax = P.x - g.x * TS,
      ay = P.y - g.y * TS,
      dist = Math.hypot(ax, ay),
      off = Math.atan2(ay, ax) - g.face,
      in_ = Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < WIDE;
    if (((dist < CONE && in_) || dist < 13) && clear(r.w, g.x * TS, g.y * TS, P.x, P.y)) {
      seen = true;
      g.spot = 1;
      if (!r.eye) {
        bark({ px: g.x * TS, py: g.y * TS }, 'Wer ist da?', 1.4);
        tone(330, 0.18, 'square', 0.03);
      }
      r.eye = Math.min(1, r.eye + dt * (1.9 - dist / 90));
    } else g.spot = 0;
  }
  if (!seen) r.eye = Math.max(0, r.eye - dt * 0.8);
  // sicherer Halt in jeder Nische
  const x = P.x / TS,
    y = P.y / TS;
  if ((y < 7.6 || y > 14.2) && x < 46 && !seen && x > r.at.x + 2) halt(r, x, y);
  if (r.eye >= 1) {
    sfx.door();
    failRun('Die Wache hat dich gesehen. Du wartest im Dunkeln, bis sie weitergeht.', 0.5);
  }
}

// ---------- Teil zwei: laut ----------
function breach(r) {
  r.boss = chase();
  r.eye = 0;
  r.guards = [];
  halt(r, BREACH.x + 5, BREACH.y);
  game.shake = 0.9;
  noise(1.6, 0.16, 160);
  tone(70, 1.4, 'sawtooth', 0.06, -30);
  burst(BREACH.x * TS - 20, BREACH.y * TS, '#b8a478', 60, 170, 1.2, 4, 60);
  playScene('escape');
  r.dark = 0.72;
  game.camFocus = { x: r.boss.x + 30, y: r.boss.y - 16 };
  // erst sehen, dann lesen
  beat(1.1, () =>
    say(['|Die Mauer gibt nach. Bronze schiebt sich durch den Staub, höher als die Decke.'], () => {
      game.camFocus = null;
      say([
        talia() +
          'Der Wächter des Tempelbergs! Lauf! Er erträgt kein Sonnenlicht: Stell dich in einen Strahl und heb den Spiegel.',
      ]);
    }),
  );
}

function hunted(r, dt) {
  const P = game.P,
    b = r.boss,
    dx = P.x - b.x,
    dy = P.y - b.y,
    d = Math.hypot(dx, dy) || 1;
  if (b.stun > 0) b.stun -= dt;
  else {
    const v = d > NECK ? HASTE : STOMP[settings.diff] || STOMP.normal;
    b.x += (dx / d) * v * dt;
    b.y += (dy / d) * v * dt;
    b.left = dx < 0;
    b.step += (dt * v) / 60;
    if (b.step >= 0.55) {
      b.step = 0;
      b.foot = !b.foot;
      const k = Math.max(0, 1 - d / 260);
      game.shake = Math.max(game.shake, 0.12 + k * 0.2);
      tone(52, 0.25, 'sine', 0.03 + k * 0.07, -14);
      burst(b.x, b.y + 12, '#a89468', 8, 60, 0.6, 3);
    }
    if (d < 25) {
      hurtPlayer(2, b.x, b.y);
      return failRun(
        near(WINCH, 40) && !r.opened
          ? 'Die Winde braucht Zeit. Blende ihn vorher im letzten Lichtstrahl.'
          : 'Bronze auf Stein. Du kommst hoch, bevor er sich umdreht.',
        0.6,
      );
    }
  }
  // Steine von der Decke, dort, wohin Lio läuft
  r.rockT -= dt;
  if (r.rockT <= 0) {
    r.rockT = 1.5 + Math.random() * 0.9;
    r.rocks.push({ x: P.x + P.vx * 0.75, y: P.y + P.vy * 0.75, t: 0.95 });
  }
  for (const q of r.rocks) {
    if (q.done) continue;
    q.t -= dt;
    if (q.t > 0) continue;
    q.done = 1;
    burst(q.x, q.y, '#b8a478', 18, 80, 0.7, 3, 60);
    noise(0.25, 0.06, 240);
    if (Math.hypot(q.x - P.x, q.y - P.y) < 15) hurtPlayer(1, q.x, q.y);
  }
  r.rocks = r.rocks.filter((q) => !q.done);
  // Käfige
  r.cells.forEach((c) => {
    if (c.open || !near(c, 36)) return;
    if (!c.t) bark({ px: c.x * TS, py: c.y * TS }, 'Hier! Bitte!', 1.6);
    c.t += dt;
    if (c.t < FREE) return;
    c.open = 1;
    sfx.door();
    burst(c.x * TS, c.y * TS, '#ffe0a0', 18, 70);
    const n = r.cells.filter((q) => q.open).length;
    floatTxt(c.x * TS, c.y * TS - 22, `Frei! ${n} von ${r.cells.length}`, '#9fe8a0');
    // dort, wo er steht: vor den Käfigen ist nicht überall Platz
    halt(r, game.P.x / TS, game.P.y / TS);
  });
  for (const s of r.shafts) if (near(s, 26) && s.x > r.at.x + 2) halt(r, s.x, s.y);
  // Winde: Lio dreht, solange er daneben steht
  if (!r.opened && near(WINCH, 26)) {
    r.winch = Math.min(1, r.winch + dt / WIND_UP);
    if ((r.click = (r.click || 0) + dt) > 0.28) ((r.click = 0), tone(180, 0.06, 'square', 0.03));
    if (r.winch >= 1) {
      r.opened = 1;
      sfx.door();
      game.shake = 0.3;
      for (const g of BARS)
        for (const [a, c] of [
          [-1, -1],
          [0, -1],
          [-1, 0],
          [0, 0],
        ])
          setTile(r.w, g.x + a, g.y + c, FO);
      floatTxt(P.x, P.y - 26, 'Das Gitter ist oben!', '#9fe8a0');
    }
  }
}
export { VAULT_START };
