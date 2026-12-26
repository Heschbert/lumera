/**
 * Boote, die das Sturmhorn außerhalb der Rätselräume treibt (`game/drift.js`): das Floß mit der Seekiste im
 * Schiffsfriedhof und die Laternenboote der Flutkammer. Dazu die Flutkammer selbst (`game/tide.js`): Kaimauern,
 * Ketten des Siels, der Kiel des Flaggschiffs über der Nordwand, steigendes Wasser.
 */
import { RH, RW, TS } from '../core/config.js';
import { game } from '../core/state.js';
import { find } from '../world/kits.js';
import { BASIN, BASIN_MAP, HALL } from '../world/tide.js';
import { RAFT, RAFT_AT } from '../world/wrecks.js';
import { cx } from './view.js';

const box = (g, c, x, y, w, h) => ((g.fillStyle = c), g.fillRect(x, y, w, h));
const oval = (g, c, x, y, a, b = a) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, a, b, 0, 0, 7);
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

function whirl(x, y, r = 9) {
  oval(cx, 'rgba(8,24,40,.7)', x, y, r, r * 0.8);
  cx.lineWidth = 1.2;
  for (let n = 1; n < 4; n++) {
    cx.strokeStyle = `rgba(214,236,246,${0.95 - n * 0.2})`;
    cx.beginPath();
    cx.ellipse(x, y, (n * r) / 3.4, (n * r) / 4.2, 0, game.tm * 4 - n, game.tm * 4 - n + 4.2);
    cx.stroke();
  }
}

/** Floß aus Wrackholz; `chest`: die Seekiste steht noch darauf. */
function raft(b, chest) {
  const y = b.y + Math.sin(game.tm * 1.7) * 0.9;
  oval(cx, 'rgba(8,28,44,.4)', b.x, y + 8, 14, 5);
  for (let k = 0; k < 5; k++)
    box(cx, k % 2 ? '#6a4a2c' : '#7a5634', b.x - 11 + k * 4.6, y - 6, 4, 15);
  box(cx, '#3a2616', b.x - 12, y - 3, 24, 1.6);
  box(cx, '#3a2616', b.x - 12, y + 5, 24, 1.6);
  if (chest) {
    cx.save();
    cx.translate(b.x, y - 3);
    cx.scale(0.72, 0.72);
    seaChest(0, 0);
    cx.restore();
  }
}

/** Laternenboot; `dry`: es liegt gestrandet auf dem Grund. */
function lanternBoat(b, dry, L) {
  const y = b.y + (dry ? 2 : Math.sin(game.tm * 2 + b.x) * 0.9);
  cx.save();
  cx.translate(b.x, y);
  if (dry) cx.rotate(0.22);
  oval(cx, 'rgba(0,0,0,.3)', 0, 5, 10, 3);
  cx.fillStyle = '#4a2e1a';
  cx.beginPath();
  cx.moveTo(-11, -3);
  cx.lineTo(11, -3);
  cx.lineTo(7, 5);
  cx.lineTo(-7, 5);
  cx.closePath();
  cx.fill();
  box(cx, '#9a6a3c', -11, -4, 22, 2.4);
  box(cx, '#2a1a10', -0.8, -15, 1.6, 12);
  box(cx, '#1c1c24', -3.4, -17, 6.8, 8);
  box(cx, dry ? '#a87a3a' : '#ffd76a', -2, -15.6, 4, 5);
  cx.restore();
  L.push([b.x, y - 12, dry ? 26 : 46]);
}

/** Boote in Lios Welt (unter den Figuren). */
export function boatsFx(L) {
  const q = game.boats;
  if (!q || q.w !== game.world) return;
  if (q.raft) {
    if (!q.done) {
      RAFT.m.forEach((row, y) =>
        [...row].forEach(
          (c, x) => c === '@' && whirl((RAFT.ox + x + 0.5) * TS, (RAFT.oy + y + 0.5) * TS),
        ),
      );
      // Liegeplatz am Steg und die Netzleine, an der das Becken endet
      const dx = RAFT_AT.x * TS,
        dy = RAFT_AT.y * TS;
      cx.strokeStyle = `rgba(255,230,128,${0.5 + Math.sin(game.tm * 3) * 0.25})`;
      cx.lineWidth = 1.4;
      cx.setLineDash([3, 2]);
      cx.strokeRect(dx - 3, dy + 1, 22, 16);
      cx.setLineDash([]);
      const x1 = (RAFT.ox + 13) * TS,
        y0 = RAFT.oy * TS,
        y1 = (RAFT.oy + RAFT.h) * TS;
      for (let x = RAFT.ox * TS + 6; x < x1; x += 13) floatBall(x, y1);
      for (let y = y0 + 4; y < y1; y += 13) floatBall(x1, y);
    }
    raft(q.b[0], !q.done);
    return;
  }
  const dry = game.tide && ['ebb', 'dry'].includes(game.tide.ph);
  for (const b of q.b) lanternBoat(b, dry || game.tide?.rows < 4, L);
}
const floatBall = (x, y) => {
  const o = Math.sin(game.tm * 2 + x + y) * 0.8;
  oval(cx, 'rgba(8,28,44,.35)', x, y + 2.4 + o, 3.4, 1.6);
  oval(cx, '#c84a3a', x, y + o, 2.4);
  oval(cx, '#f0d8c8', x - 0.6, y - 0.8 + o, 0.9);
};

