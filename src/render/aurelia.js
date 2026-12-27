/**
 * Aurelia: das Heiligtum der Pythera (halbrunde Säulenhalle über einem Erdspalt), der Raum des Tempelarchivs und was auf
 * der Agora durch die Luft fliegt. Bauten sind vorgezeichnet; live sind Rauch, Gesichte, Feuer und das fallende Tuch.
 */
import { TS } from '../core/config.js';
import { rng } from '../core/rng.js';
import { game } from '../core/state.js';
import { ANTI_GATE } from '../world/anti.js';
import { HATCH, SCROLLS as R, SHRINE } from '../world/aurelia.js';
import { sheet } from './sheet.js';
import { cx } from './view.js';

const box = (g, c, x, y, w, h) => ((g.fillStyle = c), g.fillRect(x, y, w, h));
const oval = (g, c, x, y, a, b) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, 7);
  g.fill();
};
const ring = (g, c, lw, x, y, a, b, from = 0, to = 7) => {
  g.strokeStyle = c;
  g.lineWidth = lw;
  g.beginPath();
  g.ellipse(x, y, a, b, 0, from, to);
  g.stroke();
};
const poly = (g, c, pts) => {
  g.fillStyle = c;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.fill();
};

// ---------- Heiligtum ----------
const CX = SHRINE.cx * TS,
  CY = SHRINE.cy * TS,
  SX = 26 * TS,
  SY = 16 * TS,
  SW = 16 * TS,
  SH = 14 * TS;
/** Der Erdspalt mit dem Dreifuß. */
const VENT = [CX, 23.6 * TS];

/** Säule mit Fuß bei (x, y), Höhe h; `cut` ist ein abgebrochener Stumpf. */
function pillar(g, x, y, h, cut) {
  oval(g, 'rgba(0,0,0,.3)', x + 2, y + 1, 8, 3);
  box(g, '#c4bca8', x - 6, y - 4, 12, 5);
  box(g, '#ded8c8', x - 4.5, y - h, 9, h - 3);
  box(g, '#f6f2e8', x - 4, y - h, 2.6, h - 3);
  box(g, '#aaa18c', x + 2.4, y - h, 2.1, h - 3);
  for (const a of [-0.6, 1.2]) box(g, 'rgba(90,80,60,.28)', x + a, y - h, 0.7, h - 3);
  if (cut) {
    poly(g, '#ded8c8', [
      [x - 4.5, y - h],
      [x - 2, y - h - 5],
      [x + 1, y - h - 2],
      [x + 4.5, y - h - 4],
      [x + 4.5, y - h + 1],
    ]);
    return;
  }
  box(g, '#efe9dc', x - 7, y - h - 3, 14, 3.4);
  box(g, '#c4bca8', x - 7, y - h - 0.4, 14, 1);
}

