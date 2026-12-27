/**
 * Volthafen, wo geredet wird: Edda Volts Festbühne mit Riesenglühbirne auf dem Platz, ihre Gäste und das Armenviertel
 * am Stadtpark. Alle Zahlen sind Felder der fertigen Karte. Gezeichnet in render/volthafen.js, Ablauf in game/volthafen.js.
 */
import { CB, LM, PA } from './tiles.js';

/** Festbühne: Grundfläche; `cx` Mitte, `bulb` Mitte der Glühbirne, `edda` und `lever` stehen auf dem Podest. */
export const TRIBUNE = {
  x: 32,
  y: 37,
  w: 7,
  h: 3,
  cx: 35.5,
  bulb: { x: 35.5, y: 34.7 },
  edda: { x: 35.5, y: 38.6 },
  lever: { x: 37.2, y: 38.5 },
};
/** Lios Platz in der ersten Reihe. */
export const FRONT_ROW = { x: 35.5, y: 41.4 };

const COATS = [
  '#7a2a3a',
  '#2a4a6a',
  '#3a5a3a',
  '#5a3a6a',
  '#a0702a',
  '#2a2a3a',
  '#8a4a5a',
  '#3a6a6a',
];
const HAIR = ['#1a1010', '#c8642a', '#7a6a5a', '#e0b050', '#3a2210', '#c9c3b5'];
/** Festgäste: feiern, bis Lio bei Ida war. Die Mitte bleibt frei, damit man zur Bühne kommt. */
export const GUESTS = [
  [31.2, 41],
  [32.4, 41.3],
  [33.5, 41],
  [30.6, 42.2],
  [31.8, 42.5],
  [33, 42.4],
  [31.2, 43.7],
  [32.6, 43.8],
  [33.7, 43.5],
  [41.2, 43.4],
  [38.7, 41.3],
  [39.9, 41],
  [38, 42.4],
  [39.2, 42.5],
  [40.5, 42.2],
  [37.5, 43.6],
  [38.8, 43.8],
  [40.1, 43.6],
].map(([x, y], i) => ({
  id: 'gast' + i,
  x,
  y,
  name: '',
  col: COATS[(i * 5) % COATS.length],
  hair: HAIR[(i * 7) % HAIR.length],
  hat: ['cloche', 'bowler', 'band', 'bowler', ''][i % 5],
  lady: i % 5 === 0 || i % 5 === 2,
  dir: 1,
  until: 'el_ida',
}));

/** Armenviertel: Hütten [Art, x, y, Breite, Höhe], Fass mit Feuer, Wäscheleinen und Bewohner. */
const HUTS = [
  ['slumhut', 4, 38, 3, 2, 0],
  ['slumhut', 7, 38, 2, 2, 1],
  ['slumhut', 14, 38, 2, 2, 2],
  ['slumhut', 3, 44, 2, 2, 3],
  ['slumhut', 6, 44, 3, 2, 4],
  ['slumhut', 10, 44, 2, 2, 5],
  ['slumhut', 13, 44, 3, 2, 6],
];
export const BARREL = { x: 9, y: 42 };
export const LINES = [
  [5.4, 40.6, 10.6, 40.8],
  [11.5, 43.7, 15.4, 43.5],
];
const POOR = [
  { id: 'slum0', x: 8.3, y: 43.1, name: 'Alma', col: '#5a4a4a', hair: '#c9c3b5', lady: true },
  { id: 'slum1', x: 10.4, y: 42.4, name: 'Rudi', col: '#4a4636', hair: '#5a3a1c' },
  { id: 'slum2', x: 7.8, y: 41.6, name: 'Mieke', col: '#6a4a3a', hair: '#8a5a2a', kid: 1 },
  { id: 'slum3', x: 5.4, y: 42.6, name: 'Fiete', col: '#3e4a4a', hair: '#2a1a10', kid: 1 },
];

/** Baut Bühne, Gäste und Armenviertel; `k` sind die Pinsel aus grow.js. */
export function paintVolthafen(k) {
  const w = k.w,
    T = TRIBUNE;
  // ---------- Platz ----------
  k.lm('tribune', T.x, T.y, T.w, T.h);
  k.lm('fountain', 37, 46, 2, 2);
  k.lm('kiosk', 30, 45, 2, 2);
  k.lm('stall', 41, 45, 2, 2);
  k.npc('hanne', 31, 47.5);
  k.npc('lotte', 42, 47.5);
  k.npc('emil', 30.4, 39.4);
  k.npc('paula', 34.2, 44.9);
  w.npcs.push(...GUESTS.map((n) => ({ ...n })));

  // ---------- Armenviertel ----------
  const inside = (x, y) => x >= 3 && x <= 16 && y >= 38 && y <= 47;
  w.spawns = w.spawns.filter(([, x, y]) => !inside(x, y));
  k.rect(3, 38, 16, 46, (x, y) => {
    const shack = k.tile(x, y) === LM;
    k.gnd(x, y, PA);
    if (shack) k.set(x, y, LM);
  });
  k.rect(12, 41, 17, 41, (x, y) => k.gnd(x, y, CB));
  for (const [n, x, y, a, b, v] of HUTS) k.lm(n, x, y, a, b, { v });
  k.lm('barrel', BARREL.x, BARREL.y);
  k.lm('pump', 12, 42);
  k.lm('junk', 5, 41);
  k.lm('junk', 15, 42);
  k.decor('puddle', 7, 42);
  k.decor('puddle', 13, 43);
  k.decor('puddle', 9, 40);
  w.npcs.push(...POOR.map((n) => ({ ...n })));
  // Wen Lio von den Dächern mitgebracht hat (game/roofs.js)
  w.npcs.push(
    ...[
      { name: 'Anton', x: 37.4, y: 23.6, col: '#2a2a34', hair: '#1c1c24' },
      { name: 'Grete', x: 43.6, y: 23.4, col: '#8a5a6a', hair: '#c8a06a' },
      { name: 'Willi', x: 43.2, y: 25.6, col: '#5a7a5a', hair: '#7a4a2a', kid: 1 },
    ].map((n, i) => ({ ...n, id: 'dach' + i, after: 'el_r_' + i })),
  );
  // Schaltkreis am Südrand: Edda hat das Viertel abgeklemmt (Feld `netz`)
  k.rect(7, 45, 11, 48, (x, y) => k.tile(x, y) !== LM && k.gnd(x, y, PA));
  k.field(
    3,
    49,
    [
      '.............',
      '.#.....Z53...',
      '......38-8-Q.',
      '....Z49|.#...',
      '......||.....',
      '....X-2Z.....',
      '........#....',
      '.............',
      '.............',
    ],
    PA,
    { k: 'netz', id: 'pipes', tool: 'magnet', look: 'wire', start: [6, 0] },
  );
}
