/**
 * Küste (#106, „Kein Satz ohne Bild“): Klippe, Leiter, Boot, Aldrens Bank und Grab als Kachelbilder,
 * dazu bewegte Brandung und die grauen Flecken, von denen die Fischer erzählen.
 */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { KL, SA, WA } from '../world/tiles.js';
import { cx } from './view.js';

/** Kleiner fester Zufall je Feld (0–1). */
const rnd = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const at = (w, x, y) => (x < 0 || y < 0 || x >= w.w || y >= w.h ? -1 : w.t[y * w.w + x]);

/** Wasserfarben [oben, unten] nach Abstand zum Land: 1 = am Ufer … 5 = offenes Meer. */
export const SEA_COL = {
  1: ['#2ba6d4', '#289fcd'],
  2: ['#2599c8', '#2292c1'],
  3: ['#1f8abb', '#1d83b4'],
  4: ['#1a7bad', '#1875a6'],
  5: ['#166d9f', '#156899'],
};

/** Gehört das Wasserfeld zum Meer? 0 = nein (Fluss, Teich), sonst Tiefe 1–5. */
export function isSea(w, x, y) {
  const s = w.sea;
  if (
    !['sea', 'deck', 'voyage'].includes(w.id) &&
    !(s && x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1)
  )
    return 0;
  for (let d = 1; d <= 4; d++)
    for (const [a, b] of [
      [d, 0],
      [-d, 0],
      [0, d],
      [0, -d],
    ])
      if (![WA, -1].includes(at(w, x + a, y + b)) && w.g[(y + b) * w.w + x + a] !== WA) return d;
  return 5;
}

/** Klippe: oben Graskante, darunter Felswand mit Bändern, am Fuß Schatten oder Gischt. */
export function drawCliff(w, g, x, y) {
  const px = x * TS,
    py = y * TS,
    top = at(w, x, y - 1) !== KL,
    below = at(w, x, y + 1);
  const gr = g.createLinearGradient(0, py, 0, py + TS);
  gr.addColorStop(0, top ? '#a08d78' : '#85735f');
  gr.addColorStop(1, top ? '#85735f' : '#5e5048');
  g.fillStyle = gr;
  g.fillRect(px, py, TS, TS);
  for (let k = 0; k < 4; k++) {
    const o = rnd(x * 3 + k, y) * 4;
    g.fillStyle = k % 2 ? 'rgba(255,238,205,.2)' : 'rgba(40,28,26,.32)';
    g.fillRect(px + o, py + k * 4 + 1, TS - o - rnd(k, x) * 5, 1);
  }
  g.fillStyle = 'rgba(38,26,26,.4)';
  const c = 3 + rnd(x, y * 5) * 10;
  g.fillRect(px + c, py + (top ? 5 : 0), 1, 7 + rnd(y, x) * 4);
  if (top) {
    g.fillStyle = '#4fbd42';
    g.fillRect(px, py, TS, 3);
    for (let k = 0; k < 5; k++) g.fillRect(px + k * 3.4, py + 3, 2, rnd(x * 5 + k, y) * 3.5);
    g.fillStyle = 'rgba(210,255,150,.55)';
    g.fillRect(px, py, TS, 0.8);
  }
  if (below !== KL) {
    g.fillStyle = 'rgba(20,14,24,.35)';
    g.fillRect(px, py + 13, TS, 3);
  }
}

/** Leiter in der Klippe: Holme laufen über beide Felder durch. */
export function drawLadder(w, g, x, y) {
  drawCliff(w, g, x, y);
  const px = x * TS,
    py = y * TS;
  g.fillStyle = 'rgba(20,12,10,.35)';
  g.fillRect(px + 4, py, 10, TS);
  g.fillStyle = '#c0894e';
  for (let k = 0; k < 4; k++) g.fillRect(px + 3, py + 1 + k * 4, 10, 1.6);
  g.fillStyle = '#8a5a30';
  g.fillRect(px + 2, py - 2, 2, TS + 2);
  g.fillRect(px + 12, py - 2, 2, TS + 2);
  g.fillStyle = 'rgba(255,230,180,.45)';
  g.fillRect(px + 2, py - 2, 0.7, TS + 2);
}

