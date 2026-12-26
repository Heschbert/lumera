/**
 * Mondstation Lumen: Atrium mit der Erde aus Licht unter einer Glaskuppel, Kommandobrücke von außen und innen,
 * Startanlage mit Rakete, Landeplatz. Alles Feste ist vorgezeichnet; live laufen Erde, Dampf, Lampen und Bildschirme.
 * Maße in world/lumen.js.
 */
import { TS } from '../core/config.js';
import { rng } from '../core/rng.js';
import { game } from '../core/state.js';
import { ATRIUM, BRIDGE as B, FLOODS, LANDPAD, PAD, ROOM } from '../world/lumen.js';
import { sheet } from './sheet.js';
import { cx } from './view.js';

const box = (g, c, x, y, w, h) => ((g.fillStyle = c), g.fillRect(x, y, w, h));
const oval = (g, c, x, y, a, b = a) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, a, b, 0, 0, 7);
  g.fill();
};
const ring = (g, c, x, y, a, b, lw = 1, from = 0, to = 7) => {
  g.strokeStyle = c;
  g.lineWidth = lw;
  g.beginPath();
  g.ellipse(x, y, a, b, 0, from, to);
  g.stroke();
};
const poly = (g, c, pts) => {
  g.fillStyle = c;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
};
const line = (g, c, lw, ...pts) => {
  g.strokeStyle = c;
  g.lineWidth = lw;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};
const round = (g, c, x, y, w, h, r) => {
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
const text = (g, c, t, x, y, px) => {
  g.fillStyle = c;
  g.font = `bold ${px}px "Pixelify Sans"`;
  g.textAlign = 'center';
  g.fillText(t, x, y);
};

// ---------- Atrium ----------
const AX = ATRIUM.x * TS,
  AY = ATRIUM.y * TS,
  AR = ATRIUM.rx * TS,
  AB = ATRIUM.ry * TS;

/** Boden: dunkle Sternkarte mit Leuchtringen und Speichen, im Kreis um die Erde. */
function starFloor(g) {
  oval(g, 'rgba(20,26,42,.35)', AX, AY + 2, AR + 3, AB + 3);
  oval(g, '#c3cad8', AX, AY, AR, AB);
  oval(g, '#8d97ac', AX, AY, AR - 4, AB - 3);
  oval(g, '#1d2744', AX, AY, AR - 7, AB - 5);
  g.save();
  g.beginPath();
  g.ellipse(AX, AY, AR - 7, AB - 5, 0, 0, 7);
  g.clip();
  const R = rng(77);
  // Sterne und Sternbilder, in den Boden eingelegt
  const s = Array.from({ length: 70 }, () => [AX + (R() * 2 - 1) * AR, AY + (R() * 2 - 1) * AB]);
  for (let k = 0; k < 24; k += 3)
    if (Math.hypot(s[k][0] - s[k + 1][0], s[k][1] - s[k + 1][1]) < 70)
      line(g, 'rgba(170,200,255,.3)', 0.7, s[k], s[k + 1]);
  s.forEach(([x, y], k) =>
    box(g, k % 5 ? '#8fa4d8' : '#ffe9a8', x, y, k % 5 ? 1 : 1.8, k % 5 ? 1 : 1.8),
  );
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6;
    line(
      g,
      'rgba(110,140,210,.28)',
      0.8,
      [AX + Math.cos(a) * 40, AY + Math.sin(a) * 27],
      [AX + Math.cos(a) * AR, AY + Math.sin(a) * AB],
    );
  }
  g.restore();
  ring(g, 'rgba(64,224,255,.7)', AX, AY, AR - 12, AB - 9, 1.2);
  ring(g, 'rgba(110,140,210,.55)', AX, AY, 78, 52, 1);
  ring(g, 'rgba(64,224,255,.45)', AX, AY, 44, 29, 1.4);
  for (let k = 0; k < 24; k++) {
    const a = (k * Math.PI) / 12;
    box(g, '#40e0ff', AX + Math.cos(a) * (AR - 2) - 1, AY + Math.sin(a) * (AB - 1.5) - 0.6, 2, 1.2);
  }
  g.lineWidth = 1;
}

/** Pult mit dem großen roten Startknopf, eine Schleife darum. */
function launchButton(g, x, y) {
  box(g, 'rgba(0,0,0,.35)', x + 1, y + 13, 15, 3);
  poly(g, '#c8d0e0', [
    [x + 2, y + 1],
    [x + 14, y + 1],
    [x + 15, y + 14],
    [x + 1, y + 14],
  ]);
  box(g, '#8d97ac', x + 1, y + 11, 14, 3);
  round(g, '#e8ecf4', x + 1, y - 3, 14, 6, 2);
  oval(g, '#5a1420', x + 8, y - 0.6, 5, 2.4);
  oval(g, '#e0283c', x + 8, y - 2, 4.2, 2.2);
  oval(g, '#ff8a90', x + 7, y - 2.8, 1.6, 0.7);
  box(g, '#e0a030', x + 1.6, y + 6, 13, 2);
  oval(g, '#ffc850', x + 6, y + 7, 2.4, 1.6);
  oval(g, '#ffc850', x + 10, y + 7, 2.4, 1.6);
}

