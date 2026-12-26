/**
 * Kapitel 5: Elektrizität. Volthafen (60 × 46 Kacheln): in der Mitte der
 * Platz mit Springbrunnen, im Norden Kino und Fernmeldeamt an der
 * Straßenbahn, im Osten der Funkturm und das Umspannwerk zwischen
 * Strommasten, im Westen der Stadtpark mit dem Armenviertel. Hinter der
 * Schranke im Norden liegt das Kraftwerk mit dem Dynamo.
 */
import { rng } from '../core/rng.js';
import { AS, CB, DG, EN, FL, G, LM, PALI, RL, RO, SG, TR, VOR } from './tiles.js';
import { enlarge } from './grow.js';
import { LANDS } from './lands.js';
import { mkWorld } from './world.js';

const ELEC_W = 60;
const ELEC_H = 46;
/** Die Schranke im Pass (öffnet sich nach der Begegnung im Umspannwerk). */
const P_ELEC_GATE = [
  [29, 16],
  [30, 16],
  [31, 16],
];
/** Sicherer Bereich: die Lichtstadt. */
const ELEC_SAFE = { x0: 17, y0: 20, x1: 45, y1: 44 };
/** Wo die Erfinderin Edda Volt steht (für Aufgabe und Pfeil). */
const P_NORA = { x: 33.5, y: 28.8 };
/** Wo die Telefonistin vor dem Fernmeldeamt steht. */
const P_OPERATOR = { x: 39.5, y: 25.6 };
/** Ida, die Funkerin, am Funkturm. */
const P_RADIO = { x: 50.5, y: 26.8 };
/** Mitte des Umspannwerks: Hier wartet um Mitternacht der Schatten. */
const P_SUBSTATION = { x: 50.5, y: 35.5 };
/** Theo, Eddas Bruder, im Armenviertel am Stadtpark. */
const P_THEO = { x: 11.5, y: 32.6 };

