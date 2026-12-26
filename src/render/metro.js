/**
 * Rußheim und Lumen City (#106, „Kein Satz ohne Bild“): Schornsteine, Hochofen, Walzhalle, Förderbänder,
 * Armenfriedhof; Neonhäuser und der ausgelöschte graue Straßenzug. `drawMetro` zeichnet die Bauwerke in
 * die Kachelschicht, `metroGround` und `metroFx` das Bewegte (Rauch, Glut, Bänder, Neon, Bildstörung).
 */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { YARD40 } from '../world/graveyard.js';
import { VH, VW, cx } from './view.js';

const box = (g, c, x, y, w, h) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
/** Ziegelwand mit Fugen. */
function brick(g, x, y, w, h, c = '#7e3f30') {
  box(g, c, x, y, w, h);
  g.fillStyle = 'rgba(30,10,8,.38)';
  for (let r = 0; r * 4 < h; r++) {
    g.fillRect(x, y + r * 4, w, 0.8);
    for (let k = (r % 2) * 4; k < w; k += 8)
      g.fillRect(x + k, y + r * 4, 0.8, Math.min(4, h - r * 4));
  }
}
const shadow = (g, x, y, w) => box(g, 'rgba(0,0,0,.3)', x, y, w, 5);

/** Neonfarben je Haus: [Fassade, Rahmen, Leuchtfarbe]. */
const NEON = [
  ['#2c2c48', '#1c1c30', '#ff40c0'],
  ['#263a4e', '#182634', '#40e0ff'],
  ['#3c2a4c', '#281a34', '#ffc030'],
  ['#22403e', '#142a2a', '#5aff9a'],
];
const neonOf = (l) => NEON[(l.x + (l.x >> 2) + l.y) % NEON.length];

