/** Der brennende Stollen (Kapitel 4): Stempel, Gleise, Feuer, die brechende Brücke und Lios Lore. */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { HULL } from '../game/lore.js';
import { BRIDGE, LANES, SEG } from '../world/lore.js';
import { box, fireTongue, glowAt, line, oval, poly, rnd } from './halls.js';
import { VH, VW, cx } from './view.js';

const S = SEG * TS;

export function loreGround(r, lights) {
  const T = game.tm,
    C = game.cam,
    a = Math.floor(C.x / S) - 1,
    b = Math.ceil((C.x + VW) / S) + 1;
  const top = 3 * TS,
    bot = 11 * TS;
  for (let s = a; s <= b; s++) {
    const x = s * S,
      k = rnd(s, 3),
      gap = s >= BRIDGE[0] && s <= BRIDGE[1];
    if (gap) {
      // Schacht: Glut weit unten, darüber die Balken der Brücke
      const g = cx.createLinearGradient(0, top, 0, bot);
      g.addColorStop(0, '#140a08');
      g.addColorStop(1, '#5a1c0a');
      cx.fillStyle = g;
      cx.fillRect(x, top, S + 1, bot - top);
      for (let n = 0; n < 5; n++)
        oval(
          cx,
          `rgba(255,${110 + n * 20},40,${0.16 + Math.sin(T * 2 + n + s) * 0.06})`,
          x + rnd(s, n) * S,
          bot - 8 - rnd(n, s) * 40,
          12,
          4,
        );
      lights.push([x + 32, bot - 10, 54]);
    } else {
      for (let n = 0; n < 5; n++)
        oval(
          cx,
          n % 2 ? 'rgba(20,14,12,.4)' : 'rgba(120,96,80,.25)',
          x + rnd(s, n) * S,
          top + rnd(n, s) * (bot - top),
          5 + k * 4,
          2.6,
        );
    }
    // Stempel und Kappe: der Rahmen, durch den man fährt
    if (s % 3 === 0) {
      box(cx, '#241610', x - 5, top - 20, 11, 24);
      box(cx, '#6a462a', x - 4, top - 20, 8, 22);
      box(cx, '#8a6038', x - 4, top - 20, 3, 22);
      box(cx, '#241610', x - 5, bot - 2, 11, 20);
      box(cx, '#6a462a', x - 4, bot, 8, 18);
      if (k < 0.55) {
        fireTongue(x, top - 18, 1 + k);
        lights.push([x, top - 14, 58]);
      }
    }
  }
  // Rückwand: Kohleflöz mit Glanz, Balkenlage, kleine Lampen
  for (let s = a; s <= b; s++) {
    const x = s * S,
      k = rnd(s, 11);
    if (k < 0.6) {
      poly(
        cx,
        '#15100f',
        [x + 4, 18],
        [x + 26, 10],
        [x + 54, 16],
        [x + 60, 30],
        [x + 30, 36],
        [x + 8, 32],
      );
      for (let n = 0; n < 5; n++)
        box(
          cx,
          `rgba(190,200,230,${0.3 + 0.3 * Math.sin(T * 2 + n + s)})`,
          x + 12 + n * 9,
          17 + ((n * 7) % 13),
          2,
          1.4,
        );
    }
    box(cx, 'rgba(30,18,12,.8)', x, 38, S + 1, 7);
    box(cx, 'rgba(140,96,58,.5)', x, 38, S + 1, 1.6);
    if (s % 4 === 2) {
      line(cx, '#241610', 1, [x + 20, 40], [x + 20, 50]);
      oval(cx, '#ffdc8a', x + 20, 52 + Math.sin(T * 3 + s) * 0.6, 2.6, 3.2);
      glowAt(x + 20, 52, 26, '255,214,130', 0.5);
      lights.push([x + 20, 54, 52]);
    }
  }
  // Gleise
  LANES.forEach((ly, i) => {
    const y = ly * TS + 9;
    for (let s = a; s <= b; s++) {
      const t = r.things.find(
          (q) => q.s === s || (s > BRIDGE[0] && s <= BRIDGE[1] && q.s >= s && q.s - s < 2),
        ),
        torn = t && t.row[i] === '_';
      if (torn) {
        for (let n = 0; n < 3; n++)
          line(
            cx,
            '#5a3a22',
            3,
            [s * S + n * 20 + 4, y - 4 + n],
            [s * S + n * 20 + 9, y + 9 + n * 2],
          );
        continue;
      }
      for (let n = 0; n < 5; n++) box(cx, '#3c2818', s * S + n * 13 + 2, y - 5, 5, 11);
      box(cx, '#8c8a90', s * S, y - 4, S + 1, 1.6);
      box(cx, '#8c8a90', s * S, y + 3, S + 1, 1.6);
      box(cx, 'rgba(255,190,120,.4)', s * S, y - 4, S + 1, 0.6);
    }
  });
  // Hindernisse
  for (const t of r.things) {
    if (t.x < C.x - 60 || t.x > C.x + VW + 80) continue;
    t.row.forEach((c, i) => {
      const y = LANES[i] * TS + 6;
      if (c === '#') {
        oval(cx, 'rgba(0,0,0,.4)', t.x, y + 7, 17, 6);
        poly(
          cx,
          '#4c4038',
          [t.x - 15, y + 8],
          [t.x - 12, y - 8],
          [t.x - 2, y - 15],
          [t.x + 9, y - 11],
          [t.x + 15, y + 8],
        );
        poly(
          cx,
          '#7a685a',
          [t.x - 12, y - 8],
          [t.x - 2, y - 15],
          [t.x + 3, y - 4],
          [t.x - 8, y + 2],
        );
        box(cx, '#6a462a', t.x - 18, y - 3, 34, 4);
      }
      if (c === 'f') {
        for (const d of [-9, 1, 10]) fireTongue(t.x + d, y + 8, 1.7);
        glowAt(t.x, y, 44, '255,120,40', 0.5);
        lights.push([t.x, y - 4, 66]);
      }
      if (c === 'm') {
        // Verschütteter: winkt mit der Lampe
        const w = Math.sin(T * 6) * 5;
        box(cx, '#3c4a5a', t.x - 4, y - 6, 9, 11);
        oval(cx, '#d0a078', t.x, y - 10, 4.4, 4.6);
        box(cx, '#5a4a3a', t.x - 5, y - 15, 10, 3.4);
        line(cx, '#d0a078', 2.2, [t.x + 4, y - 4], [t.x + 10, y - 13 + w]);
        oval(cx, '#fff0b0', t.x + 10, y - 15 + w, 2.6);
        glowAt(t.x + 10, y - 15 + w, 26, '255,236,160', 0.6);
        lights.push([t.x + 8, y - 12, 44]);
      }
    });
  }
  if (r.jet > 0) {
    const P = game.P,
      q = 1 - r.jet / 0.35;
    for (let n = 0; n < 9; n++)
      oval(
        cx,
        `rgba(240,244,250,${0.5 * (1 - q)})`,
        P.x + 16 + n * 12 * (0.4 + q),
        P.y + Math.sin(n * 2 + T * 20) * (2 + n * 0.7),
        5 + n * 1.2,
      );
  }
  // Die Lore: hintere Wand, dann steht Lio darin (vordere Wand in loreTop)
  const P = game.P;
  oval(cx, 'rgba(0,0,0,.45)', P.x, P.y + 13, 19, 5);
  box(cx, '#2a2220', P.x - 16, P.y - 5, 32, 13);
  // Laterne vorn
  for (const [d, rad] of [
    [30, 40],
    [74, 54],
    [124, 58],
  ])
    lights.push([P.x + d, P.y, rad]);
}

