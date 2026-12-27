/** Kapitel 0: Reh, Graulinge, Licht und Grau auf dem Waldpfad (Wald selbst: `forest.js`), Staub der Nacht der Leere. */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { SPOTS } from '../game/evening.js';
import { drawSprite } from './sprites.js';
import { BANDS, OAK, onWay } from '../world/wood.js';
import { forest } from './forest.js';
import { glowAt, line, oval, poly, rnd } from './halls.js';
import { VH, VW, cx } from './view.js';

const FUR = {
  live: ['#b8703a', '#8a4d22', '#d99a5e', '#f1dcb6', '#2a1a10', '#fff6e4'],
  grey: ['#9c9ca4', '#76767f', '#b4b4bb', '#c6c6cc', '#4c4c55', '#d4d4da'],
};
/**
 * Ein Reh, Hufe auf (x, y). `o`: left, v (Tempo), gait (Schrittphase), up (Sprunghöhe), head (0 aufrecht, 0.5 Lauf,
 * 2 äsen), back (sieht zurück), fear (zittert), grey (erstarrt).
 */
export function deerFigure(x, y, o = {}) {
  const T = game.tm,
    [fur, dark, light, belly, hoof, white] = o.grey ? FUR.grey : FUR.live,
    run = Math.min(1, (o.v || 0) / 70),
    g = o.gait || 0,
    up = o.up || 0,
    air = Math.min(1, up / 8),
    bob = run * Math.abs(Math.sin(g)) * 3 + (o.grey ? 0 : Math.sin(T * 2) * 0.25 * (1 - run)),
    tilt = run * Math.sin(g * 2) * 0.09 - (up && (o.rise ?? 1)) * 0.1 * air,
    shake = o.fear ? Math.sin(T * 42) * 0.5 : 0;
  oval(cx, `rgba(0,0,0,${0.3 - air * 0.12})`, x, y + 1, 12 - air * 3, 3);
  cx.save();
  cx.translate(x + shake, y - up);
  if (o.left) cx.scale(-1, 1);
  const leg = (hx, ph, fore, far) => {
    // Hüfte, Knie, Huf; im Sprung vorn angezogen, hinten gestreckt
    const sw = air ? (fore ? 0.95 : -0.95) * air : Math.sin(g + ph) * 0.72 * run,
      bend = air ? 0.9 * air : Math.max(0, Math.cos(g + ph)) * 1.15 * run,
      kx = hx + Math.sin(sw) * 6.4,
      ky = -12 - bob + Math.cos(sw) * 6.4,
      a2 = sw + (fore ? -bend : bend * -0.8) + (fore ? 0 : 0.14 * (1 - run)),
      fx = kx + Math.sin(a2) * 6.6,
      fy = Math.min(0, ky + Math.cos(a2) * 6.6);
    line(cx, far ? dark : fur, 2.7, [hx, -13 - bob], [kx, ky]);
    line(cx, far ? dark : fur, 1.7, [kx, ky], [fx, fy]);
    oval(cx, hoof, fx + 0.4, fy - 0.3, 1.3, 1);
  };
  cx.lineCap = 'round';
  leg(-6.4, 2.7, false, true);
  leg(6.2, 0.5, true, true);
  cx.save();
  cx.translate(0, -15 - bob);
  cx.rotate(tilt);
  // Spiegel und Wedel
  oval(cx, white, -10.4, -0.6, 2.8, 3.6);
  oval(
    cx,
    fur,
    -10.6,
    -3.4 - run * 1.6 + (o.grey ? 0 : Math.max(0, Math.sin(T * 5.3)) * -1),
    1.6,
    2.2,
  );
  // Rumpf: Keule, Rippen, Brust; heller Bauch, dunkler Aalstrich
  oval(cx, fur, -5.6, -0.6, 6.4, 5.6);
  oval(cx, fur, 0, 0, 8.4, 4.7);
  oval(cx, fur, 5.4, 0.2, 5.2, 5.3);
  oval(cx, belly, 0.6, 3.4, 6.4, 1.7);
  cx.strokeStyle = dark;
  cx.lineWidth = 1.5;
  cx.beginPath();
  cx.moveTo(-10, -4);
  cx.quadraticCurveTo(-1, -6.4, 7, -4.8);
  cx.stroke();
  oval(cx, light, -5.4, -2.6, 3.4, 1.8);
  oval(cx, light, 5, -2.2, 2.6, 1.6);
  for (const [a, b] of [
    [-7, -1.6],
    [-4, -3],
    [-4.6, 0.2],
    [-1.4, -2],
    [1.4, -3],
    [0.6, -0.2],
    [3.6, -1.4],
  ])
    oval(cx, white, a, b, 0.75, 0.65);
  // Hals und Kopf
  const h = o.head || 0,
    na = h > 1 ? -1.05 + (h - 1) * 1.75 : -1.05 + h * 0.5,
    nl = 10.5,
    hx = 7.4 + Math.cos(na) * nl,
    hy = -2 + Math.sin(na) * nl;
  cx.strokeStyle = fur;
  cx.lineCap = 'round';
  for (const [lw, k] of [
    [6.4, 0.35],
    [4.8, 0.7],
    [3.8, 1],
  ]) {
    cx.lineWidth = lw;
    cx.beginPath();
    cx.moveTo(6.6, -1.4);
    cx.lineTo(6.6 + (hx - 6.6) * k, -1.4 + (hy + 1.4) * k);
    cx.stroke();
  }
  oval(cx, belly, 6.6 + (hx - 6.6) * 0.5 + 1.4, -1.4 + (hy + 1.4) * 0.5 + 1.2, 1.3, 2.6);
  cx.translate(hx, hy);
  if (o.back) cx.scale(-1, 1);
  cx.rotate(h > 1 ? (h - 1) * 0.9 : -tilt);
  const ear = o.grey ? 0 : Math.sin(T * 1.7) > 0.86 ? 0.5 : o.fear ? -0.5 : 0;
  for (const [s, c] of [
    [-1, dark],
    [1, fur],
  ]) {
    cx.save();
    cx.translate(-1.6 + s * 0.9, -2);
    cx.rotate(-0.75 + s * 0.42 - ear * s);
    oval(cx, c, 0, -3.8, 1.5, 4.1);
    oval(cx, belly, 0.2, -3.6, 0.7, 2.7);
    cx.restore();
  }
  oval(cx, fur, 0, -0.4, 3.5, 3);
  oval(cx, fur, 3.4, 0.9, 3.3, 1.9);
  oval(cx, belly, 3.6, 2, 2.4, 0.9);
  oval(cx, hoof, 6.3, 0.3, 1.1, 0.9);
  oval(cx, hoof, 1.1, -0.8, 1.05, 1.2);
  if (!o.grey) oval(cx, '#fff', 1.4, -1.2, 0.4);
  cx.restore();
  leg(-4.6, 0, false, false);
  leg(7.4, 3.4, true, false);
  cx.restore();
}

