/**
 * Die Arena von Aurelia: Ränge, Sand, Ehrenloge und Bogenfassade als ein vorgezeichnetes Bild,
 * dazu live das Publikum, Wimpel, Feuerschalen und das Tor mit dem Fallgitter.
 * Maße in world/arena.js; `game.crowd` (0–1) sagt, wie sehr die Ränge toben.
 */
import { RES, TS } from '../core/config.js';
import { rng } from '../core/rng.js';
import { game } from '../core/state.js';
import { ARENA as A } from '../world/arena.js';
import { cx } from './view.js';

/** Bildausschnitt in Weltpixeln. */
const X0 = 1 * TS,
  Y0 = 20.5 * TS,
  W = 25 * TS,
  H = 24 * TS;
const MX = A.x * TS;
const TIERS = 6;
/** Wie hoch die Brüstung hinter dem Sand steht. */
const WALL = 13;

/** Ellipse der Stufe `t`: 0 = Außenkante, 1 = Brüstung. */
const ring = (t) => {
  const y1 = A.y * TS - WALL / 2,
    r1 = A.ry * TS + WALL / 2;
  return {
    y: A.Y * TS + (y1 - A.Y * TS) * t,
    rx: (A.RX + (A.rx - A.RX) * t) * TS,
    ry: A.RY * TS + (r1 - A.RY * TS) * t,
  };
};
const oval = (g, e, a0 = 0, a1 = Math.PI * 2) => {
  g.beginPath();
  g.ellipse(MX, e.y, e.rx, e.ry, 0, a0, a1);
};
const at = (t, a) => {
  const e = ring(t);
  return [MX + Math.cos(a) * e.rx, e.y + Math.sin(a) * e.ry];
};

function sheet() {
  const c = document.createElement('canvas');
  c.width = W * RES;
  c.height = H * RES;
  const g = c.getContext('2d');
  g.scale(RES, RES);
  g.translate(-X0, -Y0);
  return [c, g];
}
const blit = (g, c) => g.drawImage(c, X0, Y0, W, H);

/** Winkel der Treppen zwischen den Blöcken. */
const STAIRS = [0.42, 0.95, 2.19, 2.72, 3.6, 4.1, 5.32, 5.82];
/** Halbe Breite von Loge und Torschneise in Pixeln. */
const BOX = 44,
  GATE = 1.5 * TS;

