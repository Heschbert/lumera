/**
 * Epoche 3: die Seefahrt. Die Hafenstadt Kap Weißwind (60 × 46 Kacheln): im
 * Osten Kai (Ankunft), Stege, Schiffe, Leuchtturm und die graue Nebelwand, in der Mitte der Marktplatz
 * mit Kontor und Erfinderwerkstatt, im Westen ein Piratenwald. Hinter dem
 * Schlagbaum im Norden liegt die Nebelgrotte mit Vargas Flaggschiff.
 */
import { rng } from '../core/rng.js';
import { CB, DG, EN, FL, G, LM, PALI, PLK, RO, SA, SG, TR, VOR, WA } from './tiles.js';
import { enlarge } from './grow.js';
import { LANDS } from './lands.js';
import { mkWorld } from './world.js';

const SEA_W = 60;
const SEA_H = 46;
/** Der Schlagbaum im Pass (öffnet sich, sobald die „Morgenstern“ die Nebelgrotte erreicht hat). */
const P_SEA_GATE = [
  [29, 16],
  [30, 16],
  [31, 16],
];
/** Sicherer Bereich: die Hafenstadt. */
const SEA_SAFE = { x0: 17, y0: 20, x1: 45, y1: 44 };
/** Wo der Hafenmeister steht (für Aufgabe und Pfeil). */
const P_HARBOR = { x: 39.5, y: 31.6 };
/** Die drei Teile der Ordenskarte: Leuchtturm, Schiffsfriedhof, Perlentaucher-Bucht. */
const P_MAP_PARTS = [
  { id: 'se:m1', x: 42.5, y: 24.5, it: 'map1', rz: 'compass', need: 'sea_met' },
  { id: 'se:m2', x: 46.5, y: 20.5, it: 'map2', hidden: 'raft', need: 'sea_met' },
  { id: 'se:m3', x: 46.5, y: 41.5, it: 'map3', rz: 'clam', need: 'sea_met' },
];
/** Wo die Kapitänin steht. */
const P_CAPTAIN = { x: 46.5, y: 30.6 };

