/** Die Oberwelt von Lumera: Regionen, Wege, Häuser, Wahrzeichen und Bewohner. */
import { rng } from '../core/rng.js';
import {
  AS,
  BO,
  BU,
  CA,
  CB,
  DE,
  DG,
  DOOR,
  EN,
  EY,
  FL,
  G,
  GT,
  KL,
  LM,
  LTR,
  PA,
  PALI,
  PIT,
  RF,
  RO,
  SA,
  SG,
  ST,
  TR,
  VOR,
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

/** Das Meer westlich des Dorfes (#106, #122: bis an den Kartenrand): Bereich für Brandung, tiefes Wasser, Flecken. */
const SEA = { x0: 0, y0: 51, x1: 34, y1: 74 };
/** Letztes Wasserfeld je Zeile (ab y 63); östlich davon liegt Sand, dann Wiese. */
const SHORE = {
  63: 22,
  64: 23,
  65: 24,
  66: 24,
  67: 25,
  68: 26,
  69: 28,
  70: 29,
  71: 31,
  72: 32,
  73: 33,
};

/** Erstes Wasserfeld je Spalte im Westen (x 0–14): Die Wiese läuft in einem breiten Strand aus. */
const WEST = [52, 52, 53, 53, 53, 54, 54, 55, 56, 56, 57, 57, 58, 59, 60];

/**
 * Die Küste: Der Leuchtturm steht auf einer Hochfläche, darunter zwei Felder Klippe mit einer Leiter
 * zum Strand. Von dort reicht das Meer bis an den linken Kartenrand. Ins Moor führt der Südstrand (y 74–76).
 */
function coast({ set, gnd, rect, w, I }) {
  // Hochfläche: der westliche Teil springt zwei Felder zurück
  rect(15, 58, 19, 59, (x, y) => set(x, y, KL));
  rect(20, 58, 31, 60, (x, y) => w.t[I(x, y)] === TR && gnd(x, y, G));
  rect(15, 60, 19, 74, (x, y) => set(x, y, WA));
  rect(20, 61, 31, 62, (x, y) => set(x, y, KL));
  for (let y = 62; y <= 73; y++) {
    const last = SHORE[y] ?? 19;
    rect(20, y, 36, y, (x) => {
      const t = w.t[I(x, y)];
      if (t === KL || t === LM || t === CB || t === RF || t === WL) return;
      if (x <= last) set(x, y, WA);
      else if (x <= Math.min(36, last + (y < 67 ? 14 : 8))) gnd(x, y, SA);
    });
  }
  // offenes Meer im Westen, davor zwei bis drei Felder Sand
  WEST.forEach((top, x) => {
    rect(x, top - 2 - (x % 3 === 1), x, top - 1, (a, b) => gnd(a, b, SA));
    rect(x, top, x, 73, (a, b) => gnd(a, b, WA));
  });
  // Südstrand: der Weg vom Boot nach Westen zum Hakenpfosten vor dem Moor
  rect(0, 74, 36, 76, (x, y) => gnd(x, y, SA));
  rect(0, 74, 1, 76, (x, y) => set(x, y, RO));
  rect(0, 50, 1, 51, (x, y) => set(x, y, RO));
  for (const [x, y] of [
    [5, 75],
    [19, 76],
    [27, 76],
  ])
    set(x, y, RO);
  rect(27, 61, 27, 62, (x, y) => gnd(x, y, LTR)); // Leiter
}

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
  // Buschlichtung hinter der Schmiede (lässt die Schmiedetür frei)
  rect(58, 68, 60, 71, (x, y) => gnd(x, y, G));
  rect(57, 67, 61, 72, (x, y) => {
    if (x === 57 || x === 61 || y === 67 || y === 72) set(x, y, BU);
  });
  // Dorf, neu geordnet (v1.41): Leuchtturmviertel mit Waffenübungsplatz im Westen, Wohnzeile im
  // Norden, Dorfplatz mit Markt in der Mitte und im Osten, Handwerk im Süden, BEIZ im Südwesten.
  const house = (x, y) => {
    rect(x, y, x + 4, y + 1, (a, b) => set(a, b, RF));
    rect(x, y + 2, x + 4, y + 3, (a, b) => set(a, b, WL));
    set(x + 1, y + 2, WIN);
    set(x + 3, y + 2, WIN);
    set(x + 2, y + 3, DOOR);
  };
  house(37, 52); // Wohnzeile: Branns Haus
  house(43, 52); // Wohnzeile: Pims Familie
  house(56, 56); // Markt: Mavis Laden (Tür zur Dorfstraße)
  house(41, 63); // Handwerk: Wennas Kräuterstube
  house(54, 64); // Handwerk: Hadras Schmiede
  house(51, 68); // Handwerk: Archiv der Wärter
  // die BEIZ: breiter als die Wohnhäuser
  rect(38, 69, 44, 70, (a, b) => set(a, b, RF));
  rect(38, 71, 44, 72, (a, b) => set(a, b, WL));
  [39, 43].forEach((a) => set(a, 71, WIN));
  set(41, 72, DOOR);
  // Marktstand neben dem Laden; Esse und Amboss westlich der Schmiede
  rect(56, 62, 57, 63, (a, b) => set(a, b, LM));
  rect(50, 64, 51, 65, (a, b) => set(a, b, LM));
  set(49, 65, LM);
  // Bierbänke vor der BEIZ
  set(37, 72, LM);
  set(45, 72, LM);
  set(45, 71, LM); // Fass
  // Waffenübungsplatz hinter dem Leuchtturm: Palisade, Tor nach Süden
  rect(23, 52, 29, 56, (a, b) => {
    if (a === 23 || a === 29 || b === 52 || b === 56) set(a, b, PALI);
    else set(a, b, LM);
  });
  set(26, 56, DOOR);
  // Dorf: Pflasterwege von jeder Tür zum Dorfplatz
  const free = (x, y) => {
    const t = w.t[I(x, y)];
    return t === G || t === FL || t === DG || t === PA;
  };
  const cob = (x, y) => free(x, y) && gnd(x, y, CB);
  rect(26, 57, 26, 60, cob); // zum Waffenübungsplatz
  rect(26, 60, 34, 60, cob); // unten am Leuchtturm vorbei
  rect(34, 59, 58, 59, cob); // Dorfstraße
  rect(45, 57, 55, 63, cob); // Dorfplatz
  rect(37, 56, 48, 56, cob); // Wohnzeile
  rect(54, 60, 60, 63, cob); // Markt
  rect(43, 67, 58, 67, cob); // Handwerk
  rect(47, 63, 47, 73, cob); // zur BEIZ
  rect(36, 73, 53, 73, cob);
  rect(53, 72, 53, 72, cob); // Archiv
  // Brunnen mitten auf dem Platz, Laternen, Gemüsegarten mit Vogelscheuche
  rect(49, 60, 50, 61, (a, b) => set(a, b, LM));
  w.lm.push({ k: 'fountain', x: 49, y: 60 });
  [
    [45, 62],
    [54, 61],
    [40, 58],
    [55, 58],
    [48, 69],
    [27, 58],
  ].forEach(([a, b]) => {
    set(a, b, LM);
    w.lm.push({ k: 'lamp', x: a, y: b });
  });
  rect(53, 51, 56, 53, (a, b) => set(a, b, LM));
  w.lm.push({ k: 'garden', x: 53, y: 51 });
  // ein paar Bäume, damit das Dorf nicht wie ein Rasen aussieht
  [
    [38, 62],
    [36, 66],
    [46, 50],
    [59, 52],
    [35, 50],
  ].forEach(([a, b]) => free(a, b) && set(a, b, TR));
  // Blumenbeete zwischen den Häusern, Kräuterbeete vor der Heilerin
  [
    [42, 54],
    [42, 55],
    [48, 54],
    [48, 55],
    [40, 65],
    [40, 66],
    [46, 65],
    [46, 66],
  ].forEach(([a, b]) => free(a, b) && gnd(a, b, FL));
  // boulders blocking desert
  rect(62, 59, 63, 62, (x, y) => set(x, y, BO));
  // borders (Ursprungsteil)
  rect(0, 0, OW - 1, OH - 1, (x, y) => {
    if (x < 2 || y < 2 || x >= OW - 2 || y >= OH - 2) {
      if (w.t[I(x, y)] !== WA) set(x, y, x >= 62 && y >= 48 ? RO : TR);
    }
  });
  coast({ set, gnd, rect, w, I });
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
  // Küste: altes Boot am Strand, Aldrens Bank an der Klippe (nach der Nacht sein Grab)
  rect(31, 70, 32, 70, (x, y) => set(x, y, LM));
  w.lm.push({ k: 'boat', x: 31, y: 70 });
  set(23, 60, LM);
  w.lm.push({ k: 'bench', x: 23, y: 60 });
  w.acts = { '31,70': 'boat', '32,70': 'boat', '23,60': 'grave' };
  w.sea = SEA;
  // Dorf: Häuser zeigen von außen, was drin ist
  w.lm.push({ k: 'shop', x: 56, y: 56 });
  w.lm.push({ k: 'stall', x: 56, y: 62 });
  w.lm.push({ k: 'smithy', x: 54, y: 64 });
  w.lm.push({ k: 'forge', x: 49, y: 64 });
  w.lm.push({ k: 'tavern', x: 38, y: 69 });
  w.lm.push({ k: 'herb', x: 41, y: 63 });
  w.lm.push({ k: 'archive', x: 51, y: 68 });
  w.lm.push({ k: 'armsyard', x: 23, y: 52 });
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
  // Dorftafel: jedes Mal steht etwas anderes drauf
  set(45, 58, SG);
  w.signs.push({
    x: 45,
    y: 58,
    txt: [
      'Dorftafel|Gesucht: ein Held. Bezahlung: Ruhm, Ehre und ein Apfel von Greta.',
      'Dorftafel|Verloren: ein schwarzer Leuchtkasten, macht „Pling“. Finder bitte bei Brick melden.',
      'Dorftafel|Die BEIZ sucht Aushilfe. Voraussetzung: Sonnenbrille. Fragen? Nein.',
      'Dorftafel|Bitte die Hühner nicht jagen. Sie sind schneller als ihr. — Mara',
      'Dorftafel|Verletzt? Wenna verbindet umsonst. Kräuterstube südwestlich vom Brunnen.',
      'Dorftafel|Das Archiv der Wärter ist offen. Oswin bittet: nicht laut lesen, nicht weinen auf die Seiten.',
      'Dorftafel|Waffenplatz im Westen: Tor öffnet nur, wer ein Schwert trägt. — Aldren',
      'Dorftafel|Hadra schmiedet wieder! Lärmbeschwerden bitte an den Amboss richten.',
      'Dorftafel|Am Brunnen gilt: Wünsche nur einer pro Person. Ulf, das gilt auch für dich.',
      'Dorftafel|Kater Mika vermisst. Nein, doch nicht. Er lag nur im falschen Sonnenfleck.',
      'Dorftafel|Lienne singt heute Abend. Und morgen. Und eigentlich immer.',
    ],
  });
  // chests (secrets)
  w.chests = [
    { id: 'o:forest', x: 8.5, y: 8.5, it: 'heart' },
    { id: 'o:desert', x: 94, y: 54, it: 'heart' },
    { id: 'o:lake', x: 94.5, y: 39.5, it: 'heart' },
    { id: 'o:village', x: 58.5, y: 70, it: 's30' },
    { id: 'o:phone', x: 25.5, y: 37.5, it: 'phone' },
  ];
  w.npcs = [
    // Kapitel 0: Aldren und Mira bis zur Nacht der Leere, danach Ysolde und die graue Mira
    {
      id: 'aldren',
      x: 33.5,
      y: 62.5,
      name: 'Aldren',
      col: '#2f4a6e',
      hair: '#e6e6e6',
      until: 'c0_night',
    },
    {
      id: 'mira',
      x: 35.8,
      y: 62.6,
      name: 'Mira',
      col: '#c8566a',
      hair: '#8a4a22',
      kid: 1,
      until: 'c0_grey',
    },
    {
      id: 'mirag',
      x: 35.8,
      y: 62.6,
      name: 'Mira',
      col: '#8c8c92',
      hair: '#b4b4b8',
      kid: 1,
      after: 'c0_grey',
    },
    // nach dem besten Ende, bunt, am Strand (sichtbar über npcShown)
    { id: 'mirah', x: 30.6, y: 68.4, name: 'Mira', col: '#c8566a', hair: '#8a4a22', kid: 1 },
    {
      id: 'morrhan',
      x: 30.5,
      y: 60.5,
      name: 'Fremder',
      col: '#1d1828',
      hair: '#0e0b16',
      after: 'c0_stranger',
      until: 'c0_night',
    },
    {
      id: 'ysolde',
      x: 33.5,
      y: 62.5,
      name: 'Ysolde',
      col: '#7a5bb5',
      hair: '#dcdcdc',
      after: 'c0_night',
    },
    { id: 'brann', x: 48.5, y: 57.5, name: 'Brann', col: '#8a5a32', hair: '#c9c3b5' },
    { id: 'greta', x: 58.5, y: 62.6, name: 'Greta', col: '#5a8a3a', hair: '#a05a2a' },
    { id: 'cat', x: 48.5, y: 63.5, name: 'Mika', cat: 1 },
    { id: 'pim', x: 44.5, y: 57.6, name: 'Pim', col: '#e09a2c', hair: '#6b3d1c', kid: 1 },
    { id: 'oke', x: 64.5, y: 30.5, name: 'Oke', col: '#3f7fa0', hair: '#9a7a50' },
    { id: 'sefa', x: 75.5, y: 58.5, name: 'Sefa', col: '#d06a2c', hair: '#1a1a1a' },
    { id: 'tamo', x: 56.5, y: 26.5, name: 'Tamo', col: '#5a5a6a', hair: '#eeeeee' },
    { id: 'hadra', x: 50.5, y: 66.5, name: 'Hadra', col: '#7a3a2a', hair: '#d8502a' },
    { id: 'brick', x: 42.6, y: 73.4, name: 'Brick', col: '#151515', hair: '#0a0a0a' },
    { id: 'lienne', x: 37.5, y: 70.4, name: 'Lienne', col: '#3a7a5a', hair: '#e0b050' },
    { id: 'ulf', x: 46.5, y: 71.5, name: 'Ulf', col: '#5a6a8a', hair: '#a0a0a0' },
  ];
  w.spawns = [
    ['slime', 40, 45],
    ['slime', 58, 44],
    ['slime', 12, 50],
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
  // Epochen: Oberwelt, sicheres Dorf, Heimreise-Ziel und Zeitstrudel
  w.ow = true;
  w.safe = { x0: 22, y0: 48, x1: 62, y1: 74 };
  w.home = { x: 50.5, y: 62.5 };
  w.vortex = { x: 28, y: 66 };
  gnd(28, 66, VOR);
  w.g[I(28, 66)] = SA; // am Strand
  return w;
}