/** Das alte Boot, aus dem Aldren Lio gezogen hat: halb im Sand, mit Leck. */
export function drawBoat(g, px, py) {
  g.fillStyle = 'rgba(90,60,30,.3)';
  g.beginPath();
  g.ellipse(px + 16, py + 13, 19, 4, 0, 0, 7);
  g.fill();
  g.fillStyle = '#6a4426';
  g.beginPath();
  g.moveTo(px - 3, py + 1);
  g.quadraticCurveTo(px + 16, py + 6, px + 35, py - 1);
  g.quadraticCurveTo(px + 31, py + 13, px + 22, py + 14);
  g.lineTo(px + 8, py + 14);
  g.quadraticCurveTo(px, py + 11, px - 3, py + 1);
  g.fill();
  g.fillStyle = '#3c2616';
  g.beginPath();
  g.moveTo(px - 1, py + 2);
  g.quadraticCurveTo(px + 16, py - 3, px + 33, py);
  g.quadraticCurveTo(px + 16, py + 7, px - 1, py + 2);
  g.fill();
  g.fillStyle = '#a87444';
  g.fillRect(px + 9, py - 0.5, 3, 5);
  g.fillRect(px + 21, py - 0.5, 3, 5);
  g.fillStyle = 'rgba(255,225,170,.35)';
  g.fillRect(px + 2, py + 7.5, 27, 0.8);
  g.fillStyle = '#20140c';
  g.fillRect(px + 23, py + 9, 4, 2.5);
}

/** Aldrens Bank an der Klippe, mit dem Rücken zum Dorf. */
export function drawBench(g, px, py) {
  g.fillStyle = 'rgba(0,0,0,.22)';
  g.fillRect(px + 1, py + 12, 14, 2);
  g.fillStyle = '#5e3c20';
  g.fillRect(px + 2, py + 9, 2, 5);
  g.fillRect(px + 12, py + 9, 2, 5);
  g.fillStyle = '#9a6a3a';
  g.fillRect(px, py + 7, 16, 3);
  g.fillStyle = '#c0905a';
  g.fillRect(px, py + 7, 16, 0.8);
}

/** Aldrens Grab: Steinhügel mit seiner Laterne, statt der Bank (nach der Nacht der Leere). */
function drawGrave(px, py) {
  cx.fillStyle = '#4a9a42';
  cx.fillRect(px - 1, py + 4, 18, 12);
  cx.fillStyle = 'rgba(0,0,0,.25)';
  cx.beginPath();
  cx.ellipse(px + 8, py + 14, 9, 2.5, 0, 0, 7);
  cx.fill();
  for (const [x, y, r, c] of [
    [3, 12, 3.4, '#7d7a84'],
    [8, 12, 4, '#8f8c96'],
    [13, 12, 3.4, '#75727c'],
    [5.5, 8.5, 3.2, '#9a97a1'],
    [10.5, 8.5, 3.2, '#86838d'],
  ]) {
    cx.fillStyle = c;
    cx.beginPath();
    cx.arc(px + x, py + y, r, 0, 7);
    cx.fill();
  }
  cx.fillStyle = '#2c2832';
  cx.fillRect(px + 5.5, py - 3, 5, 8);
  const a = 0.6 + Math.sin(game.tm * 3) * 0.2;
  cx.fillStyle = `rgba(255,214,120,${a})`;
  cx.fillRect(px + 6.5, py - 1, 3, 4.5);
}

/** Wo die grauen Flecken treiben (Feld x, y, Größe); mit jedem Heiligtum kommen neue dazu. */
const SPOTS = [
  [20, 67, 15],
  [18, 64, 11],
  [23, 71, 14],
  [17, 70, 16],
  [21, 65, 9],
  [26, 72, 11],
  [9, 66, 18],
  [5, 60, 13],
  [12, 71, 12],
];

/** Muscheln im Sand (Feld x, y): die kaputten, die Mira nicht gebrauchen kann. */
const SHELLS = [
  [25.3, 64.4],
  [26.6, 68.2],
  [30.2, 66.7],
  [33.4, 66.2],
  [34.6, 68.7],
  [31.7, 64.3],
  [33.8, 71.6],
  [28.8, 63.5],
];

function drawShells() {
  SHELLS.forEach(([x, y], k) => {
    const px = x * TS,
      py = y * TS;
    cx.fillStyle = 'rgba(110,80,50,.3)';
    cx.fillRect(px - 2, py + 1.6, 5, 1);
    cx.fillStyle = ['#ffe3dc', '#fff6ea', '#f3c9d4'][k % 3];
    cx.beginPath();
    cx.arc(px, py + 1.6, 2.4, Math.PI, k % 2 ? 7 : 5.6);
    cx.fill();
    cx.fillStyle = 'rgba(160,90,90,.5)';
    cx.fillRect(px - 0.3, py - 0.4, 0.6, 2);
  });
}