/** Bogenfassade der Südseite: zwei Geschosse mit Pilastern, Bögen, Statuen und Gesimsen. */
function facade(g) {
  const e = ring(0),
    h = A.H * TS;
  const top = (x) => e.y + e.ry * Math.sqrt(Math.max(0, 1 - ((x - MX) / e.rx) ** 2));
  // Schlagschatten und Mauer, zur Seite hin dunkler
  g.fillStyle = 'rgba(30,20,40,.28)';
  g.beginPath();
  g.ellipse(MX + 3, e.y + h + 6, e.rx + 5, e.ry, 0, 0, Math.PI);
  g.fill();
  for (let x = MX - e.rx; x < MX + e.rx; x++) {
    const y = top(x + 0.5),
      k = Math.abs(x - MX) / e.rx;
    g.fillStyle = `hsl(36,${34 - k * 8}%,${72 - k * 26 - (x > MX ? 5 : 0)}%)`;
    g.fillRect(x, y - 1, 1.2, h + 1);
  }
  const N = 22;
  for (let i = 0; i < N; i++) {
    const x0 = MX - Math.cos((i / N) * Math.PI) * e.rx,
      x1 = MX - Math.cos(((i + 1) / N) * Math.PI) * e.rx,
      w = x1 - x0,
      xm = (x0 + x1) / 2,
      y = top(xm);
    // Pilaster mit Kapitell
    g.fillStyle = '#efe2c4';
    g.fillRect(x0 - 1, top(x0) + 2, Math.min(2.4, w * 0.25), h - 2);
    if (w < 3) continue;
    for (const [oy, oh] of [
      [4, 13],
      [21, 16],
    ]) {
      const aw = w * 0.56;
      g.fillStyle = '#f4e8cc';
      g.beginPath();
      g.roundRect(xm - aw / 2 - 1, y + oy - 1, aw + 2, oh + 1, [aw, aw, 0, 0]);
      g.fill();
      g.fillStyle = oy < 10 ? '#4a3345' : '#33222f';
      g.beginPath();
      g.roundRect(xm - aw / 2, y + oy, aw, oh, [aw, aw, 0, 0]);
      g.fill();
      if (oy < 10 && w > 9) {
        // Statue im oberen Bogen
        g.fillStyle = '#d9cdb4';
        g.fillRect(xm - 1.5, y + oy + 5, 3, 8);
        g.beginPath();
        g.arc(xm, y + oy + 4, 1.6, 0, 7);
        g.fill();
        g.fillStyle = '#a2937e';
        g.fillRect(xm - 2.5, y + oy + 11.5, 5, 1.5);
      }
    }
  }
  // Gesimse und Sockel folgen der Rundung
  for (const [dy, lw, c] of [
    [0, 4, '#f6ecd2'],
    [2.5, 1, '#8f7a5c'],
    [19, 2.6, '#f0e3c5'],
    [21, 0.8, '#8f7a5c'],
    [h, 3, '#a8946f'],
  ]) {
    g.strokeStyle = c;
    g.lineWidth = lw;
    g.beginPath();
    g.ellipse(MX, e.y + dy, e.rx, e.ry, 0, 0, Math.PI);
    g.stroke();
  }
  // Rote Banner mit Flamme
  for (const a of [0.68, 1.02, 2.12, 2.46]) {
    const x = MX + Math.cos(a) * e.rx,
      y = top(x) + 1;
    g.fillStyle = '#7a1826';
    g.fillRect(x - 4, y, 8, 27);
    g.fillStyle = '#a32636';
    g.fillRect(x - 4, y, 5.5, 25);
    g.fillStyle = '#e8b84a';
    g.fillRect(x - 5, y - 1, 10, 1.6);
    g.beginPath();
    g.moveTo(x, y + 7);
    g.quadraticCurveTo(x + 4, y + 13, x, y + 16);
    g.quadraticCurveTo(x - 4, y + 13, x, y + 7);
    g.fill();
  }
}

function seats(g) {
  const r = rng(77);
  oval(g, ring(0));
  g.fillStyle = '#e9dcbc';
  g.fill();
  for (let i = 0; i < TIERS; i++) {
    const t = (i + 0.35) / TIERS,
      e = ring(t);
    // Setzstufe im Schatten, Trittfläche im Licht
    oval(g, e);
    g.fillStyle = i % 2 ? '#a8946f' : '#9f8a67';
    g.fill();
    oval(g, { ...ring(t + 0.045), y: ring(t).y + 1.6 });
    g.fillStyle = ['#dccca6', '#d4c39c', '#cdbb93', '#c6b38b', '#bfab83', '#b8a37b'][i];
    g.fill();
    // Fugen
    g.strokeStyle = 'rgba(90,66,44,.25)';
    g.lineWidth = 0.6;
    for (let k = 0; k < 60; k++) {
      const a = r() * Math.PI * 2;
      g.beginPath();
      g.moveTo(...at(t, a));
      g.lineTo(...at(t + 0.12, a));
      g.stroke();
    }
  }
  // Licht von links oben, Schatten in der rechten Hälfte
  const sh = g.createLinearGradient(MX - A.RX * TS, 0, MX + A.RX * TS, 0);
  sh.addColorStop(0, 'rgba(255,240,200,.14)');
  sh.addColorStop(0.55, 'rgba(60,30,50,0)');
  sh.addColorStop(1, 'rgba(60,30,50,.3)');
  oval(g, ring(0));
  g.fillStyle = sh;
  g.fill();
  // Treppen
  for (const a of STAIRS)
    for (let k = 0; k < 14; k++) {
      const [x, y] = at(0.06 + (k / 14) * 0.92, a);
      g.fillStyle = k % 2 ? '#8f7a5a' : '#f2e7cb';
      g.fillRect(x - 3.5, y - 1, 7, 2.4);
    }
  // Krone der Außenmauer
  g.strokeStyle = '#f6ecd2';
  g.lineWidth = 4;
  oval(g, ring(0.012));
  g.stroke();
  g.strokeStyle = '#8a7556';
  g.lineWidth = 1;
  oval(g, ring(0.045));
  g.stroke();
}

