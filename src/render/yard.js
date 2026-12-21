/** Übungshof und Waffenplatz zeichnen: Morgenlicht, Fackeln, Kreidekreis, Fortschrittsband, Hinweise. */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { ARMS_YARD } from '../game/arms.js';
import { TUT_YARD, at } from '../game/tutorial.js';
import { dlg } from '../ui/dialog.js';
import { cv, cx } from './view.js';

/** Morgenlicht, Staub, Fackelschein und der Kreidekreis ums Ziel (Weltkoordinaten). */
/** Morgenlicht, Fackelschein und Staub über einem Sandhof der Größe w×h (auch Waffenplatz). */
export function drawYardLight(W, H, TORCHES) {
  const tm = game.tm;
  cx.save();
  // schräge Lichtbahnen durch die Palisade
  cx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const x0 = (i * 7 + 2) * TS + Math.sin(tm * 0.3 + i) * 6;
    const g = cx.createLinearGradient(x0, 0, x0 + 40, H * TS);
    g.addColorStop(0, 'rgba(255,214,150,.13)');
    g.addColorStop(1, 'rgba(255,214,150,0)');
    cx.fillStyle = g;
    cx.beginPath();
    cx.moveTo(x0, 0);
    cx.lineTo(x0 + 22, 0);
    cx.lineTo(x0 + 22 + 70, H * TS);
    cx.lineTo(x0 + 70, H * TS);
    cx.fill();
  }
  // Fackelschein, flackernd
  for (const [, x, y] of TORCHES) {
    const f = 0.8 + 0.2 * Math.sin(tm * 9 + x) * Math.sin(tm * 5.3 + y);
    const px = (x + 0.5) * TS,
      py = y * TS - 2;
    const g = cx.createRadialGradient(px, py, 1, px, py, 30 * f);
    g.addColorStop(0, 'rgba(255,150,60,.35)');
    g.addColorStop(1, 'rgba(255,150,60,0)');
    cx.fillStyle = g;
    cx.fillRect(px - 32, py - 32, 64, 64);
  }
  // Staub im Licht
  cx.fillStyle = 'rgba(255,240,200,.55)';
  for (let i = 0; i < 26; i++) {
    const a = (i * 97.3) % (W * TS),
      b = (i * 53.7) % (H * TS);
    const x = (a + tm * (4 + (i % 5))) % (W * TS),
      y = (b + Math.sin(tm * 0.7 + i) * 6 + tm * 2) % (H * TS);
    cx.globalAlpha = 0.3 + 0.3 * Math.sin(tm * 1.3 + i);
    cx.fillRect(x, y, 1, 1);
  }
  cx.restore();
}

export function drawTutWorld() {
  const T = game.tut;
  if (!T || game.world.id !== 'tut') return;
  const tm = game.tm;
  drawYardLight(TUT_YARD.W, TUT_YARD.H, TUT_YARD.TORCHES);
  const st = TUT_YARD.STEPS[T.step];
  if (!st || !st.ring || T.ph !== 'task') return;
  const [x, y] = at(TUT_YARD.SPOT[st.ring]);
  const p = 0.5 + 0.5 * Math.sin(tm * 4);
  cx.save();
  cx.strokeStyle = `rgba(255,246,220,${0.55 + 0.35 * p})`;
  cx.lineWidth = 1.5;
  cx.setLineDash([3, 2]);
  cx.lineDashOffset = -tm * 8;
  cx.beginPath();
  cx.ellipse(x, y + 4, 11 + p * 2, 6 + p, 0, 0, 7);
  cx.stroke();
  // Pfeil darüber
  cx.setLineDash([]);
  cx.fillStyle = '#fff4d8';
  const ay = y - 16 - Math.abs(Math.sin(tm * 4)) * 3;
  cx.beginPath();
  cx.moveTo(x - 3, ay);
  cx.lineTo(x + 3, ay);
  cx.lineTo(x, ay + 4);
  cx.fill();
  cx.restore();
}

