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
};

export function applySaved(w) {
  const m = game.S.tiles[w.id];
  if (m)
    for (const i in m) {
      w.t[+i] = m[i];
    }
}
