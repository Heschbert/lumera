/**
 * Schiffsfriedhof von Kap Weißwind: zerbrochene Schiffe im Nebel, dazwischen ein Steg aus Wrackholz. Davor treibt
 * ein Floß mit der Seekiste und dem Kartenteil: Das Sturmhorn bläst es an den Steg (`RAFT`, game/drift.js). Felder der fertigen Karte; gezeichnet in render/wrecks.js.
 */
import { LM, PLK, RO, WA } from './tiles.js';

/** Steg vom Strand hinaus; Kiste an seinem Ende. */
export const PLANKS = { x0: 57, x1: 67, y: 26 };
export const NET = { x: 66, y: 26 };
/** Wracks: Art, Ecke, Größe in Feldern. */
export const WRECKS = [
  { k: 'wreck', x: 59, y: 21, fw: 8, fh: 4 }, // Heck und Mittelschiff einer Galeone
  { k: 'wreckhead', x: 69, y: 22, fw: 5, fh: 4 }, // abgebrochener Bug
  { k: 'wreckribs', x: 68, y: 28, fw: 5, fh: 2 }, // Gerippe
  { k: 'wreckmast', x: 61, y: 29, fw: 1, fh: 1 }, // versunken, nur der Mast ragt heraus
  { k: 'wreckmast', x: 65, y: 30, fw: 1, fh: 1 },
];

/** Das Floß: Becken vor dem Steg nach der Regel des Sturmhorns (world/kits.js), Ecke `ox`, `oy` in Feldern. */
export const RAFT = {
  ox: 59,
  oy: 27,
  h: 5,
  m: [
    'wwwowwwDww@ww',
    'wwwwwowwwoooo',
    'wwowwwwwwoooo',
    'wLwwwwowwwwww',
    'wwwwwwwwwwwww',
    '.............',
    '.............',
    '.............',
    '.............',
  ],
};
/** Hier legt es an; dort steht dann die Truhe. */
export const RAFT_AT = { x: 66, y: 27 };

/** Hier weicht die Nebelwand zurück: um `dx` Felder zwischen y0 und y1. */
export const COVE = { y0: 21, y1: 33, dx: 7 };

export function paintWrecks(k) {
  const w = k.w,
    old = w.lm.find((l) => l.k === 'wreck');
  k.rect(old.x, old.y, old.x + old.fw - 1, old.y + old.fh - 1, WA);
  w.lm.splice(w.lm.indexOf(old), 1);
  for (const l of WRECKS) {
    k.rect(l.x, l.y, l.x + l.fw - 1, l.y + l.fh - 1, (x, y) => (k.gnd(x, y, WA), k.set(x, y, LM)));
    w.lm.push({ ...l });
  }
  k.rect(PLANKS.x0, PLANKS.y, PLANKS.x1, PLANKS.y, PLK);
  k.chest('se:m2', RAFT_AT.x, RAFT_AT.y, WA);
  RAFT.m.forEach((row, y) =>
    [...row].forEach((c, x) => {
      const a = RAFT.ox + x,
        b = RAFT.oy + y;
      if (c === 'o' && w.t[b * w.w + a] === WA) k.set(a, b, RO);
    }),
  );
}
