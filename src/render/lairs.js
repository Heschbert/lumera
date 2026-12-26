/**
 * Kulissen der Bossräume: Was der Text nach dem Kampf beschreibt, steht hier auch im Raum – Krohs Lager, die
 * Orakelflamme, der Rumpf des Flaggschiffs, der Hochofen, Eddas Schaltpult, Svens Bildschirmwand, der Reaktor.
 * Festes ist je Raum einmal vorgezeichnet (`sheet`), Lebendiges folgt den Flaggen der Geschichte. Reine Zeichnung:
 * Alles steht an der Nordwand oder liegt flach am Boden, im Kampf ist nichts davon im Weg.
 * Koordinaten: Pixel ab der linken oberen Ecke des Raums (240 × 176, Wände 16).
 */
import { RH, RW, TS } from '../core/config.js';
import { rng } from '../core/rng.js';
import { game } from '../core/state.js';
import { sheet } from './sheet.js';
import { cx } from './view.js';

const W = RW * TS,
  H = RH * TS,
  MID = W / 2;

const box = (g, c, x, y, w, h) => ((g.fillStyle = c), g.fillRect(x, y, w, h));
const oval = (g, c, x, y, a, b = a) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, 7);
  g.fill();
};
const ring = (g, c, lw, x, y, a, b = a, from = 0, to = 7) => {
  g.strokeStyle = c;
  g.lineWidth = lw;
  g.beginPath();
  g.ellipse(x, y, a, b, 0, from, to);
  g.stroke();
};
const line = (g, c, lw, ...p) => {
  g.strokeStyle = c;
  g.lineWidth = lw;
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};
const poly = (g, c, ...p) => {
  g.fillStyle = c;
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.fill();
};
/** Weicher Schein, live gezeichnet. */
const glow = (c, x, y, r) => {
  const g = cx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, c);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  cx.fillStyle = g;
  cx.fillRect(x - r, y - r, r * 2, r * 2);
};

/** Zahnrad mit `n` Zähnen, um `a` gedreht. */
function cog(g, x, y, r, a, n = 10, c = '#6a5a4a') {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  for (let k = 0; k < n; k++) {
    g.rotate((Math.PI * 2) / n);
    box(g, c, -r * 0.16, -r * 1.16, r * 0.32, r * 0.4);
  }
  oval(g, c, 0, 0, r);
  oval(g, 'rgba(0,0,0,.28)', 0, 0, r * 0.72);
  for (let k = 0; k < 4; k++) {
    g.rotate(Math.PI / 2);
    box(g, c, -r * 0.1, -r * 0.8, r * 0.2, r * 0.8);
  }
  oval(g, '#2a2420', 0, 0, r * 0.2);
  g.restore();
}

/** Junge Frau auf Svens Foto (14 × 11), `k` Anteil der Bildpunkte, die noch stehen. */
function photo(x, y, k, seed) {
  const P = [
    ['#5a88a8', 0, 0, 14, 11],
    ['#6a4024', 4, 1, 6, 8],
    ['#6a4024', 3, 3, 8, 6],
    ['#f0c4a0', 5, 3, 4, 5],
    ['#2a1a14', 5.5, 4.4, 0.9, 0.9],
    ['#2a1a14', 7.7, 4.4, 0.9, 0.9],
    ['#b8504a', 6, 6.3, 2, 0.8],
    ['#d8a040', 3.5, 9, 7, 2],
  ];
  for (const [c, a, b, w, h] of P) box(cx, c, x + a, y + b, w, h);
  if (k >= 1) return;
  // fehlende Bildpunkte in Blöcken
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 7; i++) {
      const v = Math.abs(Math.sin(i * 12.9 + j * 78.2 + seed) * 43758.5) % 1;
      if (v > k)
        box(
          cx,
          v > 0.94 ? '#ff40c0' : '#0c0e14',
          x + i * 2,
          y + j * 1.84,
          2,
          Math.min(1.9, 11 - j * 1.84),
        );
    }
}

/** Svens Bildschirme: [x, y, Breite, Höhe], versetzt gestapelt wie ein Wall. */
const SCREENS = [];
for (let r = 0; r < 2; r++)
  for (let i = 0; i < 9; i++) SCREENS.push([32 + i * 19.6 + (r ? 5 : 0), 3 + r * 15.5]);
/** Der letzte Bildschirm, auf dem seine Schwester lächelt. */
const LAST = 14;

/** Fenster zur Stadt über Eddas Pult: Lichter, die nacheinander ausgehen. */
const CITY = [];
{
  const r = rng(77);
  for (let k = 0; k < 46; k++) {
    const left = k % 2;
    CITY.push([(left ? 28 : 172) + r() * 38, 6 + r() * 14, r()]);
  }
}

