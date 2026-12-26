/**
 * Epoche 4: Dampf und Industrie. Die Fabrikstadt Rußheim (60 × 46
 * Kacheln): in der Mitte der Platz mit Uhrturm, im Norden Fabrik und Bahnhof
 * an den Gleisen, im Osten Kanal und Kohlenhof, im Westen der Stadtpark.
 * Hinter dem Eisentor im Norden führt die Zeche unter die Fabrik bis zum Hochofen.
 */
import { rng } from '../core/rng.js';
import { AS, CB, DG, EN, FL, G, LM, PALI, PLK, RL, RO, SG, TR, VOR, WA } from './tiles.js';
import { enlarge } from './grow.js';
import { LANDS } from './lands.js';
import { mkWorld } from './world.js';

const STEAM_W = 60;
const STEAM_H = 46;
/** Das Eisentor im Pass (öffnet sich, wenn die Lok wieder unter Dampf steht). */
const P_STEAM_GATE = [
  [29, 16],
  [30, 16],
  [31, 16],
];
/** Sicherer Bereich: die Fabrikstadt. */
const STEAM_SAFE = { x0: 17, y0: 20, x1: 45, y1: 44 };
/** Wo die Ingenieurin steht (für Aufgabe und Pfeil). */
const P_ENGINEER = { x: 33.5, y: 28.8 };
/** Die drei Blätter der Liste der Vierzig: Zeitungsstapel, Armenfriedhof, Gewerkschaftshaus. */
const P_FORTY = [
  { id: 'sm:l1', x: 20.5, y: 33.5, it: 'list1', rz: 'headline', need: 'steam_hid' },
  { id: 'sm:l2', x: 3.5, y: 33.5, it: 'list2', rz: 'graves', need: 'steam_hid' },
  { id: 'sm:l3', x: 43.5, y: 40.5, it: 'list3', rz: 'cipher', need: 'steam_hid' },
];
/** Die Lokomotive am Bahnsteig (Druckventil). */
const P_LOCO = { x: 38.5, y: 27.6 }; // an der Lok, nicht beim Wachmann daneben

