/** Zeichnet die Rätselbauten der fünf Zeitwerkzeuge (game/kits.js): Feuer, Spiegel, Boote, Hologramm, Schwebegurt. */
import { RH, RW, TS } from '../core/config.js';
import { game } from '../core/state.js';
import { beamLines, cellMid } from '../game/kits.js';
import { GLUT, KITS, flow, mirrorAt, sides } from '../world/kits.js';
import { facingSprite, drawSprite } from './sprites.js';
import { cx } from './view.js';

const box = (c, x, y, w, h) => ((cx.fillStyle = c), cx.fillRect(x, y, w, h));
const disc = (c, x, y, r) => {
  cx.fillStyle = c;
  cx.beginPath();
  cx.arc(x, y, r, 0, 7);
  cx.fill();
};
const flame = (x, y, k = 1) => {
  for (let n = 0; n < 4; n++) {
    const h = (5 + Math.sin(game.tm * 9 + n * 2 + x) * 2.5) * k;
    box(n % 2 ? '#ffd05a' : '#ff7a2a', x - 4 * k + n * 2.1 * k, y - h, 2 * k, h);
  }
};
const PLATE = { a: '#ff5a8a', b: '#4ae0ff', c: '#ffd24a' };

const DRAW = {
  // Steinzeit
  f(x, y, i, s, L) {
    box('#4a4038', x + 1, y + 9, 14, 6);
    box('#6a5a4a', x + 3, y + 7, 10, 4);
    flame(x + 8, y + 10, 1.2);
    L.push([x + 8, y + 5, 56]);
  },
  k(x, y, i, s, L) {
    box('#5a5048', x + 6, y + 8, 4, 7);
    box('#8a7a68', x + 2, y + 5, 12, 4);
    if (s && !s.lit.includes(i)) return box('#2a2420', x + 4, y + 4, 8, 2);
    flame(x + 8, y + 6);
    L.push([x + 8, y + 2, 48]);
  },
  e(x, y, i, s) {
    if (s?.ice.includes(i)) return box('rgba(120,190,230,.35)', x + 2, y + 9, 12, 4);
    box('#8ac8e8', x, y, 16, 16);
    box('#c8ecfa', x + 1, y + 1, 14, 4);
    box('#e8faff', x + 3, y + 3, 3, 8);
    box('#6aa8cc', x + 10, y + 7, 3, 7);
  },
  z(x, y) {
    cx.strokeStyle = 'rgba(200,225,240,.6)';
    cx.lineWidth = 1;
    for (let n = 0; n < 3; n++) {
      const a = (game.tm * 14 + n * 6) % 16;
      cx.beginPath();
      cx.moveTo(x + a - 3, y + 4 + n * 4);
      cx.quadraticCurveTo(x + a, y + 1 + n * 4, x + a + 3, y + 4 + n * 4);
      cx.stroke();
    }
  },
  // Antike
  T(x, y, i, s, L) {
    const on = !s || s.lit.includes(i);
    box('#7a6a4a', x + 2, y + 2, 12, 13);
    disc(on ? '#ffe680' : '#5a5040', x + 8, y + 7, 5);
    if (on) {
      disc('#fffbe0', x + 8, y + 7, 2.5);
      L.push([x + 8, y + 7, 44]);
    }
  },
  G(x, y, i, s) {
    if (!s || s.open.includes(i)) return;
    box('rgba(26,14,40,.92)', x, y, 16, 16);
    for (let n = 0; n < 4; n++)
      box('rgba(130,80,190,.5)', x + 2 + n * 3.5, y + 2 + ((game.tm * 9 + n * 5) % 11), 2, 3);
  },
  M(x, y, i, s, L, m) {
    const c = mirrorAt(m, s || { flip: [] }, i);
    box('#6a5a3a', x + 5, y + 11, 6, 4);
    cx.lineCap = 'round';
    for (const [col, w] of [
      ['#8a6a2a', 4.5],
      ['#fff0b0', 2],
    ]) {
      cx.strokeStyle = col;
      cx.lineWidth = w;
      cx.beginPath();
      cx.moveTo(x + 3, c === '/' ? y + 13 : y + 3);
      cx.lineTo(x + 13, c === '/' ? y + 3 : y + 13);
      cx.stroke();
    }
    cx.lineCap = 'butt';
  },
  Q(x, y, i, s, L) {
    box('#8a7a5a', x + 1, y + 1, 14, 14);
    disc('#fff3c0', x + 8, y + 8, 5);
    disc('#ffd24a', x + 8, y + 8, 3);
    L.push([x + 8, y + 8, 40]);
  },
  // Seefahrt
  w(x, y) {
    box('#1c4a66', x, y, 16, 16);
    const a = Math.sin(game.tm * 1.6 + x * 0.05 + y * 0.09) * 2;
    box('rgba(150,220,235,.35)', x + 3 + a, y + 5, 6, 1);
    box('rgba(150,220,235,.25)', x + 8 - a, y + 11, 5, 1);
  },
  o(x, y) {
    DRAW.w(x, y);
    box('#2a3a44', x + 2, y + 4, 12, 10);
    box('#5a7078', x + 3, y + 3, 9, 6);
    box('#7a929a', x + 4, y + 3, 5, 2);
  },
  D(x, y, i, s, L) {
    DRAW.w(x, y);
    const on = !s || s.b.includes(-1 - i);
    cx.strokeStyle = on ? '#ffe680' : 'rgba(255,230,128,.55)';
    cx.lineWidth = 1.5;
    cx.strokeRect(x + 2, y + 2, 12, 12);
    box('#8a5a34', x + 1, y + 1, 3, 3);
    box('#8a5a34', x + 12, y + 1, 3, 3);
    box('#8a5a34', x + 1, y + 12, 3, 3);
    box('#8a5a34', x + 12, y + 12, 3, 3);
    if (on) L.push([x + 8, y + 8, 40]);
  },
  '@'(x, y) {
    DRAW.w(x, y);
    cx.strokeStyle = 'rgba(200,235,245,.8)';
    cx.lineWidth = 1.2;
    for (let n = 1; n < 4; n++) {
      cx.beginPath();
      cx.arc(x + 8, y + 8, n * 2.2, game.tm * 4 + n, game.tm * 4 + n + 4);
      cx.stroke();
    }
  },
  // Moderne
  P(x, y, i, s, L, m, c) {
    const down = s && (s.h === i || game.kit?.i === i);
    box('#14141e', x + 1, y + 1, 14, 14);
    cx.strokeStyle = PLATE[c];
    cx.lineWidth = down ? 2.5 : 1.2;
    cx.strokeRect(x + 3, y + 3, 10, 10);
    if (down) (box(PLATE[c], x + 5, y + 5, 6, 6), L.push([x + 8, y + 8, 30]));
  },
  W(x, y, i, s, L, m, c) {
    const col = PLATE[c.toLowerCase()];
    if (s && !KITS.holo.solid(m, s, i, game.kit?.i ?? -1)) {
      box(col, x, y, 1, 16);
      box(col, x + 15, y, 1, 16);
      return;
    }
    cx.globalAlpha = 0.5 + Math.sin(game.tm * 5 + x) * 0.12;
    box(col, x + 1, y, 14, 16);
    cx.globalAlpha = 1;
    for (let n = 0; n < 4; n++)
      box('rgba(255,255,255,.55)', x + 1, y + ((n * 4 + game.tm * 10) % 16), 14, 1);
    L.push([x + 8, y + 8, 22]);
  },
  m(x, y, i, s, L) {
    const on = !s || s.on.includes(i);
    box('#23232f', x + 1, y + 1, 14, 14);
    box(on ? '#5fe08a' : '#3a4a6a', x + 3, y + 3, 10, 7);
    box(
      on ? '#eafff0' : '#8ab0e0',
      x + 4,
      y + 5,
      on ? 8 : 3 + (Math.floor(game.tm * 2) % 2) * 2,
      1.5,
    );
    L.push([x + 8, y + 7, on ? 34 : 18]);
  },
  // Zukunft
  '+'(x, y, i, s, L) {
    box('#2a2a44', x, y, 16, 16);
    cx.strokeStyle = `rgba(185,164,255,${0.6 + Math.sin(game.tm * 4) * 0.25})`;
    cx.lineWidth = 1.5;
    cx.strokeRect(x + 2, y + 2, 12, 12);
    box('#b9a4ff', x + 7, y + 4, 2, 8);
    box('#b9a4ff', x + 4, y + 7, 8, 2);
    L.push([x + 8, y + 8, 22]);
  },
  '*'(x, y, i, s, L) {
    box('#3a3a4a', x + 1, y + 1, 14, 14);
    if (!s || s.got.includes(i)) return box('#5fe08a', x + 6, y + 6, 4, 4);
    const h = Math.sin(game.tm * 3 + x) * 1.5;
    box('#5a4aa0', x + 5, y + 1 + h, 6, 10);
    box('#c8b8ff', x + 6, y + 2 + h, 3, 7);
    L.push([x + 8, y + 6, 34]);
  },
};
/** Farben der Leitungen: Dampf (Industrie) und Strom (Elektrizität). */
const LINE = {
  steam: {
    shell: '#5a3a22',
    on: '#e8924a',
    off: '#8a7a70',
    core: '#ffe0b0',
    leak: 'rgba(240,244,250,.6)',
  },
  wire: {
    shell: '#1c2230',
    on: '#6ae0ff',
    off: '#5a6274',
    core: '#f0ffff',
    leak: 'rgba(150,240,255,.8)',
  },
};
const OUT = [
  [0, 8],
  [0, -8],
  [-8, 0],
  [8, 0],
];
let flowOf = null,
  flowIs = null;
