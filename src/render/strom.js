/** Zeichnet Kabel, Stromfluss, Relais, Eddas Lampen, Lichtbögen und den Magnetstrahl (game/magnet.js). */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { aimMagnet } from '../game/magnet.js';
import { N4, touches } from '../world/strom.js';
import { ARC, EIS, GAP, KAB, KTOR } from '../world/tiles.js';
import { cx } from './view.js';

const box = (c, x, y, w, h) => ((cx.fillStyle = c), cx.fillRect(x, y, w, h));
const tm = () => game.tm;

/** Gezackter Blitz zwischen zwei Punkten. */
export function bolt(x0, y0, x1, y1, col, wide = 1.4, seed = 0) {
  const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 7)),
    nx = -(y1 - y0),
    ny = x1 - x0,
    l = Math.hypot(nx, ny) || 1;
  cx.strokeStyle = col;
  cx.lineWidth = wide;
  cx.beginPath();
  cx.moveTo(x0, y0);
  for (let i = 1; i < n; i++) {
    const o = Math.sin(i * 12.9 + seed + Math.floor(tm() * 18) * 4.1) * 3.2;
    cx.lineTo(x0 + ((x1 - x0) * i) / n + (nx / l) * o, y0 + ((y1 - y0) * i) / n + (ny / l) * o);
  }
  cx.lineTo(x1, y1);
  cx.stroke();
}

/** Eisenblock, Mitte (x, y). */
export function drawIron(x, y, live) {
  box('rgba(0,0,0,.3)', x - 7, y + 6, 14, 3);
  box('#3a404c', x - 7, y - 8, 14, 15);
  box('#7c8698', x - 6, y - 7, 12, 9);
  box('#a4aec0', x - 6, y - 7, 12, 2);
  box('#5a6270', x - 6, y + 2, 12, 4);
  for (const [a, b] of [
    [-5, -5],
    [4, -5],
    [-5, 0],
    [4, 0],
  ])
    box('#3a404c', x + a, y + b, 1, 1);
  box(live ? '#ffe680' : '#4a5262', x - 2, y - 5, 4, 5);
  if (live) {
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    bolt(x - 6, y - 3, x + 6, y - 5, 'rgba(255,240,150,.8)', 1, x);
    cx.restore();
  }
}

/** Unter den Figuren: alles, was im Bild liegt. */
export function stromGround(sx, sy, ex, ey, lights) {
  const w = game.world;
  if (!w.def || !w.def.strom) return;
  const s = game.strom && game.strom.w === w ? game.strom : null,
    x0 = Math.max(0, Math.floor(sx / TS)),
    y0 = Math.max(0, Math.floor(sy / TS)),
    x1 = Math.min(w.w - 1, Math.floor(ex / TS)),
    y1 = Math.min(w.h - 1, Math.floor(ey / TS));
  const g = (x, y) => w.g[y * w.w + x],
    t = (x, y) => w.t[y * w.w + x],
    wire = (x, y) => g(x, y) === KAB || g(x, y) === GAP || /[QEN]/.test(sym(w, x, y));
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const px = x * TS,
        py = y * TS,
        k = x + ',' + y;
      if (g(x, y) === KAB) {
        const on = s && s.live.has(k);
        for (const [c, m] of [
          ['#17151c', 3],
          [on ? '#ffd84a' : '#5c4a3a', 1.6],
        ]) {
          box(c, px + 8 - m, py + 8 - m, m * 2, m * 2);
          for (const [dx, dy] of N4) {
            if (!wire(x + dx, y + dy)) continue;
            if (dx) box(c, dx > 0 ? px + 8 : px, py + 8 - m, 8, m * 2);
            else box(c, px + 8 - m, dy > 0 ? py + 8 : py, m * 2, 8);
          }
        }
        if (on) {
          // Der Strom läuft sichtbar
          const f = (tm() * 2.2 + (x + y) * 0.5) % 1;
          box('rgba(255,255,255,.9)', px + 6 + f * 3, py + 7, 2, 2);
          if ((x + y) % 3 === 0) lights.push([px + 8, py + 8, 20]);
        }
      } else if (g(x, y) === GAP && t(x, y) !== EIS) {
        // Kontaktlücke: zwei blanke Klemmen
        const hor = wire(x - 1, y) || wire(x + 1, y);
        box('rgba(0,0,0,.35)', px + 1, py + 1, 14, 14);
        for (const c of hor
          ? [
              [px, py + 5, 3, 6],
              [px + 13, py + 5, 3, 6],
            ]
          : [
              [px + 5, py, 6, 3],
              [px + 5, py + 13, 6, 3],
            ])
          box('#d08a4a', ...c);
        cx.strokeStyle = 'rgba(255,216,74,.45)';
        cx.lineWidth = 1;
        cx.strokeRect(px + 4.5, py + 4.5, 7, 7);
      }
    }
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const px = x * TS,
        py = y * TS,
        c = sym(w, x, y);
      if (t(x, y) === EIS) drawIron(px + 8, py + 8, s && s.live.has(x + ',' + y));
      else if (c === 'Q') {
        // Quelle: Spule mit Funkenkrone
        box('#23222a', px + 2, py + 2, 12, 13);
        for (let i = 0; i < 4; i++)
          box(i % 2 ? '#c4733a' : '#e09a5a', px + 3, py + 4 + i * 3, 10, 2);
        cx.save();
        cx.globalCompositeOperation = 'lighter';
        bolt(px + 3, py + 1, px + 13, py + 1, 'rgba(160,220,255,.9)', 1.2, x);
        cx.restore();
        lights.push([px + 8, py + 5, 34]);
      } else if (c === 'E' || c === 'N') {
        const on = s && s.k === roomKey(w, x, y) ? touches(s.live, x, y) : c === 'N',
          good = c === 'E' ? on : !on;
        if (c === 'E') {
          // Relais: Kasten mit Zeiger
          box('#23222a', px + 1, py + 1, 14, 14);
          box(on ? '#5fe08a' : '#4a5262', px + 3, py + 3, 10, 7);
          box('#17151c', px + 3, py + 11, 10, 2);
          box(on ? '#eafff0' : '#8a92a4', on ? px + 10 : px + 4, py + 4, 1.5, 5);
        } else {
          // Eddas Lampe: Glühbirne auf Sockel, frisst Erinnerungen
          box('#23222a', px + 5, py + 10, 6, 5);
          cx.fillStyle = on ? '#ffe9a0' : '#3c3a48';
          cx.beginPath();
          cx.arc(px + 8, py + 6, 5, 0, 7);
          cx.fill();
          box(on ? '#c060ff' : '#5a5868', px + 7, py + 4, 2, 5);
          if (on) {
            cx.fillStyle = `rgba(190,90,255,${0.16 + Math.sin(tm() * 6) * 0.06})`;
            cx.beginPath();
            cx.arc(px + 8, py + 6, 13, 0, 7);
            cx.fill();
          }
        }
        if (on) lights.push([px + 8, py + 6, 40]);
        if (!good) continue;
        box('#5fe08a', px + 13, py, 2, 2);
      } else if (c === 'A') {
        // Lichtbogen zwischen zwei Elektroden
        box('#4a4a58', px - 1, py + 3, 3, 9);
        box('#4a4a58', px + 14, py + 3, 3, 9);
        if (t(x, y) === ARC) {
          cx.save();
          cx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 3; i++)
            bolt(
              px + 1,
              py + 4 + i * 3,
              px + 15,
              py + 4 + i * 3,
              ['#5ab0ff', '#d0f0ff', '#8a7aff'][i],
              1.4,
              i * 7,
            );
          cx.restore();
          lights.push([px + 8, py + 8, 36]);
        }
      }
    }
  const b = game.slide;
  if (b) drawIron(b.x, b.y, false);
}

