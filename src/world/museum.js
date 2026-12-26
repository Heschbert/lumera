/**
 * Das Stadtmuseum von Lumen City: Säulenfassade an der Hauptstraße und die Sonderausstellung „Der Junge mit dem Licht“
 * als lange Halle. Maße in Feldern (Fassade: fertige Karte, Halle: eigener Raum); gezeichnet in render/museum.js.
 */
import { CB, LM } from './tiles.js';

/** Fassade x0 bis x1, y0 bis y1 (unterste Stufe), Tür (tx, ty). */
export const FRONT = { x0: 27, x1: 37, y0: 25, y1: 29, tx: 32, ty: 29 };
/** Vor der Tür (Ziel der Aufgabe). */
export const MUSEUM = { x: 32.5, y: 30.5 };

/** Halle: Breite, Höhe, Wandhöhe in Feldern. */
export const HALL = { w: 53, h: 12, wall: 3 };
/** Die Stücke von links nach rechts: Mitte und Breite in Feldern. */
export const PIECES = [
  { id: 'cave', x: 9.5, w: 6 },
  { id: 'statue', x: 15.5, w: 3 },
  { id: 'storm', x: 20.5, w: 4 },
  { id: 'names', x: 26, w: 4 },
  { id: 'bulb', x: 31, w: 3 },
  { id: 'film', x: 36, w: 5 },
  { id: 'bricius', x: 44.5, w: 5 },
];
/** Wo der Kurator am Anfang steht. */
const DESK = { x: 5.5, y: 5.9 };

const solid = (x, y, w, h) => ['', x, y, w, h];

/** Raumbeschreibung für interiors.js; `museum:<n>` ist das Stück n zum Nachlesen. */
export const MUSEUM_ROOM = {
  name: 'Stadtmuseum',
  w: HALL.w,
  h: HALL.h,
  ex: 3,
  song: 'dun',
  pal: { f1: '#6b4a34', f2: '#64442f', w: '#2c1820', wt: '#4a2632', ac: '#ffd77a', dark: 0.34 },
  props: [
    ['museum', 0, 0, HALL.w, HALL.h, 0],
    solid(1, 1, HALL.w - 2, HALL.wall),
    solid(5, 4, 2, 1),
    solid(18, 7, 2, 1),
    solid(28, 7, 2, 1),
  ],
  acts: Object.fromEntries(
    PIECES.flatMap((p, i) =>
      Array.from({ length: p.w }, (_, k) => [
        `${Math.floor(p.x - p.w / 2) + k},${HALL.wall}`,
        'museum:' + i,
      ]),
    ),
  ),
  npcs: [
    { id: 'kurator', ...DESK, name: 'Kurator', col: '#3a3a4a', hair: '#c9c3b5' },
    { id: 'mu_kid', x: 23.6, y: 8.3, name: 'Schulkind', col: '#e0a030', hair: '#4a2a1a', kid: 1 },
    { id: 'mu_frau', x: 39.2, y: 8.2, name: 'Besucherin', col: '#6a4a7a', hair: '#8a8a98' },
  ],
  /** Hauptaufgabe in diesem Raum: Wohin? Ohne Ziel geht es hinaus. */
  goal: (S) => (S.flags.ci_museum ? null : [DESK.x, DESK.y]),
};

/** Baut die Fassade; `k` sind die Pinsel aus grow.js. */
export function paintMuseum(k) {
  const F = FRONT,
    w = k.w;
  k.rect(F.x0 - 1, F.y0 - 2, F.x1 + 1, F.y1 + 2, (x, y) => k.gnd(x, y, CB));
  k.rect(F.x0, F.y0, F.x1, F.y1, (x, y) => k.set(x, y, LM));
  w.lm.push({ k: 'museumfront', x: F.x0, y: F.y0 });
  w.rooms = { ...w.rooms, [`${F.tx},${F.ty}`]: 'museum' };
  k.sign(
    F.tx + 3,
    F.y1 + 1,
    'Stadtmuseum|Sonderausstellung: „Der Junge mit dem Licht“. Eintritt frei.',
  );
  k.sign(
    F.x0 - 1,
    F.y1 + 1,
    'Lumen City|Willkommen! Freies WLAN in der ganzen Innenstadt. Bitte nicht nach oben schauen, da ist nur Himmel.',
  );
}