function sand(g) {
  const S = { y: A.y * TS, rx: A.rx * TS, ry: A.ry * TS };
  // Brüstung: Mauer mit Goldlinie
  oval(g, ring(1));
  g.fillStyle = '#6d4a3e';
  g.fill();
  oval(g, { ...S, y: S.y - 3 });
  g.fillStyle = '#4c3230';
  g.fill();
  g.strokeStyle = '#f0e3c5';
  g.lineWidth = 2.6;
  oval(g, ring(1));
  g.stroke();
  g.strokeStyle = '#d9a441';
  g.lineWidth = 1;
  oval(g, { ...ring(1), y: ring(1).y + 3 }, Math.PI, Math.PI * 2);
  g.stroke();
  // Sand
  const gr = g.createRadialGradient(MX, S.y, 10, MX, S.y, S.rx);
  gr.addColorStop(0, '#e6cf9a');
  gr.addColorStop(1, '#c9aa74');
  oval(g, S);
  g.fillStyle = gr;
  g.fill();
  g.save();
  oval(g, S);
  g.clip();
  // geharkte Bahnen
  g.lineWidth = 0.7;
  for (let k = 1; k < 13; k++) {
    g.strokeStyle = k % 2 ? 'rgba(140,100,60,.2)' : 'rgba(255,244,210,.25)';
    oval(g, { y: S.y, rx: (S.rx * k) / 13, ry: (S.ry * k) / 13 });
    g.stroke();
  }
  const r = rng(41);
  for (let k = 0; k < 260; k++) {
    g.fillStyle = k % 3 ? 'rgba(120,84,50,.28)' : 'rgba(255,246,214,.4)';
    g.fillRect(MX + (r() * 2 - 1) * S.rx, S.y + (r() * 2 - 1) * S.ry, 1 + r(), 0.8);
  }
  // alte Blutflecken und Schleifspuren
  for (const [x, y, s] of [
    [-62, -22, 9],
    [48, 26, 11],
    [74, -14, 7],
    [-30, 44, 8],
    [16, -38, 6],
  ]) {
    g.fillStyle = 'rgba(96,26,22,.24)';
    g.beginPath();
    g.ellipse(MX + x, S.y + y, s, s * 0.5, 0.3, 0, 7);
    g.ellipse(MX + x + s, S.y + y + 2, s * 0.4, s * 0.2, 0, 0, 7);
    g.fill();
    g.fillRect(MX + x, S.y + y - 1, s * 2.6, 1.4);
  }
  // Falltüren
  for (const [x, y] of [
    [-54, 14],
    [54, -4],
  ]) {
    g.fillStyle = '#5a3d28';
    g.fillRect(MX + x - 11, S.y + y - 8, 22, 16);
    g.fillStyle = '#80583a';
    for (let k = 0; k < 4; k++) g.fillRect(MX + x - 10 + k * 5.1, S.y + y - 7, 4.4, 14);
    g.fillStyle = '#33272a';
    g.fillRect(MX + x - 10, S.y + y - 5, 20, 1.6);
    g.fillRect(MX + x - 10, S.y + y + 3, 20, 1.6);
  }
  // Schatten der Brüstung
  g.strokeStyle = 'rgba(50,24,34,.3)';
  g.lineWidth = 9;
  oval(g, { ...S, y: S.y - 1 }, Math.PI, Math.PI * 2);
  g.stroke();
  g.restore();
}