function paintShrine() {
  const [c, g] = sheet(SX, SY, SW, SH),
    r = rng(12);
  const rx = SHRINE.rx * TS,
    ry = SHRINE.ry * TS;
  // drei flache Stufen und der Boden
  for (const [d, col] of [
    [9, '#8f8774'],
    [6, '#b8af9b'],
    [3, '#d3cbb9'],
    [0, '#e4decf'],
  ])
    oval(g, col, CX, CY + d * 0.9, rx + d, ry + d * 0.6);
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    g.strokeStyle = 'rgba(110,98,76,.35)';
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(CX + Math.cos(a) * 26, CY + Math.sin(a) * 13);
    g.lineTo(CX + Math.cos(a) * (rx - 2), CY + Math.sin(a) * (ry - 1));
    g.stroke();
  }
  ring(g, 'rgba(110,98,76,.45)', 1, CX, CY, rx * 0.72, ry * 0.72);
  ring(g, '#b98a3a', 2.2, CX, CY, 29, 15);
  ring(g, '#7a5620', 0.7, CX, CY, 26.5, 13.4);
  // Mäander aus kleinen Winkeln
  for (let k = 0; k < 40; k++) {
    const a = (k / 40) * Math.PI * 2;
    box(
      g,
      '#8a3a30',
      CX + Math.cos(a) * rx * 0.86 - 1.6,
      CY + Math.sin(a) * ry * 0.86 - 0.8,
      3.2,
      1.6,
    );
  }
  // Risse, die vom Spalt ausgehen
  g.strokeStyle = '#2a1e34';
  for (let k = 0; k < 7; k++) {
    let a = 0.35 + k * 0.4,
      x = VENT[0],
      y = VENT[1] + 6;
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      a += (r() - 0.5) * 0.7;
      x += Math.cos(a) * 8;
      y += Math.sin(a) * 4.6;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  // Rückwand der Apsis zwischen den Säulen: Nischen im Halbdunkel
  const back = [];
  for (let k = 0; k <= 8; k++) {
    const a = Math.PI + (k / 8) * Math.PI;
    back.push([CX + Math.cos(a) * (rx - 4), CY + Math.sin(a) * (ry - 6) - 2]);
  }
  g.fillStyle = '#4c4358';
  g.beginPath();
  back.forEach(([x, y], i) => (i ? g.lineTo(x, y - 3) : g.moveTo(x, y - 3)));
  [...back].reverse().forEach(([x, y]) => g.lineTo(x, y - 58));
  g.fill();
  back.slice(0, -1).forEach(([x, y], i) => {
    const [x2, y2] = back[i + 1],
      mx = (x + x2) / 2,
      my = (y + y2) / 2;
    box(g, '#2c2438', mx - 5, my - 40, 10, 32);
    oval(g, '#2c2438', mx, my - 40, 5, 5);
    // Weihgaben in den Nischen
    if (i % 2) {
      box(g, '#b0a890', mx - 2.4, my - 24, 4.8, 13);
      oval(g, '#c8c0a8', mx, my - 27, 2.8, 3.4);
    } else {
      oval(g, '#8a4a2a', mx, my - 14, 3.4, 4.6);
      box(g, '#8a4a2a', mx - 1.4, my - 22, 2.8, 5);
    }
  });
  // Säulen von hinten nach vorn, darüber das Gebälk
  [...back].sort((a, b) => a[1] - b[1]).forEach(([x, y]) => pillar(g, x, y, 56));
  const top = (d, col, lw) => {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.lineJoin = 'round';
    g.beginPath();
    back.forEach(([x, y], i) => (i ? g.lineTo(x, y - 62 + d) : g.moveTo(x, y - 62 + d)));
    g.stroke();
  };
  top(1, '#a89f8a', 10);
  top(-1, '#e8e2d3', 8);
  top(1.4, '#b04a3a', 1.6);
  top(-5, '#fbf8f0', 1.6);
  back.forEach(([x, y]) => {
    poly(g, '#d9a441', [
      [x - 2.4, y - 67],
      [x, y - 73],
      [x + 2.4, y - 67],
    ]);
  });
  // vorn nur noch Stümpfe
  for (const [x, y, h] of [
    [28.5, 26.9, 13],
    [38.5, 27.9, 9],
    [30.5, 28.9, 7],
    [36.5, 28.9, 15],
  ])
    pillar(g, x * TS, y * TS, h, 1);
  // Omphalos und Opferschalen
  for (const s of [-1, 1]) {
    const x = CX + s * 44;
    oval(g, 'rgba(0,0,0,.25)', x + 1, 24.2 * TS + 2, 7, 2.6);
    box(g, '#8f8774', x - 1.6, 24.2 * TS - 8, 3.2, 9);
    oval(g, '#b98a3a', x, 24.2 * TS - 9, 7, 2.8);
    oval(g, '#6a4a1a', x, 24.2 * TS - 9.4, 5.4, 1.8);
  }
  // Dreifuß über dem Spalt
  const [vx, vy] = VENT;
  oval(g, '#150c1e', vx, vy + 5, 15, 5);
  ring(g, '#5c4a70', 1.2, vx, vy + 5, 15, 5);
  g.strokeStyle = '#8a6428';
  g.lineWidth = 2;
  for (const a of [-9, 0, 9]) {
    g.beginPath();
    g.moveTo(vx + a * 0.7, vy - 13);
    g.lineTo(vx + a, vy + (a ? 4 : 7));
    g.stroke();
  }
  oval(g, '#7a5620', vx, vy - 13, 11, 4);
  oval(g, '#c9983f', vx, vy - 14.4, 11, 3.6);
  oval(g, '#2a1a10', vx, vy - 14.8, 8.4, 2.4);
  return c;
}
let shrine = null;
export function drawShrine(g) {
  shrine ||= paintShrine();
  g.drawImage(shrine, SX, SY, SW, SH);
}

