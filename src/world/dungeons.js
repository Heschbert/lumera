/** Die vier Dungeons: Räume, Türen, Rätsel und Bosse als Daten, plus Aufbau. */
import { RH, RW } from '../core/config.js';
import {
  KFL,
  KSO,
  BND,
  OFN,
  WHL,
  EIS,
  GAP,
  KAB,
  KTOR,
  LMP,
  RCV,
  SRC,
  BKD,
  BLK,
  CR,
  CRY,
  DRY,
  DW,
  EX,
  EY,
  FO,
  GT,
  LK,
  PIT,
  PLT,
  POST,
  QD,
  RK,
  SEAL,
  SOLID,
  ST,
  TO,
  TOU,
  WA,
} from './tiles.js';

/**
 * Zeichen für Raumkarten (`m`: 9 Zeilen à 13 Zeichen, das Rauminnere ohne Wände).
 * `_` ist eine Druckplatte (Bodenschicht), `$` der Platz der Raumtruhe,
 * `%` der Platz der Rätseltruhe (erscheint, wenn das Rätsel gelöst ist).
 */
export const ROOM_CHARS = {
  '.': FO,
  '#': DW,
  '~': WA,
  O: PIT,
  P: POST,
  t: TOU,
  T: TO,
  D: DRY,
  R: RK,
  B: BLK,
  C: CRY,
  S: ST,
  _: PLT,
  $: FO,
  '%': FO,
  // Strom (world/strom.js): `x` ist ein Kabel in der Wand, `A` ein Lichtbogen (schaltet game/magnet.js)
  '=': KAB,
  x: DW,
  u: GAP,
  I: EIS,
  i: EIS,
  Q: SRC,
  E: RCV,
  N: LMP,
  A: FO,
  // Förderbänder (world/band.js); Loren `K` stellt game/steamjet.js beim Betreten auf
  '>': BND,
  '<': BND,
  '^': BND,
  v: BND,
  1: BND,
  2: BND,
  3: BND,
  4: BND,
  5: BND,
  6: BND,
  7: BND,
  8: BND,
  H: BND,
  r: WHL,
  b: WHL,
  F: OFN,
  K: FO,
};

const KIND = { solid: KSO, floor: KFL, pit: PIT };
/** Zeichen → Kachel in den Räumen eines Dungeons: eigene Zeichen des Zeitwerkzeugs gehen vor. */
export function charsOf(def) {
  const own = def.kit ? KITS[def.kit].chars : {};
  return {
    ...ROOM_CHARS,
    ...Object.fromEntries(Object.entries(own).map(([c, k]) => [c, KIND[k]])),
  };
}
const EMPTY5 = Array(5).fill('.............');

/** Türarten: offen, Schlüssel, Bombe, Auge, Rätsel, großer Schlüssel, Siegel. */
// h: Stahltor, öffnet sich, wenn alle Räume in `main` gelöst sind (Volt-Kraftwerk)
// z: Abkürzung (#88), ein Gitter, das sich von der Rückseite her öffnet (game/rooms.js)
const DOOR_TILES = { o: FO, l: LK, b: CR, e: GT, q: QD, k: BKD, s: SEAL, z: GT, h: KTOR };
import { PAL, mkWorld } from './world.js';
import { addWings } from './wings.js';
import { KITS } from './kits.js';
import { addEpochCaves } from './epochcaves.js';

