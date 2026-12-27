/**
 * Bild der großen Räume, die sich verändern (`world/halls.js`, `game/hall.js`). Jede Halle hat einen Maler: `paint`
 * zeichnet das Feste einmal je Zustand vor, `live` das Bewegte. Felder, die sich gleich ändern, glühen vorher.
 */
import { RH, RW, TS } from '../core/config.js';
import { game } from '../core/state.js';
import { HH, HW, at } from '../world/halls.js';
import { cx } from './view.js';

export const box = (g, c, x, y, w, h) => ((g.fillStyle = c), g.fillRect(x, y, w, h));
export const oval = (g, c, x, y, a, b = a) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, 7);
  g.fill();
};
export const poly = (g, c, ...p) => {
  g.fillStyle = c;
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
};
export const line = (g, c, lw, ...p) => {
  g.strokeStyle = c;
  g.lineWidth = lw;
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};
export const rnd = (x, y = 0) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const glowAt = (x, y, r, rgb, a) => {
  const g = cx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  cx.fillStyle = g;
  cx.fillRect(x - r, y - r, r * 2, r * 2);
};
/** Flamme aus Zungen. */
export const fireTongue = (x, y, k, a = '#ff7a2a', b = '#ffe08a') => {
  for (let n = 0; n < 5; n++) {
    const h = (7 + Math.sin(game.tm * 10 + n * 2.1 + x) * 3) * k;
    cx.fillStyle = n % 2 ? b : a;
    cx.beginPath();
    cx.moveTo(x - 5 * k + n * 2.2 * k, y);
    cx.quadraticCurveTo(x - 5 * k + n * 2.4 * k, y - h, x + (n - 2) * k, y - h * 1.5);
    cx.quadraticCurveTo(x - 1 * k + n * 1.6 * k, y - h * 0.6, x - 2.4 * k + n * 2.2 * k, y);
    cx.fill();
  }
};

/** Farbe je Schale: Eiswand, dünnes Eis und Flamme gehören sichtbar zusammen. */
const ICE_TINT = { a: '255,150,70', b: '110,220,255', c: '205,140,255', d: '140,235,150' };
const owner = (c) => ({ A: 'a', B: 'b', C: 'c', E: 'd', 1: 'a', 2: 'b', 3: 'c', 4: 'd' })[c];

/** Farben der vier Sonnenstände (Morgen, Vormittag, Nachmittag, Abend) und wohin ihre Schatten fallen. */
const SUN = ['255,170,190', '255,214,90', '255,140,60', '170,130,235'];
const SHADE = [
  [20, 0],
  [0, 14],
  [-20, 0],
  [0, -14],
];

/** Pressenfarben im Presswerk. */
const PRESS = ['255,150,60', '90,210,240', '200,130,250'];

const ISLE = ['255,214,120', '120,226,255'];

/** Farben der Herzkammer; das Zeichen (Punkt, Raute, beide) hilft allen, die Farben schlecht unterscheiden. */
const HUE = { y: '255,214,70', b: '90,176,255', by: '120,224,100' };
const NEED = { Y: 'y', B: 'b', G: 'by' };
function sign(g, c, x, y, s = 1) {
  const both = c.length > 1;
  oval(g, 'rgba(10,20,10,.8)', x, y, (both ? 6.4 : 4.2) * s, (both ? 5 : 4.2) * s);
  if (both) oval(g, `rgb(${HUE.by})`, x, y, 5.5 * s, 4.1 * s);
  [...c].forEach((q, k) => {
    const X = x + (both ? (k ? 2.5 : -2.5) : 0) * s,
      r = both ? 0.68 * s : s;
    if (both) oval(g, 'rgba(10,20,10,.55)', X, y, 2.6 * s);
    if (q === 'y') oval(g, `rgb(${HUE.y})`, X, y, 2.7 * r);
    else
      poly(g, `rgb(${HUE.b})`, [X, y - 3.4 * r], [X + 3 * r, y], [X, y + 3.4 * r], [X - 3 * r, y]);
  });
}