/** Rauchgestalt eines Mädchens mit Muscheln (`k` Deckkraft). */
function ghost(x, y, s, k, tilt) {
  cx.save();
  cx.translate(x, y);
  cx.scale(s, s);
  cx.rotate(tilt);
  cx.globalAlpha = k;
  const c = '#e6d4ff';
  oval(cx, c, 0, -17, 4, 4.6);
  poly(cx, c, [
    [-5, -17],
    [-6.5, -7],
    [-3, -9],
    [3, -9],
    [6.5, -7],
    [5, -17],
  ]);
  poly(cx, c, [
    [-3, -12],
    [-6.5, 1],
    [6.5, 1],
    [3, -12],
  ]);
  cx.fillStyle = '#ffd9ec';
  for (const a of [-2.4, 0, 2.4]) cx.fillRect(a - 0.8, -6 + Math.abs(a) * 0.3, 1.6, 1.6);
  cx.restore();
}

function shrineFx(lights) {
  const f = game.S.flags,
    t = game.tm,
    [vx, vy] = VENT,
    grey = f.an_sealed && !game.S.done.labyr,
    awake = f.an_council && !f.an_sealed,
    v = game.vision;
  const n = v ? 16 : awake ? 9 : 4;
  for (let k = 0; k < n; k++) {
    const p = (t * (v ? 0.32 : 0.2) + k / n) % 1,
      sway = Math.sin(t * 0.8 + k * 2.1) * (3 + p * 12),
      wide = v ? 22 : 8;
    const a = Math.sin(p * Math.PI) * (v ? 0.36 : awake ? 0.3 : 0.16);
    oval(
      cx,
      grey ? `rgba(150,148,158,${a})` : `rgba(${v ? '150,110,214' : '168,132,220'},${a})`,
      vx + sway,
      vy - 14 - p * (v ? 52 : 40),
      3 + p * wide,
      2.4 + p * wide * 0.7,
    );
  }
  if (v) {
    // Was das Orakel sieht: erst Mira unter zwei Himmeln, dann alles auf einmal
    const q = Math.min(1, (t - v.t) / 1.2),
      wob = Math.sin(t * 1.4) * 0.05;
    if (v.k === 'mira')
      for (const s of [-1, 1]) ghost(vx + s * 27, vy - 4, 1.35, 0.85 * q, wob * s);
    else
      for (let k = 0; k < 7; k++) {
        const a = (k - 3) / 3;
        ghost(
          vx + a * 58 + Math.sin(t * 5 + k * 9) * 1.6,
          vy - 10 - (1 - a * a) * 14,
          0.8 + (k % 3) * 0.16,
          q * (0.3 + 0.4 * Math.abs(Math.sin(t * 3 + k * 4))),
          wob * (k % 2 ? 2 : -2),
        );
      }
    lights.push([vx, vy - 30, 80]);
  }
  if (awake || v) lights.push([vx, vy - 14, 60]);
}

// ---------- Tempelarchiv ----------
const W = R.w * TS,
  H = R.h * TS,
  WALL = R.wall * TS,
  MX = R.x * TS,
  FX = (R.fx + 0.5) * TS,
  FY = (R.fy + 0.5) * TS;

