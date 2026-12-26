/**
 * Volthafen: Festbühne mit Riesenglühbirne und Schalthebel, Hütten des Armenviertels, Feuer im Fass, Wäsche im Wind.
 * Das Podest liegt in der Kachelschicht, die Rückwand mit der Birne wird nach y einsortiert (`volthafenTall`).
 */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { BARREL, LINES, TRIBUNE as T } from '../world/volthafen.js';
import { sheet } from './sheet.js';
import { cx } from './view.js';
import { lampLit } from './voltnight.js';

const box = (g, c, x, y, w, h) => ((g.fillStyle = c), g.fillRect(x, y, w, h));
const oval = (g, c, x, y, a, b) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, 7);
  g.fill();
};
const poly = (g, c, pts) => {
  g.fillStyle = c;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.fill();
};

// ---------- Festbühne ----------
const X0 = T.x * TS,
  MX = T.cx * TS,
  TOP = T.y * TS + 6,
  EDGE = (T.y + T.h) * TS - 13,
  FOOT = (T.y + T.h) * TS;

/** Podest: Bretter, Teppich, Stufen, Tuch mit Rosetten an der Vorderkante. */
export function drawTribune(g) {
  box(g, 'rgba(0,0,0,.35)', X0 - 1, FOOT - 1, T.w * TS + 4, 5);
  box(g, '#3a2418', X0, TOP, T.w * TS, FOOT - TOP);
  for (let y = TOP; y < EDGE; y += 5) {
    box(g, '#8a5c38', X0 + 1, y, T.w * TS - 2, 4.4);
    for (let k = 0; k < 4; k++)
      box(g, '#5e3c22', X0 + 9 + ((k * 31 + y * 7) % (T.w * TS - 14)), y, 0.8, 4.4);
  }
  box(g, '#7a1f2c', MX - 13, TOP, 26, EDGE - TOP);
  box(g, '#a83040', MX - 11, TOP, 22, EDGE - TOP);
  box(g, '#d8a840', MX - 11, TOP, 1, EDGE - TOP);
  box(g, '#d8a840', MX + 10, TOP, 1, EDGE - TOP);
  box(g, '#c89a58', X0, EDGE, T.w * TS, 1.8);
  box(g, '#1f2c48', X0 + 1, EDGE + 1.8, T.w * TS - 2, FOOT - EDGE - 2);
  for (let k = 0; k < 7; k++) {
    const a = X0 + 1 + k * 15.8;
    if (k === 3) continue;
    g.fillStyle = k % 2 ? '#c9973a' : '#e8dcc0';
    g.beginPath();
    g.arc(a + 7.9, EDGE + 1.8, 7.4, 0, Math.PI);
    g.fill();
    g.fillStyle = k % 2 ? '#8a2a38' : '#2f4a78';
    g.beginPath();
    g.arc(a + 7.9, EDGE + 1.8, 4.6, 0, Math.PI);
    g.fill();
  }
  // Stufen in der Mitte
  for (let k = 0; k < 3; k++) {
    box(g, '#6a4428', MX - 14, EDGE + 1 + k * 4.4, 28, 4.4);
    box(g, '#a87848', MX - 14, EDGE + 1 + k * 4.4, 28, 2);
    box(g, '#a83040', MX - 11, EDGE + 1 + k * 4.4, 22, 3);
  }
}

const BX = X0 - 14,
  BY = 32.4 * TS,
  BW = T.w * TS + 28,
  BH = TOP + 4 - BY;
