/**
 * Mondstation Lumen, die großen Orte: Atrium mit der Erde aus Licht, Kommandobrücke (Gebäude und begehbarer Raum),
 * Startanlage mit Rakete, Landeplatz. Maße in Feldern der fertigen Karte; gezeichnet in render/lumen.js.
 */
import { LM, MN, MT, RO } from './tiles.js';

/** Mitte des Atriums (Boden mit Sternkarte) und Halbmesser. */
export const ATRIUM = { x: 55, y: 42.6, rx: 8, ry: 5.4 };
/** Gebäude der Brücke x0 bis x1, y0 bis y1, Tür (tx, ty). */
export const BRIDGE = { x0: 34, x1: 44, y0: 28, y1: 33, tx: 39, ty: 33 };
/** Startplatte: Mitte, Halbmesser; Fuß der Rakete und des Turms (oberes linkes Feld, 2 Felder tief). */
export const PAD = { x: 17, y: 37.8, rx: 6.6, ry: 4.4, rocket: { x: 15, y: 35 }, tower: 20 };
export const TANKS = { x: 11, y: 34 };
/** Flutlichter der Startanlage. */
export const FLOODS = [
  [11, 41],
  [23, 41],
  [23, 35],
];
/** Landeplatz des Versorgungslanders: Mitte. */
export const LANDPAD = { x: 39.5, y: 41 };
/** Der große Knopf für den Start, unter einer Schleife. */
export const BUTTON = { x: 51, y: 45 };

/** Leute der Station: Techniker an der Rakete, Schaulustige im Atrium. */
export const CREW = [
  { id: 'lum0', x: 14.4, y: 38.8, name: 'Tessa', col: '#e07a20', hair: '#2a1a10' },
  { id: 'lum1', x: 20.6, y: 38.4, name: 'Yaro', col: '#e07a20', hair: '#6a4a2a' },
  { id: 'lum2', x: 50.4, y: 43.4, name: 'Oda', col: '#4a7a9a', hair: '#c9c3b5' },
  { id: 'lum3', x: 47.6, y: 41.4, name: 'Levi', col: '#7a5a9a', hair: '#1a1010' },
];

export const ROOM = { w: 21, h: 12, wall: 4 };
const act = (x0, x1, id) =>
  Array.from({ length: x1 - x0 + 1 }, (_, i) => [`${x0 + i},${ROOM.wall}`, 'bridge:' + id]);

/** Raumbeschreibung für interiors.js; `bridge:<id>` sind Bildschirme zum Ansehen. */
export const BRIDGE_ROOM = {
  name: 'Kommandobrücke',
  w: ROOM.w,
  h: ROOM.h,
  ex: 10,
  song: 'space',
  pal: { f1: '#39415a', f2: '#353c54', w: '#141826', wt: '#2a3148', ac: '#40e0ff', dark: 0.34 },
  props: [
    ['bridge', 0, 0, ROOM.w, ROOM.h, 0],
    ['', 1, 1, ROOM.w - 2, ROOM.wall],
    ['', 2, 6, 5, 1],
    ['', 14, 6, 5, 1],
  ],
  acts: Object.fromEntries([...act(1, 4, 'clock'), ...act(5, 15, 'window'), ...act(16, 19, 'cam')]),
  npcs: [
    { id: 'br_funk', x: 3.6, y: 7.6, name: 'Funkerin', col: '#4a7a9a', hair: '#8a3a2a', dir: 1 },
    { id: 'br_nav', x: 17.4, y: 7.6, name: 'Navigator', col: '#4a7a9a', hair: '#1a1a1a', dir: 1 },
  ],
};

/** Baut Brücke, Startanlage und Atrium; `k` sind die Pinsel aus grow.js. */
export function paintLumen(k) {
  const w = k.w;
  // alte, zu kleine Bauten weg
  for (const name of ['command', 'rocket']) {
    const l = w.lm.find((m) => m.k === name);
    k.rect(l.x, l.y, l.x + l.fw - 1, l.y + l.fh - 1, MN);
    w.lm.splice(w.lm.indexOf(l), 1);
  }
  // Atrium: Sternkarte im Boden, Kuppel darüber (nur gezeichnet)
  w.lm.push({ k: 'starfloor', x: 47, y: 37 });
  k.lm('launchbutton', BUTTON.x, BUTTON.y);
  // Kommandobrücke
  const B = BRIDGE;
  k.rect(B.x0, B.y0, B.x1, B.y1, (x, y) => k.set(x, y, LM));
  k.rect(B.tx - 1, B.y1 + 1, B.tx + 1, B.y1 + 1, MT);
  w.lm.push({ k: 'bridge', x: B.x0, y: B.y0 });
  w.rooms = { ...w.rooms, [`${B.tx},${B.ty}`]: 'bruecke' };
  // Startanlage
  const P = PAD;
  k.ell(P.x, P.y, P.rx + 1, P.ry + 1, (x, y) => k.tile(x, y) === RO && k.gnd(x, y, MN));
  w.lm.push({ k: 'launchpad', x: 10, y: 33 });
  k.rect(P.rocket.x, P.rocket.y, P.rocket.x + 3, P.rocket.y + 1, (x, y) => k.set(x, y, LM));
  k.rect(P.tower, P.rocket.y, P.tower + 1, P.rocket.y + 1, (x, y) => k.set(x, y, LM));
  k.lm('fueltanks', TANKS.x, TANKS.y, 3, 2);
  for (const [x, y] of FLOODS) k.lm('floodlight', x, y);
  w.lm.push({ k: 'landpad', x: 36, y: 38 });
  // Die Technik arbeitet hier ungestört
  w.spawns = w.spawns.filter(([, x, y]) => Math.abs(x - P.x) > 8 || Math.abs(y - P.y) > 6);
  k.foe('bot', 29, 46);
  w.npcs.push(...CREW.map((n) => ({ ...n })));
}
