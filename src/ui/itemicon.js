/**
 * Kleine Pixel-Symbole für Ausrüstung, je Art in der Farbe der Seltenheit.
 * Gezeichnet auf ein 16×16-Raster und dann vergrößert.
 */
import { RARITY } from '../game/loot.js';

/** Formen je Art: Liste von Rechtecken [x, y, b, h] im 16er-Raster. */
const SHAPE = {
  weapon: [
    [7, 1, 2, 9],
    [4, 10, 8, 2],
    [7, 12, 2, 3],
  ],
  body: [
    [2, 3, 4, 4],
    [10, 3, 4, 4],
    [4, 3, 8, 11],
  ],
  amulet: [
    [3, 1, 1, 6],
    [12, 1, 1, 6],
    [4, 7, 2, 2],
    [10, 7, 2, 2],
    [6, 9, 4, 5],
  ],
  ring: [
    [5, 4, 6, 2],
    [4, 6, 2, 6],
    [10, 6, 2, 6],
    [5, 12, 6, 2],
    [6, 2, 4, 2],
  ],
};

/**
 * Symbol als Canvas.
 * @param {{s:string, r:number}|null} it Gegenstand oder null für leeres Feld
 * @param {number} z Vergrößerung
 * @param {string} [kind] Art, falls das Feld leer ist (blasser Umriss)
 */
export function itemIcon(it, z = 3, kind) {
  const c = document.createElement('canvas');
  c.width = c.height = 16 * z;
  c.className = 'icon';
  const g = c.getContext('2d');
  const k = it ? it.s : kind;
  const rects = SHAPE[k];
  if (!rects) return c;
  g.scale(z, z);
  g.fillStyle = it ? '#1a1a22' : 'rgba(255,255,255,.12)';
  for (const [x, y, w, h] of rects) g.fillRect(x - 0.5, y - 0.5, w + 1, h + 1);
  if (!it) return c;
  g.fillStyle = RARITY[it.r].col;
  for (const [x, y, w, h] of rects) g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(255,255,255,.45)';
  const [x, y] = rects[0];
  g.fillRect(x, y, 1, 1);
  return c;
}