/** Dunkle Tür mit Steinrahmen und halb hochgezogenem Gitter (x = Mitte, y = Schwelle). */
function door(g, x, y, w, h) {
  g.fillStyle = '#f0e3c5';
  g.beginPath();
  g.roundRect(x - w / 2 - 3, y - h - 3, w + 6, h + 3, [w * 0.6, w * 0.6, 0, 0]);
  g.fill();
  g.fillStyle = '#1b1118';
  g.beginPath();
  g.roundRect(x - w / 2, y - h, w, h, [w * 0.5, w * 0.5, 0, 0]);
  g.fill();
  g.fillStyle = '#6a6470';
  for (let k = 0; k < 4; k++)
    g.fillRect(x - w / 2 + 2 + (k * (w - 5)) / 3, y - h + 2, 1.2, h * 0.42);
}

/** Ehrenloge im Norden: Podest, Thron, Säulen und rotes Zeltdach. */
function lodge(g) {
  const y = (A.y - A.ry) * TS,
    top = y - 62;
  g.fillStyle = 'rgba(40,20,30,.3)';
  g.fillRect(MX - BOX + 3, top + 12, BOX * 2 + 3, 50);
  g.fillStyle = '#5a1c28';
  g.fillRect(MX - BOX, top + 12, BOX * 2, 36);
  g.fillStyle = '#3a121c';
  g.fillRect(MX - BOX, top + 12, BOX * 2, 9);
  // Brüstung mit Relief
  g.fillStyle = '#f2e7cb';
  g.fillRect(MX - BOX - 2, top + 44, BOX * 2 + 4, 12);
  g.fillStyle = '#cbb68c';
  g.fillRect(MX - BOX - 2, top + 53, BOX * 2 + 4, 3);
  g.fillStyle = '#d9a441';
  for (let k = -5; k <= 5; k++) {
    g.beginPath();
    g.arc(MX + k * 7.6, top + 49, 1.8, 0, 7);
    g.fill();
  }
  // Thron, Würdenträger und Wachen
  g.fillStyle = '#d9a441';
  g.fillRect(MX - 7, top + 20, 14, 24);
  g.fillStyle = '#8f2434';
  g.fillRect(MX - 5, top + 23, 10, 21);
  for (const [x, c, hair] of [
    [0, '#5a3a86', '#d8d2c4'],
    [-16, '#e8e0cc', '#6a4a30'],
    [16, '#e8e0cc', '#3a2a22'],
    [-34, '#7c7f8c', '#a32636'],
    [34, '#7c7f8c', '#a32636'],
  ]) {
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(MX + x - 4, top + 33, 8, 11, 3);
    g.fill();
    g.fillStyle = '#d6a47c';
    g.beginPath();
    g.arc(MX + x, top + 30, 3.4, 0, 7);
    g.fill();
    g.fillStyle = hair;
    g.beginPath();
    g.arc(MX + x, top + 29, 3.5, Math.PI, 0);
    g.fill();
  }
  for (const x of [-BOX + 2, -24, 24, BOX - 2]) {
    g.fillStyle = '#fbf3dc';
    g.fillRect(MX + x - 2, top + 8, 4, 37);
    g.fillStyle = '#c2ae86';
    g.fillRect(MX + x + 1, top + 8, 1.2, 37);
    g.fillStyle = '#d9a441';
    g.fillRect(MX + x - 3, top + 10, 6, 2);
    g.fillRect(MX + x - 3, top + 43, 6, 2);
  }
  // Zeltdach mit goldenen Fransen
  g.fillStyle = '#8f2232';
  g.beginPath();
  g.moveTo(MX - BOX - 5, top + 10);
  g.lineTo(MX - 30, top - 9);
  g.lineTo(MX + 30, top - 9);
  g.lineTo(MX + BOX + 5, top + 10);
  g.fill();
  g.fillStyle = 'rgba(255,190,150,.16)';
  for (let k = -3; k < 4; k += 2) {
    g.beginPath();
    g.moveTo(MX + k * 14, top + 10);
    g.lineTo(MX + k * 8.6, top - 9);
    g.lineTo(MX + (k + 1) * 8.6, top - 9);
    g.lineTo(MX + (k + 1) * 14, top + 10);
    g.fill();
  }
  g.fillStyle = '#e2b04a';
  g.fillRect(MX - BOX - 5, top + 9, BOX * 2 + 10, 2.4);
  for (let k = 0; k < 16; k++) {
    g.beginPath();
    g.arc(MX - BOX - 2 + k * 6.13, top + 11.4, 2.4, 0, Math.PI);
    g.fill();
  }
}

