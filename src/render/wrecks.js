/**
 * Schiffsfriedhof von Kap Weißwind: Heck und Bug einer Galeone, ein Gerippe, zwei versunkene Schiffe, von denen nur die
 * Masten bleiben. Dazwischen Taue, in denen die Seekiste hängt, und Irrlichter im Nebel. Maße in world/wrecks.js.
 */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { NET, WRECKS } from '../world/wrecks.js';
import { cx } from './view.js';

const box = (g, c, x, y, w, h) => ((g.fillStyle = c), g.fillRect(x, y, w, h));
const oval = (g, c, x, y, a, b = a) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, a, b, 0, 0, 7);
  g.fill();
};
const poly = (g, c, pts) => {
  g.fillStyle = c;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
};
const curve = (g, c, lw, ax, ay, mx, my, bx, by) => {
  g.strokeStyle = c;
  g.lineWidth = lw;
  g.beginPath();
  g.moveTo(ax, ay);
  g.quadraticCurveTo(mx, my, bx, by);
  g.stroke();
};
const foam = (g, x, y, w) => {
  oval(g, 'rgba(12,40,58,.35)', x, y + 3, w + 5, 6);
  oval(g, 'rgba(235,250,255,.4)', x, y, w, 4);
};
const WOOD = ['#4a4038', '#544840', '#423830'];
/** Planken als Fläche mit Fugen und Löchern im Rahmen der gezeichneten Form. */
const planks = (g, pts, x0, y0, w, h, holes) => {
  poly(g, WOOD[0], pts);
  g.save();
  g.clip();
  for (let y = y0, k = 0; y < y0 + h; y += 4.4, k++) {
    box(g, WOOD[k % 3], x0, y, w, 3.6);
    box(g, 'rgba(210,190,160,.13)', x0, y, w, 0.7);
  }
  box(g, 'rgba(70,120,90,.32)', x0, y0 + h - 9, w, 9); // Algen
  for (const [x, y, a, b] of holes) {
    oval(g, '#120e0c', x, y, a, b);
    for (let k = -1; k <= 1; k++) box(g, '#6e6052', x + k * a * 0.6 - 0.8, y - b, 1.6, b * 1.8);
  }
  g.restore();
};
/** Zerfetztes graues Segel. */
const rag = (g, x, y, w, h) =>
  poly(g, 'rgba(176,176,168,.82)', [
    [x, y],
    [x + w, y],
    [x + w - 2, y + h * 0.6],
    [x + w * 0.8, y + h * 0.5],
    [x + w * 0.7, y + h],
    [x + w * 0.5, y + h * 0.62],
    [x + w * 0.36, y + h * 0.9],
    [x + w * 0.2, y + h * 0.45],
    [x + 2, y + h * 0.7],
  ]);

