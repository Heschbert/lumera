/**
 * Sprechblasen im Spiel (#85): kurze Sätze über einer Figur, ohne Dialogfenster und ohne
 * das Spiel anzuhalten. `bark(who, text, sec)` – who ist eine Figur (mit x/y in Kacheln) oder
 * ein Punkt in Pixeln ({ px, py }). Höchstens zwei Blasen gleichzeitig, je Figur nur eine.
 */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { npcShown } from '../world/epochs.js';
import { VH, VW, cx } from './view.js';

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

/** Mögliche Plätze neben der Figur: [Versatz x, Versatz y] der Blasenmitte unten; der erste freie gewinnt. */
const PLACES = (w, h) => [
  [0, -23],
  [w / 2 + 10, -14],
  [-w / 2 - 10, -14],
  [0, -36],
  [w / 2 + 12, h / 2 - 4],
  [-w / 2 - 12, h / 2 - 4],
  [w / 2 + 6, -32],
  [-w / 2 - 6, -32],
  [0, h + 12],
];

/** Fläche, um die sich zwei Rechtecke [x0, y0, x1, y1] überdecken. */
const overlap = (a, b) =>
  Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) *
  Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

/** Alle Figuren im Bild als Rechtecke: Die Blase darf niemanden verdecken. */
function people() {
  const C = game.cam,
    out = [];
  const add = (x, y) => {
    if (x > C.x - 20 && x < C.x + VW + 20 && y > C.y - 20 && y < C.y + VH + 30)
      out.push([x - 9, y - 19, x + 9, y + 9]);
  };
  if (game.P) add(game.P.x, game.P.y);
  for (const n of game.world?.npcs || [])
    if (!n.hidden && npcShown(n, game.S)) add(n.x * TS, n.y * TS);
  for (const e of game.ents || []) add(e.x, e.y);
  return out;
}

/**
 * Sucht den Platz einer Blase: im Bild, ohne Figuren oder die andere Blase zu verdecken. Der alte Platz bleibt,
 * solange er frei ist, sonst wanderte die Blase ständig hin und her.
 * @param {number[][]} taken belegte Rechtecke @param {number[]} view sichtbarer Ausschnitt @param {number} [old]
 */
export function placeBark(px, py, w, h, taken, view, old = -1) {
  const spots = PLACES(w, h);
  const box = ([dx, dy]) => {
    const x = Math.max(view[0] + w / 2 + 2, Math.min(view[2] - w / 2 - 2, px + dx)),
      y = Math.max(view[1] + h + 2, Math.min(view[3] - 2, py + dy));
    return [x - w / 2, y - h, x + w / 2, y];
  };
  const cost = (i) => {
    const b = box(spots[i]);
    return taken.reduce((n, t) => n + overlap(b, t), 0);
  };
  let best = old;
  if (old < 0 || cost(old) > 6) {
    let low = Infinity;
    for (let i = 0; i < spots.length; i++) {
      const c = cost(i);
      if (c < low - 1) ((low = c), (best = i));
    }
  }
  return { i: best, box: box(spots[best]) };
}

/** Im Weltkoordinatensystem zeichnen (nach den Figuren): dezent, die Welt scheint durch. */
export function drawBarks() {
  if (!game.barks || !game.barks.length) return;
  const C = game.cam,
    view = [C.x, C.y, C.x + VW, C.y + VH],
    taken = people();
  cx.save();
  cx.font = '5.6px "Pixelify Sans"';
  cx.textAlign = 'center';
  cx.textBaseline = 'top';
  for (const b of game.barks) {
    const lines = wrap(b.text, 88),
      w = Math.max(...lines.map((l) => cx.measureText(l).width)) + 8,
      h = lines.length * 6.6 + 4.4,
      px = b.who.px ?? b.who.x * TS,
      py = b.who.py ?? b.who.y * TS;
    const at = placeBark(px, py, w, h, taken, view, b.place);
    b.place = at.i;
    // weich zum neuen Platz gleiten (relativ zur Figur, damit die Blase mitläuft)
    const tx = (at.box[0] + at.box[2]) / 2 - px,
      ty = at.box[3] - py;
    b.dx = b.dx === undefined ? tx : b.dx + (tx - b.dx) * 0.12;
    b.dy = b.dy === undefined ? ty : b.dy + (ty - b.dy) * 0.12;
    const x = px + b.dx,
      y = py + b.dy;
    taken.push([x - w / 2, y - h, x + w / 2, y]);
    const fade = Math.min(1, b.life * 1.8, (b.max - b.life) * 3.5);
    const clear = game.evening || game.flee; // hier trägt die Blase die Geschichte
    cx.globalAlpha = (clear ? 1 : 0.82) * fade;
    cx.fillStyle = clear ? 'rgba(16,14,24,.82)' : 'rgba(16,14,24,.5)';
    cx.beginPath();
    cx.roundRect(x - w / 2, y - h, w, h, 3.4);
    cx.fill();
    // Pünktchen führen zum Kopf der Figur
    const hx = px,
      hy = py - 12,
      sx = Math.max(x - w / 2 + 4, Math.min(x + w / 2 - 4, hx)),
      sy = hy < y - h / 2 ? y - h : y;
    for (let k = 1; k <= 2; k++) {
      const q = k / 3;
      cx.beginPath();
      cx.arc(sx + (hx - sx) * q, sy + (hy - sy) * q, 1.3 - k * 0.35, 0, 7);
      cx.fill();
    }
    // Die Blase scheint durch, die Schrift bleibt gut lesbar
    cx.globalAlpha = 0.95 * fade;
    cx.fillStyle = '#f6efdf';
    lines.forEach((l, i) => cx.fillText(l, x, y - h + 2.6 + i * 6.6));
  }
  cx.restore();
}
