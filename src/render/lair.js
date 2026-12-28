/** Das Katzenrevier (Kapitel 1): Steppe im späten Licht, hohes Gras vor und hinter Lio, Nest, schlafende Katze, ihr Blick. */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { BONES, CAT, GRASS, NEST, VALLEY } from '../world/lair.js';
import { glowAt, line, oval, poly, rnd } from './halls.js';
import { drawSprite } from './sprites.js';
import { VH, VW, cx } from './view.js';

const seen = (x, y, m = 50) =>
  x > game.cam.x - m && x < game.cam.x + VW + m && y > game.cam.y - m && y < game.cam.y + VH + m;
const BLADE = ['#7a6428', '#a88a3a', '#cdae54', '#e8cf7c'];

/** Halme einer Insel; `front`: nur die Reihen vor Lio. */
function tallGrass(g, front) {
  const X = g.x * TS,
    Y = g.y * TS,
    P = game.P;
  if (!seen(X, Y, 60)) return;
  if (!front) oval(cx, 'rgba(70,52,18,.4)', X, Y + 4, g.rx * TS + 5, g.ry * TS + 3);
  for (let row = 0; row < 11; row++) {
    const k = row / 10,
      base = Y - g.ry * TS + k * 2 * g.ry * TS + 7;
    if (base > P.y + 5 !== front) continue;
    const half = Math.sqrt(Math.max(0, 1 - (2 * k - 1) ** 2)) * g.rx * TS + 5,
      n = Math.round(half / 2.1);
    for (let i = 0; i < n; i++) {
      const s = rnd(i + row * 31, g.x),
        x = X - half + ((i + s * 0.8) / n) * half * 2,
        push = Math.max(0, 1 - Math.hypot(x - P.x, base - P.y - 6) / 15) * (x < P.x ? -7 : 7),
        sway = Math.sin(game.tm * 1.6 + x * 0.06 + row) * 1.8 + push,
        h = 14 + s * 9;
      line(
        cx,
        BLADE[Math.floor(s * 97) % 4],
        1.5,
        [x, base],
        [x + sway * 0.35, base - h * 0.55],
        [x + sway, base - h],
      );
      if (s > 0.72) oval(cx, '#f2e0a0', x + sway, base - h, 1.1, 2.3);
    }
  }
}

function bones(b, k) {
  const x = b.x * TS,
    y = b.y * TS;
  if (!seen(x, y)) return;
  oval(cx, 'rgba(60,40,20,.28)', x, y + 6, 20, 5);
  for (let i = 0; i < 5; i++) {
    const a = x - 13 + i * 6.4,
      h = 15 - Math.abs(i - 2) * 3;
    cx.strokeStyle = i % 2 ? '#e6dcc4' : '#cfc3a6';
    cx.lineWidth = 2;
    cx.beginPath();
    cx.moveTo(a, y + 5);
    cx.quadraticCurveTo(a - 5, y - h, a + 5, y - h - 1);
    cx.stroke();
  }
  line(cx, '#d8ccb0', 2.4, [x - 16, y + 5], [x + 17, y + 4]);
  if (k % 2) {
    oval(cx, '#e6dcc4', x + 21, y + 1, 5, 4);
    oval(cx, '#3a2c1c', x + 22.5, y, 1.2, 1.4);
  }
}

function nest(r) {
  const x = NEST.x * TS,
    y = NEST.y * TS;
  oval(cx, 'rgba(60,40,20,.4)', x - 10, y + 2, 36, 17);
  for (let i = 0; i < 90; i++) {
    const a = rnd(i, 3) * 6.28,
      m = Math.sqrt(rnd(i, 5)),
      px = x - 10 + Math.cos(a) * m * 32,
      py = y + Math.sin(a) * m * 13,
      d = rnd(i, 7) * 3.1;
    line(cx, BLADE[i % 4], 1.2, [px, py], [px + Math.cos(d) * 8, py + Math.sin(d) * 3]);
  }
  // Baumschwamm und das Büschel, um das es geht
  if (!r.taken) {
    const b = Math.sin(game.tm * 3) * 0.5 + 0.5;
    glowAt(x, y - 3, 20 + b * 4, '255,224,130', 0.4);
    for (let i = -3; i <= 3; i++)
      line(cx, BLADE[2 + (i & 1)], 1.8, [x + i, y + 4], [x + i * 2.3, y - 9]);
    oval(cx, '#8a5a34', x, y + 2, 6, 2.2);
    oval(cx, '#fff2c0', x + 4, y - 10 - b * 2, 1.3);
  }
  // Das Junge: schläft, hebt nachher den Kopf
  const up = r.st === 'flee';
  cx.save();
  cx.translate(x - 26, y + 9);
  cx.scale(0.75, 0.75);
  drawSprite(up ? 'cat_up' : 'cat_sleep', 0, 0, { flip: true });
  cx.restore();
}