export const DUN = {
  moss: {
    gw: 3,
    gh: 3,
    st: '1,2',
    pal: 'moss',
    item: 'Moosfeuer',
    boss: 'golem',
    rooms: {
      '1,2': { l: 'torches' },
      '0,2': { e: ['slime', 'slime', 'slime'], clear: 'key', shut: 1, l: 'statues' },
      '2,2': {
        e: ['bat', 'bat'],
        chest: 's20',
        pz: 'plates',
        pzChest: 'shard',
        m: [
          '.............',
          '..B.......B..',
          '.............',
          '....._._.....',
          '......$......',
          '.............',
          '...S.....S...',
          '......%......',
          '.............',
        ],
      },
      // Herzkammer: große Halle, in der Lio Farben trägt (world/halls.js)
      '1,1': { pz: 'halle', span: 2 },
      '2,1': { of: '1,1' },
      '0,1': { e: ['grau'], chest: 's30', shut: 1, l: 'pillars' },
      '0,0': { e: ['grau', 'slime'], chest: 'heart', l: 'statues' },
      // Bomben beim großen Schlüssel: Hier kommt jeder vorbei, der zum Golem will
      '2,0': {
        e: ['grau', 'grau'],
        chest: 'bombs',
        clear: 'bkey',
        shut: 1,
        m: [
          '.............',
          '......$......',
          '..S.......S..',
          '.............',
          '.............',
          '.............',
          '..S.......S..',
          '.............',
          '.............',
        ],
      },
      '1,0': { boss: 'golem', l: 'torches' },
    },
    doors: [
      '1,2>0,2:o',
      '1,2>2,2:o',
      '1,2>1,1:l',
      '1,1>2,1:o',
      '1,1>0,1:o',
      '0,1>0,0:b',
      '2,1>2,0:o',
      '1,1>1,0:k',
    ],
  },
  dune: {
    gw: 3,
    gh: 3,
    st: '1,2',
    pal: 'dune',
    item: 'Sandfeuer',
    boss: 'wyrm',
    rooms: {
      '1,2': { l: 'torches' },
      '0,2': { e: ['knight', 'knight'], clear: 'key', shut: 1, l: 'statues' },
      '2,2': { e: ['archer', 'slime', 'slime'], chest: 's20', l: 'pillars' },
      '1,1': { e: ['bat', 'bat', 'bat'], l: 'water' },
      '2,1': { e: ['knight', 'archer'], chest: 'fins', shut: 1, l: 'pillars' },
      '0,1': { e: ['scorp', 'scorp'], chest: 'bkey', l: 'statues' },
      // Schiebe-Rätsel: im Dünengewölbe hat Lio noch kein Fernwerkzeug
      '0,0': {
        chest: 'ore',
        pz: 'plates',
        pzChest: 'hp',
        m: [
          '.............',
          '..S.......S..',
          '.............',
          '...B.....B...',
          '.............',
          '....._._.....',
          '....$...%....',
          '.............',
          '.............',
        ],
      },
      '1,0': { boss: 'wyrm', l: 'empty' },
    },
    doors: [
      '1,2>0,2:o',
      '1,2>2,2:o',
      '1,2>1,1:l',
      '2,2>2,1:o',
      '2,1>1,1:o',
      '1,1>0,1:b',
      '0,1>0,0:o',
      '1,1>1,0:k',
    ],
  },
  tide: {
    gw: 3,
    gh: 3,
    st: '1,2',
    pal: 'tide',
    item: 'Gezeitenfeuer',
    boss: 'hydra',
    rooms: {
      '1,2': { l: 'pool' },
      '0,2': { e: ['bat', 'bat', 'slime'], chest: 'key', l: 'pillars' },
      '2,2': { e: ['archer', 'archer'], clear: 'key', shut: 1, l: 'water' },
      '1,1': { e: ['knight', 'knight'], l: 'pillarsT', shut: 1, eye: 1 },
      '0,1': { e: ['archer', 'bat', 'slime'], chest: 'bow', l: 'statues' },
      '2,1': { e: ['knight', 'slime', 'bat'], chest: 'heart', l: 'pillars' },
      // Kristalle für den Glutbogen aus diesem Schrein (die Laterne gibt es erst viel später)
      '2,0': {
        e: ['bat', 'bat'],
        chest: 'shard',
        pz: 'crystal',
        pzNeed: 'bow|boomerang|hook',
        pzChest: 'hp',
        m: [
          '.............',
          '..C.......C..',
          '.............',
          '...S.....S...',
          '.....$.%.....',
          '...S.....S...',
          '.............',
          '.............',
          '.............',
        ],
      },
      '1,0': { boss: 'hydra', l: 'empty' },
    },
    doors: [
      '1,2>0,2:o',
      '1,2>2,2:o',
      '1,2>1,1:l',
      '1,1>0,1:l',
      '1,1>2,1:e',
      '2,1>2,0:o',
      '1,1>1,0:e',
    ],
  },
  ash: {
    gw: 3,
    gh: 4,
    st: '1,3',
    pal: 'ash',
    item: '',
    boss: 'dimmer',
    rooms: {
      '1,3': { l: 'torches' },
      '0,3': { e: ['knight', 'knight', 'archer'], clear: 'key', shut: 1, l: 'pillars' },
      '2,3': { e: ['bat', 'bat', 'bat', 'bat'], l: 'statues', chest: 's50' },
      '1,2': { e: ['knight', 'archer', 'archer'], l: 'water', shut: 1 },
      '0,2': { e: ['scorp', 'scorp', 'bat'], chest: 'key', l: 'pool' },
      '2,2': { e: ['knight', 'knight'], l: 'pillarsT', eye: 1 },
      '2,1': { e: ['archer', 'archer', 'slime'], chest: 'heart', l: 'torches' },
      '1,1': { e: ['knight', 'knight', 'bat', 'bat'], shut: 1, l: 'pillars' },
      '0,1': {
        e: ['knight'],
        pz: 'plates',
        pzChest: 'hp',
        m: [
          '.............',
          '.S.........S.',
          '...B..._.....',
          '.............',
          '..._..B..B...',
          '.............',
          '.......%..._.',
          '.S.........S.',
          '.............',
        ],
      },
      '1,0': { boss: 'dimmer', l: 'torches' },
    },
    doors: [
      '1,3>0,3:o',
      '1,3>2,3:o',
      '1,3>1,2:l',
      '1,2>0,2:b',
      '1,2>2,2:o',
      '2,2>2,1:e',
      '2,1>1,1:o',
      '1,1>0,1:o',
      '1,1>1,0:s',
    ],
  },

  // ---------- Kapitel 2 ----------
  frost: {
    gw: 3,
    gh: 3,
    st: '1,2',
    pal: 'frost',
    item: 'Linse',
    boss: 'frostgolem',
    rooms: {
      '1,2': { l: 'torches' },
      '0,2': { e: ['slime', 'slime', 'slime', 'bat'], clear: 'key', shut: 1, l: 'statues' },
      '2,2': { e: ['knight', 'archer'], chest: 'hook', shut: 1, l: 'pillars' },
      '1,1': {
        e: ['bat', 'bat'],
        m: [
          '........OOO..',
          '........OOO..',
          '........OOO.P',
          '........OOO..',
          '........OOO..',
          '........OOO..',
          '......P.OOO..',
          '........OOO..',
          '........OOO..',
        ],
      },
      '0,1': {
        e: ['slime', 'slime'],
        pz: 'plates',
        m: [
          '.............',
          '.............',
          '..B.....B....',
          '.............',
          '...._...._...',
          '.............',
          '.S.........S.',
          '.............',
          '.............',
        ],
      },
      '0,0': { e: ['knight', 'knight'], chest: 'bkey', l: 'statues' },
      '2,1': {
        e: ['archer', 'bat'],
        chest: 'ore',
        pz: 'crystal',
        pzNeed: 'hook|boomerang|bow',
        m: [
          '..P..........',
          '.....C.......',
          'OOOOOOOOOOOOO',
          'OOOOOOOOOOOOO',
          '.............',
          '..P..........',
          '.............',
          '......$......',
          '.............',
        ],
      },
      '2,0': { e: ['knight', 'slime', 'slime'], chest: 'hp', l: 'pillars' },
      '1,0': { boss: 'frostgolem', l: 'torches' },
    },
    doors: [
      '1,2>0,2:o',
      '1,2>2,2:o',
      '1,2>1,1:l',
      '1,1>0,1:o',
      '1,1>2,1:o:hook',
      '0,1>0,0:q',
      '2,1>2,0:q',
      '1,1>1,0:k',
    ],
  },
  bog: {
    gw: 3,
    gh: 3,
    st: '1,2',
    pal: 'bog',
    item: 'Linse',
    boss: 'moorhydra',
    rooms: {
      '1,2': { l: 'torches' },
      '0,2': { e: ['wisp', 'slime', 'slime'], chest: 'lantern', dark: 1, shut: 1, l: 'pillars' },
      '2,2': {
        e: ['scorp', 'scorp'],
        chest: 'key',
        m: [
          '.....DDD.....',
          '.............',
          '.............',
          '...S.....S...',
          '......$......',
          '...S.....S...',
          '.............',
          '.............',
          '.............',
        ],
      },
      '1,1': { e: ['slime', 'slime', 'wisp'], l: 'pool' },
      '0,1': {
        e: ['bat', 'bat'],
        dark: 1,
        pz: 'torches',
        pzNeed: 'lantern',
        pzChest: 'hp',
        m: [
          't...........t',
          '.............',
          '.............',
          '.....S.S.....',
          '......%......',
          '.....S.S.....',
          '.............',
          '.............',
          't...........t',
        ],
      },
      '0,0': { e: ['knight', 'wisp'], chest: 'bkey', dark: 1, l: 'statues' },
      '2,1': { e: ['wisp', 'wisp', 'scorp'], chest: 'shard', dark: 1, l: 'pillars' },
      '2,0': { e: ['knight', 'knight'], chest: 's50', l: 'water' },
      '1,0': { boss: 'moorhydra', l: 'empty', dark: 1 },
    },
    doors: [
      '1,2>0,2:o',
      '1,2>2,2:o',
      '1,2>1,1:o',
      '2,2>2,1:o:lantern',
      '1,1>0,1:o',
      '0,1>0,0:q',
      '2,1>2,0:l',
      '1,1>1,0:k',
    ],
  },
  ruin: {
    gw: 3,
    gh: 3,
    st: '1,2',
    pal: 'ruin',
    item: 'Linse',
    boss: 'rustking',
    rooms: {
      '1,2': { l: 'torches' },
      '0,2': { e: ['knight', 'knight', 'archer'], chest: 'glove', shut: 1, l: 'pillars' },
      '2,2': {
        e: ['wisp', 'archer'],
        clear: 'key',
        shut: 1,
        m: [
          '.....RRR.....',
          '.............',
          '.R.........R.',
          '.............',
          '.............',
          '.............',
          '.R.........R.',
          '.............',
          '.............',
        ],
      },
      '1,1': { e: ['knight', 'wisp', 'wisp'], l: 'statues' },
      '0,1': {
        e: ['archer'],
        pz: 'plates',
        pzChest: 'shard',
        m: [
          '.............',
          '..B.......B..',
          '.............',
          '.....R.R.....',
          '..._..%.._...',
          '.....R.R.....',
          '.............',
          '..B.......B..',
          '..._......_..',
        ],
      },
      '0,0': { e: ['knight', 'knight'], chest: 'bkey', l: 'torches' },
      '2,1': { e: ['warden'], clear: 'key', shut: 1, l: 'pillars' },
      '1,0': {
        boss: 'rustking',
        m: [
          '.............',
          '..R.......R..',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
          '..R.......R..',
          '.............',
        ],
      },
    },
    doors: [
      '1,2>0,2:o',
      '1,2>2,2:o',
      '1,2>1,1:l',
      '2,2>2,1:o:glove',
      '1,1>0,1:o',
      '0,1>0,0:q',
      '1,1>1,0:k',
    ],
  },
  sky: {
    gw: 3,
    gh: 3,
    st: '1,2',
    pal: 'sky',
    item: 'Linse',
    boss: 'stormwyrm',
    rooms: {
      '1,2': {
        m: [
          '...P.........',
          '.............',
          'OOOOOOOOOOOOO',
          'OOOOOOOOOOOOO',
          '.............',
          '.........P...',
          '.............',
          '.............',
          '.............',
        ],
      },
      '2,2': { e: ['archer', 'archer', 'wisp'], chest: 'boomerang', shut: 1, l: 'statues' },
      '0,2': {
        e: ['wisp'],
        pz: 'crystal',
        pzNeed: 'boomerang|bow|hook',
        m: [
          '.............',
          '.OOO.........',
          '.OCO.........',
          '.OOO.........',
          '.............',
          '.............',
          '.............',
          '.............',
          '.............',
        ],
      },
      '0,1': { e: ['knight', 'wisp', 'wisp'], chest: 'hp', l: 'pillars' },
      '1,1': { e: ['archer', 'bat', 'bat', 'wisp'], chest: 'key', l: 'torches' },
      '2,1': { e: ['warden'], chest: 'bkey', shut: 1, l: 'statues' },
      '1,0': { boss: 'stormwyrm', l: 'empty' },
    },
    doors: ['1,2>0,2:o', '1,2>2,2:o', '1,2>1,1:o:hook', '0,2>0,1:q', '1,1>2,1:l', '1,1>1,0:k'],
  },
  // ---------- Höhlen (ein Raum, kein Boss) ----------
  c_ice: {
    gw: 1,
    gh: 1,
    st: '0,0',
    pal: 'cave',
    cave: 1,
    rooms: {
      '0,0': {
        pz: 'plates',
        pzChest: 'hp',
        m: [
          '.............',
          '..S...%...S..',
          '....B...B....',
          '.............',
          '..._.........',
          '.............',
          '.....B..._...',
          '...._........',
          '.............',
        ],
      },
    },
    doors: [],
  },
  c_bog: {
    gw: 1,
    gh: 1,
    st: '0,0',
    pal: 'cave',
    cave: 1,
    rooms: {
      '0,0': {
        e: ['bat', 'bat'],
        dark: 1,
        pz: 'torches',
        pzNeed: 'lantern',
        pzChest: 'hp',
        m: [
          't...........t',
          '.............',
          '.............',
          '.............',
          '......%......',
          '.............',
          '.............',
          '.............',
          't...........t',
        ],
      },
    },
    doors: [],
  },
  c_ruin: {
    gw: 1,
    gh: 1,
    st: '0,0',
    pal: 'cave',
    cave: 1,
    rooms: {
      '0,0': {
        pz: 'crystal',
        pzNeed: 'boomerang|bow|hook',
        pzChest: 'hp',
        m: [
          '.............',
          '..OOO...OOO..',
          '..OCO...OCO..',
          '..OOO...OOO..',
          '.............',
          '......%......',
          '.............',
          '.............',
          '.............',
        ],
      },
    },
    doors: [],
  },
  c_sand: {
    gw: 1,
    gh: 1,
    st: '0,0',
    pal: 'cave',
    cave: 1,
    rooms: {
      '0,0': {
        e: ['scorp'],
        pz: 'plates',
        pzChest: 'shard',
        chest: 's30',
        m: [
          '......$......',
          '.............',
          'OOOOOOOOOOOOO',
          '.............',
          '...B..B..B...',
          '.............',
          '..._.....%...',
          '.........._..',
          '.............',
        ],
      },
    },
    doors: [],
  },
  c_lake: {
    gw: 1,
    gh: 1,
    st: '0,0',
    pal: 'cave',
    cave: 1,
    rooms: {
      '0,0': {
        e: ['bat'],
        chest: 'hp',
        m: [
          '......$......',
          '.P...........',
          '.............',
          'OOOOOOOOOOOOO',
          'OOOOOOOOOOOOO',
          'OOOOOOOOOOOOO',
          '.............',
          '..........P..',
          '.............',
        ],
      },
    },
    doors: [],
  },
};

