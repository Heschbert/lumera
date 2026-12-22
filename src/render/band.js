/** Zeichnet Förderbänder, Schaufelräder, Öfen, Glutloren und Stampfer (game/steamjet.js). */
import { RH, RW, TS } from '../core/config.js';
import { game } from '../core/state.js';
import { PRESS_HIT, PRESS_T, PRESS_WARN, aimJet, pressPhase } from '../game/steamjet.js';
import { DIR, beltDir, beltGroup, isBelt } from '../world/band.js';
import { cx } from './view.js';

const box = (c, x, y, w, h) => ((cx.fillStyle = c), cx.fillRect(x, y, w, h));
const TINT = { '': '#8a8478', r: '#e0604a', b: '#4a90e0' };

/** Glutlore, Mitte (x, y). */
function drawLore(x, y) {
  box('rgba(0,0,0,.3)', x - 7, y + 6, 14, 3);
  box('#2e2a2c', x - 7, y - 4, 14, 10);
  box('#6a5a50', x - 6, y - 3, 12, 7);
  box('#8a7666', x - 6, y - 3, 12, 1.5);
  box('#2e2a2c', x - 5, y + 5, 3, 3);
  box('#2e2a2c', x + 2, y + 5, 3, 3);
  const f = 0.6 + Math.sin(game.tm * 7 + x) * 0.25;
  box('#4a2018', x - 5, y - 7, 10, 4);
  box(`rgba(255,140,50,${f})`, x - 4, y - 7, 3, 3);
  box(`rgba(255,200,90,${f})`, x, y - 6, 3, 2);
  box(`rgba(255,110,40,${f})`, x + 2, y - 8, 2, 3);
}

function belt(px, py, dir, grp, still) {
  const [dx, dy] = DIR[dir],
    a = still ? 0 : (game.tm * 40) % 8;
  box('#201e24', px, py, 16, 16);
  box('#3a3840', px + (dx ? 0 : 2), py + (dx ? 2 : 0), dx ? 16 : 12, dx ? 12 : 16);
  // Kanten in der Farbe des Schaufelrads
  if (dx) (box(TINT[grp], px, py + 1, 16, 1.5), box(TINT[grp], px, py + 13.5, 16, 1.5));
  else (box(TINT[grp], px + 1, py, 1.5, 16), box(TINT[grp], px + 13.5, py, 1.5, 16));
  cx.save();
  cx.beginPath();
  cx.rect(px, py, 16, 16);
  cx.clip();
  cx.translate(px + 8, py + 8);
  cx.rotate(Math.atan2(dy, dx));
  cx.strokeStyle = 'rgba(240,226,190,.75)';
  cx.lineWidth = 1.6;
  cx.beginPath();
  for (let k = -2; k <= 1; k++) {
    const x = k * 8 + a;
    cx.moveTo(x - 2, -3.5);
    cx.lineTo(x + 1.5, 0);
    cx.lineTo(x - 2, 3.5);
  }
  cx.stroke();
  cx.restore();
}

function wheel(px, py, g, lights) {
  const b = game.band,
    since = game.tm - (b?.spin?.[g] ?? -9),
    v = since < 1 ? (1 - since) * 14 : 0,
    a = (b?.rev[g] ? 0.4 : 0) + game.tm * 0.6 + v;
  box('#23212a', px + 1, py + 1, 14, 14);
  cx.save();
  cx.translate(px + 8, py + 8);
  cx.rotate(a);
  for (let k = 0; k < 6; k++) {
    cx.rotate(Math.PI / 3);
    box(TINT[g], 1, -1.5, 6, 3);
    box('rgba(255,255,255,.3)', 1, -1.5, 6, 1);
  }
  cx.restore();
  box('#e8dcc0', px + 6.5, py + 6.5, 3, 3);
  lights.push([px + 8, py + 8, 26]);
}

function oven(px, py, lit, lights) {
  box('#2a2226', px, py, 16, 16);
  box('#5a4038', px + 1, py + 1, 14, 3);
  box('#120a0a', px + 3, py + 5, 10, 9);
  if (lit) {
    for (let k = 0; k < 4; k++) {
      const h = 4 + Math.sin(game.tm * 9 + k * 2 + px) * 2.5;
      box(k % 2 ? '#ffd05a' : '#ff7a2a', px + 4 + k * 2.2, py + 13 - h, 2, h);
    }
    lights.push([px + 8, py + 8, 54]);
  } else {
    cx.strokeStyle = `rgba(255,150,70,${0.35 + Math.sin(game.tm * 3) * 0.2})`;
    cx.lineWidth = 1;
    cx.strokeRect(px + 3.5, py + 5.5, 9, 8);
  }
}