/** Blick nach Westen: Solange er liegt, darf sich nichts rühren. */
function gaze(r, x, y) {
  const a = r.nap === 'look' ? 0.38 : 0.1,
    g = cx.createLinearGradient(x, 0, x - 230, 0);
  g.addColorStop(0, `rgba(255,${r.nap === 'look' ? 110 : 210},70,${a * 1.7})`);
  g.addColorStop(1, 'rgba(255,150,70,0)');
  poly(cx, g, [x, y - 4], [x - 230, y - 74], [x - 230, y + 82], [x, y + 4]);
}

function catAsleep(r) {
  const x = CAT.x * TS,
    y = CAT.y * TS,
    look = r.nap === 'look',
    warn = r.nap === 'warn',
    breath = Math.sin(game.tm * 1.9) * 0.025;
  let dx = 0,
    dy = 0;
  if (r.st === 'caught') {
    const k = Math.min(1, Math.max(0, (r.t2 - 0.3) / 0.45));
    dx = (game.P.x + 12 - x) * k;
    dy = (game.P.y - y) * k - Math.sin(k * 3.14) * 22;
  }
  if (r.st === 'sneak' && (look || warn)) gaze(r, x - 20, y - 8);
  oval(cx, 'rgba(40,26,10,.4)', x, y + 9, 21, 6);
  cx.save();
  cx.translate(x + dx + (warn ? Math.sin(game.tm * 34) * 0.6 : 0), y + 8 + dy);
  cx.scale(2.2, 2.2 * (1 + (look ? 0 : breath)));
  drawSprite(r.st === 'caught' ? 'saber_1' : look ? 'cat_up' : 'cat_sleep', 0, 0, { flip: true });
  cx.restore();
  if (r.st !== 'sneak') return;
  // Zeichen über ihr: Schlaf, Regen, Blick mit Ring für das Auffallen
  const hx = x - 24,
    hy = y - 29;
  cx.textAlign = 'center';
  if (look) {
    oval(cx, 'rgba(20,8,8,.85)', hx, hy, 9, 9);
    oval(cx, '#ffe27a', hx, hy, 5.6, 3.6);
    oval(cx, '#1a0c08', hx, hy, 1.3, 3.2);
    cx.strokeStyle = '#ff4a3a';
    cx.lineWidth = 2.4;
    cx.beginPath();
    cx.arc(hx, hy, 9.5, -Math.PI / 2, -Math.PI / 2 + Math.min(1, r.heat) * 6.283);
    cx.stroke();
  } else if (warn) {
    cx.font = '800 15px Nunito';
    cx.lineWidth = 3;
    cx.strokeStyle = 'rgba(20,8,8,.85)';
    cx.strokeText('!', hx, hy + 5);
    cx.fillStyle = '#ffd24a';
    cx.fillText('!', hx, hy + 5);
  } else
    for (let k = 0; k < 2; k++) {
      const t = (game.tm * 0.45 + k * 0.5) % 1;
      cx.font = `800 ${6 + t * 4}px Nunito`;
      cx.fillStyle = `rgba(240,244,255,${(1 - t) * 0.85})`;
      cx.fillText('z', hx + 4 + t * 9, hy + 6 - t * 14);
    }
}

/** Dürrer Baum am Talrand. */
function deadTree(g, x, y, k) {
  oval(g, 'rgba(40,20,10,.35)', x + 3, y + 3, 13, 4);
  const limb = (x0, y0, a, l, w) => {
    const x1 = x0 + Math.cos(a) * l,
      y1 = y0 + Math.sin(a) * l;
    line(g, '#3a261a', w + 1.4, [x0, y0], [x1, y1]);
    line(g, '#6e4c32', w * 0.6, [x0 - 0.5, y0], [x1 - 0.5, y1]);
    if (w > 1.3)
      for (const d of [-0.55, 0.5])
        limb(x1, y1, a + d + (rnd(k, w) - 0.5) * 0.4, l * 0.68, w * 0.6);
  };
  limb(x, y + 2, -1.5 + (k - 0.5) * 0.3, 19, 5);
}

