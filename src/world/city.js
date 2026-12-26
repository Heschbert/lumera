/**
 * Kapitel 6: Lumen City bei Nacht (60 × 46 Kacheln): in der Mitte die
 * Fußgängerzone mit Videowand, im Norden Hochhaus und Stadtmuseum an der
 * Hauptstraße, im Osten ein Park mit Handymast, im Westen der Stadtwald.
 * Hinter dem Bauzaun im Norden steht der Fernsehturm, in dem Glitch wohnt.
 */
import { rng } from '../core/rng.js';
import { CB, DG, EN, FL, G, LM, PALI, RD, RO, SG, TR, VOR } from './tiles.js';
import { enlarge } from './grow.js';
import { LANDS } from './lands.js';
import { mkWorld } from './world.js';

const CITY_W = 60;
const CITY_H = 46;
/** Der Bauzaun im Pass (öffnet sich mit dem Zugangscode). */
const P_CITY_GATE = [
  [29, 16],
  [30, 16],
  [31, 16],
];
/** Sicherer Bereich: die Innenstadt. */
const CITY_SAFE = { x0: 17, y0: 20, x1: 45, y1: 44 };
/** Wo die Programmiererin steht (für Aufgabe und Pfeil). */
const P_LINA = { x: 33.5, y: 28.8 };
/** Das Terminal am Bauzaun. */
const P_TERMINAL = { x: 32.5, y: 22.5 };
/** Der Kurator vor dem Stadtmuseum. */
const P_MUSEUM = { x: 40.5, y: 24.6 };
/** Wo Brick am Zeitstrudel steht. */
const P_BRICK = { x: 33.5, y: 41.4 };