const METRO = {
  /** Schornstein (1×1), gut fünf Felder hoch. */
  stack(g, x, y) {
    shadow(g, x, y + 12, 18);
    brick(g, x + 2, y - 66, 12, 80);
    box(g, 'rgba(255,225,190,.14)', x + 3, y - 64, 3, 76);
    box(g, 'rgba(0,0,0,.24)', x + 11, y - 66, 3, 80);
    box(g, '#2c211e', x, y - 69, 16, 5);
    box(g, '#c9b9a0', x + 2, y - 54, 12, 2);
    brick(g, x, y + 4, 16, 10, '#6a3428');
  },
  /** Hochofen (5×4): eiserner Kessel mit Rohren, Gichtbühne und Abstichloch. */
  furnace(g, x, y) {
    shadow(g, x + 2, y + 60, 80);
    brick(g, x, y + 38, 80, 24, '#5e332a');
    g.fillStyle = '#33343e';
    g.beginPath();
    g.moveTo(x + 14, y + 46);
    g.lineTo(x + 10, y + 14);
    g.lineTo(x + 24, y - 30);
    g.lineTo(x + 56, y - 30);
    g.lineTo(x + 70, y + 14);
    g.lineTo(x + 66, y + 46);
    g.fill();
    box(g, 'rgba(255,255,255,.08)', x + 25, y - 28, 7, 72);
    for (const [a, b, w] of [
      [21, -14, 38],
      [16, 4, 48],
      [11, 22, 58],
    ])
      box(g, '#575a68', x + a, y + b, w, 3);
    // Gichtbühne und Aufzugsschräge
    box(g, '#23242c', x + 18, y - 36, 44, 6);
    box(g, '#575a68', x + 30, y - 48, 20, 12);
    g.strokeStyle = '#575a68';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x + 80, y + 50);
    g.lineTo(x + 56, y - 34);
    g.moveTo(x + 11, y + 4);
    g.quadraticCurveTo(x - 8, y + 4, x - 4, y + 44);
    g.stroke();
    g.lineWidth = 1;
    box(g, '#120c0c', x + 30, y + 42, 20, 20);
    box(g, '#8a8478', x + 27, y + 39, 26, 3);
  },
  /** Walzhalle (6×4) mit Sägezahndach und dunklen Fenstern. */
  mill(g, x, y) {
    shadow(g, x + 2, y + 61, 94);
    brick(g, x, y + 14, 96, 50, '#743b2e');
    for (let k = 0; k < 4; k++) {
      g.fillStyle = '#33323c';
      g.beginPath();
      g.moveTo(x + k * 24, y + 16);
      g.lineTo(x + k * 24 + 24, y + 2);
      g.lineTo(x + k * 24 + 24, y + 16);
      g.fill();
      box(g, '#c9853a', x + k * 24 + 21, y + 5, 3, 11);
    }
    for (let k = 0; k < 6; k++) box(g, '#1c1a22', x + 6 + k * 15, y + 24, 10, 14);
    box(g, '#1c1a22', x + 36, y + 42, 24, 22);
    for (let k = 0; k < 5; k++) box(g, '#4a4a54', x + 36, y + 44 + k * 4, 24, 1);
  },
  /** Förderband (6×1); Kohle und Erz laufen in `metroGround`. */
  belt(g, x, y) {
    shadow(g, x, y + 12, 96);
    for (let k = 0; k < 6; k++) box(g, '#3c3a42', x + 4 + k * 16, y + 9, 3, 6);
    box(g, '#22222a', x, y + 3, 96, 7);
    box(g, '#6a6874', x, y + 2, 96, 1.4);
    box(g, '#6a6874', x, y + 9.6, 96, 1.4);
  },
  /** Kreuz auf dem Armenfriedhof (1×1). */
  cross(g, x, y, l) {
    const v = l.v || 0,
      c = ['#6e5a44', '#5e4c3a', '#7a6650', '#54483c'][v % 4];
    // Erdhügel, manche eingesunken, manche mit Gras
    box(g, 'rgba(0,0,0,.25)', x + 1, y + 13, 14, 3);
    box(g, v % 5 === 0 ? '#4a4a34' : '#4a3a2c', x + 2, y + 9, 12, 6);
    box(g, 'rgba(255,230,190,.12)', x + 2, y + 9, 12, 1.4);
    g.save();
    g.translate(x + 8, y + 11);
    g.rotate((((v * 13) % 7) - 3) * 0.045);
    box(g, 'rgba(0,0,0,.3)', -0.4, -13, 3, 13);
    box(g, c, -1.4, -14, 2.8, 14);
    box(g, c, -5, -10.6, 10, 2.6);
    box(g, 'rgba(255,240,210,.25)', -1.4, -14, 0.9, 14);
    box(g, 'rgba(10,8,8,.45)', -4, -10, 8, 1);
    g.restore();
    if (v % 9 === 4)
      (box(g, '#8a3a3a', x + 4, y + 11, 2, 2), box(g, '#b8b0a0', x + 7, y + 12, 2, 1.6));
  },
  /** Zaun um den Armenfriedhof mit Tor und Schriftbogen zur Straße. */
  gravefence(g) {
    const F = YARD40,
      x0 = F.x0 * TS + 6,
      x1 = F.x1 * TS + 8,
      y0 = F.y0 * TS + 8,
      y1 = F.y1 * TS + 8,
      gy = F.gate * TS;
    const post = (x, y) => (
      box(g, '#241f22', x - 1, y - 13, 2.4, 15),
      box(g, '#4a4248', x - 1, y - 13, 0.8, 15)
    );
    for (const y of [y0, y1]) {
      box(g, 'rgba(0,0,0,.3)', x0, y + 1, x1 - x0, 2.4);
      for (const a of [-10, -3]) box(g, '#2e282c', x0, y + a, x1 - x0, 1.4);
      for (let x = x0; x <= x1; x += 5) box(g, '#2e282c', x, y - 13, 1.2, 14);
      for (let x = x0; x <= x1 + 1; x += 32) post(x, y);
    }
    for (const x of [x0, x1])
      for (let y = y0; y <= y1; y += 8) if (x === x0 || y < gy - 1 || y > gy + 18) post(x, y);
    // Torbogen
    for (const y of [gy - 2, gy + 20]) {
      box(g, '#4c4448', x1 - 4, y - 22, 7, 24);
      box(g, '#6a6066', x1 - 4, y - 22, 2, 24);
      box(g, '#7a7076', x1 - 5, y - 24, 9, 3);
    }
  },
  /** Kahler Baum. */
  deadtree(g, x, y) {
    box(g, 'rgba(0,0,0,.3)', x, y + 12, 17, 4);
    g.strokeStyle = '#2c2422';
    g.lineCap = 'round';
    for (const [w, pts] of [
      [5, [8, 14, 7, -4, 10, -18]],
      [3, [7, -4, -4, -16, -7, -26]],
      [2.6, [9, -10, 20, -22, 21, -31]],
      [1.6, [-4, -16, -13, -19]],
      [1.6, [10, -18, 6, -32]],
      [1.4, [15, -17, 26, -19]],
    ]) {
      g.lineWidth = w;
      g.beginPath();
      for (let k = 0; k < pts.length; k += 2) g.lineTo(x + pts[k], y + pts[k + 1]);
      g.stroke();
    }
    // Krähe
    box(g, '#0c0c10', x + 23, y - 23, 5, 3.4);
    box(g, '#0c0c10', x + 27, y - 25, 2.6, 2.6);
    box(g, '#c08a30', x + 29.4, y - 24, 1.6, 1);
  },
  /** Ein offenes Grab, Erdhaufen und Spaten. */
  opengrave(g, x, y) {
    box(g, '#5a4634', x - 1, y + 1, 18, 14);
    box(g, '#120c0a', x + 1, y + 3, 14, 10);
    box(g, '#2a1e16', x + 1, y + 3, 14, 2);
    box(g, '#6a5240', x + 2, y - 7, 13, 7);
    box(g, '#7c6250', x + 4, y - 9, 8, 3);
    box(g, '#8a6a44', x + 12, y - 19, 1.6, 14);
    box(g, '#8a9098', x + 10.8, y - 7, 4, 5);
  },
  /** Felsflanke des Tempelbergs (6×4): gestufter heller Stein mit Gras in den Ritzen. */
  berg(g, x, y) {
    box(g, 'rgba(0,0,0,.28)', x + 2, y + 62, 94, 5);
    for (const [a, b, w, h, c] of [
      [0, 34, 96, 30, '#a89a7e'],
      [6, 12, 82, 28, '#b8aa8c'],
      [16, -12, 60, 28, '#c8ba9c'],
      [28, -30, 34, 22, '#d6c9ad'],
    ]) {
      box(g, c, x + a, y + b, w, h);
      box(g, 'rgba(255,250,230,.35)', x + a, y + b, w, 2);
      box(g, 'rgba(80,64,40,.3)', x + a, y + b + h - 4, w, 4);
      for (let k = 0; k < w / 14; k++)
        box(g, 'rgba(80,64,40,.28)', x + a + 5 + k * 14, y + b + 6 + (k % 3) * 5, 1, 8);
      box(g, '#7a9a4a', x + a + w * 0.2, y + b - 1, 9, 2);
      box(g, '#7a9a4a', x + a + w * 0.7, y + b - 1, 6, 2);
    }
  },
  /** Theos Hütte aus Brettern und Blech (2×2), ohne Licht. */
  shack(g, x, y) {
    box(g, 'rgba(0,0,0,.3)', x + 1, y + 30, 31, 3);
    box(g, '#5a4632', x + 2, y + 6, 28, 25);
    for (let k = 0; k < 6; k++)
      box(g, k % 2 ? '#4c3a28' : '#68523a', x + 3 + k * 4.5, y + 7, 4, 24);
    box(g, '#1a120c', x + 12, y + 15, 9, 16);
    box(g, '#7a8086', x, y, 32, 7);
    for (let k = 0; k < 8; k++) box(g, '#5e646a', x + 1 + k * 4, y, 1, 7);
    box(g, '#8a4a30', x + 20, y + 1, 6, 4);
    box(g, '#3a3a40', x + 24, y - 6, 3, 7);
    box(g, '#2a3238', x + 4, y + 13, 5, 5);
  },
  /** Zeitungsstapel (1×1). */
  papers(g, x, y) {
    box(g, 'rgba(0,0,0,.25)', x + 1, y + 13, 14, 2);
    for (let k = 0; k < 4; k++)
      box(g, k % 2 ? '#d8d0ba' : '#c4bba2', x + 2 + (k % 2), y + 11 - k * 3, 11, 3);
    box(g, '#4a463e', x + 5, y + 3, 6, 0.8);
    box(g, '#8a4a30', x + 7, y + 2, 1, 12);
  },
  /** Neonhaus (3×3): dunkle Fassade, beleuchtete Fenster, Leuchtschild. */
  neonhouse(g, x, y, l) {
    const [wall, dark, col] = neonOf(l);
    shadow(g, x + 1, y + 45, 46);
    box(g, wall, x, y - 26, 48, 74);
    box(g, dark, x, y - 26, 48, 4);
    box(g, 'rgba(0,0,0,.22)', x + 42, y - 22, 6, 70);
    for (let r = 0; r < 3; r++)
      for (let k = 0; k < 4; k++)
        box(g, (r * 5 + k * 3 + l.x) % 4 ? '#ffdf9a' : dark, x + 5 + k * 10, y - 18 + r * 12, 6, 7);
    box(g, '#0e0e18', x + 5, y + 26, 38, 22);
    box(g, col, x + 5, y + 24, 38, 1.6);
    box(g, 'rgba(180,220,255,.35)', x + 8, y + 30, 14, 14);
    box(g, '#06060c', x + 27, y + 30, 11, 18);
  },
};

