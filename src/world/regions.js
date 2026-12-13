/**
 * Die vier neuen Regionen der Oberwelt (Kapitel 2) und Dinge, die über die
 * ganze Welt verteilt sind: Leuchtfeuer-Säulen (Schnellreise), Höhlen,
 * Geheimnisse und neue Bewohner.
 *
 *  Eisgebirge   x 100–147, y  2–49   (über den See, braucht Flossen)
 *  Wolkenhöhe   x 100–147, y 52–73   (Steine am Wüstenrand, braucht Kraftreif)
 *  Moor         x   2– 60, y 77–109  (Abgrund südlich der Wiese, braucht Enterhaken)
 *  Ruinenstadt  x  63–147, y 77–109  (Gestrüpp am Wüstenrand, braucht Laterne)
 *
 * Läuft nach dem Ursprungsteil und nutzt einen eigenen Zufallsgenerator,
 * damit der alte Teil der Welt Kachel für Kachel gleich bleibt.
 */
import { rng } from '../core/rng.js';
import {
  BEA,
  BO,
  BU,
  CL,
  CV,
  DG,
  DOOR,
  DRY,
  EN,
  G,
  ICE,
  LM,
  MU,
  PA,
  PI,
  PIT,
  POST,
  REED,
  RF,
  RSEAL,
  RUN,
  RK,
  RO,
  RU,
  SA,
  SG,
  SN,
  ST,
  TR,
  WA,
  WIN,
  WL,
} from './tiles.js';

/**
 * Runensteine: Vor jeder Linsen-Halle müssen die drei Steine ihrer Gegend
 * leuchten, dann öffnet sich das Runensiegel am Eingang. Die Felder sind mit
 * genau den Werkzeugen erreichbar, die man dort sicher hat (siehe Test).
 */
export const RUNES = {
  frost: [
    [104, 30],
    [133, 46],
    [146, 14],
  ],
  bog: [
    [50, 100],
    [56, 81],
    [11, 101],
  ],
  ruin: [
    [73, 100],
    [129, 108],
    [138, 85],
  ],
  sky: [
    [116, 70],
    [144, 69],
    [116, 55],
  ],
};

/** Leuchtfeuer-Säulen: Schnellreise-Ziele. */
export const BEACONS = [
  { id: 'dorf', name: 'Dorf', x: 46, y: 60 },
  { id: 'wald', name: 'Moosforst', x: 21, y: 26 },
  { id: 'see', name: 'Seeufer', x: 76, y: 14 },
  { id: 'wueste', name: 'Wüste', x: 79, y: 60 },
  { id: 'frost', name: 'Eisgebirge', x: 110, y: 12 },
  { id: 'wolken', name: 'Wolkenhöhe', x: 120, y: 70 },
  { id: 'moor', name: 'Moor', x: 20, y: 84 },
  { id: 'ruinen', name: 'Ruinenstadt', x: 90, y: 81 },
];