let sheetC = null;
const HW = RW * 2 * TS,
  HH = RH * TS;
/** Festes Bild der Halle: Kaimauern links und rechts, Planken, der Kiel über der Nordwand. */
function sheet() {
  if (sheetC) return sheetC;
  const c = (sheetC = document.createElement('canvas'));
  c.width = HW * 2;
  c.height = HH * 2;
  const g = c.getContext('2d');
  g.scale(2, 2);
  const x0 = (BASIN.ox - 3 * RW) * TS,
    x1 = x0 + BASIN.w * TS;
  // Ufer: Bohlen auf Stein
  for (const [a, b] of [
    [TS, x0],
    [x1, HW - TS],
  ])
    for (let y = TS, k = 0; y < HH - TS; y += 8, k++) {
      box(g, k % 2 ? '#4e4a48' : '#565250', a, y, b - a, 7.2);
      box(g, 'rgba(220,214,200,.12)', a, y, b - a, 1);
      for (let x = a + ((k * 37) % 46); x < b; x += 46) box(g, 'rgba(20,18,20,.5)', x, y, 1, 7.2);
    }
  // Grund des Beckens: nasser Schlick mit alten Wasserlinien
  box(g, '#2c3238', x0, TS, x1 - x0, HH - TS * 2);
  for (let k = 0; k < 70; k++) {
    const x = x0 + 6 + ((k * 73) % (x1 - x0 - 16)),
      y = TS + 5 + ((k * 41) % (HH - TS * 2 - 10));
    oval(g, k % 3 ? 'rgba(20,26,32,.55)' : 'rgba(120,150,150,.16)', x, y, 5 + (k % 5), 1.8);
  }
  for (let k = 0; k < 9; k++) {
    const x = x0 + 20 + ((k * 57) % (x1 - x0 - 40)),
      y = TS + 18 + ((k * 31) % (HH - TS * 2 - 30));
    curve(g, '#6e6a5c', 1.4, x, y, x + 5, y - 5, x + 10, y);
    oval(g, '#8a8672', x + 14, y + 2, 1.8, 1.3);
  }
  // Kaikanten mit Tang und Ringen
  for (const [x, k] of [
    [x0, 1],
    [x1, -1],
  ]) {
    box(g, '#1a1c22', x - (k > 0 ? 3 : 0), TS, 3, HH - TS * 2);
    box(g, '#8a857c', x - (k > 0 ? 6 : -3), TS, 3, HH - TS * 2);
    for (let y = TS + 8; y < HH - TS; y += 22) {
      curve(g, '#3e6a4a', 1.6, x, y, x + k * 5, y + 6, x + k * 2, y + 13);
      g.strokeStyle = '#9a9aa4';
      g.lineWidth = 1.2;
      g.beginPath();
      g.arc(x - k * 5, y + 12, 2.4, 0, 7);
      g.stroke();
    }
  }
  // Der Kiel des Flaggschiffs hat die Decke durchbrochen
  g.fillStyle = '#20262e';
  g.beginPath();
  g.moveTo(HW * 0.18, 0);
  g.lineTo(HW * 0.82, 0);
  g.quadraticCurveTo(HW * 0.7, 30, HW * 0.5, 34);
  g.quadraticCurveTo(HW * 0.3, 30, HW * 0.18, 0);
  g.fill();
  for (let k = 0; k < 5; k++)
    curve(
      g,
      k % 2 ? '#39424e' : '#313944',
      3,
      HW * (0.2 + k * 0.012),
      3 + k * 5,
      HW * 0.5,
      14 + k * 5.4,
      HW * (0.8 - k * 0.012),
      3 + k * 5,
    );
  box(g, '#4e5968', HW * 0.5 - 60, 31, 120, 4);
  return c;
}