/**
 * Ein Grauling: hager, aus Staub, Rinde und Reisig. Angesehen steht er da wie gesprungener Stein, sonst zerfasert er
 * beim Gehen. `e.born`: er wächst gerade aus dem Boden.
 */
export function grauFigure(e, flash) {
  const T = game.tm,
    age = e.born === undefined ? 9 : T - e.born,
    up = Math.min(1, age / 0.8),
    still = e.still && up >= 1,
    j = still ? 0 : 1,
    w = (k, m = 1.4) => j * Math.sin(T * 9 + k * 2.4) * m,
    [c0, c1, c2] = flash
      ? ['#fff', '#fff', '#fff']
      : still
        ? ['#6e6e7a', '#a2a2ae', '#cfcfd8']
        : ['#25232e', '#454250', '#6d6a7a'],
    grab = e.st === 'wind' ? Math.min(6, 6 - (e.tt || 0) * 5) : 0,
    lean = still ? 0 : Math.sin(T * 4.4) * 1.6;
  if (!still && !flash)
    for (let k = 0; k < 9; k++) {
      const q = (T * 0.8 + k * 0.111) % 1;
      oval(
        cx,
        `rgba(120,118,136,${0.3 * (1 - q)})`,
        Math.sin(k * 2.2 + T) * (5 + q * 7),
        8 - q * 26,
        3 + q * 5,
        2 + q * 3,
      );
    }
  // Risse im Boden, aus denen er kommt
  if (up < 1)
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9;
      line(cx, 'rgba(20,18,26,.8)', 1.4, [0, 9], [Math.cos(a) * 13 * up, 9 + Math.sin(a) * 5 * up]);
    }
  cx.save();
  cx.beginPath();
  cx.rect(-40, -60, 80, 69.5);
  cx.clip();
  cx.translate(0, (1 - up) * 38);
  cx.scale(1.18, 1.18);
  // Beine und Fetzen: Wurzeln, die nachschleifen
  for (const [a, b, k] of [
    [-3, -6, 1],
    [3, 6, 2],
    [0, -1.5, 3],
    [1.5, 3, 4],
  ])
    line(
      cx,
      k < 3 ? c1 : c0,
      k < 3 ? 2.6 : 1.8,
      [a, -2],
      [(a + b) / 2 + w(k), 3],
      [b + w(k, 2), 8],
    );
  // Leib: schmale Rinde mit Höhlung
  poly(
    cx,
    c0,
    [-5, 1],
    [-6.4 + lean, -13],
    [-3 + lean, -18],
    [3.4 + lean, -18],
    [6.4 + lean, -13],
    [5, 1],
    [2, 4 + w(5)],
    [0, 1],
    [-2, 4 + w(6)],
  );
  poly(cx, c1, [-4, 0], [-5.4 + lean, -12.6], [-2.6 + lean, -17], [1 + lean, -17], [0.6, -4]);
  for (let k = 0; k < 4; k++)
    line(cx, c0, 0.9, [-4 + lean * 0.6, -5 - k * 2.8], [0.8 + lean * 0.6, -4.2 - k * 2.8]);
  line(cx, c2, 0.9, [-4.6, -1], [-5.7 + lean, -12.4], [-2.8 + lean, -17.2]);
  // Arme bis zum Boden, beim Zugreifen erhoben
  for (const s of [-1, 1]) {
    const sx = s * 5 + lean,
      ex = s * (10.5 + grab * 0.5) + w(s + 7),
      ey = -7 - grab * 1.6,
      hx = s * (10 + grab * 1.2) + w(s + 9),
      hy = 2 - grab * 3.4;
    line(cx, c1, 2.3, [sx, -14], [ex, ey], [hx, hy]);
    line(cx, c2, 0.8, [sx, -14.8], [ex + s * 0.8, ey]);
    for (const a of [-2.6, -0.4, 1.8]) line(cx, c1, 1, [hx, hy], [hx + a + s, hy + 5 - grab * 0.4]);
  }
  // Schädel mit Astgeweih, leicht schief
  cx.translate(lean * 1.2, -21);
  cx.rotate(still ? 0.12 : Math.sin(T * 2.1) * 0.16);
  for (const s of [-1, 1]) {
    line(cx, c1, 1.7, [s * 2, -3], [s * 5.4, -8], [s * 5, -13.5]);
    line(cx, c1, 1.2, [s * 5.2, -8.4], [s * 9.6, -11], [s * 10.4, -14]);
    line(cx, c1, 1, [s * 5.1, -11], [s * 2.6, -14.6]);
  }
  poly(
    cx,
    c1,
    [-4.4, -2.6],
    [-2.6, -5],
    [2.6, -5],
    [4.4, -2.6],
    [3, 2.6],
    [1, 6.4],
    [-1, 6.4],
    [-3, 2.6],
  );
  poly(cx, c2, [-4, -2.6], [-2.4, -4.6], [1, -4.6], [-0.6, 0], [-2, 2]);
  for (const s of [-1, 1]) {
    oval(cx, '#0c0b12', s * 1.9, -0.9, 1.5, 2);
    if (!still) {
      glowAt(s * 1.9, -0.9, 6, '220,226,255', 0.55);
      oval(cx, '#f4f6ff', s * 1.9, -0.7, 0.8, 1);
    }
  }
  line(cx, '#0c0b12', 0.9, [0, 1.6], [0, 5]);
  if (still && !flash) {
    line(cx, 'rgba(40,40,52,.8)', 0.7, [-3, -4], [-1, -1], [-2, 2]);
    line(cx, 'rgba(255,255,255,.35)', 0.7, [2.6, -4.4], [3.8, -1.6]);
  }
  cx.restore();
}