/** Lampen über dem Stahltor: im Kraftwerk gehen sie aus, in der Zeche gehen sie an. */
export function gateLamps(lights) {
  const w = game.world,
    d = w.def?.main && w.doors.find((q) => q.ty === 'h');
  if (!d) return;
  for (const [x, y] of d.tiles) {
    if (w.t[y * w.w + x] !== KTOR || w.t[(y + 1) * w.w + x] === KTOR) continue;
    w.def.main.forEach((k, i) => {
      const done = !!game.S.cleared[w.id + ':' + k + ':pz'],
        on = w.def.strom ? !done : done,
        px = x * TS - 1 + i * 6,
        py = y * TS - 1;
      box('#17151c', px, py, 5, 5);
      box(on ? '#ffd84a' : '#3c3a48', px + 1, py + 1, 3, 3);
      if (on) lights.push([px + 2, py + 2, 16]);
    });
  }
}

const roomKey = (w, x, y) => Math.floor(x / 15) + ',' + Math.floor(y / 11);
/** Zeichen der Raumkarte auf einem Weltfeld (nur in Stromräumen). */
function sym(w, x, y) {
  const r = w.def.rooms[roomKey(w, x, y)];
  if (!r || r.pz !== 'strom') return '';
  return r.m[(y % 11) - 1]?.[(x % 15) - 1] || '';
}

/** Über den Figuren: Strahl und Zielmarke. */
export function magnetFx() {
  const P = game.P,
    f = game.magFx;
  if (f) {
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    cx.globalAlpha = Math.min(1, f.t * 6);
    const c = f.push ? '#ff8a5a' : '#6ac8ff';
    for (let i = 0; i < 3; i++) bolt(P.x, P.y - 3, f.x, f.y - 2, i ? c : '#e8f8ff', 1.2, i * 5);
    cx.restore();
  }
  if (game.S.sel !== 'magnet' || !game.S.items.magnet || game.slide || game.state !== 'play')
    return;
  const mv = aimMagnet();
  if (!mv) return;
  // Zielmarke am Block und Punkt, an dem er landet
  const px = mv.x * TS,
    py = mv.y * TS,
    a = 0.6 + Math.sin(tm() * 6) * 0.25;
  cx.strokeStyle = mv.push ? `rgba(255,150,100,${a})` : `rgba(130,215,255,${a})`;
  cx.lineWidth = 1.2;
  cx.strokeRect(px + 0.5, py - 1.5, 15, 16);
  if (mv.tx !== mv.x || mv.ty !== mv.y) {
    cx.setLineDash([2, 2]);
    cx.strokeRect(mv.tx * TS + 2.5, mv.ty * TS + 2.5, 11, 11);
    cx.setLineDash([]);
  }
}