let back = null;
/** Rückwand: gestufte Türme, Samt, Strahlenkranz und der Sockel der Glühbirne. */
function paintBack() {
  const [c, g] = sheet(BX, BY, BW, BH),
    wall = 35.4 * TS,
    foot = TOP + 3;
  for (const s of [-1, 1])
    for (const [k, [w, up]] of [
      [20, 0],
      [14, 9],
      [8, 17],
    ].entries()) {
      const a = MX + s * (T.w * TS * 0.5 - 4) - w / 2;
      box(g, ['#2a3450', '#34406a', '#46548a'][k], a, wall - up, w, foot - wall + up);
      box(g, '#d8a840', a, wall - up, w, 1.4);
      box(g, 'rgba(255,255,255,.12)', a, wall - up, 2, foot - wall + up);
    }
  const a = X0 + 12,
    w = T.w * TS - 24;
  box(g, '#141a30', a, wall + 2, w, foot - wall - 2);
  // Strahlen hinter der Bühne
  g.save();
  g.beginPath();
  g.rect(a + 2, wall + 4, w - 4, foot - wall - 6);
  g.clip();
  box(g, '#22305a', a, wall, w, 60);
  for (let k = 0; k < 13; k++) {
    const r = Math.PI + ((k + 0.5) / 13) * Math.PI;
    if (k % 2) continue;
    poly(g, '#3a4c86', [
      [MX, foot],
      [MX + Math.cos(r - 0.11) * 90, foot + Math.sin(r - 0.11) * 90],
      [MX + Math.cos(r + 0.11) * 90, foot + Math.sin(r + 0.11) * 90],
    ]);
  }
  g.restore();
  // Samtvorhänge
  for (const s of [-1, 1])
    for (let k = 0; k < 4; k++)
      box(
        g,
        k % 2 ? '#a02c3c' : '#7e2030',
        MX + s * (w / 2 - 4 - k * 5) - 2.5,
        wall + 3,
        5,
        foot - wall - 3 - k * 3,
      );
  box(g, '#d8a840', a - 2, wall, w + 4, 2.4);
  box(g, '#8a6420', a - 2, wall + 2.4, w + 4, 1);
  // Blitz in Gold
  const z = wall + 16;
  poly(g, '#f0c860', [
    [MX + 3, z - 9],
    [MX - 6, z + 2],
    [MX - 0.5, z + 2],
    [MX - 3, z + 10],
    [MX + 6, z - 2],
    [MX + 0.5, z - 2],
  ]);
  // Sockel und Fassung der Birne
  box(g, '#3a4260', MX - 17, wall - 5, 34, 6);
  box(g, '#d8a840', MX - 17, wall - 5, 34, 1.4);
  for (let k = 0; k < 3; k++) {
    box(g, '#b08a48', MX - 6, wall - 13 + k * 3, 12, 2.4);
    box(g, '#e6c888', MX - 6, wall - 13 + k * 3, 12, 0.8);
  }
  return c;
}

/** Die Riesenbirne: dunkles Glas, bis Edda den Hebel umlegt; nach dem Kraftwerk wieder dunkel. */
function bulb(lights) {
  const x = T.bulb.x * TS,
    y = T.bulb.y * TS - 9,
    t = game.tm,
    lit = lampLit(T.bulb.x, T.bulb.y),
    age = lit && game.voltAt ? Math.max(0, 1 - (t - game.voltAt) / 1.6) : 0;
  const glow = lit ? 0.85 + Math.sin(t * 2.2) * 0.05 + age * 0.5 : 0;
  if (lit) {
    const g = cx.createRadialGradient(x, y, 4, x, y, 46 + age * 60);
    g.addColorStop(0, `rgba(255,232,150,${0.6 * glow})`);
    g.addColorStop(1, 'rgba(255,190,80,0)');
    cx.fillStyle = g;
    cx.fillRect(x - 110, y - 110, 220, 220);
    lights.push([x, y, 130 + age * 160], [x, y + 60, 90]);
  }
  const glass = lit ? '#fff0b4' : '#5c6680';
  oval(cx, lit ? '#e8b850' : '#39415a', x, y, 14, 14.4);
  oval(cx, glass, x, y, 12.8, 13.2);
  poly(cx, glass, [
    [x - 10, y + 7],
    [x - 5.4, y + 16],
    [x + 5.4, y + 16],
    [x + 10, y + 7],
  ]);
  cx.strokeStyle = lit ? '#ff9a30' : '#2a2f40';
  cx.lineWidth = lit ? 1.6 : 1;
  cx.beginPath();
  cx.moveTo(x - 3, y + 15);
  cx.lineTo(x - 5, y + 2);
  for (let k = 0; k <= 6; k++) cx.lineTo(x - 5 + k * 1.7, y + (k % 2 ? -5 : 1));
  cx.lineTo(x + 3, y + 15);
  cx.stroke();
  oval(cx, `rgba(255,255,255,${lit ? 0.8 : 0.25})`, x - 5.4, y - 5.6, 2.6, 3.6);
}