/** Grundriss, 60 × 46 Felder; `enlarge` macht daraus die fertige Welt (Zahlen hier gelten nur im Grundriss). */
function plan() {
  const W = STEAM_W,
    H = STEAM_H,
    w = mkWorld('steam', W, H, G),
    R = rng(1830);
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
    const n = Math.sin(x * 0.31) + Math.cos(y * 0.29) + Math.sin((x + y) * 0.13);
    if (n > 1.4) gnd(x, y, FL);
  });
  // Westen: Stadtpark mit Wäldchen
  rect(2, 19, 15, H - 3, (x, y) => {
    gnd(x, y, DG);
    if (R() < 0.4) set(x, y, TR);
  });
  // Norden: Halde und Hügel mit Felsen
  rect(2, 2, 57, 13, (x, y) => {
    if (R() < 0.1) set(x, y, RO);
    else if (R() < 0.06) set(x, y, TR);
  });
  // Klippen mit Pass und Eisentor
  rect(2, 14, 57, 18, (x, y) => {
    if (x >= 29 && x <= 31) return;
    set(x, y, RO);
  });
  rect(29, 13, 31, 19, (x, y) => gnd(x, y, CB));
  P_STEAM_GATE.forEach(([x, y]) => set(x, y, PALI));
  // Ränder
  rect(0, 0, W - 1, H - 1, (x, y) => {
    if (x < 2 || x >= W - 2 || y < 2 || y >= H - 2) set(x, y, R() < 0.3 ? TR : RO);
  });
  // Osten: Kanal und Kohlenhof
  rect(47, 19, 48, H - 3, (x, y) => gnd(x, y, WA));
  rect(49, 19, W - 3, H - 3, (x, y) => {
    gnd(x, y, AS);
    if (R() < 0.08) set(x, y, RO);
  });

  // ---------- Fabrikstadt Lumenstadt ----------
  rect(17, 20, 45, 43, (x, y) => {
    const t = w.t[I(x, y)];
    if (t === TR || t === RO) gnd(x, y, G);
  });
  rect(24, 29, 36, 36, (x, y) => gnd(x, y, CB)); // Platz
  rect(29, 19, 31, 28, (x, y) => gnd(x, y, CB)); // nach Norden
  rect(29, 37, 31, 42, (x, y) => gnd(x, y, CB)); // zum Zeitstrudel
  rect(10, 33, 23, 33, (x, y) => gnd(x, y, CB)); // in den Park
  rect(37, 31, 46, 32, (x, y) => gnd(x, y, CB)); // zum Kanal
  rect(47, 31, 48, 32, (x, y) => gnd(x, y, PLK)); // Brücke
  rect(32, 28, 44, 28, (x, y) => gnd(x, y, CB)); // Bahnsteig
  // Gleise quer durch die Stadt bis in den Kohlenhof
  rect(18, 26, 46, 27, (x, y) => gnd(x, y, RL));
  rect(47, 26, 48, 27, (x, y) => gnd(x, y, RL));
  rect(49, 26, 56, 27, (x, y) => gnd(x, y, RL));
  // Gebäude
  lm('factory', 19, 20, 6, 4);
  lm('station', 37, 22, 6, 3);
  lm('loco', 37, 26, 4, 2);
  lm('clocktower', 29, 32, 2, 2);
  lm('stall', 25, 30, 2, 2);
  lm('stall', 34, 30, 2, 2);
  for (const [x, y] of [
    [19, 30],
    [19, 37],
    [38, 37],
    [42, 37],
  ])
    lm('brickhouse', x, y, 3, 3);
  for (const [x, y] of [
    [24, 29],
    [37, 30], // nicht zwischen Lok und Marktstand, sonst kein Durchkommen (#72)
    [24, 36],
    [36, 36],
    [32, 22],
  ])
    lm('gaslamp', x, y);
  for (const [x, y] of [
    [51, 23],
    [54, 29],
    [52, 36],
  ])
    lm('coal', x, y, 2, 2);
  lm('crane', 50, 32, 2, 2);
  [
    [22, 35],
    [38, 34],
    [22, 42],
    [37, 42],
  ].forEach(([x, y]) => gnd(x, y, FL));
  // Zeitstrudel im Süden
  gnd(30, 41, VOR);
  w.g[I(30, 41)] = CB;

  // Ruß statt Rasen: In der Fabrikstadt wächst nichts mehr (#106)
  rect(16, 19, 46, 43, (x, y) => [G, FL].includes(w.t[I(x, y)]) && gnd(x, y, AS));
  for (const [x, y] of [
    [24, 41],
    [36, 41],
    [26, 43],
    [40, 43],
    [18, 35],
    [44, 35],
    [34, 38],
    [26, 38],
    [34, 20],
    [27, 21],
  ])
    lm('stack', x, y);

  // ---------- Geheimnisse ----------
  // Verstecke liegen im neuen Land (world/lands.js)

  // ---------- Norden: Zeche ----------
  rect(23, 2, 37, 12, (x, y) => {
    const t = w.t[I(x, y)];
    if (t === TR || t === RO) gnd(x, y, G);
  });
  // Fabrikhof: Walzhallen, Förderbänder, Schlote und der Hochofen über der Zeche (#106)
  rect(14, 3, 47, 13, (x, y) => gnd(x, y, AS));
  lm('mill', 17, 3, 6, 4);
  lm('furnace', 36, 5, 5, 4);
  lm('belt', 18, 9, 6, 1);
  lm('belt', 32, 11, 6, 1);
  lm('belt', 20, 12, 6, 1);
  for (const [x, y] of [
    [15, 7],
    [24, 7],
    [26, 10],
    [34, 8],
    [42, 9],
    [45, 11],
    [16, 12],
    [46, 7],
  ])
    lm('stack', x, y);
  lm('coal', 39, 11, 2, 2);
  lm('minegate', 27, 3, 7, 4);
  set(30, 6, EN);
  rect(30, 7, 30, 12, (x, y) => gnd(x, y, RL));
  rect(42, 4, 44, 6, (x, y) => gnd(x, y, AS));

  // ---------- Bewohner, Truhen, Schilder ----------
  w.ent = [{ x: 30, y: 6, d: 'mine' }];
  w.acts = {};
  for (let y = 26; y <= 27; y++) for (let x = 37; x <= 40; x++) w.acts[x + ',' + y] = 'valve';
  w.chests = [
    { id: 'sm:hp', x: 13.5, y: 40.5, it: 'hp' },
    { id: 'sm:s', x: 7.5, y: 27.5, it: 's30' },
    { id: 'sm:o', x: 43.5, y: 5.5, it: 'ore' },
    { id: 'sm:shell', x: 55.5, y: 42.5, it: 'shell' }, // Miras Muschel
    ...P_FORTY.map((m) => ({ ...m })),
  ];
  w.npcs = [
    {
      id: 'hedda',
      x: P_ENGINEER.x,
      y: P_ENGINEER.y,
      name: 'Hanna',
      col: '#6a4a2a',
      hair: '#c8642a',
    },
    { id: 'wache', x: 40.5, y: 28.6, name: 'Wachmann', col: '#2a2a4a', hair: '#3a2a1a' },
    // Hannas Vater: bis zur Befreiung nur ein Automat ohne Namen
    ...[
      { name: 'Automat', until: 'steam_end' },
      { name: 'Emil', after: 'steam_end' },
    ].map((n) => ({ id: 'emil', x: 24.5, y: 24.6, col: '#7a7a84', hair: '#9a9aa0', ...n })),
    {
      id: 'auto1',
      x: 46.5,
      y: 30.6,
      name: 'Automat',
      col: '#7a7a84',
      hair: '#5a5a64',
      until: 'stahl_freed',
    },
    {
      id: 'arbeiter',
      x: 46.5,
      y: 30.6,
      name: 'Arbeiter',
      col: '#5a4a3a',
      hair: '#3a2a1a',
      after: 'stahl_freed',
    },
    {
      id: 'stahl',
      x: 17.5,
      y: 24.6,
      name: 'Baron Stahl',
      col: '#1a1a24',
      hair: '#c9c3b5',
      until: 'steam_stahl',
    },
    { id: 'otto', x: 42.5, y: 29.6, name: 'Otto', col: '#2a3a5a', hair: '#c9c3b5' },
    { id: 'marlene', x: 22.5, y: 24.8, name: 'Marlene', col: '#4a2a4a', hair: '#2a1a10' },
    { id: 'sabine', x: 25.5, y: 32.2, name: 'Sabine', col: '#8a5a3a', hair: '#e0b050' },
    { id: 'lili', x: 34.5, y: 32.2, name: 'Lili', col: '#3a6a6a', hair: '#3a2210' },
    { id: 'gruber', x: 45.5, y: 33.6, name: 'Gruber', col: '#4a4a4a', hair: '#2a1a10' },
    { id: 'fritz', x: 28.5, y: 35.2, name: 'Fritz', col: '#8a6a3a', hair: '#6b3d1c', kid: 1 },
    { id: 'brick', x: 33.5, y: 41.4, name: 'Brick', col: '#151515', hair: '#0a0a0a' },
  ];
  // Armenfriedhof im Park (Blatt 2) und Zeitungsstapel (Blatt 1): sichtbar, wovon Fritz erzählt
  for (const [x, y] of [
    [2, 32],
    [4, 32],
    [6, 32],
    [5, 35],
    [2, 35],
  ])
    lm('cross', x, y);
  rect(2, 33, 6, 34, (x, y) => gnd(x, y, DG));
  lm('papers', 19, 34);
  lm('papers', 21, 34);
  const sign = (x, y, txt) => {
    set(x, y, SG);
    w.signs.push({ x, y, txt });
  };
  sign(28, 20, 'Zechenverwaltung|EISENTOR. Öffnet nur, wenn der Kohlenzug fährt.');
  sign(36, 28, 'Bahnhof Rußheim|Abfahrt: sobald der Kessel Druck hat. Ankunft: irgendwann.');
  sign(
    16,
    32,
    'Stadtpark|Bitte den Rasen nicht betreten. Die Ratten halten sich leider nicht daran.',
  );
  sign(
    32,
    40,
    'Magistrat|Rußheim – die Stadt, die niemals stillsteht. Auch nicht sonntags. Anordnung des Barons.',
  );
  w.spawns = [
    ['rat', 8, 21],
    ['rat', 12, 35],
    ['rat', 6, 41],
    ['bot', 52, 21],
    ['bot', 54, 40],
    ['rat', 51, 34],
    ['slime', 10, 28],
    ['bat', 21, 8],
    ['bat', 40, 9],
    ['bot', 15, 8],
    ['bot', 46, 6],
  ];
  // auch unter Laternen, Häusern und Schildern kein Rasen
  const paved = (x, y) => [G, FL].includes(w.g[I(x, y)]) && (w.g[I(x, y)] = AS);
  rect(16, 19, 46, 43, paved);
  rect(14, 3, 47, 13, paved);
  w.ow = true;
  w.safe = STEAM_SAFE;
  w.start = { x: 30.5, y: 41.5 };
  w.home = { x: 30.5, y: 38.5 };
  w.vortex = { x: 30, y: 41 };
  w.song = 'steam';
  return w;
}

const LAND = enlarge(plan, LANDS.steam);
export const genSteam = LAND.gen;
/** Stelle des Grundrisses in der fertigen Welt. */
export const steamAt = LAND.at;
export const STEAM_GATE = LAND.gate(P_STEAM_GATE);
export const ENGINEER = LAND.pt(P_ENGINEER);
export const LOCO = LAND.pt(P_LOCO);
export const FORTY = LAND.chests((c) => c.need);
