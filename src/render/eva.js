/** Außenbords (Kapitel 7): Sterne, Mond und Erde, Wrackteile, Risse, Kapseln, Trümmer; dazu die Figur des Lichtsplitters. */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { CORE_R } from '../game/eva.js';
import { BUOYS, HATCH_EVA, HULLS, RIFTS } from '../world/eva.js';
import { box, glowAt, line, oval, poly, rnd } from './halls.js';
import { VH, VW, cx } from './view.js';

const seen = (x, y, m = 60) =>
  x > game.cam.x - m && x < game.cam.x + VW + m && y > game.cam.y - m && y < game.cam.y + VH + m;

export function evaGround(r, lights) {
  const T = game.tm,
    c = game.cam;
  box(cx, '#05060f', c.x, c.y, VW, VH);
  // Nebel und drei Sternschichten, je tiefer, desto langsamer
  for (let k = 0; k < 5; k++) {
    const x = c.x + ((((k * 170 - c.x * 0.12) % (VW + 260)) + VW + 260) % (VW + 260)) - 130,
      y = c.y + 30 + ((k * 67) % VH);
    glowAt(x, y, 120, k % 2 ? '90,60,170' : '40,90,170', 0.16);
  }
  for (const [n, p, s] of [
    [70, 0.08, 1],
    [44, 0.2, 1.5],
    [18, 0.38, 2.1],
  ])
    for (let k = 0; k < n; k++) {
      const x = c.x + ((((k * 97.7 + s * 31 - c.x * p) % VW) + VW) % VW),
        y = c.y + ((((k * 61.3 + s * 17 - c.y * p) % VH) + VH) % VH);
      box(
        cx,
        `rgba(230,236,255,${0.45 + 0.4 * Math.sin(T * (1 + (k % 5) * 0.4) + k)})`,
        x,
        y,
        s,
        s,
      );
    }
  // Die Erde, halb im Schatten
  const ex = c.x + VW * 0.74 - c.x * 0.05,
    ey = c.y + VH * 0.86 - c.y * 0.1;
  glowAt(ex, ey, 112, '80,150,255', 0.4);
  oval(cx, '#17407e', ex, ey, 72);
  oval(cx, '#2c6ab4', ex - 9, ey - 9, 60);
  for (let k = 0; k < 6; k++)
    oval(cx, k % 2 ? '#3d8a5a' : '#4f9a68', ex - 34 + k * 13, ey - 32 + ((k * 23) % 40), 11 - k, 6);
  for (let k = 0; k < 5; k++)
    oval(
      cx,
      'rgba(255,255,255,.4)',
      ex - 40 + k * 19 + Math.sin(T * 0.1 + k) * 4,
      ey - 26 + ((k * 17) % 44),
      15,
      2.4,
    );
  oval(cx, 'rgba(4,6,18,.6)', ex + 28, ey + 24, 66);
  // Risse der Leere
  RIFTS.forEach((q, i) => {
    const x = q.x * TS,
      y = q.y * TS;
    if (!seen(x, y, 120)) return;
    glowAt(x, y, 104, '120,70,230', 0.36);
    for (let k = 0; k < 5; k++) {
      cx.strokeStyle = `rgba(${160 + k * 14},${110 + k * 18},255,${0.7 - k * 0.11})`;
      cx.lineWidth = 1.7;
      cx.beginPath();
      const a = T * (1.9 - k * 0.24) + i + k;
      cx.ellipse(x, y, 16 + k * 13, 9 + k * 9, a * 0.3, a, a + 4.2);
      cx.stroke();
    }
    for (let k = 0; k < 16; k++) {
      const q2 = 1 - ((T * 0.35 + k / 16) % 1),
        a = k * 2.4 + (1 - q2) * 5;
      box(
        cx,
        `rgba(210,190,255,${0.9 - q2 * 0.6})`,
        x + Math.cos(a) * q2 * 92,
        y + Math.sin(a) * q2 * 66,
        1.8,
        1.8,
      );
    }
    oval(cx, '#000', x, y, CORE_R + Math.sin(T * 4) * 1.4);
    cx.strokeStyle = '#e8d8ff';
    cx.lineWidth = 1.4;
    cx.beginPath();
    cx.arc(x, y, CORE_R + 1.5, 0, 7);
    cx.stroke();
    lights.push([x, y, 60]);
  });
  // Wrackteile der Station
  HULLS.forEach(([a, b, w, h], n) => {
    const x = a * TS,
      y = b * TS,
      W = w * TS,
      H = h * TS;
    if (x > c.x + VW + 20 || x + W < c.x - 20) return;
    box(cx, '#2a3046', x, y, W, H);
    box(cx, '#46506e', x + 2, y + 2, W - 4, H - 4);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const k = rnd(a + i, b + j);
        box(cx, k < 0.5 ? '#525d80' : '#4b5575', x + i * TS + 1, y + j * TS + 1, 14, 14);
        if (k > 0.86) box(cx, '#ffdf9a', x + i * TS + 4, y + j * TS + 5, 8, 5);
        else if (k < 0.1)
          line(
            cx,
            '#1c2234',
            1.4,
            [x + i * TS + 2, y + j * TS + 4],
            [x + i * TS + 9, y + j * TS + 9],
            [x + i * TS + 13, y + j * TS + 7],
          );
      }
    box(cx, 'rgba(200,214,255,.55)', x, y, W, 2);
    box(cx, 'rgba(0,0,0,.35)', x, y + H - 5, W, 5);
    // abgerissene Kante mit Funken
    if (n % 2 && Math.sin(T * 7 + n * 3) > 0.86) {
      const s = b ? y : y + H;
      glowAt(x + W / 2, s, 22, '160,220,255', 0.8);
      line(
        cx,
        '#e8f8ff',
        1.3,
        [x + W / 2 - 8, s],
        [x + W / 2 - 2, s - 6],
        [x + W / 2 + 3, s + 2],
        [x + W / 2 + 9, s - 4],
      );
    }
  });
  for (const b of BUOYS) {
    const x = b.x * TS,
      y = b.y * TS + Math.sin(T + b.x) * 2,
      on = b.x <= r.at.x + 0.1;
    if (!seen(x, y)) continue;
    box(cx, '#8a94b8', x - 2, y - 12, 4, 20);
    oval(cx, '#c8d0e8', x, y + 6, 8, 5);
    oval(cx, on ? '#8af0a0' : Math.sin(T * 4) > 0 ? '#ffd76a' : '#6a5a2a', x, y - 13, 3.4);
    lights.push([x, y - 10, on ? 50 : 34]);
  }
  for (const t of r.tanks) {
    if (t.got) continue;
    const x = t.x * TS,
      y = t.y * TS + Math.sin(T * 1.4 + t.x) * 3;
    if (!seen(x, y)) continue;
    glowAt(x, y, 26, '120,230,255', 0.45);
    box(cx, '#e8f0fa', x - 5, y - 8, 10, 16);
    box(cx, '#3ac8e8', x - 5, y - 2, 10, 5);
    box(cx, '#8a94b8', x - 2, y - 11, 4, 4);
  }
  for (const p of r.pods) {
    const x = p.x * TS,
      y = p.y * TS;
    if (p.st === 2 || !seen(x, y)) continue;
    cx.save();
    cx.translate(x, y);
    cx.rotate(p.st === 1 ? -0.5 : Math.sin(T * 0.7 + p.i) * 0.5);
    if (p.st === 1)
      for (let k = 0; k < 3; k++)
        oval(cx, `rgba(150,220,255,${0.7 - k * 0.2})`, 15 + k * 6, 0, 5 - k, 3 - k * 0.6);
    oval(cx, '#2a3046', 0, 0, 14, 10);
    oval(cx, '#d8dff0', 0, -0.6, 13, 9);
    box(cx, '#e8503a', -13, -1.4, 26, 2.4);
    oval(cx, '#1c2a44', -4, -2, 5, 4.4);
    oval(cx, '#ffdf9a', -4, -1.4, 3.4, 3);
    cx.restore();
    if (!p.st) {
      const b = Math.sin(T * 7) > 0;
      if (b) glowAt(x, y - 10, 22, '255,80,60', 0.8);
      lights.push([x, y, 48]);
    }
  }
  // Schleuse
  const hx = HATCH_EVA.x * TS,
    hy = HATCH_EVA.y * TS;
  if (seen(hx, hy)) {
    oval(cx, '#2a3046', hx + 10, hy, 20, 28);
    oval(cx, '#8af0c0', hx + 10, hy, 16, 23);
    oval(cx, '#dffff0', hx + 10, hy, 10, 15);
    glowAt(hx, hy, 70, '138,240,192', 0.5 + Math.sin(T * 3) * 0.1);
    lights.push([hx, hy, 80]);
  }
}