/** Boden und Bauten unter den Figuren, für alles im Bild. */
export function bandGround(sx, sy, ex, ey, lights) {
  const w = game.world;
  if (!w.def?.band) return;
  const b = game.band;
  for (let y = Math.max(0, Math.floor(sy / TS)); y <= Math.min(w.h - 1, Math.floor(ey / TS)); y++)
    for (
      let x = Math.max(0, Math.floor(sx / TS));
      x <= Math.min(w.w - 1, Math.floor(ex / TS));
      x++
    ) {
      const k = Math.floor(x / RW) + ',' + Math.floor(y / RH),
        c = w.def.rooms[k]?.m?.[(y % RH) - 1]?.[(x % RW) - 1];
      if (!c) continue;
      const here = b && b.k === k,
        px = x * TS,
        py = y * TS;
      if (isBelt(c)) belt(px, py, beltDir(c, here ? b.rev : {}), beltGroup(c), !here);
      else if (c === 'r' || c === 'b') wheel(px, py, c, lights);
      else if (c === 'F')
        oven(
          px,
          py,
          here ? b.lit.has(x + ',' + y) : !!game.S.cleared[w.id + ':' + k + ':pz'],
          lights,
        );
      else if (c === 'K' && !here && !game.S.cleared[w.id + ':' + k + ':pz'])
        drawLore(px + 8, py + 8);
      else if (c === 'H') {
        box('#201e24', px, py, 16, 16);
        box('#4a4650', px + 1, py + 1, 14, 14);
        cx.strokeStyle = '#c0a030';
        cx.lineWidth = 1;
        cx.strokeRect(px + 2.5, py + 2.5, 11, 11);
      }
    }
  if (!b) return;
  for (const l of b.lores) {
    if (l.back > 0) continue;
    drawLore(l.px, l.py);
    lights.push([l.px, l.py - 4, 24]);
  }
}

/** Über den Figuren: Stampfer und Zielmarke. */
export function bandFx() {
  const b = game.band,
    r = game.room;
  if (!b || !r?.def.m) return;
  r.def.m.forEach((row, yy) =>
    [...row].forEach((c, xx) => {
      if (c !== 'H') return;
      const x = r.x * RW + 1 + xx,
        y = r.y * RH + 1 + yy,
        p = pressPhase(x, y),
        px = x * TS,
        py = y * TS;
      // oben 0 … unten 1
      const f =
        p < PRESS_WARN
          ? Math.max(0, (p - PRESS_WARN + 0.1) / 0.1)
          : p < PRESS_WARN + PRESS_HIT
            ? 1
            : Math.max(0, 1 - (p - PRESS_WARN - PRESS_HIT) / 0.7);
      if (p < PRESS_WARN || p > PRESS_T - 0.2) {
        cx.fillStyle = `rgba(255,70,50,${0.18 + Math.sin(game.tm * 20) * 0.1})`;
        cx.fillRect(px, py, 16, 16);
      }
      const top = py - 30 + f * 22;
      box('#6a6874', px + 6, top - 12, 4, 14);
      box('#2a2830', px, top, 16, 14);
      box('#8a8694', px + 1, top + 1, 14, 3);
      box('#c0a030', px + 1, top + 10, 14, 3);
    }),
  );
  if (game.S.sel !== 'jet' || !game.S.items.jet || game.state !== 'play') return;
  const h = aimJet();
  if (!h) return;
  const a = 0.6 + Math.sin(game.tm * 6) * 0.25;
  cx.strokeStyle = `rgba(240,245,250,${a})`;
  cx.lineWidth = 1.2;
  cx.strokeRect(h.x * TS + 0.5, h.y * TS - 1.5, 15, 16);
  if (!h.wheel && (h.tx !== h.x || h.ty !== h.y)) {
    cx.setLineDash([2, 2]);
    cx.strokeRect(h.tx * TS + 2.5, h.ty * TS + 2.5, 11, 11);
    cx.setLineDash([]);
  }
}