/** Zeichnet ein Bauwerk dieses Moduls. @returns {boolean} */
export function drawMetro(g, l) {
  const f = METRO[l.k];
  if (f) f(g, l.x * TS, l.y * TS, l);
  return !!f;
}

/** Liegt der Punkt (mit Rand `m`) im Bild? */
const seen = (x, y, m = 90) =>
  x > game.cam.x - m && x < game.cam.x + VW + m && y > game.cam.y - m && y < game.cam.y + VH + m;

let soot = null;
/** Weiche Rußwolke, einmal vorgezeichnet. */
function sootImg() {
  if (soot) return soot;
  soot = document.createElement('canvas');
  soot.width = soot.height = 32;
  const g = soot.getContext('2d'),
    r = g.createRadialGradient(16, 16, 1, 16, 16, 16);
  r.addColorStop(0, 'rgba(44,40,46,.95)');
  r.addColorStop(0.5, 'rgba(52,48,54,.6)');
  r.addColorStop(1, 'rgba(60,56,62,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 32, 32);
  return soot;
}

/** Rauchfahne mit dunklem, breiter werdendem Qualm. */
function smoke(x, y, k0) {
  if (!seen(x, y, 30)) return;
  const img = sootImg();
  for (let k = 0; k < 3; k++) {
    const p = (game.tm * 0.2 + k / 3 + k0) % 1,
      r = 7 + p * 9;
    cx.globalAlpha = 0.85 * (1 - p);
    cx.drawImage(img, x + p * 26 + Math.sin(p * 6 + k0 * 9) * 3 - r, y - p * 34 - r, r * 2, r * 2);
  }
  cx.globalAlpha = 1;
}

/** Läuft Stahls Fabrik noch? (Bis zum Sieg im Hochofen, danach steht sie still.) */
const running = () => !game.S.done.mine;

/** Bewegtes unter den Figuren: Förderbänder, Glut im Hochofen, grauer Straßenzug. */
export function metroGround(w) {
  const T = game.tm;
  if (w.id === 'steam') {
    for (const l of w.lm) {
      const x = l.x * TS,
        y = l.y * TS;
      if (l.k === 'belt' && seen(x + 48, y))
        for (let k = 0; k < 8; k++) {
          const o = (k * 12 + (running() ? T * 14 : 0)) % 94;
          cx.fillStyle = k % 3 ? '#0f0f14' : '#8a4a2a';
          cx.fillRect(x + o, y - 1, 5, 4);
        }
      if (l.k === 'furnace' && seen(x + 40, y)) {
        // Das Glutherz: grau, solange der Schattenkern darin steckt, danach rot
        const a = 0.65 + Math.sin(T * 3) * 0.2,
          c = running() ? '186,190,206' : '255,120,40';
        cx.fillStyle = `rgba(${c},${a})`;
        cx.fillRect(x + 32, y + 46, 16, 14);
        cx.fillRect(x + 35, y - 2, 10, 5);
        cx.fillStyle = `rgba(${c},${a * 0.28})`;
        cx.beginPath();
        cx.ellipse(x + 40, y + 60, 34, 13, 0, 0, 7);
        cx.fill();
      }
    }
  }
  if (w.id === 'city' && w.grey && !game.S.done.tv) {
    // Ein ganzer Straßenzug ist gelöscht: Farbe weg, Bildrauschen
    const { x0, y0, x1, y1 } = w.grey,
      px = x0 * TS,
      py = y0 * TS,
      W = (x1 - x0) * TS,
      H = (y1 - y0) * TS;
    if (!seen(px + W / 2, py + H / 2, W)) return;
    cx.save();
    cx.globalCompositeOperation = 'saturation';
    cx.fillStyle = '#808080';
    cx.fillRect(px, py, W, H);
    cx.restore();
    cx.fillStyle = 'rgba(150,152,164,.34)';
    cx.fillRect(px, py, W, H);
    for (let k = 0; k < 46; k++) {
      const s = Math.floor(T * 9) + k * 17;
      cx.fillStyle = k % 2 ? 'rgba(235,238,250,.4)' : 'rgba(14,14,22,.4)';
      cx.fillRect(px + ((s * 53) % W), py + ((s * 31) % H), 4 + (k % 4) * 4, 1.4);
    }
  }
}

/** Bewegtes über den Figuren: Rauch und Ruß, Neonlicht. `lights` sind Lichtpunkte für die Nacht. */
export function metroFx(w, lights) {
  const T = game.tm;
  if (w.id === 'steam') {
    if (!running()) return;
    for (const l of w.lm) {
      if (l.k === 'stack') smoke(l.x * TS + 8, l.y * TS - 70, (l.x * 0.37) % 1);
      if (l.k === 'furnace') smoke(l.x * TS + 40, l.y * TS - 50, 0.4);
      if (l.k === 'factory') for (const o of [15, 79]) smoke(l.x * TS + o, l.y * TS - 44, o / 100);
    }
    // fallender Ruß
    cx.fillStyle = 'rgba(24,20,22,.55)';
    for (let k = 0; k < 26; k++) {
      const x = game.cam.x + ((k * 67 + T * (6 + (k % 4) * 3)) % VW),
        y = game.cam.y + ((k * 41 + T * (10 + (k % 5) * 4)) % VH);
      cx.fillRect(x, y, 1.4, 1.4);
    }
  }
  if (w.id === 'city')
    for (const l of w.lm) {
      if (l.k === 'tvtower') {
        // Neonringe am Schaft; die Kugel pulst, solange Glitch sendet
        const x = l.x * TS + 56,
          y = l.y * TS,
          glitch = !game.S.done.tv,
          c = glitch ? '255,64,192' : '64,224,255';
        for (let k = 0; k < 5; k++) {
          const a = 0.35 + 0.65 * Math.max(0, Math.sin(T * 3 - k * 1.1));
          cx.fillStyle = `rgba(${c},${a})`;
          cx.fillRect(x - 7, y - 66 + k * 14, 14, 2.4);
        }
        cx.fillStyle = `rgba(${c},${0.75 + Math.sin(T * 4) * 0.2})`;
        cx.fillRect(x - 15, y - 94, 30, 4);
        if (glitch) {
          const p = (T * 0.5) % 1;
          cx.strokeStyle = `rgba(${c},${0.7 * (1 - p)})`;
          cx.lineWidth = 1.6;
          cx.beginPath();
          cx.arc(x, y - 92, 16 + p * 44, 0, 7);
          cx.stroke();
          cx.lineWidth = 1;
        }
        lights.push([x, y - 92, 80], [x, y - 40, 60], [x, y + 44, 60]);
        continue;
      }
      if (l.k !== 'neonhouse') continue;
      const x = l.x * TS,
        y = l.y * TS;
      if (!seen(x + 24, y)) continue;
      const [, , col] = neonOf(l);
      // graue Häuser bleiben dunkel
      const g = w.grey;
      if (g && !game.S.done.tv && l.x >= g.x0 && l.x < g.x1 && l.y >= g.y0 - 1) continue;
      const on = Math.sin(T * 11 + l.x * 5) > -0.93;
      cx.globalAlpha = on ? 1 : 0.3;
      cx.fillStyle = col;
      if (l.x % 2) {
        cx.fillRect(x + 3, y + 17, 42, 1.6);
        for (let k = 0; k < 5; k++) cx.fillRect(x + 7 + k * 8, y + 19.5, 5, 3.4);
      } else {
        cx.fillRect(x + 41, y - 20, 5, 36);
        cx.fillStyle = '#ffffff';
        for (let k = 0; k < 5; k++) cx.fillRect(x + 42.4, y - 17 + k * 7, 2.2, 3.6);
      }
      cx.globalAlpha = on ? 0.2 : 0.05;
      cx.fillStyle = col;
      cx.beginPath();
      cx.ellipse(x + 24, y + 52, 32, 9, 0, 0, 7);
      cx.fill();
      cx.globalAlpha = 1;
      if (on) lights.push([x + 24, y + 34, 58]);
    }
}
