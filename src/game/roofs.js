/**
 * Kapitel 5: über die Dächer, während Volthafen Viertel für Viertel dunkel wird (`world/roofs.js`). Die Dunkelheit
 * (`r.front`, Pixel) kommt von Süden. Wer darin steht, den vergisst die Stadt: `r.fear` steigt. Leuchtreklamen halten sie
 * noch ein paar Sekunden ab. Der Magnet holt Gondeln heran. Auf drei Dächern sitzt noch jemand; wen Lio nicht erreicht,
 * bevor das Licht geht, an den erinnert sich danach niemand mehr. Bis zur ersten Gondel wartet die Dunkelheit (`r.woke`).
 */
import { noise, playScene, sfx, tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from '../entities/combat.js';
import { bark } from '../render/barks.js';
import { setTile } from '../render/chunks.js';
import { say } from '../ui/dialog.js';
import { ELEC_GATE } from '../world/elec.js';
import { CELL, LIFTS, LOST, ROOF_END, ROOF_START, SIGNS, genRoofs } from '../world/roofs.js';
import { FO } from '../world/tiles.js';
import { ally } from './companions.js';
import { enterWorld } from './flow.js';
import { endRun, failRun, halt } from './run.js';

const SLOW = 27,
  FAST = 33,
  /** Weiter hinten als das bleibt die Dunkelheit nie. */
  LEASH = 230,
  /** So lange hält eine Reklame noch, wenn das Viertel schon dunkel ist. */
  GLIMMER = 6,
  FEAR = 4.2;
export const PEOPLE = ['Anton', 'Grete', 'Willi'];
const near = (o, r) => Math.hypot(o.x * TS - game.P.x, o.y * TS - game.P.y) < r;
const ida = () => (ally('ida') ? 'Ida|' : '|');

export const roofs = {
  flag: 'el_roofs',
  dir: 1,
  gen: genRoofs,
  gate: (S, w, x, y) =>
    w.id === 'elec' &&
    S.flags.el_shade &&
    !S.flags.el_roofs &&
    !S.done.plant &&
    Math.abs(x - ELEC_GATE[1][0] - 0.5) < 2 &&
    Math.abs(y - ELEC_GATE[1][1] - 2) < 2.4,
  init: () => ({
    dark: 0.42,
    light: 96,
    front: (ROOF_START.y + 9) * TS,
    fear: 0,
    signs: SIGNS.map((s) => ({ ...s, left: GLIMMER })),
    lifts: LIFTS.map((l) => ({ ...l, t: 0, on: 0 })),
    lost: LOST.map((p, i) => ({ ...p, i, st: 0 })),
    klack: 0,
  }),
  begin() {
    game.S.items.magnet = true;
    game.S.sel = 'magnet';
    say([
      '|Unten auf der Straße ist es ganz dunkel. Wer dort steht, vergisst alles. Du musst über die Dächer zum Kraftwerk.',
      ida() +
        'Edda braucht jetzt den ganzen Strom für ihr Kraftwerk. Die Stadt wird dunkel, ein Viertel nach dem anderen. Lauf vor der Dunkelheit weg!',
      ida() + 'Mit dem Magneten holst du die Gondeln heran. Die Haken dafür leuchten blau.',
    ]);
  },
  tick(r, dt) {
    const P = game.P;
    if (!r.turn && P.y < 21 * CELL * TS) {
      // Wendepunkt: ein ganzes Viertel fällt auf einmal aus
      r.turn = 1;
      r.front = Math.min(r.front, P.y + 175);
      game.shake = 0.4;
      tone(90, 1.6, 'sawtooth', 0.06, -60);
      noise(0.8, 0.08, 200);
      playScene('escape');
      floatTxt(P.x, P.y - 34, 'Das ganze Viertel ist weg!', '#ffb0a0');
    }
    if (r.woke) r.front = Math.min(r.front - (r.turn ? FAST : SLOW) * dt, P.y + LEASH);
    // Klack: wieder ein Häuserblock
    const n = Math.floor(r.front / 64);
    if (n !== r.klack) {
      r.klack = n;
      tone(130, 0.09, 'square', 0.04, -70);
      noise(0.12, 0.05, 500);
    }
    const inDark = P.y > r.front,
      sign = r.signs.find((s) => s.left > 0 && near(s, 52));
    for (const s of r.signs) {
      if (s.y * TS > r.front && s.left > 0 && (s.left -= dt) <= 0) {
        sfx.arc?.();
        burst(s.x * TS, s.y * TS, '#ffe9a0', 14, 80, 0.5, 2, 60);
      }
      if (near(s, 34) && s.y < r.at.y - 1 && P.y < r.front) halt(r, s.x, s.y + 1);
    }
    r.safe = !!sign;
    r.fear = Math.max(0, Math.min(1, r.fear + (inDark && !sign ? dt / FEAR : -dt / 1.4)));
    r.dark = 0.42 + (inDark ? (sign ? 0.12 : 0.34) : 0) + r.fear * 0.16;
    r.light = 96 - r.fear * 58;
    if (r.fear > 0 && Math.random() < dt * 3) tone(70 + Math.random() * 30, 0.4, 'sine', 0.05, -20);
    if (r.fear >= 1) return failRun('Einen Moment lang wusstest du deinen Namen nicht mehr.', 0.6);
    for (const p of r.lost) {
      if (p.st) continue;
      const x = p.x * TS,
        y = p.y * TS;
      if (!p.called && Math.hypot(x - P.x, y - P.y) < 200) {
        p.called = 1;
        bark({ px: x, py: y }, ['Ist da wer?', 'Ich sehe die Leiter nicht!', 'Mama?'][p.i], 2.4);
      }
      if (near(p, 36)) {
        p.st = 1;
        sfx.pick();
        burst(x, y - 6, '#ffe9a0', 20, 70);
        floatTxt(x, y - 24, `${PEOPLE[p.i]} kommt mit`, '#9fe8a0');
      } else if (y > r.front + 46) {
        p.st = 2;
        tone(160, 0.9, 'sine', 0.05, -110);
        floatTxt(x, y - 20, '…', '#a8a0c0');
        floatTxt(P.x, P.y - 30, 'Da war eben noch jemand. Wer?', '#a8a0c0');
      }
    }
    if (near(ROOF_END, 40)) endRun();
  },
  /** Der Magnet (B): holt die Gondel, an deren Haken Lio steht. */
  use(r) {
    const P = game.P,
      l = r.lifts.find((q) => !q.on && Math.hypot(q.x * TS - P.x, q.y * TS - P.y) < 48);
    tone(140, 0.22, 'sawtooth', 0.03, 120);
    tone(420, 0.16, 'sine', 0.03, -200);
    if (!l) return floatTxt(P.x, P.y - 20, 'Hier ist nichts aus Eisen', '#c8c4d8');
    l.on = 1;
    l.at = game.tm;
    sfx.door();
    for (const q of l.all)
      for (const [a, b] of [
        [-1, -1],
        [0, -1],
        [-1, 0],
        [0, 0],
      ])
        setTile(r.w, q.x + a, q.y + b, FO);
    game.shake = Math.max(game.shake, 0.12);
    if (r.woke) return;
    // Erst jetzt kommt die Dunkelheit: Wer noch den Haken sucht, soll nicht daran scheitern
    r.woke = 1;
    tone(90, 1.4, 'sawtooth', 0.05, -50);
    noise(0.7, 0.07, 200);
    floatTxt(P.x, P.y - 34, 'Hinter dir gehen die Lichter aus!', '#ffb0a0');
  },
  reset(r) {
    r.fear = 0;
    r.front = r.at.y * TS + 200;
    for (const s of r.signs) if (s.y * TS < r.front + 40) s.left = GLIMMER;
  },
  land(r) {
    const saved = r.lost.filter((p) => p.st === 1);
    for (const p of saved) game.S.flags['el_r_' + p.i] = 1;
    const [x, y] = [ELEC_GATE[1][0] + 0.5, ELEC_GATE[1][1] - 2.4];
    enterWorld(game.over, x, y, 1);
    game.S.pos = { x, y };
    const names = saved.map((p) => PEOPLE[p.i]);
    say([
      '|Du kletterst vom Dach. Hinter der Schranke steht das Kraftwerk.',
      names.length === 3
        ? '|Anton, Grete und Willi sind bei dir. Du hast alle drei vor der Dunkelheit gerettet.'
        : names.length
          ? `|${names.join(' und ')} hast du gerettet. Aber auf den Dächern haben drei Menschen gerufen. An die anderen erinnert sich niemand mehr.`
          : '|Auf den Dächern haben Menschen um Hilfe gerufen. Du hast keinen mitgenommen. Jetzt erinnert sich niemand mehr an sie.',
    ]);
  },
};
