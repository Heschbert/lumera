/**
 * Begehbare Häuser. Jedes Haus ist eine kleine eigene Welt (id `in:<name>`)
 * mit Wänden, Holzboden, Möbeln und Bewohnern. Ausgang unten in der Mitte;
 * wer hinausgeht, steht wieder vor der Haustür im Dorf.
 *
 * Möbel sind feste Kacheln (LM) mit Zeichnungen aus render/tileart.js
 * (`INTERIOR`). `acts` verknüpft Kacheln mit Handlungen (Bett, Automat, …).
 */
import { DW, EX, FO, LM } from './tiles.js';
import { mkWorld } from './world.js';
import { SCROLLS_ROOM } from './aurelia.js';
import { BRIDGE_ROOM } from './lumen.js';
import { MUSEUM_ROOM } from './museum.js';

/** Haustüren im Dorf (Kachel der Tür) → Innenraum. */
const HOUSE_DOORS = {
  '39,55': 'brann',
  '45,55': 'pim',
  '58,59': 'shop',
  '43,66': 'herb',
  '56,67': 'smithy',
  '53,71': 'archive',
  '41,72': 'beiz',
  '26,56': 'arms', // Waffenübungsplatz (game/arms.js), kein Innenraum
};

const WOOD = {
  f1: '#a8794a',
  f2: '#9e7044',
  w: '#5a3a22',
  wt: '#8a5a36',
  ac: '#ffd77a',
  dark: 0,
};

const ROOMS = {
  museum: MUSEUM_ROOM,
  scrolls: SCROLLS_ROOM,
  bruecke: BRIDGE_ROOM,
  brann: {
    name: 'Branns Haus',
    w: 16,
    h: 11,
    pal: { ...WOOD },
    props: [
      ['bed', 2, 2, 1, 2],
      ['fireplace', 7, 1, 2, 1],
      ['table', 10, 4, 2, 2],
      ['shelf', 12, 1, 2, 1],
      ['rug', 5, 5, 4, 3, 0],
      ['window', 3, 0, 1, 1, 0],
      ['window', 11, 0, 1, 1, 0],
      ['plant', 14, 8, 1, 1],
    ],
    acts: { '2,2': 'bed', '2,3': 'bed' },
    npcs: [{ id: 'ida', x: 9.5, y: 4.5, name: 'Irma', col: '#8a6aa0', hair: '#c0a080' }],
  },
  shop: {
    name: 'Mavis Laden',
    w: 16,
    h: 11,
    pal: { ...WOOD, f1: '#b08a5a', f2: '#a68050' },
    props: [
      ['counter', 4, 4, 8, 1],
      ['goods', 2, 1, 4, 1],
      ['goods', 10, 1, 4, 1],
      ['barrel', 1, 7, 1, 1],
      ['barrel', 14, 7, 1, 1],
      ['crates', 13, 4, 2, 1],
      ['rug', 6, 6, 4, 2, 0],
    ],
    npcs: [{ id: 'mavi', x: 7.5, y: 3.3, name: 'Mavi', col: '#c0457a', hair: '#3a2418' }],
  },
  smithy: {
    name: 'Hadras Schmiede',
    w: 16,
    h: 11,
    pal: { ...WOOD, f1: '#7a7480', f2: '#716b77', w: '#3a3438', wt: '#5a5058' },
    props: [
      ['weapons', 2, 1, 4, 1],
      ['armor', 12, 2, 1, 1],
      ['armor', 14, 2, 1, 1],
      ['bench', 7, 1, 3, 1],
      ['coal', 2, 7, 2, 1],
      ['barrel', 14, 7, 1, 1],
    ],
    npcs: [{ id: 'kasimir', x: 8.5, y: 3, name: 'Kasimir', col: '#6a5040', hair: '#d0a060' }],
  },
  pim: {
    name: 'Pims Zuhause',
    w: 16,
    h: 11,
    pal: { ...WOOD, f1: '#b89060', f2: '#ad8656' },
    props: [
      ['stove', 2, 1, 2, 1],
      ['table', 6, 4, 2, 2],
      ['bed', 12, 2, 1, 2],
      ['bed', 14, 2, 1, 2],
      ['toys', 11, 7, 2, 1, 0],
      ['window', 8, 0, 1, 1, 0],
      ['plant', 1, 8, 1, 1],
    ],
    acts: { '2,1': 'stove', '3,1': 'stove' },
    npcs: [{ id: 'mara', x: 3.5, y: 2.6, name: 'Mara', col: '#c06a3a', hair: '#5a3018' }],
  },
  herb: {
    name: 'Wennas Kräuterstube',
    w: 16,
    h: 11,
    pal: { ...WOOD, f1: '#9a8a5a', f2: '#918152', w: '#3e3a22', wt: '#6a6238' },
    props: [
      ['shelf', 2, 1, 3, 1],
      ['counter', 6, 4, 5, 1],
      ['plant', 12, 1, 1, 1],
      ['plant', 14, 1, 1, 1],
      ['bed', 13, 5, 1, 2],
      ['stove', 2, 7, 2, 1],
      ['barrel', 14, 8, 1, 1],
      ['rug', 6, 6, 4, 2, 0],
      ['window', 8, 0, 1, 1, 0],
    ],
    npcs: [{ id: 'wenna', x: 8.5, y: 3.3, name: 'Wenna', col: '#5a7a4a', hair: '#9a9a9a' }],
  },
  archive: {
    name: 'Archiv der Wärter',
    w: 16,
    h: 11,
    pal: { ...WOOD, f1: '#6e6250', f2: '#665a48', w: '#2a2420', wt: '#4a4034' },
    props: [
      ['shelf', 1, 1, 3, 1],
      ['shelf', 5, 1, 3, 1],
      ['shelf', 9, 1, 3, 1],
      ['shelf', 13, 1, 2, 1],
      ['table', 6, 5, 3, 2],
      ['bench', 11, 8, 3, 1],
      ['plant', 1, 8, 1, 1],
      ['rug', 5, 7, 5, 2, 0],
    ],
    npcs: [{ id: 'oswin', x: 7.5, y: 4.3, name: 'Oswin', col: '#3a3a5a', hair: '#e0e0e0' }],
  },
  // Die BEIZ: schmal genug, dass sie zwischen Lebensanzeige (oben links) und Tasten (rechts)
  // ganz zu sehen ist. Oben links nur Deko, Tanzfläche in der Mitte, alles Wichtige frei.
  beiz: {
    name: 'BEIZ',
    w: 18,
    h: 11,
    club: true,
    pal: { f1: '#1c1630', f2: '#221a3a', w: '#0e0a1c', wt: '#5a3aa0', ac: '#ff4ad0', dark: 0.3 },
    props: [
      ['plant', 1, 1, 1, 1],
      ['crates', 2, 1, 2, 1],
      ['speaker', 5, 1, 1, 1],
      ['dj', 6, 2, 3, 1],
      ['speaker', 9, 1, 1, 1],
      ['neon', 6, 0, 3, 1, 0],
      ['bottles', 11, 1, 5, 1],
      ['bar', 11, 3, 5, 1],
      ['slots', 1, 4, 3, 1],
      ['crates', 1, 6, 1, 1],
      ['dance', 5, 4, 6, 4, 0],
      ['cards', 13, 5, 2, 2],
      ['sofa', 1, 8, 3, 1],
      ['boxsack', 15, 8, 1, 1],
      ['prizes', 10, 8, 2, 1],
      ['plant', 16, 1, 1, 1],
    ],
    acts: {
      '1,4': 'slots',
      '2,4': 'slots',
      '3,4': 'slots',
      '13,5': 'cards',
      '14,5': 'cards',
      '15,8': 'boxsack',
      '10,8': 'prizes',
      '11,8': 'prizes',
    },
    npcs: [
      { id: 'rocco', x: 13.5, y: 2.3, name: 'Rocco', col: '#2a2a3a', hair: '#1a1a1a' },
      { id: 'djflux', x: 7.5, y: 1.4, name: 'Dr. Munti', col: '#ff4ad0', hair: '#4ae0ff' },
      { id: 'vera', x: 15.6, y: 6, name: 'Vera', col: '#a02a3a', hair: '#1a1a1a' },
      { id: 'tarik', x: 9.6, y: 6.8, name: 'Tarik', col: '#4a6ae0', hair: '#1a1a1a' },
      { id: 'mark', x: 8, y: 5.5, name: 'Mark Travolta', col: '#ff8a2a', hair: '#1a1a1a', run: 1 },
      { id: 'gebo', x: 2, y: 6.4, name: 'Don Gebo', col: '#3a4a2a', hair: '#c0c0b0', smoke: 1 },
      { id: 'body', x: 13.6, y: 8.4, name: 'Body', col: '#d8d0c0', hair: '#2a1a10' },
      { id: 'bodo', x: 6.4, y: 9, name: 'Bodo', col: '#6a4a2a', hair: '#3a2a1a' },
    ],
  },
};

