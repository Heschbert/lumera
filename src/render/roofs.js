/** Über den Dächern (Kapitel 5): Straßenschluchten mit Fenstern, Dächer, Reklamen, Gondeln, Regen und die Dunkelheit. */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { POOL, pools } from '../entities/dusk.js';
import { CELL, CHART, ROOF_END } from '../world/roofs.js';
import { box, fireTongue, glowAt, line, oval, poly, rnd } from './halls.js';
import { VH, VW, cx } from './view.js';

const C = CELL * TS;
const at = (x, y) => CHART[y]?.[x] ?? ' ';
const roof = (c) => c !== ' ' && c !== '=' && !'abc'.includes(c);
const NAMES = ['VOLT', 'KINO', 'TANZ', 'HOTEL', 'RADIO', 'BAR'];

export function roofsGround(r, lights) {
  const T = game.tm,
    cam = game.cam,
    on = (y) => y < r.front;
  // Tief unten: Straßen und Fenster, die sich langsamer bewegen als die Dächer
  box(cx, '#0b1020', cam.x, cam.y, VW, VH);
  const ox = cam.x * 0.45,
    oy = cam.y * 0.45;
  for (let gy = Math.floor((cam.y - oy) / 26) - 1; gy < (cam.y - oy + VH) / 26 + 1; gy++)
    for (let gx = Math.floor((cam.x - ox) / 34) - 1; gx < (cam.x - ox + VW) / 34 + 1; gx++) {
      const x = gx * 34 + ox,
        y = gy * 26 + oy,
        k = rnd(gx, gy);
      if (gx % 3 === 0) {
        // Straße mit fahrenden Lichtern
        box(cx, '#141b30', x, y, 14, 27);
        const c = (T * 26 + k * 200 + gx * 60) % 190;
        if (on(y) && k < 0.35) box(cx, '#ffd98a', x + 5, y + (c % 26), 2.4, 3.4);
        continue;
      }
      box(cx, k < 0.5 ? '#182140' : '#1c2648', x, y, 30, 22);
      for (let n = 0; n < 6; n++) {
        const w = rnd(gx * 7 + n, gy);
        if (w < 0.45) continue;
        box(
          cx,
          on(y) ? (w > 0.8 ? '#ffe2a0' : '#d8a85a') : '#222a44',
          x + 4 + (n % 3) * 8,
          y + 4 + (n > 2 ? 9 : 0),
          4,
          5,
        );
      }
    }
  const x0 = Math.floor(cam.x / C) - 1,
    x1 = Math.ceil((cam.x + VW) / C) + 1,
    y0 = Math.floor(cam.y / C) - 3,
    y1 = Math.ceil((cam.y + VH) / C) + 1;
  // Fassaden unter den Dachkanten
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      if (!roof(at(x, y)) || roof(at(x, y + 1))) continue;
      const X = x * C,
        Y = (y + 1) * C;
      box(cx, '#2b2f4a', X, Y, C, 56);
      box(cx, 'rgba(0,0,0,.35)', X, Y + 34, C, 22);
      for (let n = 0; n < 4; n++) {
        const w = rnd(x * 5 + n, y * 3);
        box(
          cx,
          on(Y) && w > 0.35 ? '#ffdc92' : '#1a1d30',
          X + 5 + (n % 2) * 14,
          Y + 6 + (n > 1 ? 18 : 0),
          8,
          11,
        );
        box(cx, '#2b2f4a', X + 8.4 + (n % 2) * 14, Y + 6 + (n > 1 ? 18 : 0), 1.2, 11);
      }
      box(cx, '#12142a', X, Y, C, 3);
    }
  // Stege und Gondeln
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const c = at(x, y),
        X = x * C,
        Y = y * C;
      if (c === '=') {
        const flat = at(x - 1, y) !== ' ' || at(x + 1, y) !== ' ';
        box(
          cx,
          'rgba(0,0,0,.35)',
          X + (flat ? 0 : 3),
          Y + (flat ? 6 : 0),
          flat ? C : C - 4,
          flat ? C - 6 : C,
        );
        for (let n = 0; n < 4; n++) {
          if (flat) box(cx, n % 2 ? '#7a5a3a' : '#6a4c30', X + n * 8, Y + 3, 7.4, C - 7);
          else box(cx, n % 2 ? '#7a5a3a' : '#6a4c30', X + 3, Y + n * 8, C - 6, 7.4);
        }
      }
    }
  for (const l of r.lifts) {
    const X = l.x * TS,
      top = l.all[l.all.length - 1].y * TS - C / 2,
      bot = l.y * TS + C / 2,
      p = l.on ? Math.min(1, (game.tm - l.at) / 0.6) : 0;
    for (const d of [-13, 13]) line(cx, '#6a7290', 1, [X + d, top], [X + d, bot]);
    // eingeholt: drei Gondeln Boden an Boden; sonst hängt sie oben
    l.all.forEach((q, n) => {
      const y = top + C / 2 + (q.y * TS - (top + C / 2)) * p;
      if (!l.on && n) return;
      const Y = l.on ? y : top + C / 2;
      box(cx, 'rgba(0,0,0,.4)', X - 14, Y - 12, 30, 30);
      box(cx, '#4a5474', X - 15, Y - 16, 30, 31);
      box(cx, '#66729a', X - 13, Y - 14, 26, 27);
      for (let k = 0; k < 3; k++) box(cx, 'rgba(20,26,48,.4)', X - 13, Y - 6 + k * 8, 26, 1);
      box(cx, '#c8a24a', X - 15, Y - 16, 2.4, 31);
      box(cx, '#c8a24a', X + 12.6, Y - 16, 2.4, 31);
    });
    if (!l.on) {
      // Haken an der Dachkante: hier wirkt der Magnet
      const g = 0.5 + Math.sin(T * 4) * 0.3;
      cx.strokeStyle = `rgba(120,220,255,${g})`;
      cx.lineWidth = 1.5;
      cx.beginPath();
      cx.arc(X, bot + 3, 8, 0, 7);
      cx.stroke();
      box(cx, '#8a94b8', X - 1.4, bot - 5, 2.8, 10);
      lights.push([X, bot, 30]);
    }
  }
  // Dächer
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const c = at(x, y);
      if (!roof(c)) continue;
      const X = x * C,
        Y = y * C,
        k = rnd(x, y);
      box(cx, k < 0.5 ? '#3d4260' : '#393e5a', X, Y, C, C);
      for (let n = 0; n < 4; n++) box(cx, 'rgba(16,18,36,.35)', X, Y + n * 8 + 7, C, 1);
      box(cx, 'rgba(16,18,36,.3)', X + (y % 2 ? 10 : 22), Y, 1, C);
      if (k > 0.7) oval(cx, 'rgba(150,180,230,.16)', X + 16, Y + 18, 10, 5); // Pfütze
      // Brüstung
      if (!roof(at(x, y - 1)) && at(x, y - 1) === ' ') box(cx, '#59608a', X, Y, C, 4);
      if (!roof(at(x - 1, y)) && at(x - 1, y) === ' ') box(cx, '#525a82', X, Y, 3, C);
      if (!roof(at(x + 1, y)) && at(x + 1, y) === ' ') box(cx, '#525a82', X + C - 3, Y, 3, C);
      if (!roof(at(x, y + 1)) && at(x, y + 1) === ' ') box(cx, '#6a72a0', X, Y + C - 4, C, 4);
      if (c === '#') {
        // Schornsteine und Wassertank
        if (k < 0.5) {
          box(cx, 'rgba(0,0,0,.35)', X + 4, Y + 22, 26, 9);
          box(cx, '#5a3a3a', X + 6, Y - 8, 20, 34);
          box(cx, '#7a4e4a', X + 6, Y - 8, 7, 34);
          box(cx, '#2a1c20', X + 4, Y - 11, 24, 5);
          for (let n = 0; n < 3; n++)
            oval(
              cx,
              `rgba(190,196,214,${0.28 - n * 0.08})`,
              X + 16 + Math.sin(T + n + x) * 4 + n * 5,
              Y - 18 - n * 10 - ((T * 8) % 10),
              5 + n * 2,
            );
        } else {
          for (const d of [6, 24]) box(cx, '#3a2c26', X + d, Y + 14, 3, 15);
          box(cx, '#6a5240', X + 3, Y - 10, 27, 26);
          for (let n = 0; n < 5; n++) box(cx, 'rgba(30,20,16,.4)', X + 3 + n * 6, Y - 10, 1, 26);
          poly(cx, '#8a6c54', [X + 1, Y - 9], [X + 16, Y - 21], [X + 32, Y - 9]);
        }
      }
    }
  // Leuchtreklamen
  r.signs.forEach((s, i) => {
    const X = s.x * TS,
      Y = s.y * TS,
      live = s.left > 0,
      weak = s.left < 6 && Math.sin(T * (14 + i)) > 0.2,
      a = live ? (weak ? 0.45 : 1) : 0.12,
      hue = ['255,90,110', '110,220,255', '255,200,90', '200,130,255', '130,255,170', '255,140,80'][
        i % 6
      ];
    for (const d of [-15, 15]) box(cx, '#20243c', X + d - 1, Y - 8, 2.4, 18);
    box(cx, '#141830', X - 21, Y - 26, 42, 19);
    cx.strokeStyle = `rgba(${hue},${a})`;
    cx.lineWidth = 1.6;
    cx.strokeRect(X - 19.5, Y - 24.5, 39, 16);
    cx.fillStyle = `rgba(${hue},${a})`;
    cx.font = 'bold 11px "Pixelify Sans"';
    cx.textAlign = 'center';
    cx.fillText(NAMES[i % 6], X, Y - 12.5);
    if (live) {
      glowAt(X, Y - 6, 58, hue, 0.34 * a);
      lights.push([X, Y - 4, 40 + 44 * a]);
    }
  });
  // Menschen auf den Dächern
  for (const p of r.lost) {
    if (p.st) continue;
    const X = p.x * TS,
      Y = p.y * TS,
      sh = Math.sin(T * 12 + p.i) * 0.5;
    oval(cx, 'rgba(0,0,0,.35)', X, Y + 8, 7, 3);
    box(cx, ['#4a4a56', '#8a5a6a', '#5a7a5a'][p.i], X - 4 + sh, Y - 2, 8, 9);
    oval(cx, '#e0b48c', X + sh, Y - 6, p.i === 2 ? 3.6 : 4.4, 4.4);
    box(cx, ['#1c1c24', '#c8a06a', '#7a4a2a'][p.i], X - 4 + sh, Y - 11, 8, 3.6);
    fireTongue(X + 8, Y, 0.45);
    lights.push([X + 6, Y - 2, 34]);
  }
  // Ausstieg
  const ex = ROOF_END.x * TS,
    ey = ROOF_END.y * TS;
  for (let k = 0; k < 5; k++) box(cx, '#8a94b8', ex - 8, ey - 14 + k * 6, 16, 2);
  for (const d of [-8, 7]) box(cx, '#aab4d8', ex + d, ey - 16, 2, 32);
  glowAt(ex, ey, 40, '160,220,255', 0.3 + Math.sin(T * 3) * 0.1);
  lights.push([ex, ey, 50]);
}