/** Leere Raumkarte, nur mit dem Platz der Rätseltruhe (Spalte, Zeile). */
const CHEST_AT = (x, y) =>
  Array.from({ length: 9 }, (_, b) =>
    b === y ? '.'.repeat(x) + '%' + '.'.repeat(12 - x) : '.............',
  );

/** Epoche Steinzeit: die Mammuthöhle (Eingang in der Steinzeit-Oberwelt). */
/**
 * Bärenhöhle (Zeitwerkzeug „Glutfackel“): Die Fackel brennt nur eine Strecke weit; Feuerstellen und entzündete
 * Schalen frischen sie auf, Zugluft löscht sie, Eis schmilzt. Ein Weg nach Westen, Raum für Raum.
 */
DUN.mammoth = {
  gw: 5,
  gh: 3,
  st: '3,1',
  pal: 'mammoth',
  item: 'Urfeuer',
  boss: 'mammoth',
  epoch: 'stone',
  kit: 'fire',
  rooms: {
    '3,1': {
      pz: 'fire',
      pzNeed: 'fire',
      m: [
        '.............',
        '.f.......k...',
        '.............',
        '.............',
        '.............',
        '.............',
        '.............',
        '.............',
        '.............',
      ],
    },
    '3,0': { e: ['wolf', 'wolf'], clear: 'ore', shut: 1, l: 'statues' },
    '2,1': {
      e: ['bat'],
      pz: 'fire',
      pzNeed: 'fire',
      pzChest: 'shard',
      m: [
        '.............',
        '.k....k....f.',
        '.............',
        '.............',
        '.............',
        '.............',
        '.............',
        '.k....k....k.',
        '%............',
      ],
    },
    '2,0': { e: ['wolf', 'bat', 'wolf'], l: 'pool' },
    '1,0': {
      pz: 'fire',
      pzNeed: 'fire',
      pzChest: 's50',
      m: [
        '.....#.......',
        '..k..#....k..',
        '.zz..#.......',
        '.zz..#.....f.',
        '...z.e.......',
        '.zz..#.......',
        '.zz..#.......',
        '..k..#.....k.',
        '%....#.......',
      ],
    },
    '0,0': { e: ['wolf', 'bat', 'wolf'], chest: 's30', shut: 1, l: 'statues' },
    // Eishöhle: große Halle, die unter dem Feuer schmilzt (world/halls.js)
    '0,2': { pz: 'halle', pzNeed: 'fire', pzChest: 's50', span: 2, m: CHEST_AT(2, 4) },
    '1,2': { of: '0,2' },
    '1,1': {
      wake: ['bat', 'bat'],
      pz: 'fire',
      pzNeed: 'fire',
      pzChest: 'ore',
      m: [
        '.............',
        '.f.#######.k.',
        '...#..#..#...',
        '...#.....#...',
        '...e..k..e...',
        '...#.....#...',
        '...#######...',
        '.k....z....k.',
        '......z.....%',
      ],
    },
    '4,1': { chest: 'hp', e: ['saber', 'bat'], l: 'pillars' },
    // Vier Feuerstellen: Wer den Bären mit Feuer treffen will, muss in ihrer Nähe bleiben
    '0,1': {
      boss: 'mammoth',
      m: ['.............', '.f.........f.', ...EMPTY5, '.f.........f.', '.............'],
    },
  },
  doors: [
    '3,1>3,0:o',
    '3,1>2,1:q',
    '3,1>4,1:b',
    '2,1>2,0:q',
    '2,0>1,0:o',
    '1,0>0,0:q',
    '1,0>1,1:q',
    '1,1>1,2:q',
    '0,2>1,2:o',
    '0,2>0,1:q',
    '2,1>1,1:z',
  ],
};