/** Schalthebel rechts auf dem Podest; `game.lever` ist der Zeitpunkt des Umlegens. */
function lever() {
  const x = T.lever.x * TS,
    y = T.lever.y * TS + 6,
    done = game.S.flags.el_arr && !game.leverUp,
    q = game.lever ? Math.min(1, (game.tm - game.lever) / 0.35) : done ? 1 : 0;
  box(cx, 'rgba(0,0,0,.3)', x - 7, y + 1, 16, 3);
  box(cx, '#3a3e4c', x - 6, y - 13, 12, 15);
  box(cx, '#5c6276', x - 6, y - 13, 12, 2);
  box(cx, '#d8a840', x - 4, y - 9, 8, 1.2);
  box(cx, '#d8a840', x - 4, y - 5, 8, 1.2);
  const a = -Math.PI / 2 - 0.7 + q * 1.9;
  cx.strokeStyle = '#c9ccd6';
  cx.lineWidth = 2.2;
  cx.beginPath();
  cx.moveTo(x, y - 11);
  cx.lineTo(x + Math.cos(a) * 13, y - 11 + Math.sin(a) * 13);
  cx.stroke();
  oval(cx, '#d83a34', x + Math.cos(a) * 14, y - 11 + Math.sin(a) * 14, 2.8, 2.8);
  if (game.lever && game.tm - game.lever < 0.9)
    for (let k = 0; k < 5; k++)
      box(
        cx,
        k % 2 ? '#fff6c8' : '#8fd8ff',
        x + Math.sin(k * 9 + game.tm * 50) * 9,
        y - 12 + Math.cos(k * 5 + game.tm * 43) * 8,
        1.6,
        1.6,
      );
}

/** Rückwand und Hebel nach y einsortieren, damit Edda davor und Lio dahinter stehen kann. */
export function volthafenTall(list, lights) {
  list.push([
    T.y * TS + 4,
    () => {
      back ||= paintBack();
      cx.drawImage(back, BX, BY, BW, BH);
      bulb(lights);
    },
  ]);
  list.push([T.lever.y * TS, lever]);
  // Wäsche hängt zwischen den Hütten, höher als die Leute
  LINES.forEach(([ax, ay, bx, by], n) =>
    list.push([Math.max(ay, by) * TS + 4, () => washing(ax * TS, ay * TS, bx * TS, by * TS, n)]),
  );
  list.push([(BARREL.y + 1) * TS - 4, () => barrel(lights)]);
}

// ---------- Armenviertel ----------
const PLANK = ['#5a4632', '#4e4234', '#64503a', '#54402c'];
const TIN = ['#7a8086', '#8a5a40', '#6a7278', '#94683e'];

