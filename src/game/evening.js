/**
 * Der Abend vor der Nacht der Leere (Kapitel 0): Lio geht an Miras Hand die Leiter hinunter, über den Strand und ans
 * Wasser. Unterwegs zählt sie auf, was sie nie vergessen will (`MEMORIES` in game/memory.js). Dieselbe Hand lässt sie
 * später in der Flucht los (game/nightrun.js). Verlieren kann man hier nichts. `game.evening` lebt nur in der Szene.
 */
import { tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst } from '../entities/combat.js';
import { bark } from '../render/barks.js';

/** Stationen (Felder), was Mira dort sagt und wohin sie danach will. */
export const SPOTS = [
  {
    x: 27.5,
    y: 62.6,
    tx: 'Die Leiter! Du hältst, ich klettere.',
    call: 'Mit Mira die Leiter hinunter',
  },
  {
    x: 30.6,
    y: 65.7,
    tx: 'Die Muscheln. Alle kaputt. Ich nehm sie trotzdem.',
    call: 'Zu den Muscheln',
  },
  { x: 24.7, y: 64.4, tx: 'Das Meer! Mit Schuhen rein ist am schönsten.', call: 'Ans Wasser' },
];
/** Abseits des Wegs lässt Mira Lio nicht laufen. */
const AREA = { x0: 23.6, x1: 34, y0: 60.2, y1: 67.4 };
const PACE = 76,
  ARM = 17;

export function startEvening(mira, done) {
  game.evening = { t: 0, i: 0, mira, done, end: 0 };
}

/** Jedes Bild (aus `nightTick`). */
export function eveningTick(dt) {
  const f = game.evening,
    P = game.P,
    m = f.mira;
  if (game.world !== game.over) {
    // Lumera verlassen (Testmodus): Szene abräumen, sie kommt beim nächsten Gespräch wieder
    game.evening = game.stageFocus = null;
    game.night = game.dusk = 0;
    return;
  }
  f.t += dt;
  P.x = Math.max(AREA.x0 * TS, Math.min(AREA.x1 * TS, P.x));
  P.y = Math.max(AREA.y0 * TS, Math.min(AREA.y1 * TS, P.y));
  const dx = P.x - m.x * TS,
    dy = P.y - m.y * TS,
    d = Math.hypot(dx, dy) || 1;
  m.walk = 0;
  if (d > ARM) {
    // Sie läuft an seiner Hand; schneller als sie kommt Lio nicht vom Fleck
    const v = Math.min(d - ARM, PACE * dt);
    m.x += ((dx / d) * v) / TS;
    m.y += ((dy / d) * v) / TS;
    m.walk = 1;
    const nx = P.x - m.x * TS,
      ny = P.y - m.y * TS,
      n = Math.hypot(nx, ny);
    if (n > ARM + 3) {
      P.x = m.x * TS + (nx / n) * (ARM + 3);
      P.y = m.y * TS + (ny / n) * (ARM + 3);
    }
  }
  const s = SPOTS[f.i];
  if (s) {
    if (Math.hypot(P.x - s.x * TS, P.y - s.y * TS) > 15) return;
    bark(m, s.tx, 3.4);
    [523, 659, 784].slice(0, f.i + 1).forEach((q, k) => tone(q, 0.4, 'sine', 0.035, 0, k * 0.12));
    if (++f.i === SPOTS.length) {
      f.end = 3.2;
      burst(m.x * TS - 6, m.y * TS + 6, '#bfe6ff', 18, 46, 0.8, 2);
    } else burst(s.x * TS, s.y * TS, '#ffe9a8', 10, 34, 0.8, 1.6);
    return;
  }
  if ((f.end -= dt) > 0) return;
  m.walk = 0;
  game.evening = null;
  f.done();
}