/** Grundriss, 60 × 46 Felder; `enlarge` macht daraus die fertige Welt (Zahlen hier gelten nur im Grundriss). */
function plan() {
  const W = CITY_W,
    H = CITY_H,
    w = mkWorld('city', W, H, G),
    R = rng(2024);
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

  // Grundboden
  rect(0, 0, W - 1, H - 1, (x, y) => {
    const n = Math.sin(x * 0.33) + Math.cos(y * 0.27) + Math.sin((x + y) * 0.11);
    if (n > 1.4) gnd(x, y, FL);
  });
  // Westen: Stadtwald
  rect(2, 19, 15, H - 3, (x, y) => {
    gnd(x, y, DG);
    if (R() < 0.4) set(x, y, TR);
  });
  // Norden: Brachland mit Felsen
  rect(2, 2, 57, 13, (x, y) => {
    if (R() < 0.09) set(x, y, RO);
    else if (R() < 0.06) set(x, y, TR);
  });
  // Klippen mit Pass und Bauzaun
  rect(2, 14, 57, 18, (x, y) => {
    if (x >= 29 && x <= 31) return;
    set(x, y, RO);
  });
  rect(29, 13, 31, 19, (x, y) => gnd(x, y, CB));
  P_CITY_GATE.forEach(([x, y]) => set(x, y, PALI));
  // Ränder
  rect(0, 0, W - 1, H - 1, (x, y) => {
    if (x < 2 || x >= W - 2 || y < 2 || y >= H - 2) set(x, y, R() < 0.3 ? TR : RO);
  });
  // Osten: Park
  rect(47, 19, W - 3, H - 3, (x, y) => {
    if (R() < 0.1) set(x, y, TR);
  });

  // ---------- Lumen City ----------
  rect(17, 20, 46, 43, (x, y) => {
    const t = w.t[I(x, y)];
    if (t === TR || t === RO) gnd(x, y, G);
  });
  rect(24, 29, 36, 36, (x, y) => gnd(x, y, CB)); // Fußgängerzone
  rect(29, 19, 31, 25, (x, y) => gnd(x, y, CB)); // nach Norden
  rect(29, 37, 31, 42, (x, y) => gnd(x, y, CB)); // zum Zeitstrudel
  rect(10, 33, 23, 33, (x, y) => gnd(x, y, CB)); // in den Wald
  rect(37, 31, 49, 32, (x, y) => gnd(x, y, CB)); // in den Park
  rect(18, 28, 46, 28, (x, y) => gnd(x, y, CB)); // Gehsteig
  rect(18, 25, 46, 25, (x, y) => gnd(x, y, CB)); // Gehsteig
  // Hauptstraße
  rect(17, 26, 47, 27, (x, y) => gnd(x, y, RD));
  // Gebäude
  lm('skyscraper', 19, 20, 4, 4);
  lm('office', 37, 20, 6, 4);
  lm('car', 20, 26, 2, 1);
  lm('car', 41, 27, 2, 1);
  lm('trafficlight', 28, 24);
  lm('trafficlight', 32, 29);
  lm('terminal', 32, 22);
  lm('fountain', 29, 32, 2, 2);
  lm('imbiss', 25, 30, 2, 2);
  lm('videowall', 34, 30, 2, 2);
  lm('busstop', 23, 28, 2, 1);
  lm('cafe', 19, 30, 3, 3);
  for (const [x, y] of [
    [19, 37],
    [38, 37],
    [42, 37],
  ])
    lm('cityhouse', x, y, 3, 3);
  for (const [x, y] of [
    [24, 29],
    [36, 29],
    [24, 36],
    [36, 36],
    [26, 24],
    [34, 24],
  ])
    lm('streetlight', x, y);
  lm('antenna', 51, 24, 2, 2);
  [
    [22, 35],
    [38, 34],
    [22, 42],
    [37, 42],
  ].forEach(([x, y]) => gnd(x, y, FL));
  // Zeitstrudel im Süden
  gnd(30, 41, VOR);
  w.g[I(30, 41)] = CB;

  // Pflaster statt Wiese, eine zweite Straße im Süden und Neonhäuser (#106)
  rect(16, 19, 47, 43, (x, y) => [G, FL].includes(w.t[I(x, y)]) && gnd(x, y, CB));
  rect(16, 42, 47, 43, (x, y) => (x < 29 || x > 31) && gnd(x, y, RD));
  for (const [x, y] of [
    [23, 38],
    [34, 38],
    [24, 21],
    [33, 20],
  ])
    lm('neonhouse', x, y, 3, 3);
  lm('car', 19, 42, 2, 1);
  lm('car', 41, 43, 2, 1);
  lm('streetlight', 27, 41);
  lm('streetlight', 33, 41);
  w.grey = { x0: 37, y0: 34, x1: 47, y1: 44 }; // der ausgelöschte Straßenzug

  // ---------- Geheimnisse ----------
  // Verstecke liegen im neuen Land (world/lands.js)

  // ---------- Norden: Fernsehturm ----------
  rect(23, 2, 37, 12, (x, y) => {
    const t = w.t[I(x, y)];
    if (t === TR || t === RO) gnd(x, y, G);
  });
  // Vorplatz; der Turm steht so weit südlich, dass die ganze Höhe bis zur Spitze auf die Karte passt (#106)
  rect(17, 2, 44, 13, (x, y) => gnd(x, y, CB));
  rect(17, 12, 44, 13, (x, y) => gnd(x, y, x < 29 || x > 31 ? RD : CB));
  rect(27, 0, 33, 1, (x, y) => set(x, y, RO)); // kein Baum vor der Turmkugel
  lm('tvtower', 27, 8, 7, 4);
  set(30, 11, EN);
  for (const x of [18, 22, 36, 40]) lm('neonhouse', x, 8, 3, 3);
  for (const x of [17, 21, 25, 33, 37]) lm('neonhouse', x, 3, 3, 3);
  for (const x of [26, 34]) lm('streetlight', x, 11);

  // ---------- Bewohner, Truhen, Schilder ----------
  w.ent = [{ x: 30, y: 11, d: 'tv' }];
  w.acts = { '32,22': 'code' };
  w.chests = [
    { id: 'ci:hp', x: 13.5, y: 40.5, it: 'hp' },
    { id: 'ci:s', x: 7.5, y: 27.5, it: 's30' },
    { id: 'ci:o', x: 43.5, y: 5.5, it: 'ore' },
    { id: 'ci:shell', x: 56.5, y: 40.5, it: 'shell' }, // Miras Muschel
  ];
  w.npcs = [
    { id: 'lina', x: P_LINA.x, y: P_LINA.y, name: 'Lina', col: '#4a3a6a', hair: '#2a1a10' },
    { id: 'ben', x: 28.5, y: 21.6, name: 'Ben', col: '#e07a20', hair: '#3a2210' },
    { id: 'tom', x: 21.5, y: 28.6, name: 'Tom', col: '#2a2a30', hair: '#1a1010' },
    { id: 'kemal', x: 25.5, y: 32.6, name: 'Kemal', col: '#f4f1e8', hair: '#1a1010' },
    { id: 'mia', x: 34.5, y: 32.6, name: 'Mia', col: '#e05a8a', hair: '#e0b050' },
    { id: 'erna', x: 22.5, y: 34.6, name: 'Erna', col: '#8a6a9a', hair: '#e8e8f0' },
    { id: 'jonas', x: 28.5, y: 35.2, name: 'Jonas', col: '#3a8a6a', hair: '#6b3d1c', kid: 1 },
    {
      id: 'kurator',
      x: P_MUSEUM.x,
      y: P_MUSEUM.y,
      name: 'Kurator',
      col: '#3a3a4a',
      hair: '#c9c3b5',
    },
    // Sie laufen mitten durch den grauen Straßenzug und merken es nicht
    { id: 'pass1', x: 41.5, y: 35.6, name: 'Passantin', col: '#5a6a8a', hair: '#3a2a1a' },
    { id: 'pass2', x: 40.5, y: 41.4, name: 'Passant', col: '#7a4a4a', hair: '#1a1a1a' },
    { id: 'brick', x: P_BRICK.x, y: P_BRICK.y, name: 'Brick', col: '#151515', hair: '#0a0a0a' },
  ];
  const sign = (x, y, txt) => {
    set(x, y, SG);
    w.signs.push({ x, y, txt });
  };
  sign(28, 20, 'Baustelle|BETRETEN VERBOTEN. Zutritt zum Fernsehturm nur mit Zugangscode.');
  sign(
    37,
    25,
    'Lumen City|Willkommen! Freies WLAN in der ganzen Innenstadt. Bitte nicht nach oben schauen, da ist nur Himmel.',
  );
  sign(16, 32, 'Stadtwald|Bitte keine Drohnen steigen lassen. Danke.');
  sign(43, 24, 'Stadtmuseum|Sonderausstellung: „Der Junge mit dem Licht“. Eintritt frei.');
  sign(
    32,
    40,
    'Stadtverwaltung|Lumen City – smart, vernetzt und seit heute leider etwas verwirrt.',
  );
  w.spawns = [
    ['rat', 8, 21],
    ['rat', 12, 35],
    ['drone', 6, 41],
    ['drone', 51, 21],
    ['bot', 54, 31],
    ['drone', 52, 38],
    ['slime', 10, 28],
    ['drone', 20, 12],
    ['bat', 41, 12],
    ['bot', 15, 8],
    ['bot', 46, 6],
  ];
  // auch unter Laternen, Häusern und Schildern kein Rasen
  const paved = (x, y) => [G, FL].includes(w.g[I(x, y)]) && (w.g[I(x, y)] = CB);
  rect(16, 19, 47, 43, paved);
  rect(17, 2, 44, 13, paved);
  w.ow = true;
  w.safe = CITY_SAFE;
  w.start = { x: 30.5, y: 41.5 };
  w.home = { x: 30.5, y: 38.5 };
  w.vortex = { x: 30, y: 41 };
  w.song = 'city';
  return w;
}

const LAND = enlarge(plan, LANDS.city);
export const genCity = LAND.gen;
/** Stelle des Grundrisses in der fertigen Welt. */
export const cityAt = LAND.at;
export const CITY_GATE = LAND.gate(P_CITY_GATE);
export const LINA = LAND.pt(P_LINA);
export const TERMINAL = LAND.pt(P_TERMINAL);
export const MUSEUM = LAND.pt(P_MUSEUM);
export const BRICK = LAND.pt(P_BRICK);