export function roofsTop(r) {
  const T = game.tm,
    cam = game.cam,
    P = game.P;
  // Die Dunkelheit: eine Wand aus Händen und Rauch, die nach oben kriecht
  const y = r.front;
  if (y < cam.y + VH + 40) {
    const g = cx.createLinearGradient(0, y - 34, 0, y + 90);
    g.addColorStop(0, 'rgba(6,4,18,0)');
    g.addColorStop(0.35, 'rgba(6,4,18,.62)');
    g.addColorStop(1, 'rgba(6,4,18,.76)');
    cx.fillStyle = g;
    cx.fillRect(cam.x, y - 34, VW, Math.max(0, cam.y + VH - y + 40));
    for (let k = 0; k < 26; k++) {
      const x = cam.x + ((k * 47 + Math.sin(T * 0.6 + k) * 14) % VW),
        h = 12 + rnd(k, 2) * 22 + Math.sin(T * 2.2 + k * 1.7) * 7;
      poly(
        cx,
        'rgba(8,5,22,.85)',
        [x - 6, y + 8],
        [x - 2, y - h],
        [x + 1, y - h + 4],
        [x + 3, y - h - 3],
        [x + 7, y + 8],
      );
      if (k % 5 === 0 && Math.sin(T * 1.3 + k * 3) > -0.4) {
        box(cx, 'rgba(190,150,255,.8)', x - 2, y + 20 + (k % 4) * 9, 2, 1.6);
        box(cx, 'rgba(190,150,255,.8)', x + 3, y + 20 + (k % 4) * 9, 2, 1.6);
      }
    }
  }
  // Reklamen, die noch halten: ihr Lichtkreis frisst ein Loch in die Dunkelheit
  for (const s of r.signs) {
    const sy = s.y * TS;
    if (sy < r.front || s.left <= 0) continue;
    const a = Math.min(1, s.left / 2) * (Math.sin(T * 17) > -0.6 ? 1 : 0.5);
    glowAt(s.x * TS, sy + 8, 74, '255,226,160', 0.55 * a);
    cx.strokeStyle = `rgba(255,226,160,${0.6 * a})`;
    cx.lineWidth = 1.2;
    cx.setLineDash([4, 4]);
    cx.beginPath();
    cx.arc(s.x * TS, sy, 52, T, T + 6.28);
    cx.stroke();
    cx.setLineDash([]);
  }
  // Regen und fernes Wetterleuchten
  cx.strokeStyle = 'rgba(170,200,240,.32)';
  cx.lineWidth = 0.9;
  cx.beginPath();
  for (let k = 0; k < 70; k++) {
    const x = cam.x + ((k * 61.3 + T * 40) % (VW + 20)) - 10,
      yy = cam.y + ((k * 37.9 + T * 330) % (VH + 20)) - 10;
    cx.moveTo(x, yy);
    cx.lineTo(x - 2, yy + 9);
  }
  cx.stroke();
  if (T % 7.3 < 0.12) box(cx, 'rgba(200,214,255,.22)', cam.x, cam.y, VW, VH);
  if (r.fear > 0.02) {
    // Der Name verblasst
    const w = 34;
    box(cx, 'rgba(8,6,20,.75)', P.x - w / 2 - 1, P.y - 29, w + 2, 5);
    box(cx, '#c8a0ff', P.x - w / 2, P.y - 28, w * (1 - r.fear), 3);
    cx.fillStyle = `rgba(220,200,255,${0.9 - r.fear * 0.5})`;
    cx.font = 'bold 7px "Pixelify Sans"';
    cx.textAlign = 'center';
    cx.fillText('Lio'.slice(0, Math.max(1, Math.ceil((1 - r.fear) * 3))), P.x, P.y - 32);
  }
  if (r.safe && P.y > r.front) {
    cx.fillStyle = '#ffe9a0';
    cx.font = 'bold 6px "Pixelify Sans"';
    cx.textAlign = 'center';
    cx.fillText('Das Licht hält noch', P.x, P.y - 24);
  }
}

