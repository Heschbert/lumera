/**
 * Das Land der sieben Zeiten (#137): wo ihr Grundriss auseinandergezogen wird (world/grow.js) und was in den
 * neuen Weiten liegt. Jede Zeit hat einen eigenen Schnitt, ein eigenes Gelände und eigene Verstecke; Truhen
 * liegen nie zweimal an der gleichen Stelle. Regel: Platz vor Fülle, lieber eine Gegend mit Charakter als fünf Dinge.
 *
 * `k.at(x, y)` macht aus einer Stelle des Grundrisses ein Feld der fertigen Welt.
 */
import { paintArena } from './arena.js';
import { paintAurelia } from './aurelia.js';
import { paintMuseum } from './museum.js';
import { paintLumen } from './lumen.js';
import { paintWrecks } from './wrecks.js';
import { paintGraveyard } from './graveyard.js';
import { paintVolthafen } from './volthafen.js';
import { paintSubstation } from './substation.js';
import {
  AS,
  BU,
  CB,
  DG,
  FL,
  G,
  LM,
  MAR,
  MN,
  MT,
  PA,
  PLK,
  RD,
  RL,
  RO,
  SA,
  TR,
  WA,
  SN,
} from './tiles.js';

export const LANDS = {
  /** Steinzeit: weite Herdensteppe im Osten, der Strudel dreht sich in einem Steinkreis. */
  stone: {
    cols: [
      [8, 3],
      [18, 3],
      [26, 2],
      [33, 2],
      [42, 4],
      [48, 6],
      [56, 8],
    ],
    north: [
      [40, 12],
      [50, 10],
      [56, 6],
    ],
    rows: [
      [8, 3],
      [19, 3],
      [25, 2],
      [37, 3],
      [43, 4],
    ],
    road: PA,
    paint(k) {
      // Versteckter Pfad durch den Urwald zur Truhe
      const [fx, fy] = k.at(5, 21),
        [, fz] = k.at(5, 34);
      k.road(
        [
          [fx, fy],
          [fx, fz],
          [k.at(14, 34)[0], fz],
        ],
        DG,
      );
      // Steinkreis im Süden: Hier kommt Lio an
      const [vx, vy] = k.at(30, 41),
        cx = vx + 7,
        cy = vy + 2;
      // Ula beugt sich über ihn, Brick wartet mit Abstand (#140)
      k.npc('ula0', cx - 1.2, cy + 0.6);
      k.npc('brick', cx + 6.2, cy - 2.6);
      k.ell(cx, cy, 6, 4.4, (x, y) => k.tile(x, y) !== LM && k.gnd(x, y, G));
      k.ell(cx, cy, 3.4, 2.4, PA);
      k.road(
        [
          [vx, vy],
          [vx, cy],
          [cx, cy],
        ],
        PA,
        2,
      );
      for (const [a, b] of [
        [-5, -1],
        [-3, -4],
        [0, -4],
        [3, -4],
        [5, -1],
        [5, 2],
        [2, 3],
        [-2, 3],
      ])
        k.lm('menhir', cx + a, cy + b);
      k.vortex(cx, cy, PA);
      // Vor der Bärenhöhle: vier Schalen im Schnee, das Eis vor dem Eingang taut erst, wenn alle brennen
      const den = k.w.ent.find((e) => e.d === 'mammoth');
      k.ell(
        den.x,
        den.y + 5,
        11,
        6.4,
        (x, y) => [G, DG, FL, PA, TR].includes(k.tile(x, y)) && k.gnd(x, y, SN),
      );
      k.field(
        den.x - 6,
        den.y + 1,
        [
          '.............',
          '..#..#..f..#.',
          '..z..#..#....',
          '....z.#...#..',
          '.#z..#.......',
          '.z..kk##...k.',
          '..#.#...#e.#.',
          '...#.e.k.....',
          '.............',
        ],
        SN,
        { k: 'eis', id: 'fire', glut: 11 },
      );
      // Herdensteppe: offenes Gras und Sand, Knochen am großen Wasserloch
      const [ex, ey] = k.at(57, 30);
      for (const [a, b] of [
        [-11, 3],
        [-2, 4],
        [-7, -6],
        [-12, -3],
      ])
        k.decor('bones', ex + a, ey + b);
      k.chest('st:shell', ex - 1, ey - 1, SA);
      // Hochland: Truhe auf dem Felsbalkon über dem Pass, der Weg führt außen herum
      const [hx, hy] = k.at(54, 9);
      k.rect(hx - 3, hy - 2, hx + 3, hy + 2, (x, y) => k.set(x, y, RO));
      k.rect(hx - 2, hy - 1, hx + 2, hy + 1, G);
      k.gnd(hx + 3, hy, G);
      k.gnd(hx + 4, hy, G);
      k.chest('st:hp', hx - 1, hy);
      k.foe('saber', hx + 6, hy);
      k.foe('saber', ex - 9, ey + 5);
      k.foe('saber', k.at(44, 7)[0], hy - 3);
    },
  },

  /** Antike, gespiegelt: Arena im Westen, Olivenhain und Heckengarten im Osten, langer Strand im Süden. */
  anti: {
    flip: true,
    cols: [
      [12, 5],
      [16, 4],
      [24, 2],
      [37, 3],
      [43, 4],
      [57, 4],
    ],
    north: [
      [12, 4],
      [44, 14],
      [56, 4],
    ],
    rows: [
      [10, 3],
      [19, 4],
      [28, 2],
      [37, 3],
      [43, 6],
    ],
    road: MAR,
    paint(k) {
      const [vx, vy] = k.at(30, 41),
        bottom = k.H - 6;
      // Strand über die ganze Südseite, davor das Meer
      k.rect(2, bottom + 1, k.W - 3, k.H - 1, WA);
      k.rect(2, bottom - 1, k.W - 14, bottom + 1, (x, y) => {
        const lip = bottom + Math.round(Math.sin(x * 0.31) * 0.9);
        if ([G, FL, SA, TR, RO, WA, BU, DG].includes(k.tile(x, y))) k.gnd(x, y, y > lip ? WA : SA);
      });
      // Hafenpromenade: Der Strudel steht am Ende der Prachtstraße, dahinter nur noch Wasser
      const qx = vx + 5,
        qy = bottom - 3;
      k.rect(vx - 5, qy - 3, qx + 5, qy + 2, (x, y) => k.tile(x, y) !== LM && k.gnd(x, y, MAR));
      k.road(
        [
          [vx - 1, vy],
          [vx - 1, qy],
        ],
        MAR,
        3,
      );
      for (const x of [vx - 5, qx + 5]) for (const y of [qy - 3, qy + 2]) k.lm('column', x, y);
      k.vortex(qx, qy, MAR);
      // Olivenhain: ordentliche Reihen mit breiten Gassen
      const [ox0] = k.at(13, 30),
        [ox1, oy1] = k.at(2, 41),
        [, oy0] = k.at(5, 20);
      const a0 = Math.min(ox0, ox1),
        a1 = Math.max(ox0, ox1);
      k.rect(a0, oy0, a1, oy1, (x, y) => {
        if (![TR, DG, BU, G].includes(k.tile(x, y))) return;
        k.gnd(x, y, (x + y) % 7 ? DG : G);
        if ((x - a0) % 4 === 1 && (y - oy0) % 3 === 1) k.set(x, y, TR);
      });
      // Heckengarten: ein kleiner Irrgarten, in der Mitte die Truhe
      const plan = [
        '###########',
        '#....#....#',
        '#.##.#.##.#',
        '#.#.....#.#',
        '#.#.###.#.#',
        '..#.#x#.#.#',
        '#.#.#.#.#.#',
        '#.#...#.#.#',
        '#.#####.#.#',
        '#.........#',
        '###########',
      ];
      const mx = a1 - 11,
        my = oy0 + 1;
      plan.forEach((row, b) =>
        [...row].forEach((c, a) => {
          k.gnd(mx + a, my + b, G);
          if (c === '#') k.set(mx + a, my + b, TR);
          if (c === 'x') k.chest('an:s', mx + a, my + b, FL);
        }),
      );
      k.rect(mx - 2, my + 4, mx - 1, my + 6, G);
      // Muschel weit draußen am Strand
      k.chest('an:shell', 4, bottom - 1, SA);
      k.chest('an:o', ...k.at(8, 9), G);
      paintArena(k);
      paintAurelia(k);
      k.foe('boar', a0 + 3, oy1 - 3);
      k.foe('boar', ...k.at(48, 9));
    },
  },

  /** Seefahrt: Die Stadt liegt an einer weiten Bucht; Piratenlager im Wald, Sandbank vor der Küste. */
  sea: {
    cols: [
      [12, 4],
      [16, 2],
      [22, 3],
      [38, 2],
      [58, 14],
    ],
    north: [
      [43, 11],
      [58, 14],
    ],
    rows: [
      [12, 2],
      [18, 1],
      [19, 2],
      [24, 2],
      [37, 2],
      [43, 7],
    ],
    road: CB,
    paint(k) {
      const [bx, by] = k.at(46, 42),
        south = k.H - 3;
      // Südbucht: Das Meer greift nach Westen, breiter Strand mit angespültem Holz
      const [wx] = k.at(22, 40);
      k.rect(wx, by + 1, k.W - 1, k.H - 1, (x, y) => {
        const lip = by + 3 + Math.round(Math.sin(x * 0.23) * 1.2 + (bx - x) * 0.06);
        if (x < wx + 3 && y > lip) return k.gnd(x, y, SA);
        k.gnd(x, y, y > lip ? WA : SA);
      });
      k.lm('sloop', wx + 11, south - 1, 4, 3);
      k.lm('wreckbow', bx - 6, by + 2, 2, 1);
      paintWrecks(k);
      // Sandbank mit Steg: Wer hinausgeht, findet Erz
      const ix = k.at(58, 40)[0] + 3,
        iy = by - 1;
      k.ell(ix, iy, 5.5, 3, SA);
      k.ell(ix, iy, 2.4, 1.2, G);
      k.road(
        [
          [bx + 2, iy],
          [ix - 4, iy],
        ],
        PLK,
        1,
      );
      k.chest('se:o', ix + 2, iy, SA);
      k.lm('cargo', ix - 1, iy - 1);
      k.foe('crab', ix + 3, iy + 1);
      // Piratenlager auf einer Lichtung, Beute zwischen den Kisten
      const [px, py] = k.at(7, 26);
      k.ell(px, py, 5, 3.6, G);
      k.rect(px - 1, py, px + 1, py + 1, SA);
      for (const [a, b] of [
        [-3, -2],
        [-2, -2],
        [-4, 0],
        [3, -1],
        [2, 2],
      ])
        k.lm('cargo', px + a, py + b);
      k.lm('cannon', px + 3, py + 1);
      k.chest('se:s', px - 3, py - 1, G);
      k.road(
        [
          [px + 3, py],
          [px + 7, py],
          [px + 7, k.at(10, 33)[1]],
        ],
        DG,
        2,
      );
      k.foe('pirate', px, py + 2);
      k.foe('pirate', px + 2, py - 2);
      // Schmugglerkammer in den Klippen über der Bucht
      const [cx, cy] = k.at(20, 41);
      k.vault(cx - 6, by + 3, SA, 1);
      k.rect(cx - 7, by + 6, wx + 2, by + 7, SA);
      k.rect(cx + 1, cy, cx + 2, by + 7, SA);
      k.chest('se:hp', cx - 6, by + 3);
      k.chest('se:shell', wx + 19, by + 2, SA);
    },
  },

  /** Industrie: Das Werk frisst sich nach Osten; Halden, Gleise und eine Arbeitersiedlung hinter dem Kanal. */
  steam: {
    cols: [
      [13, 2],
      [16, 2],
      [26, 3],
      [36, 3],
      [45, 2],
      [50, 6],
      [56, 10],
    ],
    north: [
      [14, 16],
      [48, 12],
    ],
    rows: [
      [10, 2],
      [19, 4],
      [28, 1],
      [36, 3],
      [43, 5],
    ],
    road: CB,
    paint(k) {
      const [ex, ey] = k.at(56, 26);
      paintGraveyard(k);
      // Osten: Halden, dazwischen der Ladegleisbogen
      k.rect(k.at(49, 20)[0], k.at(49, 20)[1], k.W - 3, k.H - 4, (x, y) => {
        if ([G, FL, DG].includes(k.tile(x, y))) k.gnd(x, y, AS);
      });
      k.road(
        [
          [ex - 1, ey],
          [ex + 6, ey],
          [ex + 6, ey + 14],
          [ex - 8, ey + 14],
        ],
        RL,
        2,
      );
      for (const [a, b] of [
        [1, 5],
        [3, 9],
        [-4, 9],
      ])
        k.lm('coal', ex + a, ey + b, 2, 2);
      k.lm('crane', ex - 1, ey + 11, 2, 2);
      k.lm('stack', ex + 9, ey + 3);
      k.lm('stack', ex + 9, ey + 10);
      // Kammer unter der großen Halde
      k.vault(ex + 2, k.at(56, 21)[1] - 1, AS, 1);
      k.chest('sm:hp', ex + 2, k.at(56, 21)[1] - 1);
      // Arbeitersiedlung im Südosten
      const [sx, sy] = k.at(50, 40);
      for (const a of [1, 6, 11]) k.lm('brickhouse', sx + a, sy + 1, 3, 3);
      k.road(
        [
          [k.at(42, 42)[0], sy + 5],
          [sx + 17, sy + 5],
        ],
        CB,
        2,
      );
      k.lm('gaslamp', sx + 5, sy + 4);
      k.lm('gaslamp', sx + 10, sy + 4);
      k.chest('sm:shell', sx + 15, sy + 2, AS);
      // Stadtpark: Teich mit totem Baumbestand statt Lichtung
      const [px, py] = k.at(8, 24);
      k.ell(px, py, 5.4, 3.6, DG);
      k.ell(px, py, 3.8, 2.2, WA);
      k.chest('sm:s', px + 2, py - 7, DG);
      k.road(
        [
          [px + 5, py],
          [px + 7, py],
          [px + 7, k.at(10, 33)[1]],
        ],
        CB,
      );
      k.chest('sm:o', ...k.at(9, 7), G);
      // Kumpel aus dem Stollen, je nachdem, wen Lio mitgenommen hat
      k.w.npcs.push(
        ...[
          { name: 'Jupp', x: 53.5, y: 43.6, col: '#3c4a5a', hair: '#3a2a1a' },
          { name: 'Änne', x: 56.4, y: 43.2, col: '#5a4a3a', hair: '#a8783a' },
          { name: 'Karl', x: 55, y: 45.4, col: '#4a5240', hair: '#8a8a86' },
        ].map((n, i) => ({ ...n, id: 'kumpel' + i, after: 'steam_m_' + i })),
      );
      // Hof vor der Zeche: Rohrfeld, das den Förderkorb unter Druck setzt
      const pit = k.w.ent.find((e) => e.d === 'mine'),
        near = (l) =>
          l.x + (l.fw || 1) > pit.x - 6 &&
          l.x < pit.x + 7 &&
          l.y + (l.fh || 1) > pit.y + 1 &&
          l.y < pit.y + 10;
      k.w.lm = k.w.lm.filter((l) => ['minegate', 'furnace'].includes(l.k) || !near(l));
      k.field(
        pit.x - 6,
        pit.y + 1,
        [
          '.............',
          '....34Z..#...',
          '.Q#.|#.......',
          '.5..5........',
          '.75-65-Z.....',
          '.Z...........',
          '........#....',
          '.............',
          '.............',
        ],
        AS,
        { k: 'rohre', id: 'pipes', tool: 'jet' },
      );
      // Der Hochofen ragt an der Ecke in den Hof
      for (const y of [pit.y + 1, pit.y + 2]) k.set(pit.x + 6, y, LM);
      k.foe('bot', ex + 4, ey + 7);
      k.foe('rat', px, py + 4);
    },
  },

  /** Elektrizität: schmale, tiefe Stadt; im Süden der Hafen, der ihr den Namen gibt, im Osten die Mastenreihe. */
  elec: {
    cols: [
      [13, 2],
      [16, 3],
      [35, 2],
      [46, 3],
      [56, 4],
    ],
    north: [
      [10, 3],
      [20, 9],
      [46, 2],
    ],
    rows: [
      [11, 3],
      [19, 4],
      [28, 1],
      [36, 3],
      [43, 9],
    ],
    road: CB,
    paint(k) {
      const [, top] = k.at(30, 43),
        [x0] = k.at(17, 40),
        [x1] = k.at(46, 40),
        [vx] = k.at(30, 41);
      // Hafenbecken über die ganze Stadtbreite, davor der Kai
      k.rect(x0 - 2, top + 1, x1 + 4, k.H - 3, CB);
      k.rect(x0 - 2, top + 5, x1 + 4, k.H - 1, WA);
      k.rect(vx + 5, top + 5, vx + 7, k.H - 4, PLK);
      for (let x = x0; x <= x1; x += 6) if (Math.abs(x - vx) > 2) k.lm('elamp', x, top + 4);
      k.vortex(vx + 6, top + 2, CB);
      k.chest('el:shell', vx + 6, k.H - 4, PLK);
      // Mastenreihe vom Umspannwerk nach Süden, darunter hohe Wiese
      const [mx, my] = k.at(55, 41);
      k.rect(x1 + 5, top + 1, k.W - 3, k.H - 4, (x, y) =>
        k.gnd(x, y, (x * 3 + y * 5) % 7 ? G : FL),
      );
      k.lm('pylon', mx - 3, my + 8);
      k.vault(mx + 3, my + 6, G, 1);
      k.chest('el:hp', mx + 3, my + 6);
      // Stadtpark: Musikpavillon auf einer runden Wiese, davor Laternen
      const [px, py] = k.at(8, 26);
      k.ell(px, py, 5.6, 4.2, G);
      k.ell(px, py, 2.6, 2, CB);
      for (const [a, b] of [
        [-3, -3],
        [3, -3],
        [-3, 3],
        [3, 3],
      ])
        k.lm('elamp', px + a, py + b);
      k.chest('el:s', px, py, CB);
      k.road(
        [
          [px + 2, py],
          [px + 8, py],
          [px + 8, k.at(10, 33)[1]],
        ],
        CB,
      );
      k.chest('el:o', ...k.at(47, 4), G);
      paintSubstation(k);
      k.foe('spark', mx, my + 6);
      k.foe('rat', px + 7, py + 6);
      paintVolthafen(k);
    },
  },

  /** Moderne, gespiegelt: großer Stadtpark mit See im Westen, Parkplatz und Baugrube im Osten. */
  city: {
    flip: true,
    cols: [
      [16, 5],
      [22, 2],
      [36, 3],
      [47, 6],
      [55, 8],
    ],
    north: [
      [14, 14],
      [50, 10],
    ],
    rows: [
      [6, 2],
      [19, 4],
      [28, 1],
      [36, 3],
      [40, 2],
    ],
    road: CB,
    paint(k) {
      paintMuseum(k);
      // Kameraplatz westlich der Videowand (Feld `kameras`) und Leute aus der U-Bahn (game/tube.js)
      k.field(
        24,
        36,
        [
          '....#m..#...m',
          '..m.#...#....',
          '....#.c.#....',
          '....B...#....',
          '###A###C###B#',
          '..b..........',
          '..a..........',
          '..........#..',
          '.............',
        ],
        CB,
        { k: 'kameras', id: 'holo' },
      );
      k.w.npcs.push(
        ...[
          { name: 'Rico', x: 43.5, y: 24.4, col: '#4a7a6a', hair: '#2a1a14' },
          { name: 'Frau Adler', x: 45, y: 22.4, col: '#8a4a6a', hair: '#c8c4bc' },
          { name: 'Joon', x: 49.6, y: 24.6, col: '#5a5a9a', hair: '#1c1c24' },
        ].map((n, i) => ({ ...n, id: 'gleis' + i, after: 'ci_z_' + i })),
      );
      // Stadtpark: See mit Insel, Rundweg
      const [lx, ly] = k.at(55, 36);
      const cx = lx + 2;
      k.rect(3, k.at(55, 20)[1], cx + 9, k.H - 4, (x, y) => {
        if (k.tile(x, y) === RO) k.gnd(x, y, G);
      });
      k.ell(cx, ly, 9, 6.4, (x, y) => k.tile(x, y) !== LM && k.gnd(x, y, CB));
      k.ell(cx, ly, 7.8, 5.2, (x, y) => k.tile(x, y) !== LM && k.gnd(x, y, G));
      k.ell(cx, ly, 6.4, 4, WA);
      k.ell(cx, ly, 2.2, 1.5, G);
      k.road(
        [
          [cx, ly + 1],
          [cx, ly + 6],
        ],
        PLK,
      );
      k.chest('ci:shell', cx, ly, G);
      k.set(cx - 1, ly - 1, TR);
      k.set(cx + 1, ly - 1, TR);
      for (const [a, b] of [
        [-9, -1],
        [9, 2],
        [4, -6],
        [-4, 6],
      ])
        k.tile(cx + a, ly + b) !== LM && k.lm('streetlight', cx + a, ly + b);
      // Osten: Parkplatz im Wald, dahinter die Baugrube
      const [wx, wy] = k.at(9, 27);
      k.rect(wx - 5, wy - 3, wx + 5, wy + 3, RD);
      for (const [a, b] of [
        [-4, -2],
        [0, -2],
        [-4, 2],
        [3, 2],
      ])
        k.lm('car', wx + a, wy + b, 2, 1);
      k.chest('ci:s', wx + 4, wy - 2, RD);
      k.road(
        [
          [wx - 6, wy],
          [wx - 6, k.at(12, 33)[1]],
        ],
        CB,
        2,
      );
      const [gx, gy] = k.at(8, 39);
      k.vault(gx, gy, DG, -1);
      k.road(
        [
          [gx, wy + 4],
          [gx, gy - 3],
        ],
        DG,
        2,
      );
      k.chest('ci:hp', gx, gy);
      k.chest('ci:o', ...k.at(53, 5), G);
      k.foe('drone', cx - 6, ly - 7);
      k.foe('rat', wx + 2, wy + 5);
    },
  },

  /** Zukunft, gespiegelt: Kuppel im Osten, im Westen die offene Mondebene mit Kratern und Solarfeld. */
  space: {
    flip: true,
    cols: [
      [18, 3],
      [23, 2],
      [36, 3],
      [46, 6],
      [50, 6],
      [56, 10],
    ],
    north: [
      [20, 16],
      [50, 14],
    ],
    rows: [
      [9, 4],
      [19, 4],
      [28, 1],
      [36, 3],
      [43, 5],
    ],
    road: MT,
    paint(k) {
      /** Krater mit Felsrand; `gaps`: Öffnungen als Winkel in Zwölfteln. */
      const crater = (x, y, rx, ry, gaps) =>
        k.ell(x, y, rx, ry, (a, b, d) => {
          const w = Math.round((Math.atan2(b - y, a - x) / Math.PI) * 6 + 12) % 12;
          k.gnd(a, b, MN);
          if (d > 0.76 && !gaps.includes(w)) k.set(a, b, RO);
        });
      const [mx, my] = k.at(57, 30);
      k.rect(3, k.at(57, 20)[1], mx + 9, k.H - 4, (x, y) => k.tile(x, y) === RO && k.gnd(x, y, MN));
      crater(mx + 4, my - 4, 6, 4, [0, 1]);
      k.chest('sp:o', mx + 1, my - 4, MN);
      crater(mx + 6, my + 8, 7, 4.6, [9, 10]);
      k.chest('sp:shell', mx + 6, my + 9, MN);
      // Solarfeld im Süden, ordentliche Reihen
      const [sx, sy] = k.at(48, 41);
      for (let r = 0; r < 2; r++)
        for (let c = 0; c < 4; c++) k.lm('solar', sx + c * 4, sy + r * 3, 2, 1);
      // Versiegelter Stollen auf dem Mond
      const [cx, cy] = [sx - 3, sy - 24];
      k.vault(cx, cy + 1, MN, -1);
      k.chest('sp:hp', cx, cy + 1);
      // Kuppel: Apfelbäume in Beeten statt Wildwuchs
      const [a1] = k.at(3, 20),
        [a0] = k.at(15, 20),
        [, b0] = k.at(3, 20),
        [, b1] = k.at(3, 42);
      k.rect(a0, b0, a1, b1, (x, y) => {
        if (![TR, DG, BU].includes(k.tile(x, y))) return;
        k.gnd(x, y, DG);
        if ((y - b0) % 4 === 2 && (x - a0) % 5 !== 0) k.set(x, y, (x + y) % 9 ? TR : BU);
      });
      k.chest('sp:s', a1 - 1, b1 - 2, DG);
      const dome = k.w.lm.find((l) => l.k === 'glassdome');
      Object.assign(dome, { x: a0, y: b0 - 1, gw: a1 - a0 + 2, gh: b1 - b0 + 3 });
      // Krater vor dem Reaktor: Energiezellen über dem Abgrund (Feld `zellen`), dazu die Geretteten (game/eva.js)
      const core = k.w.ent.find((e) => e.d === 'reactor');
      k.field(
        core.x - 6,
        core.y + 2,
        [
          'OOOOO...O#O*O',
          'OOOOOOOOOOOOO',
          'O+O+OOOOOOO+O',
          'OOOOOOOOOOO#O',
          'OOOOOOOOOOOOO',
          'O+O#O#O+OOO#+',
          'OOO*OO*OO#OO*',
          'OOOO+#OOOOOOO',
          '.............',
        ],
        MN,
        { k: 'zellen', id: 'grav' },
      );
      k.w.npcs.push(
        ...[
          { name: 'Technikerin Oda', x: 53.6, y: 36.6, col: '#d8803a', hair: '#2a1a14' },
          { name: 'Der Koch', x: 49.6, y: 42.6, col: '#e8e8f0', hair: '#6a4a2a' },
          { name: 'Leutnant Beck', x: 55.4, y: 40.6, col: '#3a5a9a', hair: '#c8c4bc' },
        ].map((n, i) => ({ ...n, id: 'kapsel' + i, after: 'sp_p_' + i })),
      );
      k.foe('drone', mx + 10, my + 2);
      k.foe('spark', mx, my + 14);
      paintLumen(k);
    },
  },
};