export function loreTop(r) {
  const T = game.tm,
    P = game.P,
    C = game.cam,
    jolt = Math.sin(T * 31) * 0.5;
  // Vordere Wand der Lore, Räder, Zustand als Dellen
  if (r.shield > 0 && Math.floor(T * 14) % 2) cx.globalAlpha = 0.5;
  const y = P.y + jolt;
  // geduckt: Der Kasten verdeckt Lio bis auf den Haarschopf
  if (r.duck > 0) box(cx, '#6e5a50', P.x - 17, y - 8, 34, 10);
  poly(cx, '#5c4a42', [P.x - 18, y + 1], [P.x + 18, y + 1], [P.x + 14, y + 13], [P.x - 14, y + 13]);
  poly(cx, '#8a7062', [P.x - 18, y + 1], [P.x + 18, y + 1], [P.x + 17, y + 4], [P.x - 17, y + 4]);
  for (let k = 0; k < HULL; k++) {
    oval(cx, k < r.hull ? '#ffb45a' : '#241a16', P.x - 9 + k * 6, y + 8, 1.7);
  }
  for (const d of [-9, 9]) {
    oval(cx, '#1c1614', P.x + d, y + 14, 4.4);
    const an = P.x / 5;
    line(
      cx,
      '#8a8088',
      1.2,
      [P.x + d - Math.cos(an) * 3.4, y + 14 - Math.sin(an) * 3.4],
      [P.x + d + Math.cos(an) * 3.4, y + 14 + Math.sin(an) * 3.4],
    );
  }
  oval(cx, '#fff0b0', P.x + 19, y + 3, 2.4);
  cx.globalAlpha = 1;
  if (r.duck > 0) {
    cx.fillStyle = '#cfe8ff';
    cx.font = 'bold 6px "Pixelify Sans"';
    cx.textAlign = 'center';
    cx.fillText('geduckt', P.x, y - 22);
  }
  // Balken quer über alle Gleise, vor den Figuren
  for (const t of r.things) {
    if (!t.row.includes('=') || t.x < C.x - 30 || t.x > C.x + VW + 60) continue;
    const a = LANES[t.row.indexOf('=')] * TS - 26,
      b = LANES[2] * TS + 14;
    box(cx, 'rgba(0,0,0,.35)', t.x + 5, a + 8, 9, b - a);
    box(cx, '#3a2416', t.x - 6, a, 12, b - a);
    box(cx, '#80542e', t.x - 5, a, 8, b - a);
    for (let k = 0; k < 5; k++)
      box(cx, k % 2 ? '#1c1614' : '#ffc23a', t.x - 5, a + 10 + k * ((b - a - 20) / 5), 8, 8);
    fireTongue(t.x, a + 3, 0.8);
  }
  // Warnzeichen am rechten Rand, je Gleis
  for (const t of r.things) {
    const d = t.x - (C.x + VW);
    if (t.hit || d < -6 || d > 130) continue;
    t.row.forEach((c, i) => {
      if (c === '.') return;
      const X = C.x + VW - 13,
        Y = LANES[i] * TS + 2,
        col = c === 'm' ? '#9fe8a0' : c === '=' ? '#ffc23a' : '#ff6a3a';
      if (Math.floor(T * 7) % 2) return;
      poly(cx, col, [X, Y - 7], [X + 8, Y + 6], [X - 8, Y + 6]);
      box(cx, '#1c1210', X - 0.8, Y - 2, 1.8, 4);
      box(cx, '#1c1210', X - 0.8, Y + 3, 1.8, 1.4);
    });
  }
  // Funken und Rauch fliegen vorbei, von hinten holt die Glut auf
  for (let k = 0; k < 34; k++) {
    const x = C.x + VW - ((k * 53 + T * (150 + (k % 5) * 40)) % (VW + 30)),
      yy = C.y + ((k * 37 + Math.sin(T * 3 + k) * 8) % VH);
    box(cx, k % 3 ? 'rgba(255,170,80,.85)' : 'rgba(255,230,160,.9)', x, yy, 3 + (k % 3), 1.2);
  }
  const g = cx.createLinearGradient(C.x, 0, C.x + 90, 0),
    heat = 0.34 + (HULL - r.hull) * 0.1 + Math.sin(T * 5) * 0.05;
  g.addColorStop(0, `rgba(255,96,24,${heat})`);
  g.addColorStop(1, 'rgba(255,96,24,0)');
  cx.fillStyle = g;
  cx.fillRect(C.x, C.y, 90, VH);
}