/** Dämmerer: Rauch mit Augen; im Licht ein Mensch ohne Gesicht. */
export function duskFigure(e, flash) {
  const T = game.tm,
    solid = e.solid > 0,
    j = e.st === 'wind' ? Math.sin(T * 50) : 0;
  oval(cx, 'rgba(0,0,0,.4)', 0, 9, 9, 3);
  cx.globalAlpha *= solid ? 1 : 0.55;
  const col = flash ? '#fff' : solid ? '#3a2a58' : '#120a24';
  for (let k = 0; k < 4; k++) {
    const a = T * 2 + k * 1.6;
    oval(cx, col, j + Math.sin(a) * (solid ? 2 : 6), 4 - k * 5 + Math.cos(a) * 2, 8 - k * 1.1, 6);
  }
  oval(cx, col, j, -12, 5, 5.4);
  cx.globalAlpha = 1;
  const ex = Math.cos(e.la ?? e.dir ?? 0) * 1.4;
  box(cx, solid ? '#ffe9a0' : '#c8a0ff', j + ex - 3, -13, 2, 2);
  box(cx, solid ? '#ffe9a0' : '#c8a0ff', j + ex + 1.4, -13, 2, 2);
}
/** Pendelnde Lampen in Räumen mit Dämmerern, auf dem Boden. */
export function duskPools(lights) {
  for (const p of pools()) {
    oval(cx, 'rgba(255,232,160,.26)', p.x, p.y, POOL, POOL * 0.86);
    oval(cx, 'rgba(255,244,206,.22)', p.x, p.y, POOL * 0.6, POOL * 0.5);
    cx.strokeStyle = 'rgba(255,226,140,.5)';
    cx.lineWidth = 1;
    cx.beginPath();
    cx.ellipse(p.x, p.y, POOL, POOL * 0.86, 0, 0, 7);
    cx.stroke();
    lights.push([p.x, p.y, POOL + 18]);
  }
}