const seen = (x, y, m = 60) =>
  x > game.cam.x - m && x < game.cam.x + VW + m && y > game.cam.y - m && y < game.cam.y + VH + m;

/** Ausschnitt des vorgezeichneten Walds; `top`: erst ab diesem Anteil der Bildhöhe. */
const paste = (img, A, top = 0) => {
  const x = Math.max(0, Math.floor(game.cam.x) - 6),
    y = Math.max(0, Math.floor(game.cam.y + VH * top) - 6),
    w = Math.min(A.W - x, Math.ceil(VW) + 14),
    h = Math.min(A.H - y, Math.ceil(VH * (1 - top)) + 14);
  if (w > 0 && h > 0) cx.drawImage(img, x * 2, y * 2, w * 2, h * 2, x, y, w, h);
};

let crown = null;
/** Laubbüschel der Eiche um (x, y); `q`: Anteil, der schon gefallen ist. */
function tufts(g, x, y, q) {
  for (let k = 0; k < 44; k++) {
    if ((k * 0.618) % 1 < q) continue;
    const a = k * 2.4,
      m = Math.sqrt(k / 44),
      X = x + Math.cos(a) * m * 66,
      Y = y + Math.sin(a) * m * 23;
    oval(g, '#234d2c', X + 1, Y + 3, 14, 10);
    oval(g, k % 3 ? '#377a3a' : '#4b8f45', X, Y, 12.5, 8.6);
    oval(g, '#86bd5c', X - 4, Y - 4, 4.6, 2);
  }
}

