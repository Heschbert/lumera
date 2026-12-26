/**
 * Stadtmuseum von Lumen City: Säulenfassade mit Bannern und die lange Halle mit Lios Reise an den Wänden. Beides ist
 * vorgezeichnet; live laufen nur Stummfilm, Glühbirne und Sturmlaterne. Maße in world/museum.js.
 */
import { TS } from '../core/config.js';
import { rng } from '../core/rng.js';
import { game } from '../core/state.js';
import { FRONT as F, HALL, PIECES } from '../world/museum.js';
import { sheet } from './sheet.js';
import { cx } from './view.js';

const box = (g, c, x, y, w, h) => ((g.fillStyle = c), g.fillRect(x, y, w, h));
const oval = (g, c, x, y, a, b) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, a, b, 0, 0, 7);
  g.fill();
};
const poly = (g, c, pts) => {
  g.fillStyle = c;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.fill();
};
const text = (g, c, t, x, y, px, bold = '') => {
  g.fillStyle = c;
  g.font = `${bold} ${px}px "Pixelify Sans"`;
  g.textAlign = 'center';
  g.fillText(t, x, y);
};

// ---------- Fassade ----------
const FX = (F.x0 - 1) * TS,
  FY = (F.y0 - 3) * TS,
  FW = (F.x1 - F.x0 + 3) * TS,
  FH = (F.y1 - F.y0 + 5) * TS;
let front = null;

function paintFront() {
  const [c, g] = sheet(FX, FY, FW, FH);
  const x0 = F.x0 * TS,
    w = (F.x1 - F.x0 + 1) * TS,
    mx = x0 + w / 2,
    foot = (F.y1 + 1) * TS;
  box(g, 'rgba(0,0,0,.35)', x0 - 3, foot - 2, w + 6, 6);
  // Baukörper mit Fugen
  box(g, '#8d8878', x0, foot - 82, w, 76);
  for (let r = 0; r < 9; r++) {
    box(g, 'rgba(0,0,0,.12)', x0, foot - 82 + r * 8, w, 1);
    for (let a = (r % 2) * 9; a < w; a += 18)
      box(g, 'rgba(0,0,0,.1)', x0 + a, foot - 82 + r * 8, 1, 8);
  }
  // Halle hinter den Säulen, Tür mit warmem Licht
  box(g, '#3a3530', x0 + 18, foot - 70, w - 36, 62);
  box(g, '#1c1712', mx - 13, foot - 42, 26, 34);
  const warm = g.createLinearGradient(0, foot - 40, 0, foot - 8);
  warm.addColorStop(0, '#ffdf9a');
  warm.addColorStop(1, '#c9853a');
  g.fillStyle = warm;
  g.fillRect(mx - 11, foot - 40, 22, 32);
  box(g, '#5a3a1e', mx - 0.8, foot - 40, 1.6, 32);
  for (const s of [-1, 1]) box(g, '#6a4a26', mx + s * 10 - 1, foot - 42, 2, 34);
  // Banner zwischen den Säulen: ein Junge mit einem Licht
  for (const s of [-1, 1]) {
    const bx = mx + s * 45;
    box(g, '#7c1f2c', bx - 12, foot - 68, 24, 48);
    box(g, '#9c2f3c', bx - 12, foot - 68, 3, 48);
    poly(g, '#7c1f2c', [
      [bx - 12, foot - 20],
      [bx, foot - 14],
      [bx + 12, foot - 20],
    ]);
    oval(g, 'rgba(255,214,120,.28)', bx + 4, foot - 46, 8, 8);
    oval(g, '#ffe9a8', bx + 4, foot - 46, 2.6, 3.2);
    oval(g, '#1c1016', bx - 3, foot - 47, 3, 3.2);
    poly(g, '#1c1016', [
      [bx - 7, foot - 30],
      [bx - 5, foot - 44],
      [bx + 3, foot - 44],
      [bx, foot - 30],
    ]);
  }
  // Säulen
  for (const a of [22, 58, w - 58, w - 22]) {
    const sx = x0 + a;
    box(g, '#c9c3b0', sx - 5, foot - 72, 10, 62);
    box(g, '#e6e0cc', sx - 4, foot - 72, 3, 62);
    box(g, '#9a9482', sx + 3, foot - 72, 2, 62);
    box(g, '#ded8c4', sx - 7, foot - 75, 14, 4);
    box(g, '#ded8c4', sx - 7, foot - 12, 14, 4);
  }
  // Gebälk mit Schrift und Giebel
  box(g, '#d3cdb9', x0 - 3, foot - 88, w + 6, 13);
  box(g, '#a39d8a', x0 - 3, foot - 76, w + 6, 1.5);
  text(g, '#3a3228', 'S T A D T M U S E U M', mx, foot - 78.5, 8, 'bold');
  poly(g, '#a39d8a', [
    [x0 - 5, foot - 88],
    [mx, foot - 116],
    [x0 + w + 5, foot - 88],
  ]);
  poly(g, '#c4bea9', [
    [x0 + 12, foot - 90],
    [mx, foot - 111],
    [x0 + w - 12, foot - 90],
  ]);
  oval(g, '#8d8878', mx, foot - 97, 6, 6);
  oval(g, '#ffd77a', mx, foot - 97, 2.6, 3.8);
  // Stufen
  for (let k = 0; k < 3; k++) {
    box(g, ['#b9b3a0', '#cbc5b1', '#ddd7c3'][k], mx - 46 + k * 3, foot - 3 - k * 3, 92 - k * 6, 3);
    box(g, 'rgba(0,0,0,.2)', mx - 46 + k * 3, foot - 0.8 - k * 3, 92 - k * 6, 0.8);
  }
  return c;
}
export function drawMuseumFront(g) {
  front ||= paintFront();
  g.drawImage(front, FX, FY, FW, FH);
}