const DRAW = {
  moss: {
    paint(g, h) {
      const { H, st } = h,
        won = st.done;
      for (let i = 0; i < HW * HH; i++) {
        const x = (i % HW) * TS,
          y = Math.floor(i / HW) * TS,
          c = at(H, i),
          r = rnd(i, 41);
        // Erde und Steinplatten; grau, bis das Herz schlägt
        box(
          g,
          won ? (r < 0.5 ? '#4f7a42' : '#48723c') : r < 0.5 ? '#66705f' : '#5e6858',
          x,
          y,
          TS,
          TS,
        );
        if (r > 0.62) box(g, won ? '#5f8f4c' : '#747e6c', x + 1, y + 1, 13, 13);
        if (r < 0.3)
          for (const a of [-1, 0, 1])
            line(g, won ? '#8ccf62' : '#8a9280', 1, [x + 8, y + 13], [x + 8 + a * 4, y + 7]);
        if (won && r > 0.86) {
          oval(g, r > 0.93 ? '#ffe27a' : '#9ad0ff', x + 8, y + 8, 2.2);
          oval(g, '#fff', x + 8, y + 8, 0.9);
        }
        if (NEED[c] && H.tile(c, st, i) === '.') box(g, `rgba(${HUE[NEED[c]]},.28)`, x, y, TS, TS);
      }
      for (let i = 0; i < HW * HH; i++) {
        const c = at(H, i),
          x = (i % HW) * TS,
          y = Math.floor(i / HW) * TS,
          k = rnd(i, 43);
        if (H.tile(c, st, i) !== '#' || 'ybwH'.includes(c)) continue;
        if (c === '#') {
          box(g, 'rgba(0,0,0,.3)', x + 1, y + 13, 16, 4);
          box(g, won ? '#34543a' : '#434b42', x, y - 11, TS, 27);
          box(g, won ? '#5a8a4c' : '#78826f', x, y - 11, TS, 7);
          box(g, won ? '#86c468' : '#98a28c', x, y - 11, TS, 2);
          if (k > 0.5) oval(g, won ? '#6fae52' : '#8a9480', x + 4 + k * 8, y - 3, 4, 5);
          continue;
        }
        // Wurzeln, in der Farbe ihrer Knospen
        const q = NEED[c] || 'by';
        box(g, 'rgba(0,0,0,.35)', x, y + 11, TS, 5);
        for (let n = 0; n < 4; n++) {
          const a = x + 2 + n * 4;
          line(
            g,
            n % 2 ? '#5a4632' : '#6e573e',
            3.4,
            [a, y + 14],
            [a + (n % 2 ? 4 : -3), y + 3],
            [a + (n % 2 ? -1 : 3), y - 10],
          );
        }
        for (const [a, b] of [
          [3, 9],
          [13, 1],
          [4, -7],
        ])
          oval(g, `rgb(${HUE[q]})`, x + a, y + b, 1.7);
      }
      if (won) return;
      // ein Zeichen je Wurzeltor, in der Mitte
      const mids = { Y: [], B: [], G: [] };
      for (let i = 0; i < HW * HH; i++) if (NEED[at(H, i)]) mids[at(H, i)].push(i);
      for (const [c, l] of Object.entries(mids)) {
        if (H.tile(c, st, l[0]) === '.') continue;
        for (const i of l) {
          if (l.includes(i - 1) || l.includes(i - HW)) continue;
          const wide = l.includes(i + 1);
          sign(
            g,
            NEED[c],
            ((i % HW) + (wide ? 1 : 0.5)) * TS,
            (Math.floor(i / HW) + (wide ? 0.2 : 0.8)) * TS,
            1.35,
          );
        }
      }
    },
    live(h, L) {
      const { H, st } = h,
        T = game.tm,
        X0 = game.P.x,
        won = st.done;
      for (let i = 0; i < HW * HH; i++) {
        const c = at(H, i),
          x = (i % HW) * TS + 8,
          y = Math.floor(i / HW) * TS + 8;
        if (c === 'y' || c === 'b') {
          const a = Math.sin(T * 1.6 + i) * 0.12;
          oval(cx, 'rgba(0,0,0,.35)', x, y + 7, 8, 3);
          line(cx, '#4f7a42', 2.4, [x, y + 7], [x + a * 20, y - 4]);
          glowAt(x, y - 6, 30, HUE[c], 0.35);
          for (let n = 0; n < 7; n++) {
            const q = n * 0.898 + a;
            oval(cx, `rgb(${HUE[c]})`, x + Math.cos(q) * 6, y - 7 + Math.sin(q) * 4.4, 3.6, 3);
          }
          sign(cx, c, x, y - 7, 1.1);
          L(x, y - 6, 52);
        } else if (c === 'w') {
          oval(cx, '#4a5048', x, y + 2, 9.4, 6.6);
          oval(cx, '#b4bcc4', x, y + 1, 7.4, 4.8);
          cx.strokeStyle = 'rgba(255,255,255,.6)';
          cx.lineWidth = 1;
          cx.beginPath();
          cx.ellipse(x, y + 1, 2 + ((T * 4) % 5), 1.4 + ((T * 2.6) % 3), 0, 0, 7);
          cx.stroke();
          L(x, y, 36);
        } else if (c === 'H') {
          // das Herz: ein Knoten aus Moos und Wurzeln, der schlägt
          const b = 1 + (won ? 0.1 : 0.035) * Math.max(0, Math.sin(T * (won ? 5 : 2.2))) ** 3,
            m = won ? '#6cc452' : '#8d948a';
          oval(cx, 'rgba(0,0,0,.4)', x, y + 8, 14, 4);
          for (const s of [-1, 1])
            for (const k of [6, 12])
              line(
                cx,
                won ? '#5a4632' : '#5c5c5a',
                2.6,
                [x, y],
                [x + s * k, y + 3],
                [x + s * (k + 5), y + 9],
              );
          oval(cx, m, x - 4.6 * b, y - 7, 7 * b, 7 * b);
          oval(cx, m, x + 4.6 * b, y - 7, 7 * b, 7 * b);
          poly(cx, m, [x - 11 * b, y - 5], [x + 11 * b, y - 5], [x, y + 8 * b]);
          oval(cx, won ? 'rgba(220,255,180,.7)' : 'rgba(214,218,210,.4)', x - 5, y - 10, 3, 2.4);
          if (won) glowAt(x, y - 4, 90, HUE.by, 0.5);
          else sign(cx, 'by', x, y - 20 + Math.sin(T * 2) * 1.2, 1.5);
          if (!won && st.c === 'by') {
            // Lio hat, was es braucht: Das Herz antwortet
            glowAt(x, y - 4, 46 + Math.sin(T * 5) * 8, HUE.by, 0.6);
            const d = Math.sin(T * 6) * 2;
            poly(cx, `rgb(${HUE.by})`, [x - 5, y + 20 + d], [x + 5, y + 20 + d], [x, y + 13 + d]);
          }
          L(x, y - 4, won ? 150 : 58);
        }
      }
      // Lio trägt die Farbe: ein Ring um die Füße, das Zeichen über dem Kopf
      const [rx, ry] = H.k.split(',').map(Number),
        px = X0 - (rx * RW + 1) * TS,
        py = game.P.y - (ry * RH + 1) * TS;
      if (st.c) {
        glowAt(px, py + 4, 34, HUE[st.c], 0.55);
        cx.strokeStyle = `rgb(${HUE[st.c]})`;
        cx.lineWidth = 2;
        cx.beginPath();
        cx.ellipse(px, py + 7, 11 + Math.sin(T * 4), 4.6, 0, 0, 7);
        cx.stroke();
        sign(cx, st.c, px, py - 23, 1.35);
        for (let k = 0; k < 5; k++) {
          const q = (T * 0.7 + k * 0.2) % 1;
          oval(
            cx,
            `rgba(${HUE[st.c]},${1 - q})`,
            px + Math.sin(k * 2.4 + T) * 9,
            py + 6 - q * 24,
            1.6,
          );
        }
      }
      for (const x of [72, 216, 368]) L(x, 72, 112);
      for (let k = 0; k < 20; k++)
        box(
          cx,
          won ? 'rgba(200,255,150,.6)' : 'rgba(214,214,220,.35)',
          (k * 67 + T * (3 + (k % 4))) % (HW * TS),
          (((k * 41 - T * (won ? 9 : -5)) % (HH * TS)) + HH * TS) % (HH * TS),
          1.4,
          1.4,
        );
    },
    warn: '200,255,160',
  },
  reactor: {
    paint(g, h) {
      const { H, st } = h,
        done = H.won(st);
      for (let i = 0; i < HW * HH; i++) {
        const x = (i % HW) * TS,
          y = Math.floor(i / HW) * TS,
          c = at(H, i),
          r = rnd(i, 29);
        // Wabenplatten mit Leuchtfugen
        box(g, r < 0.5 ? '#2c3352' : '#29304c', x, y, TS, TS);
        poly(
          g,
          r < 0.5 ? '#343d62' : '#313a5c',
          [x + 4, y + 1],
          [x + 12, y + 1],
          [x + 15, y + 8],
          [x + 12, y + 15],
          [x + 4, y + 15],
          [x + 1, y + 8],
        );
        if (r > 0.86)
          line(
            g,
            `rgba(${done ? '138,240,192' : '150,130,255'},.5)`,
            1,
            [x + 4, y + 1],
            [x + 12, y + 1],
            [x + 15, y + 8],
          );
        if (c === 'D') {
          box(g, '#10142a', x, y, TS, TS);
          for (const [a, b, w, k] of [
            [0, 0, 16, 2],
            [0, 14, 16, 2],
            [0, 0, 2, 16],
            [14, 0, 2, 16],
          ])
            box(g, '#8af0c0', x + a, y + b, w, k);
          oval(g, '#1c2a44', x + 8, y + 8, 5);
        }
      }
      for (let i = 0; i < HW * HH; i++) {
        if (at(H, i) !== '#') continue;
        const x = (i % HW) * TS,
          y = Math.floor(i / HW) * TS,
          r = rnd(i, 31);
        box(g, 'rgba(0,0,0,.4)', x + 1, y + 12, 17, 6);
        box(g, '#3a4266', x, y - 10, TS, 26);
        box(g, '#5c689a', x, y - 10, TS, 7);
        box(g, '#94a2d8', x, y - 10, TS, 1.6);
        box(g, 'rgba(0,0,0,.3)', x, y + 10, TS, 1);
        if (r < 0.35) {
          box(g, '#161b34', x + 4, y, 8, 7);
          box(g, r < 0.17 ? '#8af0c0' : '#b9a4ff', x + 5, y + 1 + ((r * 40) % 4), 6, 1.4);
        } else if (r > 0.75)
          for (const d of [3, 8, 13]) box(g, '#c8d0f0', x + d - 0.6, y + 2, 1.4, 1.4);
      }
    },
    live(h, L) {
      const { H, st } = h,
        T = game.tm,
        done = H.won(st),
        q = Math.min(1, (T - (h.at || 0)) / 0.5),
        e = q * q,
        W = HW * TS,
        Z = HH * TS,
        [dx, dy] = [
          [0, 1],
          [-1, 0],
          [0, -1],
          [1, 0],
        ][st.g];
      // Staub fällt in die Richtung, die gerade unten ist
      for (let k = 0; k < 40; k++) {
        const v = 16 + (k % 5) * 9,
          x = (((k * 83 + T * v * dx) % W) + W) % W,
          y = (((k * 47 + T * v * dy) % Z) + Z) % Z;
        box(cx, `rgba(200,190,255,${0.25 + (k % 3) * 0.16})`, x, y, dx ? 5 : 1.3, dy ? 5 : 1.3);
      }
      // die Kante, die gerade Boden ist, glüht
      const edge = done ? '138,240,192' : '170,140,255',
        g = cx.createLinearGradient(
          dx > 0 ? W : 0,
          dy > 0 ? Z : 0,
          dx > 0 ? W - 46 : dx < 0 ? 46 : 0,
          dy > 0 ? Z - 40 : dy < 0 ? 40 : 0,
        );
      g.addColorStop(0, `rgba(${edge},.55)`);
      g.addColorStop(1, `rgba(${edge},0)`);
      cx.fillStyle = g;
      cx.fillRect(0, 0, W, Z);
      for (let k = 0; k < 7; k++) {
        // große, blasse Pfeile im Boden
        const X = 36 + k * 62,
          Y = Z / 2 + (k % 2 ? 30 : -30),
          a = 0.13 + 0.09 * Math.sin(T * 3 - k);
        poly(
          cx,
          `rgba(${edge},${a})`,
          [X + dx * 14, Y + dy * 14],
          [X + dy * 10 - dx * 4, Y + dx * 10 - dy * 4],
          [X - dy * 10 - dx * 4, Y - dx * 10 - dy * 4],
        );
      }
      for (let i = 0; i < HW * HH; i++) {
        const c = at(H, i),
          x = (i % HW) * TS + 8,
          y = Math.floor(i / HW) * TS + 8;
        if (c === 'S' || c === 'R') {
          const s = c === 'S' ? 1 : -1;
          oval(cx, 'rgba(0,0,0,.4)', x, y + 7, 9, 3);
          box(cx, '#4a5482', x - 4, y - 2, 8, 9);
          oval(cx, '#161b34', x, y - 5, 9);
          cx.strokeStyle = '#b9a4ff';
          cx.lineWidth = 2;
          cx.beginPath();
          cx.arc(x, y - 5, 6.4, T * 1.6 * s, T * 1.6 * s + 4.4);
          cx.stroke();
          const a = T * 1.6 * s + (s > 0 ? 4.4 : 0);
          oval(cx, '#fff', x + Math.cos(a) * 6.4, y - 5 + Math.sin(a) * 6.4, 2);
          poly(cx, '#e8e0ff', [x + s * 4, y - 5], [x - s * 2, y - 8], [x - s * 2, y - 2]);
          L(x, y - 4, 44);
        }
        if (c === 'D') L(x, y, 34);
      }
      st.k.forEach((to, j) => {
        const from = h.was?.k?.[j] ?? to,
          X = ((from % HW) + ((to % HW) - (from % HW)) * e) * TS + 8,
          Y = (Math.floor(from / HW) + (Math.floor(to / HW) - Math.floor(from / HW)) * e) * TS + 8,
          set = at(H, to) === 'D' && q >= 1;
        glowAt(X, Y, 40, set ? '138,240,192' : '255,190,110', 0.55);
        oval(cx, 'rgba(0,0,0,.4)', X, Y + 7, 9, 3);
        oval(cx, '#2a3052', X, Y - 1, 9);
        oval(cx, set ? '#8af0c0' : '#ffb45a', X, Y - 1, 6.6 + Math.sin(T * 5 + j) * 0.4);
        oval(cx, '#fffbe8', X - 1, Y - 2, 3);
        cx.strokeStyle = '#94a2d8';
        cx.lineWidth = 1.6;
        cx.beginPath();
        cx.ellipse(X, Y - 1, 9.4, 3.4, T * 1.4, 0, 7);
        cx.stroke();
        L(X, Y, 62);
      });
      for (const x of [80, 224, 368]) L(x, 72, 84);
    },
    warn: '200,190,255',
  },
  tv: {
    key: (h) => (h.st.h >= 0 ? 'h' : ''),
    paint(g, h) {
      const { H, st } = h,
        done = st.lit.length === 3;
      for (let i = 0; i < HW * HH; i++) {
        const x = (i % HW) * TS,
          y = Math.floor(i / HW) * TS,
          c = at(H, i),
          r = rnd(i, 17),
          mark = c === 'A' ? '90,220,255' : c === 'a' ? '255,90,184' : null;
        // Studioboden: dunkle LED-Fliesen mit farbigem Schimmer
        box(g, r < 0.5 ? '#23243a' : '#1f2034', x, y, TS, TS);
        box(
          g,
          `rgba(${done ? '150,255,200' : st.ch ? '255,90,184' : '90,220,255'},${0.05 + r * 0.09})`,
          x + 1,
          y + 1,
          14,
          14,
        );
        box(g, 'rgba(255,255,255,.06)', x, y, TS, 1);
        if (r > 0.93)
          line(g, 'rgba(10,10,18,.8)', 1.6, [x, y + 6], [x + 7, y + 10], [x + 16, y + 8]); // Kabel
        if (mark) {
          box(g, `rgba(${mark},.22)`, x + 1, y + 1, 14, 14);
          for (const [a, b] of [
            [1, 1],
            [11, 1],
            [1, 11],
            [11, 11],
          ])
            box(g, `rgba(${mark},.9)`, x + a, y + b, 4, 4);
        }
      }
      for (let i = 0; i < HW * HH; i++) {
        const x = (i % HW) * TS,
          y = Math.floor(i / HW) * TS,
          c = at(H, i);
        if (H.tile(c, st, i) !== '#') continue;
        if (c === 'A' || c === 'a') {
          // Wand aus Bildröhren
          const col = c === 'A' ? '90,220,255' : '255,90,184';
          box(g, '#0e0f18', x, y - 11, TS, 27);
          for (let n = 0; n < 2; n++) {
            box(g, '#34364e', x + 1, y - 10 + n * 13, 14, 12);
            box(g, `rgba(${col},.85)`, x + 3, y - 8 + n * 13, 10, 8);
            for (let k = 0; k < 3; k++)
              box(g, 'rgba(10,10,20,.4)', x + 3, y - 7 + n * 13 + k * 3, 10, 1);
            box(g, 'rgba(255,255,255,.55)', x + 4, y - 7 + n * 13, 3, 2);
          }
        } else {
          box(g, '#191a2a', x, y - 12, TS, 28);
          box(g, '#4a4c6a', x, y - 12, TS, 5);
          box(g, '#7476a0', x, y - 12, TS, 1.6);
          const k = rnd(i, 23);
          if (c === 'Z') {
            box(g, '#a82a3a', x + 1, y - 7, 14, 21);
            box(g, '#ffb0b8', x + 4, y + 1, 8, 2.4);
          } else if (k < 0.2) {
            // Scheinwerfer
            box(g, '#0e0f18', x + 3, y - 5, 10, 9);
            oval(g, '#fff2c8', x + 8, y - 0.5, 3.4);
          } else if (k > 0.72) {
            // Kunststoffpaneel
            for (let n = 0; n < 3; n++)
              box(g, `rgba(150,156,220,${0.16 + n * 0.06})`, x + 2 + n * 4, y - 4, 3, 17);
          }
        }
      }
    },
    live(h, L) {
      const { H, st } = h,
        T = game.tm,
        done = st.lit.length === 3,
        near = h.next && h.warn < 0.5;
      // kurz vor dem Umschalten reißt das Bild
      if (!done)
        for (let k = 0; k < (near ? 9 : 3); k++) {
          const y = ((k * 37 + T * (near ? 190 : 22)) % (HH * TS)) | 0;
          box(
            cx,
            `rgba(${k % 2 ? '255,90,184' : '90,220,255'},${near ? 0.3 : 0.08})`,
            0,
            y,
            HW * TS,
            near ? 3 : 1.4,
          );
        }
      if (st.h >= 0 && !done) {
        // was das Abbild festhält: ein ruhiges Fenster im flimmernden Saal
        const hx = (st.h % HW) * TS,
          hy = Math.floor(st.h / HW) * TS,
          a = Math.max(0, hx - 32),
          b = Math.max(0, hy - 32),
          w = Math.min(HW * TS, hx + 48) - a,
          t = Math.min(HH * TS, hy + 48) - b;
        box(cx, `rgba(${st.hc ? '255,90,184' : '90,220,255'},.13)`, a, b, w, t);
        cx.setLineDash([5, 3]);
        cx.lineDashOffset = -T * 9;
        cx.strokeStyle = `rgba(200,250,255,${0.8 + Math.sin(T * 5) * 0.2})`;
        cx.lineWidth = 1.6;
        cx.strokeRect(a + 1, b + 1, w - 2, t - 2);
        cx.setLineDash([]);
        const x = hx + 8,
          y = hy + 8;
        glowAt(x, y, 30, '122,240,255', 0.45);
        for (let k = 0; k < 7; k++)
          box(
            cx,
            'rgba(122,240,255,.62)',
            x - 5 + Math.sin(T * 13 + k * 2),
            y - 14 + k * 3.2,
            10,
            2.4,
          );
        oval(cx, 'rgba(200,250,255,.75)', x, y - 14, 5);
        L(x, y, 52);
      }
      for (let i = 0; i < HW * HH; i++) {
        const c = at(H, i);
        if (!'xyz'.includes(c)) continue;
        const x = (i % HW) * TS + 8,
          y = Math.floor(i / HW) * TS + 8,
          on = st.lit.includes(c);
        oval(cx, on ? '#7af0a0' : '#4a4c6a', x, y + 2, 7.6, 6);
        oval(cx, on ? '#eafff0' : '#23243a', x, y + 2, 4.6, 3.6);
        if (!on)
          for (let k = 0; k < 2; k++) {
            const q = (T * 0.8 + k * 0.5) % 1;
            cx.strokeStyle = `rgba(255,120,130,${1 - q})`;
            cx.lineWidth = 1.2;
            cx.beginPath();
            cx.ellipse(x, y + 2, 5 + q * 11, 4 + q * 8, 0, 0, 7);
            cx.stroke();
          }
        L(x, y, on ? 46 : 34);
      }
      // Kanalanzeige: welches Bild gerade läuft und wann es springt
      if (!done) {
        const p = h.next ? 1 : Math.min(1, (h.tm || 0) / H.beat),
          col = st.ch ? '255,90,184' : '90,220,255',
          X = HW * TS * 0.5;
        for (const x of [X - 110, X + 110]) {
          box(cx, '#0e0f18', x - 22, -14, 44, 10);
          box(cx, `rgba(${col},.95)`, x - 20, -12, 40 * (1 - p), 6);
          L(x, -4, 50);
        }
      }
      for (const [x, y] of [
        [60, 70],
        [170, 40],
        [280, 100],
        [390, 60],
      ])
        L(x, y, done ? 110 : 74);
    },
    warn: '240,240,255',
  },
  plant: {
    paint(g, h) {
      const { H, st } = h,
        all = st.lit.length === 3;
      for (let i = 0; i < HW * HH; i++) {
        const x = (i % HW) * TS,
          y = Math.floor(i / HW) * TS,
          c = at(H, i),
          r = rnd(i, 13),
          deep = c === '~' && !all;
        if (deep) {
          // Schacht mit Kabeln, tief unten glimmt die Turbine
          box(g, r < 0.5 ? '#0c1020' : '#0e1326', x, y, TS, TS);
          if (r > 0.8)
            line(g, 'rgba(90,120,180,.3)', 1.4, [x, y + 4], [x + 8, y + 9], [x + 16, y + 6]);
          if (r < 0.12) oval(g, 'rgba(255,140,60,.2)', x + 8, y + 8, 5, 3);
          const up = i >= HW ? at(H, i - HW) : '#';
          if (up !== '~') {
            box(g, '#39405e', x, y, TS, 7);
            box(g, 'rgba(0,0,0,.35)', x, y + 5, TS, 4);
          }
          continue;
        }
        // Schachbrettfliesen, Messingleisten am Rand der Inseln
        const b = (Math.floor(i / HW) + (i % HW)) % 2;
        box(g, c === '~' ? (b ? '#8c86a0' : '#77718c') : b ? '#6d7390' : '#5a607c', x, y, TS, TS);
        box(g, 'rgba(255,255,255,.12)', x, y, TS, 1);
        box(g, 'rgba(0,0,0,.25)', x, y + 15, TS, 1);
        if (!all && c !== '#') {
          const by = Math.floor(i / HW) % 3,
            bx = (i % HW) % 3;
          if (by === 0) box(g, '#c8a24a', x, y, TS, 1.6);
          if (by === 2) box(g, '#c8a24a', x, y + 14.4, TS, 1.6);
          if (bx === 0) box(g, '#c8a24a', x, y, 1.6, TS);
          if (bx === 2) box(g, '#c8a24a', x + 14.4, y, 1.6, TS);
        }
        if (c === '#' || (c === 'Z' && !all)) {
          box(g, '#2c3148', x, y - 12, TS, 28);
          box(g, '#4a5274', x, y - 12, TS, 6);
          box(g, '#7680a8', x, y - 12, TS, 1.6);
          if (c === 'Z') {
            box(g, '#8a6a2a', x + 1, y - 9, 14, 24);
            poly(
              g,
              '#ffe28a',
              [x + 9, y - 6],
              [x + 4, y + 4],
              [x + 8, y + 4],
              [x + 6, y + 12],
              [x + 12, y + 1],
              [x + 8, y + 1],
            );
          }
        }
      }
      // Fahrweg der Inseln: dünne Schienen im Schacht
      if (!all)
        H.rails.forEach((r, k) => {
          g.setLineDash([3, 4]);
          const mid = (b) => [((b % 9) * 3 + 1.5) * TS, (Math.floor(b / 9) * 3 + 1.5) * TS];
          line(g, `rgba(${ISLE[k]},.5)`, 1.4, ...r.map(mid), mid(r[0]));
          g.setLineDash([]);
        });
    },
    live(h, L) {
      const { H, st } = h,
        T = game.tm,
        all = st.lit.length === 3,
        q = Math.min(1, (T - (h.at || 0)) / 0.5),
        s = q * q * (3 - 2 * q);
      if (!all)
        H.rails.forEach((r, k) => {
          const b = r[st.p[k]],
            a = h.was?.p && h.was.lit.length < 3 ? r[h.was.p[k]] : b,
            X = ((a % 9) + ((b % 9) - (a % 9)) * s) * 3 * TS,
            Y = (Math.floor(a / 9) + (Math.floor(b / 9) - Math.floor(a / 9)) * s) * 3 * TS,
            on = st.on[k];
          // eine Scheibe aus Licht: gläsern, heller Rand, darunter der Strahl
          glowAt(X + 24, Y + 24, 52, ISLE[k], 0.5);
          box(cx, `rgba(${ISLE[k]},.38)`, X, Y, 48, 48);
          for (let n = 0; n < 9; n++)
            box(
              cx,
              `rgba(255,255,255,${0.1 + 0.08 * Math.sin(T * 3 + n)})`,
              X + (n % 3) * 16 + 1,
              Y + Math.floor(n / 3) * 16 + 1,
              14,
              14,
            );
          cx.strokeStyle = `rgba(${ISLE[k]},1)`;
          cx.lineWidth = 2;
          cx.strokeRect(X + 1, Y + 1, 46, 46);
          if (!on) {
            box(cx, 'rgba(12,16,32,.7)', X + 17, Y + 17, 14, 14);
            box(cx, '#ffe680', X + 20, Y + 20, 3, 8);
            box(cx, '#ffe680', X + 25, Y + 20, 3, 8);
          } else {
            // Pfeil: wohin sie als Nächstes fährt
            const n = r[(st.p[k] + 1) % r.length],
              dx = (n % 9) - (b % 9),
              dy = Math.floor(n / 9) - Math.floor(b / 9),
              u = 24 + 13 + Math.sin(T * 5) * 2;
            const ax = X + 24 + dx * (u - 14),
              ay = Y + 24 + dy * (u - 14);
            poly(
              cx,
              'rgba(255,255,255,.85)',
              [ax + dx * 7, ay + dy * 7],
              [ax + dy * 5 - dx * 2, ay + dx * 5 - dy * 2],
              [ax - dy * 5 - dx * 2, ay - dx * 5 - dy * 2],
            );
          }
          L(X + 24, Y + 24, 64);
        });
      for (let i = 0; i < HW * HH; i++) {
        const c = at(H, i),
          x = (i % HW) * TS + 8,
          y = Math.floor(i / HW) * TS + 8,
          k = 'ST'.indexOf(c);
        if (k >= 0) {
          oval(cx, 'rgba(0,0,0,.4)', x, y + 7, 9, 3);
          box(cx, '#2c3148', x - 6, y - 8, 12, 16);
          box(cx, `rgb(${ISLE[k]})`, x - 6, y - 8, 12, 2.4);
          const up = st.on[k] ? -1 : 1;
          line(cx, '#c8ccd8', 2.4, [x, y], [x, y + up * 7]);
          oval(cx, `rgb(${ISLE[k]})`, x, y + up * 7, 3);
          L(x, y - 2, 34);
        }
        if ('xyz'.includes(c)) {
          const on = st.lit.includes(c);
          oval(cx, 'rgba(0,0,0,.4)', x, y + 7, 8, 3);
          box(cx, '#3a2c22', x - 6, y - 10, 12, 18);
          if (!on) {
            box(cx, '#e8ecf4', x - 2.6, y - 7, 5.2, 11);
            box(cx, '#c8a24a', x - 3.4, y - 8, 6.8, 2.4);
            box(cx, '#c8a24a', x - 3.4, y + 3, 6.8, 2.4);
            box(cx, `rgba(255,120,60,${0.5 + Math.sin(T * 8 + i) * 0.4})`, x - 0.8, y - 5, 1.6, 7);
          } else box(cx, '#5fe08a', x - 2, y - 4, 4, 4);
          L(x, y - 2, on ? 30 : 38);
        }
      }
      // Generatoren an der Rückwand: Räder und Lichtbögen
      for (const X of [150, 300]) {
        const y = -8;
        oval(cx, '#1c2138', X, y, 22, 14);
        for (let n = 0; n < 6; n++) {
          const a = (all ? 0 : T * 5) + n * 1.047;
          line(cx, '#8a94b8', 2, [X, y], [X + Math.cos(a) * 19, y + Math.sin(a) * 12]);
        }
        oval(cx, '#c8a24a', X, y, 5, 3.6);
        if (!all && Math.sin(T * 9 + X) > 0.55)
          line(
            cx,
            'rgba(170,236,255,.95)',
            1.4,
            [X - 18, y],
            [X - 6 + Math.random() * 6, y - 14],
            [X + 8, y - 8 - Math.random() * 6],
            [X + 19, y],
          );
        L(X, 4, 70);
      }
      if (all) for (const X of [80, 220, 360]) L(X, 70, 120);
    },
    warn: '200,240,255',
  },
  mine: {
    paint(g, h) {
      const { H, st } = h,
        put = [];
      for (let i = 0; i < HW * HH; i++) {
        const x = (i % HW) * TS,
          y = Math.floor(i / HW) * TS,
          c = at(H, i),
          t = H.tile(c, st, i),
          r = rnd(i, 7),
          k = 'ABCabc'.indexOf(c);
        // Stahlplatten mit Nieten, Öl und Rost
        box(g, r < 0.5 ? '#4d4a4c' : '#474447', x, y, TS, TS);
        box(g, 'rgba(255,255,255,.07)', x, y, TS, 1);
        box(g, 'rgba(0,0,0,.35)', x, y + 15, TS, 1);
        box(g, 'rgba(0,0,0,.35)', x + 15, y, 1, TS);
        for (const [a, b] of [
          [2, 2],
          [12, 2],
          [2, 12],
          [12, 12],
        ])
          box(g, 'rgba(190,190,200,.22)', x + a, y + b, 1.4, 1.4);
        if (r > 0.84) oval(g, 'rgba(20,14,12,.45)', x + 8, y + 8, 6, 3.6);
        if (r < 0.1) oval(g, 'rgba(160,84,40,.28)', x + 7, y + 9, 6, 4);
        if (k >= 0) {
          // Schacht der Presse: Farbrand und Warnstreifen
          box(g, '#2c2a2e', x, y, TS, TS);
          for (let n = 0; n < 3; n++)
            poly(
              g,
              'rgba(255,194,58,.3)',
              [x + n * 6, y + 16],
              [x + n * 6 + 3, y + 16],
              [x + n * 6 + 9, y],
              [x + n * 6 + 6, y],
            );
          box(g, `rgba(${PRESS[k % 3]},.75)`, x, y, TS, 1.6);
          box(g, `rgba(${PRESS[k % 3]},.75)`, x, y + 14.4, TS, 1.6);
        }
        if (t === '#') put.push([x, y, c, k, i]);
      }
      for (const [x, y, c, k, i] of put) {
        if ('PQRxyz'.includes(c)) continue;
        if (k >= 0) {
          // Presse unten: Stempel aus Stahl an einem Kolben
          box(g, 'rgba(0,0,0,.45)', x - 1, y + 12, 18, 5);
          box(g, '#8e9098', x + 5, y - 30, 6, 22);
          box(g, '#d8dae0', x + 5.6, y - 30, 1.6, 22);
          box(g, '#5c5e66', x, y - 10, TS, 25);
          box(g, '#9fa2ac', x, y - 10, TS, 5);
          box(g, `rgba(${PRESS[k % 3]},.95)`, x + 1, y - 4, 14, 6);
          box(g, 'rgba(0,0,0,.4)', x + 1, y + 4, 14, 1);
          box(g, 'rgba(0,0,0,.4)', x + 1, y + 9, 14, 1);
          if (st.lk[k % 3] !== '') {
            box(g, '#ffe28a', x + 4, y - 3, 8, 4);
            box(g, '#3a2a10', x + 7, y - 2.4, 2, 2.8);
          }
          continue;
        }
        box(g, '#2e2623', x, y - 12, TS, 28);
        box(g, '#6e5a50', x, y - 12, TS, 6);
        box(g, '#8c766a', x, y - 12, TS, 1.6);
        for (let b = 0; b < 3; b++)
          box(g, 'rgba(150,96,70,.35)', x + (b % 2 ? 1 : 6), y - 4 + b * 6, 8, 4);
        if (c === 'Z') {
          box(g, '#50525a', x + 1, y - 10, 14, 25);
          for (let b = 0; b < 4; b++)
            box(g, b % 2 ? '#1c1a1c' : '#ffc23a', x + 1, y - 8 + b * 6, 14, 3);
        } else if (rnd(i, 21) < 0.22) {
          // Rohr mit Schelle an der Wand
          box(g, '#a8623a', x + 6, y - 6, 4, 21);
          box(g, '#e09a68', x + 6.6, y - 6, 1.2, 21);
          box(g, '#4a3428', x + 5, y + 2, 6, 2.4);
        }
      }
    },
    live(h, L) {
      const { H, st } = h,
        T = game.tm,
        run = st.lit.length < 3;
      for (let i = 0; i < HW * HH; i++) {
        const c = at(H, i),
          x = (i % HW) * TS + 8,
          y = Math.floor(i / HW) * TS + 8,
          k = 'ABCabc'.indexOf(c),
          w = 'PQR'.indexOf(c);
        if (k >= 0 && H.tile(c, st, i) === '.') {
          // Presse oben: der Stempel hängt über dem Schacht, sein Schatten wartet
          oval(cx, `rgba(0,0,0,${0.22 + (h.next ? 0.2 : 0)})`, x, y + 2, 8, 5);
          const d = h.next && h.list?.some(([j]) => j === i) ? Math.sin(T * 40) * 1.2 : 0;
          cx.globalAlpha = 0.5;
          box(cx, '#5c5e66', x - 8 + d, y - 46, 16, 10);
          box(cx, `rgb(${PRESS[k % 3]})`, x - 8 + d, y - 38, 16, 3);
          cx.globalAlpha = 1;
        }
        if (w >= 0) {
          const locked = st.lk[w] !== '',
            col = `rgb(${PRESS[w]})`,
            a = locked ? 0.4 : T * 1.4;
          oval(cx, 'rgba(0,0,0,.4)', x, y + 7, 9, 3);
          box(cx, '#3a3638', x - 3, y - 2, 6, 10);
          cx.strokeStyle = '#1c1a1c';
          cx.lineWidth = 4;
          cx.beginPath();
          cx.arc(x, y - 5, 7, 0, 7);
          cx.stroke();
          cx.strokeStyle = col;
          cx.lineWidth = 2.4;
          cx.stroke();
          for (let n = 0; n < 3; n++)
            line(
              cx,
              col,
              1.8,
              [x, y - 5],
              [x + Math.cos(a + n * 2.09) * 7, y - 5 + Math.sin(a + n * 2.09) * 7],
            );
          oval(cx, locked ? '#ffe28a' : '#6a6670', x, y - 5, 2.6);
          if (locked) glowAt(x, y - 5, 26, '255,226,138', 0.5);
          L(x, y - 4, locked ? 48 : 34);
        }
        if ('xyz'.includes(c)) {
          const on = st.lit.includes(c),
            a = Math.PI * (on ? 1.8 + Math.sin(T * 6) * 0.04 : 1.15);
          oval(cx, 'rgba(0,0,0,.4)', x, y + 7, 9, 3);
          box(cx, '#a8623a', x - 3, y - 2, 6, 10);
          oval(cx, '#3a302a', x, y - 6, 9);
          oval(cx, '#f0e8d8', x, y - 6, 7.2);
          oval(cx, on ? 'rgba(90,220,120,.55)' : 'rgba(240,80,50,.3)', x, y - 6, 7.2);
          line(cx, '#2a1c18', 1.5, [x, y - 6], [x + Math.cos(a) * 6, y - 6 + Math.sin(a) * 6]);
          if (on)
            for (let n = 0; n < 3; n++)
              oval(
                cx,
                `rgba(240,244,250,${0.5 - ((T + n / 3) % 1) * 0.5})`,
                x + Math.sin(T * 3 + n) * 3,
                y - 14 - ((T + n / 3) % 1) * 18,
                3 + ((T + n / 3) % 1) * 4,
              );
          L(x, y - 6, on ? 58 : 34);
        }
      }
      // Glut hinter den Gittern oben, im Takt der Maschine
      const beat = run ? 0.55 + 0.45 * Math.max(0, 1 - (h.tm || 0) * 1.6) : 0.4;
      for (const x of [56, 170, 284, 400]) {
        glowAt(x, -6, 60, '255,110,40', beat * 0.5);
        L(x, 10, 78 * beat + 20);
      }
      for (let k = 0; k < 20; k++)
        box(
          cx,
          `rgba(255,${150 + (k % 4) * 25},80,${0.35 + (k % 3) * 0.2})`,
          (k * 91 + Math.sin(T + k) * 14) % (HW * TS),
          HH * TS - ((k * 43 + T * (12 + (k % 5) * 5)) % (HH * TS)),
          1.4,
          1.4,
        );
    },
    warn: '255,226,140',
  },
  mammoth: {
    paint(g, h) {
      const { H, st } = h;
      for (let i = 0; i < HW * HH; i++) {
        const x = (i % HW) * TS,
          y = Math.floor(i / HW) * TS,
          c = at(H, i),
          t = H.tile(c, st, i),
          r = rnd(i, 3);
        // Boden: blankes Eis mit Rissen und verwehtem Schnee
        box(g, r < 0.5 ? '#9cc4dc' : '#94bcd6', x, y, TS, TS);
        box(g, 'rgba(235,248,255,.5)', x + r * 6, y + 3 + r * 5, 7, 1);
        if (r > 0.72)
          line(g, 'rgba(60,110,150,.35)', 0.8, [x + 2, y + 12], [x + 7, y + 7], [x + 14, y + 9]);
        if (r < 0.16) oval(g, 'rgba(244,250,255,.75)', x + 8, y + 9, 8, 3.4);
        const o = owner(c);
        if (o && t === '.' && '1234'.includes(c)) {
          // dünnes Eis: getönt, voller Sprünge
          box(g, `rgba(${ICE_TINT[o]},.2)`, x, y, TS, TS);
          line(g, `rgba(${ICE_TINT[o]},.75)`, 0.9, [x + 1, y + 4], [x + 6, y + 8], [x + 4, y + 14]);
          line(
            g,
            `rgba(${ICE_TINT[o]},.6)`,
            0.9,
            [x + 6, y + 8],
            [x + 12, y + 6],
            [x + 15, y + 11],
          );
        }
        if (t === '~') {
          box(g, '#123a5c', x, y, TS, TS);
          box(g, '#1b4e76', x, y, TS, 3);
          if (r > 0.5)
            poly(g, '#a8d0e4', [x + 3, y + 7], [x + 10, y + 5], [x + 12, y + 10], [x + 5, y + 12]);
        }
      }
      // Aufragendes, von hinten nach vorn
      for (let i = 0; i < HW * HH; i++) {
        const x = (i % HW) * TS,
          y = Math.floor(i / HW) * TS,
          c = at(H, i);
        if (H.tile(c, st, i) !== '#') continue;
        const o = owner(c),
          k = rnd(i, 9);
        if (c === '#') {
          poly(
            g,
            '#4d6f8a',
            [x - 1, y + 16],
            [x + 1, y - 8 - k * 7],
            [x + 8, y - 13 - k * 8],
            [x + 15, y - 6],
            [x + 17, y + 16],
          );
          poly(
            g,
            '#7fa8c4',
            [x - 1, y + 16],
            [x + 1, y - 8 - k * 7],
            [x + 8, y - 13 - k * 8],
            [x + 7, y + 16],
          );
          poly(g, '#d8eefa', [x + 1, y - 8 - k * 7], [x + 8, y - 13 - k * 8], [x + 6, y - 4]);
        } else if (o || c === 'D' || c === 'W') {
          const tint = o ? ICE_TINT[o] : c === 'D' ? '255,225,140' : '190,225,245';
          box(g, 'rgba(20,50,80,.35)', x, y + 12, TS, 4);
          box(g, 'rgba(150,205,235,.92)', x, y - 9, TS, 24);
          box(g, `rgba(${tint},${c === 'W' ? 0.15 : 0.38})`, x, y - 9, TS, 24);
          box(g, 'rgba(245,252,255,.9)', x, y - 9, TS, 2.4);
          line(g, 'rgba(255,255,255,.75)', 1, [x + 3, y + 10], [x + 6, y - 2]);
          line(g, `rgba(${tint},.95)`, 1.1, [x + 11, y + 12], [x + 9, y + 3], [x + 13, y - 5]);
          if (c === 'W') {
            // ein Wolf im Eis, die Augen offen
            poly(
              g,
              'rgba(40,56,76,.75)',
              [x + 2, y + 12],
              [x + 3, y + 2],
              [x + 5, y - 3],
              [x + 8, y + 1],
              [x + 11, y - 3],
              [x + 13, y + 2],
              [x + 14, y + 12],
            );
            box(g, '#ffe9a0', x + 5, y + 3, 1.6, 1.4);
            box(g, '#ffe9a0', x + 9.4, y + 3, 1.6, 1.4);
          }
        }
      }
    },
    live(h, L) {
      const { H, st } = h,
        T = game.tm;
      for (let i = 0; i < HW * HH; i++) {
        const c = at(H, i);
        if (!'abcd'.includes(c)) continue;
        const x = (i % HW) * TS + 8,
          y = Math.floor(i / HW) * TS + 8,
          on = st.lit.includes(c);
        oval(cx, 'rgba(20,40,60,.4)', x, y + 7, 9, 3);
        box(cx, '#3a3f4a', x - 3, y - 1, 6, 8);
        oval(cx, '#5c6472', x, y - 1, 8.5, 4);
        oval(cx, '#2a2e38', x, y - 2, 6.6, 2.7);
        // Farbring: welche Wand und welches Eis zu ihr gehören
        cx.strokeStyle = `rgba(${ICE_TINT[c]},${on ? 1 : 0.65 + Math.sin(T * 3 + i) * 0.25})`;
        cx.lineWidth = 1.6;
        cx.beginPath();
        cx.ellipse(x, y - 1, 8.5, 4, 0, 0, 7);
        cx.stroke();
        if (!on) continue;
        glowAt(x, y - 6, 40, ICE_TINT[c], 0.5);
        fireTongue(x, y - 2, 1.1, `rgb(${ICE_TINT[c]})`);
        L(x, y - 4, 74);
      }
      // Atem der Höhle: feiner Schneestaub
      for (let k = 0; k < 26; k++) {
        const x = (k * 71 + T * (6 + (k % 4) * 3)) % (HW * TS),
          y = (k * 37 + Math.sin(T * 0.7 + k) * 9 + T * 5) % (HH * TS);
        box(cx, `rgba(240,250,255,${0.35 + (k % 3) * 0.15})`, x, y, 1.4, 1.4);
      }
    },
    warn: '255,240,200',
  },
  labyr: {
    paint(g, h) {
      const { H, st } = h,
        noon = st.lit.length === 3,
        [dx, dy] = noon ? [0, 0] : SHADE[st.sun];
      for (let i = 0; i < HW * HH; i++) {
        const x = (i % HW) * TS,
          y = Math.floor(i / HW) * TS,
          c = at(H, i),
          t = H.tile(c, st, i),
          r = rnd(i, 5);
        // Marmorplatten, dazwischen Bänder aus Bronze
        box(g, r < 0.5 ? '#d8cbae' : '#cfc1a2', x, y, TS, TS);
        box(g, 'rgba(120,96,56,.35)', x, y + 15, TS, 1);
        box(g, 'rgba(120,96,56,.35)', x + 15, y, 1, TS);
        if (r > 0.8)
          line(g, 'rgba(120,96,60,.4)', 0.8, [x + 2, y + 3], [x + 7, y + 8], [x + 6, y + 13]);
        if (t === '~') {
          box(g, '#1c140c', x, y, TS, TS);
          if (y === 0 || H.tile(at(H, i - HW), st, i - HW) !== '~') box(g, '#6a5636', x, y, TS, 5);
        }
        if ('0123'.includes(c)) {
          const o = SUN[c];
          if (t === '~') {
            // Umriss der Brücke, damit man sieht, welche Sonne sie trägt
            box(g, `rgba(${o},.16)`, x + 1, y + 1, 14, 14);
            line(g, `rgba(${o},.6)`, 1, [x + 1, y + 1], [x + 15, y + 1]);
            line(g, `rgba(${o},.6)`, 1, [x + 1, y + 15], [x + 15, y + 15]);
          } else {
            box(g, `rgba(${o},.75)`, x, y + 1, TS, 14);
            box(g, 'rgba(255,255,255,.5)', x, y + 2, TS, 2);
            line(g, 'rgba(255,255,255,.55)', 1, [x + 4, y + 13], [x + 11, y + 4]);
          }
        }
        if ('ABCD'.includes(c) && t === '.') {
          // Die Schwelle der offenen Wand bleibt in ihrer Farbe
          box(g, `rgba(${SUN['ABCD'.indexOf(c)]},.45)`, x + 1, y + 1, 14, 14);
        }
      }
      // Schatten der Wände, lang und in einer Richtung
      for (let i = 0; i < HW * HH; i++) {
        if (H.tile(at(H, i), st, i) !== '#' || noon) continue;
        const x = (i % HW) * TS,
          y = Math.floor(i / HW) * TS;
        poly(
          g,
          'rgba(46,30,52,.22)',
          [x, y + TS],
          [x, y],
          [x + TS, y],
          [x + TS + dx, y + dy],
          [x + TS + dx, y + TS + dy],
          [x + dx, y + TS + dy],
        );
      }
      // Wände von hinten nach vorn
      for (let i = 0; i < HW * HH; i++) {
        const x = (i % HW) * TS,
          y = Math.floor(i / HW) * TS,
          c = at(H, i);
        if (H.tile(c, st, i) !== '#' || c === 'S' || c === 'R') continue;
        const k = 'ABCD'.indexOf(c);
        if (k >= 0) {
          box(g, '#7a5a2a', x, y - 10, TS, 26);
          box(g, '#b98a3e', x + 1, y - 10, 14, 24);
          box(g, `rgba(${SUN[k]},.8)`, x + 3, y - 6, 10, 15);
          box(g, 'rgba(60,40,16,.55)', x + 7.4, y - 10, 1.2, 24);
          box(g, '#f0cf86', x, y - 11, TS, 2.4);
        } else {
          box(g, '#8c7a56', x, y - 12, TS, 28);
          box(g, '#c8b68c', x, y - 12, TS, 7);
          box(g, '#e8dab6', x, y - 12, TS, 2);
          box(g, 'rgba(60,44,24,.35)', x, y + 2, TS, 1);
          box(g, 'rgba(60,44,24,.35)', x + (i % 2 ? 4 : 11), y - 5, 1, 7);
          if (c === 'Z') {
            box(g, '#a8742e', x + 1, y - 10, 14, 25);
            oval(g, '#ffe09a', x + 8, y + 2, 4, 4);
          }
        }
      }
    },
    live(h, L) {
      const { H, st } = h,
        T = game.tm,
        noon = st.lit.length === 3,
        tint = noon ? '255,246,214' : SUN[st.sun],
        W = HW * TS,
        Z = HH * TS;
      // Die Sonne selbst: breites Licht aus ihrer Richtung über dem ganzen Saal
      const [ax, ay, bx, by] = noon
        ? [W / 2, 0, W / 2, Z]
        : [
            [0, Z / 2, W, Z / 2],
            [W / 2, 0, W / 2, Z],
            [W, Z / 2, 0, Z / 2],
            [W / 2, Z, W / 2, 0],
          ][st.sun];
      const g = cx.createLinearGradient(ax, ay, bx, by);
      g.addColorStop(0, `rgba(${tint},${noon ? 0.22 : 0.34})`);
      g.addColorStop(1, `rgba(${tint},.04)`);
      cx.fillStyle = g;
      cx.fillRect(0, 0, W, Z);
      for (let i = 0; i < HW * HH; i++) {
        const c = at(H, i),
          x = (i % HW) * TS + 8,
          y = Math.floor(i / HW) * TS + 8;
        if ('SR'.includes(c)) {
          // Sonnenuhr: vier Farben, der Zeiger steht auf der Sonne von jetzt, der Pfeil zeigt die Drehung
          oval(cx, 'rgba(40,26,16,.4)', x, y + 7, 9, 3);
          box(cx, '#9a865e', x - 4, y - 2, 8, 9);
          oval(cx, '#efe3c4', x, y - 4, 9.4, 6.4);
          for (let k = 0; k < 4; k++) {
            const a = Math.PI + k * 1.5708;
            oval(cx, `rgb(${SUN[k]})`, x + Math.cos(a) * 6.2, y - 4 + Math.sin(a) * 3.9, 2.1, 1.7);
          }
          const a = Math.PI + st.sun * 1.5708;
          line(cx, '#3a2614', 1.6, [x, y - 4], [x + Math.cos(a) * 5, y - 4 + Math.sin(a) * 3.2]);
          line(cx, '#3a2614', 1.6, [x, y - 4], [x, y - 12]);
          const d = c === 'S' ? 1 : -1,
            u = Math.sin(T * 3) * 1.4;
          poly(
            cx,
            '#fff2c0',
            [x + d * (9 + u), y - 15],
            [x + d * (4 + u), y - 18],
            [x + d * (4 + u), y - 12],
          );
          box(cx, '#fff2c0', x - 4 + d * u, y - 16, 8, 2);
          L(x, y - 4, 40);
        }
        if ('xyz'.includes(c)) {
          const on = st.lit.includes(c);
          oval(cx, on ? '#ffe08a' : '#a8946a', x, y, 7.4, 6.4);
          oval(cx, on ? '#fff6d8' : '#6e5c3a', x, y, 4, 3.4);
          for (let k = 0; k < 8; k++) {
            const a = k * 0.785 + (on ? T * 0.6 : 0);
            line(
              cx,
              on ? '#ffd35a' : '#7e6a44',
              1.3,
              [x + Math.cos(a) * 4.6, y + Math.sin(a) * 4],
              [x + Math.cos(a) * 7, y + Math.sin(a) * 6],
            );
          }
          if (on) glowAt(x, y, 34, '255,224,130', 0.5);
          L(x, y, on ? 60 : 30);
        }
      }
      // Staub im Licht zieht mit der Sonne
      for (let k = 0; k < 30; k++) {
        const s = noon ? [0, 6] : [SHADE[st.sun][0] * 0.35, SHADE[st.sun][1] * 0.35 + 1],
          x = (((k * 83 + T * s[0]) % W) + W) % W,
          y = (((k * 41 + T * s[1] + Math.sin(T + k) * 3) % Z) + Z) % Z;
        box(cx, `rgba(255,244,206,${0.3 + (k % 3) * 0.15})`, x, y, 1.3, 1.3);
      }
      for (const [x, y] of [
        [70, 60],
        [220, 70],
        [370, 60],
      ])
        L(x, y, noon ? 130 : 96);
    },
    warn: '255,226,140',
  },
};