/** Hütte aus Brettern, Blech und Planen; `v` wählt Farben und Flickwerk. Kein Licht außer einer Kerze. */
export function drawHut(g, l) {
  const x = l.x * TS,
    y = l.y * TS,
    w = l.fw * TS,
    v = l.v || 0;
  const p = PLANK[v % 4],
    tin = TIN[(v * 3 + 1) % 4];
  box(g, 'rgba(0,0,0,.34)', x, y + 29, w + 1, 4);
  box(g, '#1c140e', x + 1, y + 4, w - 2, 27);
  for (let a = x + 2, k = 0; a < x + w - 3; a += 4.6, k++) {
    box(g, k % 3 === 1 ? '#3e3226' : p, a, y + 5 + ((k * 7 + v) % 3), 4.1, 26 - ((k * 7 + v) % 3));
    box(g, 'rgba(255,230,190,.12)', a, y + 7, 0.8, 23);
  }
  // Tür: Tuch oder Bretter
  const dx = x + (v % 2 ? w - 15 : 6);
  box(g, '#120c08', dx, y + 14, 9, 17);
  if (v % 3 === 0) {
    box(g, '#6a3a34', dx, y + 14, 6, 16);
    box(g, '#7e4a40', dx + 2, y + 14, 1.4, 16);
  } else {
    box(g, '#6e5840', dx + 0.6, y + 15, 7.8, 16);
    box(g, '#4a3a28', dx + 0.6, y + 20, 7.8, 1.2);
  }
  // Fenster mit Kerze
  const fx = x + (v % 2 ? 5 : w - 12);
  box(g, '#2a2018', fx - 1, y + 13, 8, 8);
  box(g, v % 2 ? '#e09a40' : '#1c242a', fx, y + 14, 6, 6);
  if (v % 2) box(g, '#fff0b0', fx + 2.4, y + 16, 1.4, 3);
  box(g, '#4a3a28', fx + 2.6, y + 14, 0.8, 6);
  // Dach: Wellblech, schief, mit Flicken und Steinen
  const s = v % 2 ? 3 : -3;
  poly(g, 'rgba(0,0,0,.4)', [
    [x - 1, y + 8],
    [x + w + 1, y + 8],
    [x + w + 1, y + 10.5],
    [x - 1, y + 10.5],
  ]);
  poly(g, tin, [
    [x - 2, y - 3 + s],
    [x + w + 2, y - 3 - s],
    [x + w + 2, y + 8],
    [x - 2, y + 8],
  ]);
  for (let a = 1; a < w; a += 4)
    box(g, 'rgba(0,0,0,.2)', x + a, y - 2 + s * (1 - (2 * a) / w), 1.2, 10 - s * (1 - (2 * a) / w));
  box(g, '#a05a34', x + ((v * 11) % (w - 14)) + 3, y + 0.5, 9, 5);
  box(g, 'rgba(0,0,0,.25)', x + ((v * 11) % (w - 14)) + 3, y + 5, 9, 0.8);
  if (v % 3 === 1) box(g, '#3e5a56', x + w - 14, y - 1, 13, 8);
  oval(g, '#8c8880', x + w * 0.7, y + 1, 2.4, 1.8);
  // Ofenrohr
  if (v % 2 === 0) {
    box(g, '#33343a', x + w - 8, y - 11, 3.4, 10);
    box(g, '#4c4e56', x + w - 9, y - 12, 5.4, 2);
  }
  // Kisten an der Seite
  if (l.fw > 2) {
    box(g, '#5c4630', x + w / 2 - 2, y + 23, 9, 8);
    box(g, '#7a6042', x + w / 2 - 2, y + 23, 9, 2);
  }
}

export function drawSlum(g, l) {
  const x = l.x * TS,
    y = l.y * TS;
  if (l.k === 'puddle') {
    oval(g, 'rgba(20,26,34,.7)', x + 8, y + 9, 9, 4);
    oval(g, 'rgba(120,150,170,.35)', x + 6, y + 8, 4, 1.4);
  } else if (l.k === 'pump') {
    box(g, 'rgba(0,0,0,.3)', x + 2, y + 13, 13, 3);
    box(g, '#3e4a46', x + 6, y - 4, 4, 18);
    box(g, '#586660', x + 6, y - 4, 1.4, 18);
    box(g, '#3e4a46', x + 9, y, 5, 2.4);
    box(g, '#3e4a46', x + 12, y + 1, 2, 4);
    box(g, '#6a7a74', x + 2, y - 6, 9, 1.8);
    box(g, '#6a5238', x + 9, y + 9, 6, 5);
  } else {
    // Gerümpel: Kisten, Rad, Blech
    box(g, 'rgba(0,0,0,.3)', x + 1, y + 13, 14, 3);
    box(g, '#6a5238', x + 1, y + 4, 9, 10);
    box(g, '#4c3a26', x + 1, y + 8, 9, 1);
    box(g, '#7c868c', x + 7, y - 1, 7, 9);
    oval(g, '#2c241c', x + 11.5, y + 10.5, 4.4, 4.4);
    oval(g, '#7a6248', x + 11.5, y + 10.5, 3, 3);
    oval(g, '#2c241c', x + 11.5, y + 10.5, 1, 1);
  }
}

