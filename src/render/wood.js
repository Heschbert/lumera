/** Kapitel 0: Waldpfad mit Reh und Graulingen, das Grau, das nachrollt, und der Staub in der Nacht der Leere. */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { GLADE, OAK, WOOD_END, WOOD_W } from '../world/wood.js';
import { glowAt, line, oval, poly, rnd } from './halls.js';
import { VH, VW, cx } from './view.js';

/** Ein Reh; `k` = Sprung (0 = steht), `grey` = erstarrt. */
export function deerFigure(x, y, left, k, grey) {
  const T = game.tm,
    [fur, dark, belly] = grey
      ? ['#9a9aa2', '#74747e', '#b8b8c0']
      : ['#b9763a', '#84501f', '#ecd2a4'],
    up = k ? Math.abs(Math.sin(k)) * 5 : 0,
    s = k ? Math.sin(k) * 5 : 0,
    ear = grey ? 0 : Math.sin(T * 2.3) > 0.8 ? 1.4 : 0;
  oval(cx, 'rgba(0,0,0,.28)', x, y + 7, 9, 2.6);
  cx.save();
  cx.translate(x, y - up);
  if (left) cx.scale(-1, 1);
  for (const [a, d] of [
    [-6, -s],
    [-3.6, s],
    [3.4, -s * 0.8],
    [5.8, s * 0.8],
  ])
    line(cx, dark, 1.8, [a, -1], [a + d * 0.7, 7 + (k ? -1.5 : 0)]);
  oval(cx, fur, 0, -3.4, 8.6, 4.4);
  oval(cx, belly, 0, -1.2, 5.6, 1.8);
  oval(cx, belly, -8.4, -4.4, 1.9, 2.3);
  poly(cx, fur, [4.4, -5], [8.6, -14], [12, -12.6], [8.6, -2]);
  oval(cx, fur, 11.4, -14, 4, 2.8);
  oval(cx, dark, 15, -13.2, 1.2, 1);
  poly(cx, fur, [8.6, -15.4], [6 - ear, -20], [10.6, -16.6]);
  poly(cx, fur, [10.4, -16], [10.6, -21], [12.6, -16]);
  oval(cx, grey ? '#5a5a64' : '#1c120a', 12.2, -14.4, 0.95);
  if (!grey)
    for (const [a, b] of [
      [-3, -5.6],
      [0, -6.4],
      [3, -5.4],
      [-1, -4],
    ])
      oval(cx, '#f4e2be', a, b, 0.8);
  cx.restore();
}

/** Ein Grauling: hager, aus Staub und Reisig. Angesehen steht er da wie Stein, sonst zerfasert er beim Gehen. */
export function grauFigure(e, flash) {
  const T = game.tm,
    still = e.still,
    j = still ? 0 : 1,
    w = (k) => j * Math.sin(T * 13 + k * 2.4) * 1.3,
    c = flash ? '#fff' : still ? '#b4b4be' : '#6c6a78',
    d = flash ? '#fff' : still ? '#80808c' : '#4a4856',
    grab = e.st === 'wind' ? 5 : 0;
  if (!still)
    for (let k = 0; k < 6; k++)
      oval(
        cx,
        `rgba(150,150,164,${0.24 - k * 0.03})`,
        Math.sin(T * 3 + k) * 5,
        7 - k * 4 - ((T * 9 + k * 3) % 5),
        5 - k * 0.4,
        3,
      );
  // Beine wie Wurzeln
  line(cx, d, 2, [-2, 0], [-4 + w(1), 8]);
  line(cx, d, 2, [2, 0], [4 + w(2), 8]);
  poly(cx, c, [-4 + w(3), 2], [-5, -12], [0, -18 + w(4)], [5, -12], [4 + w(5), 2]);
  poly(cx, d, [0, -17], [5, -12], [4, 2], [1, 2]);
  // lange Arme, nach vorn gestreckt
  line(cx, c, 1.9, [-4, -10], [-9 - grab * 0.4 + w(6), -5 - grab], [-10 - grab, 1 - grab * 1.6]);
  line(cx, c, 1.9, [4, -10], [9 + grab * 0.4 + w(7), -5 - grab], [10 + grab, 1 - grab * 1.6]);
  for (const s of [-1, 1])
    for (const a of [-2, 0, 2])
      line(cx, d, 0.9, [s * (10 + grab), 1 - grab * 1.6], [s * (11 + grab) + a, 5 - grab * 1.6]);
  // Kopf mit Astgeweih und leeren Augen
  oval(cx, c, 0, -19, 4.6, 5);
  line(cx, d, 1.2, [-2, -23], [-5, -28], [-8, -29]);
  line(cx, d, 1.2, [-4, -26.6], [-4.4, -31]);
  line(cx, d, 1.2, [2, -23], [5, -28], [8, -29]);
  line(cx, d, 1.2, [4, -26.6], [4.6, -31]);
  const eye = still ? '#2c2c36' : '#f2f2ff';
  oval(cx, eye, -1.9, -19.4, 1.2, 1.7);
  oval(cx, eye, 1.9, -19.4, 1.2, 1.7);
  oval(cx, still ? '#2c2c36' : '#1c1a26', 0, -15.6, 1.1, still ? 1 : 1.8);
  if (still && !flash) {
    line(cx, 'rgba(50,50,62,.7)', 0.8, [-3, -11], [0, -7], [-1, -2]);
    line(cx, 'rgba(50,50,62,.7)', 0.8, [2, -13], [3, -9]);
  }
}

