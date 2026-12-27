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

const DRAW = {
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
  if (h.next) {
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