/** Die Halle, bevor Figuren kommen. */
export function tideFx(L) {
  const w = game.world,
    r = game.room;
  if (w.id !== 'nebel' || !r) return;
  const [rx, ry] = HALL.split(',').map(Number),
    X = rx * RW * TS,
    Y = ry * RH * TS;
  // auch durch die Tür aus den Nachbarräumen zu ahnen
  if (r.k !== HALL && (Math.abs(r.y - ry) > 1 || r.x < rx || r.x > rx + 1)) return;
  const t = game.tide,
    x0 = BASIN.ox * TS,
    y0 = BASIN.oy * TS,
    bw = BASIN.w * TS,
    bh = BASIN.h * TS,
    wet = (t?.rows || 0) * TS,
    T = game.tm;
  // Das Wasser selbst sind Kacheln; das Bild der Halle lässt sie frei
  const c = sheet();
  cx.drawImage(c, 0, 0, (x0 - X) * 2, HH * 2, X, Y, x0 - X, HH);
  cx.drawImage(
    c,
    (x0 - X + bw) * 2,
    0,
    (HW - (x0 - X) - bw) * 2,
    HH * 2,
    x0 + bw,
    Y,
    HW - (x0 - X) - bw,
    HH,
  );
  const dryH = Y + HH - TS - wet - Y;
  cx.drawImage(c, (x0 - X) * 2, 0, bw * 2, dryH * 2, x0, Y, bw, dryH);
  if (!t || r.k !== HALL) return;
  const flood = t.rows > 0;
  // Vorwarnung: der Grund glänzt, Wasser quillt von unten
  if (t.ph === 'rise' || t.ph === 'drain') {
    const y = y0 + bh - wet;
    for (let k = 0; k < 14; k++) {
      const a = ((T * 0.8 + k * 0.37) % 1) * 9;
      oval(
        cx,
        `rgba(200,232,244,${0.7 - a * 0.07})`,
        x0 + 8 + ((k * 61) % (bw - 16)),
        y - 1 + Math.sin(T * 4 + k) * 2,
        4 + a,
        1.6,
      );
    }
    box(cx, 'rgba(238,250,255,.75)', x0, y - 1.5, bw, 2);
    if (t.ph === 'rise' && !t.rows) {
      cx.fillStyle = `rgba(110,190,220,${0.12 + 0.1 * Math.sin(T * 9)})`;
      cx.fillRect(x0, y0, bw, bh);
    }
    // Tropfen vom Kiel
    for (let k = 0; k < 10; k++) {
      const q = (T * 1.4 + k * 0.31) % 1;
      box(
        cx,
        `rgba(190,226,240,${0.8 - q * 0.6})`,
        X + HW * (0.3 + k * 0.045),
        Y + 32 + q * 40,
        1.2,
        5,
      );
    }
  }
  const at = (i) => [x0 + ((i % 13) + 0.5) * TS, y0 + (Math.floor(i / 13) + 0.5) * TS];
  for (const i of find(BASIN_MAP, 'o')) {
    const [x, y] = at(i);
    oval(cx, 'rgba(0,0,0,.3)', x, y + 6, 8, 3);
    box(cx, '#2a323a', x - 6, y - 4, 12, 10);
    box(cx, '#56646c', x - 5, y - 6, 9, 7);
    box(cx, '#7c8c94', x - 4, y - 6, 5, 2);
  }
  for (const i of find(BASIN_MAP, '@')) {
    const [x, y] = at(i);
    if (flood) whirl(x, y, 8);
    else {
      // Abfluss: ein Gitter im Boden
      oval(cx, '#0e1216', x, y, 7, 5.4);
      for (let k = -2; k <= 2; k++) box(cx, '#5a626a', x + k * 2.6 - 0.5, y - 4.4, 1, 8.8);
    }
  }
  const q = game.boats;
  for (const i of find(BASIN_MAP, 'D')) {
    // Kette des Siels: ein Ring, an dem ein Boot festmacht
    const [x, y] = at(i),
      on = q?.s.b.includes(-1 - i),
      up = y < y0 + bh / 2;
    for (let k = 0; k < 3; k++)
      box(cx, k % 2 ? '#6a6e78' : '#9a9ea8', x - 1.4, up ? y - 10 - k * 5 : y + 7 + k * 5, 2.8, 4);
    cx.strokeStyle = on
      ? '#ffe680'
      : `rgba(255,230,128,${flood ? 0.55 + Math.sin(T * 3) * 0.3 : 0.35})`;
    cx.lineWidth = 1.8;
    cx.beginPath();
    cx.ellipse(x, y, 9, 6.6, 0, 0, 7);
    cx.stroke();
    if (on) L.push([x, y, 50]);
  }
  cx.lineWidth = 1;
}