// ---------- Halle ----------
const W = HALL.w * TS,
  H = HALL.h * TS,
  WALL = HALL.wall * TS;

/** Goldrahmen um ein Bild (Mitte x, Oberkante y). */
function frame(g, x, y, w, h, fill, gold = '#b98a3a') {
  box(g, 'rgba(0,0,0,.35)', x - w / 2 - 2, y + 1, w + 6, h + 5);
  box(g, gold, x - w / 2 - 3, y - 3, w + 6, h + 6);
  box(g, '#f0cf7a', x - w / 2 - 3, y - 3, w + 6, 1.2);
  box(g, '#7a5620', x - w / 2 - 0.8, y - 0.8, w + 1.6, h + 1.6);
  box(g, fill, x - w / 2, y, w, h);
}
/** Messingschild unter einem Stück. */
function plate(g, x, t) {
  box(g, '#c9a45a', x - 15, WALL - 7.5, 30, 5);
  text(g, '#3a2a10', t, x, WALL - 3.6, 4);
}
/** Kleine Figur im Bild: Junge mit Licht (Höhe rund 12). */
function boy(g, x, y, c, light) {
  oval(g, c, x, y - 10, 2.4, 2.6);
  poly(g, c, [
    [x - 3, y],
    [x - 2, y - 8],
    [x + 2, y - 8],
    [x + 3, y],
  ]);
  g.strokeStyle = c;
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(x + 1, y - 7);
  g.lineTo(x + 6, y - 9);
  g.stroke();
  if (light) {
    oval(g, light + '55', x + 7, y - 10, 4.5, 4.5);
    oval(g, light, x + 7, y - 10, 1.8, 2.2);
  }
}

