/**
 * Bärenhöhle (Kapitel 1), fest in die Bodenebene gemalt (`render/chunks.js`): Erde und Fels statt Platten und Balken wie in Krohs
 * Lager (`lairs.js`), dazu je Raum ein Bild, das von ihm erzählt: Spur und Speer, Jagdbilder, Kerben, das Lager eines Kindes, am Ende
 * grauer Staub. Nur an Wänden und in Ecken, flach und matt: Nichts davon sieht aus, als könnte man es benutzen.
 */
import { RH, RW, TS } from '../core/config.js';
import { rng } from '../core/rng.js';
import { DW, FO } from '../world/tiles.js';
import { box, line, oval, poly } from './ink.js';

const W = RW * TS,
  H = RH * TS;
const OCHRE = '#a8542e',
  COAL = '#17100d',
  BONE = '#cfc3a6';

const rock = (g, x, y, a, h) => {
  oval(g, 'rgba(0,0,0,.3)', x, y + h * 0.45, a * 1.05, h);
  oval(g, '#2a2019', x, y, a, h);
  oval(g, '#3a2d23', x - a * 0.12, y - h * 0.2, a * 0.78, h * 0.68);
  oval(g, '#4f3f31', x - a * 0.25, y - h * 0.42, a * 0.42, h * 0.3);
};

/** Boden und Wände im Ausschnitt (Kacheln); jede Kachel hat ihren eigenen Zufall, damit Ausbesserungen nahtlos bleiben. */
export function caveBase(g, w, x0, y0, x1, y1) {
  const at = (x, y) => (x < 0 || y < 0 || x >= w.w || y >= w.h ? DW : w.t[y * w.w + x]),
    each = (n, f) => {
      for (let y = y0 - n; y <= y1 + n; y++)
        for (let x = x0 - n; x <= x1 + n; x++) f(x, y, at(x, y));
    };
  g.save();
  g.beginPath();
  each(1, (x, y, t) => t === FO && g.rect(x * TS, y * TS, TS, TS));
  g.clip();
  each(1, (x, y, t) => t === FO && box(g, '#4c3a2b', x * TS, y * TS, TS, TS));
  each(3, (x, y, t) => {
    if (t !== FO) return;
    const r = rng(x * 977 + y * 131 + 5),
      px = (x + r()) * TS,
      py = (y + r()) * TS;
    oval(
      g,
      r() < 0.5 ? 'rgba(26,17,11,.13)' : 'rgba(150,118,84,.1)',
      px,
      py,
      9 + r() * 20,
      4 + r() * 9,
    );
    for (let k = 0; k < 2; k++)
      box(g, r() < 0.5 ? '#3a2b1f' : '#6a5442', (x + r()) * TS, (y + r()) * TS, 1 + r() * 1.6, 1);
  });
  g.restore();
  each(1, (x, y, t) => t === DW && box(g, '#1d1611', x * TS, y * TS, TS, TS));
  each(2, (x, y, t) => {
    if (t !== DW) return;
    const near = [-1, 0, 1].some((a) =>
      [-1, 0, 1].some((b) => (a || b) && at(x + a, y + b) !== DW),
    );
    if (!near) return;
    // Neben Durchgängen und Toren schmaler, damit sie frei bleiben
    const door = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([a, b]) => ![DW, FO].includes(at(x + a, y + b))),
      r = rng(x * 613 + y * 277 + 9),
      X = (x + 0.5) * TS,
      Y = (y + 0.5) * TS;
    rock(
      g,
      X + (r() - 0.5) * 3,
      Y + (r() - 0.5) * 2,
      door ? 7.4 : 9 + r() * 2,
      door ? 6.6 : 7.6 + r() * 1.8,
    );
  });
}