/** Schneise vom Tor zum Sand mit Mauern links und rechts. */
function passage(g) {
  const y0 = (A.y + A.ry) * TS - 9,
    y1 = (A.Y + A.RY + A.H) * TS;
  g.fillStyle = '#bb9c69';
  g.fillRect(MX - GATE, y0, GATE * 2, y1 - y0 + 5);
  g.fillStyle = 'rgba(110,76,46,.22)';
  for (let k = 0; k < 16; k++) g.fillRect(MX - 18 + ((k * 13) % 36), y0 + 8 + k * 5, 4, 1);
  for (const s of [-1, 1]) {
    const x = s < 0 ? MX - GATE - 5 : MX + GATE;
    g.fillStyle = '#7a5c48';
    g.fillRect(x, y0, 5, y1 - y0);
    g.fillStyle = '#f0e3c5';
    g.fillRect(x + (s < 0 ? 0 : 2), y0, 3, y1 - y0);
  }
}

let base = null,
  arch = null,
  crowds = null;

/** Zeichnet das ganze Bauwerk in den Kachelspeicher (einmal vorgezeichnet, dann nur kopiert). */
export function drawArena(g) {
  if (!base) {
    const [c, b] = sheet();
    facade(b);
    seats(b);
    sand(b);
    for (const s of [-1, 1]) door(b, MX + s * (A.rx * TS + 6), A.y * TS + 10, 17, 25);
    lodge(b);
    door(b, MX, (A.y - A.ry) * TS + 5, 19, 15);
    passage(b);
    base = c;
  }
  blit(g, base);
}

const CLOTH = [
  '#d8cdb8',
  '#b9604a',
  '#6f86a8',
  '#8c9a5c',
  '#c99a4a',
  '#8a6a9a',
  '#e4dcc8',
  '#a4483e',
];
const SKIN = ['#e0b08a', '#c98f68', '#a87048', '#8a5a3c'];
const HAIR = ['#2c2020', '#4a3222', '#7a5230', '#a89a88'];

