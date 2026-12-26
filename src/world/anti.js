/**
 * Epoche 2: die Antike. Die Polis Aurelia (60 × 46 Kacheln): in der Mitte
 * die Agora mit Tempel und Marktständen, im Osten das Stadion, im Westen ein
 * Olivenhain, im Südosten die Küste. Hinter dem Bronzetor im Norden liegt
 * der Tempelberg mit der Orakelflamme (Verlies `labyr`).
 */
import { rng } from '../core/rng.js';
import { BO, BU, DG, EN, FL, G, LM, MAR, PALI, RO, SA, SG, TR, VOR, WA } from './tiles.js';
import { enlarge } from './grow.js';
import { LANDS } from './lands.js';
import { mkWorld } from './world.js';

const ANTI_W = 60;
const ANTI_H = 46;
/** Das Bronzetor im Pass (öffnet sich, sobald Pythera den Tempel versiegelt hat). */
const P_ANTI_GATE = [
  [29, 16],
  [30, 16],
  [31, 16],
];
/** Sicherer Bereich: die Polis. */
const ANTI_SAFE = { x0: 17, y0: 20, x1: 44, y1: 44 };
/** Wo der Kampfrichter im Stadion steht (für Aufgabe und Pfeil). */
const P_JUDGE = { x: 50.5, y: 26.6 };

