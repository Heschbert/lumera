/**
 * Epoche 1: die Steinzeit. Eine kompakte Oberwelt (60 × 46 Kacheln):
 * im Süden das Ur-Dorf von Häuptling Bruk mit dem Feuerplatz und dem
 * Zeitstrudel, im Westen der Urwald, im Osten die Säbelzahn-Steppe und
 * hinter einer Felsenge mit Palisade im Norden die Bärenhöhle.
 */
import { rng } from '../core/rng.js';
import { BO, BU, DG, EN, FL, G, LM, PA, PALI, RO, SA, SG, TR, VOR, WA } from './tiles.js';
import { enlarge } from './grow.js';
import { LANDS } from './lands.js';
import { mkWorld } from './world.js';

const STONE_W = 60;
const STONE_H = 46;
/** Die Palisade in der Felsenge (öffnet sich, wenn das Feuer brennt). */
const P_STONE_GATE = [
  [29, 16],
  [30, 16],
  [31, 16],
];
/** Was das Urfeuer braucht: Feuerstein, Zunder und Trockenholz (Aufgabe und Richtungspfeil). */
const P_FLINTS = [
  { id: 'st:f1', x: 9.5, y: 30.5, it: 'flint', rz: 'stones', need: 'st_met' },
  { id: 'st:f2', x: 52.5, y: 24.5, it: 'tinder', rz: 'bundles', need: 'st_met' },
  { id: 'st:f3', x: 14.5, y: 40.5, it: 'wood', rz: 'logjam', need: 'st_met' },
];
/** Sicherer Bereich: das Ur-Dorf (Gegner bleiben draußen). */
const STONE_SAFE = { x0: 19, y0: 21, x1: 42, y1: 44 };

