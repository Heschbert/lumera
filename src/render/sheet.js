/** Vorgezeichnete Bilder für große Bauwerke: einmal malen, dann nur noch kopieren. */
import { RES } from '../core/config.js';

/** Leeres Bild für den Ausschnitt ab (x, y) in Weltpixeln: [Leinwand, Zeichner in Weltkoordinaten]. */
export function sheet(x, y, w, h) {
  const c = document.createElement('canvas');
  c.width = w * RES;
  c.height = h * RES;
  const g = c.getContext('2d');
  g.scale(RES, RES);
  g.translate(-x, -y);
  return [c, g];
}