/** Die Erde aus Licht: groß, langsam, mit Wolken und einem kleinen Mond auf seiner Bahn. */
function earth(lights) {
  const t = game.tm,
    x = AX,
    y = 42 * TS - 18 + Math.sin(t * 0.8) * 1.5,
    r = 25;
  const beam = cx.createLinearGradient(0, y, 0, 43 * TS);
  beam.addColorStop(0, 'rgba(64,224,255,.05)');
  beam.addColorStop(1, 'rgba(64,224,255,.42)');
  poly(cx, beam, [
    [x - 6, 43 * TS - 9],
    [x + 6, 43 * TS - 9],
    [x + r - 2, y + 6],
    [x - r + 2, y + 6],
  ]);
  const a = t * 0.35,
    mx = x + Math.cos(a) * 40,
    my = y + Math.sin(a) * 10;
  const moon = () => {
    oval(cx, 'rgba(230,240,255,.9)', mx, my, 3.4);
    oval(cx, 'rgba(120,140,180,.7)', mx + 1, my + 0.8, 1);
  };
  ring(cx, 'rgba(160,240,255,.4)', x, y, 40, 10, 0.7, Math.PI, 2 * Math.PI);
  if (Math.sin(a) < 0) moon();
  oval(cx, 'rgba(64,170,255,.16)', x, y, r + 5);
  const sea = cx.createRadialGradient(x - 9, y - 10, 3, x, y, r);
  sea.addColorStop(0, '#8fd8ff');
  sea.addColorStop(0.5, '#2f86d8');
  sea.addColorStop(1, '#123a78');
  oval(cx, sea, x, y, r);
  cx.save();
  cx.beginPath();
  cx.arc(x, y, r, 0, 7);
  cx.clip();
  // Kontinente wandern einmal um die Kugel, am Rand schmaler
  for (const [lon, lat, w, h] of LANDS) {
    const q = ((lon + t * 0.12) % 6.283) - Math.PI;
    if (Math.abs(q) > 1.75) continue;
    const c = Math.max(0.12, Math.cos(q)),
      lx = x + Math.sin(q) * r * Math.cos(lat),
      ly = y + Math.sin(lat) * r;
    oval(cx, '#4fc07a', lx, ly, w * c, h);
    oval(cx, '#a8dc86', lx - w * 0.2 * c, ly - h * 0.2, w * 0.5 * c, h * 0.45);
  }
  for (let k = 0; k < 4; k++) {
    const q = ((k * 1.7 + t * 0.2) % 6.283) - Math.PI;
    if (Math.abs(q) < 1.5)
      oval(cx, 'rgba(255,255,255,.5)', x + Math.sin(q) * r, y - 14 + k * 9, 9 * Math.cos(q), 1.6);
  }
  // Schattenseite und die feinen Zeilen des Hologramms
  oval(cx, 'rgba(6,14,50,.42)', x + 16, y + 13, 24, 26);
  for (let k = -r; k < r; k += 3) box(cx, 'rgba(180,240,255,.08)', x - r, y + k, r * 2, 1);
  cx.restore();
  ring(cx, 'rgba(170,240,255,.75)', x, y, r, r, 0.9);
  ring(cx, 'rgba(160,240,255,.6)', x, y, 40, 10, 0.8, 0, Math.PI);
  if (Math.sin(a) >= 0) moon();
  cx.lineWidth = 1;
  lights.push([x, y, 96], [x, 43 * TS, 50]);
}
const LANDS = [
  [0.2, -0.55, 9, 5],
  [0.7, 0.05, 6, 8],
  [1.9, -0.45, 12, 6],
  [2.4, 0.3, 6, 5],
  [3.6, -0.6, 7, 4],
  [4.1, 0.5, 8, 5],
  [5.2, -0.1, 7, 9],
  [5.6, 0.75, 5, 3],
];

/** Glaskuppel über dem Atrium: feine Rippen und zwei Lichtstreifen, über den Köpfen. */
function dome() {
  const top = AY - AB - 34;
  ring(cx, 'rgba(200,236,255,.4)', AX, AY, AR + 4, AB + 4, 2);
  for (const k of [-0.9, -0.45, 0.45, 0.9]) {
    cx.strokeStyle = 'rgba(200,236,255,.2)';
    cx.lineWidth = 1.2;
    cx.beginPath();
    cx.moveTo(AX + k * AR, AY + AB * Math.sqrt(1 - k * k));
    cx.quadraticCurveTo(AX + k * AR * 1.15, AY - 20, AX + k * 18, top);
    cx.stroke();
  }
  cx.strokeStyle = 'rgba(200,236,255,.28)';
  cx.beginPath();
  cx.moveTo(AX - AR - 4, AY);
  cx.quadraticCurveTo(AX - AR + 6, top + 4, AX, top);
  cx.quadraticCurveTo(AX + AR - 6, top + 4, AX + AR + 4, AY);
  cx.stroke();
  cx.lineWidth = 5;
  cx.strokeStyle = 'rgba(255,255,255,.07)';
  cx.beginPath();
  cx.moveTo(AX - AR + 16, AY - 12);
  cx.quadraticCurveTo(AX - AR + 24, top + 26, AX - 34, top + 14);
  cx.stroke();
  cx.lineWidth = 1;
}

// ---------- Kommandobrücke von außen ----------
const BX = B.x0 * TS,
  BY = B.y0 * TS,
  BW = (B.x1 - B.x0 + 1) * TS,
  BH = (B.y1 - B.y0 + 1) * TS;

