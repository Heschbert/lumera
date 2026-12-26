/**
 * Armenfriedhof von Rußheim im Stadtpark: vierzig Holzkreuze in fünf Reihen, Zaun, ein frisches Grab, ein toter Baum.
 * Alle Zahlen sind Felder der fertigen Karte.
 */
import { CB, DG, LM } from './tiles.js';

/** Zaun außen, Tor rechts auf Höhe der Straße. */
export const YARD40 = { x0: 1, y0: 37, x1: 13, y1: 48, gate: 40 };
const ROWS = [39, 41, 43, 45, 47];

/** Baut den Friedhof; `k` sind die Pinsel aus grow.js. */
export function paintGraveyard(k) {
  const F = YARD40,
    w = k.w;
  w.spawns = w.spawns.filter(([, x, y]) => x > F.x1 + 1 || y < F.y0 || y > F.y1);
  k.rect(F.x0, F.y0, F.x1, F.y1, (x, y) => k.gnd(x, y, DG));
  for (let x = F.x0; x <= F.x1; x++) for (const y of [F.y0, F.y1]) k.set(x, y, LM);
  for (let y = F.y0; y <= F.y1; y++) if (y !== F.gate) k.set(F.x1, y, LM);
  for (let y = F.y0; y <= F.y1; y++) k.set(F.x0, y, LM);
  k.rect(F.x1 + 1, F.gate, F.x1 + 3, F.gate, (x, y) => k.gnd(x, y, CB));
  w.lm.push({ k: 'gravefence', x: F.x0, y: F.y0 });
  for (const y of ROWS)
    for (let x = 3; x <= 10; x++) k.lm('cross', x, y, 1, 1, { v: x * 7 + y * 3 });
  k.lm('deadtree', 11, 45);
  k.decor('opengrave', 11, 42);
}
