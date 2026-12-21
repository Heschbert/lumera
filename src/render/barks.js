/**
 * Sprechblasen im Spiel (#85): kurze Sätze über einer Figur, ohne Dialogfenster und ohne
 * das Spiel anzuhalten. `bark(who, text, sec)` – who ist eine Figur (mit x/y in Kacheln) oder
 * ein Punkt in Pixeln ({ px, py }). Höchstens zwei Blasen gleichzeitig, je Figur nur eine.
 */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { VW, cx } from './view.js';

const MAX = 2;

/** Zeigt eine Sprechblase. */
export function bark(who, text, sec = 3) {
  const list = (game.barks ||= []);
  const old = list.findIndex((b) => b.who === who);
  if (old >= 0) list.splice(old, 1);
  if (list.length >= MAX) list.shift();
  list.push({ who, text, life: sec, max: sec });
}

/** Jedes Bild: Lebensdauer herunterzählen. */
export function barkTick(dt) {
  if (!game.barks) return;
  for (const b of game.barks) b.life -= dt;
  game.barks = game.barks.filter((b) => b.life > 0);
}

/** Zeilen umbrechen (Weltkoordinaten, kleine Schrift). */
function wrap(text, w) {
  const out = [];
  let line = '';
  for (const word of text.split(' ')) {
    const t = line ? line + ' ' + word : word;
    if (cx.measureText(t).width > w && line) {
      out.push(line);
      line = word;
    } else line = t;
  }
  if (line) out.push(line);
  return out.slice(0, 3);
}

/** Im Weltkoordinatensystem zeichnen (nach den Figuren). */
export function drawBarks() {
  if (!game.barks || !game.barks.length) return;
  cx.save();
  cx.font = '6px "Pixelify Sans"';
  cx.textAlign = 'center';
  cx.textBaseline = 'top';
  for (const b of game.barks) {
    const lines = wrap(b.text, 92),
      w = Math.max(...lines.map((l) => cx.measureText(l).width)) + 8,
      h = lines.length * 7 + 5;
    // im Bild halten (sonst verschwände die Blase einer Figur am oberen Rand)
    const C = game.cam || { x: -1e9, y: -1e9 };
    const x = Math.max(C.x + w / 2 + 2, Math.min(C.x + VW - w / 2 - 2, b.who.px ?? b.who.x * TS)),
      y = Math.max(C.y + h + 2, (b.who.py ?? b.who.y * TS) - 22);
    const a = Math.min(1, b.life * 3, (b.max - b.life) * 6 + 0.2);
    cx.globalAlpha = a;
    cx.fillStyle = 'rgba(255,250,236,.94)';
    cx.strokeStyle = 'rgba(40,30,20,.85)';
    cx.lineWidth = 0.8;
    cx.beginPath();
    cx.roundRect(x - w / 2, y - h, w, h, 3);
    cx.moveTo(x - 3, y);
    cx.lineTo(x, y + 3);
    cx.lineTo(x + 3, y);
    cx.fill();
    cx.stroke();
    cx.fillStyle = '#2a2018';
    lines.forEach((l, i) => cx.fillText(l, x, y - h + 3 + i * 7));
  }
  cx.restore();
}