function bridgeFront(g) {
  const m = BX + BW / 2,
    foot = BY + BH;
  box(g, 'rgba(0,0,0,.32)', BX - 3, foot - 3, BW + 6, 6);
  // Rumpf in drei Stufen, wie ein Schiff aus Metall
  poly(g, '#9aa4b8', [
    [BX, foot],
    [BX + 6, foot - 46],
    [BX + BW - 6, foot - 46],
    [BX + BW, foot],
  ]);
  poly(g, '#cfd6e4', [
    [BX + 4, foot - 5],
    [BX + 9, foot - 46],
    [BX + BW - 9, foot - 46],
    [BX + BW - 4, foot - 5],
  ]);
  for (let k = 1; k < 9; k++) box(g, 'rgba(60,70,96,.25)', BX + 4 + k * 18.7, foot - 45, 0.8, 40);
  box(g, 'rgba(60,70,96,.3)', BX + 6, foot - 26, BW - 12, 0.8);
  box(g, '#e0a030', BX + 4, foot - 9, BW - 8, 2);
  // Bullaugen
  for (let k = 0; k < 8; k++) {
    const x = BX + 20 + k * 19.4;
    if (Math.abs(x - m) < 22) continue;
    oval(g, '#6b7690', x, foot - 34, 4.6);
    oval(g, k % 3 ? '#ffd98a' : '#22304e', x, foot - 34, 3.2);
  }
  // die Brücke selbst: weit vorstehende, schräge Glasfront
  poly(g, '#6f7a92', [
    [BX - 4, foot - 46],
    [BX + 12, foot - 98],
    [BX + BW - 12, foot - 98],
    [BX + BW + 4, foot - 46],
  ]);
  poly(g, '#e4e9f2', [
    [BX, foot - 50],
    [BX + 15, foot - 98],
    [BX + BW - 15, foot - 98],
    [BX + BW, foot - 50],
  ]);
  const glass = g.createLinearGradient(0, foot - 90, 0, foot - 56);
  glass.addColorStop(0, '#0f2444');
  glass.addColorStop(1, '#2d7898');
  poly(g, glass, [
    [BX + 9, foot - 57],
    [BX + 19, foot - 89],
    [BX + BW - 19, foot - 89],
    [BX + BW - 9, foot - 57],
  ]);
  // Leute und Pulte dahinter
  for (const [x, h] of [
    [30, 12],
    [44, 9],
    [70, 13],
    [104, 10],
    [131, 13],
    [146, 9],
  ]) {
    oval(g, '#0a1426', BX + x, foot - 58 - h, 3);
    poly(g, '#0a1426', [
      [BX + x - 4.4, foot - 57],
      [BX + x - 3.4, foot - 55 - h],
      [BX + x + 3.4, foot - 55 - h],
      [BX + x + 4.4, foot - 57],
    ]);
  }
  for (let k = 1; k < 8; k++) {
    const q = k / 8;
    line(
      g,
      '#aab4c8',
      1.6,
      [BX + 9 + q * (BW - 18), foot - 57],
      [BX + 19 + q * (BW - 38), foot - 89],
    );
  }
  poly(g, 'rgba(255,255,255,.16)', [
    [BX + 26, foot - 57],
    [BX + 36, foot - 89],
    [BX + 52, foot - 89],
    [BX + 42, foot - 57],
  ]);
  // Dach mit Schüssel und Masten
  box(g, '#9aa4b8', BX + 14, foot - 102, BW - 28, 5);
  box(g, '#c8d0e0', m - 32, foot - 110, 64, 9);
  line(g, '#7a8498', 1.6, [m - 56, foot - 102], [m - 56, foot - 136]);
  line(g, '#7a8498', 1.2, [m - 60, foot - 126], [m - 52, foot - 126]);
  line(g, '#7a8498', 2, [m + 48, foot - 102], [m + 48, foot - 114]);
  g.save();
  g.translate(m + 48, foot - 120);
  g.rotate(-0.5);
  oval(g, '#8d97ac', 0, 1.5, 15, 7);
  oval(g, '#eef1f8', 0, 0, 15, 6);
  oval(g, '#b8c0d0', 1, 0.6, 10, 3.6);
  line(g, '#5a6478', 1, [0, 0], [3, -11]);
  g.restore();
  // Eingang
  round(g, '#5a6478', m - 14, foot - 34, 28, 34, [8, 8, 0, 0]);
  round(g, '#121a30', m - 11, foot - 30, 22, 30, [6, 6, 0, 0]);
  const warm = g.createLinearGradient(0, foot - 28, 0, foot);
  warm.addColorStop(0, '#2d6a88');
  warm.addColorStop(1, '#80e8ff');
  g.fillStyle = warm;
  g.fillRect(m - 9, foot - 26, 18, 26);
  box(g, '#121a30', m - 0.6, foot - 26, 1.2, 26);
  round(g, '#121a30', m - 38, foot - 46, 76, 10, 2);
  text(g, '#9fefff', 'KOMMANDOBRÜCKE', m, foot - 38.4, 7.6);
  g.lineWidth = 1;
}

// ---------- Startanlage ----------
const PX = PAD.x * TS,
  PY = PAD.y * TS;

