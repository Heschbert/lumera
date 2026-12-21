/**
 * Höhlen der Epochen (#91): Jede Epoche bekommt eine kleine Höhle mit einem Schieberätsel und einer
 * wertvollen Belohnung (Herzstück oder Lichtsplitter). Vorher gab es Höhlen nur in Lumera.
 * `addEpochCaves(DUN)` legt die Höhlen `k_<epoche>` an (je ein eigenes Schieberätsel, `PUZ`); `placeEpochCave(w)` setzt beim Erzeugen der Epoche den Eingang auf eine offene
 * Wiese abseits des Zeitstrudels und des sicheren Bereichs – fest, aus der Karte bestimmt.
 */
import { BU, CV, PALI, RO, SOLID } from './tiles.js';

/** Eigene Schieberätsel je Epoche (Lösbarkeit und Einzigartigkeit prüfen tests/unit/puzzles*.test.js). */
const PUZ = {
  stone: [
    '.............',
    '..S.......S..',
    '.....___.....',
    '.............',
    '...B..B..B...',
    '.............',
    '..S...%...S..',
    '.............',
    '.............',
  ],
  anti: [
    '......%......',
    '.S.S.S.S.S.S.',
    '.............',
    '..B.......B..',
    '.............',
    '....._._.....',
    '.............',
    '.S.........S.',
    '.............',
  ],
  sea: [
    '.............',
    '...B.....B...',
    '..S.......S..',
    '......%......',
    '.............',
    '....S...S....',
    '....._._.....',
    '.............',
    '.............',
  ],
  steam: [
    '......%......',
    '.B...S...B...',
    '.....S.......',
    '.............',
    '..___........',
    '.............',
    '........B....',
    '.....S.......',
    '.............',
  ],
  elec: [
    '......%......',
    '.............',
    '...S.....S...',
    '....B...B....',
    '.............',
    '...S.....S...',
    '..._....._...',
    '.............',
    '.............',
  ],
  city: [
    '......%......',
    '.S.S.....S.S.',
    '.............',
    '..B..B..B....',
    '.............',
    '.S._.S.S._.S.',
    '.............',
    '......_......',
    '.............',
  ],
  space: [
    '......%......',
    '.............',
    '._.......S...',
    '.....B.......',
    '...S...S.....',
    '.......B.....',
    '.S........_..',
    '.............',
    '.............',
  ],
};
export const ECAVES = {
  stone: 'heart',
  anti: 'shard',
  sea: 'heart',
  steam: 'shard',
  elec: 'heart',
  city: 'shard',
  space: 'heart',
};

/** Höhlen-Dungeons der Epochen anlegen (nach den Lumera-Höhlen). */
export function addEpochCaves(DUN) {
  Object.entries(ECAVES).forEach(([ep, prize]) => {
    DUN['k_' + ep] = {
      gw: 1,
      gh: 1,
      st: '0,0',
      pal: 'cave',
      cave: 1,
      rooms: { '0,0': { pz: 'plates', pzChest: prize, m: PUZ[ep] } },
      doors: [],
    };
  });
}

/** Eingang der Höhle in Epoche `w` setzen (einmal beim Erzeugen; liefert den Platz oder null). */
export function placeEpochCave(w) {
  if (!ECAVES[w.id] || w.ent.some((e) => e.d === 'k_' + w.id)) return null;
  const free = (x, y) =>
    x > 1 && y > 1 && x < w.w - 2 && y < w.h - 2 && !SOLID.has(w.t[y * w.w + x]);
  const S = w.safe,
    V = w.vortex || { x: -99, y: -99 };
  // Erreichbarkeit: Breitensuche vom Strudel; Tore (öffnen sich in der Geschichte) und Büsche zählen als frei
  const pass = (i) => !SOLID.has(w.t[i]) || w.t[i] === PALI || w.t[i] === BU;
  const dist = new Int32Array(w.w * w.h).fill(-1),
    q = [V.y * w.w + V.x];
  if (V.x < 0) return null;
  dist[q[0]] = 0;
  for (let h = 0; h < q.length; h++) {
    const i = q[h];
    for (const o of [1, -1, w.w, -w.w]) {
      const j = i + o;
      if (j < 0 || j >= dist.length || dist[j] >= 0 || !pass(j)) continue;
      dist[j] = dist[i] + 1;
      q.push(j);
    }
  }
  let best = null;
  for (let y = 4; y < w.h - 5; y++)
    for (let x = 4; x < w.w - 4; x++) {
      const d = dist[(y + 1) * w.w + x];
      if (d < 14) continue;
      if (S && x >= S.x0 - 2 && x < S.x1 + 2 && y >= S.y0 - 2 && y < S.y1 + 2) continue;
      if (w.ent.some((e) => Math.abs(e.x - x) + Math.abs(e.y - y) < 8)) continue;
      if ((w.npcs || []).some((n) => Math.abs(n.x - x) < 4 && Math.abs(n.y - y) < 4)) continue;
      // offener Platz: 5 × 5 frei, damit der Felsrahmen keinen Weg versperrt
      let ok = true;
      for (let b = -2; b <= 2 && ok; b++)
        for (let a = -2; a <= 2 && ok; a++) ok = free(x + a, y + b);
      if (!ok) continue;
      // möglichst weit vom Strudel weg (Belohnung fürs Erkunden)
      if (!best || d > best.d) best = { x, y, d };
    }
  if (!best) return null;
  const { x, y } = best;
  for (let b = y - 1; b <= y; b++) for (let a = x - 1; a <= x + 1; a++) w.t[b * w.w + a] = RO;
  w.t[y * w.w + x] = CV;
  w.ent.push({ x, y, d: 'k_' + w.id, cave: 1 });
  return { x, y };
}
