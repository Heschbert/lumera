/**
 * Bild der Fahrt durch das Graue Meer (`game/voyage.js`): die „Morgenstern“ von oben, Geisterschiffe, Bojen,
 * Schiffbrüchige, Strömung und Strudel. Darüber liegt der Nebel als eigene kleine Leinwand; Löcher reißen das Schiff,
 * brennende Bojen und das Sturmhorn hinein.
 */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { HULL, armPhase } from '../game/voyage.js';
import { CHART, GOAL, WHIRL } from '../world/voyage.js';
import { puffImg } from './ships.js';
import { VH, VW, cx } from './view.js';

const box = (c, x, y, w, h) => ((cx.fillStyle = c), cx.fillRect(x, y, w, h));
const oval = (c, x, y, a, b = a) => {
  cx.fillStyle = c;
  cx.beginPath();
  cx.ellipse(x, y, a, b, 0, 0, 7);
  cx.fill();
};
const glow = (x, y, r, rgb, a) => {
  const g = cx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  cx.fillStyle = g;
  cx.fillRect(x - r, y - r, r * 2, r * 2);
};

/** Ein Segler von oben, Bug nach rechts. `L`: halbe Länge. */
function hull(L, c) {
  cx.beginPath();
  cx.moveTo(L, 0);
  cx.quadraticCurveTo(L * 0.62, -L * 0.42, 0, -L * 0.4);
  cx.lineTo(-L * 0.86, -L * 0.32);
  cx.lineTo(-L, 0);
  cx.lineTo(-L * 0.86, L * 0.32);
  cx.lineTo(0, L * 0.4);
  cx.quadraticCurveTo(L * 0.62, L * 0.42, L, 0);
  cx.closePath();
  cx.fillStyle = c;
  cx.fill();
}
/** Quer stehendes Segel, vom Wind nach vorn gewölbt. */
function sail(x, half, belly, c, edge) {
  cx.beginPath();
  cx.moveTo(x, -half);
  cx.quadraticCurveTo(x + belly, 0, x, half);
  cx.quadraticCurveTo(x + belly * 0.35, 0, x, -half);
  cx.fillStyle = c;
  cx.fill();
  cx.strokeStyle = edge;
  cx.lineWidth = 0.8;
  cx.stroke();
}

function morgenstern(s) {
  const T = game.tm,
    v = Math.hypot(s.vx, s.vy) / 50;
  cx.save();
  cx.translate(s.x, s.y + Math.sin(T * 1.7) * 0.7);
  // Bugwelle und Kielwasser
  cx.rotate(s.a);
  cx.strokeStyle = `rgba(230,244,250,${0.15 + v * 0.45})`;
  cx.lineWidth = 1.3;
  for (const k of [-1, 1]) {
    cx.beginPath();
    cx.moveTo(19, k * 2);
    cx.quadraticCurveTo(4, k * 11, -20 - v * 14, k * (11 + v * 7));
    cx.stroke();
  }
  if (s.inv > 0 && Math.floor(T * 12) % 2) cx.globalAlpha = 0.55;
  cx.rotate(Math.sin(T * 1.3) * 0.02);
  hull(21, 'rgba(10,24,36,.4)');
  hull(19.5, '#3a2416');
  hull(17.5, '#8a5a34');
  for (let x = -13; x < 12; x += 3.4) box('rgba(58,36,22,.5)', x, -6, 0.7, 12);
  box('#6a4426', -15.5, -5, 6, 10);
  box('#c8a040', -16, -5.4, 1.2, 10.8);
  box('#5a3a20', 14, -0.7, 10, 1.4);
  sail(-6, 11, 7, '#efe8d6', '#a89878');
  sail(5, 12.5, 8, '#f8f2e2', '#a89878');
  oval('#3a2416', -4.6, 0, 1.6);
  oval('#3a2416', 6.6, 0, 1.6);
  // Lio am Ruder
  oval('#2bd3c5', -12.5, 0, 2.2);
  oval('#6b3d1c', -12.2, 0, 1.4);
  cx.restore();
}

function ghost(g) {
  const T = game.tm,
    a = Math.atan2(g.vy, g.vx || 0.01);
  g.look =
    g.look === undefined
      ? a
      : g.look + Math.atan2(Math.sin(a - g.look), Math.cos(a - g.look)) * 0.03;
  cx.save();
  cx.translate(g.x, g.y + Math.sin(T * 0.9 + g.i) * 1.2);
  cx.rotate(g.look);
  hull(23, 'rgba(10,20,30,.35)');
  hull(21, '#23262e');
  hull(19, '#4a4e5a');
  for (let x = -15; x < 13; x += 4) box('rgba(20,22,30,.55)', x, -6.5, 1, 13);
  sail(-7, 12, 5, 'rgba(150,154,166,.85)', '#3a3e4a');
  sail(6, 13, 6, 'rgba(164,168,180,.85)', '#3a3e4a');
  box('#23262e', -3, -8, 3.5, 5);
  box('#23262e', 9, 3, 3, 6);
  cx.restore();
}