/** Zuschauer vorzeichnen: [voll sitzend, voll jubelnd, spärlich sitzend]. */
function people() {
  const make = (up, part) => {
    const [c, g] = sheet(),
      r = rng(1234);
    for (let i = 0; i < TIERS; i++) {
      const t = (i + 0.72) / TIERS,
        e = ring(t),
        n = Math.round((Math.PI * (e.rx + e.ry)) / 6.6);
      const row = [];
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + (r() - 0.5) * 0.02,
          v = [r(), r(), r(), r(), r()];
        const [x, y] = at(t, a);
        if (v[0] > part) continue;
        if (Math.abs(x - MX) < (y < e.y ? BOX + 8 : GATE + 9)) continue;
        if (Math.abs(y - A.y * TS) < 24 && i > 2) continue; // Gladiatorentüren
        if (STAIRS.some((s) => Math.abs(at(t, s)[0] - x) < 6 && Math.abs(at(t, s)[1] - y) < 8))
          continue;
        row.push([x, y, v]);
      }
      row.sort((p, q) => p[1] - q[1]);
      for (const [x, y, v] of row) {
        const lift = up && v[4] < 0.8 ? 2 : 0,
          back = y > A.y * TS + 30; // Südseite: von hinten zu sehen
        const skin = SKIN[Math.floor(v[2] * 4)];
        g.fillStyle = 'rgba(40,24,30,.3)';
        g.fillRect(x - 2.6, y + 0.6, 5.6, 1.6);
        g.fillStyle = CLOTH[Math.floor(v[1] * CLOTH.length)];
        g.beginPath();
        g.roundRect(x - 2.4, y - 4 - lift, 4.8, 5 + lift, 1.6);
        g.fill();
        if (lift) {
          g.fillStyle = skin;
          g.fillRect(x - 3.3, y - 9.6 - lift, 1.2, 5.6);
          g.fillRect(x + 2.1, y - 9.6 - lift, 1.2, 5.6);
        }
        g.fillStyle = skin;
        g.beginPath();
        g.arc(x, y - 5.6 - lift, 2, 0, 7);
        g.fill();
        g.fillStyle = HAIR[Math.floor(v[3] * 4)];
        g.beginPath();
        if (back) g.arc(x, y - 5.8 - lift, 2.1, 0, 7);
        else g.arc(x, y - 6 - lift, 2.1, Math.PI, 0);
        g.fill();
      }
    }
    return c;
  };
  return [make(0, 0.93), make(1, 0.93), make(0, 0.16)];
}

/** Publikum in schmalen Streifen: So läuft der Jubel als Welle um die Ränge. */
function audience() {
  if (game.night > 0.3) return; // nachts ist die Arena leer
  crowds ||= people();
  const wild = game.crowd || 0;
  // Nach dem Sieg leeren sich die Ränge erst, wenn Lio die Arena hinter sich gelassen hat
  if (!game.S.flags.an_arena) game.world.fullHouse = true;
  if (!game.world.fullHouse) return blit(cx, crowds[2]);
  const N = 20,
    sw = (W * RES) / N;
  for (let k = 0; k < N; k++) {
    const s = Math.sin(game.tm * 5 - k * 0.9),
      up = s > 1 - wild * 1.7 && wild > 0.05;
    cx.drawImage(crowds[up ? 1 : 0], k * sw, 0, sw, H * RES, X0 + (k * W) / N, Y0, W / N, H);
  }
}

/** Alles Bewegte, das unter den Figuren liegt: Publikum, Wimpel und Feuerschalen. */
export function arenaFx(lights, flame) {
  if (Math.abs(game.P.x - MX) > 30 * TS || Math.abs(game.P.y - A.y * TS) > 26 * TS) {
    game.world.fullHouse = false;
    return;
  }
  audience();
  for (const a of [3.35, 3.85, 4.28, 5.14, 5.57, 6.07]) {
    const [x, y] = at(0.01, a);
    cx.fillStyle = '#6a4a34';
    cx.fillRect(x - 0.8, y - 27, 1.6, 27);
    cx.fillStyle = '#e2b04a';
    cx.fillRect(x - 1.4, y - 29, 2.8, 2.8);
    cx.fillStyle = '#a32636';
    cx.beginPath();
    cx.moveTo(x + 0.8, y - 26);
    const s = Math.sin(game.tm * 2.4 + a * 5) * 1.8;
    cx.quadraticCurveTo(x + 8, y - 27 + s, x + 17, y - 21 + s);
    cx.quadraticCurveTo(x + 8, y - 17 + s, x + 0.8, y - 15);
    cx.fill();
  }
  const y = (A.y - A.ry) * TS;
  for (const s of [-1, 1]) {
    const x = MX + s * (BOX + 13);
    cx.fillStyle = '#4a3a3e';
    cx.fillRect(x - 1.5, y - 14, 3, 12);
    cx.fillStyle = '#7a5a3a';
    cx.beginPath();
    cx.arc(x, y - 16, 6, 0, Math.PI);
    cx.fill();
    flame(x, y - 19, 1.1, '#ffb040');
    lights.push([x, y - 19, 70]);
  }
}

