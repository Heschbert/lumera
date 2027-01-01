/**
 * Kapitel 6: durch die gesperrte U-Bahn (`world/tube.js`). Drohnen suchen mit Lichtkegeln, quer fahren Züge ohne Fahrer.
 * Das Hologramm (B) lockt Drohnen an, noch einmal B tauscht den Platz. In der Mitte schlägt der Alarm an, und ein ganzer
 * Schwarm schiebt sich durch den Tunnel (`r.swarm`, Pixel). Drei Leute schlafen hier; wen der Schwarm erreicht, den
 * sendet Glitch.
 */
import { noise, playScene, sfx, tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst, floatTxt, hurtPlayer } from '../entities/combat.js';
import { bark } from '../render/barks.js';
import { setTile } from '../render/chunks.js';
import { say } from '../ui/dialog.js';
import { CITY_GATE, METRO } from '../world/city.js';
import { ALARM_X, PATROL, SLEEPERS, TRACKS, TUBE_END, genTube } from '../world/tube.js';
import { CB } from '../world/tiles.js';
import { ally } from './companions.js';
import { enterWorld } from './flow.js';
import { endRun, failRun, halt } from './run.js';

/** Radius des Suchlichts. */
export const SPOT = 31;
/** Zug: alle PERIOD Sekunden, davon WARN Sekunden Licht und Wind vorher; Länge und Tempo in Pixeln. */
export const PERIOD = 6.4,
  TRAIN_WARN = 1.7,
  TRAIN_V = 430,
  TRAIN_L = 210;
const HOLO_T = 5,
  PULL = 180,
  CREEP = 47,
  LEASH = 250,
  WAKE = 0.6;
export const NAMES = ['Rico', 'Frau Adler', 'Joon'];
const near = (o, r) => Math.hypot(o.x * TS - game.P.x, o.y * TS - game.P.y) < r;
const kira = () => (ally('kira') ? 'Kira|' : '|');

/** Zug auf Gleis i: { warn } oder { y } (Spitze, Pixel) oder null. */
export function train(r, i) {
  const p = (r.t + i * 2.3) % PERIOD;
  if (p < PERIOD - TRAIN_WARN - 1) return null;
  const q = p - (PERIOD - TRAIN_WARN - 1);
  return q < TRAIN_WARN ? { warn: q / TRAIN_WARN } : { y: (q - TRAIN_WARN) * TRAIN_V };
}

export const tube = {
  flag: 'ci_metro',
  dir: 3,
  gen: genTube,
  gate: (S, w, x, y) =>
    w.id === 'city' &&
    S.flags.city_code &&
    !S.flags.ci_metro &&
    !S.done.tv &&
    Math.hypot(METRO.x - x, METRO.y - y) < 1,
  init: () => ({
    dark: 0.5,
    light: 82,
    eye: 0,
    drones: PATROL.map((p, i) => ({ ...p, a: i * 1.7, px: p.x * TS, py: p.y * TS })),
    folk: SLEEPERS.map((s, i) => ({ ...s, i, t: 0, st: 0 })),
    seen: {},
  }),
  begin() {
    game.S.items.holo = true;
    game.S.sel = 'holo';
    say([
      kira() +
        'Hier fährt niemand mehr mit, seit Glitch die Züge steuert. Aber die Züge fahren noch.',
      kira() +
        'Bleib aus dem Licht der Drohnen, sonst löscht Glitch dich. Dein Abbild lockt sie weg. Und pass auf die Züge auf!',
    ]);
  },
  tick(r, dt) {
    const P = game.P;
    if (r.holo && (r.holo.t -= dt) <= 0) {
      burst(r.holo.x, r.holo.y, '#7af0ff', 16, 70, 0.4, 2);
      r.holo = null;
    }
    trains(r);
    if (r.over) return;
    drones(r, dt);
    if (r.over) return;
    if (!r.alarm && P.x > ALARM_X * TS) alarm(r);
    if (r.alarm) swarm(r, dt);
    if (r.over) return;
    for (const f of r.folk) {
      if (f.st) continue;
      const x = f.x * TS,
        y = f.y * TS;
      if (near(f, 28)) {
        if (!f.t)
          bark(
            { px: x, py: y },
            ['Fünf Minuten noch …', 'Ist das der Achtuhrzug?', 'Bist du echt?'][f.i],
            1.6,
          );
        f.t += dt;
        if (f.t >= WAKE) {
          f.st = 1;
          sfx.pick();
          floatTxt(x, y - 24, `${NAMES[f.i]} ist wach`, '#9fe8a0');
        }
      } else if (r.alarm && r.swarm > x + 6) {
        f.st = 2;
        tone(900, 0.5, 'square', 0.02, -700);
        floatTxt(P.x, P.y - 30, 'Hinter dir verstummt jemand', '#a8a0c0');
      }
    }
    for (const t of TRACKS)
      if (P.x > (t + 2.5) * TS && r.at.x < t && r.eye < 0.2) halt(r, t + 3, P.y / TS);
    if (near(TUBE_END, 28)) endRun();
  },
  /** Hologramm (B): aufstellen, dann Plätze tauschen. */
  use(r) {
    const P = game.P;
    if (!r.holo) {
      r.holo = { x: P.x, y: P.y, t: HOLO_T, dir: P.dir };
      return tone(700, 0.15, 'square', 0.03, 300);
    }
    const h = r.holo;
    [h.x, h.y, P.x, P.y] = [P.x, P.y, h.x, h.y];
    P.inv = Math.max(P.inv, 0.5);
    burst(P.x, P.y, '#7af0ff', 18, 80, 0.4, 2.2);
    burst(h.x, h.y, '#7af0ff', 18, 80, 0.4, 2.2);
    tone(700, 0.2, 'square', 0.03, 500);
  },
  reset(r) {
    r.eye = 0;
    r.holo = null;
    r.hold = 0;
    if (r.alarm) {
      r.swarm = r.at.x * TS - 210;
      playScene('escape');
    }
  },
  land(r) {
    const up = r.folk.filter((f) => f.st === 1);
    for (const f of up) game.S.flags['ci_z_' + f.i] = 1;
    for (const [x, y] of CITY_GATE) setTile(game.over, x, y, CB);
    const x = CITY_GATE[1][0] + 0.5,
      y = CITY_GATE[1][1] - 2.6;
    enterWorld(game.over, x, y, 1);
    game.S.pos = { x, y };
    const n = up.length;
    say([
      '|Ihr klettert aus einer Luke. Der Bauzaun liegt hinter euch, der Fernsehturm vor euch.',
      n === 3
        ? kira() +
          'Rico, Frau Adler und Joon sind mit dir draußen. Glitch kann sie nicht mehr löschen.'
        : n
          ? `|In der U-Bahn haben drei Menschen geschlafen. ${n === 2 ? 'Einer ist noch unten. Glitch hat ihn' : 'Zwei sind noch unten. Glitch hat sie'} gelöscht.`
          : '|In der U-Bahn haben drei Menschen geschlafen. Du hast keinen geweckt. Glitch hat sie alle gelöscht.',
    ]);
  },
};