/** Wellen, Gischt an den Klippen und der Schatten des Kraken: bewegtes Wasser statt einer Fläche. */
function water(s) {
  const T = game.tm,
    C = game.cam;
  for (let gy = Math.floor(C.y / 26) - 1; gy < (C.y + VH) / 26 + 1; gy++)
    for (let gx = Math.floor(C.x / 58) - 1; gx < (C.x + VW) / 58 + 1; gx++) {
      const k = Math.sin(gx * 127.1 + gy * 311.7) * 43758.5,
        q = k - Math.floor(k),
        x = gx * 58 + q * 40 + Math.sin(T * 0.5 + gy) * 6,
        y = gy * 26 + q * 12 + Math.sin(T * 0.9 + gx * 1.7 + gy) * 3,
        a = 0.1 + 0.16 * Math.max(0, Math.sin(T * 0.8 + q * 9));
      cx.strokeStyle = `rgba(206,222,236,${a})`;
      cx.lineWidth = 1.4;
      cx.beginPath();
      cx.moveTo(x, y);
      cx.quadraticCurveTo(x + 9, y - 4, x + 18, y);
      cx.quadraticCurveTo(x + 27, y + 4, x + 36, y);
      cx.stroke();
    }
  // Brandung: weiße Säume, wo Wasser an Fels stößt
  const w = s.w,
    x0 = Math.max(1, Math.floor(C.x / TS) - 1),
    x1 = Math.min(w.w - 2, Math.ceil((C.x + VW) / TS) + 1),
    y0 = Math.max(1, Math.floor(C.y / TS) - 1),
    y1 = Math.min(w.h - 2, Math.ceil((C.y + VH) / TS) + 1),
    sea = w.t[Math.floor(s.at.y) * w.w + Math.floor(s.at.x)];
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      if (w.t[y * w.w + x] !== sea) continue;
      const p = 0.5 + 0.5 * Math.sin(T * 1.6 + x * 0.9 + y * 0.6);
      for (const [a, b] of [
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0],
      ]) {
        if (w.t[(y + b) * w.w + x + a] === sea) continue;
        const X = x * TS + 8 + a * (7 - p * 3),
          Y = y * TS + 8 + b * (7 - p * 3);
        oval(`rgba(236,246,252,${0.2 + p * 0.4})`, X, Y, a ? 2 + p * 2 : 8, b ? 2 + p * 2 : 8);
      }
    }
}

/** Der Kraken: ein Schatten, breiter als das Schiff, mit einem Auge; darüber Arme, erst als Brodeln, dann aus Fleisch. */
function kraken(s) {
  const b = s.beast,
    T = game.tm;
  if (!b) return;
  const show = Math.min(1, (b.t || 0) / 2) * (b.calm > 0 ? 0.35 : 1),
    X = s.x + Math.sin(T * 0.4) * 34,
    Y = s.y + 26 + Math.cos(T * 0.33) * 20;
  for (let k = 0; k < 8; k++) {
    const a = k * 0.785 + T * 0.18;
    cx.strokeStyle = `rgba(8,12,26,${0.34 * show})`;
    cx.lineWidth = 15;
    cx.lineCap = 'round';
    cx.beginPath();
    cx.moveTo(X + Math.cos(a) * 34, Y + Math.sin(a) * 24);
    cx.quadraticCurveTo(
      X + Math.cos(a + 0.4) * 80,
      Y + Math.sin(a + 0.4) * 56,
      X + Math.cos(a + Math.sin(T * 0.9 + k) * 0.4) * 122,
      Y + Math.sin(a + Math.sin(T * 0.9 + k) * 0.4) * 84,
    );
    cx.stroke();
  }
  cx.lineCap = 'butt';
  oval(`rgba(8,12,26,${0.5 * show})`, X, Y, 54, 38);
  const lid = Math.sin(T * 0.7) > -0.8 ? 1 : 0.15;
  oval(`rgba(196,120,255,${0.5 * show})`, X, Y - 4, 13, 8 * lid);
  oval(
    `rgba(20,8,34,${0.9 * show})`,
    X + Math.max(-5, Math.min(5, (s.x - X) * 0.2)),
    Y - 4,
    3,
    7 * lid,
  );
  for (const a of b.arms) {
    const [warn, up] = armPhase(a);
    if (up <= 0 && a.gone === undefined) {
      // es brodelt: ein Ring, der sich zuzieht
      cx.strokeStyle = `rgba(255,120,110,${0.35 + warn * 0.55})`;
      cx.lineWidth = 1.6;
      cx.beginPath();
      cx.ellipse(a.x, a.y, 24, 18, 0, 0, 7);
      cx.stroke();
      oval(`rgba(8,12,26,${0.25 + warn * 0.4})`, a.x, a.y, 24 * warn, 18 * warn);
      for (let k = 0; k < 9; k++) {
        const q = (T * 1.8 + k * 0.37) % 1;
        oval(
          `rgba(230,242,250,${0.8 * (1 - q)})`,
          a.x + Math.cos(k * 2.4) * 17 * warn,
          a.y + Math.sin(k * 2.4) * 12 * warn - q * 7,
          1.4 + q * 2.2,
        );
      }
      continue;
    }
    // der Arm steht: gebogen, dick am Wasser, Saugnäpfe innen
    const h = 62 * up,
      n = 11;
    oval('rgba(236,246,252,.75)', a.x, a.y + 2, 19, 9);
    oval('rgba(10,20,34,.7)', a.x, a.y + 2, 13, 6);
    for (let k = 0; k < n; k++) {
      const q = k / (n - 1),
        x = a.x + a.side * Math.sin(q * 2.5 + T * 2) * 15 * q,
        y = a.y - q * h,
        w = 9.5 * (1 - q * 0.74);
      oval('#1c1030', x, y, w + 1.3, w + 1.3);
      oval(q > 0.75 ? '#6a4a9a' : '#47306e', x, y, w);
      if (k % 2 && k < 10) oval('#c8a0d8', x - a.side * w * 0.45, y, w * 0.26);
    }
  }
}