/** Zwei Möwen kreisen über der Bucht; nach der Nacht der Leere sind sie fort. */
function drawGulls(s, T) {
  for (let k = 0; k < 2; k++) {
    const t = T * (0.22 + k * 0.05) + k * 2.6,
      px = (20 + Math.cos(t) * 12) * TS,
      py = ((s.y0 + s.y1) / 2 + 3 + Math.sin(t) * 4.5) * TS,
      f = Math.sin(T * 7 + k) * (Math.sin(T * 0.8 + k) > 0 ? 2.4 : 0.4);
    cx.fillStyle = 'rgba(0,20,40,.18)';
    cx.fillRect(px - 3, py + 22, 6, 1.4);
    cx.strokeStyle = '#ffffff';
    cx.lineWidth = 1.5;
    cx.beginPath();
    cx.moveTo(px - 6, py - f);
    cx.quadraticCurveTo(px - 3, py - 3, px, py);
    cx.quadraticCurveTo(px + 3, py - 3, px + 6, py - f);
    cx.stroke();
    cx.lineWidth = 1;
  }
}

/** Bewegtes an der Küste, über der Kachelschicht: Brandung, Flecken, Grab. */
export function coastFx(w, sx, sy, ex, ey) {
  if (!w.sea) return;
  const { x0, y0, x1, y1 } = w.sea;
  if (ex < x0 * TS || sx > (x1 + 5) * TS || ey < (y0 - 3) * TS || sy > (y1 + 2) * TS) return;
  const S = game.S,
    T = game.tm;
  if (w.id === 'over' && !S.flags.void_gone) {
    // Vorspann: im Sturm und Winter noch keine Flecken, dann breiten sie sich aus
    const o = game.opening,
      n = o
        ? { grey: 6, morning: 2 }[o.id] || 0
        : S.flags.c0_night
          ? SPOTS.length
          : 2 + (S.flames || 0),
      grow = o?.id === 'grey' ? 0.6 + Math.min(1, o.t / 8) * 2 : 1;
    SPOTS.slice(0, n).forEach(([x, y, r0], k) => {
      const r = r0 * grow;
      const px = (x + 0.5) * TS + Math.sin(T * 0.25 + k * 2) * 4,
        py = (y + 0.5) * TS + Math.cos(T * 0.2 + k) * 2;
      for (const [f, col] of [
        [1, 'rgba(126,126,138,.4)'],
        [0.72, 'rgba(108,108,120,.6)'],
        [0.4, 'rgba(80,80,92,.65)'],
      ]) {
        cx.fillStyle = col;
        cx.beginPath();
        cx.ellipse(px, py, r * f * (1 + Math.sin(T + k) * 0.05), r * f * 0.5, 0, 0, 7);
        cx.fill();
      }
    });
  }
  // Brandung: Wellensaum, der am Sand hoch- und wieder zurückläuft
  const a = Math.max(y0, Math.floor(sy / TS)),
    b = Math.min(y1, Math.ceil(ey / TS));
  for (let y = a; y <= b; y++)
    for (let x = Math.max(x0, Math.floor(sx / TS)); x <= Math.min(x1, ex / TS); x++) {
      if (at(w, x, y) !== WA) continue;
      const run = (Math.sin(T * 1.1 + y * 0.55) + 1) * 2.6;
      if (at(w, x + 1, y) === SA) {
        cx.fillStyle = 'rgba(42,169,216,.55)';
        cx.fillRect((x + 1) * TS - 0.5, y * TS, run + 0.5, TS);
        cx.fillStyle = 'rgba(245,253,255,.9)';
        cx.fillRect((x + 1) * TS + run, y * TS, 1.6, TS);
      }
      if (at(w, x - 1, y) === SA) {
        cx.fillStyle = 'rgba(42,169,216,.55)';
        cx.fillRect(x * TS - run, y * TS, run + 0.5, TS);
        cx.fillStyle = 'rgba(245,253,255,.9)';
        cx.fillRect(x * TS - run - 1.6, y * TS, 1.6, TS);
      }
      for (const s of [-1, 1]) {
        if (at(w, x, y + s) !== SA) continue;
        const edge = s < 0 ? y * TS : (y + 1) * TS,
          up = Math.min(edge, edge + s * run);
        cx.fillStyle = 'rgba(42,169,216,.55)';
        cx.fillRect(x * TS, up, TS, run);
        cx.fillStyle = 'rgba(245,253,255,.9)';
        cx.fillRect(x * TS, edge + s * run - (s < 0 ? 1.6 : 0), TS, 1.6);
      }
      if (at(w, x, y - 1) === KL) {
        cx.fillStyle = `rgba(245,253,255,${0.45 + Math.sin(T * 1.7 + x) * 0.25})`;
        cx.fillRect(x * TS, y * TS, TS, 1.5 + run * 0.6);
      }
    }
  if (w.id !== 'over') return;
  drawShells();
  if (S.flags.c0_night) drawGrave(23 * TS, 60 * TS);
  const calm = !game.opening || ['light', 'morning'].includes(game.opening.id);
  if ((!S.flags.c0_night || S.flags.void_gone) && calm) drawGulls(w.sea, T);
}