/** Grundriss, 60 × 46 Felder; `enlarge` macht daraus die fertige Welt (Zahlen hier gelten nur im Grundriss). */
function plan() {
  const W = SEA_W,
    H = SEA_H,
    w = mkWorld('sea', W, H, G),
    R = rng(1492);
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
    const n = Math.sin(x * 0.29) + Math.cos(y * 0.33) + Math.sin((x - y) * 0.12);
    if (n > 1.3) gnd(x, y, FL);
  });
  // Westen: Piratenwald
  rect(2, 19, 15, H - 3, (x, y) => {
    gnd(x, y, DG);
    if (R() < 0.45) set(x, y, TR);
  });
  // Norden: Nebelküste mit Felsen und Bäumen
  rect(2, 2, 46, 13, (x, y) => {
    if (R() < 0.07) set(x, y, RO);
    else if (R() < 0.08) set(x, y, TR);
  });
  // Klippen mit Pass und Schlagbaum
  rect(2, 14, 46, 18, (x, y) => {
    if (x >= 29 && x <= 31) return;
    set(x, y, RO);
  });
  rect(29, 13, 31, 19, (x, y) => gnd(x, y, CB));
  P_SEA_GATE.forEach(([x, y]) => set(x, y, PALI));
  // Ränder
  rect(0, 0, W - 1, H - 1, (x, y) => {
    if (x < 2 || y < 2 || y >= H - 2) set(x, y, R() < 0.3 ? TR : RO);
  });
  // Osten: Strand und offenes Meer
  const coast = (y) => 47 + Math.round(Math.sin(y * 0.35) * 1.2);
  rect(40, 0, W - 1, H - 1, (x, y) => {
    const c = coast(y);
    if (x >= c) gnd(x, y, WA);
    else if (x >= c - 3) gnd(x, y, SA);
  });
  // die Klippen reichen bis ins Meer (kein Weg am Strand vorbei)
  rect(40, 14, W - 1, 18, (x, y) => set(x, y, RO));

  // ---------- Hafenstadt Kap Weißwind ----------
  rect(17, 20, 44, 43, (x, y) => {
    const t = w.t[I(x, y)];
    if (t === TR || t === RO) gnd(x, y, G);
  });
  rect(24, 29, 36, 36, (x, y) => gnd(x, y, CB)); // Marktplatz
  rect(29, 19, 31, 28, (x, y) => gnd(x, y, CB)); // nach Norden
  rect(29, 37, 31, 39, (x, y) => gnd(x, y, CB)); // Südgasse
  rect(10, 33, 23, 33, (x, y) => gnd(x, y, CB)); // in den Wald
  rect(37, 30, 43, 31, (x, y) => gnd(x, y, CB)); // zum Hafen
  // Steg ins Meer und Galeone
  rect(42, 29, 53, 30, (x, y) => gnd(x, y, PLK));
  rect(45, 35, 52, 36, (x, y) => gnd(x, y, PLK));
  // Kai: Hier kommt Lio an, mit Blick auf Schiffe und Nebelwand (#106)
  rect(41, 31, 45, 37, (x, y) => w.t[I(x, y)] !== WA && gnd(x, y, PLK));
  lm('galleon', 49, 25, 7, 4); // Marens „Morgenstern“
  lm('galley', 46, 33, 6, 2); // Galeere mit Nerea an der Ruderbank
  lm('sloop', 49, 38, 4, 3);
  // Schiffsfriedhof nördlich des Stegs
  lm('wreck', 49, 19, 4, 3);
  lm('wreckbow', 46, 22, 2, 1);
  // Gebäude
  lm('kontor', 32, 23, 5, 4);
  lm('workshop', 23, 23, 4, 3);
  for (const [x, y] of [
    [19, 28],
    [19, 37],
    [38, 37],
    [19, 22],
  ])
    lm('rhouse', x, y, 3, 3);
  lm('fountain', 29, 32, 2, 2);
  lm('stall', 25, 30, 2, 2);
  lm('stall', 34, 30, 2, 2);
  for (const [x, y] of [
    [24, 29],
    [36, 29],
    [24, 36],
    [36, 36],
  ])
    lm('lamp', x, y);
  for (const [x, y] of [
    [41, 27],
    [42, 32],
    [27, 36],
  ])
    lm('cargo', x, y);
  lm('cannon', 43, 27);
  // Leuchtturm auf Felsen am Hafen
  rect(40, 19, 44, 23, (x, y) => {
    if (w.t[I(x, y)] !== WA) set(x, y, RO);
  });
  lm('farol', 41, 20, 2, 2);
  [
    [22, 31],
    [38, 33],
    [22, 42],
    [37, 42],
  ].forEach(([x, y]) => gnd(x, y, FL));
  // Zeitstrudel mitten auf dem Kai
  gnd(43, 34, VOR);
  w.g[I(43, 34)] = PLK;

  // ---------- Geheimnisse ----------
  // Verstecke liegen im neuen Land (world/lands.js)

  // ---------- Norden: Nebelgrotte ----------
  rect(23, 2, 37, 12, (x, y) => {
    const t = w.t[I(x, y)];
    if (t === TR || t === RO) gnd(x, y, G);
  });
  // Lagune: Steg durchs Wasser zur Grotte, daneben Vargas Flaggschiff, fest zwischen den Felsen (#106)
  rect(20, 2, 42, 11, (x, y) => {
    const e = Math.abs(y - 7) / 2 + (Math.sin(y * 1.7) + 1) * 0.6;
    if (x >= 20 + e && x <= 42 - e) set(x, y, y < 3 ? RO : WA);
  });
  // Uferweg südlich der Lagune bis zum Strand im Osten
  rect(19, 12, 46, 13, (x, y) => [TR, RO].includes(w.t[I(x, y)]) && gnd(x, y, x > 43 ? SA : G));
  for (const [x, y] of [
    [22, 9],
    [24, 5],
    [25, 10],
    [32, 11],
    [36, 11],
    [40, 11],
    [41, 7],
    [37, 5],
    [40, 4],
    [26, 7],
  ])
    set(x, y, RO);
  lm('flagship', 33, 7, 7, 4);
  lm('seacave', 27, 3, 7, 4);
  set(30, 6, EN);
  rect(30, 7, 30, 12, (x, y) => gnd(x, y, PLK));
  rect(31, 8, 32, 9, (x, y) => gnd(x, y, PLK)); // Landungssteg am Bug
  rect(42, 4, 44, 6, (x, y) => gnd(x, y, G));

  // ---------- Bewohner, Truhen, Schilder ----------
  w.ent = [{ x: 30, y: 6, d: 'nebel' }];
  w.chests = [
    { id: 'se:hp', x: 13.5, y: 40.5, it: 'hp' },
    { id: 'se:s', x: 7.5, y: 27.5, it: 's30' },
    { id: 'se:o', x: 43.5, y: 5.5, it: 'ore' },
    { id: 'se:shell', x: 7.5, y: 34.5, it: 'shell' }, // Miras Muschel
    ...P_MAP_PARTS.map((m) => ({ ...m })),
  ];
  w.npcs = [
    {
      id: 'marena',
      x: P_CAPTAIN.x,
      y: P_CAPTAIN.y,
      name: 'Maren',
      col: '#2a5a7a',
      hair: '#c08a3a',
      until: 'sea_end',
    },
    {
      id: 'jonte',
      x: 48.5,
      y: 29.6,
      name: 'Jonte',
      col: '#4a5a6a',
      hair: '#2a1a10',
      until: 'jonte_gone',
    },
    {
      id: 'varga',
      x: 30.5,
      y: 8.6,
      name: 'Varga',
      col: '#6a6a74',
      hair: '#d8d8d8',
      after: 'sea_map',
      until: 'sea_varga',
    },
    {
      id: 'nerea',
      x: 48.5,
      y: 34.4,
      name: 'Nerea',
      col: '#8a6a4a',
      hair: '#2a1c12',
      until: 'sea_sister',
    },
    {
      id: 'ottavio',
      x: P_HARBOR.x,
      y: P_HARBOR.y,
      name: 'Ottavio',
      col: '#5a3a2a',
      hair: '#c9c3b5',
    },
    { id: 'leona', x: 24.5, y: 27.2, name: 'Leona', col: '#6a4a8a', hair: '#e0b050' },
    { id: 'sabia', x: 25.5, y: 32.2, name: 'Sabia', col: '#c07a2a', hair: '#3a2210' },
    { id: 'liana', x: 34.5, y: 32.2, name: 'Liana', col: '#3a8a6a', hair: '#e0b050' },
    { id: 'brannelli', x: 34.5, y: 27.6, name: 'Brannelli', col: '#4a4a5a', hair: '#2a1a10' },
    { id: 'grumo', x: 41.5, y: 35.4, name: 'Grumo', col: '#e8e8f0', hair: '#7a6a5a' },
    { id: 'pimo', x: 28.5, y: 35.2, name: 'Pimo', col: '#c84a3a', hair: '#6b3d1c', kid: 1 },
    { id: 'brick', x: 44.5, y: 31.6, name: 'Brick', col: '#151515', hair: '#0a0a0a' },
  ];
  // Vermisstentafel am Kai (Story S5) und wer von ihnen zurückkam
  lm('board', 41, 33);
  w.acts = { '41,33': 'missing' };
  w.npcs.push(
    {
      id: 'broder',
      x: 44.5,
      y: 36.5,
      name: 'Broder',
      col: '#4a5a7a',
      hair: '#c9c3b5',
      after: 'sea_s_broder',
    },
    {
      id: 'henk',
      x: 42.6,
      y: 36.4,
      name: 'Henk',
      col: '#7a4a3a',
      hair: '#7a6a5a',
      after: 'sea_s_henk',
    },
    {
      id: 'tjark',
      x: 44.6,
      y: 32.8,
      name: 'Tjark',
      col: '#c8a04a',
      hair: '#e0b050',
      kid: 1,
      after: 'sea_s_tjark',
    },
  );
  const sign = (x, y, txt) => {
    set(x, y, SG);
    w.signs.push({ x, y, txt });
  };
  sign(28, 20, 'Hafenamt|SCHLAGBAUM. Wegen des Grauen Meeres geschlossen. – Der Hafenmeister');
  sign(
    37,
    29,
    'Hafenamt|ZUM HAFEN → Alle Ausfahrten gesperrt. Bis auf Weiteres. Ausnahmen: keine.',
  );
  sign(
    16,
    32,
    'Warnung|Im Wald treiben sich Piraten herum. Wertsachen bitte nicht spazieren tragen.',
  );
  sign(32, 38, 'Stadtrat|Kap Weißwind – Tor zur Welt. Die Welt ist übrigens rund, sagt Liana.');
  w.spawns = [
    ['pirate', 8, 21],
    ['pirate', 12, 35],
    ['pirate', 6, 41],
    ['crab', 45, 8],
    ['crab', 45, 39],
    ['crab', 44, 42],
    ['mist', 46, 12],
    ['slime', 10, 28],
    ['mist', 21, 8],
    ['mist', 40, 9],
    ['mist', 15, 8],
    ['pirate', 17, 11],
  ];
  // unter Schiffen und Lagunenfelsen liegt Wasser
  const wet = (x, y) => (w.g[I(x, y)] = WA);
  for (const [k, ww, hh] of [
    ['galleon', 7, 4],
    ['galley', 6, 2],
    ['sloop', 4, 3],
    ['wreck', 4, 3],
    ['flagship', 7, 4],
  ]) {
    const l = w.lm.find((m) => m.k === k);
    rect(l.x, l.y, l.x + ww - 1, l.y + hh - 1, wet);
  }
  rect(20, 3, 42, 11, (x, y) => w.t[I(x, y)] === RO && wet(x, y));
  w.ow = true;
  w.safe = SEA_SAFE;
  w.start = { x: 43.5, y: 34.5 };
  w.home = { x: 30.5, y: 38.5 };
  w.vortex = { x: 43, y: 34 };
  w.crossAt = { x: 30, y: 41 }; // Wegkreuzungen bleiben in der Südstadt
  w.sea = { x0: 19, y0: 0, x1: W - 1, y1: H - 1 }; // Brandung
  w.fog = [
    { x0: 55 }, // graue Wand auf dem Meer
    { x0: 16, y0: 0, x1: 46, y1: 13 }, // Lagune
  ];
  w.song = 'sea';
  return w;
}

const LAND = enlarge(plan, LANDS.sea);
export const genSea = LAND.gen;
/** Stelle des Grundrisses in der fertigen Welt. */
export const seaAt = LAND.at;
export const SEA_GATE = LAND.gate(P_SEA_GATE);
export const HARBOR = LAND.pt(P_HARBOR);
export const CAPTAIN = LAND.pt(P_CAPTAIN);
export const MAP_PARTS = LAND.chests((c) => c.need);