/** Epoche Antike: der Tempelberg mit dem Bronzekoloss (Eingang hinter dem Bronzetor). */
// Die Truhe ($) steht in einer Nische, nicht auf der Kreuzung: dort versperrte sie den einzigen Weg.
const MAZE_A = [
  '.....#.#.....',
  '.###.#.#.###.',
  '.#.....#...#.',
  '.#.###.###.#.',
  '.............',
  '.#.###.###.#.',
  '.#...#.#.$.#.',
  '.###.#.#.###.',
  '.....#.#.....',
];
const MAZE_B = [
  '..#.......#..',
  '..#.##.##.#..',
  '..#.#...#.#..',
  '.##.#.#.#.##.',
  '.............',
  '.##.#.#.#.##.',
  '..#.#...#.#..',
  '..#.##.##.#..',
  '..#.......#..',
];
/**
 * Tempelberg (Zeitwerkzeug „Bronzespiegel“): Lio lenkt Sonnenstrahlen auf Scheiben und dreht Spiegel. Drei
 * Sonnenräume (`main`) öffnen das Tor zum Koloss; die Halle in der Mitte verbindet sie.
 */
DUN.labyr = {
  gw: 3,
  gh: 5,
  st: '1,3',
  pal: 'labyr',
  item: 'Orakelflamme',
  boss: 'taurox',
  epoch: 'anti',
  kit: 'beam',
  main: ['0,2', '2,3', '2,1', '0,4'],
  rooms: {
    '1,3': {
      pz: 'beam',
      pzNeed: 'beam',
      m: [
        '.........T...',
        '.............',
        '.>...........',
        '.............',
        '.............',
        '.............',
        '.............',
        '.............',
        '.............',
      ],
    },
    '0,3': { e: ['hoplit', 'boar'], clear: 'ore', shut: 1, l: 'statues' },
    // Tempelsaal: Die Wände folgen dem Sonnenstand (world/halls.js)
    '0,4': { pz: 'halle', pzNeed: 'beam', pzChest: 's50', span: 2, m: CHEST_AT(2, 0) },
    '1,4': { of: '0,4' },
    '2,4': { e: ['hoplit', 'hoplit'], chest: 's30', l: 'pillars' },
    '1,2': { e: ['boar', 'hoplit', 'bat'], m: MAZE_B },
    '0,2': {
      pz: 'beam',
      pzNeed: 'beam',
      pzChest: 's50',
      par: 6,
      m: [
        '.#.#.....#.#.',
        '.............',
        '...T.....T...',
        '.../#...#\\...',
        '.............',
        '##G.\\.../.G##',
        '.............',
        '.#.........#.',
        '%...T^..T....',
      ],
    },
    '2,2': { e: ['hoplit', 'slime', 'bat'], m: MAZE_A },
    '2,3': {
      e: ['bat'],
      pz: 'beam',
      pzNeed: 'beam',
      pzChest: 'shard',
      par: 8,
      m: [
        '.#.T.....T.#v',
        '.............',
        '.GG.......GG.',
        '.T...#.#...T.',
        '.....\\./.....',
        '..#.......#..',
        '.............',
        '.............',
        '%....\\./....<',
      ],
    },
    '2,1': {
      pz: 'beam',
      pzNeed: 'beam',
      pzChest: 'ore',
      par: 10,
      wake: ['bat', 'bat'],
      m: [
        '>....G.G....v',
        '#..\\...../..#',
        '\\.........../',
        '...\\...../...',
        '.............',
        '...T.....T...',
        '...../.\\.....',
        '....T#.#T....',
        '%............',
      ],
    },
    '0,1': { e: ['hoplit', 'bat', 'hoplit'], chest: 'hp', l: 'statues' },
    '1,1': { chest: 'shard', l: 'pillars', quiet: 1 },
    // Zwei Lichtschächte: im Strahl stehen und auf den Koloss zielen
    '0,0': {
      boss: 'taurox',
      m: ['...v.....v...', ...EMPTY5, '.............', '.............', '.............'],
    },
  },
  doors: [
    '1,3>0,3:o',
    '1,3>1,2:q',
    '0,3>0,4:o',
    '1,4>2,4:q',
    '2,4>2,3:o',
    '1,2>0,2:o',
    '1,2>2,2:o',
    '2,2>2,3:o',
    '2,2>2,1:o',
    '0,2>0,1:q',
    '0,1>1,1:o',
    '0,1>0,0:h',
    '1,2>1,1:z',
  ],
};

/** Epoche Seefahrt: die Nebelgrotte mit Vargas Flaggschiff und dem Schattenkraken (hinter dem Schlagbaum). */
const POOLS = [
  '.............',
  '.~~~~...~~~~.',
  '.~~~~...~~~~.',
  '.............',
  '......$......',
  '.............',
  '.~~~~...~~~~.',
  '.~~~~...~~~~.',
  '.............',
];
const HALL_EAST = [
  '.............',
  '.............',
  '.............',
  '.............',
  '..%..........',
  '.............',
  '.............',
  '.............',
  '.............',
];
/**
 * Nebelgrotte (Zeitwerkzeug „Sturmhorn“): Ein Stoß treibt alle Laternenboote zugleich, bis sie anstoßen. Liegt an
 * jedem Steg eines, geht es weiter. Eine lange Fahrt nach Osten.
 */
