/**
 * Das Bild des Waldpfads (`world/wood.js`), einmal vorgezeichnet: Boden mit geschwungenem Weg, dahinter alter Wald in
 * Reihen (`back`), davor Kronen am unteren Rand (`front`, über den Figuren). Kacheln sieht man hier keine.
 */
import { TS } from '../core/config.js';
import { OAK, PTS, SIDE, WOOD_H, WOOD_W, isOpen, nearWay } from '../world/wood.js';
import { line, oval, poly, rnd } from './halls.js';

const Q = 2,
  W = WOOD_W * TS,
  H = WOOD_H * TS;
const sheet = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w * Q;
  c.height = h * Q;
  const g = c.getContext('2d');
  g.scale(Q, Q);
  return [c, g];
};

/** Vier Baumgestalten in drei Tiefen (0 nah … 2 fern, dunkler und blauer). */
const TW = 92,
  TH = 128;
const LEAF = [
  ['#1f4a2c', '#2f6b38', '#4b8f45', '#86bd5c'],
  ['#1a3f2c', '#275a38', '#3b7844', '#619a56'],
  ['#163330', '#1f4638', '#2b5a42', '#3f7350'],
];
const BARK = [
  ['#3a2a20', '#5c4433', '#7c6048'],
  ['#2e2622', '#463830', '#5a4a3e'],
  ['#25282a', '#333a38', '#414b46'],
];
function paintTree(k, far) {
  const [c, g] = sheet(TW, TH),
    x = TW / 2,
    y = TH - 8,
    [b0, b1, b2] = BARK[far],
    [l0, l1, l2, l3] = LEAF[far],
    lean = (rnd(k, 1) - 0.5) * 12,
    top = y - 62 - rnd(k, 2) * 10;
  // Wurzelanlauf und Stamm
  poly(
    g,
    b0,
    [x - 13, y + 3],
    [x - 5, y - 10],
    [x - 4 + lean, top],
    [x + 5 + lean, top],
    [x + 6, y - 10],
    [x + 14, y + 3],
    [x + 4, y],
    [x - 3, y + 4],
  );
  poly(
    g,
    b1,
    [x - 9, y + 2],
    [x - 3.6, y - 11],
    [x - 3 + lean, top],
    [x + 1 + lean, top],
    [x + 1, y - 8],
    [x - 1, y + 2],
  );
  line(g, b2, 1, [x - 3, y - 12], [x - 2 + lean * 0.8, top + 12]);
  for (let n = 0; n < 5; n++) line(g, b0, 0.8, [x + 1, y - 14 - n * 9], [x + 4, y - 18 - n * 9]);
  // Moos am Fuß
  oval(g, l1, x - 7, y, 5, 2.4);
  oval(g, l2, x - 5, y - 5, 2.6, 4);
  line(g, b0, 3, [x + lean, top + 14], [x + lean - 17, top - 6]);
  line(g, b0, 3, [x + lean, top + 10], [x + lean + 18, top - 9]);
  // Krone: dunkle Ballen, helle Ballen, Blatttupfer im Licht von links oben
  const cx = x + lean,
    cy = top - 12,
    puff = [];
  for (let n = 0; n < 13; n++) {
    const a = n * 2.4 + k,
      m = Math.sqrt(n / 13);
    puff.push([cx + Math.cos(a) * m * 31, cy + Math.sin(a) * m * 21, 12.5 + rnd(k, n + 9) * 5]);
  }
  for (const [a, b, r] of puff) oval(g, l0, a + 1, b + 3, r, r * 0.86);
  for (const [a, b, r] of puff) oval(g, l1, a - 1, b - 1, r * 0.86, r * 0.72);
  for (const [a, b, r] of puff) oval(g, l2, a - 3, b - 4, r * 0.55, r * 0.42);
  for (let n = 0; n < 150; n++) {
    const [a, b, r] = puff[n % 13],
      t = rnd(n, k) * 6.28,
      m = Math.sqrt(rnd(k, n)) * r,
      lit = Math.cos(t + 2.3) * m > -2;
    oval(
      g,
      lit ? (rnd(n, 4) > 0.55 ? l3 : l2) : rnd(n, 6) > 0.5 ? l0 : l1,
      a + Math.cos(t) * m,
      b + Math.sin(t) * m * 0.84,
      1.5,
      1,
    );
  }
  return c;
}

/** Farnbüschel. */
function fern(g, x, y, k, dark) {
  for (let n = -3; n <= 3; n++) {
    const a = n * 0.36 + (k - 0.5) * 0.3,
      l = 9 + k * 4 - Math.abs(n) * 0.8,
      ex = x + Math.sin(a) * l,
      ey = y - Math.cos(a) * l * 0.8 + Math.abs(n) * 1.2;
    line(
      g,
      dark ? '#24502e' : '#3c7a3a',
      1.1,
      [x, y],
      [(x + ex) / 2, (y + ey) / 2 - 1.6],
      [ex, ey],
    );
    for (let q = 0.3; q < 1; q += 0.2) {
      const X = x + (ex - x) * q,
        Y = y + (ey - y) * q - Math.sin(q * 3) * 1.6,
        s = 2.6 * (1 - q * 0.6);
      line(
        g,
        dark ? '#2f6338' : '#5da04a',
        0.9,
        [X - Math.cos(a) * s, Y - Math.sin(a) * s - 0.6],
        [X, Y],
        [X + Math.cos(a) * s, Y + Math.sin(a) * s - 0.6],
      );
    }
  }
}
const mushroom = (g, x, y, k) => {
  oval(g, 'rgba(0,0,0,.25)', x, y + 1, 4, 1.4);
  oval(g, '#efe4cf', x, y - 1.4, 1.3, 2.8);
  oval(g, k > 0.5 ? '#c8503a' : '#b98a4a', x, y - 4, 4, 2.5);
  oval(g, 'rgba(255,255,255,.75)', x - 1.4, y - 4.8, 0.8);
};

