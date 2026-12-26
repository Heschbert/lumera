/**
 * Epoche 7: die Zukunft. Die Mondstation Lumen (60 × 46 Kacheln): in der
 * Mitte das Atrium mit Hologramm, im Norden Sternwarte und Kommandozentrale,
 * im Osten Landeplatz und Rakete, im Westen die Gewächshaus-Kuppel.
 * Hinter der Luftschleuse im Norden liegt der Sternenreaktor mit Umbra und
 * Morrhan. Kapitel 7 spielt am Tag vor dem Unfall: Nova und Elias leben.
 */
import { rng } from '../core/rng.js';
import { DG, EN, LM, MN, MT, PALI, RO, SG, TR, VOR } from './tiles.js';
import { enlarge } from './grow.js';
import { LANDS } from './lands.js';
import { mkWorld } from './world.js';

const SPACE_W = 60;
const SPACE_H = 46;
/** Die Luftschleuse im Pass (öffnet sich, sobald der Versorgungslander gelandet ist). */
const P_SPACE_GATE = [
  [29, 16],
  [30, 16],
  [31, 16],
];
/** Sicherer Bereich: die Station. */
const SPACE_SAFE = { x0: 17, y0: 20, x1: 46, y1: 44 };
/** Wo die Kommandantin steht (für Aufgabe und Pfeil). */
const P_SOLA = { x: 33.5, y: 28.8 };
/** Wo der Pilot am Landeplatz steht. */
const P_PILOT = { x: 42.5, y: 28.6 };
/** Wo Lio im Gewächshaus landet. */
const P_GREENHOUSE = { x: 12.5, y: 33.5 };
/** Elias Morr im Atrium, neben Nova. */
const P_ELIAS = { x: 26.5, y: 35.4 };