export function genRegions(w, { set, gnd, rect, ell, path, I }) {
  const R = rng(4242);
  const clear = (x, y, r, g) => rect(x - r, y - r, x + r, y + r, (a, b) => gnd(a, b, g));
  const ring = (x, y, t, g) => {
    clear(x, y, 1, g);
    rect(x - 1, y - 1, x + 1, y + 1, (a, b) => {
      if (a !== x || b !== y) set(a, b, t);
    });
  };
  /** Ein Wahrzeichen-Gebäude mit Eingang unten in der Mitte. */
  const hall = (k, x0, y0, wd, ht, en) => {
    rect(x0 - 1, y0 - 1, x0 + wd, y0 + ht + 1, (a, b) => gnd(a, b, en.g));
    rect(x0, y0, x0 + wd - 1, y0 + ht - 1, (a, b) => set(a, b, LM));
    const ex = x0 + Math.floor(wd / 2),
      ey = y0 + ht - 1;
    set(ex, ey, EN);
    gnd(ex, ey + 1, en.g);
    w.lm.push({ k, x: x0, y: y0, w: wd, h: ht });
    w.ent.push({ x: ex, y: ey, d: en.d });
  };
  const cave = (x, y, d, g) => {
    clear(x, y + 1, 1, g);
    rect(x - 1, y - 1, x + 1, y, (a, b) => set(a, b, RO));
    set(x, y, CV);
    w.ent.push({ x, y, d, cave: 1 });
  };
  const chest = (id, x, y, it) => w.chests.push({ id: 'o:' + id, x: x + 0.5, y: y + 0.5, it });

  // ---------- Eisgebirge ----------
  rect(100, 2, 147, 49, (x, y) => {
    gnd(x, y, SN);
    const r = R();
    if (r < 0.2) set(x, y, PI);
    else if (r < 0.24) set(x, y, RO);
  });
  ell(118, 30, 7, 4, (x, y) => gnd(x, y, ICE));
  ell(135, 22, 5, 3, (x, y) => set(x, y, WA));
  gnd(135, 22, SN);
  rect(100, 49, 147, 51, (x, y) => set(x, y, RO));
  // Übergang vom Seeufer
  rect(96, 8, 101, 10, (x, y) => gnd(x, y, x < 100 ? G : SN));
  path(
    [
      [96, 9],
      [112, 9],
      [124, 12],
    ],
    1,
    SN,
  );
  path(
    [
      [112, 9],
      [110, 24],
      [118, 30],
      [128, 40],
      [140, 40],
    ],
    1,
    SN,
  );
  path(
    [
      [118, 30],
      [132, 22],
      [140, 10],
    ],
    1,
    SN,
  );

  // ---------- Wolkenhöhe ----------
  rect(100, 52, 147, 73, (x, y) => {
    gnd(x, y, CL);
    const r = R();
    if (r < 0.04) set(x, y, ST);
    else if (r < 0.06) set(x, y, RO);
  });
  rect(100, 74, 147, 76, (x, y) => set(x, y, RO));
  // Zugang von der Wüste: schwere Steine (Kraftreif)
  rect(96, 66, 98, 68, (x, y) => gnd(x, y, SA));
  rect(99, 66, 99, 68, (x, y) => set(x, y, RK));
  rect(100, 65, 101, 69, (x, y) => gnd(x, y, CL));
  // Wolkenschlucht mit Hakenpfosten
  rect(110, 52, 113, 73, (x, y) => set(x, y, PIT));
  clear(115, 63, 1, CL);
  set(115, 63, POST);
  clear(108, 61, 1, CL);
  set(108, 61, POST);
  gnd(109, 63, CL);
  gnd(114, 61, CL);

  // ---------- Moor ----------
  rect(2, 77, 60, 109, (x, y) => {
    gnd(x, y, R() < 0.3 ? DG : MU);
    const r = R();
    if (r < 0.1) set(x, y, TR);
    else if (r < 0.17) set(x, y, REED);
    else if (r < 0.2) set(x, y, BU);
  });
  ell(14, 92, 5, 3, (x, y) => set(x, y, WA));
  ell(44, 100, 4, 3, (x, y) => set(x, y, WA));
  ell(6, 82, 3, 2, (x, y) => set(x, y, WA));
  gnd(6, 82, MU);
  rect(60, 76, 62, 109, (x, y) => set(x, y, RO));
  // Übergang von der Wiese: Abgrund mit Hakenpfosten
  rect(10, 73, 14, 76, (x, y) => gnd(x, y, y < 76 ? G : MU));
  rect(2, 77, 59, 79, (x, y) => set(x, y, PIT));
  set(11, 75, POST);
  rect(10, 80, 13, 80, (x, y) => gnd(x, y, MU));
  path(
    [
      [12, 82],
      [20, 86],
      [30, 92],
      [30, 100],
    ],
    1,
    MU,
  );
  path(
    [
      [20, 86],
      [44, 88],
      [52, 102],
    ],
    1,
    MU,
  );
  path(
    [
      [30, 92],
      [10, 102],
    ],
    1,
    MU,
  );
  clear(12, 81, 1, MU);
  set(12, 81, POST);

  // ---------- Ruinenstadt ----------
  rect(63, 77, 147, 109, (x, y) => {
    gnd(x, y, R() < 0.55 ? PA : G);
    if (R() < 0.05) set(x, y, TR);
  });
  // Ruinen: Häuserreste mit Lücken
  for (let by = 79; by < 106; by += 9)
    for (let bx = 66; bx < 144; bx += 11) {
      if (R() < 0.3) continue;
      const bw = 5 + Math.floor(R() * 3),
        bh = 4 + Math.floor(R() * 2);
      rect(bx, by, bx + bw, by + bh, (x, y) => {
        const edge = x === bx || y === by || x === bx + bw || y === by + bh;
        if (edge && R() < 0.78) set(x, y, RU);
      });
    }
  // Zugang von der Wüste: dürres Gestrüpp (Laterne)
  rect(78, 73, 80, 73, (x, y) => gnd(x, y, SA));
  rect(78, 74, 80, 74, (x, y) => gnd(x, y, SA));
  rect(78, 75, 80, 75, (x, y) => set(x, y, DRY));
  rect(77, 76, 81, 78, (x, y) => gnd(x, y, PA));
  path(
    [
      [79, 77],
      [79, 82],
      [110, 82],
      [110, 98],
    ],
    1,
    PA,
  );
  path(
    [
      [79, 82],
      [72, 100],
      [90, 106],
      [130, 104],
      [140, 92],
    ],
    1,
    PA,
  );

  // Außenrand der neuen Teile
  const W = w.w,
    H = w.h;
  rect(0, 0, W - 1, H - 1, (x, y) => {
    if (x < 100 && y < 76) return;
    if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) set(x, y, x >= 100 && y < 50 ? PI : RO);
  });

  // ---------- Dungeons ----------
  hall('frostgate', 121, 6, 7, 4, { d: 'frost', g: SN });
  hall('bogtree', 27, 93, 7, 4, { d: 'bog', g: MU });
  hall('ruinhall', 106, 91, 9, 5, { d: 'ruin', g: PA });
  hall('skyspire', 129, 55, 7, 5, { d: 'sky', g: CL });

  // ---------- Höhlen ----------
  cave(140, 8, 'c_ice', SN);
  cave(52, 104, 'c_bog', MU);
  cave(70, 103, 'c_ruin', PA);
  cave(94, 70, 'c_sand', SA);
  cave(74, 5, 'c_lake', G);

  // ---------- Leuchtfeuer-Säulen ----------
  w.beacons = BEACONS.map((b) => ({ ...b }));
  for (const b of w.beacons) {
    // Umgebung frei räumen, aber den Boden (z. B. Wege) behalten
    rect(b.x - 1, b.y - 1, b.x + 1, b.y + 1, (x, y) => {
      const g = w.g[I(x, y)];
      if (g === WA) gnd(x, y, G);
      else set(x, y, g);
    });
    set(b.x, b.y, BEA);
  }

  // ---------- Geheimnisse ----------
  ring(145, 4, BO, SN);
  chest('frost1', 145, 4, 'hp');
  chest('frost2', 135, 22, 'shard');
  chest('frost3', 118, 30, 'ore');
  ring(145, 46, RK, SN);
  chest('frost4', 145, 46, 'hp');
  ring(145, 54, DRY, CL);
  chest('sky1', 145, 54, 'hp');
  ring(104, 54, BO, CL);
  chest('sky2', 104, 54, 's50');
  // kleine Schlucht im Südosten der Wolkenhöhe
  rect(136, 70, 139, 73, (x, y) => set(x, y, PIT));
  clear(141, 72, 1, CL);
  chest('sky3', 141, 72, 'shard');
  set(142, 71, POST);
  clear(134, 71, 0, CL);
  set(133, 71, POST);
  gnd(140, 71, CL);
  gnd(135, 71, CL);
  chest('bog1', 6, 82, 'hp');
  ring(57, 107, RK, MU);
  chest('bog2', 57, 107, 'hp');
  ring(40, 105, DRY, MU);
  chest('bog3', 40, 105, 'shard');
  chest('bog4', 25, 90, 'ore');
  ring(145, 79, RK, PA);
  chest('ruin1', 145, 79, 'hp');
  ring(65, 107, DRY, PA);
  chest('ruin2', 65, 107, 'shard');
  clear(100, 104, 0, PA);
  chest('ruin3', 100, 104, 'ore');
  ring(125, 80, BO, PA);
  chest('ruin4', 125, 80, 's50');
  // im Ursprungsteil, mit neuen Werkzeugen
  ring(44, 44, DRY, G);
  chest('field', 44, 44, 'hp');
  ring(95, 4, RK, G);
  chest('lake2', 95, 4, 'shard');
  ring(5, 70, BO, G);
  chest('meadow', 5, 70, 'ore');

  // ---------- Bewohner ----------
  const house = (x, y, g) => {
    clear(x + 2, y + 2, 3, g);
    rect(x, y, x + 4, y + 1, (a, b) => set(a, b, RF));
    rect(x, y + 2, x + 4, y + 3, (a, b) => set(a, b, WL));
    set(x + 1, y + 2, WIN);
    set(x + 3, y + 2, WIN);
    set(x + 2, y + 3, DOOR);
  };
  house(105, 15, SN);
  house(43, 83, MU);
  house(84, 87, PA);
  clear(125, 64, 1, CL);
  clear(140, 40, 1, SN);
  clear(8, 104, 1, MU);
  clear(140, 104, 1, PA);
  clear(130, 90, 2, PA);
  w.npcs.push(
    { id: 'frida', x: 108.5, y: 20.5, name: 'Frida', col: '#4a7ab0', hair: '#f0e0c0' },
    { id: 'morra', x: 46.5, y: 88.5, name: 'Morra', col: '#4a5a2a', hair: '#9a9a8a', elder: 1 },
    { id: 'quill', x: 87.5, y: 92.5, name: 'Quill', col: '#8a6a3a', hair: '#3a2a1a' },
    { id: 'nel', x: 125.5, y: 64.5, name: 'Nel', col: '#c8c0f0', hair: '#ffffff' },
    // verirrte Kinder (Nebenaufgabe)
    { id: 'lina', x: 140.5, y: 40.5, name: 'Lina', col: '#e0607a', hair: '#e8c070', kid: 1 },
    { id: 'bo', x: 8.5, y: 104.5, name: 'Bo', col: '#60a0e0', hair: '#5a3a1a', kid: 1 },
    { id: 'tiki', x: 140.5, y: 104.5, name: 'Tiki', col: '#70c060', hair: '#1a1a1a', kid: 1 },
  );

  // ---------- Gegner ----------
  w.spawns.push(
    ['slime', 115, 20],
    ['slime', 130, 30],
    ['knight', 120, 15],
    ['knight', 138, 36],
    ['bat', 104, 40],
    ['wisp', 128, 44],
    ['wisp', 120, 58],
    ['wisp', 140, 64],
    ['archer', 104, 60],
    ['archer', 125, 70],
    ['bat', 135, 56],
    ['slime', 20, 95],
    ['slime', 35, 85],
    ['wisp', 15, 100],
    ['wisp', 50, 95],
    ['scorp', 40, 82],
    ['bat', 25, 105],
    ['knight', 80, 90],
    ['knight', 100, 86],
    ['archer', 120, 100],
    ['archer', 95, 100],
    ['wisp', 75, 95],
    ['wisp', 135, 96],
    ['warden', 130, 90],
  );

  // Schilder
  const sign = (x, y, txt) => {
    clear(x, y + 1, 0, w.g[I(x, y + 1)]);
    set(x, y, SG);
    w.signs.push({ x, y, txt });
  };
  sign(95, 11, 'Schild|Osten: Eisgebirge. Warm anziehen!');
  sign(
    15,
    74,
    'Schild|Süden: Moor. Kein Weg hinüber – nur ein alter Pfosten auf der anderen Seite.',
  );
  sign(82, 73, 'Schild|Süden: Ruinenstadt. Das dürre Gestrüpp lässt niemanden durch.');
  sign(96, 64, 'Schild|Osten: Wolkenhöhe. Steine, schwer wie Berge, versperren den Pfad.');

  // Runensteine und Siegel vor den Linsen-Hallen
  for (const d in RUNES) {
    for (const [x, y] of RUNES[d]) set(x, y, RUN);
    const e = w.ent.find((n) => n.d === d && !n.cave);
    set(e.x, e.y, RSEAL);
  }
}