function shelf(g, x, w, r) {
  box(g, '#2c1c10', x, 3, w, WALL + 7);
  box(g, '#6a4628', x + 1.5, 4.5, w - 3, WALL + 4);
  box(g, '#1c120a', x + 3, 6, w - 6, WALL + 1);
  for (let y = 0; y < 5; y++) {
    box(g, '#7a5432', x + 1.5, 5 + (y + 1) * 9.6, w - 3, 1.8);
    for (let a = x + 6; a < x + w - 5; a += 5) {
      if (r() < 0.1) continue;
      const cy = 5 + (y + 1) * 9.6 - 2.6,
        col = ['#e0cfa4', '#cdb888', '#d8c494', '#b89a68'][Math.floor(r() * 4)];
      oval(g, col, a, cy, 2.3, 2.3);
      oval(g, '#7a5a34', a, cy, 0.9, 0.9);
      if (r() < 0.5) {
        oval(g, col, a + 2.4, cy - 3.4, 2.1, 2.1);
        oval(g, '#7a5a34', a + 2.4, cy - 3.4, 0.8, 0.8);
      }
      if (r() < 0.12) box(g, '#a8322a', a - 0.6, cy + 1.6, 1.4, 3.4);
    }
  }
}

function paintScrolls() {
  const [c, g] = sheet(0, 0, W, H),
    r = rng(300);
  // Steinplatten
  box(g, '#5e5442', 0, 0, W, H);
  for (let y = WALL; y < H; y += 20)
    for (let x = 0; x < W; x += 26) {
      const v = Math.floor(r() * 12);
      box(
        g,
        `rgb(${146 + v},${132 + v},${106 + v})`,
        x + ((y / 20) % 2) * 13 - 13 + 0.6,
        y + 0.6,
        24.8,
        18.8,
      );
    }
  // Mosaik um die Feuerschale: Flammenkranz
  oval(g, '#3f3628', FX, FY + 4, 66, 40);
  oval(g, '#cdbf9c', FX, FY + 4, 64, 38.6);
  oval(g, '#8a3a30', FX, FY + 4, 57, 34);
  oval(g, '#d8caa6', FX, FY + 4, 52, 31);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.39;
    const p = (d, e) => [FX + Math.cos(a + e) * d, FY + 4 + Math.sin(a + e) * d * 0.6];
    poly(g, k % 2 ? '#c98a34' : '#b8562c', [p(20, -0.24), p(48, 0), p(20, 0.24)]);
  }
  oval(g, '#5e5442', FX, FY + 4, 19, 11.4);
  // Wand, Regale, Säulen
  box(g, '#4a3c28', 0, 0, W, WALL + 2);
  shelf(g, 1.2 * TS, 8.6 * TS, r);
  // rechts Tafeln der Gefallenen
  box(g, '#3a2e1e', 17 * TS, 3, 8.8 * TS, WALL + 4);
  for (let k = 0; k < 4; k++) {
    const x = (17.3 + k * 2.15) * TS;
    box(g, '#1e160c', x - 1, 7, 32, WALL - 5);
    box(g, '#cfc6b2', x, 7, 30, WALL - 7);
    box(g, '#efe8d8', x, 7, 30, 1.2);
    for (let l = 0; l < 8; l++) {
      if (k === 3 && l > 4) break;
      for (let a = 0; a < 3; a++)
        box(g, 'rgba(60,48,32,.75)', x + 3 + a * 9, 11 + l * 3.9, 4 + r() * 3, 1.3);
    }
  }
  box(g, '#6a4628', 17 * TS, WALL + 2, 8.8 * TS, 5);
  for (const x of [1, 10.2, 16.6, 26]) {
    const a = x * TS;
    box(g, '#a89c84', a - 7, 0, 14, WALL + 8);
    box(g, '#d2c8b0', a - 6, 0, 4, WALL + 6);
    box(g, '#857a64', a + 3, 0, 3, WALL + 6);
    box(g, '#c0b59c', a - 9, 0, 18, 5);
    box(g, '#c0b59c', a - 9, WALL + 4, 18, 6);
  }
  // Nische mit dem Bild des Gründers
  box(g, '#1a1410', MX - 34, 0, 68, WALL + 3);
  box(g, '#c0b59c', MX - 37, WALL + 1, 74, 6);
  box(g, '#8f8468', MX - 37, WALL + 6, 74, 2);
  box(g, '#b98a3a', MX - 24, 2, 48, 44);
  box(g, '#f0cf7a', MX - 24, 2, 48, 1.4);
  box(g, '#6a4a1a', MX - 21, 5, 42, 38);
  founder(g);
  // Schatten unter der Wand
  const sh = g.createLinearGradient(0, WALL + 6, 0, WALL + 20);
  sh.addColorStop(0, 'rgba(0,0,0,.4)');
  sh.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sh;
  g.fillRect(0, WALL + 7, W, 13);
  // Leiter am Regal
  g.strokeStyle = '#8a6238';
  g.lineWidth = 1.8;
  for (const a of [0, 9]) {
    g.beginPath();
    g.moveTo(7 * TS + a, 8);
    g.lineTo(7 * TS + a - 5, WALL + 12);
    g.stroke();
  }
  for (let k = 0; k < 7; k++) box(g, '#8a6238', 7 * TS - 0.4 - k * 0.7, 12 + k * 7, 9.5, 1.4);
  // Pult mit Lupe und Rollen
  box(g, 'rgba(0,0,0,.3)', 5 * TS, 7 * TS - 2, 49, 5);
  box(g, '#5a3a20', 5 * TS, 6 * TS + 3, 48, 12);
  box(g, '#7e5632', 5 * TS - 1, 6 * TS - 3, 50, 7);
  box(g, '#ead9ae', 5 * TS + 8, 6 * TS - 2, 18, 5);
  oval(g, '#ead9ae', 5 * TS + 8, 6 * TS + 0.5, 1.6, 2.6);
  oval(g, '#c98a34', 5 * TS + 18, 6 * TS + 0.4, 1.8, 1.1);
  ring(g, '#b98a3a', 1, 5 * TS + 34, 6 * TS + 0.4, 3, 1.9);
  // Tisch mit drei Schatullen: Bronze, Holz, Ton
  box(g, 'rgba(0,0,0,.3)', 18 * TS, 6 * TS - 2, 49, 5);
  box(g, '#857a64', 18 * TS + 3, 5 * TS + 4, 42, 11);
  box(g, '#c8bda4', 18 * TS - 1, 5 * TS - 3, 50, 8);
  box(g, '#e2d8c0', 18 * TS - 1, 5 * TS - 3, 50, 1.4);
  [
    ['#a8742e', '#dca850'],
    ['#5a3820', '#8a5c36'],
    ['#a04e30', '#cc7a52'],
  ].forEach(([d, l], i) => {
    const x = 18 * TS + 4 + i * 15.6;
    box(g, d, x, 5 * TS - 10, 11, 9);
    box(g, l, x, 5 * TS - 10, 11, 3.4);
    box(g, '#1c120a', x, 5 * TS - 6.4, 11, 0.8);
    oval(g, '#e6c060', x + 5.5, 5 * TS - 5.4, 1.4, 1.6);
  });
  // Büsten vorn an den Seiten
  for (const x of [2.5, 24.5]) {
    const a = x * TS,
      y = 10 * TS;
    oval(g, 'rgba(0,0,0,.3)', a + 1, y, 9, 3);
    box(g, '#9a8e76', a - 6, y - 18, 12, 18);
    box(g, '#c8bda4', a - 7.5, y - 20, 15, 3.4);
    poly(g, '#e2dac8', [
      [a - 7, y - 20],
      [a - 4, y - 28],
      [a + 4, y - 28],
      [a + 7, y - 20],
    ]);
    oval(g, '#e2dac8', a, y - 32, 4.6, 5.4);
    oval(g, '#b8ae98', a, y - 28.6, 3.4, 3.2);
    box(g, '#8a806c', a - 2.6, y - 33, 1.4, 1);
    box(g, '#8a806c', a + 1.2, y - 33, 1.4, 1);
  }
  // übrige Wände, Ausgang ins Licht
  box(g, '#1a140c', 0, 0, 0.7 * TS, H);
  box(g, '#1a140c', W - 0.7 * TS, 0, 0.7 * TS, H);
  box(g, '#1a140c', 0, H - 0.8 * TS, W, 0.8 * TS);
  box(g, '#8f8468', 0.7 * TS, H - TS + 1, W - 1.4 * TS, 2.4);
  box(g, '#fff1c8', 13 * TS - 3, H - TS + 1, TS + 6, TS - 1);
  box(g, '#e8cf92', 13 * TS, H - TS + 3, TS, TS - 3);
  return c;
}

