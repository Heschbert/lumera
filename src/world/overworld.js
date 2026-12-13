/** Die Oberwelt von Lumera: Regionen, Wege, Häuser, Wahrzeichen und Bewohner. */
import { rng } from '../core/rng.js';
import {
  AS,
  BO,
  BU,
  CA,
  DE,
  DG,
  DOOR,
  EN,
  EY,
  FL,
  G,
  GT,
  LM,
  PA,
  PIT,
  RF,
  RO,
  SA,
  SG,
  ST,
  TR,
  WA,
  WIN,
  WL,
} from './tiles.js';
import { genRegions } from './regions.js';
import { mkWorld } from './world.js';

/** Größe der Oberwelt. Der Ursprungsteil (OW × OH) ist seit v1 unverändert. */
export const OVER_W = 150;
export const OVER_H = 112;
const OW = 100,
  OH = 76;

export function genOver() {
  const W = OVER_W,
    H = OVER_H,
    w = mkWorld('over', W, H, G),
    R = rng(1337);
  const I = (x, y) => y * W + x,
    ok = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const set = (x, y, t) => {
    if (ok(x, y)) w.t[I(x, y)] = t;
  };
  const gnd = (x, y, g) => {
    if (ok(x, y)) {
      w.g[I(x, y)] = g;
      w.t[I(x, y)] = g;
    }
  };
  const rect = (a, b, c, d, f) => {
    for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) if (ok(x, y)) f(x, y);
  };
  const ell = (cx0, cy0, rx, ry, f) =>
    rect(cx0 - rx, cy0 - ry, cx0 + rx, cy0 + ry, (x, y) => {
      if (((x - cx0) / rx) ** 2 + ((y - cy0) / ry) ** 2 <= 1) f(x, y);
    });
  rect(0, 0, W - 1, H - 1, (x, y) => {
    const n = Math.sin(x * 0.21) + Math.cos(y * 0.17) + Math.sin((x + y) * 0.09);
    if (n > 1.2) gnd(x, y, DG);
  });
  // forest
  rect(2, 2, 40, 44, (x, y) => {
    gnd(x, y, DG);
    if (R() < 0.58) set(x, y, TR);
  });
  // southwest meadow
  rect(2, 45, 30, 73, (x, y) => {
    if (R() < 0.07) set(x, y, TR);
    else if (R() < 0.05) gnd(x, y, FL);
  });
  ell(14, 62, 5, 3, (x, y) => set(x, y, WA));
  // tower region
  rect(40, 2, 60, 22, (x, y) => {
    gnd(x, y, AS);
    if (R() < 0.05) set(x, y, DE);
  });
  rect(40, 2, 60, 22, (x, y) => {
    if (x === 40 || x === 60 || y === 2 || y === 22) set(x, y, RO);
  });
  rect(41, 3, 59, 4, (x, y) => set(x, y, RO));
  // corridor north between forest/tower and river
  rect(61, 2, 65, 48, (x, y) => {
    if (R() < 0.12) set(x, y, TR);
  });
  rect(41, 23, 60, 49, (x, y) => {
    if (R() < 0.09) set(x, y, TR);
    else if (R() < 0.04) gnd(x, y, FL);
  });
  // river
  rect(66, 0, 69, 47, (x, y) => set(x, y, WA));
  rect(66, 44, OW - 1, 47, (x, y) => set(x, y, WA));
  // NE lake region
  rect(70, 2, 97, 43, (x, y) => {
    gnd(x, y, R() < 0.1 ? FL : G);
    if (R() < 0.13) set(x, y, TR);
  });
  ell(84, 22, 11, 8, (x, y) => set(x, y, WA));
  ell(84, 22, 4, 3, (x, y) => gnd(x, y, G));
  // desert
  rect(62, 48, OW - 1, OH - 1, (x, y) => {
    if (x >= 64 && y >= 50) {
      gnd(x, y, SA);
      const r = R();
      if (r < 0.035) set(x, y, CA);
      else if (r < 0.05) set(x, y, RO);
      else if (r < 0.06) set(x, y, DE);
    }
  });
  rect(62, 48, 63, OH - 1, (x, y) => set(x, y, RO));
  rect(62, 48, OW - 1, 49, (x, y) => set(x, y, RO));
  // village clear
  rect(37, 50, 61, 72, (x, y) => gnd(x, y, R() < 0.12 ? FL : G));
  rect(27, 53, 37, 68, (x, y) => gnd(x, y, R() < 0.1 ? FL : G));
  // paths
  const path = (pts, wd, ground) => {
    for (let k = 0; k < pts.length - 1; k++) {
      const [a, b] = pts[k],
        [c, d] = pts[k + 1],
        n = Math.max(Math.abs(c - a), Math.abs(d - b)) * 2;
      for (let i = 0; i <= n; i++) {
        const x = Math.round(a + ((c - a) * i) / n),
          y = Math.round(b + ((d - b) * i) / n);
        rect(x - wd, y - wd, x + wd, y + wd, (xx, yy) => {
          const t = w.t[I(xx, yy)];
          if (t !== WA && t !== RO && t !== PIT)
            gnd(xx, yy, ground ?? (w.g[I(xx, yy)] === AS ? AS : G));
        });
        if (w.t[I(x, y)] !== PIT) gnd(x, y, ground === undefined || ground === 2 ? PA : ground);
      }
    }
  };
  path(
    [
      [50, 72],
      [50, 23],
    ],
    1,
  );
  path(
    [
      [28, 60],
      [64, 60],
    ],
    1,
  );
  path(
    [
      [64, 61],
      [80, 61],
      [86, 65],
    ],
    1,
  );
  path(
    [
      [38, 58],
      [33, 49],
      [27, 41],
      [23, 31],
      [19, 23],
      [18, 14],
    ],
    1,
  );
  path(
    [
      [50, 40],
      [58, 36],
      [64, 31],
    ],
    1,
  );
  path(
    [
      [50, 23],
      [50, 8],
    ],
    1,
  );
  // secret clearings
  rect(6, 6, 11, 10, (x, y) => gnd(x, y, DG));
  rect(5, 5, 12, 11, (x, y) => {
    if (x === 5 || x === 12 || y === 5 || y === 11) set(x, y, BU);
  });
  // schmaler Waldpfad zur Lichtung (vorher war sie komplett von Bäumen eingeschlossen)
  [
    [15, 14],
    [14, 14],
    [13, 14],
    [13, 13],
    [13, 12],
  ].forEach(([x, y]) => {
    gnd(x, y, DG);
    set(x, y, DG);
  });
  rect(91, 51, 96, 56, (x, y) => gnd(x, y, SA));
  rect(90, 50, 97, 57, (x, y) => {
    if (x === 90 || x === 97 || y === 50 || y === 57) set(x, y, y === 57 || x === 90 ? BO : RO);
  });
  rect(92, 37, 96, 41, (x, y) => gnd(x, y, G));
  rect(91, 36, 97, 42, (x, y) => {
    if (x === 91 || x === 97 || y === 36 || y === 42) set(x, y, BU);
  });
  rect(57, 68, 60, 71, (x, y) => gnd(x, y, G));
  rect(56, 67, 61, 72, (x, y) => {
    if (x === 56 || x === 61 || y === 67 || y === 72) set(x, y, BU);
  });
  // houses
  const house = (x, y) => {
    rect(x, y, x + 4, y + 1, (a, b) => set(a, b, RF));
    rect(x, y + 2, x + 4, y + 3, (a, b) => set(a, b, WL));
    set(x + 1, y + 2, WIN);
    set(x + 3, y + 2, WIN);
    set(x + 2, y + 3, DOOR);
  };
  house(41, 52); // Branns Haus
  house(55, 52); // Mavis Laden
  house(54, 64); // Hadras Schmiede
  house(41, 65); // Pims Familie
  // Taverne „Zum Funkelkrug“: breiter als die Wohnhäuser
  rect(38, 69, 44, 70, (a, b) => set(a, b, RF));
  rect(38, 71, 44, 72, (a, b) => set(a, b, WL));
  [39, 43].forEach((a) => set(a, 71, WIN));
  set(41, 72, DOOR);
  // Marktstand vor dem Laden, Esse und Amboss vor der Schmiede
  rect(59, 56, 60, 57, (a, b) => set(a, b, LM));
  rect(60, 64, 61, 65, (a, b) => set(a, b, LM));
  set(59, 65, LM);
  // Bierbänke vor der Taverne
  set(37, 72, LM);
  set(45, 72, LM);
  set(45, 71, LM); // Fass
  // boulders blocking desert
  rect(62, 59, 63, 62, (x, y) => set(x, y, BO));
  // borders (Ursprungsteil)
  rect(0, 0, OW - 1, OH - 1, (x, y) => {
    if (x < 2 || y < 2 || x >= OW - 2 || y >= OH - 2) {
      if (w.t[I(x, y)] !== WA) set(x, y, x >= 62 && y >= 48 ? RO : TR);
    }
  });
  // landmarks + structures
  rect(15, 9, 21, 12, (x, y) => set(x, y, LM));
  rect(15, 13, 17, 13, (x, y) => set(x, y, LM));
  rect(19, 13, 21, 13, (x, y) => set(x, y, LM));
  set(18, 13, EN);
  gnd(18, 14, PA);
  w.lm.push({ k: 'temple', x: 15, y: 8 });
  rect(24, 30, 32, 38, (x, y) => gnd(x, y, DG));
  rect(27, 33, 29, 35, (x, y) => set(x, y, LM));
  w.lm.push({ k: 'bigtree', x: 28.5, y: 34.5 });
  rect(30, 56, 32, 59, (x, y) => set(x, y, LM));
  w.lm.push({ k: 'lighthouse', x: 31.5, y: 59.6 });
  // Dorf: Häuser zeigen von außen, was drin ist
  w.lm.push({ k: 'shop', x: 55, y: 52 });
  w.lm.push({ k: 'stall', x: 59, y: 56 });
  w.lm.push({ k: 'smithy', x: 54, y: 64 });
  w.lm.push({ k: 'forge', x: 59, y: 64 });
  w.lm.push({ k: 'tavern', x: 38, y: 69 });
  // Aschenturm: unten breit, oben schmaler (wie gezeichnet)
  rect(48, 5, 52, 5, (x, y) => set(x, y, LM));
  rect(47, 6, 53, 6, (x, y) => set(x, y, LM));
  rect(46, 7, 54, 7, (x, y) => set(x, y, LM));
  set(50, 7, EN);
  gnd(50, 8, AS);
  w.lm.push({ k: 'tower', x: 50.5, y: 8 });
  // Pyramide: Kollision folgt der Dreiecksform (Spitze bei 86,59)
  [
    [59, 86, 86],
    [60, 85, 87],
    [61, 84, 88],
    [62, 83, 89],
    [63, 83, 89],
  ].forEach(([y, a, b]) => rect(a, y, b, y, (x) => set(x, y, LM)));
  rect(82, 64, 85, 64, (x, y) => set(x, y, LM));
  rect(87, 64, 90, 64, (x, y) => set(x, y, LM));
  set(86, 64, EN);
  gnd(86, 65, SA);
  w.lm.push({ k: 'vault', x: 86.5, y: 65 });
  rect(83, 20, 85, 21, (x, y) => set(x, y, LM));
  set(84, 22, EN);
  gnd(84, 23, G);
  w.lm.push({ k: 'shrine', x: 84.5, y: 23 });
  w.lm.push({ k: 'fall', x: 66, y: 0 });
  rect(45, 10, 46, 11, (x, y) => set(x, y, ST));
  rect(55, 13, 55, 13, (x, y) => set(x, y, ST));
  set(43, 16, ST);
  set(57, 9, ST);
  [
    [78, 54],
    [94, 66],
    [76, 70],
    [70, 57],
  ].forEach(([x, y]) => set(x, y, ST));
  // tower gate
  [49, 50, 51].forEach((x) => set(x, 22, GT));
  set(47, 22, EY);
  set(53, 22, EY);
  gnd(50, 23, PA);
  w.ent = [
    { x: 18, y: 13, d: 'moss' },
    { x: 86, y: 64, d: 'dune' },
    { x: 84, y: 22, d: 'tide' },
    { x: 50, y: 7, d: 'ash' },
  ];
  // signs
  const sign = (x, y, txt) => {
    set(x, y, SG);
    w.signs.push({ x, y, txt });
  };
  sign(
    52,
    58,
    'Wegweiser|Norden: Aschentor · Westen: Leuchtturm · Osten: Dünen (Felsen versperren den Weg)',
  );
  sign(
    37,
    56,
    'Schild|Moosforst. Der Pfad führt zum alten Tempel. Fledermäuse lieben die Dunkelheit.',
  );
  sign(
    64,
    33,
    'Schild|Der Fluss ist reißend. Nur wer wie ein Fisch schwimmt, erreicht das andere Ufer.',
  );
  sign(46, 24, 'Schild|Zwei Augen wachen. Drei Flammen lösen das Siegel.');
  sign(61, 62, 'Schild|Vorsicht: lose Felsen! Ein kräftiger Knall könnte sie lösen.');
  // chests (secrets)
  w.chests = [
    { id: 'o:forest', x: 8.5, y: 8.5, it: 'heart' },
    { id: 'o:desert', x: 94, y: 54, it: 'heart' },
    { id: 'o:lake', x: 94.5, y: 39.5, it: 'heart' },
    { id: 'o:village', x: 58.5, y: 70, it: 's30' },
  ];
  w.npcs = [
    { id: 'ysolde', x: 33.5, y: 62.5, name: 'Ysolde', col: '#7a5bb5', hair: '#dcdcdc' },
    { id: 'brann', x: 48.5, y: 57.5, name: 'Brann', col: '#8a5a32', hair: '#c9c3b5' },
    { id: 'mavi', x: 58.5, y: 57.5, name: 'Mavi', col: '#c0457a', hair: '#3a2418' },
    { id: 'cat', x: 48.5, y: 63.5, name: 'Mika', cat: 1 },
    { id: 'pim', x: 45.5, y: 62.5, name: 'Pim', col: '#e09a2c', hair: '#6b3d1c', kid: 1 },
    { id: 'oke', x: 64.5, y: 30.5, name: 'Oke', col: '#3f7fa0', hair: '#9a7a50' },
    { id: 'sefa', x: 75.5, y: 58.5, name: 'Sefa', col: '#d06a2c', hair: '#1a1a1a' },
    { id: 'tamo', x: 56.5, y: 26.5, name: 'Tamo', col: '#5a5a6a', hair: '#eeeeee' },
    { id: 'hadra', x: 59.5, y: 66.5, name: 'Hadra', col: '#7a3a2a', hair: '#d8502a' },
    { id: 'bodo', x: 41.5, y: 73.6, name: 'Bodo', col: '#6a4a2a', hair: '#3a2a1a' },
    { id: 'lienne', x: 37.5, y: 70.4, name: 'Lienne', col: '#3a7a5a', hair: '#e0b050' },
    { id: 'ulf', x: 46.5, y: 71.5, name: 'Ulf', col: '#5a6a8a', hair: '#a0a0a0' },
  ];
  w.spawns = [
    ['slime', 40, 45],
    ['slime', 58, 44],
    ['slime', 22, 66],
    ['bat', 20, 36],
    ['bat', 30, 22],
    ['bat', 12, 26],
    ['bat', 26, 12],
    ['bat', 35, 40],
    ['knight', 47, 30],
    ['knight', 55, 35],
    ['knight', 52, 27],
    ['scorp', 75, 66],
    ['scorp', 90, 56],
    ['scorp', 80, 71],
    ['scorp', 72, 52],
    ['archer', 76, 12],
    ['archer', 92, 30],
    ['archer', 74, 36],
    ['slime', 90, 12],
    ['slime', 78, 40],
    ['knight', 45, 14],
    ['knight', 56, 18],
  ];
  genRegions(w, { set, gnd, rect, ell, path, I });
  w.start = { x: 34.5, y: 64 };
  return w;
}
