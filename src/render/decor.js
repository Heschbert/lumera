/**
 * Kleine Dinge in den Räumen der Dungeons (#147): Ranken, Scherben, Rohre, Papier – je Stil (`pal`) eigene, damit jeder Ort nach
 * sich selbst aussieht. Reine Zeichnung, fest in die Bodenebene gemalt (render/chunks.js): kostet beim Spielen nichts.
 * Regeln: nur an Wänden und Rändern, matt und flach, nie neben Türen, Truhen oder Rätselteilen – nichts davon darf
 * aussehen, als könnte man es benutzen oder müsste man ihm ausweichen. Bossräume haben eigene Kulissen (render/lairs.js).
 */
import { RH, RW, TS } from '../core/config.js';
import { rng } from '../core/rng.js';
import { DW, FO } from '../world/tiles.js';
import { box, line, oval, poly, ring } from './ink.js';

// ---------- Bausteine: (g, r) malen um den Nullpunkt; Wand: Oberkante Mauer bei y = 0, Fuß bei 16; Boden: Feldmitte ----------
/** Hängende Ranken oder Wurzeln, `leaf` mit Blättern. */
const vines = (c, leaf) => (g, r) => {
  for (let k = 0; k < 4; k++) {
    const x = -7 + k * 4.4 + r() * 2,
      l = 9 + r() * 10,
      b = (r() - 0.5) * 4;
    line(g, c, 1.1, [x, 0], [x + b, l * 0.5], [x + b * 0.3, l]);
    if (leaf)
      for (let y = 3; y < l; y += 3.4) oval(g, leaf, x + b * 0.6 + (y % 2 ? 1.4 : -1.4), y, 1.5, 1);
  }
};
/** Banner an einer Stange, unten zerfetzt; `mark` malt das Zeichen. */
const banner = (c, dark, mark) => (g, r) => {
  box(g, '#2a2220', -7, 1.4, 14, 1.3);
  const y = 12 + r() * 4;
  poly(
    g,
    c,
    [-5, 2.6],
    [5, 2.6],
    [5, y],
    [2.4, y - 3],
    [0.4, y + 1.6],
    [-2.4, y - 2],
    [-5, y + 0.6],
  );
  box(g, dark, -5, 2.6, 1.6, y - 4);
  mark?.(g);
};
/** Tafel in der Mauer mit eingeritzten Zeilen. */
const slab = (c, ink) => (g, r) => {
  box(g, 'rgba(0,0,0,.35)', -6, 3, 13, 11);
  box(g, c, -6.5, 2.4, 13, 10.6);
  for (let k = 0; k < 3; k++) box(g, ink, -4.6, 4.4 + k * 2.9, 4 + r() * 5, 1);
};
/** Waagrechtes Rohr mit Schellen. */
const pipe = (c, hi, clamp) => (g, r) => {
  const y = 4 + r() * 4;
  box(g, 'rgba(0,0,0,.35)', -8, y + 3.4, 16, 1.4);
  box(g, c, -8, y, 16, 3.6);
  box(g, hi, -8, y + 0.5, 16, 0.9);
  for (const x of [-6, 4]) box(g, clamp, x, y - 0.8, 2, 5.2);
};
const teeth = (c, hi) => (g, r) => {
  for (let k = 0; k < 5; k++) {
    const x = -8 + k * 3.3,
      l = 5 + r() * 9;
    poly(g, c, [x, 0], [x + 3, 0], [x + 1.5, l]);
    line(g, hi, 0.6, [x + 0.8, 0], [x + 1.4, l * 0.7]);
  }
};
const pebbles = (c, hi) => (g, r) => {
  for (let k = 0; k < 5; k++) {
    const x = -6 + r() * 12,
      y = -3 + r() * 8,
      a = 1 + r() * 1.8;
    oval(g, 'rgba(0,0,0,.25)', x, y + a * 0.6, a * 1.1, a * 0.7);
    oval(g, c, x, y, a, a * 0.75);
    box(g, hi, x - a * 0.5, y - a * 0.5, a * 0.7, 0.6);
  }
};
const bones = (c) => (g, r) => {
  for (let k = 0; k < 4; k++) {
    const x = -5 + r() * 9,
      y = -3 + r() * 7,
      a = r() * 3;
    line(g, c, 1.3, [x, y], [x + Math.cos(a) * 5, y + Math.sin(a) * 3]);
  }
};
const crack = (c) => (g, r) => {
  let x = -7,
    y = (r() - 0.5) * 8;
  const p = [[x, y]];
  while (x < 7) p.push([(x += 2 + r() * 3), (y += (r() - 0.5) * 6)]);
  line(g, c, 0.9, ...p);
  const m = p[p.length >> 1];
  line(g, c, 0.7, m, [m[0] + 2, m[1] + 5]);
};
/** Verwehung aus Sand, Asche oder Schnee. */
const drift = (c, hi) => (g, r) => {
  oval(g, c, 0, 3, 8, 3.4);
  oval(g, hi, -1.6, 2, 5, 1.8);
  for (let k = 0; k < 4; k++) box(g, hi, -8 + r() * 15, -3 + r() * 9, 1, 0.8);
};
/** Büschel aus Halmen. */
const tuft = (c, hi) => (g, r) => {
  oval(g, 'rgba(0,0,0,.2)', 0, 4, 5, 1.6);
  for (let k = 0; k < 7; k++) {
    const x = -4 + k * 1.3;
    line(g, k % 2 ? c : hi, 1, [x * 0.6, 4], [x * 1.5, -2 - r() * 3.6]);
  }
};
const shrooms = (c, dot) => (g, r) => {
  for (const [x, y, a] of [
    [-3, 2, 2.4],
    [2, 0, 3],
    [4.4, 3.4, 1.7],
  ]) {
    box(g, '#c8bca4', x - 0.7, y, 1.4, 3);
    oval(g, c, x, y, a, a * 0.7);
    box(g, dot, x - 1 + r(), y - 1, 0.9, 0.7);
  }
};
/** Scherben eines Krugs. */
const shards = (c, band) => (g, r) => {
  oval(g, 'rgba(0,0,0,.25)', 0, 4, 6, 2);
  poly(g, c, [-4, 4], [-5, 0], [-2, 1], [0, -2], [2, 1], [3, 4]);
  box(g, band, -4, 2, 6.6, 1);
  for (let k = 0; k < 3; k++) {
    const x = 3 + r() * 4,
      y = r() * 5;
    poly(g, c, [x, y], [x + 2.4, y + 0.6], [x + 1, y + 2]);
  }
};
const gear = (c) => (g, r) => {
  const a = r();
  for (let k = 0; k < 8; k++) {
    const u = a + (k * Math.PI) / 4;
    box(g, c, Math.cos(u) * 4.4 - 1, Math.sin(u) * 3.4 - 1, 2, 2);
  }
  oval(g, c, 0, 0, 4.2, 3.2);
  oval(g, 'rgba(0,0,0,.45)', 0, 0, 1.7, 1.3);
};
const papers = (c, ink) => (g, r) => {
  for (let k = 0; k < 3; k++) {
    g.save();
    g.translate(-4 + r() * 8, -2 + r() * 6);
    g.rotate(r() * 3);
    box(g, 'rgba(0,0,0,.22)', -2.4, -2.6, 5.4, 6.4);
    box(g, c, -2.6, -3, 5.2, 6);
    for (let i = 0; i < 3; i++) box(g, ink, -1.8, -2 + i * 1.6, 3.4, 0.6);
    g.restore();
  }
};
const stain = (c) => (g, r) => {
  oval(g, c, 0, 1, 6, 3.6);
  oval(g, c, 4 + r() * 2, 3, 2.6, 1.6);
};
const feathers = (c, spine) => (g, r) => {
  for (let k = 0; k < 2; k++) {
    g.save();
    g.translate(-3 + k * 6, r() * 4 - 1);
    g.rotate(r() * 3);
    oval(g, c, 0, 0, 4, 1.3);
    line(g, spine, 0.5, [-5, 0], [4, 0]);
    g.restore();
  }
};
const shells = (c, hi) => (g, r) => {
  for (let k = 0; k < 3; k++) {
    const x = -4 + k * 4,
      y = -1 + r() * 5;
    oval(g, c, x, y, 2, 1.6);
    for (let i = -1; i < 2; i++) line(g, hi, 0.5, [x, y + 1.2], [x + i * 1.4, y - 1.2]);
  }
};
const star = (c, hi) => (g, r) => {
  const a = r();
  for (let k = 0; k < 5; k++) {
    const u = a + k * 1.257;
    line(g, c, 1.8, [0, 1], [Math.cos(u) * 4.4, 1 + Math.sin(u) * 3.6]);
  }
  oval(g, hi, 0, 1, 1.1, 0.9);
};
/** Rostige Waffe am Boden. */
const blade = (c, grip) => (g, r) => {
  g.save();
  g.rotate(r() * 1.4 - 0.7);
  box(g, 'rgba(0,0,0,.25)', -6, 1.4, 12, 1);
  box(g, c, -6, 0, 9, 1.6);
  box(g, grip, 3, -1.6, 1.2, 4.6);
  box(g, grip, 4.2, 0.1, 3, 1.3);
  g.restore();
};
/** Rostige Kette in der Mauer. */
const chain = (c) => (g, r) => {
  const l = 10 + r() * 6;
  for (const x of [-4, 3]) for (let y = 1; y < l; y += 2.6) ring(g, c, 0.8, x, y, 0.9, 1.4);
};
/** Dunkle Schalttafel oder toter Bildschirm. */
const panel = (c, face, lamp) => (g, r) => {
  box(g, 'rgba(0,0,0,.35)', -6, 3, 13, 11);
  box(g, c, -6.5, 2, 13, 11);
  box(g, face, -5.2, 3.4, 7, 6.6);
  line(g, 'rgba(255,255,255,.18)', 0.7, [-4.6, 8.6], [0, 4]);
  for (let k = 0; k < 3; k++)
    box(g, r() < 0.4 ? lamp : 'rgba(0,0,0,.4)', 3.2, 3.8 + k * 2.4, 1.8, 1.2);
};
const net = (c, bead) => (g, r) => {
  for (let k = 0; k < 5; k++) {
    line(g, c, 0.6, [-7 + k * 3.4, 1], [-4 + k * 2, 13 - k]);
    line(g, c, 0.6, [-7, 2 + k * 2.4], [7 - k, 3 + k * 2.2]);
  }
  oval(g, bead, -4 + r() * 8, 9, 1.4);
  oval(g, bead, 2, 5, 1.1);
};
const coral = (c, hi) => (g, r) => {
  for (let k = 0; k < 4; k++) {
    const x = -5 + k * 3.2,
      h = 5 + r() * 6;
    line(g, c, 1.8, [x, 16], [x + r() * 2 - 1, 16 - h]);
    line(g, c, 1.2, [x, 16 - h * 0.5], [x + 2.4, 16 - h * 0.8]);
    oval(g, hi, x + 0.2, 16 - h, 1.2);
  }
};
/** Geweih oder Hörner an der Mauer. */
const antler = (c) => (g) => {
  for (const s of [-1, 1]) {
    line(g, c, 1.5, [s, 11], [s * 4.4, 8], [s * 6, 2.6]);
    line(g, c, 1.1, [s * 3.4, 8.6], [s * 3.2, 4]);
  }
  oval(g, '#cfc3aa', 0, 11.6, 2, 2.6);
  box(g, '#2a1f18', -1.3, 11, 0.9, 0.9);
  box(g, '#2a1f18', 0.5, 11, 0.9, 0.9);
};
const frieze = (c) => (g) => {
  box(g, c, -8, 3, 16, 0.9);
  box(g, c, -8, 10.6, 16, 0.9);
  for (let k = 0; k < 2; k++) {
    const x = -7.4 + k * 8;
    line(g, c, 1, [x, 9.4], [x, 5], [x + 5.4, 5], [x + 5.4, 8.4], [x + 2.4, 8.4], [x + 2.4, 6.8]);
  }
};
const drum = (c, hi) => (g) => {
  oval(g, 'rgba(0,0,0,.28)', 0, 4, 7, 2.6);
  box(g, c, -5, -2.4, 10, 6);
  for (let k = 0; k < 4; k++) box(g, 'rgba(0,0,0,.16)', -4 + k * 2.6, -2.4, 0.8, 6);
  oval(g, hi, 0, -2.4, 5, 1.8);
};
const rope = (c, hi) => (g) => {
  for (let k = 3; k > 0; k--) {
    ring(g, 'rgba(0,0,0,.3)', 1.6, 0, 2.6, k * 1.9, k * 1.4);
    ring(g, k % 2 ? c : hi, 1.2, 0, 1.8, k * 1.9, k * 1.4);
  }
  line(g, c, 1.2, [5.4, 2], [8, 4.4]);
};
const crystals = (c, hi) => (g, r) => {
  oval(g, 'rgba(0,0,0,.2)', 0, 4, 6, 1.8);
  for (const [x, h] of [
    [-3, 4 + r() * 2],
    [0, 6 + r() * 2],
    [3.4, 3 + r() * 2],
  ]) {
    poly(g, c, [x - 1.8, 4], [x, 4 - h], [x + 1.8, 4]);
    line(g, hi, 0.7, [x, 4 - h], [x - 0.6, 3.6]);
  }
};
const hazard = () => (g) => {
  box(g, '#3a3a40', -8, 11.4, 16, 3);
  for (let k = 0; k < 4; k++)
    poly(
      g,
      '#a8842c',
      [-8 + k * 4, 14.4],
      [-6 + k * 4, 14.4],
      [-4.4 + k * 4, 11.4],
      [-6.4 + k * 4, 11.4],
    );
};
const grille = (c, d) => (g) => {
  box(g, c, -6, -3, 12, 7);
  for (let k = 0; k < 4; k++) box(g, d, -4.8, -2 + k * 1.6, 9.6, 0.8);
};