/** Talboden und Felswände, einmal vorgezeichnet. */
let plate = null;
function valley() {
  if (plate) return plate;
  const Q = 2,
    W = VALLEY[0].length * 2,
    H = VALLEY.length * 2,
    c = document.createElement('canvas'),
    rock = (x, y) => '#T'.includes(VALLEY[Math.floor(y / 2)]?.[Math.floor(x / 2)] ?? '#');
  c.width = W * TS * Q;
  c.height = H * TS * Q;
  const g = c.getContext('2d');
  g.scale(Q, Q);
  g.fillStyle = '#c79a55';
  g.fillRect(0, 0, W * TS, H * TS);
  for (let i = 0; i < 700; i++) {
    const x = rnd(i, 1) * W * TS,
      y = rnd(i, 2) * H * TS;
    oval(
      g,
      i % 3 ? 'rgba(226,186,112,.16)' : 'rgba(120,74,34,.13)',
      x,
      y,
      14 + rnd(i, 3) * 30,
      6 + rnd(i, 4) * 10,
    );
  }
  for (let i = 0; i < 1500; i++) {
    const x = rnd(i, 11) * W * TS,
      y = rnd(i, 12) * H * TS,
      k = rnd(i, 13);
    if (k < 0.3) oval(g, '#9a7440', x, y, 1.4 + k * 3, 1 + k);
    else if (k < 0.62)
      for (let n = -1; n <= 1; n++)
        line(g, BLADE[(i + n + 4) % 4], 1, [x + n * 1.5, y], [x + n * 3, y - 4 - k * 6]);
    else if (k > 0.94)
      line(g, 'rgba(92,56,26,.5)', 0.8, [x, y], [x + 9, y + 3], [x + 15, y + 1], [x + 22, y + 5]);
  }
  // Wände: erst Schatten auf dem Boden, dann Sockel, dann die beleuchtete Kante
  const each = (f) => {
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (rock(x, y))
          f((x + 0.5) * TS, (y + 0.5) * TS, rnd(x, y), rock(x, y + 1), rock(x, y - 1), x, y);
  };
  each((x, y, k, dn) => !dn && oval(g, 'rgba(58,28,14,.42)', x + 5, y + 11, 15, 8));
  each((x, y, k) => oval(g, '#5a3626', x + (k - 0.5) * 3, y + 1, 10.5 + k * 2, 10));
  each((x, y, k) => oval(g, '#7a4a32', x + (k - 0.5) * 4, y - 3, 10 + k * 2, 8.5));
  each((x, y, k, dn, up) => {
    oval(g, k > 0.5 ? '#96603e' : '#8c5839', x - 1, y - 5, 8.6 + k * 2, 6.4);
    if (!up) oval(g, '#c48a56', x - 2, y - 9, 8 + k * 2, 2.6);
    if (!dn) {
      line(g, 'rgba(48,24,16,.6)', 1.2, [x - 5 + k * 6, y - 2], [x - 6 + k * 7, y + 9]);
      line(g, 'rgba(196,138,86,.4)', 1, [x - 7 + k * 5, y - 2], [x - 8 + k * 5, y + 5]);
    }
  });
  each(
    (x, y, k) =>
      k > 0.62 &&
      line(g, 'rgba(60,32,22,.45)', 1, [x - 6, y - 5], [x, y - 8 + k * 4], [x + 7, y - 6]),
  );
  VALLEY.forEach((r, y) =>
    [...r].forEach(
      (q, x) => q === 'T' && deadTree(g, (x + 0.5) * 2 * TS, (y + 0.7) * 2 * TS, rnd(x, y)),
    ),
  );
  return (plate = c);
}

export function lairGround(r, lights) {
  const V = valley();
  cx.drawImage(V, 0, 0, V.width / 2, V.height / 2);
  BONES.forEach(bones);
  nest(r);
  if (r.st !== 'flee') catAsleep(r);
  for (const g of GRASS) tallGrass(g, false);
  // Sprungbahn: Wer sie sieht, weiß, wohin er rollen muss
  const e = r.cat;
  if (e?.hp > 0 && e.st === 'wind') {
    cx.save();
    cx.translate(e.x, e.y + 5);
    cx.rotate(e.dir);
    cx.fillStyle = `rgba(235,50,30,${0.4 + 0.16 * Math.sin(game.tm * 24)})`;
    cx.fillRect(4, -9, 108, 18);
    cx.restore();
  }
  lights.push([CAT.x * TS - 6, CAT.y * TS, 74], [NEST.x * TS, NEST.y * TS, 40]);
  for (const g of GRASS) lights.push([g.x * TS, g.y * TS, 46]);
  if (e?.hp > 0) lights.push([e.x, e.y, 56]);
}

export function lairTop() {
  for (const g of GRASS) tallGrass(g, true);
  // Spätes Licht: warm von Westen, die Ränder schon im Schatten
  const sun = cx.createLinearGradient(game.cam.x, game.cam.y, game.cam.x + VW, game.cam.y + VH);
  sun.addColorStop(0, 'rgba(255,170,70,.2)');
  sun.addColorStop(0.55, 'rgba(190,80,40,.14)');
  sun.addColorStop(1, 'rgba(60,20,50,.34)');
  cx.fillStyle = sun;
  cx.fillRect(game.cam.x - 2, game.cam.y - 2, VW + 4, VH + 4);
  // Staub im Gegenlicht
  for (let k = 0; k < 26; k++) {
    const x = game.cam.x + ((((k * 71.3 + game.tm * 9 - game.cam.x) % VW) + VW) % VW),
      y =
        game.cam.y + ((((k * 43.1 + Math.sin(game.tm * 0.7 + k) * 8 - game.cam.y) % VH) + VH) % VH);
    oval(cx, `rgba(255,226,150,${0.16 + rnd(k) * 0.24})`, x, y, 0.9);
  }
}