const CLOTH = ['#b8b0a0', '#7a5a54', '#8a9296', '#a08a5a', '#c4bcb0', '#5a6a6a'];
function washing(ax, ay, bx, by, n) {
  const t = game.tm;
  for (const [x, y] of [
    [ax, ay],
    [bx, by],
  ])
    box(cx, '#4a3826', x - 1, y - 25, 2, 28);
  const at = (q) => [ax + (bx - ax) * q, ay - 23 + (by - ay) * q + Math.sin(q * Math.PI) * 5];
  cx.strokeStyle = '#a89c84';
  cx.lineWidth = 0.7;
  cx.beginPath();
  for (let q = 0; q <= 1.001; q += 0.1) cx.lineTo(...at(q));
  cx.stroke();
  const m = Math.floor((bx - ax) / 14);
  for (let k = 0; k < m; k++) {
    const [x, y] = at((k + 0.7) / (m + 0.4)),
      s = Math.sin(t * 1.4 + k * 1.3 + n) * 1.6,
      h = 8 + ((k * 5 + n * 3) % 4) * 2;
    poly(cx, CLOTH[(k * 2 + n) % 6], [
      [x - 4.4, y],
      [x + 4.4, y],
      [x + 4.4 + s, y + h],
      [x - 4.4 + s, y + h],
    ]);
    box(cx, 'rgba(0,0,0,.14)', x - 4.4 + s * 0.5, y + h * 0.5, 8.8, 1);
  }
}

function barrel(lights) {
  const x = BARREL.x * TS + 8,
    y = BARREL.y * TS + 14,
    t = game.tm;
  oval(cx, 'rgba(0,0,0,.35)', x, y, 8, 3);
  box(cx, '#4a3a34', x - 6, y - 14, 12, 14);
  box(cx, '#6a5048', x - 6, y - 14, 2, 14);
  for (const a of [-11, -5]) box(cx, '#2e2420', x - 6, y + a, 12, 1.4);
  for (let k = 0; k < 3; k++) box(cx, '#ff9a3a', x - 4 + k * 3.4, y - 8.6, 1.6, 2);
  oval(cx, '#201410', x, y - 14, 6, 2.2);
  for (let k = 0; k < 5; k++) {
    const h = 9 + Math.sin(t * 9 + k * 2.4) * 3 - Math.abs(k - 2) * 2;
    poly(cx, k % 2 ? '#ffd060' : '#ff8a30', [
      [x - 5 + k * 2, y - 13],
      [x - 4 + k * 2 + Math.sin(t * 7 + k) * 1.4, y - 14 - h],
      [x - 2 + k * 2, y - 13],
    ]);
  }
  for (let k = 0; k < 4; k++) {
    const p = (t * 0.5 + k / 4) % 1;
    box(
      cx,
      `rgba(255,170,70,${1 - p})`,
      x + Math.sin(t * 2 + k * 5) * 6,
      y - 20 - p * 26,
      1.2,
      1.2,
    );
  }
  lights.push([x, y - 16, 84 + Math.sin(t * 8) * 4]);
}

/** Beim Fest: Fäden aus Licht ziehen der Frau neben Lio die Erinnerung aus dem Kopf, hinauf in die Birne. */
export function volthafenFx() {
  const s = game.sip;
  if (!s) return;
  const q = Math.min(1, (game.tm - s.t) / 1.2),
    x0 = s.x * TS,
    y0 = s.y * TS - 14,
    x1 = T.bulb.x * TS,
    y1 = T.bulb.y * TS;
  for (let k = 0; k < 44; k++) {
    const p = (k / 44 + game.tm * 0.22) % 1;
    if (p > q) continue;
    const b = Math.sin(p * Math.PI);
    box(
      cx,
      k % 3 ? `rgba(150,215,255,${0.7 * b + 0.3})` : `rgba(255,255,255,${0.7 * b + 0.3})`,
      x0 + (x1 - x0) * p + Math.sin(p * 9 + game.tm * 2 + (k % 3) * 2) * 6 * b,
      y0 + (y1 - y0) * p,
      2.4,
      2.4,
    );
  }
}
