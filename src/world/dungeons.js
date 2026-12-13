/** Die vier Dungeons: Räume, Türen, Rätsel und Bosse als Daten, plus Aufbau. */
import { RH, RW } from '../core/config.js';
import {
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
};

/** Türarten: offen, Schlüssel, Bombe, Auge, Rätsel, großer Schlüssel, Siegel. */
export const DOOR_TILES = { o: FO, l: LK, b: CR, e: GT, q: QD, k: BKD, s: SEAL };
import { PAL, mkWorld } from './world.js';

export const DUN = {
  moss: {
    gw: 3,
    gh: 3,
    st: '1,2',
    pal: 'moss',
    item: 'Moosflamme',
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
      '1,1': { e: ['slime', 'bat', 'slime'], l: 'pool' },
      '0,1': { e: ['knight', 'slime'], chest: 'bombs', shut: 1, l: 'pillars' },
      '0,0': { e: ['bat', 'bat', 'slime'], chest: 'key', l: 'statues' },
      '2,1': { e: ['slime', 'slime', 'bat'], l: 'torches' },
      '2,0': { chest: 'heart', e: ['knight', 'bat'], l: 'pillars' },
      '1,0': { boss: 'golem', l: 'torches' },
    },
    doors: [
      '1,2>0,2:o',
      '1,2>2,2:o',
      '1,2>1,1:l',
      '1,1>0,1:o',
      '1,1>2,1:o',
      '0,1>0,0:b',
      '2,1>2,0:b',
      '1,1>1,0:l',
    ],
  },
  dune: {
    gw: 3,
    gh: 3,
    st: '1,2',
    pal: 'dune',
    item: 'Sandflamme',
    boss: 'wyrm',
    rooms: {
      '1,2': { l: 'torches' },
      '0,2': { e: ['knight', 'knight'], clear: 'key', shut: 1, l: 'statues' },
      '2,2': { e: ['archer', 'slime', 'slime'], chest: 's20', l: 'pillars' },
      '1,1': { e: ['bat', 'bat', 'bat'], l: 'water' },
      '2,1': { e: ['knight', 'archer'], chest: 'fins', shut: 1, l: 'pillars' },
      '0,1': { e: ['scorp', 'scorp'], chest: 'key', l: 'statues' },
      '0,0': {
        chest: 'ore',
        pz: 'crystal',
        pzNeed: 'bow|boomerang|hook',
        pzChest: 'hp',
        m: [
          '.............',
          '..S...C...S..',
          '.............',
          'OOOOOOOOOOOOO',
          'OOOOOOOOOOOOO',
          '.............',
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
      '1,1>1,0:l',
    ],
  },
  tide: {
    gw: 3,
    gh: 3,
    st: '1,2',
    pal: 'tide',
    item: 'Gezeitenflamme',
    boss: 'hydra',
    rooms: {
      '1,2': { l: 'pool' },
      '0,2': { e: ['bat', 'bat', 'slime'], chest: 'key', l: 'pillars' },
      '2,2': { e: ['archer', 'archer'], clear: 'key', shut: 1, l: 'water' },
      '1,1': { e: ['knight', 'knight'], l: 'pillarsT', shut: 1, eye: 1 },
      '0,1': { e: ['archer', 'bat', 'slime'], chest: 'bow', l: 'statues' },
      '2,1': { e: ['knight', 'slime', 'bat'], chest: 'heart', l: 'pillars' },
      '2,0': {
        e: ['bat', 'bat'],
        dark: 1,
        chest: 'shard',
        pz: 'torches',
        pzNeed: 'lantern',
        pzChest: 'hp',
        m: [
          't...........t',
          '.............',
          '.............',
          '...S.....S...',
          '.....$.%.....',
          '...S.....S...',
          '.............',
          '.............',
          't...........t',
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
};

export function genDungeon(id) {
  const d = DUN[id],
    w = mkWorld(id, d.gw * RW, d.gh * RH, FO);
  w.t.fill(DW);
  w.pal = PAL[d.pal];
  w.def = d;
  w.doors = [];
  w.blocks = [];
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
          L(x, y, ROOM_CHARS[ch]);
          if (ch === '_') w.g[(oy + y) * w.w + ox + x] = PLT;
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