export function evaTop(r) {
  const T = game.tm,
    P = game.P,
    c = game.cam;
  for (const [i, d] of r.junk.entries()) {
    if (!seen(d.px, d.py, 30)) continue;
    cx.save();
    cx.translate(d.px, d.py);
    cx.rotate(T * d.v * 2 + i);
    const s = d.r;
    if (i % 3 === 0) {
      // Solarpaneel
      box(cx, '#1c2a5a', -s * 1.5, -s * 0.7, s * 3, s * 1.4);
      for (let k = 0; k < 4; k++)
        box(cx, '#3a58b4', -s * 1.4 + k * s * 0.72, -s * 0.6, s * 0.62, s * 1.2);
      box(cx, '#c8d0e8', -s * 1.5, -1, s * 3, 2);
    } else {
      poly(
        cx,
        '#3a4056',
        [-s, -s * 0.4],
        [-s * 0.2, -s],
        [s * 0.9, -s * 0.5],
        [s, s * 0.5],
        [0, s],
        [-s * 0.8, s * 0.6],
      );
      poly(cx, '#707a9c', [-s, -s * 0.4], [-s * 0.2, -s], [s * 0.4, -s * 0.2], [-s * 0.5, s * 0.2]);
    }
    cx.restore();
  }
  // Rückstoß und Helm: Lio trägt eine Glasblase
  if (r.jet) {
    const [a, b] = r.jet;
    for (let k = 1; k < 4; k++)
      oval(
        cx,
        `rgba(185,164,255,${0.7 - k * 0.18})`,
        P.x - a * (7 + k * 5),
        P.y - b * (7 + k * 5),
        3.6 - k * 0.8,
      );
  }
  cx.strokeStyle = r.hurt > 0 && Math.floor(T * 14) % 2 ? '#ff8a7a' : 'rgba(200,236,255,.9)';
  cx.lineWidth = 1.3;
  cx.beginPath();
  cx.arc(P.x, P.y - 7, 8.6, 0, 7);
  cx.stroke();
  oval(cx, 'rgba(200,236,255,.16)', P.x, P.y - 7, 8.4);
  line(cx, 'rgba(255,255,255,.8)', 1.2, [P.x - 5, P.y - 11], [P.x - 2.4, P.y - 13.4]);
  // Luft
  const w = 40,
    low = r.air < 0.25;
  box(cx, 'rgba(6,8,18,.8)', P.x - w / 2 - 1, P.y - 29, w + 2, 6);
  box(
    cx,
    low ? (Math.floor(T * 6) % 2 ? '#ff5a4a' : '#8a2a24') : '#7ae0ff',
    P.x - w / 2,
    P.y - 28,
    w * Math.max(0, r.air),
    4,
  );
  cx.fillStyle = low ? '#ffb0a0' : '#cfeaff';
  cx.font = 'bold 6px "Pixelify Sans"';
  cx.textAlign = 'center';
  cx.fillText('Luft', P.x, P.y - 32);
  // Wohin: ein leiser Pfeil am rechten Rand
  const hy = HATCH_EVA.y * TS;
  if (HATCH_EVA.x * TS > c.x + VW) {
    const y = Math.max(c.y + 40, Math.min(c.y + VH - 40, hy)),
      x = c.x + VW - 14 + Math.sin(T * 3) * 2;
    poly(cx, 'rgba(138,240,192,.8)', [x, y - 6], [x + 8, y], [x, y + 6]);
  }
  if (r.torn) {
    // das abgerissene Segel zieht groß und langsam durchs Bild
    const x = c.x + VW + 120 - ((T * 26) % (VW + 320)),
      y = c.y + 26 + Math.sin(T * 0.4) * 10;
    cx.save();
    cx.globalAlpha = 0.5;
    cx.translate(x, y);
    cx.rotate(Math.sin(T * 0.3) * 0.35);
    box(cx, '#141f44', -70, -16, 140, 32);
    for (let k = 0; k < 9; k++) box(cx, k % 2 ? '#24408a' : '#1e3676', -68 + k * 15.4, -14, 14, 28);
    cx.restore();
  }
}

