/**
 * Pixel-Art-Sprites.
 *
 * Ein Sprite ist ein Raster aus Zeichen; jedes Zeichen steht für eine Farbe
 * aus der Palette, `.` ist durchsichtig. Beim ersten Gebrauch wird es einmal
 * in ein kleines Canvas gezeichnet (mit automatischem 1-px-Umriss) und danach
 * nur noch kopiert. Varianten (gespiegelt, Treffer-Blitz, andere Palette)
 * werden ebenfalls einmal erzeugt und zwischengespeichert.
 *
 * 1 Sprite-Pixel = 1 Weltpixel (eine Kachel ist 16 Pixel breit).
 */
import { cx } from './view.js';

/** Farbe des automatischen Umrisses. */
export const OUTLINE = '#1a1224';

/** @type {Map<string, {w:number,h:number,rows:string[],pal:Record<string,string>,ax:number,ay:number,outline:string|null}>} */
const defs = new Map();
const cache = new Map();

/**
 * Registriert ein Sprite.
 * @param {string} name
 * @param {string[]} rows gleich lange Zeilen
 * @param {Record<string,string>} pal Zeichen → Farbe
 * @param {{ax?:number, ay?:number, outline?:string|null}} [opt] Ankerpunkt (Standard: unten Mitte)
 */
export function defineSprite(name, rows, pal, opt = {}) {
  const w = rows[0].length;
  for (const r of rows) {
    if (r.length !== w)
      throw new Error(`Sprite ${name}: Zeile "${r}" hat ${r.length} statt ${w} Zeichen`);
    for (const ch of r) {
      if (ch !== '.' && !(ch in pal)) throw new Error(`Sprite ${name}: Farbe "${ch}" fehlt`);
    }
  }
  defs.set(name, {
    w,
    h: rows.length,
    rows,
    pal,
    ax: opt.ax ?? w / 2,
    ay: opt.ay ?? rows.length,
    outline: opt.outline === undefined ? OUTLINE : opt.outline,
  });
}

export const hasSprite = (name) => defs.has(name);
export const spriteNames = () => [...defs.keys()];
export const spriteSize = (name) => {
  const d = defs.get(name);
  return d ? { w: d.w, h: d.h } : null;
};

/** Erzeugt (einmal) das Canvas für eine Variante. */
function build(name, flip, flash, swap) {
  const d = defs.get(name);
  if (!d) throw new Error('Unbekanntes Sprite: ' + name);
  const W = d.w + 2;
  const H = d.h + 2;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const pal = swap ? { ...d.pal, ...swap } : d.pal;
  const solid = new Uint8Array(W * H);
  for (let y = 0; y < d.h; y++) {
    const row = d.rows[y];
    for (let x = 0; x < d.w; x++) {
      const ch = row[flip ? d.w - 1 - x : x];
      if (ch === '.') continue;
      solid[(y + 1) * W + x + 1] = 1;
      g.fillStyle = flash ? '#ffffff' : pal[ch];
      g.fillRect(x + 1, y + 1, 1, 1);
    }
  }
  if (d.outline) {
    g.fillStyle = flash ? '#ffffff' : d.outline;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (solid[y * W + x]) continue;
        const n =
          (x > 0 && solid[y * W + x - 1]) ||
          (x < W - 1 && solid[y * W + x + 1]) ||
          (y > 0 && solid[(y - 1) * W + x]) ||
          (y < H - 1 && solid[(y + 1) * W + x]);
        if (n) g.fillRect(x, y, 1, 1);
      }
    }
  }
  return c;
}

/**
 * Liefert das (zwischengespeicherte) Canvas eines Sprites.
 * @param {string} name
 * @param {{flip?:boolean, flash?:boolean, swap?:Record<string,string>, swapKey?:string}} [o]
 */
export function spriteCanvas(name, o = {}) {
  const key = `${name}|${o.flip ? 1 : 0}|${o.flash ? 1 : 0}|${o.swapKey || ''}`;
  let c = cache.get(key);
  if (!c) {
    c = build(name, !!o.flip, !!o.flash, o.swap);
    cache.set(key, c);
  }
  return c;
}

/**
 * Zeichnet ein Sprite in Weltkoordinaten; (x, y) ist der Ankerpunkt.
 * @param {string} name
 * @param {number} x
 * @param {number} y
 * @param {{flip?:boolean, flash?:boolean, swap?:Record<string,string>, swapKey?:string, g?:CanvasRenderingContext2D}} [o]
 */
export function drawSprite(name, x, y, o = {}) {
  const d = defs.get(name);
  const c = spriteCanvas(name, o);
  const g = o.g || cx;
  const ax = o.flip ? d.w - d.ax : d.ax;
  const smooth = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = false;
  g.drawImage(c, Math.round(x - ax) - 1, Math.round(y - d.ay) - 1);
  g.imageSmoothingEnabled = smooth;
}

/** Richtung (0 unten, 1 oben, 2 links, 3 rechts) aus einem Winkel. */
export function dirFromAngle(a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  if (Math.abs(c) > Math.abs(s)) return c < 0 ? 2 : 3;
  return s < 0 ? 1 : 0;
}

/**
 * Wählt das passende Sprite für eine Figur mit Ansichten `name_down`,
 * `name_up`, `name_side` (nach rechts) und Laufbildern `_0`, `_1`, `_2`.
 * Links wird `side` gespiegelt.
 * @returns {{name:string, flip:boolean}}
 */
export function facingSprite(base, dir, walkPhase) {
  const view = dir === 1 ? 'up' : dir === 0 ? 'down' : 'side';
  const frame = walkPhase === null ? 0 : [0, 1, 0, 2][walkPhase & 3];
  let name = `${base}_${view}_${frame}`;
  if (!defs.has(name)) name = `${base}_${view}_0`;
  return { name, flip: dir === 2 };
}