/** Grundriss, 60 × 46 Felder; `enlarge` macht daraus die fertige Welt (Zahlen hier gelten nur im Grundriss). */
function plan() {
  const W = SPACE_W,
    H = SPACE_H,
    w = mkWorld('space', W, H, MN),
    R = rng(2185);
  const I = (x, y) => y * W + x,
    ok = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const set = (x, y, t) => ok(x, y) && (w.t[I(x, y)] = t);
  const gnd = (x, y, g) => {
    if (!ok(x, y)) return;
    w.g[I(x, y)] = g;
    w.t[I(x, y)] = g;
  };
  const rect = (a, b, c, d, f) => {
    for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) if (ok(x, y)) f(x, y);
  };
  const lm = (k, x, y, ww = 1, hh = 1) => {
    rect(x, y, x + ww - 1, y + hh - 1, (a, b) => set(a, b, LM));
    w.lm.push({ k, x, y, fw: ww, fh: hh });
  };

  // Mondoberfläche
  rect(0, 0, W - 1, H - 1, (x, y) => gnd(x, y, MN));
  // Westen: Gewächshaus-Kuppel mit Bäumen
  rect(2, 19, 15, H - 3, (x, y) => {
    gnd(x, y, DG);
    if (R() < 0.4) set(x, y, TR);
  });
  w.lm.push({ k: 'glassdome', x: 2, y: 19 }); // Glas über dem Gewächshaus (nur gezeichnet)
  // Norden: Felsen und Krater
  rect(2, 2, 57, 13, (x, y) => {
    if (R() < 0.12) set(x, y, RO);
  });
  // Kraterwall mit Pass und Luftschleuse
  rect(2, 14, 57, 18, (x, y) => {
    if (x >= 29 && x <= 31) return;
    set(x, y, RO);
  });
  rect(29, 13, 31, 19, (x, y) => gnd(x, y, MT));
  P_SPACE_GATE.forEach(([x, y]) => set(x, y, PALI));
  // Ränder
  rect(0, 0, W - 1, H - 1, (x, y) => {
    if (x < 2 || x >= W - 2 || y < 2 || y >= H - 2) set(x, y, RO);
  });
  // Osten: Felsen
  rect(48, 19, W - 3, H - 3, (x, y) => {
    if (R() < 0.08) set(x, y, RO);
  });

  // ---------- Mondstation ----------
  rect(17, 20, 46, 43, (x, y) => {
    if (w.t[I(x, y)] === RO) gnd(x, y, MN);
  });
  rect(24, 29, 36, 36, (x, y) => gnd(x, y, MT)); // Atrium
  rect(29, 19, 31, 28, (x, y) => gnd(x, y, MT)); // nach Norden
  rect(29, 37, 31, 42, (x, y) => gnd(x, y, MT)); // zum Zeitstrudel
  rect(10, 33, 23, 33, (x, y) => gnd(x, y, MT)); // ins Gewächshaus
  rect(18, 27, 46, 28, (x, y) => gnd(x, y, MT)); // Hauptgang
  rect(39, 29, 45, 34, (x, y) => gnd(x, y, MT)); // Landeplatz
  rect(46, 30, 50, 31, (x, y) => gnd(x, y, MT)); // zur Rakete
  // Gebäude
  lm('observatory', 19, 21, 4, 4);
  lm('command', 37, 21, 6, 4);
  lm('hologram', 29, 32, 2, 2);
  lm('supply', 25, 30, 2, 2);
  lm('console', 34, 30, 2, 2);
  for (const [x, y] of [
    [19, 30],
    [19, 37],
    [38, 37],
    [42, 37],
  ])
    lm('habitat', x, y, 3, 3);
  for (const [x, y] of [
    [24, 29],
    [36, 29],
    [24, 36],
    [36, 36],
    [28, 24],
    [32, 24],
  ])
    lm('beacon', x, y);
  for (const [x, y] of [
    [24, 22],
    [33, 21],
  ])
    lm('solar', x, y, 2, 1);
  lm('rocket', 51, 26, 3, 3);
  for (const [x, y] of [
    [52, 36],
    [8, 6],
    [44, 9],
  ])
    lm('crater', x, y, 2, 2);
  // Zeitstrudel im Süden
  gnd(30, 41, VOR);
  w.g[I(30, 41)] = MT;

  // ---------- Geheimnisse ----------
  // Verstecke liegen im neuen Land (world/lands.js)

  // ---------- Norden: Sternenreaktor ----------
  rect(23, 2, 37, 12, (x, y) => {
    if (w.t[I(x, y)] === RO) gnd(x, y, MN);
  });
  lm('reactor', 27, 3, 7, 4);
  set(30, 6, EN);
  rect(30, 7, 30, 12, (x, y) => gnd(x, y, MT));
  rect(42, 4, 44, 6, (x, y) => gnd(x, y, MN));

  // ---------- Bewohner, Truhen, Schilder ----------
  w.ent = [{ x: 30, y: 6, d: 'reactor' }];
  w.chests = [
    { id: 'sp:hp', x: 13.5, y: 40.5, it: 'hp' },
    { id: 'sp:s', x: 7.5, y: 27.5, it: 's30' },
    { id: 'sp:o', x: 43.5, y: 5.5, it: 'ore' },
    { id: 'sp:shell', x: 56.5, y: 42.5, it: 'shell' }, // Miras Muschel
  ];
  w.npcs = [
    { id: 'sola', x: P_SOLA.x, y: P_SOLA.y, name: 'Sola', col: '#e8ecf4', hair: '#1a1010' },
    { id: 'juri', x: P_PILOT.x, y: P_PILOT.y, name: 'Juri', col: '#e07a20', hair: '#c8a060' },
    { id: 'ari', x: 22.5, y: 26.2, name: 'Ari', col: '#3a4a8a', hair: '#e8e8f0' },
    { id: 'robbi', x: 27.5, y: 28.6, name: 'Robbi', col: '#9aa0ac', hair: '#9aa0ac' },
    { id: 'zed', x: 25.5, y: 32.6, name: 'Zed', col: '#4a6a8a', hair: '#3a2210' },
    { id: 'flora', x: 17.5, y: 34.6, name: 'Flora', col: '#3a8a4a', hair: '#c8642a' },
    { id: 'nova', x: 28.5, y: 35.2, name: 'Nova', col: '#c8566a', hair: '#8a4a22', kid: 1 },
    { id: 'elias', x: P_ELIAS.x, y: P_ELIAS.y, name: 'Elias', col: '#e8ecf4', hair: '#6a5a4a' },
    { id: 'brick', x: 33.5, y: 41.4, name: 'Brick', col: '#151515', hair: '#0a0a0a' },
  ];
  const sign = (x, y, txt) => {
    set(x, y, SG);
    w.signs.push({ x, y, txt });
  };
  sign(28, 20, 'Luftschleuse R-1|Zum Sternenreaktor. Öffnung nur auf Befehl der Kommandantin.');
  sign(38, 29, 'Landeplatz|Bitte Abstand halten. Landungen können ruckelig sein.');
  sign(
    16,
    32,
    'Gewächshaus-Kuppel|Hier wachsen Äpfel auf dem Mond. Bitte nicht die Kuppel anstechen.',
  );
  sign(
    32,
    40,
    'Mondstation Lumen|Willkommen! Morgen: feierlicher Start des Sternenreaktors. Alle sind eingeladen.',
  );
  w.spawns = [
    ['slime', 8, 21],
    ['slime', 12, 35],
    ['drone', 6, 41],
    ['drone', 52, 21],
    ['bot', 54, 31],
    ['spark', 52, 40],
    ['slime', 10, 28],
    ['drone', 21, 8],
    ['spark', 40, 9],
    ['bot', 15, 8],
    ['bot', 46, 6],
  ];
  w.ow = true;
  w.safe = SPACE_SAFE;
  w.start = { x: 30.5, y: 41.5 };
  w.home = { x: 30.5, y: 38.5 };
  w.vortex = { x: 30, y: 41 };
  w.song = 'space';
  return w;
}

const LAND = enlarge(plan, LANDS.space);
export const genSpace = LAND.gen;
/** Stelle des Grundrisses in der fertigen Welt. */
export const spaceAt = LAND.at;
export const SPACE_GATE = LAND.gate(P_SPACE_GATE);
export const SOLA = LAND.pt(P_SOLA);
export const PILOT = LAND.pt(P_PILOT);
export const GREENHOUSE = LAND.pt(P_GREENHOUSE);
export const ELIAS = LAND.pt(P_ELIAS);