let sheet = null,
  key = '';
/** Zeichnet die Halle auf den Boden, bevor Figuren kommen. */
export function hallFx(lights) {
  const h = game.hall;
  if (!h || h.w !== game.world || !DRAW[h.id]) return;
  const D = DRAW[h.id],
    [rx, ry] = h.H.k.split(',').map(Number),
    X = (rx * RW + 1) * TS,
    Y = (ry * RH + 1) * TS,
    k = h.id + JSON.stringify(h.st) + (D.key?.(h) || '');
  if (k !== key) {
    key = k;
    sheet ||= document.createElement('canvas');
    sheet.width = HW * TS * 2;
    sheet.height = (HH * TS + 32) * 2;
    const g = sheet.getContext('2d');
    g.setTransform(2, 0, 0, 2, 0, 64);
    D.paint(g, h);
  }
  cx.drawImage(sheet, X, Y - 32, HW * TS, HH * TS + 32);
  cx.save();
  cx.translate(X, Y);
  D.live?.(h, (x, y, r) => lights.push([X + x, Y + y, r]));
  if (h.next && !h.H.rails) {
    // gleich ändert sich hier etwas
    const a = 0.25 + 0.3 * Math.abs(Math.sin(game.tm * 12));
    for (const [i, t] of h.list)
      box(
        cx,
        t === '.' ? `rgba(${D.warn},${a * 0.7})` : `rgba(255,80,60,${a})`,
        (i % HW) * TS,
        Math.floor(i / HW) * TS,
        TS,
        TS,
      );
  }
  cx.restore();
}