function launchPad(g) {
  const a = PAD.rx * TS,
    b = PAD.ry * TS;
  oval(g, 'rgba(40,36,48,.35)', PX + 6, PY + 4, a + 12, b + 9); // verrußter Mondstaub
  oval(g, '#5a6274', PX, PY, a, b);
  oval(g, '#7d879c', PX, PY - 2, a - 2, b - 2);
  // Warnring
  g.save();
  g.beginPath();
  g.ellipse(PX, PY - 2, a - 5, b - 5, 0, 0, 7);
  g.ellipse(PX, PY - 2, a - 11, b - 9, 0, 0, 7, true);
  g.clip();
  box(g, '#e0a030', PX - a, PY - b, a * 2, b * 2);
  for (let x = -a - 80; x < a; x += 13)
    poly(g, '#23262f', [
      [PX + x, PY + b],
      [PX + x + 6, PY + b],
      [PX + x + 6 + b, PY - b],
      [PX + x + b, PY - b],
    ]);
  g.restore();
  for (let k = 0; k < 5; k++)
    ring(g, 'rgba(30,34,48,.28)', PX, PY - 2, 20 + k * 15, 13 + k * 10, 0.8);
  // Flammengraben unter den Triebwerken, mit Gitter
  poly(g, '#171a22', [
    [PX - 24, 36.4 * TS],
    [PX + 24, 36.4 * TS],
    [PX + 34, 39.6 * TS],
    [PX - 34, 39.6 * TS],
  ]);
  poly(g, 'rgba(255,120,40,.16)', [
    [PX - 14, 36.4 * TS],
    [PX + 14, 36.4 * TS],
    [PX + 20, 38.6 * TS],
    [PX - 20, 38.6 * TS],
  ]);
  for (let k = 0; k < 7; k++) {
    const q = k / 6,
      w = 24 + q * 10;
    box(g, '#6b7690', PX - w, 36.5 * TS + q * 48, w * 2, 1.4);
  }
  for (let k = -3; k <= 3; k++)
    line(g, '#4c566c', 1, [PX + k * 7.4, 36.4 * TS], [PX + k * 10, 39.6 * TS]);
  // Leitungen von den Tanks zur Rakete
  for (const [c, d] of [
    ['#b8c0d0', 0],
    ['#c8643a', 5],
  ])
    line(
      g,
      c,
      2.4,
      [13.8 * TS, 35 * TS + d],
      [14.4 * TS, 35 * TS + d],
      [14.4 * TS, 36 * TS + d],
      [15.4 * TS, 36 * TS + d],
    );
  // Raupenspur der Transportbahn nach Osten
  for (const d of [-7, 7])
    line(g, 'rgba(24,28,40,.4)', 3, [PX + 40, 40 * TS + d], [26 * TS, 40 * TS + d]);
  g.lineWidth = 1;
}

/** Zwei Kugeltanks auf Stützen, mit Reif. */
function tanks(g, x, y) {
  box(g, 'rgba(0,0,0,.3)', x, y + 28, 48, 5);
  for (const [a, c] of [
    [12, '#dfe5ef'],
    [36, '#e9b99a'],
  ]) {
    line(g, '#5a6478', 2, [x + a - 9, y + 30], [x + a - 6, y + 10]);
    line(g, '#5a6478', 2, [x + a + 9, y + 30], [x + a + 6, y + 10]);
    oval(g, '#6b7690', x + a, y + 8, 12.6);
    oval(g, c, x + a, y + 7, 11.6);
    oval(g, 'rgba(40,50,80,.25)', x + a + 3, y + 11, 8, 7);
    oval(g, 'rgba(255,255,255,.75)', x + a - 4, y + 2, 3.4, 2.4);
    box(g, 'rgba(60,70,96,.5)', x + a - 11.5, y + 7, 23, 1.2);
    box(g, '#5a6478', x + a - 1.4, y - 9, 2.8, 5);
  }
}

/** Flutlichtmast. */
function flood(g, x, y) {
  box(g, 'rgba(0,0,0,.3)', x + 2, y + 13, 13, 3);
  box(g, '#5a6478', x + 7, y - 34, 2.4, 48);
  box(g, '#8d97ac', x + 7, y - 34, 0.8, 48);
  line(g, '#5a6478', 1.4, [x + 3, y + 14], [x + 8, y + 2], [x + 13, y + 14]);
  round(g, '#3a4258', x + 1, y - 42, 15, 10, 1.5);
  for (let k = 0; k < 4; k++)
    oval(g, '#fffbe0', x + 5 + (k % 2) * 7, y - 39.4 + (k > 1 ? 4.6 : 0), 2);
  g.lineWidth = 1;
}

let rocketImg = null;
const RX = PX - 40,
  RY = 37 * TS - 178,
  RW = 130,
  RH = 182;