/** Stil → Wandstücke und Bodenstücke. */
const THEMES = {
  moss: {
    wall: [vines('#3f6a34', '#6aa848'), vines('#5a4a34'), slab('#5a6a58', '#8ab87a')],
    floor: [
      tuft('#4a8a3c', '#7ab858'),
      shrooms('#a86a4a', '#f0dcc0'),
      pebbles('#6a7a68', '#9aac94'),
      crack('rgba(10,24,12,.5)'),
    ],
  },
  dune: {
    wall: [slab('#a8844c', '#6a4a24'), banner('#8a4a34', '#6a3426')],
    floor: [
      drift('rgba(224,190,122,.6)', 'rgba(248,222,160,.6)'),
      shards('#a8603c', '#e0b070'),
      bones('#d8ccaa'),
      pebbles('#9a8058', '#d0b484'),
    ],
  },
  tide: {
    wall: [coral('#b0607a', '#e09aa8'), net('#8a9a94', '#c8d8d4'), vines('#2f7a68', '#4aa88a')],
    floor: [
      shells('#d8c0b0', '#9a7a70'),
      star('#c07a54', '#e8b48a'),
      pebbles('#5a7a88', '#9abccc'),
      tuft('#2f7a68', '#58b094'),
    ],
  },
  ash: {
    wall: [chain('#7a6a68'), stain('rgba(14,8,10,.4)'), banner('#4a2a2c', '#341c20')],
    floor: [
      drift('rgba(110,100,108,.55)', 'rgba(160,150,156,.5)'),
      bones('#b0a49c'),
      crack('rgba(12,6,8,.6)'),
      pebbles('#4a3c40', '#7a686c'),
    ],
  },
  frost: {
    wall: [
      teeth('rgba(190,226,244,.85)', '#ffffff'),
      teeth('rgba(160,206,232,.8)', '#e8f8ff'),
      chain('#8aa4b4'),
    ],
    floor: [
      drift('rgba(224,238,248,.7)', 'rgba(255,255,255,.75)'),
      crystals('rgba(150,206,236,.85)', '#f0fbff'),
      crack('rgba(230,248,255,.5)'),
      bones('#c8d4dc'),
    ],
  },
  bog: {
    wall: [vines('#4a4028'), shrooms('#7a5a8a', '#d0b8dc'), vines('#46562c', '#7a8a40')],
    floor: [
      tuft('#5a6430', '#8a9448'),
      shrooms('#8a6a9a', '#e0ccec'),
      bones('#b8b490'),
      pebbles('#4c5236', '#7c8258'),
    ],
  },
  ruin: {
    wall: [
      banner('#7a3438', '#5a2428', (g) => ring(g, '#c0a060', 1, 0.6, 7, 2.2)),
      chain('#8a6a50'),
      slab('#6e685e', '#a89a80'),
    ],
    floor: [
      blade('#9a8474', '#5a3c2c'),
      pebbles('#7a7468', '#aaa494'),
      crack('rgba(20,16,12,.5)'),
      bones('#c0b49c'),
    ],
  },
  sky: {
    wall: [
      banner('#6a78b0', '#525e94', (g) => star('#e8dca0', '#fff')(g, () => 0.9)),
      frieze('rgba(210,200,140,.55)'),
      vines('#8a90b8'),
    ],
    floor: [
      feathers('#e8ecf8', '#a0a8c8'),
      drift('rgba(240,240,255,.4)', 'rgba(255,255,255,.5)'),
      crack('rgba(50,56,100,.4)'),
      drum('#b0b4cc', '#d4d8ea'),
    ],
  },
  cave: {
    wall: [vines('#5a4838'), teeth('#4a4048', '#6e626a')],
    floor: [
      pebbles('#5e545c', '#8e828a'),
      bones('#b8ac9c'),
      shrooms('#7a6a8a', '#d8cce4'),
      crack('rgba(0,0,0,.35)'),
    ],
  },
  mammoth: {
    wall: [antler('#b8a888'), vines('#5a4430'), teeth('rgba(180,214,230,.7)', '#f0faff')],
    floor: [
      bones('#d0c4a8'),
      pebbles('#6a5846', '#9a8468'),
      tuft('#7a6238', '#a88c54'),
      crack('rgba(16,10,6,.5)'),
    ],
  },
  labyr: {
    wall: [
      frieze('rgba(200,160,90,.6)'),
      vines('#5a7038', '#8aa050'),
      banner('#7a3448', '#5a2636', (g) => ring(g, '#d8b060', 1, 0.6, 7, 2.2)),
    ],
    floor: [
      shards('#b8683c', '#2c1c18'),
      drum('#a89c88', '#cfc4ae'),
      pebbles('#8a8070', '#b8ac98'),
      crack('rgba(20,14,20,.5)'),
    ],
  },
  nebel: {
    wall: [net('#8a8068', '#b8a878'), chain('#6a7078'), coral('#5a7a78', '#90b0a8')],
    floor: [
      rope('#8a7048', '#b09464'),
      shells('#b8b0a4', '#706860'),
      bones('#c0c0b4'),
      star('#8a6a5c', '#c0a08c'),
    ],
  },
  mine: {
    wall: [
      pipe('#8a5a3c', '#c08a5c', '#5a3a28'),
      pipe('#5c5a5e', '#8e8a8e', '#3a383c'),
      panel('#4a3a30', '#1c1816', '#a86a30'),
    ],
    floor: [
      pebbles('#1e1a1c', '#4a444a'),
      gear('#6a5240'),
      stain('rgba(8,6,8,.35)'),
      crack('rgba(0,0,0,.45)'),
    ],
  },
  plant: {
    wall: [pipe('#4a5a68', '#7c90a0', '#2e3a44'), panel('#3c4854', '#141c24', '#b08a34'), hazard()],
    floor: [
      stain('rgba(6,10,14,.35)'),
      papers('#c0bca8', '#6a6a68'),
      gear('#56626c'),
      pebbles('#4a545c', '#7e8a92'),
    ],
  },
  tv: {
    wall: [
      panel('#38343c', '#121016', '#7a4a5a'),
      slab('#8a6a7a', '#e0c8d0'),
      pipe('#4a4650', '#726c7a', '#2c2a32'),
    ],
    floor: [
      papers('#d0ccc4', '#7a7680'),
      rope('#26242c', '#3e3a46'),
      stain('rgba(40,26,18,.35)'),
      papers('#c8b8c0', '#6a5a66'),
    ],
  },
  reactor: {
    wall: [panel('#465064', '#10141e', '#5a7aa0'), pipe('#5a6478', '#8c98b0', '#363e4e'), hazard()],
    floor: [
      grille('#3c4456', '#1a1e28'),
      crack('rgba(6,8,16,.55)'),
      papers('#b8bcc8', '#5c6478'),
      pebbles('#4a5264', '#8490a8'),
    ],
  },
};
/** Für Tests: Stile mit eigener Ausstattung. */
export const DECOR_PALS = Object.keys(THEMES);

