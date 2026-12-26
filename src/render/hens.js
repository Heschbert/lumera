/**
 * Hühner im Heimatdorf: laufen herum, picken im Gras und flattern
 * gackernd davon, wenn Lio ihnen zu nahe kommt. Reine Dekoration –
 * sie sind kein Gegner und nichts, an dem man hängen bleibt.
 */
import { tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { SOLID } from '../world/tiles.js';
import { cx } from './view.js';

// Auslauf links neben Pims Haus (in Kacheln)
const AREA = { x0: 33, y0: 63, x1: 40, y1: 69 };
const START = [
  [34.5, 64.5],
  [37.5, 64.2],
  [35.2, 67.5],
  [39.2, 67.8],
  [33.6, 66.2],
];

let hens = null,
  lastTm = 0,
  lastSquawk = 0;

function free(x, y) {
  const w = game.over,
    tx = Math.floor(x / TS),
    ty = Math.floor(y / TS);
  if (tx < AREA.x0 || ty < AREA.y0 || tx > AREA.x1 || ty > AREA.y1) return false;
  return !SOLID.has(w.t[ty * w.w + tx]);
}

function update(dt) {
  const P = game.P;
  for (const h of hens) {
    h.t -= dt;
    const dx = h.x - P.x,
      dy = h.y - P.y,
      d = Math.hypot(dx, dy);
    if (d < 26) {
      // flüchten
      h.vx = (dx / (d || 1)) * 62;
      h.vy = (dy / (d || 1)) * 62;
      h.run = 0.6;
      h.t = 0.6;
      if (game.tm - lastSquawk > 0.7) {
        lastSquawk = game.tm;
        tone(620, 0.05, 'square', 0.025);
        tone(480, 0.07, 'square', 0.02, 0, 0.06);
      }
    } else if (h.t <= 0) {
      if (Math.random() < 0.45) {
        h.vx = h.vy = 0;
        h.peck = 0.8;
      } else {
        const a = Math.random() * Math.PI * 2;
        h.vx = Math.cos(a) * 14;
        h.vy = Math.sin(a) * 14;
      }
      h.t = 1 + Math.random() * 2;
    }
    h.run = Math.max(0, h.run - dt);
    h.peck = Math.max(0, (h.peck || 0) - dt);
    const nx = h.x + h.vx * dt,
      ny = h.y + h.vy * dt;
    if (free(nx, h.y)) h.x = nx;
    else h.vx = -h.vx;
    if (free(h.x, ny)) h.y = ny;
    else h.vy = -h.vy;
    if (h.vx) h.face = h.vx > 0 ? 1 : -1;
  }
}

function drawHen(h) {
  const moving = h.vx || h.vy,
    hop = h.run ? Math.abs(Math.sin(game.tm * 30)) * 3 : 0,
    bob = moving ? Math.abs(Math.sin(game.tm * 14 + h.seed)) * 1 : 0,
    x = Math.round(h.x),
    y = Math.round(h.y - hop - bob),
    f = h.face,
    peck = h.peck > 0 && Math.sin(game.tm * 18 + h.seed) > 0 ? 2 : 0;
  cx.fillStyle = 'rgba(0,0,0,.22)';
  cx.beginPath();
  cx.ellipse(h.x, h.y + 3, 4, 1.4, 0, 0, 7);
  cx.fill();
  cx.fillStyle = '#e08a2a';
  cx.fillRect(x - 1.5, y + 1, 1, 2.5);
  cx.fillRect(x + 0.5, y + 1, 1, 2.5);
  cx.fillStyle = h.brown ? '#b5733a' : '#f6f2e8';
  cx.beginPath();
  cx.ellipse(x, y - 1, 4, 3, 0, 0, 7);
  cx.fill();
  cx.fillStyle = h.brown ? '#8a5428' : '#d8d2c4';
  cx.fillRect(x - f * 3.5 - 1, y - 3.5, 2, 2.5); // Schwanz
  cx.fillStyle = h.brown ? '#b5733a' : '#f6f2e8';
  cx.beginPath();
  cx.arc(x + f * 3, y - 3.5 + peck, 2, 0, 7);
  cx.fill();
  cx.fillStyle = '#d8283a';
  cx.fillRect(x + f * 3 - 0.8, y - 6.3 + peck, 1.8, 1.4);
  cx.fillStyle = '#f0a020';
  cx.fillRect(x + f * 4.6 - (f < 0 ? 1.5 : 0), y - 3.8 + peck, 1.5, 1);
  cx.fillStyle = '#1a1a1a';
  cx.fillRect(x + f * 3.4, y - 4.4 + peck, 0.9, 0.9);
  if (h.run) {
    cx.fillStyle = 'rgba(255,255,255,.8)';
    cx.fillRect(x - f * 6, y - 7 + hop, 1.2, 1.2);
  }
}

/** Hühner aktualisieren und zum Zeichnen in die Y-sortierte Liste der Szene legen. */
export function addHens(list) {
  if (game.night && !game.S.flags.c0_night) return; // in der Nacht der Leere im Stall
  if (game.world.id !== 'over' || (game.opening && game.opening.id !== 'morning')) return;
  if (!hens)
    hens = START.map(([x, y], i) => ({
      x: x * TS,
      y: y * TS,
      vx: 0,
      vy: 0,
      t: i * 0.4,
      run: 0,
      peck: 0,
      face: i % 2 ? 1 : -1,
      seed: i * 1.7,
      brown: i % 3 === 1,
    }));
  const dt = Math.min(0.05, Math.max(0, game.tm - lastTm));
  lastTm = game.tm;
  // nur bewegen, wenn Lio in der Nähe ist – sonst ruhen sie
  if (Math.abs(game.P.x / TS - 37) < 20 && Math.abs(game.P.y / TS - 66) < 14) update(dt);
  hens.forEach((h) => list.push([h.y, () => drawHen(h)]));
}
