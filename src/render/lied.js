/** Die leere Arena bei Nacht (Kapitel 2): Mondlicht auf dem Sand, Miras vier Lichter um Lio, die Gestalten im Staub. */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { ARENA } from '../world/arena.js';
import { HOLD } from '../game/lied.js';
import { SEAT } from '../world/lied.js';
import { glowAt, oval, rnd } from './halls.js';
import { VH, VW, cx } from './view.js';

/** Farbe je Ton, wie die Perlen vom Strand. */
const NOTE = ['255,214,110', '120,214,255', '255,140,170', '170,240,170'];

/** Wo das Licht `k` gerade um Lio kreist. */
function orbit(k) {
  const a = game.tm * 0.9 + k * 1.571;
  return [
    game.P.x + Math.cos(a) * 22,
    game.P.y - 6 + Math.sin(a) * 11 + Math.sin(game.tm * 2 + k) * 2,
  ];
}
function mote([x, y], k, s = 1) {
  glowAt(x, y, 13 * s, NOTE[k], 0.55);
  oval(cx, `rgba(${NOTE[k]},.95)`, x, y, 2.5 * s);
  oval(cx, 'rgba(255,255,255,.95)', x - 0.6, y - 0.7, 1.1 * s);
}

export function liedGround(r, lights) {
  const mx = ARENA.x * TS,
    my = ARENA.y * TS;
  // Die Ehrenloge ist leer: nur dunkler Stoff und der Thron
  const top = (ARENA.y - ARENA.ry) * TS - 62;
  cx.fillStyle = '#2a0e18';
  cx.fillRect(mx - 41, top + 26, 82, 18);
  cx.fillStyle = '#8a6a30';
  cx.fillRect(mx - 7, top + 24, 14, 20);
  cx.fillStyle = '#4a1624';
  cx.fillRect(mx - 5, top + 27, 10, 17);
  // Mond von Norden: ein blasser Fleck, in dem Morrhan sitzt
  cx.save();
  cx.globalCompositeOperation = 'screen';
  oval(cx, 'rgba(120,140,220,.16)', mx, my - 30, 74, 40);
  cx.restore();
  lights.push([SEAT.x * TS, SEAT.y * TS, 50], [mx, my, 40]);
  const b = r.body;
  if (!b) return;
  const x = b.o.x * TS,
    y = b.o.y * TS;
  oval(cx, 'rgba(170,170,190,.3)', x, y + 4, 17, 7);
  for (let k = 0; k < 22; k++) {
    const a = rnd(k, 4) * 6.28,
      m = 6 + rnd(k, 9) * 14;
    oval(cx, 'rgba(214,214,228,.5)', x + Math.cos(a) * m, y + 4 + Math.sin(a) * m * 0.42, 0.9);
  }
  lights.push([x, y, 46]);
  if (b.done) return;
  // Ring am Boden: So lange bei ihm bleiben
  cx.lineWidth = 1.6;
  cx.strokeStyle = 'rgba(255,233,168,.3)';
  cx.beginPath();
  cx.ellipse(x, y + 3, 21, 11, 0, 0, 7);
  cx.stroke();
  cx.lineWidth = 3;
  cx.strokeStyle = '#ffe9a8';
  cx.beginPath();
  cx.ellipse(x, y + 3, 21, 11, 0, -1.571, -1.571 + Math.min(1, b.hold / HOLD) * 6.283);
  cx.stroke();
}

export function liedTop(r, lights) {
  // Nachtblau über allem; Miras Lichter kommen danach und behalten ihre Farbe
  cx.save();
  cx.globalCompositeOperation = 'multiply';
  cx.fillStyle = '#a6b2ea';
  cx.fillRect(game.cam.x - 2, game.cam.y - 2, VW + 4, VH + 4);
  cx.restore();
  for (let k = 0; k < r.notes; k++) {
    const p = orbit(k);
    mote(p, k);
    lights.push([p[0], p[1], 26]);
  }
  for (const f of r.flies) {
    const [x, y] = orbit(f.k),
      e = f.t * f.t * (3 - 2 * f.t);
    mote([x + (f.x - x) * e, y + (f.y - y) * e - Math.sin(e * 3.14) * 24], f.k, 1.7 - e);
  }
  // Staub, der durchs Mondlicht zieht
  for (let k = 0; k < 24; k++) {
    const x = game.cam.x + ((((k * 67.1 + game.tm * 6 - game.cam.x) % VW) + VW) % VW),
      y = game.cam.y + ((((k * 39.7 - game.tm * 3 - game.cam.y) % VH) + VH) % VH);
    oval(cx, `rgba(190,200,240,${0.12 + rnd(k) * 0.2})`, x, y, 0.9);
  }
}