/** Ein Feld der Rohrkarte: Leitung mit ihren offenen Seiten, Kessel (Q), Druckmesser (Z), Sicherung (X). */
function pipeCell(x, y, i, s, L, m, c, look) {
  if (flowOf !== s || !flowIs) ((flowOf = s), (flowIs = flow(m, s)));
  const K = LINE[look || 'steam'],
    T = game.tm,
    wet = flowIs.wet.has(i),
    a = x + 8,
    b = y + 8,
    arms = (col, w) => {
      cx.strokeStyle = col;
      cx.lineWidth = w;
      cx.lineCap = 'round';
      for (const d of sides(m, s, i)) {
        cx.beginPath();
        cx.moveTo(a, b);
        cx.lineTo(a + OUT[d][0], b + OUT[d][1]);
        cx.stroke();
      }
      cx.lineCap = 'butt';
    };
  if ('|-+'.includes(c)) {
    arms(K.shell, 6);
    arms(wet ? K.on : K.off, 3.4);
    if (wet) arms(K.core, 1);
    return;
  }
  if ('QZX'.includes(c)) {
    const bad = c === 'X',
      on = c === 'Q' || (bad ? s.bad.includes(i) : s.lit.includes(i)),
      col = bad ? (on ? '#ff4a3a' : '#6a4a4a') : on ? '#8af0a0' : '#6a6460';
    box('rgba(0,0,0,.35)', x, y + 12, 16, 4);
    if (c === 'Q') {
      box('#4a3428', x + 1, y - 5, 14, 19);
      box(look === 'wire' ? '#5a6a8a' : '#b0643a', x + 2, y - 5, 12, 17);
      box('rgba(255,255,255,.35)', x + 3, y - 4, 3, 14);
      disc(look === 'wire' ? '#c8f8ff' : '#ffd08a', a, y + 6, 3 + Math.sin(T * 6) * 0.6);
      return L.push([a, b, 48]);
    }
    disc('#3a302a', a, b - 2, 7.6);
    disc('#f0e8d8', a, b - 2, 6);
    disc(col, a, b - 2, 3.4);
    if (bad) {
      box('#3a302a', a - 0.8, b - 5, 1.6, 4);
      box('#3a302a', a - 0.8, b, 1.6, 1.4);
    } else {
      const g = Math.PI * (on ? 1.75 + Math.sin(T * 5) * 0.05 : 1.15);
      cx.strokeStyle = '#3a302a';
      cx.lineWidth = 1.2;
      cx.beginPath();
      cx.moveTo(a, b - 2);
      cx.lineTo(a + Math.cos(g) * 5, b - 2 + Math.sin(g) * 5);
      cx.stroke();
    }
    return L.push([a, b, on ? 44 : 20]);
  }
  // drehbares Stück auf einer runden Platte
  disc('rgba(0,0,0,.3)', a, b + 2, 8.4);
  disc('#4a4240', a, b, 8);
  disc('#6a605c', a, b - 0.6, 6.8);
  arms(K.shell, 7);
  arms(wet ? K.on : K.off, 4.4);
  arms(wet ? K.core : 'rgba(255,255,255,.28)', 1.2);
  disc(wet ? K.core : '#d8c8a8', a, b, 2);
  if (wet) L.push([a, b, 26]);
  // offenes Ende: hier pfeift es heraus
  for (const [j, d] of flowIs.leaks) {
    if (j !== i) continue;
    for (let n = 0; n < 4; n++) {
      const q = (T * 2.6 + n / 4) % 1;
      cx.globalAlpha = 1 - q;
      if (look === 'wire')
        box(
          K.leak,
          a + OUT[d][0] * (1 + q) + Math.sin(T * 40 + n) * 3,
          b + OUT[d][1] * (1 + q) + Math.cos(T * 37 + n) * 3,
          2,
          2,
        );
      else disc(K.leak, a + OUT[d][0] * (1 + q * 1.7), b + OUT[d][1] * (1 + q * 1.7), 2 + q * 4);
      cx.globalAlpha = 1;
    }
  }
}
const KEY = {
  '/': 'M',
  '\\': 'M',
  v: 'Q',
  '^': 'Q',
  '<': 'Q',
  '>': 'Q',
  a: 'P',
  b: 'P',
  c: 'P',
  A: 'W',
  B: 'W',
  C: 'W',
};

