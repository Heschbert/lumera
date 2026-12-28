/** Vorgerenderte Kachel-Ebenen in Chunks. Statische Welt wird nur einmal gezeichnet; Änderungen über setTile(). */
import { caveBase, caveScenes } from './bearcave.js';
import { drawDecor } from './decor.js';
import { bakePale } from './moss.js';
import { CH, RES, TS } from '../core/config.js';
import { game } from '../core/state.js';
import { drawGround, drawLandmark, drawObj } from './tileart.js';
import { cx } from './view.js';
import { EN, EX, FO, SOLID, VOR, WA } from '../world/tiles.js';

function groundOf(w, x, y) {
  const t = w.t[y * w.w + x];
  return t === WA
    ? WA
    : SOLID.has(t) || t === EN || t === EX || t === VOR
      ? w.pal && !w.openSea
        ? FO
        : w.g[y * w.w + x]
      : t;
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
  const bear = w.id === 'mammoth';
  if (bear) caveBase(g, w, ax, ay, bx, by);
  if (w.def) drawDecor(g, w, ax, ay, bx, by);
  if (bear) caveScenes(g, w, ax, ay, bx, by);
  w.lm.forEach((l) => drawLandmark(g, l));
  if (w.id === 'over') bakePale(g, x0 * TS, y0 * TS, CH * TS, CH * TS);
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

/** Höchstzahl gleichzeitig vorgerenderter Chunks (je ca. 1 MB Grafikspeicher). */
const MAX_CHUNKS = 28;

/**
 * Bereitet die Kachel-Ebene einer Welt vor. Chunks werden erst gezeichnet,
 * wenn sie ins Bild kommen, und die am längsten unbenutzten wieder
 * freigegeben – so bleibt der Speicherbedarf auch in der großen Oberwelt klein.
 */
export function buildLayer(w) {
  w.cw = Math.ceil(w.w / CH);
  w.chh = Math.ceil(w.h / CH);
  if (w.chunks) w.chunks.forEach((c) => c && (c.width = 0));
  w.chunks = new Array(w.cw * w.chh).fill(null);
  w.chunkUse = new Array(w.cw * w.chh).fill(0);
  w.chunkTick = 0;
  w.layer = true;
}

function chunk(w, i, j) {
  const k = j * w.cw + i;
  w.chunkUse[k] = ++w.chunkTick;
  if (w.chunks[k]) return w.chunks[k];
  const live = w.chunks.reduce((n, c) => n + (c ? 1 : 0), 0);
  let c = null;
  if (live >= MAX_CHUNKS) {
    // den am längsten unbenutzten Chunk wiederverwenden
    let old = -1;
    for (let q = 0; q < w.chunks.length; q++)
      if (w.chunks[q] && (old < 0 || w.chunkUse[q] < w.chunkUse[old])) old = q;
    c = w.chunks[old];
    w.chunks[old] = null;
    c.getContext('2d').setTransform(1, 0, 0, 1, 0, 0);
    c.getContext('2d').clearRect(0, 0, c.width, c.height);
  } else {
    c = document.createElement('canvas');
    c.width = c.height = CH * TS * RES;
  }
  w.chunks[k] = c;
  chunkDraw(w, i, j);
  return c;
}

/**
 * Bereitet pro Bild höchstens einen Chunk am Bildrand vor, bevor er sichtbar
 * wird. So muss beim Laufen nie mehr als einer auf einmal gezeichnet werden,
 * und nach dem Start füllt sich der Vorrat nach und nach statt mit einem Ruck.
 */
export function prewarmLayer(w, sx, sy, ex, ey) {
  if (!w.chunks) return;
  const live = w.chunks.reduce((n, c) => n + (c ? 1 : 0), 0);
  if (live >= MAX_CHUNKS - 4) return;
  const cs = CH * TS;
  const i0 = Math.max(0, Math.floor(sx / cs) - 1),
    i1 = Math.min(w.cw - 1, Math.floor((ex - 0.01) / cs) + 1),
    j0 = Math.max(0, Math.floor(sy / cs) - 1),
    j1 = Math.min(w.chh - 1, Math.floor((ey - 0.01) / cs) + 1);
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++)
      if (!w.chunks[j * w.cw + i]) {
        chunk(w, i, j);
        return;
      }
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
      cx.drawImage(chunk(w, i, j), i * cs, j * cs, cs + 0.3, cs + 0.3);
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
      if (j >= 0 && k >= 0 && j < w.chh && k < w.cw && w.chunks[j * w.cw + k])
        chunkDraw(w, k, j, clip);
    }
}
