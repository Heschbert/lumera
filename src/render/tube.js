/** Die gesperrte U-Bahn (Kapitel 6): Bahnsteige, Neon, Züge ohne Fahrer, Suchlichter, Schwarm; dazu der Abgang in der Stadt. */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { SPOT, TRAIN_L, train } from '../game/tube.js';
import { METRO } from '../world/city.js';
import { CELL, TRACKS, TUBE_END, TUNNEL } from '../world/tube.js';
import { box, glowAt, line, oval, rnd } from './halls.js';
import { VH, VW, cx } from './view.js';

const C = CELL * TS;
const seen = (x, y, m = 60) =>
  x > game.cam.x - m && x < game.cam.x + VW + m && y > game.cam.y - m && y < game.cam.y + VH + m;

/** Abgang an der Hauptstraße: Rollladen, bis der Code geknackt ist, dann Treppe und Neonschild. */
export function tubeDoor(lights) {
  const f = game.S.flags,
    x = METRO.x * TS,
    y = METRO.y * TS,
    T = game.tm,
    open = f.city_code && !f.ci_metro;
  if (!seen(x, y)) return;
  box(cx, 'rgba(0,0,0,.4)', x - 20, y - 8, 40, 24);
  box(cx, '#3a3e4c', x - 20, y - 14, 40, 26);
  box(cx, '#5a6074', x - 20, y - 14, 40, 3);
  if (open) {
    for (let k = 0; k < 5; k++)
      box(cx, `rgb(${90 - k * 17},${96 - k * 18},${116 - k * 20})`, x - 15, y + 7 - k * 4, 30, 4);
  } else {
    box(cx, '#2a2d38', x - 15, y - 10, 30, 20);
    for (let k = 0; k < 6; k++) box(cx, '#454a5a', x - 15, y - 10 + k * 3.4, 30, 1.4);
  }
  const on = open ? 0.8 + Math.sin(T * 9) * 0.2 : 0.25;
  box(cx, '#14161e', x - 9, y - 34, 18, 17);
  cx.fillStyle = `rgba(90,200,255,${on})`;
  cx.font = 'bold 14px "Pixelify Sans"';
  cx.textAlign = 'center';
  cx.fillText('U', x, y - 20.5);
  box(cx, '#5a6074', x - 1, y - 17, 2, 4);
  if (open) glowAt(x, y - 26, 40, '90,200,255', 0.4);
  lights.push([x, y - 20, open ? 54 : 26]);
}