/** Grundriss, 60 × 46 Felder; `enlarge` macht daraus die fertige Welt (Zahlen hier gelten nur im Grundriss). */
function plan() {
  const W = ANTI_W,
    H = ANTI_H,
    w = mkWorld('anti', W, H, G),
    R = rng(4242);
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
  const ell = (cx0, cy0, rx, ry, f) =>
    rect(cx0 - rx, cy0 - ry, cx0 + rx, cy0 + ry, (x, y) => {
      if (((x - cx0) / rx) ** 2 + ((y - cy0) / ry) ** 2 <= 1) f(x, y);
    });
  const lm = (k, x, y, ww = 1, hh = 1) => {
    rect(x, y, x + ww - 1, y + hh - 1, (a, b) => set(a, b, LM));
    w.lm.push({ k, x, y, fw: ww, fh: hh });
  };

  // Grundboden: sonnige Wiese, trockene Flecken
  rect(0, 0, W - 1, H - 1, (x, y) => {
    const n = Math.sin(x * 0.27) + Math.cos(y * 0.31) + Math.sin((x + y) * 0.13);
    if (n > 1.2) gnd(x, y, FL);
    else if (n < -2) gnd(x, y, SA);
  });
  // Westen: Olivenhain
  rect(2, 19, 15, H - 3, (x, y) => {
    gnd(x, y, DG);
    if ((x + y) % 3 === 0 && R() < 0.75) set(x, y, TR);
  });
  // Norden: Hügel mit Zypressen und Felsen
  rect(2, 2, W - 3, 13, (x, y) => {
    if (R() < 0.07) set(x, y, RO);
    else if (R() < 0.06) lm('cypress', x, y);
  });
  // Bergkamm mit Pass und Bronzetor
  rect(2, 14, W - 3, 18, (x, y) => {
    if (x >= 29 && x <= 31) return;
    set(x, y, RO);
  });
  rect(29, 13, 31, 19, (x, y) => gnd(x, y, MAR));
  P_ANTI_GATE.forEach(([x, y]) => set(x, y, PALI));
  // Ränder
  rect(0, 0, W - 1, H - 1, (x, y) => {
    if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) set(x, y, R() < 0.3 ? TR : RO);
  });
  // Küste im Südosten: Strand und Meer
  ell(55, 44, 14, 9, (x, y) => gnd(x, y, SA));
  ell(57, 46, 11, 7, (x, y) => gnd(x, y, WA));

  // ---------- Polis Aurelia ----------
  rect(17, 20, 43, 43, (x, y) => {
    const t = w.t[I(x, y)];
    if (t === TR || t === RO || t === LM) {
      gnd(x, y, G);
      w.lm = w.lm.filter((l) => l.x !== x || l.y !== y);
    }
  });
  rect(24, 28, 36, 37, (x, y) => gnd(x, y, MAR)); // Agora
  rect(26, 27, 34, 27, (x, y) => gnd(x, y, MAR)); // Vorplatz des Tempels
  rect(29, 19, 31, 27, (x, y) => gnd(x, y, MAR)); // Prachtstraße nach Norden
  rect(29, 38, 31, 42, (x, y) => gnd(x, y, MAR)); // zum Zeitstrudel
  rect(10, 33, 23, 33, (x, y) => gnd(x, y, MAR)); // in den Olivenhain
  rect(37, 32, 47, 32, (x, y) => gnd(x, y, MAR)); // zum Stadion
  // Tempel (7×4) nördlich der Agora
  lm('parthenon', 27, 23, 7, 4);
  // Wohnhäuser mit Ziegeldach (4×3)
  for (const [x, y] of [
    [19, 23],
    [38, 23],
    [19, 38],
    [37, 38],
  ])
    lm('domus', x, y, 4, 3);
  // Agora: Statue, Säulen, Marktstände
  lm('statue', 30, 32);
  for (const [x, y] of [
    [24, 28],
    [36, 28],
    [24, 37],
    [36, 37],
  ])
    lm('column', x, y);
  lm('stall', 25, 30, 2, 2);
  lm('stall', 34, 30, 2, 2);
  // Amphoren und Zypressen als Schmuck
  for (const [x, y] of [
    [27, 35],
    [33, 35],
    [23, 30],
  ])
    lm('amphora', x, y);
  for (const [x, y] of [
    [18, 28],
    [42, 28],
    [18, 34],
    [42, 35],
    [26, 21],
    [34, 21],
  ])
    lm('cypress', x, y);
  [
    [21, 30],
    [39, 30],
    [22, 41],
    [38, 42],
  ].forEach(([x, y]) => gnd(x, y, FL));
  // Zeitstrudel im Süden
  gnd(30, 41, VOR);
  w.g[I(30, 41)] = MAR;

  // ---------- Stadion im Osten ----------
  rect(45, 21, 57, 31, (x, y) => gnd(x, y, G));
  ell(51, 26, 6, 4, (x, y) => gnd(x, y, SA));
  for (const [x, y] of [
    [45, 22],
    [57, 22],
    [45, 30],
    [57, 30],
  ])
    lm('column', x, y);
  lm('stand', 47, 21, 9, 1);
  // Wildschweine in der Macchia rund ums Stadion
  for (let k = 0; k < 18; k++) {
    const x = 44 + Math.floor(R() * 13),
      y = 33 + Math.floor(R() * 6);
    if (w.t[I(x, y)] === G || w.t[I(x, y)] === FL) set(x, y, BU);
  }

  // ---------- Geheimnisse ----------
  // Grotte am Strand, Eingang mit Felsbrocken (Bomben)
  rect(46, 38, 50, 42, (x, y) => set(x, y, RO));
  rect(47, 39, 49, 41, (x, y) => gnd(x, y, SA));
  set(48, 38, BO);

  // ---------- Norden: Tempelberg ----------
  rect(23, 2, 37, 12, (x, y) => {
    const t = w.t[I(x, y)];
    if (t === TR || t === RO || t === LM) {
      gnd(x, y, G);
      w.lm = w.lm.filter((l) => l.x !== x || l.y !== y);
    }
  });
  lm('labyrinth', 26, 3, 9, 4);
  // Felsflanken: Der Tempelberg ist auch zu sehen, nicht nur auf dem Schild (#106)
  w.lm = w.lm.filter((l) => l.y < 2 || l.y > 5 || l.x < 20 || l.x > 40 || l.k === 'labyrinth');
  lm('berg', 20, 2, 6, 4);
  lm('berg', 35, 2, 6, 4);
  set(30, 6, EN);
  rect(30, 7, 30, 12, (x, y) => gnd(x, y, MAR));
  lm('column', 28, 9);
  lm('column', 32, 9);

  // ---------- Bewohner, Truhen, Schilder ----------
  w.ent = [{ x: 30, y: 6, d: 'labyr' }];
  w.chests = [
    { id: 'an:hp', x: 48.5, y: 40.5, it: 'hp' },
    { id: 'an:s', x: 7.5, y: 28.5, it: 's30' },
    { id: 'an:o', x: 53.5, y: 5.5, it: 'ore' },
    { id: 'an:shell', x: 3.5, y: 21.5, it: 'shell' }, // Miras Muschel
  ];
  rect(52, 4, 54, 6, (x, y) => gnd(x, y, G));
  w.npcs = [
    { id: 'thea', x: 31.8, y: 28.6, name: 'Thea', col: '#f2efe6', hair: '#c9c3b5' },
    { id: 'kleon', x: 27.5, y: 27.4, name: 'Kleon', col: '#b8a888', hair: '#d8d8d8' },
    {
      id: 'kassos',
      x: 35.5,
      y: 38.6,
      name: 'Kassos',
      col: '#8a2a1a',
      hair: '#3a2a1a',
      after: 'an_arena',
    },
    {
      id: 'talia0',
      x: 53.5,
      y: 25.2,
      name: 'Talia',
      col: '#a83a2a',
      hair: '#2a1c12',
      until: 'an_talia',
    },
    {
      id: 'pythera',
      x: 31.5,
      y: 19.6,
      name: 'Pythera',
      col: '#f4f0ff',
      hair: '#2a2236',
      after: 'an_council',
      until: 'an_sealed',
    },
    { id: 'mara', x: 25.5, y: 32.2, name: 'Mara', col: '#c04a3a', hair: '#3a2210' },
    { id: 'brannos', x: 34.5, y: 32.2, name: 'Brannos', col: '#8a6a3a', hair: '#2a1a10' },
    { id: 'sophron', x: 27.5, y: 36.6, name: 'Sophron', col: '#e8e2d2', hair: '#e8e8e8' },
    { id: 'lia', x: 22.5, y: 31.6, name: 'Lia', col: '#3a7ac0', hair: '#e0b050' },
    { id: 'pimon', x: 33.5, y: 36.5, name: 'Pimon', col: '#d8c070', hair: '#6b3d1c', kid: 1 },
    { id: 'gruon', x: 48.5, y: 28.6, name: 'Gruon', col: '#c8a050', hair: '#7a6a5a' },
    { id: 'judge', x: P_JUDGE.x, y: P_JUDGE.y, name: 'Nikandros', col: '#5a3a8a', hair: '#9a9aa0' },
    { id: 'brick', x: 33.5, y: 41.4, name: 'Brick', col: '#151515', hair: '#0a0a0a' },
  ];
  const sign = (x, y, txt) => {
    set(x, y, SG);
    w.signs.push({ x, y, txt });
  };
  sign(28, 20, 'Marmortafel|ZUM TEMPELBERG. Nur mit Erlaubnis des Orakels. – Der Rat');
  sign(44, 31, 'Marmortafel|STADION → Arena und Spiele. Rekord im Diskus: Gruon (66 m).');
  sign(16, 32, 'Marmortafel|Heiliger Olivenhain. Oliven pflücken erlaubt, Bäume umarmen auch.');
  sign(36, 40, 'Marmortafel|Bitte nicht auf die Säulen klettern. Ja, auch du, Pimon.');
  w.spawns = [
    ['boar', 47, 35],
    ['boar', 53, 36],
    ['boar', 50, 33],
    ['boar', 10, 22],
    ['boar', 8, 38],
    ['slime', 13, 41],
    ['slime', 6, 34],
    ['bat', 21, 8],
    ['bat', 41, 9],
    ['boar', 45, 6],
    ['boar', 13, 9],
  ];
  w.ow = true;
  w.safe = ANTI_SAFE;
  w.start = { x: 30.5, y: 41.5 };
  w.home = { x: 30.5, y: 38.5 };
  w.vortex = { x: 30, y: 41 };
  w.song = 'anti';
  return w;
}

const LAND = enlarge(plan, LANDS.anti);
export const genAnti = LAND.gen;
/** Stelle des Grundrisses in der fertigen Welt. */
export const antiAt = LAND.at;
export const ANTI_GATE = LAND.gate(P_ANTI_GATE);
export const JUDGE = LAND.pt(P_JUDGE);