const stroke = (g, col, lw, ox = 0, oy = 0) => {
  g.strokeStyle = col;
  g.lineWidth = lw;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  PTS.forEach((p, i) =>
    i ? g.lineTo(p.x + ox, p.y + oy) : g.moveTo(p.x + 90 + ox, p.y + 10 + oy),
  );
  // hinaus Richtung Tempel, weiter nach links oben
  const z = PTS[PTS.length - 1];
  g.lineTo(z.x - 150, z.y - 40 + oy);
  g.stroke();
};

let art = null;
export function forest() {
  if (art) return art;
  const [back, g] = sheet(W, H),
    [front, f] = sheet(W, H);
  // Waldboden: dunkel zwischen den Stämmen, heller zum Weg hin
  g.fillStyle = '#1d3a2a';
  g.fillRect(0, 0, W, H);
  for (const [lw, a] of [
    [150, 0.35],
    [118, 0.4],
    [92, 0.45],
  ])
    stroke(g, `rgba(74,122,62,${a})`, lw);
  for (let n = 0; n < 2600; n++) {
    const x = rnd(n, 1) * W,
      y = rnd(n, 2) * H,
      k = rnd(n, 3);
    oval(
      g,
      k < 0.4 ? 'rgba(28,62,38,.4)' : k < 0.8 ? 'rgba(96,142,72,.28)' : 'rgba(140,120,66,.26)',
      x,
      y,
      2 + k * 6,
      1.2 + k * 2,
    );
  }
  // Der Weg: weicher Saum, festgetretene Erde, helle Mitte, Spuren und Steine
  stroke(g, 'rgba(50,44,28,.35)', 40, 0, 1.5);
  stroke(g, '#7a6240', 32);
  stroke(g, '#967a50', 25);
  stroke(g, 'rgba(190,160,108,.5)', 13, 0, -1);
  for (let n = 0; n < 900; n++) {
    const p = PTS[Math.floor(rnd(n, 5) * PTS.length)],
      o = (rnd(n, 6) - 0.5) * 36,
      x = p.x + (rnd(n, 7) - 0.5) * 9,
      k = rnd(n, 8);
    if (Math.abs(o) > 13)
      for (const a of [-1.4, 0, 1.4])
        line(
          g,
          k > 0.5 ? '#5f9a48' : '#467c3a',
          1,
          [x + a, p.y + o + 2],
          [x + a * 1.8, p.y + o - 2.6 - k * 2],
        );
    else
      oval(
        g,
        k < 0.5 ? 'rgba(80,60,36,.45)' : 'rgba(214,190,144,.5)',
        x,
        p.y + o,
        1 + k * 1.8,
        0.7 + k,
      );
  }
  const trees = [0, 1, 2].map((d) => [0, 1, 2, 3].map((k) => paintTree(k * 7 + 3, d))),
    put = (G, x, y, d, k, s) => {
      oval(G, 'rgba(0,0,0,.32)', x + 5, y + 1, 21 * s, 6 * s);
      G.save();
      G.translate(x, y);
      G.scale(k % 2 ? -s : s, s);
      G.drawImage(trees[d][k % 4], -TW / 2, -TH + 8, TW, TH);
      G.restore();
    };
  // Bäume in Reihen, von hinten nach vorn
  const list = [];
  for (let y = -6; y < H + 130; y += 21)
    for (let x = -20; x < W + 40; x += 33) {
      const n = x * 3 + y * 7,
        X = x + (rnd(n, 1) - 0.5) * 24 + ((y / 21) % 2) * 16,
        Y = y + (rnd(n, 2) - 0.5) * 12,
        q = nearWay(X, Y);
      if (Math.hypot(X - OAK.x * TS, Y - OAK.y * TS) < 46 || (Y < H && isOpen(X, Y))) continue;
      if (q.up && q.d < (SIDE + 0.25) * TS) continue;
      if (!q.up && q.d < 10.2 * TS) continue;
      if (isOpen(X, Y + 12) || isOpen(X, Y - 26)) continue;
      list.push([X, Y, q, Math.floor(rnd(n, 3) * 4), 0.9 + rnd(n, 4) * 0.3]);
    }
  list.sort((a, b) => a[1] - b[1]);
  // Unterholz unter dem Weg, zwischen Weg und vorderen Kronen
  for (let n = 0; n < 900; n++) {
    const x = rnd(n, 21) * W,
      y = rnd(n, 22) * H,
      q = nearWay(x, y),
      k = rnd(n, 23);
    if (q.d < 25 || (q.up && q.d > 62)) continue;
    if (q.d < SIDE * TS + 4 && k < 0.72) continue;
    if (k > 0.93) mushroom(g, x, y, rnd(n, 24));
    else if (k > 0.86) {
      oval(g, 'rgba(0,0,0,.3)', x, y + 3, 8, 3);
      oval(g, '#5d6a60', x, y, 7, 5);
      oval(g, '#7d8a78', x - 1.6, y - 1.8, 4, 2.4);
      oval(g, '#4b8f45', x + 2, y - 2.4, 4, 1.8);
    } else fern(g, x, y, rnd(n, 25), q.d > 58);
  }
  for (const [x, y, q, k, s] of list) {
    const d = q.d < 74 ? 0 : q.d < 112 ? 1 : 2;
    if (q.up) put(g, x, y, d, k, s);
    else put(f, x, y, q.d < 130 ? 1 : 2, k, s * 1.12);
  }
  return (art = { back, front, W, H });
}