/** Rakete und Startturm als ein Bild: So hoch wie der ganze Bildschirm. */
function paintRocket() {
  const [c, g] = sheet(RX, RY, RW, RH);
  const f = 37 * TS,
    top = f - 158;
  // Turm rechts: Gitter, Aufzug, drei Arme
  const tx = PAD.tower * TS + 4,
    tw = 24;
  box(g, 'rgba(0,0,0,.35)', tx - 4, f - 3, tw + 8, 5);
  box(g, 'rgba(24,28,44,.55)', tx, f - 146, tw, 146);
  for (let y = 0; y < 146; y += 18) {
    line(g, '#9c4a34', 1.6, [tx, f - y], [tx + tw, f - y - 18]);
    line(g, '#9c4a34', 1.6, [tx + tw, f - y], [tx, f - y - 18]);
    box(g, '#c2604a', tx - 1, f - y - 19, tw + 2, 2.4);
  }
  for (const x of [tx - 1, tx + tw - 2]) {
    box(g, '#c2604a', x, f - 148, 3.4, 148);
    box(g, '#e08a6a', x, f - 148, 1, 148);
  }
  box(g, '#3a4258', tx + 7, f - 62, 10, 14);
  box(g, '#ffd98a', tx + 9, f - 60, 6, 6);
  box(g, '#7a8498', tx + tw / 2 - 1, f - 160, 2, 13);
  for (const y of [40, 84, 118]) {
    box(g, '#7a8498', PX + 11, f - y, tx - PX - 10, 5);
    box(g, '#aab4c8', PX + 11, f - y, tx - PX - 10, 1.4);
    box(g, '#3a4258', PX + 10, f - y - 2, 4, 9);
  }
  // Rakete: Triebwerke, Leitwerk, Rumpf, Spitze
  box(g, 'rgba(0,0,0,.35)', PX - 32, f - 3, 64, 5);
  for (const x of [-11, 0, 11])
    poly(g, '#3a3f4e', [
      [PX + x - 3.4, f - 15],
      [PX + x + 3.4, f - 15],
      [PX + x + 5.6, f - 3],
      [PX + x - 5.6, f - 3],
    ]);
  for (const s of [-1, 1]) {
    // Zusatzraketen
    round(g, '#c8d0e0', PX + s * 20 - 5.5, f - 84, 11, 74, [6, 6, 2, 2]);
    box(g, '#9aa4b8', PX + s * 20 + 1.6, f - 78, 3.6, 66);
    box(g, '#d8483a', PX + s * 20 - 5.5, f - 62, 11, 5);
    poly(g, '#4a5064', [
      [PX + s * 20 - 4, f - 11],
      [PX + s * 20 + 4, f - 11],
      [PX + s * 20 + 5.6, f - 4],
      [PX + s * 20 - 5.6, f - 4],
    ]);
    poly(g, '#b8362c', [
      [PX + s * 25, f - 40],
      [PX + s * 36, f - 14],
      [PX + s * 36, f - 6],
      [PX + s * 25, f - 14],
    ]);
  }
  const hull = g.createLinearGradient(PX - 15, 0, PX + 15, 0);
  hull.addColorStop(0, '#d2d9e6');
  hull.addColorStop(0.3, '#ffffff');
  hull.addColorStop(0.65, '#dfe4ee');
  hull.addColorStop(1, '#8d97ac');
  g.fillStyle = hull;
  g.beginPath();
  g.moveTo(PX - 15, f - 14);
  g.lineTo(PX - 15, f - 118);
  g.quadraticCurveTo(PX - 13, f - 146, PX, top);
  g.quadraticCurveTo(PX + 13, f - 146, PX + 15, f - 118);
  g.lineTo(PX + 15, f - 14);
  g.fill();
  g.save();
  g.clip();
  box(g, '#d8483a', PX - 16, f - 24, 32, 7);
  box(g, '#d8483a', PX - 16, top, 32, 22);
  box(g, '#2a3148', PX - 16, f - 96, 32, 2);
  box(g, 'rgba(60,70,96,.4)', PX - 16, f - 58, 32, 1);
  for (let k = 0; k < 4; k++)
    box(g, k % 2 ? '#2a3148' : '#ffffff', PX - 15 + k * 7.5, f - 94, 7.5, 4);
  g.restore();
  oval(g, '#7a8498', PX - 1, f - 112, 6);
  oval(g, '#17294a', PX - 1, f - 112, 4.6);
  oval(g, '#6fd8ff', PX - 2.6, f - 114, 1.8);
  g.save();
  g.translate(PX - 1, f - 74);
  text(g, '#2a4a8a', 'L', 0, 0, 9);
  text(g, '#2a4a8a', 'U', 0, 9, 9);
  text(g, '#2a4a8a', 'M', 0, 18, 9);
  text(g, '#2a4a8a', 'E', 0, 27, 9);
  text(g, '#2a4a8a', 'N', 0, 36, 9);
  g.restore();
  return c;
}

/** Dampf aus den Ventilen: steigt kurz auf und legt sich als Schleier an den Fuß. */
function vapour() {
  const f = 37 * TS;
  for (let k = 0; k < 9; k++) {
    const q = (game.tm * 0.22 + k / 9) % 1,
      s = k % 2 ? 1 : -1;
    oval(
      cx,
      `rgba(236,242,255,${0.34 * Math.sin(q * Math.PI)})`,
      PX + s * (17 + q * (26 + k * 2)),
      f - 22 + q * 20 - (k % 3) * 2,
      4 + q * 9,
      3 + q * 4,
    );
  }
}

const blink = (x, y, off, lights, c = '#ff4060', r = 2) => {
  const on = (game.tm * 0.8 + off) % 1 < 0.35;
  oval(cx, on ? c : '#5a2030', x, y, r);
  if (on) lights.push([x, y, 24]);
};

// ---------- Landeplatz ----------
function landPad(g) {
  const x = LANDPAD.x * TS,
    y = LANDPAD.y * TS;
  oval(g, 'rgba(20,24,36,.4)', x, y, 58, 42);
  ring(g, '#e8ecf4', x, y, 54, 39, 2.4);
  ring(g, '#e0a030', x, y, 36, 25, 1.6);
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 4;
    line(
      g,
      '#e8ecf4',
      2,
      [x + Math.cos(a) * 38, y + Math.sin(a) * 27],
      [x + Math.cos(a) * 52, y + Math.sin(a) * 37],
    );
  }
  text(g, 'rgba(232,236,244,.85)', 'L 1', x, y + 36, 9);
  g.lineWidth = 1;
}

// ---------- Die Brücke von innen ----------
const RWD = ROOM.w * TS,
  WALL = (ROOM.wall + 1) * TS;