/** Figur `id` aus dem Raum `name` (Farben und Haare für Szenen, die sie groß zeigen). */
export const roomFolk = (name, id) => ROOMS[name].npcs.find((n) => n.id === id);

/** Baut den Innenraum `name`. `door` ist die Kachel der Haustür im Dorf. */
export function genInterior(name) {
  const r = ROOMS[name];
  const w = mkWorld('in:' + name, r.w, r.h, FO);
  w.inside = name;
  w.club = !!r.club;
  w.pal = { ...r.pal, name: r.name };
  const set = (x, y, t) => (w.t[y * r.w + x] = t);
  for (let y = 0; y < r.h; y++)
    for (let x = 0; x < r.w; x++)
      if (x === 0 || y === 0 || x === r.w - 1 || y === r.h - 1) set(x, y, DW);
  const ex = r.ex ?? Math.floor(r.w / 2);
  set(ex, r.h - 1, EX);
  for (const [k, x, y, pw, ph, solid = 1] of r.props) {
    if (solid) for (let b = y; b < y + ph; b++) for (let a = x; a < x + pw; a++) set(a, b, LM);
    if (k) w.lm.push({ k: 'in_' + k, x, y, pw, ph });
  }
  w.acts = r.acts || {};
  w.npcs = r.npcs.map((n) => ({ ...n }));
  w.song = r.song;
  w.goal = r.goal;
  w.start = { x: ex + 0.5, y: r.h - 1.6 };
  w.ent = [];
  w.doors = [];
  return w;
}

/** Innenraum hinter der Tür an (tx, ty) der Welt `w`, oder null. Außerhalb von Lumera stehen die Türen in `w.rooms`. */
export const interiorAt = (w, tx, ty) =>
  (w.id === 'over' ? HOUSE_DOORS : w.rooms || {})[tx + ',' + ty] || null;