/** Grundriss, 60 × 46 Felder; `enlarge` macht daraus die fertige Welt (Zahlen hier gelten nur im Grundriss). */
function plan() {
  const W = STONE_W,
    H = STONE_H,
    w = mkWorld('stone', W, H, G),
    R = rng(7331);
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

  // Grundboden: Wiese mit dunkleren Flecken
  rect(0, 0, W - 1, H - 1, (x, y) => {
    const n = Math.sin(x * 0.3) + Math.cos(y * 0.25) + Math.sin((x - y) * 0.11);
    if (n > 1) gnd(x, y, DG);
  });
  // Osten: trockene Steppe
  rect(41, 19, W - 1, H - 1, (x, y) => {
    if (R() < 0.75 - (x - 41) * 0.02) return;
    gnd(x, y, SA);
  });
  rect(44, 19, W - 1, H - 1, (x, y) => gnd(x, y, R() < 0.8 ? SA : G));
  // Westen: Urwald
  rect(2, 19, 18, H - 3, (x, y) => {
    gnd(x, y, DG);
    if (R() < 0.5) set(x, y, TR);
  });
  // Norden: Hochland
  rect(2, 2, W - 3, 13, (x, y) => {
    if (R() < 0.08) set(x, y, RO);
    else if (R() < 0.1) set(x, y, TR);
  });
  // Felsband mit Engpass (Palisade) zwischen Dorf und Hochland
  rect(2, 14, W - 3, 18, (x, y) => {
    if (x >= 29 && x <= 31) return;
    set(x, y, RO);
  });
  rect(29, 14, 31, 18, (x, y) => gnd(x, y, PA));
  P_STONE_GATE.forEach(([x, y]) => set(x, y, PALI));
  // Ränder
  rect(0, 0, W - 1, H - 1, (x, y) => {
    if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) set(x, y, R() < 0.35 ? TR : RO);
  });
  // See in der Steppe
  ell(49, 37, 5, 3, (x, y) => gnd(x, y, WA));
  // Steppe: Felsen und Büsche
  for (let k = 0; k < 26; k++) {
    const x = 43 + Math.floor(R() * 14),
      y = 20 + Math.floor(R() * 22);
    if (w.t[I(x, y)] !== WA) set(x, y, R() < 0.5 ? RO : BU);
  }

  // ---------- Ur-Dorf ----------
  rect(19, 21, 41, 43, (x, y) => {
    const t = w.t[I(x, y)];
    if (t === TR || t === RO || t === BU) gnd(x, y, R() < 0.2 ? DG : G);
  });
  rect(26, 29, 34, 35, (x, y) => gnd(x, y, PA)); // Platz um das Feuer
  rect(30, 19, 30, 28, (x, y) => gnd(x, y, PA)); // nach Norden zur Enge
  rect(29, 36, 31, 42, (x, y) => gnd(x, y, PA)); // zum Zeitstrudel
  rect(12, 32, 25, 32, (x, y) => gnd(x, y, PA)); // in den Urwald
  rect(35, 31, 46, 31, (x, y) => gnd(x, y, PA)); // in die Steppe
  [
    [21, 25],
    [38, 25],
    [21, 39],
    [38, 39],
    [27, 27],
    [33, 37],
  ].forEach(([x, y]) => gnd(x, y, FL));
  // Feuerplatz
  rect(29, 31, 30, 32, (x, y) => set(x, y, LM));
  w.lm.push({ k: 'firepit', x: 29, y: 31, fw: 2, fh: 2 });
  // Hütten aus Fell und Knochen
  for (const [x, y] of [
    [23, 27],
    [35, 27],
    [23, 34],
    [35, 34],
  ]) {
    rect(x, y, x + 2, y + 2, (a, b) => set(a, b, LM));
    w.lm.push({ k: 'hut', x, y, fw: 3, fh: 3 });
  }
  // Höhlenmalerei-Felsen und Hinkelsteine
  rect(32, 23, 34, 24, (x, y) => set(x, y, LM));
  w.lm.push({ k: 'paintrock', x: 32, y: 23, fw: 3, fh: 2 });
  for (const [x, y] of [
    [26, 23],
    [37, 23],
    [27, 40],
    [33, 40],
  ]) {
    set(x, y, LM);
    w.lm.push({ k: 'menhir', x, y, fw: 1, fh: 1 });
  }
  // Knochen als Deko (begehbar)
  w.lm.push(
    { k: 'bones', x: 40, y: 29 },
    { k: 'bones', x: 20, y: 35 },
    { k: 'bones', x: 45, y: 26 },
  );
  // Zeitstrudel ganz im Süden
  gnd(30, 41, VOR);
  w.g[I(30, 41)] = PA;

  // ---------- Fundorte der Feuersteine ----------
  // 1: Lichtung im Urwald, von Büschen umringt (Schwert)
  rect(7, 28, 11, 32, (x, y) => gnd(x, y, G));
  rect(6, 27, 12, 33, (x, y) => {
    if (x === 6 || x === 12 || y === 27 || y === 33) set(x, y, BU);
  });
  // 2: auf einer Felsnase in der Steppe (Säbelzähne!)
  rect(51, 23, 53, 25, (x, y) => gnd(x, y, SA));
  rect(50, 22, 54, 26, (x, y) => {
    if ((x === 50 || x === 54 || y === 22) && !(x === 52 && y === 26)) set(x, y, RO);
  });
  // 3: kleine Felsnische, Eingang mit Felsbrocken versperrt (Bomben)
  rect(12, 38, 16, 42, (x, y) => set(x, y, RO));
  rect(13, 39, 15, 41, (x, y) => gnd(x, y, DG));
  set(14, 38, BO);
  rect(13, 37, 15, 37, (x, y) => gnd(x, y, DG));
  rect(14, 33, 14, 37, (x, y) => gnd(x, y, PA));

  // ---------- Hochland: Mammuthöhle ----------
  rect(24, 2, 36, 12, (x, y) => {
    const t = w.t[I(x, y)];
    if (t === TR || t === RO) gnd(x, y, G);
  });
  rect(27, 3, 33, 6, (x, y) => set(x, y, LM));
  w.lm.push({ k: 'mamcave', x: 27, y: 3, fw: 7, fh: 4 });
  set(30, 6, EN);
  rect(30, 7, 30, 13, (x, y) => gnd(x, y, PA));
  w.lm.push({ k: 'bones', x: 26, y: 8 }, { k: 'bones', x: 34, y: 9 });

  // ---------- Bewohner, Truhen, Schilder ----------
  w.ent = [{ x: 30, y: 6, d: 'mammoth' }];
  w.chests = [
    ...P_FLINTS.map((f) => ({ ...f })),
    { id: 'st:hp', x: 52.5, y: 6.5, it: 'hp' },
    { id: 'st:s', x: 4.5, y: 21.5, it: 's30' },
    { id: 'st:shell', x: 56.5, y: 20.5, it: 'shell' }, // Miras Muschel
  ];
  rect(51, 5, 53, 7, (x, y) => gnd(x, y, G));
  rect(3, 20, 5, 22, (x, y) => gnd(x, y, DG));
  rect(5, 20, 5, 34, (x, y) => gnd(x, y, DG)); // schmaler, versteckter Pfad zur Truhe
  rect(5, 34, 14, 34, (x, y) => gnd(x, y, DG));
  w.npcs = [
    { id: 'bruk', x: 31.8, y: 33.8, name: 'Bruk', col: '#7a4a2a', hair: '#c9c3b5' },
    // Kapitel 1: Ula findet Lio am Strudel und wohnt dann im Dorf; Kroh der Jäger
    { id: 'ula0', x: 28.5, y: 39.4, name: 'Ula', col: '#5a6a3a', hair: '#e8e0d0', until: 'st_ula' },
    { id: 'ula', x: 27.5, y: 33.2, name: 'Ula', col: '#5a6a3a', hair: '#e8e0d0', after: 'st_ula' },
    {
      id: 'kroh',
      x: 37.5,
      y: 35.5,
      name: 'Kroh',
      col: '#3a3030',
      hair: '#1a1410',
      until: 'st_sab',
    },
    {
      id: 'krohw',
      x: 28.2,
      y: 31.9,
      name: 'Kroh',
      col: '#3a3030',
      hair: '#9a9a9a',
      after: 'kroh_saved',
    },
    { id: 'ma', x: 24.5, y: 30.7, name: 'Ma', col: '#9a6a3a', hair: '#3a2210' },
    { id: 'hada', x: 36.5, y: 30.7, name: 'Hada', col: '#6a4a3a', hair: '#d8502a' },
    { id: 'li', x: 33.5, y: 25.7, name: 'Li', col: '#8a7a4a', hair: '#e0b050' },
    { id: 'gru', x: 24.5, y: 37.7, name: 'Gru', col: '#5a4a3a', hair: '#7a6a5a' },
    { id: 'pi', x: 27.5, y: 36.5, name: 'Pi', col: '#a0703a', hair: '#6b3d1c', kid: 1 },
    { id: 'brick', x: 33.5, y: 41.4, name: 'Brick', col: '#151515', hair: '#0a0a0a' },
    // Doggo als Welpe in einer Falle (wird Begleiter, siehe game/companions.js)
    { id: 'fennpup', x: 42.5, y: 38.5, name: 'Welpe', wolf: 1, comp: 'doggo' },
  ];
  const sign = (x, y, txt) => {
    set(x, y, SG);
    w.signs.push({ x, y, txt });
  };
  sign(28, 20, 'Felsritzung|Ein Strichmännchen. Ein Mammut. Das Strichmännchen rennt.');
  sign(42, 30, 'Felsritzung|Große Katze. Lange Zähne. Nicht streicheln.');
  sign(19, 31, 'Felsritzung|Wald. Dunkel. Irgendwo dort: ein Stein, der Funken macht.');
  w.acts = { '29,31': 'fire', '30,31': 'fire', '29,32': 'fire', '30,32': 'fire' };
  w.spawns = [
    ['saber', 46, 24],
    ['saber', 53, 31],
    ['saber', 47, 41],
    ['saber', 56, 36],
    ['slime', 9, 23],
    ['slime', 15, 36],
    ['slime', 5, 40],
    ['bat', 20, 8],
    ['bat', 40, 9],
    ['saber', 46, 6],
    ['saber', 12, 9],
  ];
  w.ow = true;
  w.safe = STONE_SAFE;
  w.start = { x: 30.5, y: 41.5 };
  w.home = { x: 30.5, y: 37.5 };
  w.vortex = { x: 30, y: 41 };
  w.song = 'stone';
  return w;
}

const LAND = enlarge(plan, LANDS.stone);
export const genStone = LAND.gen;
/** Stelle des Grundrisses in der fertigen Welt. */
export const stoneAt = LAND.at;
export const STONE_GATE = LAND.gate(P_STONE_GATE);
export const FLINTS = LAND.chests((c) => c.need);