/** Alles auf dem Wasser, unter dem Nebel. */
export function voyageSea() {
  const s = game.sail;
  if (!s || game.world !== s.w) return;
  const T = game.tm,
    C = game.cam;
  // hier hat das Meer keine Farbe mehr
  box('rgba(66,72,86,.38)', C.x, C.y, VW, VH);
  water(s);
  kraken(s);
  // Strömung: helle Striche ziehen nach Westen
  cx.strokeStyle = 'rgba(214,234,244,.4)';
  cx.lineWidth = 1.1;
  CHART.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== '<') return;
      const px = x * 2 * TS + 32 - ((T * 34 + ((x * 13 + y * 29) % 32)) % 32),
        py = y * 2 * TS + 6 + ((x * 7 + y * 11) % 20);
      if (px < C.x - 30 || px > C.x + VW + 30 || py < C.y - 10 || py > C.y + VH + 10) return;
      cx.beginPath();
      cx.moveTo(px, py);
      cx.quadraticCurveTo(px + 8, py - 2.5, px + 17, py);
      cx.stroke();
    }),
  );
  const wx = WHIRL.x * TS,
    wy = WHIRL.y * TS;
  glow(wx, wy, 52, '8,20,32', 0.85);
  for (let n = 1; n < 7; n++) {
    cx.strokeStyle = `rgba(210,232,242,${0.75 - n * 0.09})`;
    cx.beginPath();
    cx.ellipse(wx, wy, n * 8, n * 6.4, 0, T * 2.6 - n * 0.7, T * 2.6 - n * 0.7 + 4.2);
    cx.stroke();
  }
  for (const b of s.buoys) {
    const y = b.y + Math.sin(T * 1.8 + b.x) * 1.2;
    oval('rgba(10,24,36,.35)', b.x, y + 4, 7, 2.6);
    box('#7a2a20', b.x - 4, y - 2, 8, 6);
    box('#d8d0c0', b.x - 4, y, 8, 1.6);
    box('#2a2a32', b.x - 1, y - 12, 2, 10);
    box(b.on ? '#ffe08a' : '#4a4e5a', b.x - 2.6, y - 15, 5.2, 5);
    if (b.on) glow(b.x, y - 12, 30, '255,206,110', 0.6);
  }
  for (const m of s.men) {
    const y = m.y + Math.sin(T * 2 + m.x) * 1;
    oval('rgba(10,24,36,.35)', m.x, y + 3, 9, 3);
    box('#6a4a2c', m.x - 9, y, 18, 3);
    oval('#e0b090', m.x, y - 4, 2.6);
    box('#4a5a7a', m.x - 3, y - 2, 6, 3);
    // winkt
    cx.strokeStyle = '#e0b090';
    cx.lineWidth = 1.4;
    cx.beginPath();
    cx.moveTo(m.x + 3, y - 2);
    cx.lineTo(m.x + 6 + Math.sin(T * 6) * 2, y - 8);
    cx.stroke();
  }
  for (const g of s.ghosts) ghost(g);
  morgenstern(s);
  // der Stoß ins Horn läuft als Ringe voraus
  const p = (T - (s.blast ?? -9)) / 0.9;
  if (p < 1)
    for (let n = 0; n < 3; n++) {
      const q = p - n * 0.14;
      if (q <= 0) continue;
      cx.strokeStyle = `rgba(240,248,252,${(1 - p) * 0.8})`;
      cx.lineWidth = 2;
      cx.beginPath();
      cx.arc(s.x, s.y, 20 + q * 130, s.a - 0.55, s.a + 0.55);
      cx.stroke();
    }
}

