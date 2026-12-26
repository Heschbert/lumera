/**
 * Die Arena von Aurelia: ovales Amphitheater mit Rängen rundum. Maße in Feldern der fertigen Welt;
 * gezeichnet wird sie in render/arena.js, der Ablauf steht in game/anti.js.
 */
import { BU, G, LM, MAR, RO, SA, TR } from './tiles.js';

/** Sand (x, y, rx, ry), Außenkante der Ränge (Y, RX, RY), Höhe der Fassade H, Torgang gx0 bis gx1, Schwelle door. */
export const ARENA = {
  x: 13.5,
  y: 32.6,
  rx: 7.7,
  ry: 4.9,
  Y: 32,
  RX: 11,
  RY: 8.4,
  H: 2.3,
  gx0: 12,
  gx1: 15,
  door: 43,
  bars: 41,
};
/** Dunkle Türen in der Brüstung, aus denen die Gladiatoren kommen. */
export const DOORS = [
  [7.6, 32.6],
  [19.4, 32.6],
  [13.5, 29.3],
];

const oval = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
/** Liegt der Punkt auf dem Sand? */
export const onSand = (x, y) => oval(x, y, ARENA.x, ARENA.y, ARENA.rx, ARENA.ry);
/** Liegt der Punkt im Bauwerk (Ränge, Fassade, Sand)? */
export const inArena = (x, y) =>
  oval(x, y, ARENA.x, ARENA.Y, ARENA.RX, ARENA.RY) ||
  (y > ARENA.Y && oval(x, y - ARENA.H, ARENA.x, ARENA.Y, ARENA.RX, ARENA.RY)) ||
  (Math.abs(x - ARENA.x) < ARENA.RX && y > ARENA.Y && y < ARENA.Y + ARENA.H);

/** Baut die Arena mit Vorplatz und Weg zur Agora; `k` sind die Pinsel aus grow.js. */
export function paintArena(k) {
  const A = ARENA;
  k.rect(2, 22, 25, 45, (x, y) => [BU, TR, RO, SA, MAR].includes(k.tile(x, y)) && k.gnd(x, y, G));
  k.rect(2, 22, 25, 44, (x, y) => {
    const gate = x >= A.gx0 && x < A.gx1 && y > A.y;
    if (!inArena(x + 0.5, y + 0.5)) return;
    k.gnd(x, y, SA);
    if (!onSand(x + 0.5, y + 0.5) && !gate) k.set(x, y, LM);
  });
  // Zypressen des alten Hains weichen Bau und Straße
  k.w.lm = k.w.lm.filter((l) => l.k !== 'cypress' || l.x > 25 || l.y < 21 || l.y > 45);
  k.w.lm.push({ k: 'arena', x: 2, y: 23 });
  // Vorplatz und Straße zur Agora
  k.road(
    [
      [33, 41],
      [27, 41],
      [27, 43],
      [9, 43],
    ],
    MAR,
    2,
  );
  k.rect(27, 43, 28, 44, MAR);
  for (const x of [9, 17]) k.lm('column', x, 44);
  k.sign(26, 42, 'Marmortafel|ARENA ← Kämpfe und Spiele. Rekord im Diskus: Gruon (66 m).');
  k.npc('judge', 15.5, 31.2);
  k.npc('talia0', 10.6, 32.4);
  k.npc('gruon', 17.6, 34.6);
  // Vor der Arena ist Stadtgebiet: keine Wildschweine
  Object.assign(k.w.safe, { x0: 2, y0: 22 });
}
