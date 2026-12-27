/** Zeichnet die eigenen Angriffe der Endgegner (Logik: entities/bossmoves.js). */
import { game } from '../core/state.js';
import { cx } from './view.js';

const box = (c, x, y, w, h) => ((cx.fillStyle = c), cx.fillRect(x, y, w, h));
const oval = (c, rx, ry, line) => {
  cx.beginPath();
  cx.ellipse(0, 0, rx, ry, 0, 0, 7);
  if (line) ((cx.strokeStyle = c), (cx.lineWidth = line), cx.stroke());
  else ((cx.fillStyle = c), cx.fill());
};
/** Warnfläche: füllt sich, je näher der Schlag kommt. */
function warnRect(s, k, rgb) {
  const [w, h] = s.rect;
  box(`rgba(${rgb},${0.1 + k * 0.28})`, -w, -h, w * 2, h * 2);
  cx.strokeStyle = `rgba(255,80,60,${0.35 + 0.45 * k})`;
  cx.lineWidth = 1;
  cx.strokeRect(-w, -h, w * 2, h * 2);
}

const DRAW = {
  /** Moosgolem: Der Boden verliert die Farbe, reißt auf, grauer Staub steigt. */
  dust(s, k) {
    const R = s.area + 2;
    if (k < 1) {
      oval(`rgba(168,166,180,${0.2 + k * 0.45})`, R * k, R * 0.8 * k);
      return oval(`rgba(255,90,60,${0.4 + k * 0.5})`, R, R * 0.8, 1.4);
    }
    cx.globalAlpha = Math.min(1, s.life * 2);
    oval('#5c5a68', R, R * 0.8);
    oval('#8f8c9c', R - 2, R * 0.8 - 2);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + s.x;
      box('#3a3844', Math.cos(a) * R * 0.35 - 2, Math.sin(a) * R * 0.28, 5, 1.2);
      box('#3a3844', Math.cos(a) * R * 0.6, Math.sin(a) * R * 0.48 - 1, 1.2, 4);
    }
    for (let i = 0; i < 6; i++) {
      const u = (game.tm * 0.7 + i / 6) % 1;
      box(`rgba(214,212,226,${1 - u})`, Math.sin(i * 7) * R * 0.7, 6 - u * 20, 2, 2);
    }
    cx.globalAlpha = 1;
  },
  /** Breitseite: ein Ring zieht sich zu, der Schatten der Kugel wächst, dann splittert das Deck. */
  cannon(s, k) {
    if (k < 1) {
      oval(`rgba(10,10,16,${0.15 + k * 0.45})`, 3 + k * 8, 2 + k * 5);
      oval(
        `rgba(255,90,60,${0.4 + k * 0.5})`,
        s.area + (1 - k) * 16,
        (s.area + (1 - k) * 16) * 0.75,
        1.4,
      );
      return;
    }
    const a = s.life / s.full;
    oval(`rgba(255,190,90,${a})`, 15 - a * 5, 11 - a * 4);
    oval(`rgba(60,46,40,${a * 0.8})`, 8, 6);
    for (let i = 0; i < 7; i++)
      box(
        `rgba(120,92,64,${a})`,
        Math.cos(i * 0.9) * (1 - a) * 26 - 2,
        Math.sin(i * 0.9) * (1 - a) * 18 - 2 - a * 6,
        4,
        2.4,
      );
  },
  tentacle(s, k) {
    const [w, h] = s.rect;
    if (k < 1) {
      warnRect(s, k, '120,50,160');
      for (let i = 0; i < 6; i++)
        box(
          'rgba(200,240,255,.7)',
          Math.sin(i * 9 + game.tm * 7) * w * 0.6,
          -h + ((i * 37 + game.tm * 30) % (h * 2)),
          2,
          2,
        );
      return;
    }
    const up = Math.min(1, (s.full - s.life) * 8, s.life * 5);
    for (let y = -h; y < h; y += 14) {
      const sway = Math.sin(y * 0.05 + game.tm * 9) * 3,
        H = 22 * up;
      box('rgba(0,0,0,.3)', -6 + sway, y + 10, 12, 3);
      box('#3a1a4a', -5 + sway, y + 12 - H, 10, H);
      box('#7a3a9a', -4 + sway, y + 12 - H, 5, H);
      box('#e0a8e8', 2 + sway, y + 15 - H, 2, 2);
      box('#e0a8e8', 2 + sway, y + 21 - H, 2, Math.max(0, up * 2));
    }
  },
  arc(s, k) {
    const [w, h] = s.rect,
      tall = h > w;
    if (k < 1) return warnRect(s, k, '255,240,120');
    for (const [lw, c] of [
      [5, 'rgba(255,240,112,.35)'],
      [1.6, '#fffbe0'],
    ]) {
      cx.strokeStyle = c;
      cx.lineWidth = lw;
      cx.beginPath();
      const L = tall ? h : w;
      for (let p = -L; p <= L; p += 8) {
        const r = Math.sin(p * 12.99 + Math.floor(game.tm * 24) * 78.2) * 43758.5,
          j = (r - Math.floor(r) - 0.5) * 12;
        if (tall) cx.lineTo(j, p);
        else cx.lineTo(p, j);
      }
      cx.stroke();
    }
  },
  void(s, k) {
    if (k < 1) return warnRect(s, k, '20,14,30');
    const [w, h] = s.rect,
      a = Math.min(1, s.life * 2);
    cx.globalAlpha = a;
    box('#0a0810', -w, -h, w * 2, h * 2);
    for (let i = 0; i < 7; i++)
      box(
        '#6a6478',
        -w + ((i * 23.7) % (w * 2)),
        h - ((game.tm * 14 + i * 11) % (h * 2)),
        1.6,
        1.6,
      );
    cx.strokeStyle = 'rgba(150,130,190,.6)';
    cx.lineWidth = 1;
    cx.strokeRect(-w, -h, w * 2, h * 2);
    cx.globalAlpha = 1;
  },
  disc(s, k) {
    if (k < 1) return oval(`rgba(255,215,122,${0.3 + k * 0.6})`, 9 + (1 - k) * 8, 5, 1.5);
    cx.rotate(game.tm * 16);
    oval('#5a3a1a', 9, 9);
    oval('#c8903a', 8, 8);
    oval('#f0c870', 5, 5);
    box('#5a3a1a', -8, -1, 16, 2);
  },
  hole(s, k) {
    const R = k < 1 ? 14 * k : 14 * Math.min(1, s.life * 2);
    const g = cx.createRadialGradient(0, 0, 2, 0, 0, 60);
    g.addColorStop(0, 'rgba(110,60,190,.55)');
    g.addColorStop(1, 'rgba(110,60,190,0)');
    cx.fillStyle = g;
    cx.fillRect(-60, -60, 120, 120);
    cx.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) {
      const p = 1 - ((game.tm * 0.9 + i / 4) % 1);
      cx.strokeStyle = `rgba(200,180,255,${(1 - p) * 0.8})`;
      cx.beginPath();
      cx.arc(0, 0, R + p * 40, game.tm * 3 + i, game.tm * 3 + i + 2.2);
      cx.stroke();
    }
    oval('#8a5ae0', R + 2, R + 2);
    oval('#05030a', R, R);
  },
  flame(s, k) {
    if (k < 1) {
      oval(`rgba(255,80,60,${0.3 + k * 0.5})`, 11, 6, 1);
      // die Flamme fliegt im Bogen von Morrhans Hand
      const x = (s.sx - s.x) * (1 - k),
        y = (s.sy - s.y) * (1 - k) - Math.sin(k * Math.PI) * 34;
      cx.translate(x, y);
      cx.globalAlpha = 0.4;
      cx.fillStyle = s.col;
      cx.beginPath();
      cx.arc(0, 0, 7, 0, 7);
      cx.fill();
      cx.globalAlpha = 1;
      cx.fillStyle = '#fff';
      cx.beginPath();
      cx.arc(0, 0, 2.6, 0, 7);
      cx.fill();
      return;
    }
    cx.globalAlpha = Math.min(1, s.life * 2);
    for (let n = 0; n < 6; n++) {
      const h = 9 + Math.sin(game.tm * 10 + n * 2.1) * 4;
      box(n % 2 ? '#fff6dc' : s.col, -9 + n * 3.2, 4 - h, 3, h);
    }
    cx.globalAlpha = 1;
  },
  claim(s, k) {
    if (k < 1) {
      oval(`rgba(60,20,90,${0.15 + k * 0.35})`, s.area * k, s.area * 0.62 * k);
      return oval(`rgba(255,80,60,${0.4 + k * 0.5})`, s.area, s.area * 0.62, 1.6);
    }
    oval('rgba(200,150,255,.7)', s.area, s.area * 0.62, 4);
  },
};