// ---------- Kleinteile (Raumpunkte: 0 … 240 × 0 … 176) ----------
/** Krohs Schritte von Punkt zu Punkt, daneben der nachgeschleifte Speer. */
function trail(g, ...p) {
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1],
      [bx, by] = p[i],
      l = Math.hypot(bx - ax, by - ay),
      u = (bx - ax) / l,
      v = (by - ay) / l;
    line(g, 'rgba(22,14,10,.4)', 1.1, [ax - v * 8, ay + u * 8], [bx - v * 8, by + u * 8]);
    for (let d = 4, k = 0; d < l - 2; d += 11, k++) {
      const s = k % 2 ? 3 : -3;
      g.save();
      g.translate(ax + u * d - v * s, ay + v * d + u * s);
      g.rotate(Math.atan2(v, u));
      oval(g, 'rgba(22,14,10,.5)', 0, 0, 3.6, 1.9);
      g.restore();
    }
  }
}
/** Helle, glatte Felsplatte an der oberen Wand, auf der gemalt wurde. */
function slab(g, x, y, w, h) {
  poly(g, 'rgba(0,0,0,.4)', [x - 2, y + h + 2], [x, y], [x + w, y - 1], [x + w + 3, y + h + 2]);
  poly(
    g,
    '#7c654c',
    [x - 1, y + h],
    [x + 2, y + 1],
    [x + w * 0.4, y - 1],
    [x + w - 2, y + 1],
    [x + w + 1, y + h],
  );
  poly(
    g,
    'rgba(214,184,140,.3)',
    [x + 2, y + 3],
    [x + w * 0.4, y],
    [x + w - 3, y + 2],
    [x + w - 6, y + 5],
    [x + 5, y + 6],
  );
}
const man = (g, c, x, y, s, spear) => {
  oval(g, c, x, y - 7 * s, 1.5 * s);
  line(g, c, 1.3 * s, [x, y - 6 * s], [x, y - 2.4 * s], [x - 2 * s, y + 1 * s]);
  line(g, c, 1.2 * s, [x, y - 2.4 * s], [x + 2 * s, y + 1 * s]);
  line(g, c, 1 * s, [x - 2.4 * s, y - 3.4 * s], [x, y - 5 * s], [x + 2.8 * s, y - 5.4 * s]);
  if (spear) line(g, c, 0.8, [x - 2 * s, y - 3 * s], [x + 6 * s, y - 8 * s]);
};
const beast = (g, c, x, y, s) => {
  oval(g, c, x, y - 4 * s, 7 * s, 3.8 * s);
  oval(g, c, x - 6 * s, y - 6 * s, 3 * s, 3 * s);
  for (const d of [-4, -1.5, 2, 4.6]) box(g, c, x + d * s, y - 3 * s, 1.6 * s, 5 * s);
  line(g, c, 1.1 * s, [x - 8 * s, y - 5 * s], [x - 9.4 * s, y - 1 * s], [x - 11 * s, y - 2 * s]);
};
const hand = (g, c, x, y, s) => {
  oval(g, c, x, y, 2 * s, 2.2 * s);
  for (let k = 0; k < 4; k++)
    line(g, c, 1 * s, [x - 1.5 * s + k * s, y - 1 * s], [x - 2.4 * s + k * 1.6 * s, y - 4.6 * s]);
  line(g, c, 1 * s, [x + 1.4 * s, y], [x + 3.8 * s, y - 1.4 * s]);
};
const claws = (g, x, y, l = 17) => {
  for (let k = 0; k < 4; k++)
    line(g, 'rgba(14,9,7,.65)', 1.4, [x + k * 5, y + (k % 2)], [x - 6 + k * 5, y + l]);
};
function ribs(g, x, y, s) {
  oval(g, 'rgba(0,0,0,.3)', x, y + 6 * s, 20 * s, 5 * s);
  for (let i = 0; i < 6; i++) {
    const a = x + (-14 + i * 5.6) * s;
    g.strokeStyle = i % 2 ? BONE : '#a89a7e';
    g.lineWidth = 2 * s;
    g.beginPath();
    g.moveTo(a, y + 5 * s);
    g.quadraticCurveTo(a - 5 * s, y - 12 * s, a + 5 * s, y - (14 - Math.abs(i - 2.5) * 2) * s);
    g.stroke();
  }
  line(g, BONE, 2.4 * s, [x - 18 * s, y + 5 * s], [x + 18 * s, y + 5 * s]);
}
/** Mammutschädel mit Stoßzähnen. */
function skull(g, x, y, s) {
  oval(g, 'rgba(0,0,0,.35)', x, y + 9 * s, 17 * s, 5 * s);
  oval(g, '#a89a7e', x, y, 10 * s, 9 * s);
  oval(g, BONE, x - s, y - 1.5 * s, 8.6 * s, 7 * s);
  for (const d of [-1, 1]) {
    oval(g, '#1c140e', x + d * 4 * s, y + s, 2 * s, 2.4 * s);
    g.strokeStyle = '#e2d8bc';
    g.lineWidth = 2.6 * s;
    g.beginPath();
    g.moveTo(x + d * 5 * s, y + 6 * s);
    g.quadraticCurveTo(x + d * 17 * s, y + 13 * s, x + d * 17 * s, y);
    g.stroke();
  }
}
const fur = (g, c, hi, x, y, a, b) => {
  oval(g, 'rgba(0,0,0,.35)', x, y + 3, a + 1, b);
  oval(g, c, x, y, a, b);
  for (let k = 0; k < 16; k++) {
    const t = k * 0.393,
      u = Math.cos(t),
      v = Math.sin(t);
    line(
      g,
      k % 2 ? hi : c,
      1.4,
      [x + u * a * 0.8, y + v * b * 0.8],
      [x + u * (a + 2.4), y + v * (b + 1.8)],
    );
  }
  oval(g, hi, x - a * 0.2, y - b * 0.2, a * 0.55, b * 0.45);
};
/** Flocken und kleine Wehen statt einer Fläche; `c`: Farben von Schatten zu Licht. */
const patch = (g, c, x, y, a, b) => {
  const r = rng(Math.round(x * 31 + y * 7));
  for (const [i, k] of c.entries())
    for (let n = 0; n < a * 0.9; n++) {
      const t = r() * 6.28,
        m = Math.sqrt(r()) * (1 - i * 0.14);
      oval(
        g,
        k,
        x + Math.cos(t) * a * m,
        y + Math.sin(t) * b * m - i * 0.6,
        1.5 + r() * 3.4,
        0.9 + r() * 1.5,
      );
    }
};
const snow = (g, x, y, a, b) =>
  patch(g, ['rgba(120,146,170,.4)', 'rgba(206,224,238,.55)', 'rgba(240,248,255,.7)'], x, y, a, b);
