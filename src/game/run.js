/**
 * Große Spielszenen zwischen Stadt und Dungeon, je Kapitel eine (die Überfahrt der Seefahrt liegt in `voyage.js`).
 * Jede Szene ist ein Modul mit denselben Teilen; hier liegen Beginn, Rückschlag und Ende.
 *
 *   gen()         eigene Welt (`w.start`, `w.inside`), gebaut in world/
 *   gate(S, w, x, y)   wahr: Lio steht dort, wo die Szene beginnt (Felder) · use(r)  das Zeitwerkzeug (B)
 *   init(w)       eigener Zustand, landet in `game.run`
 *   begin(r)      erste Worte · tick(r, dt) jedes Bild nach Lios Bewegung
 *   drive(r, dt, ix, iy, keys)   ersetzt Lios Bewegung ganz (Fahrzeuge, Schwerelosigkeit)
 *   reset(r)      nach einem Rückschlag · flag  gesetzt, wenn geschafft · land(r)  danach, noch im Schwarzen
 *
 * Lio stirbt hier nicht: Fällt sein Leben auf 0 oder scheitert er, geht es am letzten Halt (`r.at`) weiter.
 */
import { playScene } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { bark } from '../render/barks.js';
import { buildLayer } from '../render/chunks.js';
import { dlg } from '../ui/dialog.js';
import { DW, SOLID } from '../world/tiles.js';
import { clampCam } from './camera.js';
import { enterWorld, transition } from './flow.js';
import { cata } from './cata.js';
import { eva } from './eva.js';
import { lair } from './lair.js';
import { lied } from './lied.js';
import { lore } from './lore.js';
import { roofs } from './roofs.js';
import { storm } from './storm.js';
import { tube } from './tube.js';
import { wood } from './wood.js';

export const RUNS = { wood, lair, storm, lied, cata, lore, roofs, tube, eva };

export function startRun(id) {
  const R = RUNS[id];
  if (game.run || game.fadeDir) return;
  transition(() => {
    const w = R.gen();
    buildLayer(w);
    enterWorld(w, w.start.x, w.start.y, R.dir ?? 1);
    game.run = { id, R, w, t: 0, at: { ...w.start }, falls: 0, ...R.init?.(w) };
    playScene(R.song || 'dread');
    clampCam(true);
    R.begin?.(game.run);
  }, 1);
}

/** Jedes Bild, nach Bewegung und Gegnern. */
export function runTick(dt) {
  const r = game.run;
  if (!r) return;
  if (game.world !== r.w) return void (game.run = null);
  if (dlg || game.state !== 'play' || r.over) return;
  r.t += dt;
  r.R.tick?.(r, dt);
}

/** Passt Lio an diese Stelle (Felder), ohne in einer Wand zu stecken? */
const fits = (w, x, y) =>
  [-0.4, 0.4].every((a) =>
    [-0.4, 0.4].every((b) => !SOLID.has(w.t[Math.floor(y + b) * w.w + Math.floor(x + a)] ?? DW)),
  );
/** Neuer Halt (Felder). Läge er in einer Wand, gilt die nächste freie Feldmitte. */
export function halt(r, x, y) {
  if (!fits(r.w, x, y)) {
    let best = null;
    for (let b = -5; b <= 5; b++)
      for (let a = -5; a <= 5; a++) {
        const px = Math.floor(x) + a + 0.5,
          py = Math.floor(y) + b + 0.5,
          d = Math.hypot(px - x, py - y);
        if ((!best || d < best.d) && fits(r.w, px, py)) best = { x: px, y: py, d };
      }
    if (!best) return;
    ({ x, y } = best);
  }
  r.at = { x, y };
}

/** Rückschlag: abblenden, zurück zum letzten Halt. */
export function failRun(line, heal = 0.6) {
  const r = game.run;
  if (!r || r.over) return;
  r.over = true;
  r.falls++;
  transition(() => {
    game.S.hp = Math.max(game.S.hp, Math.round(game.S.max * heal));
    game.P.x = r.at.x * TS;
    game.P.y = r.at.y * TS;
    Object.assign(game.P, { vx: 0, vy: 0, kt: 0, roll: 0, inv: 1.2 });
    game.ents = [];
    game.shots = [];
    r.R.reset?.(r);
    r.over = false;
    clampCam(true);
    if (line) bark({ px: game.P.x, py: game.P.y }, line, 3.4);
  }, 0.7);
}

/** Geschafft. */
export function endRun() {
  const r = game.run;
  if (!r || (r.over && !r.ending)) return;
  r.over = r.ending = true;
  game.S.flags[r.R.flag] = 1;
  store();
  transition(() => {
    game.run = null;
    playScene(null);
    r.R.land(r);
  }, 1);
}