/** Kesselwächter: bauchiger Kessel auf Beinen, Feuerloch als Maul, Manometer als Auge. */
export function kesselFigure(e, open, flash) {
  const T = game.tm,
    wind = e.st === 'wind',
    j = wind ? Math.sin(T * 60) : 0,
    leg = Math.sin((e.anim || 0) * 8) * 2;
  oval(cx, 'rgba(0,0,0,.4)', 0, 13, 13, 4);
  box(cx, '#2a2628', -9, 6 + leg, 5, 7);
  box(cx, '#2a2628', 4, 6 - leg, 5, 7);
  oval(cx, '#3a2c26', j, -2, 14, 13.4);
  oval(cx, flash ? '#fff' : open ? '#7a7478' : '#a85a34', j, -2.6, 12.8, 12.2);
  oval(cx, open ? '#a09a9e' : '#e08a4e', j - 4, -7, 5, 4);
  for (let k = 0; k < 7; k++)
    oval(cx, '#3a2c26', j - 10 + k * 3.4, -2 - Math.sin((k / 6) * Math.PI) * 1.4, 0.9);
  // Feuerloch
  oval(cx, '#1a1010', j, 4, 6.4, 4);
  if (!open) {
    oval(cx, '#ff7a2a', j, 4.6, 5, 2.8);
    oval(cx, '#ffe08a', j, 5.2, 2.6 + Math.sin(T * 14), 1.6);
  }
  // Manometer
  oval(cx, '#e8e0d0', j, -8.6, 4.2);
  const a = Math.PI * (1 + (open ? 0.05 : 0.3 * (e.steam ?? 3)));
  line(cx, '#c0201a', 1.2, [j, -8.6], [j + Math.cos(a) * 3.4, -8.6 + Math.sin(a) * 3.4]);
  // Schlot
  box(cx, '#2a2628', j + 4, -20, 5, 8);
  if (!open || Math.random() < 0.2)
    oval(cx, 'rgba(220,224,230,.5)', j + 6.5 + Math.sin(T * 3) * 2, -23 - ((T * 14) % 8), 3.4);
}