/** Bricius: schwarzer Mantel, kurzer Bart, dunkle Brille, eine Flamme in der Hand. */
function founder(g) {
  const x = MX;
  const bg = g.createLinearGradient(0, 5, 0, 43);
  bg.addColorStop(0, '#c89a4a');
  bg.addColorStop(1, '#7a4a24');
  g.fillStyle = bg;
  g.fillRect(x - 20, 6, 40, 36);
  oval(g, 'rgba(255,226,150,.5)', x, 19, 14, 13);
  poly(g, '#100e12', [
    [x - 17, 42],
    [x - 12, 29],
    [x + 12, 29],
    [x + 17, 42],
  ]);
  poly(g, '#26222c', [
    [x - 5, 29],
    [x, 38],
    [x + 5, 29],
  ]);
  box(g, '#a87850', x - 3, 25, 6, 5);
  oval(g, '#c8966a', x, 20, 6.4, 7.4);
  poly(g, '#14100e', [
    [x - 7, 19],
    [x - 6.6, 12.4],
    [x, 10.6],
    [x + 6.6, 12.4],
    [x + 7, 19],
    [x + 4.6, 15],
    [x - 4.6, 15],
  ]);
  box(g, '#050506', x - 7, 17.4, 14, 1.2);
  box(g, '#050506', x - 6, 17.4, 5.2, 3.8);
  box(g, '#050506', x + 0.8, 17.4, 5.2, 3.8);
  box(g, 'rgba(255,255,255,.7)', x - 5.2, 18.2, 1.5, 0.8);
  box(g, 'rgba(255,255,255,.7)', x + 1.6, 18.2, 1.5, 0.8);
  box(g, '#8a5a3a', x - 2, 23.8, 4, 0.8);
  oval(g, 'rgba(255,240,180,.5)', x + 14, 28, 5, 6);
  poly(g, '#fff0b0', [
    [x + 11.8, 31],
    [x + 14, 22],
    [x + 16.2, 31],
  ]);
  oval(g, '#c8966a', x + 14, 32.6, 2.8, 2);
}
let scrolls = null;
export function drawScrolls(g) {
  scrolls ||= paintScrolls();
  g.drawImage(scrolls, 0, 0, W, H);
}