export function tubeGround(r, lights) {
  const T = game.tm,
    red = r.alarm ? 0.5 + 0.5 * Math.sin(T * 6) : 0;
  const x0 = Math.max(0, Math.floor(game.cam.x / C) - 1),
    x1 = Math.min(TUNNEL[0].length - 1, Math.ceil((game.cam.x + VW) / C) + 1);
  for (let y = 0; y < TUNNEL.length; y++)
    for (let x = x0; x <= x1; x++) {
      const c = TUNNEL[y][x],
        X = x * C,
        Y = y * C,
        k = rnd(x, y);
      if (c === '#') {
        const under = TUNNEL[y + 1]?.[x];
        if (under && under !== '#') {
          // Kachelwand mit Werbung, Fahrplan und Sprayern
          box(cx, '#3c4256', X, Y + 6, C, 26);
          for (let n = 0; n < 12; n++)
            box(
              cx,
              n % 2 ? '#8a94a8' : '#7e889c',
              X + (n % 4) * 8,
              Y + 8 + Math.floor(n / 4) * 8,
              7.2,
              7.2,
            );
          if (y === 0 && k < 0.34) {
            // Bildschirm mit Glitchs Lächeln
            const g = Math.sin(T * 3 + x) > 0.7;
            box(cx, '#10121a', X + 3, Y + 8, 26, 19);
            box(cx, g ? '#ff5ab8' : '#3ac8e8', X + 5, Y + 10, 22, 15);
            box(cx, '#10121a', X + 10, Y + 14, 2.4, 3);
            box(cx, '#10121a', X + 20, Y + 14, 2.4, 3);
            box(cx, '#10121a', X + 11, Y + 20 + (g ? 1 : 0), 10, 1.6);
            lights.push([X + 16, Y + 22, 42]);
          } else if (y === 0 && k > 0.8) {
            cx.fillStyle = ['#ff5ab8', '#ffe04a', '#5fe08a'][x % 3];
            cx.font = 'bold 10px "Pixelify Sans"';
            cx.textAlign = 'center';
            cx.fillText(['WACH', 'LINA', '7'][x % 3], X + 16, Y + 24);
          }
        } else if (y > 0 && y < TUNNEL.length - 1) {
          box(cx, '#2a2f40', X, Y, C, C);
          box(cx, '#4a5268', X, Y, C, 5);
        }
        if (y > 0 && y < TUNNEL.length - 1 && under !== '#') box(cx, '#5a647e', X, Y, C, 5);
        continue;
      }
      if (c === 'r') continue;
      box(cx, k < 0.5 ? '#4c5164' : '#474c5e', X, Y, C, C);
      box(cx, 'rgba(255,255,255,.05)', X, Y, C, 1);
      box(cx, 'rgba(0,0,0,.25)', X + 15, Y, 1, C);
      box(cx, 'rgba(0,0,0,.25)', X, Y + 15, C, 1);
      if (k > 0.9) box(cx, 'rgba(230,226,210,.4)', X + 8, Y + 18, 7, 5); // Zeitung
      if (k < 0.06) oval(cx, 'rgba(120,200,240,.16)', X + 16, Y + 18, 12, 6);
      // Leuchtröhren
      if (y % 4 === 1 && x % 5 === 2) {
        const f = rnd(x, 5) < 0.4 ? (Math.sin(T * 23 + x) > 0.2 ? 1 : 0.35) : 1;
        box(
          cx,
          `rgba(${r.alarm ? '255,120,120' : '200,236,255'},${0.8 * f})`,
          X + 2,
          Y - 2,
          28,
          2.4,
        );
        lights.push([X + 16, Y + 6, 48 * f + 10]);
      }
    }
  // Gleise und Züge
  TRACKS.forEach((tx, i) => {
    const x = tx * TS;
    if (!seen(x, game.cam.y + VH / 2, 80)) return;
    const top = C,
      bot = (TUNNEL.length - 1) * C;
    box(cx, '#1a1c26', x - C, top, C * 2, bot - top);
    for (let y = top; y < bot; y += 11) box(cx, '#3a3432', x - 17, y + 3, 34, 5);
    for (const d of [-11, 9]) box(cx, '#a0a6b4', x + d, top, 2, bot - top);
    for (const d of [-C, C - 3]) box(cx, '#e8c84a', x + d, top, 3, bot - top);
    const t = train(r, i);
    if (t?.warn !== undefined) {
      // Lichtkegel und Warnblinker, bevor er kommt
      const a = 0.12 + t.warn * 0.4,
        g = cx.createLinearGradient(0, top, 0, bot);
      g.addColorStop(0, `rgba(255,250,220,${a})`);
      g.addColorStop(1, 'rgba(255,250,220,0)');
      cx.fillStyle = g;
      cx.fillRect(x - 15, top, 30, (bot - top) * (0.4 + t.warn * 0.6));
      for (const d of [-C + 1, C - 1]) {
        oval(cx, Math.floor(T * 8) % 2 ? '#ff3a3a' : '#5a1a1a', x + d, top + 6, 3);
        oval(cx, Math.floor(T * 8) % 2 ? '#ff3a3a' : '#5a1a1a', x + d, bot - 8, 3);
      }
      lights.push([x, top + 40, 60 + t.warn * 60]);
    } else if (t) for (let k = 0; k < 4; k++) lights.push([x, t.y - k * 50, 54]);
  });
  // Schlafende
  for (const f of r.folk) {
    if (f.st) continue;
    const x = f.x * TS,
      y = f.y * TS;
    box(cx, 'rgba(0,0,0,.35)', x - 15, y + 4, 31, 6);
    box(cx, '#6a4a34', x - 15, y - 3, 30, 6);
    box(cx, ['#4a7a6a', '#8a4a6a', '#5a5a9a'][f.i], x - 11, y - 9, 20, 7);
    oval(cx, '#d8a884', x + 11, y - 7, 4, 3.8);
    box(cx, ['#2a1a14', '#c8c4bc', '#1c1c24'][f.i], x + 8, y - 11, 7, 3);
    cx.fillStyle = `rgba(220,230,255,${0.5 + Math.sin(T * 2) * 0.3})`;
    cx.font = 'bold 8px "Pixelify Sans"';
    cx.fillText('z', x + 17, y - 13 - ((T * 5) % 7));
    if (f.t > 0) box(cx, '#9fe8a0', x - 12, y - 18, Math.min(1, f.t / 0.6) * 24, 2.4);
    lights.push([x, y, 30]);
  }
  // Ausgang
  const ex = TUBE_END.x * TS,
    ey = TUBE_END.y * TS;
  if (seen(ex, ey)) {
    for (let k = 0; k < 6; k++)
      box(cx, k % 2 ? '#8a94a8' : '#a8b2c6', ex - 9, ey - 18 + k * 6, 18, 5);
    box(cx, '#1a5a3a', ex - 13, ey - 32, 26, 10);
    box(cx, '#7af0a0', ex - 11, ey - 30, 22, 6);
    glowAt(ex, ey - 14, 44, '122,240,160', 0.4);
    lights.push([ex, ey - 10, 60]);
  }
  // Suchlichter
  for (const d of r.drones) {
    if (!seen(d.px, d.py)) continue;
    const col = d.on ? '255,90,90' : d.lure ? '122,240,255' : '255,240,190';
    const g = cx.createRadialGradient(d.px, d.py, 4, d.px, d.py, SPOT);
    g.addColorStop(0, `rgba(${col},.55)`);
    g.addColorStop(0.85, `rgba(${col},.32)`);
    g.addColorStop(1, `rgba(${col},0)`);
    oval(cx, g, d.px, d.py, SPOT, SPOT * 0.9);
    lights.push([d.px, d.py, SPOT + 16]);
  }
  if (r.alarm) box(cx, `rgba(255,30,50,${red * 0.09})`, game.cam.x, game.cam.y, VW, VH);
}

