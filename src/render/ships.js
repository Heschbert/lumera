/**
 * Schiffe und Nebel der Seefahrt (#106, „Kein Satz ohne Bild“): Galeere, Fischerboot, Wracks und Vargas
 * Flaggschiff als Kachelbilder; dazu die bewegte graue Nebelwand (`fogFx`), die nach dem Sieg abzieht.
 */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { COVE } from '../world/wrecks.js';
import { VH, VW, cx } from './view.js';

const box = (g, c, x, y, w, h) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
const poly = (g, c, pts) => {
  g.fillStyle = c;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
};
const foam = (g, x, y, w) => {
  g.fillStyle = 'rgba(235,250,255,.4)';
  g.beginPath();
  g.ellipse(x + w / 2, y, w / 2, 3.5, 0, 0, 7);
  g.fill();
};

const SHIPS = {
  /** Rudergaleere (6×2): flacher Rumpf, Ruder, Bank mit Kette – hier sitzt Nerea. */
  galley(g, x, y) {
    foam(g, x - 2, y + 29, 100);
    g.strokeStyle = '#b98a54';
    g.lineWidth = 1.4;
    for (let k = 0; k < 7; k++) {
      g.beginPath();
      g.moveTo(x + 16 + k * 10, y + 8);
      g.lineTo(x + 10 + k * 10, y - 7);
      g.stroke();
    }
    poly(g, '#5a3a20', [
      [x - 6, y + 4],
      [x + 104, y + 2],
      [x + 92, y + 29],
      [x + 6, y + 29],
    ]);
    poly(g, '#8a5c34', [
      [x, y + 7],
      [x + 96, y + 5],
      [x + 90, y + 17],
      [x + 5, y + 18],
    ]);
    for (let k = 0; k < 7; k++) box(g, '#4a2e18', x + 12 + k * 11, y + 7, 3, 9);
    box(g, '#c8a040', x + 2, y + 20, 92, 1.4);
    box(g, '#9a9aa4', x + 34, y + 17, 9, 1.2); // Kette
    poly(g, '#a8322a', [
      [x + 96, y + 3],
      [x + 104, y - 12],
      [x + 107, y + 2],
    ]);
    g.lineWidth = 1;
  },
  /** Fischerboot (4×3): ein Mast, Segel eingerollt, Netze an Deck. */
  sloop(g, x, y) {
    foam(g, x + 2, y + 44, 62);
    poly(g, '#3f6a86', [
      [x - 2, y + 24],
      [x + 68, y + 21],
      [x + 58, y + 44],
      [x + 8, y + 44],
    ]);
    box(g, '#e8e2d2', x + 2, y + 25, 62, 2.4);
    box(g, '#7a5230', x + 6, y + 20, 54, 4);
    box(g, '#5a3a20', x + 32, y - 24, 2.6, 46);
    box(g, '#5a3a20', x + 16, y - 12, 34, 2);
    g.fillStyle = '#efe8d6';
    g.beginPath();
    g.roundRect(x + 17, y - 11, 32, 5, 2.5);
    g.fill();
    for (let k = 0; k < 4; k++) box(g, '#8a7a5a', x + 21 + k * 8, y - 11, 1, 5);
    g.strokeStyle = 'rgba(230,220,190,.8)';
    for (let k = 0; k < 5; k++) {
      g.beginPath();
      g.arc(x + 14 + k * 4, y + 20, 4, Math.PI, 0);
      g.stroke();
    }
    box(g, '#c86a2a', x + 48, y + 14, 7, 7);
  },
  /** Bugstück eines zweiten Wracks im Sand (2×1). */
  wreckbow(g, x, y) {
    box(g, 'rgba(90,70,40,.35)', x - 1, y + 13, 34, 3);
    // gebogener Vordersteven, dahinter abgebrochene Planken und Rippen
    poly(g, '#4f463e', [
      [x + 1, y + 15],
      [x + 4, y + 1],
      [x + 12, y + 4],
      [x + 16, y + 1],
      [x + 21, y + 7],
      [x + 26, y + 5],
      [x + 31, y + 15],
    ]);
    for (let k = 0; k < 3; k++) box(g, '#7a6e60', x + 4 + k * 2, y + 5 + k * 3.4, 20 + k * 2, 1);
    g.strokeStyle = '#6e6256';
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(x + 2, y + 14);
    g.quadraticCurveTo(x - 1, y - 3, x + 6, y - 13);
    g.stroke();
    g.lineWidth = 1.8;
    for (const [a, h] of [
      [13, 9],
      [20, 13],
      [27, 7],
    ]) {
      g.beginPath();
      g.moveTo(x + a, y + 8);
      g.quadraticCurveTo(x + a + 3, y, x + a + 1, y + 6 - h);
      g.stroke();
    }
    g.lineWidth = 1;
  },
  /** Vargas Flaggschiff (7×4), Bug nach Westen: grau, zerrissene Segel, Sturmlaterne am Bug. */
  flagship(g, x, y) {
    foam(g, x - 4, y + 60, 118);
    poly(g, '#3a3c46', [
      [x - 10, y + 20],
      [x + 92, y + 26],
      [x + 96, y + 8],
      [x + 114, y + 6],
      [x + 108, y + 61],
      [x + 10, y + 61],
    ]);
    poly(g, '#4e515d', [
      [x - 6, y + 24],
      [x + 110, y + 30],
      [x + 109, y + 37],
      [x - 1, y + 33],
    ]);
    box(g, '#8f8a78', x - 4, y + 23, 98, 1.6);
    for (let k = 0; k < 7; k++) box(g, '#14151c', x + 14 + k * 12, y + 41, 5, 4);
    for (let k = 0; k < 3; k++) box(g, '#8a92a8', x + 98 + k * 4.4, y + 14, 3, 4);
    for (const [mx, h] of [
      [28, 60],
      [66, 68],
    ]) {
      box(g, '#26262e', x + mx, y + 28 - h, 3, h);
      box(g, '#26262e', x + mx - 17, y + 34 - h, 37, 2);
      poly(g, '#9a9ba6', [
        [x + mx - 16, y + 36 - h],
        [x + mx + 19, y + 36 - h],
        [x + mx + 16, y + 56 - h],
        [x + mx + 9, y + 50 - h],
        [x + mx + 5, y + 62 - h],
        [x + mx - 3, y + 52 - h],
        [x + mx - 10, y + 64 - h],
      ]);
      box(g, 'rgba(30,30,44,.25)', x + mx + 4, y + 36 - h, 12, 14);
    }
    g.strokeStyle = '#26262e';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(x - 6, y + 21);
    g.lineTo(x - 18, y + 9);
    g.stroke();
    g.lineWidth = 1;
    box(g, '#1c1c24', x - 21, y + 8, 7, 9); // Laternenkasten
  },
  /** Was vom Flaggschiff bleibt: zwei schiefe Mastspitzen und Treibholz. */
  sunken(g, x, y) {
    g.strokeStyle = '#26262e';
    g.lineWidth = 3;
    for (const [a, b, c] of [
      [34, 40, 26],
      [74, 46, 62],
    ]) {
      g.beginPath();
      g.moveTo(x + a, y + b);
      g.lineTo(x + c, y + b - 34);
      g.moveTo(x + c - 7, y + b - 22);
      g.lineTo(x + c + 15, y + b - 26);
      g.stroke();
      foam(g, x + a - 9, y + b, 18);
    }
    poly(g, 'rgba(150,152,164,.8)', [
      [x + 56, y + 23],
      [x + 78, y + 20],
      [x + 70, y + 36],
    ]);
    g.lineWidth = 1;
    for (const [a, b] of [
      [6, 30],
      [52, 54],
      [94, 34],
    ])
      box(g, '#5a4636', x + a, y + b, 12, 2.4);
  },
  /** Vermisstentafel am Kai (1×1). */
  board(g, x, y) {
    box(g, 'rgba(0,0,0,.25)', x, y + 13, 16, 2);
    box(g, '#5a3a20', x + 1, y - 2, 2, 17);
    box(g, '#5a3a20', x + 13, y - 2, 2, 17);
    box(g, '#7a5230', x - 1, y - 12, 18, 13);
    box(g, '#e8dcc0', x + 1, y - 10, 14, 9);
    for (let k = 0; k < 3; k++) box(g, '#3a2a1a', x + 3, y - 8.4 + k * 2.6, 10 - k * 2, 1);
  },
  /** Reling des Decks (`w` Felder breit). */
  deckrail(g, x, y, l) {
    box(g, '#2c1c10', x, y + 6, l.w * TS, 10);
    box(g, '#7a5230', x, y + 2, l.w * TS, 4);
    box(g, '#a87444', x, y + 2, l.w * TS, 1.2);
    for (let k = 0; k < l.w * 2; k++) box(g, '#5a3a20', x + k * 8 + 2, y + 6, 3, 9);
  },
  /** Ein Feld eines gestürzten Masts. */
  deckmast(g, x, y) {
    box(g, 'rgba(0,0,0,.3)', x + 3, y, 13, TS);
    box(g, '#4a3220', x + 2, y, 11, TS);
    box(g, '#7a5634', x + 3, y, 5, TS);
    box(g, '#2c1c10', x + 2, y + 6, 11, 1.4);
    box(g, 'rgba(190,190,200,.7)', x - 3, y + 9, 9, 6);
  },
  /** Stehender Mast an Deck: Fuß mit Tauen, der Schaft läuft nach oben aus dem Bild. */
  deckpost(g, x, y) {
    box(g, 'rgba(0,0,0,.3)', x + 1, y + 12, 15, 4);
    box(g, '#1c1c24', x + 3, y - 34, 10, 48);
    box(g, '#4a4c58', x + 4, y - 34, 4, 47);
    box(g, '#8f8a78', x + 2, y + 2, 12, 2);
    box(g, '#8f8a78', x + 2, y + 6, 12, 2);
    box(g, '#26262e', x - 8, y - 30, 32, 3);
    poly(g, 'rgba(154,155,166,.8)', [
      [x - 7, y - 27],
      [x + 23, y - 27],
      [x + 19, y - 15],
      [x + 13, y - 20],
      [x + 8, y - 13],
      [x + 1, y - 19],
      [x - 4, y - 12],
    ]);
  },
  /** Fuß der Sturmlaterne am Bug; das Licht zeichnet `sinkFx`. */
  decklantern(g, x, y) {
    box(g, '#1c1c24', x + 6, y - 6, 4, 20);
    box(g, '#2c2c38', x + 1, y - 22, 14, 17);
    box(g, '#0e0e14', x + 3, y - 20, 10, 13);
    box(g, '#1c1c24', x - 1, y - 25, 18, 4);
  },
};