const WIN = { x: 78, y: 5, w: 180, h: 56 };
const CLOCK = { x: 20, y: 21, w: 50, h: 32 };
const CAM = { x: 266, y: 21, w: 50, h: 32 };
let bridge = null;

function paintBridge() {
  const [c, g] = sheet(0, 0, RWD, ROOM.h * TS);
  const R = rng(5),
    m = RWD / 2;
  // Wand mit Paneelen
  box(g, '#232a40', TS, 0, RWD - 2 * TS, WALL);
  for (let x = TS; x < RWD - TS; x += 30) box(g, 'rgba(120,140,190,.16)', x, 0, 1, WALL);
  box(g, '#3d4763', TS, WALL - 18, RWD - 2 * TS, 18);
  box(g, '#56617f', TS, WALL - 18, RWD - 2 * TS, 2);
  // Panoramafenster: Himmel, Erde, Mondgebirge, der Reaktor
  round(g, '#6b7690', WIN.x - 4, WIN.y - 4, WIN.w + 8, WIN.h + 8, 8);
  g.save();
  g.beginPath();
  g.roundRect(WIN.x, WIN.y, WIN.w, WIN.h, 5);
  g.clip();
  box(g, '#05070f', WIN.x, WIN.y, WIN.w, WIN.h);
  for (let k = 0; k < 90; k++)
    box(
      g,
      R() < 0.15 ? '#ffe9c0' : '#a8b8e0',
      WIN.x + R() * WIN.w,
      WIN.y + R() * 46,
      R() < 0.2 ? 1.4 : 0.8,
      0.8,
    );
  const ex = WIN.x + 48,
    ey = WIN.y + 25;
  oval(g, 'rgba(80,170,255,.18)', ex, ey, 24);
  const sea = g.createRadialGradient(ex - 8, ey - 8, 2, ex, ey, 20);
  sea.addColorStop(0, '#9fe0ff');
  sea.addColorStop(0.55, '#2f7fd0');
  sea.addColorStop(1, '#0a2450');
  oval(g, sea, ex, ey, 20);
  g.save();
  g.beginPath();
  g.arc(ex, ey, 20, 0, 7);
  g.clip();
  oval(g, '#4fae70', ex - 7, ey - 6, 8, 5);
  oval(g, '#4fae70', ex - 1, ey + 5, 5, 7);
  oval(g, 'rgba(255,255,255,.55)', ex + 2, ey - 11, 10, 2);
  oval(g, 'rgba(255,255,255,.4)', ex - 8, ey + 9, 9, 1.8);
  oval(g, 'rgba(2,6,24,.6)', ex + 14, ey + 9, 19, 21);
  g.restore();
  poly(g, '#6f6d7c', [
    [WIN.x, WIN.y + 46],
    [WIN.x + 26, WIN.y + 38],
    [WIN.x + 52, WIN.y + 45],
    [WIN.x + 88, WIN.y + 34],
    [WIN.x + 120, WIN.y + 43],
    [WIN.x + 160, WIN.y + 37],
    [WIN.x + WIN.w, WIN.y + 44],
    [WIN.x + WIN.w, WIN.y + WIN.h],
    [WIN.x, WIN.y + WIN.h],
  ]);
  poly(g, '#96949f', [
    [WIN.x, WIN.y + 51],
    [WIN.x + 60, WIN.y + 47],
    [WIN.x + 130, WIN.y + 50],
    [WIN.x + WIN.w, WIN.y + 47],
    [WIN.x + WIN.w, WIN.y + WIN.h],
    [WIN.x, WIN.y + WIN.h],
  ]);
  // Reaktorkuppel in der Ferne
  const rx = WIN.x + 132,
    ry = WIN.y + 48;
  oval(g, '#d8dce8', rx, ry, 17, 15);
  box(g, '#96949f', rx - 20, ry, 40, 9);
  box(g, '#c8d0e0', rx - 19, ry - 3, 38, 4);
  for (const s of [-1, 1]) box(g, '#8d97ac', rx + s * 23 - 1.4, ry - 14, 2.8, 15);
  g.restore();
  for (const q of [0.25, 0.5, 0.75]) box(g, '#6b7690', WIN.x + WIN.w * q - 1, WIN.y, 2, WIN.h);
  poly(g, 'rgba(255,255,255,.07)', [
    [WIN.x + 96, WIN.y],
    [WIN.x + 116, WIN.y],
    [WIN.x + 92, WIN.y + WIN.h],
    [WIN.x + 72, WIN.y + WIN.h],
  ]);
  // Bildschirme links und rechts, darunter das lange Wandpult
  for (const s of [CLOCK, CAM]) {
    round(g, '#6b7690', s.x - 3, s.y - 3, s.w + 6, s.h + 6, 3);
    box(g, '#070b16', s.x, s.y, s.w, s.h);
  }
  text(g, '#9fb0d0', 'START', CLOCK.x + 25, 61, 7);
  text(g, '#9fb0d0', 'KAMERA R-1', CAM.x + 25, 61, 7);
  poly(g, '#4c5672', [
    [TS + 2, WALL - 14],
    [RWD - TS - 2, WALL - 14],
    [RWD - TS, WALL + 2],
    [TS, WALL + 2],
  ]);
  box(g, '#2a3148', TS, WALL + 2, RWD - 2 * TS, 5);
  const LED = ['#5ae05a', '#40e0ff', '#ffd040', '#ff5a70', '#40e0ff'];
  for (let x = TS + 8, k = 0; x < RWD - TS - 8; x += 6, k++)
    if (Math.abs(x - m) > 16) {
      box(g, LED[(k * 3) % 5], x, WALL - 10 + (k % 2) * 4, 3, 1.6);
      if (k % 6 === 0) box(g, '#c8d0e0', x, WALL - 4, 5, 2);
    }
  // der Hebel für die Schleuse
  box(g, '#1a2038', m - 13, WALL - 12, 26, 13);
  box(g, '#e0a030', m - 13, WALL - 12, 26, 1.4);
  text(g, '#ffd98a', 'R-1', m + 6, WALL - 2.6, 6);
  // Boden: Leuchtbahn zum Eingang, runder Stand des Kommandos
  ring(g, 'rgba(64,224,255,.35)', m, 7.4 * TS, 40, 22, 1.4);
  oval(g, 'rgba(20,26,44,.45)', m, 7.4 * TS, 36, 19);
  for (const s of [-1, 1]) box(g, 'rgba(64,224,255,.4)', m + s * 12 - 0.7, 9 * TS, 1.4, 2 * TS);
  // Pulte der Besatzung, Bildschirme zu ihnen gedreht
  for (const x of [2 * TS, 14 * TS]) {
    const y = 6 * TS;
    box(g, 'rgba(0,0,0,.35)', x + 1, y + 13, 5 * TS - 2, 6);
    poly(g, '#56617f', [
      [x + 3, y - 2],
      [x + 5 * TS - 3, y - 2],
      [x + 5 * TS, y + 9],
      [x, y + 9],
    ]);
    box(g, '#2f3854', x, y + 9, 5 * TS, 7);
    for (let k = 0; k < 4; k++) {
      box(g, '#0c1424', x + 6 + k * 18, y - 9, 15, 11);
      box(g, ['#40e0ff', '#5ae05a', '#ffd040', '#40e0ff'][k], x + 8 + k * 18, y - 7, 8, 1);
      box(g, 'rgba(64,224,255,.6)', x + 8 + k * 18, y - 4, 11, 1);
      box(g, 'rgba(64,224,255,.35)', x + 8 + k * 18, y - 1.6, 6, 1);
    }
    for (let k = 0; k < 14; k++)
      box(g, k % 3 ? '#9fb0d0' : '#ff8a6a', x + 5 + k * 5.2, y + 4, 3, 1.4);
  }
  g.lineWidth = 1;
  return c;
}

