/**
 * Volthafen bei Nacht (Review 3): Bei Lios Ankunft geht eine Laterne nach der anderen an, von der Festbühne aus durch die
 * Straßen. Danach leuchten Fenster und Lichterketten. Steht das Kraftwerk still, bleiben nur Kerzen – bis Edda, wenn
 * sie lebt, Lampen baut, die nichts fressen.
 */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { TRIBUNE } from '../world/volthafen.js';
import { VH, VW, cx } from './view.js';

const seen = (x, y, m = 80) =>
  x > game.cam.x - m && x < game.cam.x + VW + m && y > game.cam.y - m && y < game.cam.y + VH + m;

/** Brennt Eddas Netz gerade? */
export function voltOn(S = game.S) {
  const f = S.flags;
  return !!f.el_arr && (!S.done.plant || !!(f.edda_saved && f.elec_end));
}

const { bulb: B } = TRIBUNE;
/** Leuchtet das Ding an Feld (x, y) schon? Die Welle läuft von der Riesenbirne auf der Festbühne nach außen. */
export const lampLit = (x, y) =>
  voltOn() && !(game.tm < (game.voltAt ?? -1) + Math.hypot(x - B.x, y - B.y) * 0.16);

/** Lichterketten zwischen zwei Feldern. */
const CHAINS = [
  [33, 53, 37, 53],
  [33, 49, 37, 49],
  [29, 44, 36, 44],
  [36, 44, 43, 44],
  [35, 36, 29, 37],
  [35, 36, 43, 37],
  [35, 36, 29, 44],
  [35, 36, 43, 44],
  [33, 31, 37, 31],
];
const BULB = ['#ffd76a', '#ff8a6a', '#8fe0ff', '#fff2c0'];

/** Fenster eines Hauses: [dx, dy, Breite, Höhe] in Pixeln. */
const WINDOWS = {
  apartment: [
    [6, 1, 8, 9],
    [34, 1, 8, 9],
    [6, 14, 8, 9],
    [34, 14, 8, 9],
    [6, 27, 8, 9],
  ],
};

export function voltFx(w, lights) {
  const T = game.tm,
    S = game.S;
  for (const l of w.lm) {
    const x = l.x * TS,
      y = l.y * TS;
    if (!seen(x, y)) continue;
    const lit = lampLit(l.x, l.y);
    if (l.k === 'elamp') {
      if (!lit) continue;
      // kurz nach dem Einschalten greller
      const age = T - ((game.voltAt ?? -9) + Math.hypot(l.x - B.x, l.y - B.y) * 0.16),
        pop = Math.max(0, 1 - age * 1.5);
      cx.fillStyle = `rgba(255,214,120,${0.24 + pop * 0.4})`;
      cx.beginPath();
      cx.ellipse(x + 12, y + 14, 22 + pop * 16, 9 + pop * 6, 0, 0, 7);
      cx.fill();
      cx.fillStyle = '#fffbe0';
      cx.beginPath();
      cx.ellipse(x + 12, y - 13, 3.4 + pop * 4, 2.4 + pop * 4, 0, 0, 7);
      cx.fill();
      lights.push([x + 12, y + 2, 66 + pop * 40]);
    }
    for (const [i, [dx, dy, ww, wh]] of (WINDOWS[l.k] || []).entries()) {
      const id = l.x * 7 + l.y * 3 + i;
      if (lit) {
        if (id % 4 === 0) continue; // nicht jeder ist zu Hause
        cx.fillStyle = id % 3 ? '#ffd98a' : '#ffe9b8';
        cx.fillRect(x + dx, y + dy, ww, wh);
        cx.fillStyle = 'rgba(80,50,30,.8)';
        cx.fillRect(x + dx + ww / 2 - 0.5, y + dy, 1, wh);
        // ab und zu geht jemand am Fenster vorbei
        const p = (T * 0.12 + id * 0.37) % 1;
        if (id % 5 === 1 && p < 0.3)
          cx.fillRect(x + dx + (p / 0.3) * (ww - 3), y + dy + 2, 3, wh - 2);
      } else if (S.done.plant && id % 3 === 0) {
        cx.fillStyle = `rgba(255,180,90,${0.65 + Math.sin(T * 9 + id) * 0.2})`;
        cx.fillRect(x + dx + ww / 2 - 1, y + dy + wh - 4, 2, 3);
        lights.push([x + dx + 4, y + dy + 6, 22]);
      }
    }
    if (l.k === 'apartment' && lit) lights.push([x + 24, y + 18, 46]);
  }
  for (const [n, [ax, ay, bx, by]] of CHAINS.entries()) {
    const x0 = ax * TS + 8,
      x1 = bx * TS + 8,
      y0 = ay * TS - 14,
      y1 = by * TS - 14;
    if (!seen((x0 + x1) / 2, y0)) continue;
    const at = (t) => [
      x0 + (x1 - x0) * t,
      y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 9 + Math.sin(T * 1.3 + n + t * 4) * 0.6,
    ];
    cx.strokeStyle = 'rgba(20,18,26,.8)';
    cx.lineWidth = 0.8;
    cx.beginPath();
    for (let t = 0; t <= 1.001; t += 0.1) cx.lineTo(...at(t));
    cx.stroke();
    const lit = lampLit((ax + bx) / 2, ay);
    for (let k = 1; k < 10; k++) {
      const [x, y] = at(k / 10);
      cx.fillStyle = lit ? BULB[(k + Math.floor(T * 2)) % 4] : '#4a4650';
      cx.fillRect(x - 1, y, 2.2, 2.6);
    }
    if (lit) lights.push([(x0 + x1) / 2, y0 + 10, 44]);
  }
}