const DRAW = {
  /** Heck und Mittelschiff (8×4): Kastell mit blinden Fenstern, Deck gebrochen, Mast schief. */
  wreck(g, x, y) {
    foam(g, x + 64, y + 60, 70);
    // Masten hinter dem Rumpf
    g.save();
    g.translate(x + 76, y + 34);
    g.rotate(0.2);
    box(g, '#3a3028', -2.4, -92, 4.8, 96);
    box(g, '#5a4c3e', -2.4, -92, 1.4, 96);
    box(g, '#3a3028', -26, -76, 52, 3);
    rag(g, -23, -73, 46, 34);
    box(g, '#3a3028', -8, -90, 16, 5);
    g.restore();
    g.save();
    g.translate(x + 40, y + 26);
    g.rotate(-0.06);
    box(g, '#3a3028', -2, -58, 4, 62);
    poly(g, '#3a3028', [
      [-2, -58],
      [0, -66],
      [2, -58],
    ]);
    box(g, '#3a3028', -17, -44, 26, 2.6);
    g.restore();
    planks(
      g,
      [
        [x - 4, y - 6],
        [x + 34, y - 4],
        [x + 36, y + 20],
        [x + 88, y + 25],
        [x + 98, y + 15],
        [x + 106, y + 31],
        [x + 118, y + 27],
        [x + 124, y + 42],
        [x + 112, y + 62],
        [x + 10, y + 62],
        [x, y + 40],
      ],
      x - 6,
      y - 8,
      134,
      70,
      [
        [x + 62, y + 44, 13, 9],
        [x + 100, y + 48, 8, 7],
      ],
    );
    box(g, '#8a7a5a', x - 5, y - 8, 41, 3);
    box(g, '#6e604a', x + 34, y + 19, 54, 2.4);
    for (let k = 0; k < 3; k++) {
      box(g, '#9a7e3e', x + 3 + k * 10, y + 2, 7.6, 11);
      box(g, k === 1 ? '#2f4a44' : '#0e1010', x + 4 + k * 10, y + 3, 5.6, 9);
      box(g, '#6e5a30', x + 6.4 + k * 10, y + 3, 0.8, 9);
    }
    for (let k = 0; k < 7; k++) box(g, '#6e604a', x + 40 + k * 7, y + 13 + (k % 3), 1.6, 9);
    // Spanten, wo die Planken fehlen
    for (let k = 0; k < 5; k++)
      curve(
        g,
        '#6e6052',
        2.6,
        x + 92 + k * 7,
        y + 60,
        x + 90 + k * 7,
        y + 30,
        x + 98 + k * 8,
        y + 13 + (k % 2) * 7,
      );
    g.lineWidth = 1;
  },
  /** Abgebrochener Bug (5×4), steil aus dem Wasser, mit Bugspriet und verwitterter Figur. */
  wreckhead(g, x, y) {
    foam(g, x + 38, y + 58, 44);
    curve(g, '#3a3028', 4, x + 58, y + 6, x + 78, y - 12, x + 92, y - 30);
    planks(
      g,
      [
        [x + 4, y + 60],
        [x + 2, y + 34],
        [x + 14, y + 38],
        [x + 18, y + 22],
        [x + 30, y + 27],
        [x + 36, y + 8],
        [x + 64, y - 4],
        [x + 72, y + 20],
        [x + 66, y + 60],
      ],
      x,
      y - 6,
      78,
      66,
      [[x + 40, y + 40, 9, 8]],
    );
    curve(g, '#7a6a52', 2.4, x + 36, y + 8, x + 52, y + 4, x + 65, y - 5);
    curve(g, '#6e6052', 3, x + 66, y + 58, x + 76, y + 24, x + 66, y - 6);
    // Galionsfigur ohne Gesicht
    oval(g, '#9a8c74', x + 76, y + 8, 3.4, 4);
    poly(g, '#8a7c66', [
      [x + 73, y + 11],
      [x + 80, y + 11],
      [x + 76, y + 28],
      [x + 70, y + 26],
    ]);
    // Taue hängen herab
    curve(g, '#a8977a', 1, x + 90, y - 28, x + 84, y + 6, x + 70, y + 4);
    curve(g, '#a8977a', 1, x + 50, y + 4, x + 47, y + 26, x + 52, y + 44);
    g.lineWidth = 1;
  },
  /** Gerippe eines alten Schiffs (5×2): nur noch Kiel und Spanten, wie von einem Wal. */
  wreckribs(g, x, y) {
    foam(g, x + 40, y + 28, 44);
    curve(g, '#4a4038', 4, x + 2, y + 26, x + 40, y + 34, x + 80, y + 20);
    for (let k = 0; k < 7; k++) {
      const a = x + 9 + k * 10.6,
        h = 24 - Math.abs(k - 3) * 3.4;
      curve(g, '#5a5044', 2.8, a, y + 27, a - 9, y + 14, a - 2, y + 24 - h);
      curve(g, '#7a6e60', 2.2, a, y + 27, a + 11, y + 16, a + 5, y + 26 - h);
    }
    oval(g, 'rgba(90,150,110,.6)', x + 24, y + 27, 9, 2);
    oval(g, 'rgba(90,150,110,.6)', x + 58, y + 25, 7, 1.8);
    g.lineWidth = 1;
  },
  /** Versunken: nur Mast, Krähennest und Wanten ragen heraus. */
  wreckmast(g, x, y) {
    foam(g, x + 8, y + 12, 15);
    g.save();
    g.translate(x + 8, y + 12);
    g.rotate((x / TS) % 2 ? -0.16 : 0.12);
    box(g, '#3a3028', -2, -62, 4, 63);
    box(g, '#5a4c3e', -2, -62, 1.2, 63);
    box(g, '#3a3028', -16, -40, 32, 2.6);
    rag(g, -14, -38, 18, 22);
    poly(g, '#54463a', [
      [-7, -57],
      [7, -57],
      [5, -49],
      [-5, -49],
    ]);
    box(g, '#6e5e4c', -8, -58, 16, 1.8);
    g.restore();
  },
};

/** Feste Teile; liefert true, wenn hier gezeichnet wurde. */
export function drawWreck(g, l) {
  const f = DRAW[l.k];
  if (f) f(g, l.x * TS, l.y * TS);
  return !!f;
}