const DRAW = {
  // Ein Stück Höhlenwand mit Ocker und Ruß
  cave(g, x, f) {
    const r = rng(4),
      pts = [];
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * Math.PI * 2;
      pts.push([x + Math.cos(a) * (42 + r() * 5), 23 + Math.sin(a) * (16 + r() * 3)]);
    }
    poly(
      g,
      'rgba(0,0,0,.4)',
      pts.map(([a, b]) => [a + 2, b + 3]),
    );
    poly(g, '#8b7258', pts);
    poly(
      g,
      '#a1876a',
      pts.map(([a, b]) => [x + (a - x) * 0.94 - 1, 22 + (b - 23) * 0.9]),
    );
    for (let k = 0; k < 26; k++)
      oval(g, 'rgba(70,50,34,.22)', x - 36 + r() * 72, 11 + r() * 24, 1 + r() * 3, 0.7 + r());
    // Feuer in der Mitte
    poly(g, '#a8401c', [
      [x - 6, 34],
      [x - 4, 22],
      [x, 12],
      [x + 4, 21],
      [x + 6, 34],
    ]);
    poly(g, '#e0902c', [
      [x - 3, 34],
      [x, 20],
      [x + 3, 34],
    ]);
    boy(g, x - 18, 35, '#3c2418', '#ffcf60');
    // der Jäger mit Speer: Seite an Seite oder durchgestrichen
    boy(g, x + 18, 35, '#3c2418');
    g.strokeStyle = '#3c2418';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x + 25, 35);
    g.lineTo(x + 25, 14);
    g.stroke();
    if (!f.kroh_saved) {
      g.strokeStyle = '#7a1a10';
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(x + 10, 19);
      g.lineTo(x + 28, 37);
      g.moveTo(x + 28, 19);
      g.lineTo(x + 10, 37);
      g.stroke();
    }
    // Mammut und Hände
    oval(g, '#5a2f1c', x - 33, 23, 6, 4);
    box(g, '#5a2f1c', x - 37, 25, 2, 5);
    box(g, '#5a2f1c', x - 31, 25, 2, 5);
    for (const [a, b] of [
      [33, 14],
      [36, 26],
    ]) {
      oval(g, '#8a3a20', x + a, b, 2, 2.2);
      for (let k = -1; k < 3; k++) box(g, '#8a3a20', x + a - 1.8 + k * 1.2, b - 4.5, 0.8, 3);
    }
    plate(g, x, 'Höhlenwand');
  },
  // Marmorstatue mit Lios Gesicht auf einem Sockel
  statue(g, x) {
    box(g, '#1e1016', x - 18, 2, 36, 40);
    oval(g, '#1e1016', x, 6, 18, 6);
    box(g, 'rgba(0,0,0,.3)', x - 11, WALL + 8, 24, 4);
    box(g, '#b9b4aa', x - 11, WALL - 8, 22, 18);
    box(g, '#dcd7cc', x - 13, WALL - 11, 26, 4);
    box(g, '#c9a45a', x - 8, WALL - 2, 16, 5);
    text(g, '#3a2a10', 'Aurelia', x, WALL + 2, 4);
    const m = '#e9e5db',
      s = '#bdb7aa',
      y = WALL - 11;
    // Beine, Tunika, Umhang, Arm mit Licht
    box(g, s, x - 4, y - 9, 3, 9);
    box(g, m, x + 1, y - 9, 3, 9);
    poly(g, s, [
      [x - 8, y - 4],
      [x - 5, y - 22],
      [x + 5, y - 22],
      [x + 7, y - 6],
    ]);
    poly(g, m, [
      [x - 5, y - 7],
      [x - 4, y - 22],
      [x + 4, y - 22],
      [x + 5, y - 7],
    ]);
    box(g, s, x - 0.5, y - 20, 1, 12);
    box(g, s, x - 5, y - 13, 10, 1.4);
    poly(g, m, [
      [x + 3, y - 21],
      [x + 10, y - 27],
      [x + 11.5, y - 25],
      [x + 4, y - 17],
    ]);
    oval(g, '#f6f3ea', x + 12, y - 29, 2.4, 3.2);
    // Kopf mit Lios wildem Haar
    oval(g, m, x, y - 27, 4.4, 5);
    poly(g, s, [
      [x - 6, y - 26],
      [x - 6.5, y - 32],
      [x - 3, y - 31],
      [x - 1, y - 35],
      [x + 1, y - 32],
      [x + 5, y - 34],
      [x + 5, y - 28],
      [x + 1, y - 30],
      [x - 4, y - 29],
    ]);
    box(g, '#8f897c', x - 2.4, y - 27, 1.2, 1.4);
    box(g, '#8f897c', x + 1.4, y - 27, 1.2, 1.4);
  },
  // Seestück: ein kleines Schiff mit Laterne unter einer riesigen Welle
  storm(g, x) {
    frame(g, x, 6, 52, 30, '#26384a');
    g.save();
    g.beginPath();
    g.rect(x - 26, 6, 52, 30);
    g.clip();
    for (let k = 0; k < 7; k++)
      oval(g, `rgba(150,170,190,${0.1 + k * 0.02})`, x - 24 + k * 9, 9 + (k % 3) * 3, 11, 4);
    poly(g, '#16283a', [
      [x - 26, 28],
      [x - 14, 25],
      [x, 29],
      [x + 8, 22],
      [x + 15, 11],
      [x + 26, 9],
      [x + 26, 36],
      [x - 26, 36],
    ]);
    poly(g, '#3f6a80', [
      [x + 6, 25],
      [x + 14, 12],
      [x + 26, 10],
      [x + 20, 14],
      [x + 17, 24],
    ]);
    g.strokeStyle = '#dfeaf0';
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(x + 7, 22);
    g.quadraticCurveTo(x + 10, 10, x + 24, 9);
    g.stroke();
    poly(g, '#1a0f0a', [
      [x - 17, 24],
      [x - 14, 29],
      [x - 4, 28],
      [x - 1, 22],
    ]);
    box(g, '#1a0f0a', x - 10, 12, 1, 13);
    poly(g, '#a89a80', [
      [x - 9, 13],
      [x - 2, 20],
      [x - 9, 22],
    ]);
    g.restore();
    plate(g, x, 'Der Nebel');
  },
  // Rußheim: Namensblatt und Arbeiter in der Sonne, oder Automaten mit grauen Augen
  names(g, x, f) {
    frame(g, x + 11, 8, 30, 26, '#8a7a5c', '#3a3230');
    box(g, '#c9b88e', x - 3, 9, 28, 24);
    box(g, '#a08c62', x - 3, 25, 28, 8);
    if (f.stahl_freed) {
      oval(g, '#efe2b8', x + 19, 13, 3.4, 3.4);
      for (let k = 0; k < 7; k++) {
        const a = x - 0.5 + k * 3.9;
        oval(g, '#5a4a34', a, 19 + (k % 2) * 2, 1.7, 1.9);
        box(g, ['#4a3c2a', '#6a583c'][k % 2], a - 2, 21 + (k % 2) * 2, 4, 9);
      }
      frame(g, x - 19, 8, 17, 26, '#e6d8ae', '#3a3230');
      for (let r = 0; r < 10; r++)
        for (let c = 0; c < 2; c++)
          box(g, '#5a4628', x - 26 + c * 8, 10 + r * 2.4, 4 + ((r * 7 + c * 3) % 3), 0.8);
    } else {
      for (let k = 0; k < 4; k++) {
        const a = x + k * 6.5;
        box(g, '#5b5348', a - 2, 14, 5, 5);
        box(g, '#c8c8cc', a - 1, 16, 1, 1);
        box(g, '#c8c8cc', a + 1.4, 16, 1, 1);
        box(g, '#4a4238', a - 2.6, 19.6, 6.2, 11);
      }
      // das Herz auf dem Handgelenk
      oval(g, '#a0303a', x + 9.4, 25.6, 0.9, 0.9);
      oval(g, '#a0303a', x + 10.8, 25.6, 0.9, 0.9);
      poly(g, '#a0303a', [
        [x + 8.6, 26],
        [x + 11.6, 26],
        [x + 10.1, 28],
      ]);
      frame(g, x - 19, 8, 17, 26, '#4a4440', '#3a3230');
      text(g, '#a8a29a', 'leer', x - 19, 23, 5);
    }
    plate(g, x, 'Rußheim');
  },
  // Vitrine mit Eddas Glühbirne
  bulb(g, x, f) {
    box(g, 'rgba(0,0,0,.3)', x - 13, WALL + 8, 28, 4);
    box(g, '#3e2a1e', x - 13, WALL - 6, 26, 16);
    box(g, '#5a3e2c', x - 13, WALL - 6, 26, 2);
    box(g, '#c9a45a', x - 10, WALL, 20, 5);
    text(g, '#3a2a10', 'Volthafen', x, WALL + 4, 4);
    box(g, 'rgba(160,210,230,.16)', x - 12, 12, 24, WALL - 18);
    g.strokeStyle = 'rgba(220,240,250,.7)';
    g.lineWidth = 1;
    g.strokeRect(x - 12, 12, 24, WALL - 18);
    box(g, '#7c1f2c', x - 8, WALL - 11, 16, 5);
    if (f.edda_saved) {
      box(g, '#b98a3a', x - 2.5, WALL - 17, 5, 6);
      oval(g, '#f4ecd0', x, WALL - 23, 5.5, 6.5);
      g.strokeStyle = '#a06a20';
      g.beginPath();
      g.moveTo(x - 2, WALL - 18);
      g.lineTo(x - 2, WALL - 23);
      g.lineTo(x, WALL - 25);
      g.lineTo(x + 2, WALL - 23);
      g.lineTo(x + 2, WALL - 18);
      g.stroke();
    } else {
      box(g, '#8a6a34', x - 7, WALL - 15, 6, 4);
      poly(g, 'rgba(200,210,215,.75)', [
        [x - 1, WALL - 15],
        [x + 3, WALL - 20],
        [x + 2, WALL - 14],
        [x + 6, WALL - 16],
        [x + 5, WALL - 11],
        [x - 1, WALL - 11],
      ]);
      for (const [a, b] of [
        [-4, -9],
        [4, -9],
        [7, -11],
      ])
        poly(g, '#cfd8dc', [
          [x + a, WALL + b],
          [x + a + 2, WALL + b - 2],
          [x + a + 2.6, WALL + b],
        ]);
    }
  },
  // Leinwand für den Stummfilm; das Bild läuft live
  film(g, x) {
    box(g, '#160c10', x - 38, 2, 76, 39);
    for (const s of [-1, 1])
      for (let k = 0; k < 4; k++)
        box(g, k % 2 ? '#5c1620' : '#7c1f2c', x + s * (36 - k * 2.2) - 1.2, 2, 2.4, 39);
    box(g, '#7c1f2c', x - 38, 1, 76, 5);
    for (let k = 0; k < 10; k++) oval(g, '#8f2834', x - 34 + k * 7.6, 6, 4, 2);
    box(g, '#cfc8b4', x - 26, 9, 52, 29);
    plate(g, x, 'Lichtspiel');
  },
  // Bricius: Rüstung aus Aurelia, schwarze Brille
  bricius(g, x) {
    for (const s of [-1, 1]) {
      box(g, '#4a1420', x + s * 33 - 5, 0, 10, WALL - 2);
      box(g, '#6c2030', x + s * 33 - 3, 0, 2, WALL - 2);
      box(g, '#6c2030', x + s * 33 + 2, 0, 2, WALL - 2);
    }
    frame(g, x, 4, 44, 36, '#2a1c12', '#c9983f');
    const bg = g.createRadialGradient(x, 20, 3, x, 20, 26);
    bg.addColorStop(0, '#7a5228');
    bg.addColorStop(1, '#1e130c');
    g.fillStyle = bg;
    g.fillRect(x - 22, 4, 44, 36);
    g.save();
    g.beginPath();
    g.rect(x - 22, 4, 44, 36);
    g.clip();
    // roter Umhang, bronzener Panzer, breite Schultern
    poly(g, '#6c1820', [
      [x - 20, 40],
      [x - 15, 26],
      [x + 15, 26],
      [x + 20, 40],
    ]);
    poly(g, '#a8742e', [
      [x - 12, 40],
      [x - 11, 27],
      [x + 11, 27],
      [x + 12, 40],
    ]);
    poly(g, '#d3a050', [
      [x - 9, 40],
      [x - 8, 28],
      [x - 1, 28],
      [x - 1, 40],
    ]);
    box(g, '#6e4618', x - 0.6, 29, 1.2, 11);
    oval(g, '#c08a3c', x - 12, 28, 4, 3.4);
    oval(g, '#c08a3c', x + 12, 28, 4, 3.4);
    // Hals, Kopf, kurzes schwarzes Haar, Bart
    box(g, '#a87850', x - 4, 22, 8, 6);
    oval(g, '#c8966a', x, 16.5, 7, 8);
    poly(g, '#14100e', [
      [x - 7.4, 15],
      [x - 7, 8.4],
      [x, 6.4],
      [x + 7, 8.4],
      [x + 7.4, 15],
      [x + 5, 11],
      [x - 5, 11],
    ]);
    // die Brille
    box(g, '#050506', x - 7.4, 13.6, 14.8, 1.2);
    box(g, '#050506', x - 6.6, 13.6, 5.8, 4);
    box(g, '#050506', x + 0.8, 13.6, 5.8, 4);
    box(g, 'rgba(255,255,255,.65)', x - 5.8, 14.4, 1.6, 0.9);
    box(g, 'rgba(255,255,255,.65)', x + 1.6, 14.4, 1.6, 0.9);
    box(g, '#8a5a3a', x - 2.4, 20.6, 4.8, 0.9);
    // kleine Flamme in der Hand
    oval(g, 'rgba(255,210,110,.35)', x + 16, 25, 6, 7);
    poly(g, '#ffd26a', [
      [x + 13.6, 28],
      [x + 16, 19],
      [x + 18.4, 28],
    ]);
    oval(g, '#c8966a', x + 16, 30, 3, 2);
    g.restore();
    plate(g, x, 'Bricius');
  },
};