/** Die alte Eiche: Am Wendepunkt lösen sich ihre Blätter und fallen als Asche. */
function oak(r) {
  const x = OAK.x * TS,
    y = OAK.y * TS,
    q = r.turn ? Math.min(1, (game.tm - r.turnAt) / 2.6) : 0;
  if (!seen(x, y, 130)) return;
  oval(cx, 'rgba(0,0,0,.35)', x + 6, y + 3, 36, 9);
  poly(
    cx,
    '#2f221a',
    [x - 30, y + 7],
    [x - 13, y - 6],
    [x - 12, y - 40],
    [x + 12, y - 40],
    [x + 13, y - 6],
    [x + 32, y + 6],
    [x + 12, y + 3],
    [x + 3, y + 9],
    [x - 10, y + 3],
  );
  poly(
    cx,
    '#574030',
    [x - 22, y + 5],
    [x - 10, y - 8],
    [x - 9, y - 40],
    [x + 2, y - 40],
    [x + 1, y - 5],
    [x - 4, y + 5],
  );
  for (let k = 0; k < 6; k++)
    line(
      cx,
      '#241811',
      1,
      [x - 7 + k * 3, y - 38],
      [x - 8 + k * 3.4, y - 22],
      [x - 7 + k * 3, y - 6],
    );
  oval(cx, '#150d09', x + 4, y - 20, 4.4, 6.4);
  for (const [a, b] of [
    [-58, -52],
    [-34, -72],
    [2, -80],
    [36, -70],
    [58, -50],
  ])
    line(cx, '#3a2a20', 5, [x, y - 34], [x + a * 0.5, y - 34 + (b + 34) * 0.6], [x + a, y + b]);
  // Krone: steht sie still, reicht ein Bild; beim Wendepunkt lösen sich die Büschel einzeln
  if (!r.turn) {
    if (!crown) {
      crown = document.createElement('canvas');
      crown.width = 340;
      crown.height = 170;
      const g = crown.getContext('2d');
      g.scale(2, 2);
      tufts(g, 85, 42, 0);
    }
    cx.drawImage(crown, x - 85, y - 102, 170, 85);
  } else if (q < 1) tufts(cx, x, y - 60, q);
}

const rays = document.createElement('canvas');
/** Lichtbahnen und Dunst: klein vorgezeichnet und einmal über das Bild gelegt (jede einzeln groß zu malen, bremst Handys). */
function lightRays(r) {
  const a = 1 - r.pale,
    { x, y } = game.cam;
  if (a > 0.02) {
    const R = 4,
      w = Math.ceil(VW / R) + 2,
      h = Math.ceil(VH / R) + 2;
    if (rays.width !== w || rays.height !== h) ((rays.width = w), (rays.height = h));
    const g = rays.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, w, h);
    for (let k = Math.floor((x - 120) / 74); k < (x + VW + 60) / 74; k++) {
      const X = (k * 74 + rnd(k, 3) * 40 - x) / R,
        b = (12 + rnd(k, 4) * 22) / R,
        s = a * (0.12 + 0.07 * Math.sin(game.tm * 0.7 + k * 1.7));
      poly(g, `rgba(255,236,170,${s})`, [X, 0], [X + b, 0], [X + b + 86 / R, h], [X + 56 / R, h]);
    }
    // nach unten auslaufen
    const f = g.createLinearGradient(0, 0, 0, h);
    f.addColorStop(0, 'rgba(0,0,0,0)');
    f.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    const smooth = cx.imageSmoothingEnabled;
    cx.imageSmoothingEnabled = true;
    cx.drawImage(rays, x, y, w * R, h * R);
    cx.imageSmoothingEnabled = smooth;
  }
  // Blütenstaub im Licht, nach dem Kippen Asche
  for (let k = 0; k < 34; k++) {
    const ash = r.pale > (k % 10) / 10,
      v = ash ? 13 + (k % 4) * 5 : -3 - (k % 3) * 2,
      w = VW + 30,
      h = VH + 30,
      X = x - 15 + ((((k * 91.7 + Math.sin(game.tm * 0.6 + k) * 12 - x * 0.5) % w) + w) % w),
      Y = y - 15 + ((((k * 57.3 + game.tm * v - y * 0.5) % h) + h) % h);
    if (ash) oval(cx, `rgba(206,206,216,${0.4 + (k % 3) * 0.14})`, X, Y, 1.5, 0.9);
    else
      oval(
        cx,
        `rgba(255,240,170,${0.35 + 0.3 * Math.sin(game.tm * 2 + k)})`,
        X,
        Y,
        0.9 + (k % 3) * 0.3,
      );
  }
}