/** @returns {boolean} ob diese Art hier gezeichnet wurde (der Ursprung liegt schon auf dem Geschoss) */
export function drawBossShot(s) {
  if (!DRAW[s.k]) return false;
  DRAW[s.k](s, s.warn > 0 ? 1 - s.warn / s.wmax : 1);
  return true;
}

/** Dampfstrahlen des Großen Automaten (`e.sg.arms`), vor dem Boss gezeichnet. */
export function drawSteamArms(e) {
  const g = e.sg;
  if (!g?.arms) return;
  cx.save();
  cx.translate(e.x, e.y);
  for (let i = 0; i < g.arms; i++) {
    cx.save();
    cx.rotate(g.a + (i / g.arms) * Math.PI * 2);
    if (g.t < 0.9) {
      box(`rgba(255,80,60,${0.15 + (g.t / 0.9) * 0.35})`, e.r, -1, 96 - e.r, 2);
    } else {
      for (const [h, c] of [
        [13, 'rgba(232,232,240,.35)'],
        [6, 'rgba(255,255,255,.75)'],
      ])
        box(c, e.r - 4, -h / 2 + Math.sin(game.tm * 40 + i) * 0.8, g.len - e.r + 4, h);
    }
    cx.restore();
  }
  cx.restore();
}

/** Der Schattenbär im Dunkel: nur seine Augen, kurz vor dem Sprung rot. */
export function drawEyes(e) {
  const hot = e.sg.eyes;
  cx.fillStyle = hot ? '#ff4a3a' : `rgba(230,200,120,${0.55 + Math.sin(game.tm * 6) * 0.25})`;
  const s = hot ? 3.4 : 2.2;
  cx.fillRect(-6 - s / 2, -6, s, s * 0.8);
  cx.fillRect(6 - s / 2, -6, s, s * 0.8);
}