const FLAGS = ['kroh_saved', 'stahl_freed', 'edda_saved'];
let hall = null,
  hallKey = '';

function paintHall(f) {
  const [c, g] = sheet(0, 0, W, H),
    r = rng(77);
  // Parkett im Fischgrät
  box(g, '#5a3b28', 0, 0, W, H);
  for (let y = 0; y < H; y += 6)
    for (let x = 0; x < W; x += 16) {
      const v = Math.floor(r() * 14);
      const o = ((y / 6) % 2) * 8;
      box(g, `rgb(${98 + v},${66 + v * 0.7},${44 + v * 0.5})`, x + o - 8, y, 15.4, 5.4);
      box(g, 'rgba(255,230,190,.07)', x + o - 8, y, 15.4, 1);
    }
  // Läufer
  box(g, '#4c1420', 2.4 * TS, 5.4 * TS, W - 4.4 * TS, 2.2 * TS);
  box(g, '#6c1f2d', 2.4 * TS, 5.5 * TS, W - 4.4 * TS, 2 * TS);
  for (const y of [5.65, 7.25]) box(g, '#b98a3a', 2.4 * TS, y * TS, W - 4.4 * TS, 1);
  box(g, '#6c1f2d', 3.1 * TS, 7.4 * TS, 0.8 * TS, H - 8.4 * TS);
  // Wand: dunkelgrüne Tapete, Stuck oben, Holzsockel
  box(g, '#24372f', 0, 0, W, WALL);
  for (let x = 0; x < W; x += 8)
    for (let y = 4; y < WALL - 6; y += 8)
      box(g, 'rgba(255,240,190,.045)', x + ((y / 8) % 2) * 4, y, 2, 3);
  box(g, '#d9d0b4', 0, 0, W, 2);
  box(g, '#8f8568', 0, 2, W, 1);
  box(g, '#3c2618', 0, WALL - 2, W, 4);
  box(g, '#6a4830', 0, WALL - 2, W, 1);
  const sh = g.createLinearGradient(0, WALL, 0, WALL + 12);
  sh.addColorStop(0, 'rgba(0,0,0,.45)');
  sh.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sh;
  g.fillRect(0, WALL + 2, W, 12);
  // Wandpfeiler zwischen den Stücken
  for (const x of [5, 13.3, 17.7, 23.3, 28.8, 33.1, 40.2, 48.8]) {
    box(g, '#1b2a24', x * TS - 4, 0, 8, WALL);
    box(g, '#31493f', x * TS - 4, 0, 2, WALL);
    box(g, '#d9d0b4', x * TS - 5, 0, 10, 4);
    box(g, '#3c2618', x * TS - 5, WALL - 5, 10, 6);
  }
  // Tafel am Eingang
  box(g, '#160c10', 1.3 * TS, 6, 3.1 * TS, 30);
  text(g, '#ffe7a0', 'DER JUNGE', 2.85 * TS, 16, 7, 'bold');
  text(g, '#ffe7a0', 'MIT DEM', 2.85 * TS, 24, 7, 'bold');
  text(g, '#ffe7a0', 'LICHT', 2.85 * TS, 32, 7, 'bold');
  PIECES.forEach((p) => {
    // Lichtkegel der Strahler
    const x = p.x * TS,
      w = (p.w * TS) / 2;
    const lg = g.createLinearGradient(0, 0, 0, WALL + 20);
    lg.addColorStop(0, 'rgba(255,236,180,.30)');
    lg.addColorStop(1, 'rgba(255,236,180,.04)');
    if (p.id !== 'film') {
      poly(g, lg, [
        [x - 5, 3],
        [x + 5, 3],
        [x + w + 5, WALL + 20],
        [x - w - 5, WALL + 20],
      ]);
      box(g, '#c9a45a', x - 5, 2, 10, 2);
    }
    DRAW[p.id](g, x, f);
    // Kordel davor
    const y = WALL + 13;
    for (let k = 0; k <= 2; k++) {
      const a = x - w + k * w;
      box(g, 'rgba(0,0,0,.3)', a - 3, y + 1, 6, 2);
      box(g, '#c9a45a', a - 0.9, y - 10, 1.8, 11);
      oval(g, '#f0cf7a', a, y - 11, 1.7, 1.7);
      if (k === 2) continue;
      g.strokeStyle = '#a82436';
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(a, y - 9);
      g.quadraticCurveTo(a + w / 2, y - 1, a + w, y - 9);
      g.stroke();
    }
  });
  // Pult des Kurators, Bänke
  box(g, 'rgba(0,0,0,.3)', 5 * TS, 5 * TS - 1, 32, 4);
  box(g, '#5a3a24', 5 * TS, 4 * TS + 2, 32, 13);
  box(g, '#7a5236', 5 * TS - 1, 4 * TS, 34, 4);
  box(g, '#efe6cc', 5 * TS + 5, 4 * TS + 0.6, 8, 2.4);
  box(g, '#b98a3a', 5 * TS + 22, 4 * TS - 4, 4, 4);
  for (const x of [18, 28]) {
    box(g, 'rgba(0,0,0,.3)', x * TS + 1, 8 * TS - 3, 32, 4);
    box(g, '#2a1a12', x * TS + 2, 8 * TS - 6, 3, 6);
    box(g, '#2a1a12', x * TS + 27, 8 * TS - 6, 3, 6);
    box(g, '#7c1f2c', x * TS, 7 * TS + 2, 32, 8);
    box(g, '#a03444', x * TS, 7 * TS + 2, 32, 2);
  }
  // übrige Wände und Ausgang
  box(g, '#120b0e', 0, 0, 0.75 * TS, H);
  box(g, '#120b0e', W - 0.75 * TS, 0, 0.75 * TS, H);
  box(g, '#120b0e', 0, H - 0.8 * TS, W, 0.8 * TS);
  box(g, '#3c2618', 0.75 * TS, H - TS + 1, W - 1.5 * TS, 2.4);
  box(g, '#ffdf9a', 3 * TS - 3, H - TS + 1, TS + 6, TS - 1);
  box(g, '#c9853a', 3 * TS, H - TS + 3, TS, TS - 3);
  return c;
}
export function drawMuseumHall(g) {
  const f = game.S.flags,
    key = FLAGS.map((k) => (f[k] ? 1 : 0)).join('');
  if (key !== hallKey) ((hall = paintHall(f)), (hallKey = key));
  g.drawImage(hall, 0, 0, W, H);
}