function drone(x, y, i, hot) {
  const T = game.tm,
    b = Math.sin(T * 4 + i) * 2,
    Y = y - 34 + b;
  oval(cx, 'rgba(0,0,0,.35)', x, y + 4, 6, 2.4);
  line(cx, 'rgba(255,240,190,.12)', 1, [x, Y + 4], [x, y]);
  for (const d of [-9, 9]) {
    line(cx, '#4a5064', 1.6, [x, Y], [x + d, Y - 3]);
    oval(
      cx,
      `rgba(200,220,240,${0.3 + (Math.floor(T * 30 + d) % 2) * 0.3})`,
      x + d,
      Y - 4.5,
      6,
      1.4,
    );
  }
  oval(cx, '#2a2f40', x, Y, 6.4, 4.4);
  oval(cx, '#5a647e', x - 1, Y - 1.4, 4, 2);
  oval(cx, hot ? '#ff4a4a' : '#ffe08a', x, Y + 1.6, 2.2);
}

export function tubeTop(r) {
  const T = game.tm,
    P = game.P;
  // Züge über allem, was auf den Gleisen steht
  TRACKS.forEach((tx, i) => {
    const t = train(r, i),
      x = tx * TS;
    if (!t || t.warn !== undefined || !seen(x, game.cam.y + VH / 2, 80)) return;
    const y = t.y - TRAIN_L;
    box(cx, 'rgba(0,0,0,.4)', x - 14, y + 6, 34, TRAIN_L);
    box(cx, '#2c3448', x - 17, y, 34, TRAIN_L);
    box(cx, '#ff5ab8', x - 17, y, 3, TRAIN_L);
    box(cx, '#3ac8e8', x + 14, y, 3, TRAIN_L);
    for (let k = 0; k < 6; k++) {
      box(cx, '#4a5672', x - 12, y + 8 + k * 34, 24, 26);
      box(cx, k % 2 ? '#ffe9b0' : '#d8f4ff', x - 9, y + 11 + k * 34, 18, 5);
    }
    box(cx, '#10121a', x - 13, y + TRAIN_L - 16, 26, 13);
    box(cx, '#ff5ab8', x - 8, y + TRAIN_L - 12, 3, 4);
    box(cx, '#ff5ab8', x + 5, y + TRAIN_L - 12, 3, 4);
    oval(cx, '#fffbe0', x - 11, y + TRAIN_L - 1, 3);
    oval(cx, '#fffbe0', x + 11, y + TRAIN_L - 1, 3);
  });
  r.drones.forEach((d, i) => seen(d.px, d.py) && drone(d.px, d.py, i, d.on));
  // Das Abbild
  if (r.holo) {
    const h = r.holo,
      a = h.t < 1 ? h.t : 0.75 + Math.sin(T * 14) * 0.15;
    oval(cx, `rgba(122,240,255,${0.35 * a})`, h.x, h.y + 8, 11, 4);
    for (let k = 0; k < 7; k++) {
      const o = Math.sin(T * 13 + k * 2) * (h.eaten ? 4 : 1);
      box(cx, `rgba(122,240,255,${0.6 * a})`, h.x - 5 + o, h.y - 14 + k * 3.2, 10, 2.4);
    }
    oval(cx, `rgba(200,250,255,${0.7 * a})`, h.x, h.y - 14, 5, 5);
    box(cx, 'rgba(10,20,30,.7)', h.x - 12, h.y - 26, 24, 3);
    box(cx, '#7af0ff', h.x - 12, h.y - 26, 24 * Math.max(0, h.t / 5), 3);
  }
  // Der Schwarm
  if (r.alarm && r.swarm > game.cam.x - 60) {
    const g = cx.createLinearGradient(r.swarm - 90, 0, r.swarm + 26, 0);
    g.addColorStop(0, 'rgba(255,40,70,.5)');
    g.addColorStop(1, 'rgba(255,40,70,0)');
    cx.fillStyle = g;
    cx.fillRect(game.cam.x, game.cam.y, Math.max(0, r.swarm + 26 - game.cam.x), VH);
    for (let k = 0; k < 46; k++) {
      const x = r.swarm - rnd(k, 1) * 110 + Math.sin(T * 3 + k) * 6,
        y = C + 14 + rnd(k, 2) * ((TUNNEL.length - 2) * C - 10) + Math.cos(T * 4 + k * 2) * 7;
      if (seen(x, y, 20)) drone(x, y + 30, k, true);
    }
  }
  if (r.eye > 0.02) {
    // Aufnahmezeichen über Lio
    const y = P.y - 32;
    box(cx, 'rgba(12,8,14,.8)', P.x - 17, y - 5, 34, 10);
    oval(cx, Math.floor(T * 6) % 2 ? '#ff3a4a' : '#7a1a24', P.x - 11, y, 2.6);
    box(cx, '#ff5a6a', P.x - 6, y - 2, 20 * r.eye, 4);
  }
}