DUN.nebel = {
  gw: 5,
  gh: 3,
  st: '2,1',
  pal: 'nebel',
  item: 'Sturmlaterne',
  boss: 'kraken',
  epoch: 'sea',
  kit: 'horn',
  rooms: {
    '2,1': {
      pz: 'horn',
      pzNeed: 'horn',
      m: [
        '.............',
        '..LwwwwwwwD..',
        '..wwwwwwwww..',
        '..wwwwwwwww..',
        '.............',
        '.............',
        '.............',
        '.............',
        '.............',
      ],
    },
    '1,1': { e: ['crab', 'mist', 'pirate'], clear: 'ore', shut: 1, m: POOLS },
    '2,0': {
      e: ['crab'],
      pz: 'horn',
      pzNeed: 'horn',
      pzChest: 's50',
      par: 5,
      m: [
        '.............',
        '..wwwwwwwww..',
        '..wDoowwwoD..',
        '..owLwwooww..',
        '..wwwLwwLww..',
        '..wwwowwwow..',
        '..wwww@wwww..',
        '..wDwwwwwww..',
        '%............',
      ],
    },
    '1,0': { e: ['mist', 'crab', 'mist'], chest: 's30', shut: 1, l: 'statues' },
    '3,0': {
      e: ['pirate'],
      pz: 'horn',
      pzNeed: 'horn',
      pzChest: 'ore',
      par: 8,
      m: [
        '.............',
        '..wwwowwwww..',
        '..wwwwwwwDw..',
        '..wwwwLwwow..',
        '..woowowDow..',
        '..wwowwLwww..',
        '..wowoLwoww..',
        '..wDww@wwww..',
        '%............',
      ],
    },
    '4,0': { chest: 'hp', e: ['mist', 'mist'], l: 'pillars' },
    '3,1': {
      pz: 'horn',
      pzNeed: 'horn',
      pzChest: 'shard',
      par: 11,
      wake: ['crab', 'crab'],
      m: [
        '.............',
        '..wwowwwoLw..',
        '..wwww@wwww..',
        '..owLwowDwD..',
        '..wwwwwwoww..',
        '..wwwwwowww..',
        '..wDowwwwow..',
        '..wwooLwwww..',
        '%............',
      ],
    },
    '0,1': { chest: 'shard', l: 'pool', quiet: 1 },
    // Flutkammer: zwei Felder des Rasters, ein Raum (world/tide.js, game/tide.js)
    '3,2': { e: ['crab', 'mist', 'crab'], span: 2 },
    '4,2': { of: '3,2', pz: 'tide', pzNeed: 'horn', pzChest: 's50', m: HALL_EAST },
    '4,1': { boss: 'kraken', l: 'empty' },
  },
  doors: [
    '2,1>1,1:o',
    '1,1>0,1:b',
    '2,1>2,0:q',
    '2,0>1,0:q',
    '2,0>3,0:q',
    '3,0>4,0:b',
    '3,0>3,1:q',
    '3,1>3,2:q',
    '3,2>4,2:o',
    '4,2>4,1:q',
    '2,1>3,1:z',
  ],
};

// Zeche (Industrie): Stollen mit Schächten und Loren-Gleisen
const SHAFTS = [
  '.............',
  '.OO..S.S..OO.',
  '.OO.......OO.',
  '.............',
  '......$......',
  '.............',
  '.OO.......OO.',
  '.OO..S.S..OO.',
  '.............',
];
/**
 * Zeche von Rußheim (Zeitwerkzeug „Dampfstoß“): Vom Kesselhaus in der Mitte gehen die Öfen ab. Brennen alle
 * drei (`main`), drückt der Dampf das Stahltor zum Automaten auf. Bandrätsel prüft `tests/unit/band.test.js`.
 */
DUN.mine = {
  gw: 3,
  gh: 4,
  st: '1,2',
  pal: 'mine',
  item: 'Glutherz',
  boss: 'automaton',
  epoch: 'steam',
  band: 1,
  main: ['0,1', '2,1', '2,2', '0,3'],
  rooms: {
    // Eingang: eine Lore, ein Band, ein Ofen
    '1,2': {
      pz: 'band',
      pzNeed: 'jet',
      m: [
        '.............',
        '.........#...',
        '.K.>>>>>>F#..',
        '.........#...',
        '.............',
        '.............',
        '.............',
        '.............',
        '.............',
      ],
    },
    '0,2': { e: ['kessel', 'rat'], clear: 'ore', shut: 1, m: SHAFTS },
    // Presswerk (world/halls.js)
    '0,3': { pz: 'halle', pzNeed: 'jet', pzChest: 's50', span: 2, m: CHEST_AT(2, 0) },
    '1,3': { of: '0,3' },
    '2,3': { e: ['kessel', 'bot'], chest: 's30', l: 'pillars' },
    // Kesselhaus: ein Bandkarussell mit zwei Stampfern
    '1,1': {
      e: ['kessel', 'rat'],
      m: [
        '.............',
        '.............',
        '..>>>>H>>>v..',
        '..^.......v..',
        '..^.......v..',
        '..^.......v..',
        '..^<<<H<<<<..',
        '.............',
        '.............',
      ],
    },
    // Ofen 1: Das Band läuft falsch herum
    '0,1': {
      pz: 'band',
      pzNeed: 'jet',
      pzChest: 's50',
      m: [
        '...........#.',
        '.O22222222F#.',
        '...........#.',
        '.............',
        '.............',
        '.........K...',
        '.............',
        '...........r.',
        '%............',
      ],
    },
    // Ofen 2: eine Weiche, zwei Öfen
    '2,1': {
      e: ['rat'],
      pz: 'band',
      pzNeed: 'jet',
      pzChest: 'ore',
      m: [
        '........#F#..',
        '........#7#..',
        '.........7..b',
        '....K....7#..',
        '..>>>>>>>7...',
        '....K....7...',
        '.........7...',
        '........#7#..',
        '%.......#F#..',
      ],
    },
    // Ofen 3: beide Räder
    '2,2': {
      pz: 'band',
      pzNeed: 'jet',
      pzChest: 'shard',
      m: [
        '........#F#..',
        '.K...K..#7#..',
        '.........7...',
        '.........7...',
        '.O22222227...',
        '.........7...',
        '.........7...',
        '........#7#..',
        '%r...Ob.#F#..',
      ],
    },
    // Lohn hinter Ofen 1: zwei Bänder, vier Stampfer
    '0,0': {
      e: ['bat', 'bat', 'bot'],
      chest: 'hp',
      m: [
        '......$......',
        '.............',
        '.>>H>>>>>H>v.',
        '...........v.',
        '.v<H<<<<<H<<.',
        '.v...........',
        '.>>>>>>......',
        '.............',
        '.............',
      ],
    },
    '2,0': { e: ['kessel', 'rat', 'bat'], chest: 's30', shut: 1, m: SHAFTS },
    // Zwei Bänder tragen Lio zum Automaten hin; die Räder drehen sie um
    '1,0': {
      boss: 'automaton',
      m: [
        'r...........r',
        '.............',
        '..K.......K..',
        '.............',
        '1111.....2222',
        '.............',
        '..K.......K..',
        '.............',
        '.............',
      ],
    },
  },
  doors: [
    '0,2>0,3:o',
    '1,3>2,3:q',
    '2,3>2,2:o',
    '1,2>0,2:o',
    '1,2>1,1:q',
    '1,1>0,1:o',
    '1,1>2,1:o',
    '0,1>0,0:q',
    '2,1>2,0:b',
    '2,1>2,2:q',
    '1,2>2,2:z',
    '1,1>1,0:h',
  ],
};