/** Grundriss, 60 × 46 Felder; `enlarge` macht daraus die fertige Welt (Zahlen hier gelten nur im Grundriss). */
function plan() {
  const W = ELEC_W,
    H = ELEC_H,
    w = mkWorld('elec', W, H, G),
    R = rng(1925);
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
    const n = Math.sin(x * 0.27) + Math.cos(y * 0.31) + Math.sin((x - y) * 0.15);
    if (n > 1.35) gnd(x, y, FL);
  });
  // Westen: Stadtpark
  rect(2, 19, 15, H - 3, (x, y) => {
    gnd(x, y, DG);
    if (R() < 0.4) set(x, y, TR);
  });
  // Norden: Hügel mit Felsen
  rect(2, 2, 57, 13, (x, y) => {
    if (R() < 0.09) set(x, y, RO);
    else if (R() < 0.07) set(x, y, TR);
  });
  // Klippen mit Pass und Schranke
  rect(2, 14, 57, 18, (x, y) => {
    if (x >= 29 && x <= 31) return;
    set(x, y, RO);
  });
  rect(29, 13, 31, 19, (x, y) => gnd(x, y, CB));
  P_ELEC_GATE.forEach(([x, y]) => set(x, y, PALI));
  // Ränder
  rect(0, 0, W - 1, H - 1, (x, y) => {
    if (x < 2 || x >= W - 2 || y < 2 || y >= H - 2) set(x, y, R() < 0.3 ? TR : RO);
  });
  // Osten: Wiese mit Bäumen um den Funkturm
  rect(47, 19, W - 3, H - 3, (x, y) => {
    if (R() < 0.1) set(x, y, TR);
  });

  // ---------- Lichtstadt Lumina ----------
  rect(17, 20, 46, 43, (x, y) => {
    gnd(x, y, AS); // gepflasterte Hafenstadt statt Wiese (Review 3)
  });
  rect(24, 29, 36, 36, (x, y) => gnd(x, y, CB)); // Platz
  rect(29, 19, 31, 28, (x, y) => gnd(x, y, CB)); // nach Norden
  rect(29, 37, 31, 42, (x, y) => gnd(x, y, CB)); // zum Zeitstrudel
  rect(10, 33, 23, 33, (x, y) => gnd(x, y, CB)); // in den Park
  rect(37, 31, 50, 32, (x, y) => gnd(x, y, CB)); // zum Funkturm
  rect(18, 28, 44, 28, (x, y) => gnd(x, y, CB)); // Gehsteig
  rect(18, 25, 44, 25, (x, y) => gnd(x, y, CB)); // Gehsteig
  // Straßenbahngleis quer durch die Stadt
  rect(17, 26, 47, 27, (x, y) => gnd(x, y, RL));
  // Gebäude
  lm('cinema', 19, 20, 6, 4);
  lm('exchange', 37, 21, 6, 4);
  lm('tram', 22, 26, 4, 2);
  lm('fountain', 29, 32, 2, 2);
  lm('kiosk', 25, 30, 2, 2);
  lm('stall', 34, 30, 2, 2);
  for (const [x, y] of [
    [19, 30],
    [19, 37],
    [38, 37],
    [42, 37],
    [24, 38],
    [34, 38],
    [25, 20],
    [33, 20],
  ])
    lm('apartment', x, y, 3, 3);
  for (const [x, y] of [
    [24, 29],
    [36, 29],
    [24, 36],
    [36, 36],
    [28, 24],
    [32, 24],
    [28, 38],
    [32, 38],
    [28, 42],
    [32, 42],
    [20, 29],
    [41, 29],
    [41, 33],
    [45, 30],
    [23, 32],
  ])
    lm('elamp', x, y);
  lm('advert', 23, 34);
  lm('advert', 37, 34);
  lm('radiotower', 50, 24, 2, 2);
  for (const [x, y] of [
    [47, 29],
    [53, 29],
    [47, 35],
    [53, 35],
    [50, 40],
  ])
    lm('pylon', x, y);
  // Umspannwerk zwischen den Masten: freier Platz
  rect(48, 33, 53, 38, (x, y) => gnd(x, y, CB));
  rect(48, 32, 53, 32, (x, y) => gnd(x, y, G));
  // Armenviertel am Parkrand
  rect(10, 31, 13, 33, (x, y) => gnd(x, y, DG));
  // Zeitstrudel im Süden
  gnd(30, 41, VOR);
  w.g[I(30, 41)] = CB;

  // ---------- Geheimnisse ----------
  // Verstecke liegen im neuen Land (world/lands.js)

  // ---------- Norden: Kraftwerk ----------
  rect(23, 2, 37, 12, (x, y) => {
    const t = w.t[I(x, y)];
    if (t === TR || t === RO) gnd(x, y, G);
  });
  lm('powerplant', 27, 3, 7, 4);
  // Strommasten und Laternen am Weg zum Kraftwerk (#106)
  for (const x of [24, 36]) for (const y of [7, 11]) lm('pylon', x, y);
  for (const x of [28, 32]) for (const y of [8, 11]) lm('elamp', x, y);
  lm('shack', 10, 31, 2, 2); // Theos Hütte im Armenviertel
  set(30, 6, EN);
  rect(30, 7, 30, 12, (x, y) => gnd(x, y, CB));
  rect(42, 4, 44, 6, (x, y) => gnd(x, y, G));

  // ---------- Bewohner, Truhen, Schilder ----------
  w.ent = [{ x: 30, y: 6, d: 'plant' }];
  w.chests = [
    { id: 'el:hp', x: 13.5, y: 40.5, it: 'hp' },
    { id: 'el:s', x: 7.5, y: 27.5, it: 's30' },
    { id: 'el:o', x: 43.5, y: 5.5, it: 'ore' },
    { id: 'el:shell', x: 56.5, y: 42.5, it: 'shell' }, // Miras Muschel
  ];
  w.npcs = [
    {
      id: 'nora',
      x: P_NORA.x,
      y: P_NORA.y,
      name: 'Edda Volt',
      col: '#2a4a6a',
      hair: '#1a1010',
      until: 'edda_dead',
    },
    {
      id: 'ida',
      x: P_RADIO.x,
      y: P_RADIO.y,
      name: 'Ida',
      col: '#4a4a8a',
      hair: '#e8d8a0',
      until: 'el_ida',
    },
    {
      id: 'theo',
      x: P_THEO.x,
      y: P_THEO.y,
      name: 'Theo',
      col: '#4a3a2a',
      hair: '#c9c3b5',
      after: 'el_hints',
    },
    {
      id: 'frieda',
      x: P_OPERATOR.x,
      y: P_OPERATOR.y,
      name: 'Frieda',
      col: '#5a2a4a',
      hair: '#c8642a',
    },
    { id: 'max', x: 22.5, y: 24.8, name: 'Max', col: '#1a1a22', hair: '#3a2210' },
    { id: 'hanne', x: 25.5, y: 32.2, name: 'Hanne', col: '#3a6a4a', hair: '#e0b050' },
    { id: 'lotte', x: 34.5, y: 32.2, name: 'Lotte', col: '#c8a040', hair: '#1a1010' },
    { id: 'emil', x: 27.5, y: 28.6, name: 'Emil', col: '#2a3a5a', hair: '#7a6a5a' },
    { id: 'kurt', x: 45.5, y: 33.6, name: 'Kurt', col: '#6a5a3a', hair: '#c9c3b5' },
    { id: 'paula', x: 28.5, y: 35.2, name: 'Paula', col: '#c84a6a', hair: '#6b3d1c', kid: 1 },
    // Straßenmusik am Strudel
    {
      id: 'rosa',
      x: 27.4,
      y: 40.6,
      name: 'Rosa',
      col: '#a03a4a',
      hair: '#1a1010',
      plays: 'violin',
    },
    { id: 'jupp', x: 26.6, y: 41.8, name: 'Jupp', col: '#3a4a3a', hair: '#8a5a2a', plays: 'horn' },
    { id: 'brick', x: 33.5, y: 41.4, name: 'Brick', col: '#151515', hair: '#0a0a0a' },
  ];
  const sign = (x, y, txt) => {
    set(x, y, SG);
    w.signs.push({ x, y, txt });
  };
  sign(28, 20, 'Volt-Kraftwerk|SCHRANKE. Zutritt nur für Personal von Edda Volt.');
  sign(47, 33, 'Umspannwerk|Hochspannung! Lebensgefahr! Nachts bitte erst recht nicht betreten.');
  sign(36, 25, 'Fernmeldeamt|Bitte fassen Sie sich kurz. Hinter Ihnen warten noch 40 Anrufer.');
  sign(
    16,
    32,
    'Stadtpark|Abends Laternen-Promenade. Am Westrand: das Armenviertel. Dort brennt kein Licht.',
  );
  sign(32, 40, 'Magistrat|Volthafen – die erste Stadt, die niemals dunkel ist. Dank Edda Volt.');
  w.spawns = [
    ['rat', 8, 21],
    ['rat', 12, 35],
    ['spark', 6, 41],
    ['spark', 51, 21],
    ['bot', 54, 31],
    ['spark', 55, 42],
    ['slime', 10, 28],
    ['spark', 21, 8],
    ['bat', 40, 9],
    ['bot', 15, 8],
    ['bot', 46, 6],
  ];
  w.ow = true;
  w.safe = ELEC_SAFE;
  w.start = { x: 30.5, y: 41.5 };
  w.home = { x: 30.5, y: 38.5 };
  w.vortex = { x: 30, y: 41 };
  w.song = 'elec';
  return w;
}

const LAND = enlarge(plan, LANDS.elec);
export const genElec = LAND.gen;
/** Stelle des Grundrisses in der fertigen Welt. */
export const elecAt = LAND.at;
export const ELEC_GATE = LAND.gate(P_ELEC_GATE);
export const NORA = LAND.pt(P_NORA);
export const OPERATOR = LAND.pt(P_OPERATOR);
export const RADIO = LAND.pt(P_RADIO);
export const SUBSTATION = LAND.pt(P_SUBSTATION);
export const THEO = LAND.pt(P_THEO);
