/** Der Schneesturm (Kapitel 1): Spuren, Feuerstellen, Wehen, Wind und Schnee in Schichten, Augen im Dunkel. */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { fireTongue, glowAt, line, oval, poly, rnd } from './halls.js';
import { CAVE, PRINTS, SPEAR } from '../world/storm.js';
import { VH, VW, cx } from './view.js';

const seen = (x, y, m = 40) =>
  x > game.cam.x - m && x < game.cam.x + VW + m && y > game.cam.y - m && y < game.cam.y + VH + m;

function hearth(f, lights) {
  const x = f.x * TS,
    y = f.y * TS;
  if (!seen(x, y)) return;
  oval(cx, 'rgba(60,80,104,.35)', x, y + 5, 15, 6);
  for (let k = 0; k < 8; k++) {
    const a = k * 0.785;
    oval(
      cx,
      k % 2 ? '#6a7080' : '#565c6c',
      x + Math.cos(a) * 11,
      y + 3 + Math.sin(a) * 5,
      3.4,
      2.6,
    );
    oval(cx, 'rgba(240,248,255,.8)', x + Math.cos(a) * 11, y + 1.6 + Math.sin(a) * 5, 2.4, 1.1);
  }
  line(cx, '#4a3424', 3, [x - 7, y + 5], [x + 6, y - 1]);
  line(cx, '#5e4430', 3, [x + 7, y + 5], [x - 6, y - 1]);
  if (f.on) {
    glowAt(x, y, 70, '255,170,80', 0.5);
    fireTongue(x, y + 3, 1.7);
    lights.push([x, y - 2, 104]);
  } else if (f.t > 0) lights.push([x, y, 20 + f.t * 40]);
}

export function stormGround(r, lights) {
  const T = game.tm;
  // Wehen: lange weiche Schatten im Schnee, immer an derselben Stelle
  for (let gy = Math.floor(game.cam.y / 48); gy < (game.cam.y + VH) / 48 + 1; gy++)
    for (let gx = Math.floor(game.cam.x / 64); gx < (game.cam.x + VW) / 64 + 1; gx++) {
      const k = rnd(gx, gy);
      oval(cx, 'rgba(120,150,184,.16)', gx * 64 + k * 40, gy * 48 + k * 30 + 5, 26 + k * 14, 5);
      oval(cx, 'rgba(255,255,255,.4)', gx * 64 + k * 40 - 4, gy * 48 + k * 30, 24 + k * 14, 4);
    }
  // Krohs Spur: große Füße, daneben der nachgeschleifte Speer
  for (let i = 1; i < PRINTS.length; i++) {
    const a = PRINTS[i - 1],
      b = PRINTS[i],
      n = Math.floor(Math.hypot(b.x - a.x, b.y - a.y) / 0.9);
    for (let k = 0; k < n; k++) {
      const x = (a.x + ((b.x - a.x) * k) / n) * TS,
        y = (a.y + ((b.y - a.y) * k) / n) * TS + Math.sin(k * 0.7 + i) * 4;
      if (!seen(x, y, 8)) continue;
      oval(cx, 'rgba(70,96,130,.5)', x, y + (k % 2 ? 3.4 : -3.4), 3.4, 2);
      if (k % 2) line(cx, 'rgba(90,116,150,.35)', 1, [x - 7, y + 8], [x + 7, y + 8.6]);
    }
  }
  // Der Kinderspeer
  const sx = SPEAR.x * TS,
    sy = SPEAR.y * TS;
  if (seen(sx, sy)) {
    oval(cx, 'rgba(90,116,150,.4)', sx, sy + 6, 12, 4);
    line(cx, '#6a4a2c', 2, [sx - 2, sy + 6], [sx + 5, sy - 16]);
    poly(cx, '#d8dce4', [sx + 5, sy - 22], [sx + 8, sy - 15], [sx + 3, sy - 15]);
    ['#e0504a', '#ffd76a', '#6ac8ff'].forEach((c, k) =>
      oval(cx, c, sx + 1 + k * 1.2, sy - 5 - k * 3 + Math.sin(T * 4 + k), 1.4),
    );
    lights.push([sx, sy - 6, 16]);
  }
  // Der Höhlenmund
  const hx = CAVE.x * TS,
    hy = CAVE.y * TS - 12;
  if (seen(hx, hy, 70)) {
    poly(
      cx,
      '#39424f',
      [hx - 40, hy + 22],
      [hx - 30, hy - 20],
      [hx - 8, hy - 34],
      [hx + 16, hy - 30],
      [hx + 36, hy - 8],
      [hx + 40, hy + 22],
    );
    poly(
      cx,
      '#e8f2fa',
      [hx - 30, hy - 20],
      [hx - 8, hy - 34],
      [hx + 16, hy - 30],
      [hx + 30, hy - 16],
      [hx + 8, hy - 22],
      [hx - 12, hy - 25],
    );
    oval(cx, '#0a0e16', hx, hy + 14, 19, 22);
    for (let k = 0; k < 6; k++)
      poly(
        cx,
        '#cfe6f6',
        [hx - 17 + k * 6, hy - 4 - (k % 2) * 2],
        [hx - 12 + k * 6, hy - 4],
        [hx - 14.6 + k * 6, hy + 7 + (k % 3) * 4],
      );
    glowAt(hx, hy + 14, 34, '120,170,220', r.won ? 0.5 : 0.18);
    if (r.won) lights.push([hx, hy + 10, 60]);
  }
  for (const f of [...r.fires, ...r.last]) hearth(f, lights);
  // Wolfsaugen leuchten durch das Dunkel
  for (const e of game.ents)
    if (e.t === 'wolf' && e.hp > 0) lights.push([e.x, e.y - 5, e.st === 'wind' ? 17 : 8]);
}

