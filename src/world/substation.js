/**
 * Das Umspannwerk von Volthafen: Schalthaus, zwei Stahlmasten, Transformatoren und ein eingezäunter Hof, in dem um
 * Mitternacht der dunkle Lio wartet. Maße in Feldern der fertigen Welt; gezeichnet in render/substation.js.
 */
import { CB, FL, G, LM } from './tiles.js';

/** Zaun x0 bis x1 und y0 bis y1, Schalthaus hx0 bis hx1 (Fuß hy), Tor gx0 bis gx1 in der Südseite. */
export const YARD = {
  x0: 57,
  x1: 71,
  y0: 41,
  y1: 53,
  hx0: 60,
  hx1: 68,
  hy: 42,
  gx0: 63,
  gx1: 65,
  cx: 64.5,
};
/** Mitte des Hofs: Hier beginnt die Begegnung. */
export const SUBSTATION = { x: YARD.cx, y: 48 };
/** Die beiden Stahlmasten, zwischen denen die Lichtbögen springen (Fußfelder). */
export const MASTS = [
  [61, 44],
  [67, 44],
];
/** Wo der dunkle Lio lehnt und wo Ida vor dem Tor wartet. */
export const SHADE_AT = { x: 66.2, y: 45.3 };
export const IDA_AT = { x: 61.8, y: 54.7 };

/** Baut das Werk; `k` sind die Pinsel aus grow.js. */
export function paintSubstation(k) {
  const Y = YARD,
    w = k.w;
  const inside = (x, y) => x >= Y.x0 && x <= Y.x1 && y >= 37 && y <= Y.y1 + 2;
  w.lm = w.lm.filter((l) => l.k !== 'pylon' || !inside(l.x, l.y));
  w.signs = w.signs.filter((s) => !inside(s.x, s.y));
  w.spawns = w.spawns.filter(([, x, y]) => !inside(x, y));
  k.rect(Y.x0, 37, Y.x1, Y.y1 + 2, (x, y) => k.gnd(x, y, (x * 3 + y * 5) % 7 ? G : FL));
  // Wege: von der Stadt zum Tor und am Zaun vorbei zum Funkturm
  k.rect(Y.x0, Y.y1 + 1, Y.gx1 + 1, Y.y1 + 2, CB);
  k.rect(Y.x0, 39, 59, 40, CB);
  k.rect(58, 34, 59, 40, CB);
  // Hof, dann alles Feste darauf: Zaun, Transformatoren an den Seiten, Schalthaus, Masten
  k.rect(Y.x0, Y.y0, Y.x1, Y.y1, CB);
  const solid = (a, b, c, d) => k.rect(a, b, c, d, (x, y) => k.set(x, y, LM));
  solid(Y.x0, Y.y0, Y.x0 + 2, Y.y1);
  solid(Y.x1 - 2, Y.y0, Y.x1, Y.y1);
  solid(Y.x0, Y.y1, Y.gx0 - 1, Y.y1);
  solid(Y.gx1 + 1, Y.y1, Y.x1, Y.y1);
  solid(Y.hx0, 38, Y.hx1, Y.hy);
  for (const [x, y] of MASTS) k.set(x, y, LM);
  w.lm.push({ k: 'substation', x: Y.x0, y: Y.y0 });
  k.sign(67, 54, 'Umspannwerk|Hochspannung! Lebensgefahr! Nachts bitte erst recht nicht betreten.');
  k.foe('bot', 66, 35);
}