/** Was auf der Brücke gerade los ist: ruhig, Alarm oder vorbei. */
const mood = () =>
  game.bridge?.alarm || (game.S.flags.sp_sola && !game.S.done.reactor)
    ? 'alarm'
    : game.S.done.reactor
      ? 'ok'
      : 'calm';

/** Kamerabild der Schleuse; in der Szene steht Morrhan davor und sieht herein. */
function camera(t) {
  const { x, y, w, h } = CAM,
    mx = x + w / 2,
    v = game.bridge?.cam,
    open = v === 'open' || (!v && mood() !== 'calm');
  cx.save();
  cx.beginPath();
  cx.rect(x, y, w, h);
  cx.clip();
  box(cx, '#2b3044', x, y, w, h);
  box(cx, '#4a5068', x, y + 24, w, 10);
  box(cx, '#646c88', mx - 17, y + 3, 34, 24);
  box(cx, '#07070d', mx - 13, y + 6, 26, 21);
  const gap = open ? Math.min(12, ((game.bridge?.at ?? -9) - t) * -9) : 0;
  box(cx, '#8d97ac', mx - 13 - gap, y + 6, 13, 21);
  box(cx, '#8d97ac', mx + gap, y + 6, 13, 21);
  box(cx, '#e0a030', mx - 2 - gap, y + 6, 1.6, 21);
  box(cx, '#e0a030', mx + 0.4 + gap, y + 6, 1.6, 21);
  if (v === 'mor') {
    // Mantel, graues Haar, violette Augen: Er steht dicht vor der Kamera
    poly(cx, '#0b0a12', [
      [mx - 19, y + h],
      [mx - 12, y + 22],
      [mx, y + 18],
      [mx + 12, y + 22],
      [mx + 19, y + h],
    ]);
    oval(cx, '#8a8894', mx, y + 12.5, 8.4, 9.4);
    oval(cx, '#b7a99c', mx, y + 14.5, 6.6, 7.6);
    box(cx, '#8a8894', mx - 6.4, y + 7.4, 12.8, 3);
    for (const s of [-1, 1]) {
      oval(cx, 'rgba(190,90,255,.45)', mx + s * 3, y + 14, 3.2);
      box(cx, '#e0a0ff', mx + s * 3 - 1, y + 13.2, 2, 1.6);
    }
    box(cx, '#6a5048', mx - 2, y + 19, 4, 0.9);
  }
  for (let k = 0; k < h; k += 2) box(cx, 'rgba(0,0,0,.18)', x, y + k, w, 1);
  if (mood() === 'alarm') {
    const q = (t * 0.5) % 1;
    box(cx, 'rgba(190,120,255,.18)', x, y + q * h, w, 3);
  }
  cx.restore();
  oval(cx, t % 1.4 < 0.7 ? '#ff4060' : '#5a2030', x + w - 4, y + 4, 1.4);
}