/** Lichtsplitter: ein Kristall, der sich dreht; steckt er fest, klafft er auf. */
export function shardFigure(e, flash) {
  const T = game.tm,
    open = e.stuck > 0,
    a = e.st === 'lunge' ? e.dir + Math.PI / 2 : (e.spin || 0) + T * 1.4;
  oval(cx, 'rgba(0,0,0,.35)', 0, 10, 7, 2.6);
  glowAt(0, -3, 26, open ? '255,226,150' : '170,130,255', 0.6);
  cx.save();
  cx.translate(0, -3 + (open ? 2 : Math.sin(T * 3) * 2));
  cx.rotate(open ? (e.dir ?? 0) + Math.PI / 2 : a);
  const g = open ? 3 : 0,
    dark = flash ? '#fff' : '#4a2a9a',
    mid = flash ? '#fff' : '#8a6af0',
    hi = flash ? '#fff' : '#e0d4ff';
  poly(cx, dark, [-g, -13], [-7 - g, 0], [-g, 13]);
  poly(cx, mid, [-g, -13], [-3.4 - g, 0], [-g, 13]);
  poly(cx, mid, [g, -13], [7 + g, 0], [g, 13]);
  poly(cx, hi, [g, -13], [3.4 + g, -1], [g, 5]);
  if (open) oval(cx, '#ffe9a0', 0, 0, 2.6 + Math.sin(T * 12), 7);
  cx.restore();
}