const seen = (x, y, m = 60) =>
  x > game.cam.x - m && x < game.cam.x + VW + m && y > game.cam.y - m && y < game.cam.y + VH + m;

function oak(r) {
  const x = OAK.x * TS,
    y = OAK.y * TS,
    q = r.turn ? Math.min(1, (game.tm - r.turnAt) / 2.6) : 0;
  if (!seen(x, y, 130)) return;
  oval(cx, 'rgba(0,0,0,.3)', x, y + 12, 34, 9);
  poly(cx, '#4a3424', [x - 15, y + 13], [x - 9, y - 40], [x + 9, y - 40], [x + 17, y + 13]);
  poly(cx, '#5f4530', [x - 11, y + 12], [x - 6, y - 40], [x + 1, y - 40], [x + 2, y + 13]);
  oval(cx, '#241811', x + 3, y - 12, 4, 6);
  for (const [a, b] of [
    [-44, -66],
    [-24, -86],
    [6, -92],
    [30, -80],
    [46, -60],
  ])
    line(cx, '#4a3424', 5, [x, y - 36], [x + a * 0.5, y + b * 0.75], [x + a, y + b]);
  // Krone: löst sich beim Wendepunkt Büschel für Büschel
  for (let k = 0; k < 26; k++) {
    if (k / 26 < q) continue;
    const a = rnd(k, 3) * 6.28,
      m = Math.sqrt(rnd(k, 5)),
      X = x + Math.cos(a) * m * 56,
      Y = y - 72 + Math.sin(a) * m * 28 + Math.sin(game.tm + k) * 1;
    oval(cx, k % 3 ? '#3f7a38' : '#57984a', X, Y, 15, 12);
    oval(cx, 'rgba(190,230,130,.25)', X - 4, Y - 5, 6, 3.6);
  }
  if (r.turn && game.tm - r.turnAt < 7)
    for (let k = 0; k < 46; k++) {
      const t = (game.tm - r.turnAt) * (0.5 + rnd(k, 8) * 0.6) - rnd(k, 1) * 1.4;
      if (t < 0 || t > 2.6) continue;
      oval(
        cx,
        k % 2 ? '#a8a8b0' : '#7e8a72',
        x - 60 + rnd(k, 2) * 120 + Math.sin(t * 4 + k) * 9,
        y - 86 + t * 44,
        2.4,
        1.4,
      );
    }
}

/** Entzieht einem Stück der Welt die Farbe (Weltpixel, `fill` = Verlauf oder Grau). */
function drain(fill, x, y, w, h) {
  cx.save();
  cx.globalCompositeOperation = 'saturation';
  cx.fillStyle = fill;
  cx.fillRect(x, y, w, h);
  cx.restore();
}
const GREY = (a) => `rgba(128,128,128,${a})`;

const deerOnWay = ({ deer: d }) => deerFigure(d.x * TS, d.y * TS, d.left, d.hop, d.st === 2);

export function woodGround(r) {
  // Farn und Pilze am Weg
  for (let gy = Math.floor(game.cam.y / 40); gy < (game.cam.y + VH) / 40 + 1; gy++)
    for (let gx = Math.floor(game.cam.x / 52); gx < (game.cam.x + VW) / 52 + 1; gx++) {
      const k = rnd(gx, gy),
        x = gx * 52 + k * 34,
        y = gy * 40 + rnd(gy, gx) * 26;
      if (game.world.t[Math.floor(y / TS) * WOOD_W + Math.floor(x / TS)] !== 20) continue;
      if (k > 0.55)
        for (const a of [-1.1, -0.5, 0, 0.5, 1.1])
          line(
            cx,
            '#5b9a4c',
            1.5,
            [x, y],
            [x + a * 6, y - 5 + Math.abs(a)],
            [x + a * 9, y - 3 + Math.abs(a) * 3],
          );
      else if (k < 0.22) {
        oval(cx, '#efe4cf', x, y, 1.4, 2.6);
        oval(cx, '#c8503a', x, y - 2.6, 3.6, 2.2);
      }
    }
  // Tempelbogen am Ende des Wegs
  const ex = (WOOD_END.x + 2) * TS,
    ey = WOOD_END.y * TS;
  if (seen(ex, ey)) {
    for (const s of [-1, 1]) {
      poly(
        cx,
        '#6e7a66',
        [ex - 6, ey + s * 26 + 10],
        [ex - 5, ey + s * 26 - 34],
        [ex + 9, ey + s * 26 - 34],
        [ex + 10, ey + s * 26 + 10],
      );
      oval(cx, '#4f8a44', ex + 2, ey + s * 26 - 34, 9, 4);
    }
    glowAt(ex, ey, 40, '190,240,150', 0.22);
  }
  if (!r.turn || r.deer.st === 2) deerOnWay(r);
}