/** Stellen und Stücke eines Dungeons, einmal je Welt bestimmt: `[x, y, malen, Startwert, Kachel, Art]`. */
export function decorOf(w) {
  if (w.decor) return w.decor;
  const out = (w.decor = []),
    d = w.def,
    T = d?.rooms && THEMES[d.pal];
  if (!T) return out;
  const at = (x, y) => w.t[y * w.w + x],
    busy = [
      ...w.chests.map((c) => [Math.floor(c.x), Math.floor(c.y)]),
      ...(w.blocks || []).map((b) => [b.x, b.y]),
    ];
  Object.keys(d.rooms).forEach((k, n) => {
    // Bossräume und Hallen malen ihren Boden selbst
    if (d.rooms[k].boss) return;
    const [rx, ry] = k.split(',').map(Number),
      ox = rx * RW,
      oy = ry * RH,
      r = rng(n * 97 + d.pal.length * 13 + d.gw + 5),
      puzzle = !!d.rooms[k].pz,
      hall = d.rooms[k].pz === 'halle' || d.rooms[k].of;
    /** Zieht `max` Stellen mit Abstand; jedes Stück kommt vor, bevor sich eins wiederholt. */
    const place = (spots, parts, max, gap, kind) => {
      const used = [],
        off = Math.floor(r() * parts.length);
      while (spots.length && used.length < max) {
        const [x, y] = spots.splice(Math.floor(r() * spots.length), 1)[0];
        if (used.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < gap)) continue;
        out.push([
          x,
          y,
          parts[(off + used.length) % parts.length],
          1 + Math.floor(r() * 1e6),
          at(x, y),
          kind,
        ]);
        used.push([x, y]);
      }
    };
    const wall = [],
      floor = [];
    for (let x = ox + 2; x < ox + RW - 2; x++)
      if (at(x - 1, oy) === DW && at(x, oy) === DW && at(x + 1, oy) === DW && at(x, oy + 1) === FO)
        wall.push([x, oy]);
    for (let y = oy + 1; y < oy + RH - 1; y++)
      for (let x = ox + 1; x < ox + RW - 1; x++) {
        const edge = x === ox + 1 || x === ox + RW - 2 || y === oy + 1 || y === oy + RH - 2;
        if (!edge || at(x, y) !== FO || w.g[y * w.w + x] !== FO) continue;
        // freie Nachbarschaft: kein Durchgang, kein Schalter, keine Fackel, kein Wasser
        let ok = !busy.some(([a, b]) => Math.abs(a - x) < 2 && Math.abs(b - y) < 2);
        for (let b = -1; b < 2 && ok; b++)
          for (let a = -1; a < 2; a++) {
            const u = x + a - ox,
              v = y + b - oy,
              rim = !u || !v || u === RW - 1 || v === RH - 1;
            // im Mauerring muss Mauer stehen (kein Durchgang), sonst freier Boden
            if (at(x + a, y + b) !== (rim ? DW : FO)) ok = false;
          }
        if (ok) floor.push([x, y]);
      }
    place(wall, T.wall, 4, 3, 'wall');
    if (!hall) place(floor, T.floor, puzzle ? 2 : 5, 4, 'floor');
  });
  return out;
}

