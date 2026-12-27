/**
 * Die Flucht in der Nacht der Leere (Kapitel 0): Aldren hält den Fremden auf, Lio läuft mit Mira an der Hand durchs Dorf.
 * Von Westen rollt der Staub nach (`f.front`, Pixel). Dreimal lässt Mira los, weil ihr etwas entfallen ist; dann muss Lio
 * zurück und ihre Hand nehmen. Verlieren kann man hier nichts mehr: Holt der Staub sie ein, endet die Flucht dort,
 * sonst bei den Felsen im Osten. `game.flee` lebt nur während der Szene.
 */
import { noise, playScene, tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from '../entities/combat.js';
import { bark } from '../render/barks.js';

/** Weg durchs Dorf (Felder): vom Leuchtturm über den Platz bis vor die Felsen im Osten. */
export const FLEE = { x0: 35, x1: 60.4, y0: 60.4, y1: 63.4 };
const PACE = 60,
  DUST = 19,
  /** Weiter zurück als das fällt der Staub nie. */
  LEASH = 185,
  ARM = 17;
/** Wo Mira loslässt und was ihr da fehlt. Es sind die Dinge, die sie an der Leiter aufgezählt hat. */
export const SLIPS = [
  [41.5, 'Lio? Die Muscheln … wofür wollte ich die?', 'Komm!'],
  [47.5, 'Da war eine Leiter. Wer hat sie mir gehalten?', 'Ich! Lauf weiter!'],
  [54, 'Du hast ein … nettes Gesicht. Kennen wir uns?', 'Mira. Bitte.'],
];

export function startFlee(mira, done) {
  game.flee = { t: 0, mira, done, i: 0, hand: 0, front: 25 * TS, wait: 0 };
  Object.assign(mira, { x: FLEE.x0 + 0.8, y: 62.4 });
  playScene('escape');
}

/** Jedes Bild (aus `nightTick`). */
export function fleeTick(dt) {
  const f = game.flee,
    P = game.P,
    m = f.mira;
  f.t += dt;
  // Lio bleibt auf dem Weg, der Staub schiebt ihn vor sich her
  P.y = Math.max(FLEE.y0 * TS, Math.min(FLEE.y1 * TS, P.y));
  P.x = Math.max(f.front + 12, Math.min((FLEE.x1 + 1) * TS, P.x));
  f.front = Math.max(f.front + DUST * dt, m.x * TS - LEASH);
  if (Math.random() < dt * 30)
    burst(f.front + Math.random() * 10, (57 + Math.random() * 9) * TS, '#8a8a96', 2, 34, 1.2, 3.4);
  if ((f.wait -= dt) <= 0) {
    f.wait = 0.9;
    noise(0.8, 0.05, 240);
  }
  const mx = m.x * TS,
    my = m.y * TS,
    dx = P.x - mx,
    dy = P.y - my,
    d = Math.hypot(dx, dy) || 1;
  m.walk = 0;
  if (f.hand) {
    // Sie läuft an seiner Hand; schneller als sie kommt Lio nicht vom Fleck
    if (d > ARM) {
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
    const s = SLIPS[f.i];
    if (s && m.x > s[0]) {
      f.hand = 0;
      f.lost = 1;
      tone(392, 0.9, 'sine', 0.045, -150);
      bark({ px: m.x * TS, py: m.y * TS - 6 }, s[1], 3.2);
      f.hold = 1.1;
    }
  } else {
    if (f.hold > 0) f.hold -= dt;
    else if (d < 19) {
      f.hand = 1;
      tone(330, 0.25, 'sine', 0.04, 60);
      if (f.lost) {
        floatTxt(P.x, P.y - 24, SLIPS[f.i][2], '#ffe9a8');
        f.i++;
        f.lost = 0;
      }
    }
  }
  if (m.x >= FLEE.x1 - 1 || f.front > m.x * TS - 8) {
    const far = m.x >= FLEE.x1 - 1;
    m.walk = 0;
    game.flee = null;
    f.done(far);
  }
}