const mask = document.createElement('canvas'),
  M = 3;
/** Entzieht der Welt die Farbe, außer dort, wo noch Leben ist: um Lio, um das Reh, wo ein Grauling zersprang. */
function fade(r) {
  const { x, y } = game.cam,
    w = Math.ceil(VW / M) + 4,
    h = Math.ceil(VH / M) + 4,
    P = game.P,
    D = r.deer;
  if (mask.width !== w || mask.height !== h) ((mask.width = w), (mask.height = h));
  const g = mask.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, w, h);
  g.setTransform(1 / M, 0, 0, 1 / M, -x / M + 2, -y / M + 2);
  const e = g.createLinearGradient(r.edge + 50, 0, r.edge - 80, 0);
  e.addColorStop(0, 'rgba(118,122,134,1)');
  e.addColorStop(1, 'rgba(118,122,134,0)');
  g.fillStyle = e;
  g.fillRect(x - 9, y - 9, VW + 18, VH + 18);
  if (r.pale > 0) {
    g.fillStyle = `rgba(118,122,134,${r.pale})`;
    g.fillRect(x - 9, y - 9, VW + 18, VH + 18);
  }
  g.globalCompositeOperation = 'destination-out';
  const hole = (X, Y, R, a = 1, core = 0.45) => {
    const q = g.createRadialGradient(X, Y, 0, X, Y, R);
    q.addColorStop(0, `rgba(0,0,0,${a})`);
    q.addColorStop(core, `rgba(0,0,0,${a * 0.92})`);
    q.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = q;
    g.fillRect(X - R, Y - R, R * 2, R * 2);
  };
  hole(P.x, P.y, 62 + Math.sin(game.tm * 2) * 3);
  if (D.st !== 2) hole(D.x, D.y - 10, 42, 1, 0.6);
  for (const p of r.pools) {
    const k = 1 - (1 - Math.min(1, p.t / 0.9)) ** 3;
    if (seen(p.x, p.y, p.r)) hole(p.x, p.y, Math.max(4, p.r * k), 1, 0.7);
  }
  // Solange nur der Saum von rechts nachrollt, reicht der rechte Streifen
  const X0 = r.pale > 0 ? 0 : Math.max(0, Math.floor((r.edge - 84 - x) / M) + 2),
    W = w - X0;
  if (W <= 0) return;
  const lay = () => cx.drawImage(mask, X0, 0, W, h, x + (X0 - 2) * M, y - 2 * M, W * M, h * M);
  cx.save();
  cx.imageSmoothingEnabled = true;
  cx.globalCompositeOperation = 'saturation';
  lay();
  cx.globalCompositeOperation = 'source-over';
  cx.globalAlpha = 0.2;
  lay();
  cx.restore();
  // heller Saum der zurückkehrenden Farbe
  for (const p of r.pools) {
    if (p.t > 0.9) continue;
    const k = 1 - (1 - p.t / 0.9) ** 3;
    cx.strokeStyle = `rgba(214,255,160,${0.75 * (1 - k)})`;
    cx.lineWidth = 3;
    cx.beginPath();
    cx.ellipse(p.x, p.y, p.r * k * 0.8, p.r * k * 0.62, 0, 0, 7);
    cx.stroke();
  }
}