const LAIRS = {
  // ---------- Bärenhöhle: Krohs Lager ----------
  mammoth: {
    paint(g, r) {
      // Erdboden statt Platten
      box(g, '#4c3a2b', 16, 16, W - 32, H - 32);
      for (let k = 0; k < 90; k++) {
        const v = r();
        oval(
          g,
          v < 0.5 ? 'rgba(30,20,14,.09)' : 'rgba(140,110,80,.07)',
          22 + r() * 196,
          22 + r() * 134,
          8 + r() * 22,
          4 + r() * 9,
        );
      }
      for (let k = 0; k < 70; k++)
        box(g, r() < 0.5 ? '#3c2d20' : '#665040', 24 + r() * 192, 24 + r() * 130, 1 + r() * 1.6, 1);
      // Felsbuckel ringsum statt gerader Wand
      const rock = (x, y, a, h) => {
        oval(g, 'rgba(0,0,0,.28)', x, y + h * 0.4, a * 1.05, h);
        oval(g, '#2a2019', x, y, a, h);
        oval(g, '#3a2d23', x - a * 0.12, y - h * 0.2, a * 0.78, h * 0.68);
        oval(g, '#4b3b2e', x - a * 0.25, y - h * 0.42, a * 0.4, h * 0.3);
      };
      for (let x = 16; x < W - 8; x += 11 + r() * 5) {
        rock(x, 15 + r() * 3, 8 + r() * 5, 5 + r() * 5);
        if (x < 100 || x > 134) rock(x, H - 13, 8 + r() * 4, 4 + r() * 4);
      }
      for (let y = 24; y < H - 20; y += 10 + r() * 5) {
        rock(15, y, 4 + r() * 5, 7 + r() * 4);
        if (y < 76 || y > 104) rock(W - 15, y, 4 + r() * 5, 7 + r() * 4);
      }
      // Krallenspuren
      for (const [x, y] of [
        [58, 112],
        [176, 122],
      ])
        for (let k = 0; k < 4; k++)
          line(g, 'rgba(16,10,8,.6)', 1.2, [x + k * 5, y], [x - 6 + k * 5, y + 17]);
      // Lager aus Fellen und Ästen, daneben ein kleines, leeres
      oval(g, 'rgba(0,0,0,.35)', 84, 37, 23, 6);
      oval(g, '#6a4a30', 84, 34, 22, 7);
      oval(g, '#8a6844', 82, 32, 17, 5);
      for (let k = 0; k < 9; k++)
        line(g, '#a88858', 0.8, [68 + k * 4, 31 + (k % 3)], [70 + k * 4, 35]);
      oval(g, 'rgba(0,0,0,.3)', 118, 37, 11, 4);
      oval(g, '#7a5a3a', 118, 35, 10, 4);
      oval(g, '#b0946a', 118, 34, 7, 2.6);
      // Kinderspeer am kleinen Lager
      line(g, '#8a6a40', 1.4, [131, 38], [137, 18]);
      poly(g, '#c8ccd4', [135.4, 19], [138.4, 12], [139.4, 20]);
      // Knochenhaufen und Schädel
      for (const [x, y] of [
        [186, 33],
        [40, 146],
        [178, 152],
      ]) {
        oval(g, 'rgba(0,0,0,.3)', x, y + 3, 15, 4);
        for (let k = 0; k < 7; k++) {
          const a = r() * 3,
            u = x - 11 + r() * 22,
            v = y - 3 + r() * 6;
          line(g, '#d8ceb8', 1.7, [u, v], [u + Math.cos(a) * 8, v + Math.sin(a) * 4]);
        }
        oval(g, '#e6dcc6', x, y - 4, 5, 4.2);
        box(g, '#e6dcc6', x - 2.6, y - 2, 5.2, 3.4);
        oval(g, '#2a1f18', x - 2, y - 4, 1.3);
        oval(g, '#2a1f18', x + 2, y - 4, 1.3);
      }
    },
    live(st) {
      // Der Pelz ist zu grauem Staub zerfallen
      if (!st.after) return;
      oval(cx, 'rgba(120,120,130,.5)', 138, 66, 34, 12);
      oval(cx, 'rgba(150,150,160,.45)', 134, 64, 22, 8);
      for (let k = 0; k < 7; k++) {
        const p = (game.tm * 0.18 + k / 7) % 1;
        box(
          cx,
          `rgba(170,170,180,${0.5 * (1 - p)})`,
          112 + k * 8 + Math.sin(p * 6 + k) * 5,
          66 - p * 34,
          1.6,
          1.6,
        );
      }
    },
  },

  // ---------- Tempelberg: die Orakelflamme ----------
  labyr: {
    paint(g, r) {
      // Nische mit Säulen und Stufen
      box(g, '#2c2636', 88, 0, 64, 32);
      for (let k = 0; k < 5; k++)
        ring(
          g,
          `rgba(200,180,240,${0.07 + k * 0.02})`,
          1,
          MID,
          32,
          30 - k * 5,
          30 - k * 5,
          Math.PI,
          0,
        );
      for (const x of [78, 152]) {
        box(g, '#6e6656', x - 1, 0, 12, 34);
        box(g, '#d8cfb8', x, 0, 9, 33);
        for (let k = 0; k < 3; k++) box(g, 'rgba(90,80,60,.35)', x + 1.6 + k * 2.6, 3, 0.9, 27);
        box(g, '#efe6d0', x - 2, 30, 13, 4);
      }
      box(g, '#a89c80', 84, 33, 72, 4);
      box(g, '#c8bc9e', 88, 31, 64, 3);
      // Feuerschale
      box(g, '#7a6a48', 116, 26, 8, 7);
      poly(g, '#a88a4c', [107, 20], [133, 20], [127, 28], [113, 28]);
      box(g, '#e0c478', 106, 18, 28, 2.6);
      // Mosaik im Boden: ein Auge
      ring(g, 'rgba(120,90,40,.4)', 2, MID, 104, 46, 26);
      ring(g, 'rgba(150,60,40,.35)', 1.4, MID, 104, 39, 20);
      ring(g, 'rgba(60,70,120,.4)', 3, MID, 104, 13);
      oval(g, 'rgba(40,36,60,.45)', MID, 104, 6);
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * 6.283;
        line(
          g,
          'rgba(120,90,40,.35)',
          1.2,
          [MID + Math.cos(a) * 49, 104 + Math.sin(a) * 28],
          [MID + Math.cos(a) * 58, 104 + Math.sin(a) * 34],
        );
      }
      // Weihgaben an den Seiten
      for (const x of [30, 200])
        for (let k = 0; k < 3; k++) {
          const u = x + (k - 1) * 9;
          oval(g, 'rgba(0,0,0,.25)', u, 30, 4.4, 1.6);
          oval(g, ['#a8583a', '#c07a48', '#8a4a34'][k], u, 25, 3.8, 5);
          box(g, '#6a3424', u - 1.6, 18 + r(), 3.2, 3);
        }
    },
    live(st, L) {
      const S = game.S,
        gold = S.flags.pyth_saved || S.done.labyr;
      const c = gold ? ['#ffb43a', '#fff0b0'] : ['#7c7c8a', '#c4c4d0'];
      glow(gold ? 'rgba(255,190,80,.5)' : 'rgba(170,170,190,.32)', MID, 10, 46);
      for (let k = 0; k < 7; k++) {
        const p = (game.tm * (gold ? 1.1 : 0.6) + k / 7) % 1,
          x = MID + Math.sin(game.tm * 2 + k * 2.1) * 6 * (1 - p * 0.6);
        oval(cx, c[0], x, 17 - p * 18, 5.4 * (1 - p), 7 * (1 - p));
      }
      oval(cx, c[1], MID, 14 + Math.sin(game.tm * 9) * 0.8, 3.4, 5.6);
      L(MID, 14, gold ? 90 : 60);
      if (!st.after) return;
      // Scherben des Kolosses
      const r = rng(31);
      for (let k = 0; k < 46; k++) {
        const x = 46 + r() * 150,
          y = 52 + r() * 88,
          s = 1.6 + r() * 4,
          a = r() * 6;
        poly(
          cx,
          ['#8a5a2c', '#b87c3e', '#5e3c20', '#d8a45c'][k % 4],
          [x, y],
          [x + Math.cos(a) * s, y + Math.sin(a) * s * 0.7],
          [x + Math.cos(a + 1.4) * s, y + Math.sin(a + 1.4) * s * 0.7],
        );
      }
    },
  },

  // ---------- Nebelgrotte: unter dem Flaggschiff ----------
  nebel: {
    paint(g, r) {
      // Rumpf des Schiffs über der Nordwand, mit Pforten und Bewuchs
      poly(g, '#24303a', [16, 0], [W - 16, 0], [W - 26, 26], [MID, 37], [26, 26]);
      for (let k = 0; k < 5; k++)
        line(
          g,
          ['#4a5864', '#3a4854', '#52606c', '#36444e', '#46545e'][k],
          4.4,
          [18 + k * 2.5, 2 + k * 5.6],
          [MID, 6 + k * 6.8],
          [W - 18 - k * 2.5, 2 + k * 5.6],
        );
      for (const x of [56, 88, 152, 184]) {
        box(g, '#161e26', x - 5, 8, 10, 8);
        ring(g, '#6a7884', 1, x, 12, 6.4, 5.4);
      }
      box(g, '#5a4a34', MID - 3, 2, 6, 40);
      for (let k = 0; k < 26; k++)
        oval(
          g,
          ['#5a7a5e', '#8a9a84', '#3e5a48'][k % 3],
          30 + r() * 180,
          20 + r() * 12,
          1 + r() * 2.4,
          1 + r() * 1.6,
        );
      // Pfützen und Tang
      for (const [x, y, a] of [
        [50, 62, 20],
        [194, 132, 26],
        [44, 140, 17],
        [186, 58, 15],
      ]) {
        oval(g, 'rgba(12,40,56,.6)', x, y, a, a * 0.42);
        oval(g, 'rgba(60,120,140,.35)', x - 2, y - 1, a * 0.7, a * 0.25);
      }
      for (let k = 0; k < 11; k++) {
        const x = 24 + r() * 192,
          y = 128 + r() * 26;
        line(g, '#2e5a48', 1.6, [x, y + 6], [x + 2, y], [x - 1, y - 6]);
      }
      // Anker mit Kette
      for (let k = 0; k < 10; k++) ring(g, '#5e6a74', 1.4, 204 - k * 1.6, 30 + k * 5.6, 1.8, 3);
      line(g, '#4a565e', 4, [188, 86], [186, 110]);
      ring(g, '#4a565e', 4, 186, 100, 13, 12, 0.1, 3.04);
      line(g, '#6a7680', 2.4, [180, 90], [196, 91]);
    },
    live(st, L) {
      // Licht tropft durch die Ritzen
      for (let k = 0; k < 6; k++) {
        const x = 44 + k * 31,
          p = (game.tm * 0.9 + k * 0.37) % 1;
        cx.fillStyle = `rgba(140,210,220,${0.05 + 0.03 * Math.sin(game.tm + k)})`;
        cx.beginPath();
        cx.moveTo(x - 2, 30);
        cx.lineTo(x + 2, 30);
        cx.lineTo(x + 13, 104);
        cx.lineTo(x - 13, 104);
        cx.fill();
        box(cx, 'rgba(190,235,245,.8)', x, 32 + p * p * 66, 1.1, 3);
        if (p > 0.9) ring(cx, 'rgba(190,235,245,.5)', 0.8, x + 0.5, 100, 4, 1.6);
      }
      L(MID, 60, 70);
      if (!st.after) return;
      const r = rng(9);
      for (let k = 0; k < 9; k++) {
        const x = 50 + r() * 140,
          y = 60 + r() * 78 + Math.sin(game.tm * 1.4 + k) * 1.2,
          a = r() * 3;
        line(
          cx,
          k % 2 ? '#6a5a44' : '#4e4234',
          3.6,
          [x, y],
          [x + Math.cos(a) * 20, y + Math.sin(a) * 9],
        );
      }
    },
  },

  // ---------- Zeche: der Hochofen ----------
  mine: {
    paint(g) {
      // Ofen aus Ziegeln, davor das Maul
      box(g, '#2c1c16', 70, 0, 100, 38);
      for (let y = 0; y < 38; y += 4)
        for (let x = 70; x < 170; x += 9)
          box(
            g,
            (x + y) % 5 < 2 ? '#6a3a2a' : '#5a3024',
            x + ((y / 4) % 2 ? 0 : 4) - 3,
            y + 0.4,
            8.2,
            3.2,
          );
      box(g, '#1c1410', 64, 0, 6, 40);
      box(g, '#1c1410', 170, 0, 6, 40);
      for (let y = 3; y < 38; y += 7) for (const x of [67, 173]) oval(g, '#8a7a66', x, y, 1.3);
      g.fillStyle = '#120a08';
      g.beginPath();
      g.moveTo(96, 38);
      g.lineTo(96, 20);
      g.quadraticCurveTo(MID, -2, 144, 20);
      g.lineTo(144, 38);
      g.fill();
      g.strokeStyle = '#8a7458';
      g.lineWidth = 3;
      g.stroke();
      // Kontrollraum hinter Glas
      box(g, '#2a2420', 180, 3, 28, 22);
      box(g, '#8a7a5a', 182, 5, 24, 16);
      box(g, '#c8b888', 183, 6, 22, 14);
      box(g, '#3a3028', 193.4, 5, 1.4, 16);
      box(g, '#f4f0e4', 187, 9, 4, 5.4); // ein Blatt klebt am Glas
      // Rohre
      for (const x of [36, 44, 52]) {
        box(g, '#4a3e36', x, 0, 5, 24);
        box(g, '#7a6a5c', x + 1, 0, 1.2, 24);
        box(g, '#2a221c', x - 1, 10, 7, 3);
      }
      // Schlacke und Schienen vor dem Maul
      for (const x of [108, 129]) box(g, '#5a5048', x, 38, 2.6, 34);
      for (let y = 40; y < 72; y += 7) box(g, '#3a2c20', 103, y, 33, 2.6);
      for (let k = 0; k < 14; k++)
        oval(
          g,
          k % 3 ? 'rgba(30,22,18,.5)' : 'rgba(150,60,20,.35)',
          74 + ((k * 37) % 92),
          43 + ((k * 17) % 16),
          3 + (k % 4),
          1.6,
        );
    },
    live(st, L) {
      // Nach dem Kampf steht das Werk still, das Feuer brennt herunter
      const hot = st.after && !game.S.done.mine ? 0.45 : 1,
        f = 0.8 + Math.sin(game.tm * 9) * 0.1 + Math.sin(game.tm * 23) * 0.05,
        turn = st.after ? 0.4 : game.tm * 0.8;
      cog(cx, 56, 36, 10, turn);
      cog(cx, 38, 38, 7, -turn * 1.43 + 0.2, 8, '#5a4c40');
      cog(cx, 186, 36, 10, -turn);
      cog(cx, 204, 37, 7, turn * 1.43 + 0.2, 8, '#5a4c40');
      cx.save();
      cx.beginPath();
      cx.moveTo(98, 37);
      cx.lineTo(98, 21);
      cx.quadraticCurveTo(MID, 1, 142, 21);
      cx.lineTo(142, 37);
      cx.clip();
      box(cx, `rgba(200,60,14,${hot * f})`, 96, 0, 48, 38);
      for (let k = 0; k < 9; k++) {
        const p = (game.tm * 0.9 + k / 9) % 1;
        oval(
          cx,
          k % 2 ? '#ff9a2a' : '#ffd25a',
          101 + k * 4.8 + Math.sin(game.tm * 3 + k) * 2,
          38 - p * 24 * hot,
          5 * (1 - p),
          8 * (1 - p),
        );
      }
      cx.restore();
      glow(`rgba(255,120,30,${0.42 * hot * f})`, MID, 36, 74);
      L(MID, 34, 60 + 60 * hot);
      L(194, 14, 24);
      for (let k = 0; k < 6; k++) {
        const p = (game.tm * 0.5 + k / 6) % 1;
        box(
          cx,
          `rgba(255,${170 + k * 10},70,${0.9 * (1 - p) * hot})`,
          100 + k * 8 + Math.sin(p * 7 + k) * 7,
          36 - p * 30,
          1.5,
          1.5,
        );
      }
    },
  },

  // ---------- Volt-Kraftwerk: Eddas Schaltpult ----------
  plant: {
    paint(g) {
      // Zwei Fenster zur Stadt
      for (const x of [26, 170]) {
        box(g, '#2a2c34', x - 2, 2, 48, 24);
        box(g, '#0a1020', x, 4, 44, 20);
        const r = rng(x);
        for (let k = 0; k < 7; k++) {
          const h = 5 + r() * 10;
          box(g, '#141c30', x + k * 6.4, 24 - h, 5.6, h);
        }
      }
      // Schaltwand
      box(g, '#23262e', 78, 0, 84, 28);
      box(g, '#4a505c', 80, 0, 80, 26);
      for (let k = 0; k < 5; k++) {
        const x = 90 + k * 15;
        oval(g, '#1a1c22', x, 9, 6.4);
        oval(g, '#e8e2cc', x, 9, 5.2);
        ring(g, '#b83a2a', 1.2, x, 9, 4, 4, -0.9, 0.1);
      }
      // Pult davor
      poly(g, '#15171c', [74, 30], [166, 30], [172, 42], [68, 42]);
      poly(g, '#5e6674', [76, 26], [164, 26], [170, 37], [70, 37]);
      box(g, '#3a404c', 70, 37, 100, 4.4);
      for (let k = 0; k < 12; k++)
        box(g, ['#2a2e36', '#8a3a2a', '#2a2e36', '#a8883a'][k % 4], 80 + k * 5.2, 29.6, 3, 2);
      for (let k = 0; k < 9; k++) box(g, '#22262e', 79 + k * 6.4, 33.4, 4.4, 1.6);
      // Hauptschalter
      box(g, '#a8883a', 148, 27, 13, 9);
      box(g, '#2a2420', 150, 28, 9, 7);
      // dicke Kabel zum Dynamo
      for (const [a, b, c] of [
        [84, 62, 92],
        [104, 112, 88],
        [136, 128, 88],
        [156, 178, 92],
      ]) {
        g.strokeStyle = '#17181c';
        g.lineWidth = 3.4;
        g.beginPath();
        g.moveTo(a, 41);
        g.quadraticCurveTo(a, 66, b, c);
        g.stroke();
        g.strokeStyle = 'rgba(180,140,70,.5)';
        g.lineWidth = 0.8;
        g.stroke();
      }
      ring(g, 'rgba(20,20,24,.6)', 4, MID, 100, 52, 22);
      ring(g, 'rgba(180,140,70,.4)', 1, MID, 100, 52, 22);
    },
    live(st, L) {
      const S = game.S,
        off = S.flags.edda_dead || S.flags.edda_saved;
      // Die Lichter der Stadt gehen eines nach dem anderen aus
      const gone = off ? Math.min(1, st.since('off') / 9) : 0;
      let on = 0;
      for (const [x, y, v] of CITY)
        if (v >= gone) {
          on++;
          box(cx, v > 0.7 ? '#fff2c0' : '#ffc860', x, y + 2, 1.7, 1.7);
        }
      if (on) {
        L(48, 14, 26);
        L(192, 14, 26);
      }
      // Zeiger zittern unter Last, danach fallen sie auf null
      const load = off ? 0 : st.after ? 0.35 : 0.8;
      for (let k = 0; k < 5; k++) {
        const x = 90 + k * 15,
          a = -2.6 + load * 2.3 + (off ? 0 : Math.sin(game.tm * (17 + k * 3)) * 0.14);
        line(cx, '#1a1a1e', 1, [x, 9], [x + Math.cos(a) * 4.4, 9 + Math.sin(a) * 4.4]);
        if (!off) box(cx, Math.floor(game.tm * 3 + k) % 2 ? '#ff5a3a' : '#5a1a14', x - 1, 18, 2, 2);
      }
      const pulled = S.flags.edda_saved;
      line(cx, '#d8dce4', 2.2, [154.5, 32], [154.5, pulled ? 39 : 22]);
      oval(cx, '#d83a2a', 154.5, pulled ? 40 : 21, 2.6);
      if (!off) L(MID, 20, 62);
      // Der Dynamo dreht aus: Funken regnen von der Decke
      if (st.after && !off)
        for (let k = 0; k < 16; k++) {
          const p = (game.tm * (0.5 + (k % 4) * 0.12) + k * 0.31) % 1,
            x = 34 + ((k * 53) % 172);
          box(
            cx,
            `rgba(255,${200 + (k % 3) * 25},120,${1 - p})`,
            x + Math.sin(k + p * 4) * 3,
            6 + p * p * 120,
            1.4,
            2.6,
          );
        }
    },
  },

  // ---------- Fernsehturm: der Wall aus Bildschirmen ----------
  tv: {
    paint(g) {
      box(g, '#0b0c12', 26, 0, 190, 37);
      for (const [x, y] of SCREENS) {
        box(g, '#2c3040', x - 1.6, y - 1.6, 17.2, 14.2);
        box(g, '#454b60', x - 1.6, y - 1.6, 17.2, 1);
        box(g, '#05060a', x, y, 14, 11);
      }
      // Kabel laufen aus dem Wall über den Boden zu seinem Platz
      const r = rng(5);
      for (let k = 0; k < 9; k++) {
        const x = 40 + k * 20;
        g.strokeStyle = ['#1a1c26', '#2a2038', '#182430'][k % 3];
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(x, 36);
        g.bezierCurveTo(
          x + r() * 20 - 10,
          52,
          140 + r() * 40 - 20,
          58 + r() * 20,
          150,
          60 + r() * 8,
        );
        g.stroke();
      }
      // Tisch mit Tastatur und leeren Bechern, Stuhl
      box(g, 'rgba(0,0,0,.35)', 148, 57, 36, 11);
      box(g, '#3a3f50', 147, 46, 36, 12);
      box(g, '#565d74', 147, 46, 36, 2);
      box(g, '#14161e', 153, 50, 16, 5);
      for (let k = 0; k < 12; k++)
        box(g, '#7a84a0', 154 + (k % 6) * 2.4, 51 + Math.floor(k / 6) * 1.9, 1.6, 1.1);
      for (const x of [173, 178]) {
        box(g, '#e8e4dc', x, 48, 3.2, 4.4);
        box(g, '#6a4020', x, 48, 3.2, 1);
      }
      oval(g, 'rgba(0,0,0,.4)', 137, 68, 8, 3);
      box(g, '#22242e', 131, 54, 12, 13);
      box(g, '#343846', 132, 55, 10, 8);
    },
    live(st, L) {
      const S = game.S,
        tm = game.tm,
        dead = S.flags.sven_dead,
        saved = S.flags.sven_saved,
        t = dead || saved ? st.since('choice') : 0;
      SCREENS.forEach(([x, y], i) => {
        if (dead) {
          // alle schwarz; der letzte flackert noch, dann ist auch er dunkel
          if (i !== LAST || t > 14) return;
          if (Math.sin(tm * 13) > -0.55 || t < 8) photo(x, y, 1, 0);
          if (t > 9) box(cx, `rgba(5,6,10,${Math.min(1, (t - 9) / 5)})`, x, y, 14, 11);
          return;
        }
        if (saved) return photo(x, y, Math.min(1, 0.25 + t / 7), 3 + i);
        if (st.after)
          // bei jedem Flackern zerfällt das Foto
          return photo(
            x,
            y,
            0.55 + 0.45 * Math.sin(tm * 1.3 + i * 0.9),
            3 + i + Math.floor(tm * 3),
          );
        // im Kampf: Rauschen und Glitchs Augen
        for (let k = 0; k < 15; k++) {
          const v = 40 + ((k * 61 + i * 37 + Math.floor(tm * 14) * 47) % 150);
          box(
            cx,
            `rgb(${v},${v},${v + 20})`,
            x + ((k * 5) % 14),
            y + Math.floor(k / 3) * 2.2,
            3,
            2,
          );
        }
        if ((i + Math.floor(tm * 0.8)) % 4 === 0) {
          box(cx, '#ff40c0', x + 3, y + 4, 3, 2.4);
          box(cx, '#ff40c0', x + 8, y + 4, 3, 2.4);
        }
      });
      const lit = dead ? (t < 12 ? 0.3 : 0) : 1;
      if (!lit) return;
      glow(st.after ? `rgba(120,170,210,${0.22 * lit})` : 'rgba(170,150,220,.2)', MID, 30, 100);
      for (const x of [50, 95, 145, 190]) L(x, 26, 54 * lit);
    },
  },

  // ---------- Sternenreaktor ----------
  reactor: {
    paint(g) {
      // Gehäuse in der Nordwand
      box(g, '#141a38', 62, 0, 116, 38);
      box(g, '#2c3868', 66, 0, 108, 34);
      for (let k = 0; k < 10; k++)
        box(g, k % 2 ? '#e8b83a' : '#1c1c24', 62 + k * 11.6, 34, 11.6, 4);
      oval(g, '#0a0e22', MID, 16, 30, 17);
      ring(g, '#7a8cc8', 3, MID, 16, 30, 17);
      ring(g, '#40508c', 1.6, MID, 16, 24, 13);
      // Leitungen an den Seiten
      for (const s of [1, -1]) {
        const x = (v) => (s > 0 ? v : W - v);
        for (let k = 0; k < 3; k++) {
          line(
            g,
            '#1a2248',
            5,
            [x(60), 8 + k * 9],
            [x(34 + k * 4), 8 + k * 9],
            [x(20 + k * 4), 24 + k * 9],
            [x(20 + k * 4), 150],
          );
          line(
            g,
            '#5668b0',
            1.4,
            [x(60), 7 + k * 9],
            [x(34 + k * 4), 7 + k * 9],
            [x(19 + k * 4), 24 + k * 9],
            [x(19 + k * 4), 150],
          );
        }
      }
      // Bodenring: das Herz des Reaktors
      ring(g, 'rgba(10,14,40,.55)', 9, MID, 96, 62, 36);
      ring(g, 'rgba(130,150,220,.55)', 1.4, MID, 96, 66, 39);
      ring(g, 'rgba(130,150,220,.4)', 1.4, MID, 96, 57, 32);
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * 6.283;
        line(
          g,
          'rgba(232,184,58,.55)',
          2.2,
          [MID + Math.cos(a) * 59, 96 + Math.sin(a) * 33.5],
          [MID + Math.cos(a + 0.09) * 64, 96 + Math.sin(a + 0.09) * 38],
        );
      }
      // Anzeige für den Countdown
      box(g, '#0a0c18', 184, 4, 32, 14);
      box(g, '#40508c', 184, 4, 32, 1.4);
    },
    live(st, L) {
      const S = game.S,
        tm = game.tm,
        done = S.done.reactor,
        c = done ? [120, 230, 255] : [176, 96, 255],
        f = 0.75 + Math.sin(tm * (done ? 2 : 7)) * 0.2;
      // Stern im Gehäuse, kreisende Bögen
      glow(`rgba(${c},${0.5 * f})`, MID, 18, 66);
      oval(cx, `rgba(${c},.9)`, MID, 16, 11 + f * 3, 8 + f * 2);
      oval(cx, '#ffffff', MID, 16, 5 + f * 2, 4 + f);
      for (let k = 0; k < 3; k++)
        ring(
          cx,
          `rgba(${c},.8)`,
          1.5,
          MID,
          16,
          17 + k * 4.4,
          9 + k * 2.3,
          tm * (2 - k * 0.5) + k,
          tm * (2 - k * 0.5) + k + 1.7,
        );
      L(MID, 18, 96);
      // Der Bodenring pulsiert nach außen
      for (let k = 0; k < 2; k++) {
        const p = (tm * 0.4 + k / 2) % 1;
        ring(cx, `rgba(${c},${0.35 * (1 - p)})`, 1.6, MID, 96, 20 + p * 40, 11 + p * 23);
      }
      for (let k = 0; k < 8; k++) {
        const p = (tm * 0.7 + k / 4) % 1,
          x = k < 4 ? 20 : W - 20;
        box(cx, `rgba(${c},${1 - p})`, x - 1, 40 + p * 106, 2, 6);
      }
      if (done) return;
      const left = game.rift || game.mor ? 120 - (tm % 90) : 600 - (tm % 420),
        txt = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
      cx.font = '700 9px "Pixelify Sans"';
      cx.textAlign = 'center';
      cx.textBaseline = 'alphabetic';
      cx.fillStyle = Math.floor(tm * 2) % 2 ? '#ff5a4a' : '#ff9a8a';
      cx.fillText(txt, 200, 15);
      L(200, 11, 26);
      // Der Hauptschalter, an dem Morrhan steht
      if (st.after && !game.mor) {
        oval(cx, 'rgba(0,0,0,.35)', 73, 80, 11, 4);
        box(cx, '#2c3868', 64, 59, 18, 20);
        box(cx, '#5668b0', 64, 59, 18, 2.4);
        box(cx, '#e8b83a', 64, 75, 18, 3);
        line(cx, '#dce4f8', 2.4, [73, 65], [game.rift ? 81 : 73, game.rift ? 58 : 51]);
        oval(cx, '#ff4a4a', game.rift ? 82 : 73, game.rift ? 57 : 50, 2.8);
      }
    },
  },
};