/**
 * Offener Durchgang: helle Schwelle und Pfosten mit dem Farbton des Ortes. Ohne sie war eine offene Tür in einer großen
 * Halle nur ein blasser Streifen in der Mauer.
 */
function doorway(g, w, x, y) {
  const p = w.pal,
    X = x * TS,
    Y = y * TS,
    side = x % RW === 0 || x % RW === RW - 1; // Durchgang nach links oder rechts
  box(g, 'rgba(255,240,200,.2)', X, Y, TS, TS);
  for (const s of [-1, 1]) {
    const a = side ? X : X + (s < 0 ? -5 : TS),
      b = side ? Y + (s < 0 ? -6 : TS) : Y,
      dx = side ? TS : 5,
      dy = side ? 6 : TS;
    box(g, 'rgba(0,0,0,.4)', a, b + 1, dx, dy);
    box(g, p.wt, a, b, dx, dy);
    box(g, 'rgba(255,244,214,.34)', a, b, dx, side ? 1.6 : dy);
    box(g, p.ac, a + dx / 2 - 1.2, b + dy / 2 - 1, 2.4, 2.4);
  }
}

/** Malt die Stücke im Ausschnitt (Kacheln) in die Bodenebene; verschwundene Mauern und Böden bleiben leer. */
export function drawDecor(g, w, x0, y0, x1, y1) {
  for (const d of w.doors || [])
    if (d.ty === 'o')
      for (const [x, y] of d.tiles)
        if (x >= x0 - 1 && y >= y0 - 1 && x <= x1 + 1 && y <= y1 + 1) doorway(g, w, x, y);
  for (const [x, y, paint, seed, tile, kind] of decorOf(w)) {
    if (x < x0 - 1 || y < y0 - 2 || x > x1 + 1 || y > y1 + 1) continue;
    if (w.t[y * w.w + x] !== tile) continue;
    g.save();
    g.translate((x + 0.5) * TS, kind === 'wall' ? y * TS : (y + 0.5) * TS);
    // Bodenstücke treten zurück, damit Funde und Gefahren immer mehr leuchten
    g.globalAlpha = kind === 'wall' ? 0.9 : 0.78;
    if (kind === 'floor') g.scale(1.2, 1.2);
    paint(g, rng(seed));
    g.restore();
  }
}