// Kraftwerk (Zwanziger): Hallen mit Spulen und Kabelschächten
const COILS = [
  '.............',
  '.S.S.....S.S.',
  '.............',
  '.S.S.....S.S.',
  '......$......',
  '.S.S.....S.S.',
  '.............',
  '.S.S.....S.S.',
  '.............',
];
const CABLES = [
  '.............',
  '.OOOO...OOOO.',
  '.............',
  '.............',
  '.............',
  '.............',
  '.............',
  '.OOOO...OOOO.',
  '.............',
];
/**
 * Volt-Kraftwerk (Zeitwerkzeug-Probe): ein Ring um den Dynamo. Statt Schlüsseln halten drei
 * Hauptleitungen (`main`) das Stahltor im Startraum. Der Magnet liegt im Westflügel; jedes Stromrätsel ist
 * in `tests/unit/strom.test.js` mit einem Löser geprüft.
 */
DUN.plant = {
  gw: 3,
  gh: 4,
  st: '1,2',
  pal: 'plant',
  item: 'Funkenflamme',
  boss: 'dynamo',
  epoch: 'elec',
  strom: 1,
  main: ['2,2', '2,0', '0,0', '0,3'],
  rooms: {
    // Start: ein einziger Zug schließt die Lücke
    '1,2': {
      pz: 'strom',
      pzNeed: 'magnet',
      m: [
        '.............',
        '.Q===u===E...',
        '.............',
        '.....I.......',
        '.............',
        '.............',
        '.............',
        '.............',
        '.............',
      ],
    },
    '0,2': { e: ['dusk', 'spark'], clear: 'ore', shut: 1, l: 'empty' },
    // Generatorhalle (world/halls.js)
    '0,3': { pz: 'halle', pzNeed: 'magnet', pzChest: 's50', span: 2, m: CHEST_AT(8, 0) },
    '1,3': { of: '0,3' },
    '2,3': { e: ['dusk', 'dusk'], chest: 's30', l: 'empty' },
    // Leitung 1: Eisen, das den Lichtbogen speist, muss weg
    '2,2': {
      e: ['rat'],
      pz: 'strom',
      pzNeed: 'magnet',
      pzChest: 'shard',
      m: [
        '.............',
        '.E===u=......',
        '......=...I..',
        '######x###A##',
        '......=...=..',
        '......=...=..',
        '.Q=====I===..',
        '.............',
        '%............',
      ],
    },
    '2,1': { e: ['bot', 'spark', 'spark'], m: CABLES },
    // Leitung 2: Eddas Lampe geht aus, das Relais an
    '2,0': {
      e: ['spark'],
      pz: 'strom',
      pzNeed: 'magnet',
      pzChest: 's50',
      m: [
        '....#........',
        '.E==u=#.===N.',
        '.....=..=....',
        'OOOO#x##x.OOO',
        '.....=..=....',
        '.....=..=....',
        '.Q====..=....',
        '..I..=I==....',
        '%............',
      ],
    },
    '1,0': { chest: 'hp', e: ['dusk', 'spark'], l: 'pillars' },
    // Leitung 3: erst die Lampe vom Netz, dann das Relais dran
    '0,0': {
      pz: 'strom',
      pzNeed: 'magnet',
      pzChest: 'ore',
      m: [
        '.............',
        'N=I==.#.==u=E',
        '....=...=....',
        '##A#x###x#A##',
        '..=.=...=.=..',
        '..===...===..',
        '....=...=....',
        '.Q==I===I....',
        '.%#..........',
      ],
    },
    '0,1': { e: ['bot', 'rat', 'spark'], chest: 's30', shut: 1, m: COILS },
    // Vier Eisenblöcke als Geschosse gegen den Dynamo
    '1,1': {
      boss: 'dynamo',
      m: [
        '.............',
        '.............',
        '..I.......I..',
        '.............',
        '.............',
        '.............',
        '..I.......I..',
        '.............',
        '.............',
      ],
    },
  },
  doors: [
    '0,2>0,3:o',
    '1,3>2,3:q',
    '2,3>2,2:o',
    '1,2>0,2:o',
    '1,2>2,2:q',
    '1,2>1,1:h',
    '2,2>2,1:q',
    '2,1>2,0:o',
    '2,0>1,0:q',
    '1,0>0,0:o',
    '0,0>0,1:q',
    '0,2>0,1:z',
  ],
};

// Fernsehturm (Moderne): Serverräume und Aufzugsschächte
const SERVERS = [
  '.............',
  '.SS..SS.SS...',
  '.............',
  '.SS..SS.SS...',
  '......$......',
  '...SS.SS..SS.',
  '.............',
  '...SS.SS..SS.',
  '.............',
];
const SHAFT2 = [
  '.............',
  '..OO.....OO..',
  '..OO.....OO..',
  '.............',
  '......$......',
  '.............',
  '..OO.....OO..',
  '..OO.....OO..',
  '.............',
];
/**
 * Fernsehturm (Zeitwerkzeug „Hologramm“): Das Abbild hält Druckplatten und tauscht mit Lio den Platz. Feuerwände
 * (A–C) stehen, solange niemand ihre Platte (a–c) drückt; alle Terminale (m) öffnen den Weg nach oben.
 */