const frost = (g, x, y, a, b) =>
  patch(g, ['rgba(96,140,164,.16)', 'rgba(150,200,222,.2)', 'rgba(220,242,250,.26)'], x, y, a, b);
/** Grauer Staub: Morrhan war hier. */
function dust(g, x, y, a, b, seed) {
  const r = rng(seed);
  oval(g, 'rgba(150,150,164,.17)', x, y, a, b);
  oval(g, 'rgba(176,176,190,.15)', x + a * 0.12, y + 1, a * 0.62, b * 0.6);
  for (let k = 0; k < a * 1.3; k++) {
    const t = r() * 6.28,
      m = Math.sqrt(r());
    box(
      g,
      r() < 0.5 ? 'rgba(196,196,208,.55)' : 'rgba(96,96,110,.55)',
      x + Math.cos(t) * a * m,
      y + Math.sin(t) * b * m,
      1.2,
      1,
    );
  }
}

/** Ein Bild je Raum. Türen liegen in der Mitte jeder Seite und bleiben frei. */
const SCENES = {
  // Eingang: Schnee weht herein, Krohs Spur führt nach Westen
  '3,1': (g) => {
    for (const [x, y, a, b] of [
      [88, 157, 22, 6],
      [150, 158, 26, 5],
      [112, 148, 13, 4],
      [60, 160, 12, 3],
    ])
      snow(g, x, y, a, b);
    trail(g, [122, 152], [112, 116], [84, 96], [20, 90]);
    ribs(g, 198, 142, 0.8);
    slab(g, 146, 3, 52, 21);
    beast(g, OCHRE, 166, 18, 0.95);
    man(g, COAL, 184, 19, 0.95, 0);
    man(g, COAL, 191, 19, 0.8, 0);
  },
  // Hinter der gesprengten Wand: der Fressplatz der Katze
  '4,1': (g) => {
    skull(g, 200, 33, 0.95);
    ribs(g, 188, 142, 1.15);
    ribs(g, 44, 146, 0.75);
    claws(g, 40, 30, 20);
  },
  // Wolfsbau: Jagdbild über abgenagten Knochen
  '3,0': (g) => {
    slab(g, 34, 3, 72, 22);
    beast(g, OCHRE, 60, 19, 1.15);
    man(g, COAL, 82, 20, 1, 1);
    man(g, COAL, 93, 20, 1, 1);
    fur(g, '#4a4038', '#665a4c', 198, 36, 17, 8);
    ribs(g, 48, 148, 0.75);
    for (const [x, y, a] of [
      [176, 146, 0.4],
      [188, 150, 2],
      [200, 144, 1.1],
    ])
      line(g, BONE, 2, [x, y], [x + Math.cos(a) * 9, y + Math.sin(a) * 6]);
  },
  // Das Volk um sein Feuer: So war es einmal
  '2,1': (g) => {
    slab(g, 132, 2, 60, 23);
    poly(g, '#c8702e', [158, 20], [162, 7], [166, 20]);
    poly(g, '#e0a850', [160, 20], [162, 12], [164, 20]);
    for (const x of [140, 149, 175, 184]) man(g, COAL, x, 20, 0.95, 0);
    trail(g, [222, 90], [150, 92], [126, 66], [121, 20]);
    ribs(g, 160, 148, 0.65);
  },
  // Gefrorener Teich: Eis kriecht aus dem Becken
  '2,0': (g) => {
    for (const [x, y, a, b] of [
      [120, 122, 58, 9],
      [70, 84, 10, 26],
      [172, 86, 11, 28],
      [120, 52, 54, 8],
    ])
      frost(g, x, y, a, b);
    // Eiszapfen und Reif an der Wand
    for (const x of [34, 46, 60, 178, 192, 206]) {
      const l = 9 + (x % 7);
      poly(g, '#5a88a4', [x - 4, 9], [x + 4, 9], [x, 11 + l]);
      poly(g, '#a8d4e8', [x - 2, 9], [x + 2, 9], [x - 0.4, 8 + l]);
    }
    trail(g, [121, 156], [92, 138], [48, 116], [20, 92]);
  },
  // Krohs Kerben: ein Strich für jeden Tag ohne seinen Sohn. Daneben zwei Hände, eine groß, eine klein
  '1,0': (g) => {
    slab(g, 128, 2, 88, 24);
    for (let k = 0; k < 40; k++) {
      const x = 133 + (k % 20) * 2.7 + Math.floor((k % 20) / 5) * 1.6,
        y = 6 + Math.floor(k / 20) * 9;
      if (k % 5 === 4) line(g, COAL, 0.9, [x - 11, y + 6], [x + 0.6, y + 0.6]);
      else line(g, COAL, 0.9, [x, y], [x + 0.6, y + 6.6]);
    }
    hand(g, OCHRE, 200, 17, 1.5);
    hand(g, '#c8743e', 211, 19, 0.85);
    trail(g, [222, 92], [190, 104], [124, 112]);
    dust(g, 44, 128, 18, 7, 3);
  },
  // Lager des Jungen: kleines Fell, geschnitztes Mammut, die Perlen vom Kinderspeer
  '0,0': (g) => {
    fur(g, '#6a4a30', '#8c6a48', 58, 38, 21, 10);
    fur(g, '#7a5a3c', '#a07e56', 96, 41, 12, 6.5);
    oval(g, 'rgba(20,12,8,.35)', 96, 40, 6, 2.4);
    // Mammut aus Holz, eine Hand groß
    beast(g, '#1c130d', 121.6, 45.4, 0.62);
    beast(g, '#b07c48', 121, 44.6, 0.6);
    ['#e0504a', '#ffd76a', '#6ac8ff', '#e0504a', '#ffd76a'].forEach((c, k) =>
      oval(g, c, 48 + k * 3.4, 56 + Math.sin(k * 1.3) * 1.6, 1.4),
    );
    slab(g, 140, 3, 50, 21);
    man(g, COAL, 158, 20, 1.25, 1);
    man(g, OCHRE, 172, 20, 0.75, 1);
    dust(g, 198, 144, 20, 8, 8);
  },
  // Vor der Eishalle: Hier hat ihn der Mann in Schwarz gefunden
  '1,1': (g) => {
    slab(g, 172, 2, 38, 24);
    poly(g, COAL, [184, 24], [187, 9], [191, 6], [195, 9], [198, 24]);
    oval(g, COAL, 191, 6.4, 2.6, 3);
    box(g, '#9a9aa8', 189.6, 6, 0.9, 0.9);
    box(g, '#9a9aa8', 191.8, 6, 0.9, 0.9);
    dust(g, 192, 34, 26, 8, 21);
    dust(g, 40, 118, 15, 20, 22);
    dust(g, 150, 150, 30, 7, 23);
    claws(g, 34, 58, 18);
  },
};

export function caveScenes(g, w, x0, y0, x1, y1) {
  for (const [k, paint] of Object.entries(SCENES)) {
    const [i, j] = k.split(',').map(Number);
    if ((i + 1) * RW < x0 - 1 || i * RW > x1 + 1 || (j + 1) * RH < y0 - 1 || j * RH > y1 + 1)
      continue;
    g.save();
    g.translate(i * W, j * H);
    paint(g);
    g.restore();
  }
}
/** Räume mit eigenem Bild (für Tests). */
export const CAVE_ROOMS = Object.keys(SCENES);