export function woodTop(r) {
  oak(r);
  const P = game.P,
    { x, y } = game.cam,
    X = x - 4,
    Y = y - 4,
    W = VW + 8,
    H = VH + 8;
  // Das Grau rollt von Westen nach; Lios Amulett hält um ihn herum Farbe
  if (!r.turn || r.pale < 1) {
    const g = cx.createLinearGradient(r.edge - 40, 0, r.edge + 70, 0);
    g.addColorStop(0, GREY(1));
    g.addColorStop(1, GREY(0));
    drain(g, X, Y, W, H);
  }
  if (r.turn) {
    const R = 96 + Math.sin(game.tm * 2) * 4,
      g = cx.createRadialGradient(P.x, P.y, 26, P.x, P.y, R);
    g.addColorStop(0, GREY(0));
    g.addColorStop(1, GREY(r.pale));
    drain(g, X, Y, W, H);
    // Das Reh ist das Letzte, was hier noch Farbe hat
    if (r.deer.st !== 2) deerOnWay(r);
    glowAt(P.x, P.y - 4, 46, '255,200,110', 0.16 * r.pale);
  }
  // Nebelfetzen zwischen den Stämmen
  for (let k = 0; k < 7; k++) {
    const fx =
        x + ((((k * 113 + game.tm * (5 + k) - x * 0.4) % (VW + 160)) + VW + 160) % (VW + 160)) - 80,
      fy = y + ((k * 47) % VH);
    oval(cx, `rgba(206,212,216,${0.05 + r.pale * 0.05})`, fx, fy, 62, 12);
  }
  if (r.glade && !r.free) {
    const q = 0.4 + Math.sin(game.tm * 6) * 0.2;
    cx.strokeStyle = `rgba(255,220,150,${q})`;
    cx.lineWidth = 1.4;
    cx.beginPath();
    cx.ellipse(GLADE.x * TS, GLADE.y * TS + 6, 17, 7, 0, 0, 7);
    cx.stroke();
  }
}

/** Oberwelt nach dem Waldpfad: das Reh, wie Lio es zurückgelassen hat. */
export function deerAtTemple() {
  const f = game.S?.flags;
  if (!f?.c0_wood || game.world.id !== 'over' || game.opening || game.S.done.reactor) return;
  if (f.c0_deer) {
    if (!f.c0_night && seen(23.5 * TS, 31.5 * TS)) deerFigure(23.5 * TS, 31.5 * TS, true, 0, false);
  } else if (f.c0_deer_lost && seen(16.4 * TS, 24.5 * TS))
    deerFigure(16.4 * TS, 24.5 * TS, false, 0, true);
}

/** Nacht der Leere: Die Staubwand rollt durchs Dorf, dahinter ist nichts mehr zu erkennen. */
export function nightDust() {
  const f = game.flee;
  if (!f) return;
  const { x, y } = game.cam,
    T = game.tm,
    e = f.front;
  if (e < x - 60) return;
  const g = cx.createLinearGradient(e - 90, 0, e + 16, 0);
  g.addColorStop(0, 'rgba(92,92,106,.97)');
  g.addColorStop(0.75, 'rgba(112,112,126,.86)');
  g.addColorStop(1, 'rgba(126,126,140,0)');
  cx.fillStyle = g;
  cx.fillRect(x - 4, y - 4, Math.max(0, e + 16 - x + 4), VH + 8);
  for (let k = 0; k < 22; k++) {
    const X = e - 6 - (k % 4) * 13 + Math.sin(T * 1.7 + k * 1.9) * 8,
      Y = y + ((k * 37 + T * (k % 2 ? 9 : -7)) % (VH + 40)) - 10,
      R = 15 + (k % 5) * 4;
    oval(cx, k % 3 ? 'rgba(134,134,150,.5)' : 'rgba(168,168,184,.38)', X, Y, R, R * 0.8);
  }
  // Mira und Lio: zwei Hände
  const m = f.mira;
  if (f.hand) line(cx, '#e8b48c', 1.8, [game.P.x, game.P.y + 2], [m.x * TS, m.y * TS + 2]);
}