/** Torbau über dem Durchgang; Figuren gehen darunter hindurch. */
function portal() {
  const [c, g] = sheet(),
    y = (A.Y + A.RY + A.H) * TS + 2,
    h = 62,
    w = GATE + 13;
  g.fillStyle = '#e6d7b4';
  g.fillRect(MX - w, y - h, w * 2, h);
  g.fillStyle = 'rgba(70,40,40,.16)';
  g.fillRect(MX + 8, y - h, w - 8, h);
  for (const s of [-1, 1])
    for (const o of [GATE + 3.5, GATE + 10]) {
      g.fillStyle = '#fbf3dc';
      g.fillRect(MX + s * o - 2, y - 41, 4, 41);
      g.fillStyle = '#b9a37a';
      g.fillRect(MX + s * o + 1, y - 41, 1, 41);
    }
  for (const [oy, oh, col] of [
    [h + 2, 5, '#f8efd6'],
    [h - 3, 1.4, '#97815f'],
    [44, 4, '#f8efd6'],
    [40, 1.2, '#97815f'],
    [3, 3, '#b39d74'],
  ]) {
    g.fillStyle = col;
    g.fillRect(MX - w - 2, y - oy, w * 2 + 4, oh);
  }
  // Inschrift und Löwenkopf
  g.fillStyle = '#7a1826';
  g.fillRect(MX - 27, y - 57.5, 54, 11);
  g.fillStyle = '#f0c860';
  g.font = 'bold 9px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('A R E N A', MX, y - 49);
  // Durchgang ausschneiden
  g.globalCompositeOperation = 'destination-out';
  g.beginPath();
  g.roundRect(MX - GATE, y - 38, GATE * 2, 40, [22, 22, 0, 0]);
  g.fill();
  g.globalCompositeOperation = 'source-over';
  g.strokeStyle = '#a58d64';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(MX - GATE, y);
  g.lineTo(MX - GATE, y - 16);
  g.arc(MX, y - 14, GATE, Math.PI, 0);
  g.lineTo(MX + GATE, y);
  g.stroke();
  return c;
}

/** Fallgitter und Torbau, nach Tiefe einsortiert. */
export function arenaGate(list) {
  if (Math.abs(game.P.x - MX) > 30 * TS || Math.abs(game.P.y - A.y * TS) > 26 * TS) return;
  arch ||= portal();
  const y = (A.Y + A.RY + A.H) * TS;
  list.push([
    y,
    () => {
      const d = game.world.barsY || 0;
      cx.save();
      cx.beginPath();
      cx.roundRect(MX - GATE, y - 36, GATE * 2, 38, [22, 22, 0, 0]);
      cx.clip();
      cx.fillStyle = 'rgba(24,12,20,.34)';
      cx.fillRect(MX - GATE, y - 36, GATE * 2, 20);
      const by = y - 36 - 28 * (1 - d);
      cx.fillStyle = '#3c3843';
      for (let k = 0; k < 7; k++) {
        cx.fillRect(MX - 22 + k * 7, by, 2.4, 34);
        cx.beginPath();
        cx.moveTo(MX - 22.6 + k * 7, by + 34);
        cx.lineTo(MX - 20.8 + k * 7, by + 38);
        cx.lineTo(MX - 19 + k * 7, by + 34);
        cx.fill();
      }
      cx.fillStyle = '#57525f';
      for (let k = 0; k < 4; k++) cx.fillRect(MX - GATE, by + 5 + k * 8, GATE * 2, 1.8);
      cx.restore();
      blit(cx, arch);
    },
  ]);
}
