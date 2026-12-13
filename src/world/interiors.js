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

/** Haustüren im Dorf (Kachel der Tür) → Innenraum. */
export const HOUSE_DOORS = {
  '43,55': 'brann',
  '57,55': 'shop',
  '56,67': 'smithy',
  '43,66': 'pim',
  '41,72': 'beiz',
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
    npcs: [{ id: 'ida', x: 9.5, y: 4.5, name: 'Ida', col: '#8a6aa0', hair: '#c0a080' }],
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
  beiz: {
    name: 'BEIZ',
    w: 24,
    h: 11,
    club: true,
    pal: { f1: '#1c1630', f2: '#221a3a', w: '#0e0a1c', wt: '#5a3aa0', ac: '#ff4ad0', dark: 0.3 },
    props: [
      ['bar', 2, 3, 7, 1],
      ['bottles', 2, 1, 7, 1],
      ['speaker', 12, 1, 1, 1],
      ['dj', 14, 2, 3, 1],
      ['speaker', 18, 1, 1, 1],
      ['slots', 20, 1, 3, 1],
      ['cards', 19, 6, 2, 2],
      ['sofa', 2, 8, 3, 1],
      ['crates', 1, 6, 1, 1],
      ['plant', 22, 8, 1, 1],
      ['dance', 11, 4, 8, 4, 0],
    ],
    acts: { '20,1': 'slots', '21,1': 'slots', '22,1': 'slots', '19,6': 'cards', '20,6': 'cards' },
    npcs: [
      { id: 'rocco', x: 5.5, y: 2.3, name: 'Rocco', col: '#2a2a3a', hair: '#1a1a1a' },
      { id: 'djflux', x: 15.5, y: 1.4, name: 'DJ Flux', col: '#ff4ad0', hair: '#4ae0ff' },
      { id: 'vera', x: 21.5, y: 7, name: 'Vera', col: '#a02a3a', hair: '#1a1a1a' },
      { id: 'zora', x: 13, y: 5.5, name: 'Zora', col: '#e0a020', hair: '#2a1a10' },
      { id: 'fenja', x: 16.5, y: 6.5, name: 'Fenja', col: '#3ac0a0', hair: '#e8e0c0' },
      { id: 'tarik', x: 12.5, y: 7.4, name: 'Tarik', col: '#4a6ae0', hair: '#1a1a1a' },
      { id: 'sid', x: 2, y: 6.6, name: 'Sid', col: '#2a2a2a', hair: '#3a3a3a' },
      { id: 'bodo', x: 8.5, y: 8.2, name: 'Bodo', col: '#6a4a2a', hair: '#3a2a1a' },
    ],
  },
};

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
  const ex = Math.floor(r.w / 2);
  set(ex, r.h - 1, EX);
  for (const [k, x, y, pw, ph, solid = 1] of r.props) {
    if (solid) for (let b = y; b < y + ph; b++) for (let a = x; a < x + pw; a++) set(a, b, LM);
    w.lm.push({ k: 'in_' + k, x, y, pw, ph });
  }
  w.acts = r.acts || {};
  w.npcs = r.npcs.map((n) => ({ ...n }));
  w.start = { x: ex + 0.5, y: r.h - 1.6 };
  w.ent = [];
  w.doors = [];
  return w;
}

/** Innenraum hinter der Tür an (tx, ty), oder null. */
export const interiorAt = (tx, ty) => HOUSE_DOORS[tx + ',' + ty] || null;
