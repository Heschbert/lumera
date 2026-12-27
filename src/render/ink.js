/** Pinselstriche für vorgezeichnete Kulissen (render/lairs.js, lairs-lumera.js, decor.js). */
import { cx } from './view.js';

export const box = (g, c, x, y, w, h) => ((g.fillStyle = c), g.fillRect(x, y, w, h));
export const oval = (g, c, x, y, a, b = a) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, 7);
  g.fill();
};
export const ring = (g, c, lw, x, y, a, b = a, from = 0, to = 7) => {
  g.strokeStyle = c;
  g.lineWidth = lw;
  g.beginPath();
  g.ellipse(x, y, a, b, 0, from, to);
  g.stroke();
};
export const line = (g, c, lw, ...p) => {
  g.strokeStyle = c;
  g.lineWidth = lw;
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};
export const poly = (g, c, ...p) => {
  g.fillStyle = c;
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.fill();
};
/** Weicher Schein, live gezeichnet. */
export const glow = (c, x, y, r) => {
  const g = cx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, c);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  cx.fillStyle = g;
  cx.fillRect(x - r, y - r, r * 2, r * 2);
};