/** Auflösung des Nebels gegenüber der Welt. */
const Q = 0.5;
let fogC = null;

/** Der Nebel, darüber Lichter, die hindurchscheinen, und der Zustand des Rumpfs. */
export function voyageFog() {
  const s = game.sail;
  if (!s || game.world !== s.w) return;
  const T = game.tm,
    C = game.cam,
    w = Math.ceil(VW * Q) + 2,
    h = Math.ceil(VH * Q) + 2;
  fogC ||= document.createElement('canvas');
  if (fogC.width !== w || fogC.height !== h) ((fogC.width = w), (fogC.height = h));
  const g = fogC.getContext('2d'),
    img = puffImg();
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, w, h);
  // Mit dem Kraken wird der Nebel dunkel
  const n = Math.min(1, (s.beast?.t || 0) / 4);
  g.fillStyle = `rgba(${126 - n * 52},${131 - n * 52},${146 - n * 38},.94)`;
  g.fillRect(0, 0, w, h);
  // Schwaden, an der Welt verankert, ziehen langsam gegen den Wind
  g.globalAlpha = 0.5 - n * 0.24;
  for (let i = 0; i < 16; i++) {
    const sx = w + 110,
      sy = h + 90,
      x = ((((i * 83 + T * (3 + (i % 3)) - C.x * Q) % sx) + sx) % sx) - 55,
      y = ((((i * 47 - C.y * Q) % sy) + sy) % sy) - 45,
      r = 70 + (i % 4) * 16;
    g.drawImage(img, x - r / 2, y - r / 2, r, r);
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a = 1) => {
    const X = (x - C.x) * Q,
      Y = (y - C.y) * Q,
      R = r * Q;
    if (X < -R || Y < -R || X > w + R || Y > h + R) return;
    const k = g.createRadialGradient(X, Y, R * 0.35, X, Y, R);
    k.addColorStop(0, `rgba(0,0,0,${a})`);
    k.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = k;
    g.fillRect(X - R, Y - R, R * 2, R * 2);
  };
  hole(s.x, s.y, 66 + Math.sin(T * 0.8) * 3);
  for (const b of s.buoys) if (b.on) hole(b.x, b.y, 48);
  for (const c of s.clear) {
    const k = Math.min(1, (7 - c.t) * 2.4, c.t / 2.6);
    hole(c.x, c.y, c.r * (0.6 + k * 0.4) * 1.25, k);
  }
  const smooth = cx.imageSmoothingEnabled;
  cx.imageSmoothingEnabled = true;
  cx.drawImage(fogC, C.x, C.y, w / Q, h / Q);
  cx.imageSmoothingEnabled = smooth;
  for (const m of s.men) glow(m.x, m.y - 6, 22, '255,214,130', 0.3 + Math.sin(T * 3 + m.x) * 0.12);
  // die Sturmlaterne am Ziel scheint durch
  glow(GOAL.x * TS, GOAL.y * TS - 26, 80, '255,206,110', 0.5 + Math.sin(T * 1.4) * 0.12);
  // Wetterleuchten hinter dem Nebel und Regenschlieren, sobald der Kraken da ist
  if (s.beast) {
    const f = T % 5.7;
    if (f < 0.1 || (f > 0.2 && f < 0.26)) box('rgba(214,220,255,.28)', C.x, C.y, VW, VH);
    cx.strokeStyle = 'rgba(210,222,240,.3)';
    cx.lineWidth = 0.9;
    cx.beginPath();
    for (let k = 0; k < 60; k++) {
      const x = C.x + ((k * 61.3 + T * 60) % (VW + 20)) - 10,
        y = C.y + ((k * 37.9 + T * 340) % (VH + 20)) - 10;
      cx.moveTo(x, y);
      cx.lineTo(x - 3, y + 9);
    }
    cx.stroke();
  }
  glow(
    s.x - Math.cos(s.a) * 15,
    s.y - Math.sin(s.a) * 15,
    46,
    '255,206,120',
    0.42 + Math.sin(T * 5) * 0.05,
  );
  // Rumpf: eine Planke je Stoß, den er noch aushält
  const x0 = C.x + VW / 2 - HULL * 7,
    y0 = C.y + 10;
  box('rgba(14,16,24,.55)', x0 - 4, y0 - 4, HULL * 14 + 6, 13);
  for (let i = 0; i < HULL; i++) {
    const on = i < s.hull;
    box(on ? '#b07a44' : '#3a3a44', x0 + i * 14, y0, 12, 5);
    if (on) box('#d8a868', x0 + i * 14, y0, 12, 1.3);
  }
}