/** Archiv live: Feuer in der Schale, Tuch vor dem Bild, Staub im Licht. */
export function scrollsFx(lights, flame) {
  const t = game.tm,
    S = game.S,
    grey = (S.flags.an_sealed || game.oracleGrey) && !S.done.labyr;
  // Tuch: verhängt, bis Kleon es fallen lässt
  const q = S.flags.an_sealed ? 1 : game.unveil ? Math.min(1, (t - game.unveil) / 0.9) : 0;
  if (q < 1) {
    const y = 3 + q * q * 46,
      h = 41 * (1 - q * 0.8);
    box(cx, '#5c1a24', MX - 23, y, 46, h);
    for (let k = 0; k < 6; k++)
      box(
        cx,
        k % 2 ? '#7c2632' : '#6c2029',
        MX - 23 + k * 7.8 + Math.sin(t * 0.8 + k) * 0.5,
        y,
        4.2,
        h,
      );
    box(cx, '#c9983f', MX - 23, y + h - 2, 46, 2);
  } else {
    // das Tuch liegt am Boden
    oval(cx, '#5c1a24', MX + 4, WALL + 9, 21, 3.4);
    oval(cx, '#7c2632', MX - 3, WALL + 8, 13, 2.4);
  }
  // Schale
  oval(cx, 'rgba(0,0,0,.35)', FX, FY + 6, 12, 4);
  box(cx, '#8f8468', FX - 4, FY - 5, 8, 11);
  oval(cx, '#7a5620', FX, FY - 6, 12, 4.6);
  oval(cx, '#c9983f', FX, FY - 7.6, 12, 4);
  oval(cx, '#24180e', FX, FY - 8, 9.4, 2.8);
  flame(FX, FY - 10, 1.5, grey ? '#8a8a96' : '#ffc850');
  lights.push([FX, FY - 8, grey ? 70 : 120], [MX, 24, 54]);
  for (const x of [5.4, 21]) lights.push([x * TS, 26, 62]);
  lights.push([13.5 * TS, 11 * TS, 46]);
  // schräges Licht von oben mit Staub
  cx.save();
  cx.globalCompositeOperation = 'lighter';
  for (const x of [6, 20]) {
    const g = cx.createLinearGradient(0, 0, 0, 9 * TS);
    g.addColorStop(0, 'rgba(255,232,170,.20)');
    g.addColorStop(1, 'rgba(255,232,170,0)');
    poly(cx, g, [
      [x * TS, 0],
      [x * TS + 20, 0],
      [x * TS + 66, 9 * TS],
      [x * TS + 20, 9 * TS],
    ]);
    for (let k = 0; k < 7; k++) {
      const p = (t * 0.05 + k / 7) % 1;
      box(
        cx,
        `rgba(255,236,190,${0.5 * Math.sin(p * Math.PI)})`,
        x * TS + 10 + p * 40 + Math.sin(t * 0.7 + k * 3) * 7,
        p * 8 * TS,
        1.2,
        1.2,
      );
    }
  }
  cx.restore();
}