const top = (i, dx, dy) => [WRECKS[i].x * TS + dx, WRECKS[i].y * TS + dy];
/** Taue zwischen den Wracks; die Kiste hängt dort, wo sie sich kreuzen. */
const KNOT = [NET.x * TS + 8, NET.y * TS - 4];
const ROPES = [
  top(0, 92, -42),
  top(1, 20, 24),
  top(1, 88, -26),
  top(2, 28, 4),
  top(4, 6, -30),
  top(3, 10, -30),
];

/** Die Seekiste: Eisenbänder, Schloss, ein Strick quer darüber. */
function seaChest(x, y) {
  oval(cx, 'rgba(20,12,6,.4)', x, y + 14, 11, 3);
  box(cx, '#2a1a10', x - 11, y - 6, 22, 16);
  box(cx, '#a8652e', x - 10, y + 0.6, 20, 8.4);
  box(cx, '#c27e3e', x - 10, y - 5, 20, 5);
  for (const a of [-8, 5.4]) box(cx, '#c9ced6', x + a, y - 5, 2.6, 14);
  box(cx, '#2a1a10', x - 10, y, 20, 0.9);
  box(cx, '#ffd45a', x - 2, y - 1.4, 4, 5);
  box(cx, '#5a3a10', x - 0.5, y + 0.4, 1, 1.8);
  curve(cx, '#d8c8a0', 1.3, x - 12, y - 7, x + 2, y + 3, x + 12, y + 9);
  curve(cx, '#d8c8a0', 1.3, x + 12, y - 7, x - 2, y + 4, x - 12, y + 9);
}

/** Das Tauwerk vor und über dem Steg. */
export function wrecksTall(list) {
  list.push([
    NET.y * TS + 7,
    () => {
      const t = game.tm,
        open = game.S.opened['se:m2'] || !game.S.flags.sea_met; // vorher hängen die Taue lose
      ROPES.forEach(([x, y], k) => {
        const s = Math.sin(t * 0.7 + k) * 2,
          mx = (x + KNOT[0]) / 2 + s,
          my = (y + KNOT[1]) / 2 + (open ? 26 : 9);
        curve(cx, 'rgba(40,30,22,.8)', 2.2, x, y, mx, my, KNOT[0], KNOT[1] + (open ? 14 : 0));
        curve(cx, '#b6a482', 1.1, x, y, mx, my, KNOT[0], KNOT[1] + (open ? 14 : 0));
      });
      if (!open) seaChest(KNOT[0] + Math.sin(t * 0.7) * 0.8, KNOT[1]);
      if (!open)
        for (const [a, b] of [
          [15, 9],
          [24, 15],
        ]) {
          // Maschen rings um die Kiste
          cx.strokeStyle = 'rgba(182,164,130,.75)';
          cx.lineWidth = 0.8;
          cx.beginPath();
          for (let k = 0; k <= 6; k++) {
            const q = (k / 6) * Math.PI * 2 + 0.3;
            cx.lineTo(KNOT[0] + Math.cos(q) * a, KNOT[1] + Math.sin(q) * b);
          }
          cx.stroke();
        }
      cx.lineWidth = 1;
    },
  ]);
}

/** Irrlichter zwischen den Wracks und zwei Möwen auf den Rahen; nach dem Sieg über den Nebel bleiben nur die Möwen. */
export function wrecksFx(lights) {
  const t = game.tm,
    f = game.S.flags;
  for (const [x, y] of [top(3, -5, -31), top(4, 15, -28), top(0, 24, -20)]) {
    oval(cx, '#e8ecee', x, y - 3, 3.4, 2.2);
    oval(cx, '#e8ecee', x + 3, y - 5 + (Math.sin(t * 1.3 + x) > 0.8 ? 1 : 0), 1.7);
    box(cx, '#e0a030', x + 4.4, y - 5, 2, 0.8);
    box(cx, '#6b7680', x - 4, y - 3.4, 4, 1.4);
  }
  if (f.sea_end) return;
  for (let k = 0; k < 4; k++) {
    const x = (62 + k * 3.4) * TS + Math.sin(t * 0.33 + k * 2) * 16,
      y = (24.6 + (k % 2) * 3.4) * TS + Math.cos(t * 0.41 + k) * 7,
      a = 0.5 + Math.sin(t * 1.1 + k * 1.7) * 0.3;
    oval(cx, `rgba(130,255,210,${a * 0.18})`, x, y, 9);
    oval(cx, `rgba(170,255,225,${a * 0.5})`, x, y, 3.4);
    oval(cx, `rgba(240,255,250,${a})`, x, y, 1.4);
    lights.push([x, y, 34]);
  }
}
