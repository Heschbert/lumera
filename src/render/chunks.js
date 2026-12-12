/** Vorgerenderte Kachel-Ebenen in Chunks. Statische Welt wird nur einmal gezeichnet; Änderungen über setTile(). */
import { CH, RES, TS } from '../core/config.js';
import { game } from '../core/state.js';
import { drawGround, drawLandmark, drawObj } from './tileart.js';
import { cx } from './view.js';
import { EN, EX, FO, SOLID, WA } from '../world/tiles.js';

function groundOf(w, x, y) {
  const t = w.t[y * w.w + x];
  return t === WA ? WA : SOLID.has(t) || t === EN || t === EX ? (w.pal ? FO : w.g[y * w.w + x]) : t;
}

function chunkDraw(w, ci, cj, clip) {
  const c = w.chunks[cj * w.cw + ci],
    g = c.getContext('2d'),
    x0 = ci * CH,
    y0 = cj * CH;
  g.setTransform(RES, 0, 0, RES, -x0 * TS * RES, -y0 * TS * RES);
  g.save();
  let ax = x0 - 1,
    ay = y0 - 1,
    bx = x0 + CH,
    by = y0 + CH,
    pad = 0;
  if (clip) {
    g.beginPath();
    g.rect(clip.x * TS, clip.y * TS, clip.w * TS, clip.h * TS);
    g.clip();
    ax = clip.x;
    ay = clip.y;
    bx = clip.x + clip.w - 1;
    by = clip.y + clip.h - 1;
    pad = 1;
  }
  ax = Math.max(0, ax);
  ay = Math.max(0, ay);
  bx = Math.min(w.w - 1, bx);
  by = Math.min(w.h - 1, by);
  for (let y = ay; y <= by; y++)
    for (let x = ax; x <= bx; x++) drawGround(w, g, groundOf(w, x, y), x, y);
  for (let y = Math.max(0, ay - pad); y <= Math.min(w.h - 1, by + pad + 1); y++)
    for (let x = Math.max(0, ax - pad); x <= Math.min(w.w - 1, bx + pad); x++) {
      const t = w.t[y * w.w + x];
      if (t !== WA) drawObj(w, g, t, x, y);
    }
  w.lm.forEach((l) => drawLandmark(g, l));
  if (w.id === 'over' && game.S) {
    const a = [0.28, 0.16, 0.07, 0][Math.min(3, game.S.flames)];
    if (a > 0) {
      g.globalCompositeOperation = 'saturation';
      g.fillStyle = `rgba(128,128,128,${a})`;
      g.fillRect(x0 * TS, y0 * TS, CH * TS, CH * TS);
    }
  }
  g.restore();
}

export function buildLayer(w) {
  w.cw = Math.ceil(w.w / CH);
  w.chh = Math.ceil(w.h / CH);
  w.chunks = [];
  for (let j = 0; j < w.chh; j++)
    for (let i = 0; i < w.cw; i++) {
      const c = document.createElement('canvas');
      c.width = c.height = CH * TS * RES;
      w.chunks.push(c);
    }
  for (let j = 0; j < w.chh; j++) for (let i = 0; i < w.cw; i++) chunkDraw(w, i, j);
  w.layer = true;
}

export function drawLayer(w, sx, sy, ex, ey) {
  const cs = CH * TS;
  for (
    let j = Math.max(0, Math.floor(sy / cs));
    j <= Math.min(w.chh - 1, Math.floor((ey - 0.01) / cs));
    j++
  )
    for (
      let i = Math.max(0, Math.floor(sx / cs));
      i <= Math.min(w.cw - 1, Math.floor((ex - 0.01) / cs));
      i++
    )
      cx.drawImage(w.chunks[j * w.cw + i], i * cs, j * cs, cs + 0.3, cs + 0.3);
}

export function setTile(w, x, y, t, persist) {
  const i = y * w.w + x;
  w.t[i] = t;
  if (persist) {
    (game.S.tiles[w.id] = game.S.tiles[w.id] || {})[i] = t;
  }
  if (!w.chunks) return;
  const clip = { x: x - 1, y: y - 1, w: 3, h: 3 };
  for (let j = Math.floor((y - 1) / CH); j <= Math.floor((y + 1) / CH); j++)
    for (let k = Math.floor((x - 1) / CH); k <= Math.floor((x + 1) / CH); k++) {
      if (j >= 0 && k >= 0 && j < w.chh && k < w.cw) chunkDraw(w, k, j, clip);
    }
}