/** Staubschwaden: eine dichte, ziehende Bahn quer über den Weg. */
function bands() {
  for (const s of BANDS) {
    const p = onWay(s);
    if (!seen(p.x, p.y, 90)) continue;
    const nx = -p.dy,
      ny = p.dx;
    for (let k = 0; k < 30; k++) {
      const u = ((k / 30 + game.tm * 0.05) % 1) * 2 - 1,
        o = Math.sin(game.tm * 1.3 + k * 2.3) * 6,
        X = p.x + nx * u * 52 + p.dx * o,
        Y = p.y + ny * u * 52 + p.dy * o,
        a = 1 - Math.abs(u) ** 3;
      oval(
        cx,
        k % 3 ? `rgba(116,114,130,${0.42 * a})` : `rgba(190,190,206,${0.34 * a})`,
        X,
        Y,
        11 + (k % 4) * 2,
        8 + (k % 3) * 2,
      );
    }
  }
}

export function woodGround(r) {
  const A = forest(),
    D = r.deer;
  paste(A.back, A);
  oak(r);
  if (seen(D.x, D.y))
    deerFigure(D.x, D.y + 6, {
      left: D.left,
      v: D.st === 2 ? 0 : D.v,
      gait: D.gait,
      up: D.up,
      head: D.st === 2 ? 0 : D.head,
      back: D.st !== 2 && D.back,
      fear: D.fear,
      grey: D.st === 2,
    });
}

export function woodTop(r) {
  bands();
  paste(forest().front, forest(), 0.32);
  // fallendes Laub der Eiche über dem ganzen Bild
  if (r.turn && game.tm - r.turnAt < 6) {
    const t0 = game.tm - r.turnAt;
    for (let k = 0; k < 60; k++) {
      const t = t0 * (0.7 + rnd(k, 8) * 0.5) - rnd(k, 1) * 2;
      if (t < 0 || t > 3) continue;
      cx.save();
      cx.translate(
        OAK.x * TS - 110 + rnd(k, 2) * 220 + Math.sin(t * 3 + k) * 12,
        OAK.y * TS - 78 + t * 48,
      );
      cx.rotate(t * 3 + k);
      oval(cx, t < 0.8 ? '#7fae58' : '#a9a9b2', 0, 0, 2.8, 1.4);
      cx.restore();
    }
  }
  if (r.edge < game.cam.x + VW + 90 || r.pale > 0) fade(r);
  lightRays(r);
  // Splitter der Graulinge
  for (const b of r.bits) {
    cx.save();
    cx.globalAlpha = Math.min(1, (1.5 - b.t) * 2.4);
    oval(cx, 'rgba(0,0,0,.25)', b.x, b.y + 5, b.sz, b.sz * 0.4);
    cx.translate(b.x, b.y - b.z + 4);
    cx.rotate(b.a);
    poly(cx, '#b8b8c4', [-b.sz, b.sz * 0.6], [0, -b.sz], [b.sz, b.sz * 0.3]);
    poly(cx, '#7c7c8a', [-b.sz, b.sz * 0.6], [b.sz, b.sz * 0.3], [0, b.sz]);
    cx.restore();
  }
}

/** Oberwelt nach dem Waldpfad: das Reh, wie Lio es zurückgelassen hat. */
export function deerAtTemple() {
  const f = game.S?.flags;
  if (!f?.c0_wood || game.world.id !== 'over' || game.opening || game.S.done.reactor) return;
  if (f.c0_deer) {
    const [x, y] = [23.5 * TS, 31.9 * TS];
    if (!f.c0_night && seen(x, y)) deerFigure(x, y, { left: true, head: game.tm % 9 > 4 ? 2 : 0 });
  } else if (f.c0_deer_lost && seen(16.4 * TS, 24.9 * TS))
    deerFigure(16.4 * TS, 24.9 * TS, { grey: 1 });
}

/** Der letzte Abend: Mira an Lios Hand. */
export function eveningHands() {
  const f = game.evening;
  if (!f) return;
  const m = f.mira;
  line(cx, '#e8b48c', 1.8, [game.P.x, game.P.y + 2], [m.x * TS, m.y * TS + 2]);
}
/** Der letzte Abend: Schein und Stern an der nächsten Station. */
export function eveningStar() {
  const s = SPOTS[game.evening?.i];
  if (!s) return;
  const x = s.x * TS,
    y = s.y * TS,
    b = Math.sin(game.tm * 3) * 0.5 + 0.5,
    g = cx.createRadialGradient(x, y, 1, x, y, 17 + b * 3);
  g.addColorStop(0, `rgba(255,226,140,${0.4 + b * 0.2})`);
  g.addColorStop(1, 'rgba(255,226,140,0)');
  cx.fillStyle = g;
  cx.fillRect(x - 22, y - 22, 44, 44);
  drawSprite('tab_quests', x, y - 8 - b * 3);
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