/** Übungskarte oben: Fortschritt als Punkte, Station, Merksatz und Zähler (Bildschirm). */
export function drawTutScreen() {
  const T = game.tut;
  if (!T || game.world.id !== 'tut' || dlg) return;
  const st = TUT_YARD.STEPS[T.step];
  const free = T.ph === 'free';
  if (!free && (!st || (T.ph !== 'task' && T.ph !== 'praise'))) return;
  const u = cv.height / 400;
  const title = free ? 'Freies Üben' : `${st.name}`;
  const tip = free ? 'Üb, was du willst · Aldren ansprechen: gehen' : st.tip;
  const need = (st && st.need) || 1;
  cx.save();
  cx.textAlign = 'center';
  cx.font = `700 ${13 * u}px "Pixelify Sans"`;
  const tw = Math.max(cx.measureText(tip).width + 36 * u, 190 * u);
  const x = cv.width / 2,
    y = 10 * u,
    h = 52 * u;
  // Pergament mit Holzrand
  cx.fillStyle = 'rgba(40,26,14,.85)';
  cx.beginPath();
  cx.roundRect(x - tw / 2 - 3 * u, y - 3 * u, tw + 6 * u, h + 6 * u, 9 * u);
  cx.fill();
  const g = cx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#f4e6c4');
  g.addColorStop(1, '#e2cc9c');
  cx.fillStyle = g;
  cx.beginPath();
  cx.roundRect(x - tw / 2, y, tw, h, 7 * u);
  cx.fill();
  // Fortschrittspunkte
  const n = TUT_YARD.STEPS.length,
    gap = 11 * u;
  for (let i = 0; i < n; i++) {
    const px = x + (i - (n - 1) / 2) * gap,
      py = y + 9 * u;
    const doneDot = free || i < T.step || (i === T.step && T.ph === 'praise');
    const cur = !free && i === T.step && T.ph === 'task';
    cx.fillStyle = doneDot ? '#c0402a' : cur ? '#6b4424' : 'rgba(107,68,36,.3)';
    const r = (cur ? 3.2 + Math.sin(game.tm * 5) * 0.6 : 2.6) * u;
    cx.beginPath();
    cx.moveTo(px, py - r);
    cx.lineTo(px + r, py);
    cx.lineTo(px, py + r);
    cx.lineTo(px - r, py);
    cx.fill();
  }
  cx.font = `700 ${11 * u}px "Pixelify Sans"`;
  cx.fillStyle = '#6b4424';
  const done = T.ph === 'praise';
  cx.fillText(
    free
      ? title
      : `${title}${need > 1 ? `  ${Math.min(T.cnt, need)} / ${need}` : ''}${done ? '  ✓' : ''}`,
    x,
    y + 27 * u,
  );
  cx.font = `700 ${13 * u}px "Pixelify Sans"`;
  cx.fillStyle = '#3a2414';
  cx.fillText(tip, x, y + 44 * u);
  cx.restore();
}

/** Morgenlicht und Fackeln (Welt). */
export function drawArmsWorld() {
  if (!game.arms || game.world.id !== 'arms') return;
  drawYardLight(ARMS_YARD.W, ARMS_YARD.H, ARMS_YARD.TORCHES);
}

/** Kurzer Hinweis oben, solange nicht gekämpft wird (Bildschirm). */
export function drawArmsScreen() {
  const A = game.arms;
  if (!A || game.world.id !== 'arms' || A.fight) return;
  const u = cv.height / 400;
  const tip = 'Alle Werkzeuge geliehen · Aldren: Arena oder gehen';
  cx.save();
  cx.font = `700 ${10 * u}px "Pixelify Sans"`;
  cx.textAlign = 'center';
  const tw = cx.measureText(tip).width + 24 * u;
  cx.fillStyle = 'rgba(40,26,14,.72)';
  cx.beginPath();
  cx.roundRect(cv.width / 2 - tw / 2, 10 * u, tw, 20 * u, 7 * u);
  cx.fill();
  cx.fillStyle = '#f4e6c4';
  cx.fillText(tip, cv.width / 2, 24 * u);
  cx.restore();
}