const sheets = {};
/** Zeitpunkte, ab denen sich eine Kulisse verändert (`since`), je Raum. */
let marks = {},
  where = null;

/** Zeichnet die Kulisse des Bossraums auf den Boden, bevor Figuren und Bosse kommen. `lights`: Lichter der Szene. */
export function drawLair(lights) {
  const w = game.world,
    D = w.def && LAIRS[w.id];
  if (!D) return;
  if (where !== w) ((where = w), (marks = {}));
  w.lair ||= Object.keys(w.def.rooms)
    .find((k) => w.def.rooms[k].boss)
    .split(',')
    .map(Number);
  const [rx, ry] = w.lair,
    r = game.room;
  // nur im Raum selbst und in den Nachbarräumen, von denen man hineinsieht
  if (r && Math.abs(r.x - rx) + Math.abs(r.y - ry) > 1) return;
  const x0 = rx * RW * TS,
    y0 = ry * RH * TS,
    here = !!r && r.x === rx && r.y === ry;
  if (!sheets[w.id]) {
    const [c, g] = sheet(0, 0, W, H);
    D.paint(g, rng(41));
    sheets[w.id] = c;
  }
  cx.drawImage(sheets[w.id], x0, y0, W, H);
  if (!here) return;
  const st = {
    after: !game.ents.some((e) => e.boss && e.hp > 0),
    /** Sekunden, seit `k` zum ersten Mal galt; beim Wiederkommen ist alles längst geschehen. */
    since(k) {
      marks[k] ??= game.S.done[w.id] ? game.tm - 99 : game.tm;
      return game.tm - marks[k];
    },
  };
  cx.save();
  cx.translate(x0, y0);
  D.live(st, (x, y, rad) => rad > 0 && lights.push([x0 + x, y0 + y, rad]));
  cx.restore();
}

/** Für Tests: welche Dungeons eine Kulisse haben. */
export const LAIR_IDS = Object.keys(LAIRS);