// ---------- Agora ----------
/** Steine und Speer im Flug; wer gelandet ist, bleibt als Stein liegen, bis die Szene vorbei ist. */
export function thrownFx() {
  if (!game.thrown?.length) return;
  if (!game.stageFocus) return void (game.thrown = []);
  for (const o of game.thrown) {
    const q = Math.min(1, (game.tm - o.t) / o.d),
      x = (o.a[0] + (o.b[0] - o.a[0]) * q) * TS;
    let y = (o.a[1] + (o.b[1] - o.a[1]) * q) * TS;
    if (o.k === 'spear') {
      if (q >= 1) continue;
      y -= Math.sin(q * Math.PI) * 14;
      const a = Math.atan2(o.b[1] - o.a[1], o.b[0] - o.a[0]) + (q - 0.5) * 0.5;
      cx.save();
      cx.translate(x, y);
      cx.rotate(a);
      box(cx, '#6a4a2a', -14, -0.8, 24, 1.6);
      poly(cx, '#dfe6ee', [
        [10, -2.2],
        [16, 0],
        [10, 2.2],
      ]);
      cx.restore();
    } else if (o.k === 'sandal') {
      cx.save();
      cx.translate(x, y);
      cx.rotate(0.5);
      oval(cx, 'rgba(0,0,0,.3)', 0.6, 1.2, 5, 2.2);
      oval(cx, '#8a5a30', 0, 0, 4.8, 1.9);
      oval(cx, '#c08a50', 0, -0.4, 4, 1.3);
      box(cx, '#5a3418', 0.6, -2.4, 1.2, 3.2);
      box(cx, '#5a3418', -3, -2, 1.1, 2.6);
      cx.restore();
    } else {
      y -= Math.sin(q * Math.PI) * 26;
      if (q >= 1) y += 9 + (o.a[0] % 1) * 5;
      oval(cx, 'rgba(0,0,0,.3)', x + 0.6, y + 1.4, 2.8, 1.4);
      oval(cx, '#6e6a62', x, y, 2.6, 2.2);
      oval(cx, '#a29c90', x - 0.6, y - 0.7, 1.4, 1);
    }
  }
}