export function stormTop(r) {
  const T = game.tm,
    C = game.cam,
    blow = r.phase === 2 ? 1 : r.phase === 1 ? 0.45 : 0.2;
  r.gale = (r.gale ?? 0.2) + (blow - (r.gale ?? 0.2)) * 0.05;
  const g = r.gale;
  // drei Schichten Schnee, je näher, desto schneller; der Wind kommt von Osten
  for (const [n, size, v, a] of [
    [50, 1.1, 60, 0.26],
    [38, 1.7, 110, 0.4],
    [16, 2.8, 190, 0.34],
  ])
    for (let k = 0; k < n; k++) {
      const w = VW + 40,
        h = VH + 40,
        x = C.x - 20 + ((((k * 97.3 - T * v * (0.5 + g * 2.4) - C.x * 0.3 * size) % w) + w) % w),
        y = C.y - 20 + ((((k * 61.7 + T * (26 + v * 0.16) - C.y * 0.3 * size) % h) + h) % h);
      cx.fillStyle = `rgba(240,248,255,${a})`;
      cx.fillRect(x, y, size * (1 + g * 5), size);
    }
  if (g > 0.35) {
    // Böen als lange Schlieren
    cx.strokeStyle = `rgba(236,246,255,${(g - 0.35) * 0.5})`;
    cx.lineWidth = 1.2;
    for (let k = 0; k < 12; k++) {
      const x = C.x + VW + 60 - ((T * 330 + k * 97) % (VW + 200)),
        y = C.y + ((k * 53) % VH) + Math.sin(T * 2 + k) * 6;
      cx.beginPath();
      cx.moveTo(x, y);
      cx.quadraticCurveTo(x + 30, y - 5, x + 74, y + 2);
      cx.stroke();
    }
  }
  // Glut über Lio: Horn mit Rest der Flamme
  const P = game.P,
    w = 26,
    x = P.x - w / 2,
    y = P.y - 27;
  cx.fillStyle = 'rgba(8,12,20,.7)';
  cx.fillRect(x - 1, y - 1, w + 2, 5);
  cx.fillStyle = r.glow > 0.35 ? '#ffb24a' : Math.floor(T * 6) % 2 ? '#ff5a3a' : '#a03020';
  cx.fillRect(x, y, w * r.glow, 3);
  if (r.lee && r.phase) {
    cx.fillStyle = 'rgba(190,230,255,.9)';
    cx.font = 'bold 6px "Pixelify Sans"';
    cx.textAlign = 'center';
    cx.fillText('Windschatten', P.x, y - 4);
  }
}
