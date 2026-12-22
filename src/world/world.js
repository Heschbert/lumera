/** Welt-Grundgerüst, Farbpaletten der Regionen und gespeicherte Kachel-Änderungen. */
import { game } from '../core/state.js';

export function mkWorld(id, w, h, gr) {
  return {
    id,
    w,
    h,
    t: new Uint8Array(w * h).fill(gr),
    g: new Uint8Array(w * h).fill(gr),
    lm: [],
    ents: [],
    npcs: [],
    chests: [],
    signs: [],
  };
}

export const PAL = {
  moss: {
    f1: '#5c8050',
    f2: '#557849',
    w: '#2e4a2e',
    wt: '#78a85c',
    ac: '#9fd86a',
    dark: 0.25,
    name: 'Moostempel',
  },
  dune: {
    f1: '#cfa86b',
    f2: '#c49d61',
    w: '#86663a',
    wt: '#e1bf80',
    ac: '#ffcf6a',
    dark: 0.05,
    name: 'Dünengewölbe',
  },
  tide: {
    f1: '#467fa8',
    f2: '#41789f',
    w: '#1f4466',
    wt: '#6fb8e0',
    ac: '#7fe0ff',
    dark: 0.4,
    name: 'Gezeitenschrein',
  },
  ash: {
    f1: '#53456a',
    f2: '#4b3f61',
    w: '#271d36',
    wt: '#7a62a0',
    ac: '#ff7a5c',
    dark: 0.62,
    name: 'Aschenturm',
  },
  mammoth: {
    f1: '#7a6450',
    f2: '#735e4a',
    w: '#3a2c22',
    wt: '#9a8068',
    ac: '#ffb040',
    dark: 0.3,
    name: 'Bärenhöhle',
  },
  labyr: {
    f1: '#cdbf9c',
    f2: '#c5b794',
    w: '#6a5a3a',
    wt: '#e0d0a8',
    ac: '#ffb040',
    dark: 0.28,
    name: 'Tempelberg',
  },
  nebel: {
    f1: '#5a7a80',
    f2: '#54727a',
    w: '#22343c',
    wt: '#8ab0b8',
    ac: '#7fe0d0',
    dark: 0.45,
    name: 'Nebelgrotte',
  },
  mine: {
    f1: '#6a625c',
    f2: '#645c56',
    w: '#2a2420',
    wt: '#8a7a6a',
    ac: '#ffb040',
    dark: 0.42,
    name: 'Zeche',
  },
  plant: {
    f1: '#8a8a94',
    f2: '#84848e',
    w: '#34343e',
    wt: '#b0b0c0',
    ac: '#fff070',
    dark: 0.4,
    name: 'Kraftwerk',
  },
  tv: {
    f1: '#3a3c4a',
    f2: '#363844',
    w: '#16161e',
    wt: '#6a6e8a',
    ac: '#ff40c0',
    dark: 0.38,
    name: 'Fernsehturm',
  },
  reactor: {
    f1: '#56639c',
    f2: '#505c94',
    w: '#141830',
    wt: '#7a8cc8',
    ac: '#40e0ff',
    dark: 0.3,
    name: 'Sternenreaktor',
  },
  frost: {
    f1: '#a8c8dc',
    f2: '#9fc0d6',
    w: '#3a5a78',
    wt: '#d8ecf8',
    ac: '#bfe6ff',
    dark: 0.15,
    name: 'Frostfeste',
  },
  bog: {
    f1: '#5a6a3c',
    f2: '#546436',
    w: '#2a321a',
    wt: '#7a8a50',
    ac: '#c8e070',
    dark: 0.5,
    name: 'Moorgrund',
  },
  ruin: {
    f1: '#9a8a74',
    f2: '#93836c',
    w: '#4a3e30',
    wt: '#c4b49a',
    ac: '#ffb24a',
    dark: 0.3,
    name: 'Ruinenhalle',
  },
  sky: {
    f1: '#d8d0f0',
    f2: '#d0c8ea',
    w: '#6a5a9a',
    wt: '#f4f0ff',
    ac: '#ffe9a8',
    dark: 0.05,
    name: 'Himmelsstiege',
  },
  cave: {
    f1: '#6a5e58',
    f2: '#645852',
    w: '#2e2824',
    wt: '#8a7c70',
    ac: '#ffd24a',
    dark: 0.45,
    name: 'Höhle',
  },
};

export function applySaved(w) {
  const m = game.S.tiles[w.id];
  if (m)
    for (const i in m) {
      w.t[+i] = m[i];
    }
}