/** Bronzetor zum Tempelberg: zwei schwere Flügel, die sich nach dem Siegel öffnen (`game.gateT`). */
function gateFx() {
  const gx = Math.min(...ANTI_GATE.map((p) => p[0])),
    gy = ANTI_GATE[0][1],
    w = ANTI_GATE.length * TS,
    x = gx * TS,
    y = gy * TS - 14,
    h = 30;
  const p = game.S.flags.an_sealed
    ? game.gateT
      ? Math.max(0, Math.min(1, (game.tm - game.gateT) / 1.6))
      : 1
    : 0;
  const q = p * p * (3 - 2 * p),
    leaf = (w / 2) * (1 - q * 0.8);
  for (const s of [0, 1]) {
    const a = s ? x + w : x,
      e = s ? a - leaf : a + leaf,
      d = q * 7;
    // Flügel: an der Angel fest, vorn klappt er nach vorn auf
    const at = (u, v) => [a + (e - a) * u, y + v * h + d * u];
    const face = (c, u0, v0, u1, v1) =>
      poly(cx, c, [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]);
    face('#4a3010', 0, 0, 1, 1);
    face('#a8742e', 0.04, 0.03, 0.94, 0.97);
    face('#dca850', 0.04, 0.03, 0.94, 0.08);
    for (const v of [0.14, 0.42, 0.7]) {
      face('#7a5018', 0.16, v, 0.82, v + 0.2);
      face('#c08a3a', 0.2, v + 0.02, 0.78, v + 0.15);
    }
    const [rx, ry] = at(0.84, 0.55);
    if (q < 0.5) ring(cx, '#ffe09a', 1, rx, ry, 1.8, 2.2);
    // Pfeiler
    const px = s ? a : a - 9;
    box(cx, 'rgba(0,0,0,.28)', px - 1, y + h, 12, 3);
    box(cx, '#b8b0a0', px, y - 8, 9, h + 9);
    box(cx, '#ece6d8', px, y - 8, 3, h + 9);
    box(cx, '#d8d0c0', px - 1.5, y - 11, 12, 4);
    box(cx, '#c9983f', px + 2.5, y - 15, 4, 4);
  }
}

/** Luke in die Katakomben: Steinrahmen und Holzklappe; steht sie auf der Aufgabenliste, ist sie offen. */
function hatchFx(lights) {
  const f = game.S.flags,
    x = HATCH.x * TS,
    y = HATCH.y * TS,
    open = f.an_oracle && !f.an_cata && !f.an_sealed;
  box(cx, 'rgba(0,0,0,.3)', x - 16, y - 7, 33, 19);
  box(cx, '#b8b0a0', x - 16, y - 10, 32, 20);
  box(cx, '#ece6d8', x - 16, y - 10, 32, 3);
  if (!open) {
    box(cx, '#5a3c20', x - 12, y - 6, 24, 13);
    for (let k = 0; k < 4; k++) box(cx, '#7a5430', x - 11.4 + k * 6, y - 5.4, 5, 11.8);
    ring(cx, '#c9983f', 1.2, x, y + 1, 2.4, 2);
    return;
  }
  box(cx, '#0c0906', x - 12, y - 6, 24, 13);
  for (let k = 0; k < 3; k++)
    box(cx, `rgba(200,180,140,${0.5 - k * 0.15})`, x - 10, y + 4 - k * 4, 20, 2);
  poly(cx, '#7a5430', [
    [x - 12, y - 6],
    [x + 12, y - 6],
    [x + 13, y - 22],
    [x - 11, y - 22],
  ]);
  box(cx, '#5a3c20', x - 11, y - 15, 24, 2);
  const g = 0.35 + Math.sin(game.tm * 3) * 0.15;
  ring(cx, `rgba(255,220,130,${g})`, 1.4, x, y + 1, 17, 11);
  lights.push([x, y, 30]);
}

export function aureliaFx(lights) {
  hatchFx(lights);
  gateFx();
  shrineFx(lights);
}