DUN.tv = {
  gw: 2,
  gh: 6,
  st: '0,4',
  pal: 'tv',
  item: 'Neonflamme',
  boss: 'glitch',
  epoch: 'city',
  kit: 'holo',
  main: ['0,3', '0,1', '0,0', '0,5'],
  rooms: {
    '0,4': {
      pz: 'holo',
      pzNeed: 'holo',
      m: [
        '.m.#.........',
        '...A....a....',
        '####.........',
        '.............',
        '.............',
        '.............',
        '.............',
        '.............',
        '.............',
      ],
    },
    '1,4': { e: ['drone', 'echo'], clear: 'ore', shut: 1, m: SERVERS },
    // Sendesaal (world/halls.js)
    '0,5': { pz: 'halle', pzNeed: 'holo', pzChest: 's50', span: 2, m: CHEST_AT(3, 2) },
    '1,5': { of: '0,5' },
    '0,3': {
      pz: 'holo',
      pzNeed: 'holo',
      pzChest: 's50',
      par: 4,
      m: [
        '...#.....#.bm',
        '...C.m..a#...',
        '########C#A##',
        '...#.a...C...',
        '.m.#.....#...',
        '...#.....#...',
        '...#.....#...',
        '...B.c...#...',
        '%..#.....C...',
      ],
    },
    '1,3': { e: ['bot', 'rat', 'drone'], chest: 's30', shut: 1, m: SERVERS },
    '1,2': { chest: 'hp', e: ['drone', 'echo'], l: 'pillars' },
    '0,2': { e: ['echo', 'drone', 'drone'], m: SHAFT2 },
    '0,1': {
      pz: 'holo',
      pzNeed: 'holo',
      pzChest: 'ore',
      par: 8,
      m: [
        '...#...m.#c..',
        '...#.....#...',
        '..m#.....Cm..',
        '#B###B#####B#',
        '...#.....#...',
        '...#bc...#...',
        '...#.....#...',
        '...#.....A...',
        '%..A....a#...',
      ],
    },
    '0,0': {
      pz: 'holo',
      pzNeed: 'holo',
      pzChest: 'shard',
      par: 9,
      wake: ['drone'],
      m: [
        '.m.#.....C...',
        '...A.....#m..',
        '#B##B#####C##',
        '...#.....#...',
        '...#m....B...',
        '...#.....#...',
        'c..#..b..#...',
        '...C.c...#..a',
        '...#.....#..%',
      ],
    },
    '1,0': { boss: 'glitch', l: 'empty' },
  },
  doors: [
    '0,4>0,5:o',
    '0,4>1,4:o',
    '0,4>0,3:q',
    '0,3>1,3:q',
    '1,3>1,2:b',
    '0,3>0,2:q',
    '0,2>0,1:o',
    '0,1>0,0:q',
    '0,0>1,0:h',
    '1,4>1,3:z',
  ],
};

// Sternenreaktor (Zukunft): Gravitationskammern mit Energieschächten
const RINGS = [
  '.............',
  '.OOO.....OOO.',
  '.O.........O.',
  '.............',
  '.............',
  '.............',
  '.O.........O.',
  '.OOO.....OOO.',
  '.............',
];
/**
 * Sternenreaktor (Zeitwerkzeug „Schwebegurt“): Lio schwebt geradeaus über den Abgrund, bis ihn etwas aufhält.
 * Drei Kammern voller Energiezellen (`main`) öffnen das Tor zum Kern.
 */
DUN.reactor = {
  gw: 4,
  gh: 4,
  st: '3,2',
  pal: 'reactor',
  item: 'Sternenflamme',
  boss: 'umbra',
  epoch: 'space',
  kit: 'grav',
  main: ['3,1', '2,0', '1,2', '2,3'],
  rooms: {
    '3,2': {
      pz: 'grav',
      pzNeed: 'grav',
      m: [
        '.............',
        '.............',
        '........OOOOO',
        '........OO...',
        '........OO.*.',
        '........OO...',
        '........OOOOO',
        '.............',
        '.............',
      ],
    },
    '2,2': { e: ['shard', 'spark'], clear: 'ore', shut: 1, l: 'pillars' },
    // Reaktorkammer (world/halls.js)
    '2,3': { pz: 'halle', pzNeed: 'grav', pzChest: 's50', span: 2, m: CHEST_AT(2, 2) },
    '3,3': { of: '2,3' },
    // Von Hand entworfen (Review 3): eine Plattform in der Mitte, von der alles ausgeht
    '3,1': {
      pz: 'grav',
      pzNeed: 'grav',
      pzChest: 's50',
      m: [
        '.............',
        '.............',
        'OOOOOOOOOOOOO',
        'OOOOOOOOOOOOO',
        '*.OOOO+OOOO.*',
        'OOOOOOOOOOOOO',
        'OOOOOOOOOOOOO',
        '.............',
        '%............',
      ],
    },
    '3,0': { e: ['shard', 'drone', 'spark'], m: RINGS },
    '2,0': {
      pz: 'grav',
      pzNeed: 'grav',
      pzChest: 'ore',
      par: 7,
      m: [
        'OOOOOO+%OOOOO',
        'OOOO#OOO#OOOO',
        'OOOOOOOOOOOOO',
        'OOOOOO*OOOOOO',
        '+OOO#OOO#OOO+',
        'OOOOOOOOOOOOO',
        'OO#OO#O#OO#OO',
        'OOO+OOOOO+OOO',
        '*O+OOO+OOO+O*',
      ],
    },
    '1,0': { e: ['spark', 'drone', 'bot'], chest: 's30', shut: 1, l: 'statues' },
    '0,0': { chest: 'hp', e: ['shard', 'shard'], l: 'pillars' },
    '0,1': { chest: 's50', l: 'pillars', quiet: 1 },
    '0,2': { e: ['slime', 'spark'], l: 'pool' },
    '1,2': {
      pz: 'grav',
      pzNeed: 'grav',
      pzChest: 'shard',
      par: 10,
      m: [
        'O+#OOO+%OO#+O',
        '#OOO+OOO+OOO#',
        '#OOOOOOOOOOO#',
        'OOOOOOOOOOOOO',
        '+OOOO+O+OOOO+',
        'O*OOO*O*OOO*O',
        '#OOOOOOOOOOO#',
        'OOO+#OOO#+OOO',
        '++OOOO+OOOO++',
      ],
    },
    '2,1': { chest: 'shard', l: 'pool', quiet: 1 },
    '1,1': { boss: 'umbra', l: 'empty' },
  },
  doors: [
    '2,2>2,3:o',
    '3,2>2,2:o',
    '3,2>3,1:q',
    '3,1>3,0:q',
    '3,0>2,0:o',
    '2,0>2,1:o',
    '2,0>1,0:q',
    '1,0>0,0:b',
    '0,0>0,1:o',
    '0,1>0,2:o',
    '0,2>1,2:o',
    '1,2>1,1:h',
    '2,2>2,1:z',
    '2,2>1,2:z',
  ],
};

addWings(DUN);
addEpochCaves(DUN);

/** Bevorzugte Startpunkte der Gegner im Raum (in Kacheln, Raum-lokal). */
const SPAWN_AT = [
  [3, 2],
  [11, 2],
  [3, 8],
  [11, 8],
  [7, 2],
  [7, 8],
];

/**
 * Startfelder für `n` Gegner im Raum `k`: je das nächste freie Feld zum bevorzugten Punkt,
 * das von den Türen aus zu Fuß erreichbar ist (kein Gegner in Wänden oder abgeschnittenen
 * Ecken). Rückgabe in Pixel-Kachelmitten relativ zur Welt, als [x, y] in Kacheln + 0.5.
 * @returns {[number, number][]}
 */