/** Zustand eines Nachbarraums: ändert sich nicht, also je Raum nur einmal rechnen. */
const seen = new WeakMap();
function still(id, r, done) {
  let c = seen.get(r);
  if (!c) seen.set(r, (c = {}));
  return (c[done] ||= done ? KITS[id].done(r.m) : KITS[id].init(r.m));
}

/** Boden und Bauten unter den Figuren. */
export function kitGround(sx, sy, ex, ey, L) {
  const w = game.world,
    id = w.def?.kit,
    q = game.kit?.w === w ? game.kit : null;
  const cell = (kit, x, y, i, m, s, look) => {
    const c = m[Math.floor(i / 13)][i % 13];
    if (!(c in KITS[kit].chars) || c === 'O') return;
    if (kit === 'pipes') pipeCell(x * TS, y * TS, i, s, L, m, c, look);
    else if (c === 'L') DRAW.w(x * TS, y * TS);
    else DRAW[KEY[c] || c](x * TS, y * TS, i, s, L, m, c);
  };
  // Rätselfelder draußen
  for (const f of w.fields || []) {
    if ((f.ox + 14) * TS < sx || f.ox * TS > ex || (f.oy + 10) * TS < sy || f.oy * TS > ey)
      continue;
    const s =
      q?.field && q.k === f.k ? q.s : still(f.id, f, !!game.S.cleared[w.id + ':' + f.k + ':pz']);
    for (let i = 0; i < 117; i++)
      cell(f.id, f.ox + (i % 13), f.oy + Math.floor(i / 13), i, f.m, s, f.look);
  }
  if (!id && !q) return;
  if (id)
    for (let y = Math.max(0, Math.floor(sy / TS)); y <= Math.min(w.h - 1, Math.floor(ey / TS)); y++)
      for (
        let x = Math.max(0, Math.floor(sx / TS));
        x <= Math.min(w.w - 1, Math.floor(ex / TS));
        x++
      ) {
        const k = Math.floor(x / RW) + ',' + Math.floor(y / RH),
          r = w.def.rooms[k],
          a = (x % RW) - 1,
          b = (y % RH) - 1;
        if (!r?.m?.[b]?.[a]) continue;
        const s = q && q.k === k ? q.s : still(id, r, !!game.S.cleared[w.id + ':' + k + ':pz']);
        cell(id, x, y, b * 13 + a, r.m, s);
      }
  if (!q) return;
  if (q.b)
    q.b.forEach((b) => {
      const y = b.y + Math.sin(game.tm * 2 + b.x) * 0.8;
      box('rgba(0,0,0,.25)', b.x - 7, y + 4, 14, 2);
      box('#6a4426', b.x - 6, y, 12, 5);
      box('#8a5a34', b.x - 7, y - 1, 14, 2);
      box('#3a2616', b.x - 0.5, y - 8, 1, 8);
      disc('#ffd76a', b.x + 2.5, y - 5, 2.6);
      L.push([b.x + 2, y - 4, 34]);
    });
  for (const pts of beamLines()) light(pts, 0.8);
}