/** Stummfilm: Ein Junge läuft mit einem Licht durch eine dunkle Stadt, hinter ihm eine Sonnenuhr aus Schatten. */
function film(x) {
  const t = game.tm,
    f = Math.floor(t * 9),
    jit = (f * 7) % 5 === 0 ? 0.7 : 0;
  cx.save();
  cx.beginPath();
  cx.rect(x - 26, 9, 52, 29);
  cx.clip();
  box(cx, (f * 5) % 11 ? '#c9c2ac' : '#ddd6c0', x - 26, 9, 52, 29);
  const run = (t * 11) % 40;
  for (let k = -1; k < 6; k++) {
    const a = x - 26 + k * 14 - (run % 14);
    box(cx, '#6f6a5a', a, 18 + ((k + 7 + Math.floor(run / 14)) % 3) * 3, 9, 20);
  }
  box(cx, '#3a362c', x - 26, 34 + jit, 52, 5);
  const step = Math.sin(t * 9);
  oval(cx, '#fffbe6', x + 9, 20 + jit, 6, 6);
  oval(cx, '#1a1712', x - 1, 21 + jit, 2.6, 2.9);
  box(cx, '#1a1712', x - 3, 23.5 + jit, 4.6, 6.4);
  box(cx, '#1a1712', x + 1, 24 + jit, 6, 1.4);
  for (const s of [1, -1])
    poly(cx, '#1a1712', [
      [x - 2, 29 + jit],
      [x, 29 + jit],
      [x + s * step * 4, 34.5 + jit],
      [x - 1.6 + s * step * 4, 34.5 + jit],
    ]);
  // Kratzer im Film
  box(cx, 'rgba(40,36,28,.5)', x - 24 + ((f * 13) % 48), 9, 0.6, 29);
  if (f % 4 === 0)
    box(cx, 'rgba(40,36,28,.6)', x - 20 + ((f * 17) % 40), 12 + ((f * 5) % 20), 1.4, 1);
  cx.restore();
}

/** Bewegtes und Licht in der Halle. */
export function museumFx(lights) {
  const t = game.tm;
  for (const p of PIECES) {
    const x = p.x * TS;
    if (p.id === 'film') {
      film(x);
      lights.push([x, 24, 62 + Math.sin(t * 13) * 3]);
    } else lights.push([x, 26, 30 + p.w * 7]);
    lights.push([x, WALL + 26, 46]);
  }
  // Schiffslaterne im Sturmbild, Glühbirne in der Vitrine
  const [sx, bx] = [PIECES[2].x * TS - 9.5, PIECES[4].x * TS];
  cx.save();
  cx.globalCompositeOperation = 'lighter';
  oval(cx, `rgba(255,190,90,${0.3 + Math.sin(t * 2.1) * 0.08})`, sx, 12, 4, 4);
  if (game.S.flags.edda_saved)
    oval(cx, `rgba(255,214,130,${0.16 + Math.sin(t * 1.3) * 0.05})`, bx, WALL - 23, 9, 9);
  cx.restore();
  oval(cx, '#ffdf9a', sx, 12, 1, 1.2);
  lights.push([3.5 * TS, 10 * TS, 60], [6 * TS, 5 * TS, 46]);
}
