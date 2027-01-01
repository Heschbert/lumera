/**
 * Kapitel 7: außenbords zum Reaktor (`world/eva.js`), ohne Schwerkraft. Der Stick schiebt, nichts bremst; der Schwebegurt
 * (B) gibt einen Stoß. Die Luft reicht nicht ewig. Risse der Leere ziehen Lio und drei Rettungskapseln an: Wer eine
 * Kapsel berührt, gibt ihr Schub zurück zur Station, die anderen verschluckt der Riss.
 */
import { noise, playScene, sfx, tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from '../entities/combat.js';
import { move } from '../entities/physics.js';
import { bark } from '../render/barks.js';
import { say } from '../ui/dialog.js';
import { BUOYS, DEBRIS, HATCH_EVA, PODS, RIFTS, TANKS, genEva } from '../world/eva.js';
import { enterWorld } from './flow.js';
import { fieldDone } from './kits.js';
import { genDungeonFull } from './rooms.js';
import { endRun, failRun, halt } from './run.js';

const PUSH = 105,
  MAX = 104,
  DRAG = 0.42,
  BOOST = 92,
  BOOST_CD = 1.1,
  /** Sekunden Luft bei vollem Tank; ein Fund gibt GAIN davon. */
  AIR = 46,
  GAIN = 0.4,
  PULL_R = 104;
export const CORE_R = 12;
export const CREW = ['Technikerin Oda', 'der Koch', 'Leutnant Beck'];

export const eva = {
  flag: 'sp_eva',
  dir: 3,
  gen: genEva,
  gate(S, w, x, y) {
    if (w.id !== 'space' || !S.flags.sp_sola || S.flags.sp_eva || S.done.reactor) return false;
    const e = w.ent.find((n) => n.d === 'reactor');
    return fieldDone('zellen') && Math.hypot(e.x + 0.5 - x, e.y + 0.6 - y) < 1.1;
  },
  init: () => ({
    dark: 0.3,
    light: 120,
    look: 46,
    air: 1,
    cool: 0,
    tanks: TANKS.map((t) => ({ ...t, got: 0 })),
    pods: PODS.map((p, i) => ({ ...p, i, st: 0 })),
    junk: DEBRIS.map((d) => ({ ...d })),
  }),
  begin() {
    game.S.items.grav = true;
    game.S.sel = 'grav';
    say([
      '|Die Schleuse führt nach draußen ins Weltall. Du musst außen an der Station entlang zum Reaktor schweben.',
      '|B gibt dir einen Stoß in deine Richtung. Achte auf die Luft. Unterwegs treiben drei Rettungskapseln mit Menschen: Stups sie zur Station zurück!',
    ]);
  },
  drive(r, dt, ix, iy, inp) {
    const P = game.P;
    r.cool = Math.max(0, r.cool - dt);
    r.hurt = Math.max(0, (r.hurt || 0) - dt);
    P.vx += ix * PUSH * dt;
    P.vy += iy * PUSH * dt;
    r.jet = Math.hypot(ix, iy) > 0.2 ? [ix, iy] : null;
    if (r.jet) P.dir = Math.abs(ix) > Math.abs(iy) ? (ix < 0 ? 2 : 3) : iy < 0 ? 1 : 0;
    if ((inp.bp || inp.ap || inp.rp) && r.cool <= 0) {
      const a = r.jet ? Math.atan2(iy, ix) : [Math.PI / 2, -Math.PI / 2, Math.PI, 0][P.dir];
      P.vx += Math.cos(a) * BOOST;
      P.vy += Math.sin(a) * BOOST;
      r.cool = BOOST_CD;
      tone(220, 0.3, 'sine', 0.05, 260);
      burst(P.x - Math.cos(a) * 9, P.y - Math.sin(a) * 9, '#b9a4ff', 14, 80, 0.5, 2.4);
    }
    for (const q of RIFTS) {
      const dx = q.x * TS - P.x,
        dy = q.y * TS - P.y,
        d = Math.hypot(dx, dy) || 1;
      if (d > PULL_R) continue;
      const f = (1 - d / PULL_R) * 150 + 16;
      P.vx += (dx / d) * f * dt;
      P.vy += (dy / d) * f * dt;
      if (d < CORE_R + 4)
        return failRun('Einen Atemzug lang war da gar nichts. Dann die Boje.', 0.6);
    }
    const drag = Math.exp(-DRAG * dt),
      v = Math.hypot(P.vx, P.vy) || 1,
      cap = Math.min(1, (MAX + (r.cool > 0.6 ? 50 : 0)) / v);
    P.vx *= drag * cap;
    P.vy *= drag * cap;
    // Wände geben den Schwung halb zurück
    if (move(P, P.vx * dt, 0).hitX) {
      if (Math.abs(P.vx) > 40) tone(130, 0.1, 'sine', 0.05, -40);
      P.vx *= -0.5;
    }
    if (move(P, 0, P.vy * dt).hitY) {
      if (Math.abs(P.vy) > 40) tone(130, 0.1, 'sine', 0.05, -40);
      P.vy *= -0.5;
    }
    P.moving = false;
  },
  tick(r, dt) {
    const P = game.P,
      near = (o, d) => Math.hypot(o.x * TS - P.x, o.y * TS - P.y) < d;
    r.air -= (dt / AIR) * (r.torn ? 1.25 : 1);
    if (r.air < 0.25 && Math.floor(game.tm * 1.6) !== r.beep) {
      r.beep = Math.floor(game.tm * 1.6);
      tone(660, 0.1, 'sine', 0.04);
    }
    if (r.air <= 0)
      return failRun('Das Bild wird eng. Dann greift die Boje nach deinem Gurt.', 0.6);
    for (const t of r.tanks)
      if (!t.got && near(t, 22)) {
        t.got = 1;
        r.air = Math.min(1, r.air + GAIN);
        sfx.pick();
        floatTxt(t.x * TS, t.y * TS - 16, 'Luft', '#a8f4ff');
      }
    for (const b of BUOYS)
      if (b.x > r.at.x && near(b, 60)) {
        halt(r, b.x, b.y);
        r.keep = r.air;
        floatTxt(b.x * TS, b.y * TS - 24, 'Boje erreicht', '#cfe8ff');
      }
    // Wendepunkt: Das Sonnensegel reißt ab
    if (!r.torn && P.x > 96 * TS) {
      r.torn = 1;
      game.shake = 0.8;
      noise(1.6, 0.12, 140);
      playScene('escape');
      floatTxt(P.x, P.y - 34, 'Das Sonnensegel reißt ab!', '#ffb0a0');
      for (const d of r.junk) if (d.x > 96) d.v *= 1.5;
    }
    for (const d of r.junk) {
      d.px = (d.x + Math.cos(r.t * d.v + d.y) * d.ax) * TS;
      d.py = (d.y + Math.sin(r.t * d.v * 1.3 + d.x) * d.ay) * TS;
      const dx = P.x - d.px,
        dy = P.y - d.py,
        l = Math.hypot(dx, dy) || 1;
      if (l > d.r + 7 || r.hurt > 0) continue;
      r.hurt = 0.9;
      P.vx = (dx / l) * 95;
      P.vy = (dy / l) * 95;
      r.air -= 0.1;
      game.shake = 0.35;
      game.hurtFx = 0.4;
      noise(0.3, 0.1, 300);
      floatTxt(P.x, P.y - 20, 'Der Anzug zischt', '#ffb0a0');
    }
    for (const p of r.pods) pod(r, p, dt);
    if (near(HATCH_EVA, 30)) endRun();
  },
  reset(r) {
    r.air = Math.max(0.75, r.keep || 1);
    r.hurt = 1;
    r.cool = 0;
    for (const t of r.tanks) if (t.x > r.at.x) t.got = 0;
  },
  land(r) {
    const ok = r.pods.filter((p) => p.st === 1);
    for (const p of ok) game.S.flags['sp_p_' + p.i] = 1;
    const w = genDungeonFull('reactor');
    enterWorld(w, w.start.x, w.start.y, 1);
    game.P.vx = game.P.vy = 0;
    const n = ok.length;
    say([
      '|Die Luke schließt sich hinter dir. Du bist im Reaktor und kannst wieder atmen.',
      n === 3
        ? '|Über Funk hörst du: „Alle drei Rettungskapseln sind zurück!“ Du hast sie alle gerettet.'
        : n
          ? `|Über Funk hörst du: „${n === 1 ? 'Eine Kapsel ist' : 'Zwei Kapseln sind'} zurück.“ Draußen waren aber drei. Der Rest meldet sich nicht mehr.`
          : '|Sola ruft die drei Rettungskapseln über Funk. Niemand antwortet. Du hast keine davon gerettet.',
    ]);
  },
};

/** Kapseln treiben auf ihren Riss zu, sobald Lio in der Nähe ist; eine Berührung schickt sie heim. */
function pod(r, p, dt) {
  const P = game.P,
    q = RIFTS[p.i],
    x = p.x * TS,
    y = p.y * TS;
  if (p.st === 1) {
    p.y -= dt * 2.4;
    p.x -= dt * 3.2;
    return;
  }
  if (p.st || P.x < x - 270) return;
  if (!p.called) {
    p.called = 1;
    bark(
      { px: x, py: y },
      ['Mayday! Kein Schub!', 'Hört uns jemand?', 'Hier Beck. Drei an Bord.'][p.i],
      2.6,
    );
  }
  const dx = q.x - p.x,
    dy = q.y - p.y,
    d = Math.hypot(dx, dy) || 1;
  p.x += (dx / d) * 1.05 * dt;
  p.y += (dy / d) * 1.05 * dt;
  if (Math.hypot(x - P.x, y - P.y) < 26) {
    p.st = 1;
    sfx.pick();
    burst(x, y, '#ffe9a0', 24, 80);
    floatTxt(x, y - 24, `${CREW[p.i]} ist gerettet`, '#9fe8a0');
  } else if (d < 1) {
    p.st = 2;
    tone(300, 1.1, 'sine', 0.05, -260);
    burst(q.x * TS, q.y * TS, '#6a4ad0', 26, 60);
    floatTxt(P.x, P.y - 30, 'Der Funk bricht ab', '#a8a0c0');
  }
}