function clock(t) {
  const { x, y, w } = CLOCK,
    m = x + w / 2,
    s = mood();
  if (s === 'alarm') {
    const left = game.bridge?.t0 ? Math.max(0, 600 - (t - game.bridge.t0)) : 540;
    const mm = String(Math.floor(left / 60)).padStart(2, '0'),
      ss = String(Math.floor(left % 60)).padStart(2, '0');
    text(cx, t % 1 < 0.7 ? '#ff5a70' : '#a83048', `${mm}:${ss}`, m, y + 21, 15);
    text(cx, '#ff9aa8', 'START LÄUFT', m, y + 30, 6);
  } else if (s === 'ok') {
    text(cx, '#7af0a0', 'STABIL', m, y + 20, 12);
    text(cx, '#7af0a0', 'KEIN START', m, y + 30, 6);
  } else {
    text(cx, '#80e8ff', 'MORGEN', m, y + 17, 11);
    text(cx, '#80e8ff', '09:00 UHR', m, y + 28, 8);
  }
}

/** Kommandobrücke, lebendige Teile. */
export function bridgeFx(lights) {
  const t = game.tm,
    s = mood(),
    m = RWD / 2;
  clock(t);
  camera(t);
  // Glut am Reaktor, ruhig blau oder krank violett
  const p = 0.5 + Math.sin(t * (s === 'alarm' ? 5 : 1.5)) * 0.25,
    rx = WIN.x + 132;
  oval(cx, s === 'alarm' ? `rgba(180,90,255,${p})` : `rgba(130,230,255,${p})`, rx, WIN.y + 36, 5);
  if (s === 'alarm') {
    oval(cx, `rgba(180,90,255,${p * 0.25})`, rx, WIN.y + 34, 22, 14);
    // Warnlicht: langsam an und aus, kein Blitzen
    const a = 0.1 + 0.1 * Math.sin(t * 2.2);
    box(cx, `rgba(255,40,70,${a})`, TS, 0, RWD - 2 * TS, (ROOM.h - 1) * TS);
    for (const x of [m - 100, m + 100]) lights.push([x, 6, 70 + Math.sin(t * 2.2) * 30]);
  }
  // Hebel: oben, umgelegt, sobald die Schleuse offen ist
  const down = game.bridge ? game.bridge.cam === 'open' : s !== 'calm';
  line(cx, '#c8d0e0', 1.8, [m - 5, WALL - 4], [m - 5, down ? WALL + 2 : WALL - 14]);
  oval(cx, '#ff5a50', m - 5, down ? WALL + 3 : WALL - 15, 2.4);
  // Leuchtdioden
  for (let k = 0; k < 9; k++)
    if (Math.sin(t * 1.7 + k * 2.4) > 0.3)
      box(cx, 'rgba(255,255,255,.7)', 30 + k * 34 + (k === 4 ? 24 : 0), WALL - 6, 3, 1.6);
  cx.lineWidth = 1;
  lights.push([WIN.x + 48, 30, 80], [rx, 40, 60], [m, 60, 90], [m, 7.4 * TS, 80]);
  lights.push([CLOCK.x + 25, 26, 56], [CAM.x + 25, 26, 56], [72, 6 * TS, 62], [264, 6 * TS, 62]);
  lights.push([m, 11 * TS, 50]);
}

// ---------- Anschluss ----------

/** Feste Bauten der Station; liefert true, wenn hier gezeichnet wurde. */
export function drawLumen(g, l) {
  const x = l.x * TS,
    y = l.y * TS;
  if (l.k === 'starfloor') starFloor(g);
  else if (l.k === 'launchbutton') launchButton(g, x, y);
  else if (l.k === 'bridge') bridgeFront(g);
  else if (l.k === 'launchpad') launchPad(g);
  else if (l.k === 'landpad') landPad(g);
  else if (l.k === 'fueltanks') tanks(g, x, y);
  else if (l.k === 'floodlight') flood(g, x, y);
  else if (l.k === 'in_bridge') g.drawImage((bridge ||= paintBridge()), 0, 0, RWD, ROOM.h * TS);
  else return false;
  return true;
}

/** Hohes, das Lio verdecken kann: Rakete mit Turm, Erde im Atrium. */
export function lumenTall(list, lights) {
  list.push([
    37 * TS - 2,
    () => {
      rocketImg ||= paintRocket();
      cx.drawImage(rocketImg, RX, RY, RW, RH);
      vapour();
      blink(PAD.tower * TS + 16, 37 * TS - 161, 0, lights);
      blink(PX, 37 * TS - 159, 0.5, lights, '#ff4060', 1.4);
      lights.push([PX, 32 * TS, 90], [PX, 38 * TS, 80]);
    },
  ]);
  list.push([43 * TS - 6, () => earth(lights)]);
}

/** Über den Köpfen: Glaskuppel, Lampen an Masten und Brücke. */
export function lumenSky(lights) {
  dome();
  for (const [x, y] of FLOODS) {
    const a = x * TS + 8,
      b = y * TS - 37;
    oval(cx, 'rgba(255,250,215,.16)', a, b, 13);
    lights.push([a, b, 60]);
  }
  const m = BX + BW / 2,
    foot = BY + BH;
  blink(m - 56, foot - 137, 0.2, lights);
  if (mood() === 'alarm')
    oval(cx, `rgba(255,60,80,${0.16 + 0.12 * Math.sin(game.tm * 2.2)})`, m, foot - 72, 74, 17);
  lights.push([m, foot - 14, 46], [m - 40, foot - 72, 60], [m + 40, foot - 72, 60]);
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    blink(
      LANDPAD.x * TS + Math.cos(a) * 54,
      LANDPAD.y * TS + Math.sin(a) * 39,
      k / 6,
      lights,
      '#ffd040',
      1.6,
    );
  }
}