function trains(r) {
  const P = game.P;
  TRACKS.forEach((x, i) => {
    const t = train(r, i),
      dx = Math.abs(P.x - x * TS);
    if (!t) return (r.seen[i] = 0);
    if (!r.seen[i]) {
      r.seen[i] = 1;
      if (dx < 230) {
        noise(1.6, 0.05, 260);
        tone(82, 1.5, 'sawtooth', 0.03, 60);
      }
    }
    if (t.warn !== undefined) return;
    if (dx < 200) game.shake = Math.max(game.shake, 0.1);
    if (dx < 15 && P.y < t.y && P.y > t.y - TRAIN_L) {
      hurtPlayer(2, x * TS + (P.x < x * TS ? 20 : -20), P.y);
      failRun('Der Zug hatte keinen Fahrer. Nur ein Gesicht auf dem Bildschirm.', 0.6);
    }
  });
}

function drones(r, dt) {
  const P = game.P;
  let seen = false;
  for (const d of r.drones) {
    d.a += d.v * dt;
    let gx = (d.x + Math.cos(d.a) * d.rx) * TS,
      gy = (d.y + Math.sin(d.a) * d.ry) * TS,
      v = 90;
    if (r.holo && Math.hypot(r.holo.x - d.px, r.holo.y - d.py) < PULL) {
      gx = r.holo.x + Math.cos(game.tm * 3 + d.x) * 8;
      gy = r.holo.y + Math.sin(game.tm * 3 + d.x) * 6;
      d.lure = 1;
      v = 120;
    } else d.lure = 0;
    const dx = gx - d.px,
      dy = gy - d.py,
      l = Math.hypot(dx, dy) || 1,
      s = Math.min(l, v * dt);
    d.px += (dx / l) * s;
    d.py += (dy / l) * s;
    d.on = Math.hypot(d.px - P.x, (d.py - P.y) * 1.1) < SPOT;
    seen ||= d.on;
  }
  if (seen && !r.eye) tone(880, 0.12, 'square', 0.025);
  r.eye = Math.max(0, Math.min(1, r.eye + (seen ? dt / 0.85 : -dt * 0.7)));
  if (r.eye >= 1)
    failRun(
      'Dein Gesicht läuft auf jedem Bildschirm. Du ziehst die Kapuze hoch und fängst neu an.',
      0.6,
    );
}

function alarm(r) {
  r.alarm = 1;
  r.swarm = game.P.x - 230;
  game.shake = 0.4;
  tone(440, 0.5, 'square', 0.04, 0);
  tone(330, 0.5, 'square', 0.04, 0, 0.5);
  playScene('escape');
  floatTxt(game.P.x, game.P.y - 34, 'Alarm! Ein ganzer Schwarm!', '#ff9a9a');
}

function swarm(r, dt) {
  const P = game.P;
  if (r.hold > 0) r.hold -= dt;
  else r.swarm = Math.max(r.swarm + CREEP * dt, P.x - LEASH);
  // Das Abbild hält den Schwarm auf, bis er merkt, dass es niemand ist
  if (r.holo && !r.holo.eaten && r.swarm > r.holo.x - 14) {
    r.holo.eaten = 1;
    r.hold = 3;
    r.holo.t = 3;
    floatTxt(r.holo.x, r.holo.y - 26, 'Sie halten es für dich', '#7af0ff');
  }
  if (Math.random() < dt * 5) tone(600 + Math.random() * 500, 0.06, 'square', 0.012);
  if (P.x < r.swarm + 8) {
    hurtPlayer(2, r.swarm - 10, P.y);
    failRun('Hundert kleine Kameras, und in jeder dein Gesicht.', 0.6);
  }
}