function light(pts, a) {
  cx.save();
  cx.globalCompositeOperation = 'lighter';
  for (const [w, c] of [
    [6, `rgba(255,220,120,${a * 0.25})`],
    [1.2, `rgba(255,255,240,${a})`],
  ]) {
    cx.strokeStyle = c;
    cx.lineWidth = w;
    cx.beginPath();
    pts.forEach(([x, y], n) => (n ? cx.lineTo(x, y) : cx.moveTo(x, y)));
    cx.stroke();
  }
  cx.restore();
}

/** Über den Figuren: Fackel, Hologramm, Strahl, Wind, Zielpunkt. */
export function kitFx() {
  const P = game.P,
    S = game.S,
    q = game.kit,
    f = game.kitFx,
    h = game.holo;
  if (h) {
    cx.save();
    cx.globalAlpha = 0.5 + Math.sin(game.tm * 12) * 0.12;
    cx.translate(h.x, h.y);
    const spr = facingSprite('hero', P.dir, null);
    drawSprite(spr.name, 0, 8, {
      flip: spr.flip,
      swap: { t: '#3ac8e8', T: '#1a7a9a', u: '#a8f4ff', o: '#e8ffff', p: '#2a9ab8', f: '#1a5a70' },
      swapKey: 'holo',
    });
    cx.restore();
    box('rgba(120,240,255,.5)', h.x - 7, h.y + 7, 14, 1.5);
  }
  if (S.sel === 'fire' && S.items.fire && game.state === 'play') {
    const left =
      !q || q.id !== 'fire' || q.endless
        ? 1
        : q.s.fl / (q.def.glut || game.world.def?.glut || GLUT);
    const x = P.x + (P.dir === 2 ? -7 : 7),
      y = P.y - 6;
    box('#6a4426', x - 1, y, 2, 8);
    if (left > 0) flame(x, y + 1, 0.35 + left * 0.45);
    if (q?.id === 'fire' && !q.endless && q.pz) {
      // Restglut als kleine Leiste
      box('rgba(0,0,0,.6)', P.x - 9, P.y - 24, 18, 3);
      box(left > 0.35 ? '#ffb24a' : '#ff5a3a', P.x - 8, P.y - 23, 16 * left, 1);
    }
  }
  if (f?.k === 'ray') light(f.pts, Math.min(1, f.t * 2.5));
  if (f?.k === 'flash') {
    const [dx, dy] = [
      [0, 1],
      [0, -1],
      [-1, 0],
      [1, 0],
    ][f.d];
    light(
      [
        [f.x, f.y],
        [f.x + dx * 52, f.y + dy * 52],
      ],
      f.t * 4,
    );
  }
  if (f?.k === 'wind') {
    const [dx, dy] = [
        [0, 1],
        [0, -1],
        [-1, 0],
        [1, 0],
      ][f.d],
      p = 1 - f.t / 0.8;
    cx.strokeStyle = `rgba(225,240,248,${f.t})`;
    cx.lineWidth = 1.4;
    for (let n = 0; n < 9; n++) {
      const off = (n - 4) * 17,
        go = -60 + ((n * 37) % 50) + p * 190,
        x = P.x + dx * go + dy * off,
        y = P.y + dy * go + dx * off;
      cx.beginPath();
      cx.moveTo(x, y);
      cx.quadraticCurveTo(x + dx * 14 + dy * 4, y + dy * 14 + dx * 4, x + dx * 30, y + dy * 30);
      cx.stroke();
    }
  }
  // Schwebegurt: Wo landet Lio?
  if (q?.id === 'grav' && q.pz && S.sel === 'grav' && !game.floatTo && q.i >= 0) {
    const s = KITS.grav.act(q.m, q.s, q.i, P.dir);
    if (s) {
      const [x, y] = cellMid(s.at);
      cx.strokeStyle = `rgba(200,184,255,${0.6 + Math.sin(game.tm * 6) * 0.25})`;
      cx.lineWidth = 1.2;
      cx.setLineDash([2, 2]);
      cx.strokeRect(x - 6, y - 6, 12, 12);
      cx.setLineDash([]);
    }
  }
}