/** Zeichnet ein Schiff, wenn das Wahrzeichen eines ist. @returns {boolean} */
export function drawShip(g, l) {
  const f = SHIPS[l.k];
  if (f) f(g, l.x * TS, l.y * TS, l);
  return !!f;
}

let puff = null;
/** Weiche Nebelwolke, einmal vorgezeichnet. */
export function puffImg() {
  if (puff) return puff;
  puff = document.createElement('canvas');
  puff.width = puff.height = 64;
  const g = puff.getContext('2d'),
    r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  r.addColorStop(0, 'rgba(176,180,192,.62)');
  r.addColorStop(0.55, 'rgba(160,164,178,.3)');
  r.addColorStop(1, 'rgba(150,154,170,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return puff;
}

/** Schattenriss eines verlorenen Schiffs in der Nebelwand. */
function ghostShip(x, y, a) {
  cx.fillStyle = `rgba(52,56,70,${a})`;
  cx.beginPath();
  cx.moveTo(x - 24, y);
  cx.lineTo(x + 26, y - 2);
  cx.lineTo(x + 19, y + 11);
  cx.lineTo(x - 17, y + 11);
  cx.fill();
  cx.fillRect(x - 9, y - 30, 2, 31);
  cx.fillRect(x + 8, y - 25, 2, 26);
  cx.fillRect(x - 17, y - 25, 18, 10);
  cx.fillRect(x + 1, y - 20, 16, 9);
}

/** Licht der Sturmlaterne am Bug: grau, nach dem Kraken golden. */
function stormLantern(w) {
  const l = w.lm.find((m) => m.k === 'flagship');
  if (!l) return;
  const x = l.x * TS - 17.5,
    y = l.y * TS + 12.5,
    gold = game.S.done.nebel,
    p = 0.75 + Math.sin(game.tm * 2.4) * 0.2,
    c = gold ? '255,206,96' : '196,200,216';
  const r = cx.createRadialGradient(x, y, 1, x, y, 26);
  r.addColorStop(0, `rgba(${c},${0.75 * p})`);
  r.addColorStop(1, `rgba(${c},0)`);
  cx.fillStyle = r;
  cx.fillRect(x - 26, y - 26, 52, 52);
  cx.fillStyle = `rgb(${c})`;
  cx.fillRect(x - 2, y - 3, 4, 6);
}

/** Wie weit der Nebel in Höhe y (Pixel) zurückweicht: Der Schiffsfriedhof bleibt zu sehen. */
const cove = (y) => {
  const q = Math.min((y / TS - COVE.y0 + 3) / 3, (COVE.y1 + 3 - y / TS) / 3);
  return COVE.dx * TS * Math.max(0, Math.min(1, q));
};

/** Die graue Wand auf dem Meer und der Nebel über der Lagune (Bereiche in `w.fog`). */
export function fogFx(w) {
  if (!w.fog) return;
  stormLantern(w);
  const S = game.S,
    k = lanternOut() ? 0.85 : S.flags.sea_end ? 0 : S.done.nebel ? 0.35 : 1;
  if (!k) return;
  const T = game.tm,
    X0 = game.cam.x,
    Y0 = game.cam.y,
    img = puffImg();
  const [wall, lag] = w.fog;
  const wx = wall.x0 * TS;
  if (X0 + VW > wx - 40) {
    for (const [x, y] of [
      [wall.x0 + 2.6, w.h * 0.54],
      [wall.x0 + 3.4, w.h * 0.72],
      [wall.x0 + 2.2, w.h * 0.9],
    ])
      ghostShip(x * TS, y * TS + Math.sin(T * 0.6 + y) * 1.5, 0.85 * k);
    const g = cx.createLinearGradient(wx - 20, 0, wx + 80, 0);
    g.addColorStop(0, 'rgba(150,154,168,0)');
    g.addColorStop(1, `rgba(132,136,150,${0.82 * k})`);
    cx.fillStyle = g;
    for (let y = Math.floor((Y0 - 10) / 8) * 8; y < Y0 + VH + 10; y += 8) {
      const d = cove(y);
      cx.translate(d, 0);
      cx.fillRect(wx - 20, y, w.w * TS - wx + 60, 8);
      cx.translate(-d, 0);
    }
    cx.globalAlpha = k;
    for (let i = 0; i < w.h / 2; i++) {
      const y = i * 32 + Math.sin(T * 0.3 + i) * 8;
      if (y < Y0 - 60 || y > Y0 + VH + 60) continue;
      const x = wx + 8 + cove(y) + Math.sin(T * 0.22 + i * 1.9) * 14;
      cx.drawImage(img, x - 44, y - 40, 96, 80);
      cx.drawImage(img, x + 6, y - 24, 110, 90);
    }
  }
  if (Y0 < lag.y1 * TS) {
    const span = (lag.x1 - lag.x0) * TS;
    cx.globalAlpha = 0.62 * k;
    for (let i = 0; i < 20; i++) {
      const x = lag.x0 * TS + ((((i * 97 + T * (5 + (i % 3) * 2)) % span) + span) % span),
        y = (lag.y0 + ((i * 5.3) % (lag.y1 - lag.y0))) * TS,
        s = 90 + (i % 4) * 22;
      if (x < X0 - s || x > X0 + VW + s) continue;
      cx.drawImage(img, x - s / 2, y - s / 3, s, s * 0.66);
    }
  }
  cx.globalAlpha = 1;
}

/** Ist die Sturmlaterne verloren (Story S5)? Erst nach dem Finale brennt sie wieder. */
export const lanternOut = (S = game.S) =>
  !!S.flags.sea_lost && !(S.flags.space_end && !S.flags.end_dark);

/** Das sinkende Deck: Laterne, Wasserfront, Balken über den Eingeklemmten, Regen. */
export function sinkFx() {
  const w = game.world;
  if (w.id !== 'deck') return;
  const T = game.tm,
    l = w.lm.find((m) => m.k === 'decklantern');
  if (!game.S.flags.sea_lost) {
    const x = l.x * TS + 8,
      y = l.y * TS - 14,
      r = cx.createRadialGradient(x, y, 1, x, y, 54);
    r.addColorStop(0, 'rgba(255,206,96,.8)');
    r.addColorStop(1, 'rgba(255,206,96,0)');
    cx.fillStyle = r;
    cx.fillRect(x - 54, y - 54, 108, 108);
    cx.fillStyle = '#ffe9a8';
    cx.fillRect(x - 3, y - 4, 6, 8);
  }
  const s = game.sink;
  if (s) {
    const x = s.front * TS;
    cx.fillStyle = 'rgba(20,60,96,.5)';
    cx.fillRect(x - 40, 4 * TS, 40, 9 * TS);
    for (let y = 4; y <= 12; y++) {
      const o = Math.sin(T * 5 + y * 1.3) * 5;
      cx.fillStyle = 'rgba(238,250,255,.9)';
      cx.fillRect(x + o - 3, y * TS, 5, TS);
      cx.fillStyle = 'rgba(238,250,255,.4)';
      cx.fillRect(x + o - 16, y * TS + 5, 12, 3);
    }
  }
}

/** Über den Figuren: Balken auf den Eingeklemmten und Regen. */
export function sinkTop() {
  const w = game.world,
    T = game.tm;
  if (w.id !== 'deck') return;
  for (const n of w.npcs) {
    if (!n.crew || n.free) continue;
    // gestürzte Rah: mit jedem Hieb kürzer
    const x = n.x * TS,
      y = n.y * TS,
      k = 1 - (n.hits || 0) * 0.28;
    cx.save();
    cx.translate(x, y + 4);
    cx.rotate(-0.35);
    cx.fillStyle = '#3a2616';
    cx.fillRect(-20 * k, -3, 40 * k, 8);
    cx.fillStyle = '#7a5634';
    cx.fillRect(-20 * k, -3, 40 * k, 3);
    cx.restore();
    cx.strokeStyle = `rgba(255,233,168,${0.5 + Math.sin(T * 6) * 0.3})`;
    cx.lineWidth = 1.2;
    cx.beginPath();
    cx.ellipse(x, y + 6, 15, 6, 0, 0, 7);
    cx.stroke();
  }
  cx.lineWidth = 1;
  cx.fillStyle = 'rgba(190,210,235,.4)';
  for (let k = 0; k < 40; k++) {
    const x = game.cam.x + ((k * 71 + T * 90) % (VW + 20)),
      y = game.cam.y + ((k * 43 + T * 260) % (VH + 20));
    cx.fillRect(x, y, 1, 7);
  }
}
