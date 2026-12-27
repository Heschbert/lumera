/**
 * Aurelia zwischen Tempelberg und Agora: das Heiligtum der Pythera an der Prachtstraße, das Tempelarchiv als Raum und
 * das Volk, das vor dem Tempel auf Antwort wartet. Maße in Feldern der fertigen Welt; gezeichnet in render/aurelia.js.
 */
import { G, LM, MAR } from './tiles.js';

/** Mitte des Heiligtums (cx, cy), Bodenoval rx × ry; der Erdspalt liegt bei (cx, 23.4). */
export const SHRINE = { cx: 33.5, cy: 24.9, rx: 6.2, ry: 3.3 };
/** Wo Pythera steht. */
export const ORACLE = { x: 33.5, y: 25.1 };
/** Luke hinter der Arena: Eingang in die Katakomben (world/cata.js). */
export const HATCH = { x: 24.5, y: 40.5 };
/** Gladiatoren aus den Käfigen, je nachdem, wen Lio befreit hat (`an_cell_<n>`). */
const FREED = [
  { name: 'Milon', x: 22.6, y: 41.6, col: '#7a4a2a', hair: '#2a1a10' },
  { name: 'Phaia', x: 26.6, y: 41.4, col: '#8a6a4a', hair: '#8a3a1a' },
  { name: 'Der alte Doros', x: 24.4, y: 44.6, col: '#6a5a4a', hair: '#d8d4c8' },
].map((n, i) => ({ ...n, id: 'zelle' + i, after: 'an_cell_' + i }));
/** Tür des Tempels und der Platz davor. */
const DOOR = [40, 33];
export const ARCHIVE_DOOR = { x: 40.5, y: 34.6 };

/** Leute auf der Agora: Platz, Kleid, Haar. */
const CLOTHES = [
  '#b85a3a',
  '#3a6a9a',
  '#7a8a3a',
  '#8a4a7a',
  '#c8a050',
  '#4a7a6a',
  '#a8483a',
  '#6a5a8a',
];
const HAIR = ['#2a1a10', '#4a2a16', '#8a5a2a', '#c9c3b5', '#1a1210'];
export const CROWD = [37, 38, 39].flatMap((y, r) =>
  Array.from({ length: 7 }, (_, i) => {
    const k = r * 7 + i,
      x = 36.9 + i * 1.22 + (r % 2) * 0.5;
    return {
      id: 'volk' + k,
      name: '',
      x: x + ((k * 7) % 5) * 0.07,
      y: y + ((k * 3) % 4) * 0.12,
      col: CLOTHES[(k * 5) % 8],
      hair: HAIR[(k * 3) % 5],
      kid: k % 9 === 4 ? 1 : 0,
      dir: 1,
      after: 'an_pyth',
      until: 'ant_end',
    };
    // die mittlere Gasse bleibt frei, die Marktstände auch
  }).filter((n) => !(n.y > 38.9 && (n.x < 37.4 || n.x > 43.6))),
);

export function paintAurelia(k) {
  const { cx, cy, rx, ry } = SHRINE,
    w = k.w;
  w.lm = w.lm.filter((l) => l.k !== 'cypress' || l.y < 22 || l.y > 29 || l.x < 26 || l.x > 38);
  k.ell(cx, cy, rx, ry, (x, y) => k.gnd(x, y, MAR));
  k.rect(37, 24, 39, 26, MAR);
  k.rect(29, 21, 37, 22, (x, y) => k.set(x, y, LM));
  for (const [x, y] of [
    [28, 23],
    [38, 23],
    [33, 23],
    [28, 26],
    [38, 27],
    [30, 28],
    [36, 28],
  ])
    k.set(x, y, LM);
  w.lm.push({ k: 'aurshrine', x: 27, y: 18 });
  k.lm('cypress', 26, 24);
  k.lm('cypress', 26, 28);
  k.npc('pythera', ORACLE.x, ORACLE.y);
  w.rooms = { ...w.rooms, [DOOR.join()]: 'scrolls' };
  k.rect(23, 39, 25, 41, G);
  w.npcs.push(...FREED.map((n) => ({ ...n })));
  // Sonnenplatz vor dem Tempelberg: Erst wenn alle drei Scheiben leuchten, gibt Pytheras Siegel das Tor frei
  const berg = w.ent.find((e) => e.d === 'labyr');
  w.lm = w.lm.filter((l) => l.k !== 'column' || Math.abs(l.x - berg.x) > 7 || l.y > berg.y + 11);
  k.rect(berg.x - 7, berg.y + 1, berg.x + 7, berg.y + 10, (x, y) => k.gnd(x, y, MAR));
  k.field(
    berg.x - 6,
    berg.y + 2,
    [
      '.............',
      '...........\\<',
      '....T#.......',
      '>\\..#...\\GT..',
      '#......#.../.',
      '......\\...#..',
      '.............',
      '.../.....#..T',
      '.............',
    ],
    MAR,
    { k: 'sonne', id: 'beam' },
  );
  w.npcs.push(...CROWD.map((n) => ({ ...n })));
}

/** Tempelarchiv: Breite, Höhe, Wand; Feuerschale (fx, fy) und das Bild des Gründers in der Mitte der Wand. */
export const SCROLLS = { w: 27, h: 12, wall: 3, x: 13.5, fx: 13, fy: 6 };
const KLEON = { x: 16.4, y: 5.4 };
const solid = (x, y, w, h) => ['', x, y, w, h];
const span = (a, b, act) =>
  Object.fromEntries(Array.from({ length: b - a + 1 }, (_, i) => [`${a + i},3`, act]));

/** Raumbeschreibung für interiors.js; `scrolls:<was>` lässt sich ansehen. */
export const SCROLLS_ROOM = {
  name: 'Tempelarchiv',
  w: SCROLLS.w,
  h: SCROLLS.h,
  ex: 13,
  song: 'dun',
  pal: { f1: '#a89878', f2: '#a09070', w: '#2c2418', wt: '#4a3c28', ac: '#ffcf60', dark: 0.42 },
  props: [
    ['scrolls', 0, 0, SCROLLS.w, SCROLLS.h, 0],
    solid(1, 1, SCROLLS.w - 2, SCROLLS.wall),
    solid(SCROLLS.fx, SCROLLS.fy, 1, 1),
    solid(18, 5, 3, 1),
    solid(5, 6, 3, 1),
    solid(2, 9, 1, 1),
    solid(24, 9, 1, 1),
  ],
  acts: {
    ...span(2, 9, 'scrolls:rolls'),
    ...span(12, 14, 'scrolls:painting'),
    ...span(17, 24, 'scrolls:names'),
    '18,5': 'scrolls:caskets',
    '19,5': 'scrolls:caskets',
    '20,5': 'scrolls:caskets',
    '13,6': 'scrolls:fire',
    '5,6': 'scrolls:desk',
    '6,6': 'scrolls:desk',
    '7,6': 'scrolls:desk',
  },
  npcs: [{ id: 'kleon', ...KLEON, name: 'Kleon', col: '#b8a888', hair: '#d8d8d8' }],
  goal: (S) => (S.flags.an_oracle && !S.flags.an_sealed ? [KLEON.x, KLEON.y] : null),
};