export function roomSpawns(w, k, n) {
  const [rx, ry] = k.split(',').map(Number),
    ox = rx * RW,
    oy = ry * RH;
  const inside = (x, y) => x > ox && y > oy && x < ox + RW - 1 && y < oy + RH - 1;
  const walk = (x, y) => {
    const t = w.t[y * w.w + x];
    return t === WA || t === BLK || !SOLID.has(t);
  };
  // Erreichbare Felder von den Türen des Raums aus
  const seen = new Set(),
    q = [];
  const add = (x, y) => {
    const key = y * w.w + x;
    if (!seen.has(key) && inside(x, y) && walk(x, y)) {
      seen.add(key);
      q.push([x, y]);
    }
  };
  const N4 = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (const d of w.doors || [])
    for (const [x, y] of d.tiles)
      if (x >= ox && x < ox + RW && y >= oy && y < oy + RH)
        for (const [dx, dy] of N4) add(x + dx, y + dy);
  // Höhlen haben keine Tür, nur den Ausgang (EX), an dem Lio ankommt
  for (let y = oy; y < oy + RH; y++)
    for (let x = ox; x < ox + RW; x++)
      if (w.t[y * w.w + x] === EX) for (const [dx, dy] of N4) add(x + dx, y + dy);
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of N4) add(x + dx, y + dy);
  }
  const free = [...seen]
    .map((i) => [i % w.w, Math.floor(i / w.w)])
    .filter(([x, y]) => {
      const t = w.t[y * w.w + x];
      return t !== WA && t !== BLK;
    });
  const used = new Set();
  const out = [];
  for (let i = 0; i < n; i++) {
    const [px, py] = SPAWN_AT[i % SPAWN_AT.length];
    let best = null,
      bd = Infinity;
    for (const [x, y] of free) {
      if (used.has(y * w.w + x)) continue;
      const d = (x - ox - px) ** 2 + (y - oy - py) ** 2;
      if (d < bd) ((bd = d), (best = [x, y]));
    }
    if (!best) best = [ox + px, oy + py];
    used.add(best[1] * w.w + best[0]);
    out.push([best[0] + 0.5, best[1] + 0.5]);
  }
  return out;
}

export function genDungeon(id) {
  const d = DUN[id],
    w = mkWorld(id, d.gw * RW, d.gh * RH, FO);
  w.t.fill(DW);
  w.pal = PAL[d.pal];
  w.def = d;
  w.cave = !!d.cave;
  w.doors = [];
  w.blocks = [];
  const chars = charsOf(d),
    kit = d.kit && KITS[d.kit].chars;
  const set = (x, y, t) => {
    w.t[y * w.w + x] = t;
  };
  for (const k in d.rooms) {
    const [rx, ry] = k.split(',').map(Number),
      r = d.rooms[k],
      ox = rx * RW,
      oy = ry * RH;
    for (let y = 0; y < RH; y++)
      for (let x = 0; x < RW; x++)
        set(ox + x, oy + y, x === 0 || y === 0 || x === RW - 1 || y === RH - 1 ? DW : FO);
    const L = (x, y, t) => set(ox + x, oy + y, t);
    if (r.l === 'pillars' || r.l === 'pillarsT') {
      [
        [3, 3],
        [11, 3],
        [3, 7],
        [11, 7],
      ].forEach(([x, y]) => L(x, y, ST));
    }
    if (r.l === 'torches' || r.l === 'pillarsT') {
      [
        [2, 2],
        [12, 2],
        [2, 8],
        [12, 8],
      ].forEach(([x, y]) => L(x, y, TO));
    }
    if (r.l === 'statues') {
      [
        [5, 3],
        [9, 3],
        [5, 7],
        [9, 7],
      ].forEach(([x, y]) => L(x, y, ST));
    }
    if (r.l === 'pool') {
      for (let y = 4; y <= 6; y++) for (let x = 5; x <= 9; x++) L(x, y, WA);
    }
    if (r.l === 'water') {
      for (let y = 4; y <= 6; y++) for (let x = 1; x <= 13; x++) L(x, y, WA);
    }
    let spot = null,
      pzSpot = null;
    if (r.m) {
      r.m.forEach((row, yy) =>
        [...row].forEach((ch, xx) => {
          const x = xx + 1,
            y = yy + 1;
          L(x, y, chars[ch]);
          if (kit && ch in kit) {
            if (chars[ch] === KFL) w.g[(oy + y) * w.w + ox + x] = KFL;
            return;
          }
          const gi = (oy + y) * w.w + ox + x;
          if (ch === '_') w.g[gi] = PLT;
          if ('=xi'.includes(ch)) w.g[gi] = KAB;
          if (ch === 'u') w.g[gi] = GAP;
          if (ROOM_CHARS[ch] === BND) w.g[gi] = BND;
          // Eisen `I` liegt auf einer Lücke, wenn links und rechts Kabel sind; `i` liegt auf Kabel
          if (ch === 'I' && /[=Q]/.test(row[xx - 1] || '') && /[=E]/.test(row[xx + 1] || ''))
            w.g[gi] = GAP;
          if (ch === 'I' || ch === 'i') w.blocks.push({ k, x: ox + x, y: oy + y, t: EIS });
          if (ch === 'B') w.blocks.push({ k, x: ox + x, y: oy + y });
          if (ch === '$') spot = [x, y];
          if (ch === '%') pzSpot = [x, y];
        }),
      );
    }
    if (r.eye) L(11, 1, EY);
    if (r.chest) {
      const py = r.l === 'pool' || r.l === 'water' ? 2 : 5;
      const [cx0, cy0] = spot || [7, py];
      w.chests.push({ id: id + ':' + k, x: ox + cx0 + 0.5, y: oy + cy0 + 0.5, it: r.chest });
    }
    if (r.pzChest) {
      const [cx0, cy0] = pzSpot || [7, 5];
      w.chests.push({
        id: id + ':' + k + ':pz',
        x: ox + cx0 + 0.5,
        y: oy + cy0 + 0.5,
        it: r.pzChest,
        hidden: k + ':pz',
      });
    }
    if (r.clear)
      w.chests.push({
        id: id + ':' + k + ':c',
        x: ox + 7.5,
        y: oy + (r.l === 'water' ? 8 : 5) + 0.5,
        it: r.clear,
        hidden: k,
      });
  }
  // Ein Raum über zwei Felder des Rasters (`span`): Die Wand dazwischen fällt weg
  for (const k in d.rooms)
    if (d.rooms[k].of) {
      const [rx, ry] = k.split(',').map(Number);
      for (let y = 1; y < RH - 1; y++) {
        set(rx * RW - 1, ry * RH + y, FO);
        set(rx * RW, ry * RH + y, FO);
      }
    }
  for (const s of d.doors) {
    const [a, rest] = s.split('>'),
      [b, ty] = rest.split(':'),
      [x1, y1] = a.split(',').map(Number),
      [x2, y2] = b.split(',').map(Number);
    const t = DOOR_TILES[ty];
    let tiles;
    if (y1 === y2) {
      const l = Math.min(x1, x2),
        y = y1 * RH + 5;
      tiles = [
        [l * RW + RW - 1, y],
        [(l + 1) * RW, y],
      ];
    } else {
      const u = Math.min(y1, y2),
        x = x1 * RW + 7;
      tiles = [
        [x, u * RH + RH - 1],
        [x, (u + 1) * RH],
      ];
    }
    tiles.forEach(([x, y]) => set(x, y, t));
    w.doors.push({ a, b, ty, tiles });
  }
  const [sx, sy] = d.st.split(',').map(Number);
  set(sx * RW + 7, sy * RH + RH - 1, EX);
  w.start = { x: sx * RW + 7.5, y: sy * RH + RH - 2 + 0.5 };
  return w;
}
