/** Die Katakomben (Kapitel 2): Totennischen, Lampenkegel, Sonnenschächte, Käfige und der Koloss, der alles einreißt. */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { CONE, WIDE } from '../game/cata.js';
import { BARS, STAIRS, VAULT, WINCH } from '../world/cata.js';
import { box, fireTongue, glowAt, line, oval, poly, rnd } from './halls.js';
import { drawSprite } from './sprites.js';
import { VH, VW, cx } from './view.js';

const seen = (x, y, m = 50) =>
  x > game.cam.x - m && x < game.cam.x + VW + m && y > game.cam.y - m && y < game.cam.y + VH + m;

/** Schildträger von oben gesehen: `face` in Bogenmaß; `open`: Schild gesunken. Nullpunkt = Körpermitte. */
export function hoplitFigure(face, anim, open, tone = '#8a2f22') {
  const fx = Math.cos(face),
    fy = Math.sin(face),
    leg = Math.sin(anim * 1.6) * 2;
  const shield = () => {
    const x = fx * (open ? 3 : 7) + (open ? -6 * fy : 0),
      y = fy * (open ? 3 : 5) + (open ? 7 : 1),
      w = 3.2 + 5.2 * Math.abs(fy);
    oval(cx, '#5a3a12', x, y, w + 1, 8.4);
    oval(cx, '#c8923a', x, y, w, 7.4);
    oval(cx, '#f0c468', x - w * 0.25, y - 2, w * 0.5, 2.6);
    oval(cx, '#8a2f22', x, y, w * 0.45, 2.8);
  };
  if (fy < 0.1) shield();
  // Beine, Rock, Panzer
  box(cx, '#6a4a2c', -3.4, 5 + leg * 0.4, 2.6, 4);
  box(cx, '#6a4a2c', 0.9, 5 - leg * 0.4, 2.6, 4);
  box(cx, tone, -4.6, 1.5, 9.2, 4.6);
  box(cx, '#b98434', -4.4, -4.4, 8.8, 6.4);
  box(cx, '#e0ae58', -4.4, -4.4, 3, 6.4);
  // Umhang, wenn er wegschaut
  if (fy < -0.3) poly(cx, tone, [-4, -4], [4, -4], [5.4, 7], [-5.4, 7]);
  // Helm mit Kamm
  oval(cx, '#7a5216', 0, -8.6, 5, 5.2);
  oval(cx, '#d49c44', 0, -9, 4.4, 4.7);
  if (fy > -0.3) {
    box(cx, '#1c1410', fx * 2 - 2.6, -9.4, 5.2, 1.7);
    box(cx, '#1c1410', fx * 2 - 0.8, -9.4, 1.6, 4.4);
  }
  oval(cx, '#a8332a', -fx * 1.6, -13, 2 + Math.abs(fx) * 3.6, 2.4);
  // Speer
  const ang = open ? 0.9 : Math.atan2(fy * 0.8, fx);
  cx.save();
  cx.translate(-fy * 5, 1 + fx * 2);
  cx.rotate(ang);
  line(cx, '#6a4a2a', 1.6, [-9, 0], [13, 0]);
  poly(cx, '#e6ecf2', [13, -2], [19, 0], [13, 2]);
  cx.restore();
  if (fy >= 0.1) shield();
}

export function cataGround(r, lights) {
  const T = game.tm;
  // Grabnischen und Schädel in den Mauern, Staub und Platten am Boden
  VAULT.forEach((row, y) =>
    [...row].forEach((c, x) => {
      const X = x * 32,
        Y = y * 32;
      if (!seen(X + 16, Y + 16)) return;
      const k = rnd(x, y);
      if (c === '#') {
        if (VAULT[y + 1]?.[x] !== undefined && VAULT[y + 1][x] !== '#') {
          box(cx, '#1d1710', X + 6, Y + 11, 20, 15);
          oval(cx, '#1d1710', X + 16, Y + 11, 10, 5);
          if (k < 0.65) {
            oval(cx, '#cfc4a4', X + 12 + k * 6, Y + 20, 3.6, 3.2);
            box(cx, '#cfc4a4', X + 10.4 + k * 6, Y + 22, 3.4, 2.2);
            box(cx, '#1d1710', X + 10.4 + k * 6, Y + 19.4, 1.4, 1.5);
            box(cx, '#1d1710', X + 12.9 + k * 6, Y + 19.4, 1.4, 1.5);
            line(cx, '#b8ac8c', 1.4, [X + 8, Y + 25], [X + 24, Y + 24]);
          } else oval(cx, '#9a5a34', X + 16, Y + 21, 4, 5);
          // Fackel zwischen den Nischen
          if ((x + y * 3) % 5 === 0) {
            box(cx, '#4a3420', X + 1, Y + 14, 2.4, 9);
            fireTongue(X + 2.4, Y + 14, 0.7);
            lights.push([X + 2, Y + 14, 40 + Math.sin(T * 9 + x) * 2]);
          }
        }
        return;
      }
      if (k > 0.55) oval(cx, 'rgba(40,30,18,.22)', X + k * 24, Y + 10 + k * 14, 9, 4);
      if (k < 0.22)
        line(cx, 'rgba(30,22,12,.45)', 1, [X + 3, Y + 7], [X + 14, Y + 15], [X + 28, Y + 12]);
      if (k > 0.86) oval(cx, '#b8ac8c', X + 9, Y + 24, 2.4, 1.2);
    }),
  );
  // Sonnenschächte
  for (const s of r.shafts) {
    const x = s.x * TS,
      y = s.y * TS;
    if (!seen(x, y, 80)) continue;
    const on = !(s.off > 0),
      a = on ? 0.5 + Math.sin(T * 1.7 + x) * 0.06 : 0.08;
    oval(cx, `rgba(255,226,150,${a})`, x, y + 3, 19, 9);
    oval(cx, `rgba(255,246,214,${a * 0.9})`, x, y + 3, 11, 5);
    if (on) lights.push([x, y, 58]);
  }
  // Käfige
  for (const c of r.cells) {
    const x = c.x * TS,
      y = c.y * TS;
    if (!seen(x, y)) continue;
    oval(cx, 'rgba(0,0,0,.35)', x, y + 11, 15, 5);
    if (!c.open) {
      // wer darin sitzt, greift nach draußen
      oval(cx, '#7a5a3c', x, y + 3, 5, 6);
      oval(cx, '#c89868', x, y - 5, 4, 4.2);
      line(cx, '#c89868', 2, [x + 4, y + 1], [x + 11, y + 2 + Math.sin(T * 7) * 2.4]);
      for (let k = -2; k <= 2; k++)
        line(cx, '#3c3a40', 1.8, [x + k * 6, y - 16], [x + k * 6, y + 11]);
      box(cx, '#54525a', x - 14, y - 18, 28, 3);
      box(cx, '#54525a', x - 14, y + 9, 28, 3);
      lights.push([x, y, 26]);
      if (c.t > 0) box(cx, '#9fe8a0', x - 13, y - 23, 26 * Math.min(1, c.t / 0.75), 2.4);
    } else {
      for (const k of [-2, 2])
        line(cx, '#3c3a40', 1.8, [x + k * 6, y - 16], [x + k * 6 + k, y + 11]);
      box(cx, '#54525a', x - 14, y - 18, 28, 3);
    }
  }
  // Winde, Gitter, Treppe
  const wx = WINCH.x * TS,
    wy = WINCH.y * TS;
  if (seen(wx, wy, 90)) {
    oval(cx, 'rgba(0,0,0,.35)', wx, wy + 9, 14, 5);
    box(cx, '#4a3420', wx - 11, wy - 5, 4, 14);
    box(cx, '#4a3420', wx + 7, wy - 5, 4, 14);
    box(cx, '#7a5a34', wx - 8, wy - 4, 16, 6);
    for (let k = 0; k < 4; k++) {
      const a = r.winch * 14 + k * 1.57;
      line(cx, '#a88048', 2, [wx, wy - 1], [wx + Math.cos(a) * 12, wy - 1 + Math.sin(a) * 12]);
    }
    lights.push([wx, wy, 34]);
    if (r.winch > 0 && !r.opened) {
      box(cx, 'rgba(10,8,6,.7)', wx - 16, wy - 24, 32, 5);
      box(cx, '#ffd36a', wx - 15, wy - 23, 30 * r.winch, 3);
    }
    if (!r.opened)
      for (const g of BARS) {
        const x = g.x * TS,
          y = g.y * TS;
        box(cx, '#241c12', x - 16, y - 16, 32, 32);
        for (let k = -2; k <= 2; k++)
          line(cx, '#6a6870', 2.4, [x + k * 6, y - 16], [x + k * 6, y + 16]);
        line(cx, '#8a8890', 2, [x - 15, y], [x + 15, y]);
      }
    const sx = STAIRS.x * TS,
      sy = STAIRS.y * TS;
    for (let k = 0; k < 5; k++)
      box(
        cx,
        `rgb(${150 + k * 20},${134 + k * 20},${100 + k * 18})`,
        sx - 12 + k * 5,
        sy - 14,
        5,
        28,
      );
    glowAt(sx + 6, sy, 40, '255,236,180', r.opened ? 0.6 : 0.25);
    if (r.opened) lights.push([sx, sy, 60]);
  }
  // Wachen: Lampenkegel, dann die Figur
  for (const g of r.guards) {
    const x = g.x * TS,
      y = g.y * TS;
    if (!seen(x, y, 110)) continue;
    if (!(g.blind > 0)) {
      const gr = cx.createRadialGradient(x, y, 6, x, y, CONE);
      gr.addColorStop(0, g.spot ? 'rgba(255,120,70,.6)' : 'rgba(255,214,120,.5)');
      gr.addColorStop(1, 'rgba(255,200,100,0)');
      cx.fillStyle = gr;
      cx.beginPath();
      cx.moveTo(x, y);
      cx.arc(x, y, CONE, g.face - WIDE, g.face + WIDE);
      cx.fill();
      for (const [d, s] of [
        [18, 24],
        [44, 30],
        [72, 34],
      ])
        lights.push([x + Math.cos(g.face) * d, y + Math.sin(g.face) * d, s]);
    } else lights.push([x, y, 22]);
    cx.save();
    cx.translate(x, y - 2);
    oval(cx, 'rgba(0,0,0,.35)', 0, 10, 8, 3);
    cx.scale(1.15, 1.15);
    hoplitFigure(g.face, g.anim || 0, g.blind > 0, '#5a3a6a');
    cx.restore();
  }
  // Steine, die gleich fallen
  for (const q of r.rocks) {
    const k = 1 - q.t / 0.95;
    oval(cx, `rgba(20,12,6,${0.25 + k * 0.4})`, q.x, q.y + 4, 5 + k * 9, 3 + k * 4);
    cx.strokeStyle = `rgba(255,120,70,${0.4 + k * 0.5})`;
    cx.lineWidth = 1.2;
    cx.beginPath();
    cx.ellipse(q.x, q.y + 4, 15, 7, 0, 0, 7);
    cx.stroke();
  }
  if (r.boss) lights.push([r.boss.x, r.boss.y - 24, 92]);
}

/** Der Koloss: größer als der Gang, grüne Glut in den Fugen. */
function colossus(b) {
  const T = game.tm,
    dazed = b.stun > 0,
    sway = dazed ? Math.sin(T * 16) * 1.5 : 0,
    up = b.foot ? 1.5 : 0;
  oval(cx, 'rgba(0,0,0,.5)', b.x, b.y + 14, 34, 11);
  cx.save();
  cx.translate(b.x + sway, b.y + 10 - up);
  cx.scale(3.1, 3.1);
  drawSprite(b.foot ? 'taurox_1' : 'taurox_0', 0, 0, {
    flip: b.left,
  });
  cx.restore();
  // Glut in den Augen, geblendet ein Kranz aus Licht
  if (dazed) glowAt(b.x, b.y - 48, 46, '255,240,180', 0.55 + Math.sin(T * 20) * 0.15);
  else for (const s of [-1, 1]) glowAt(b.x + s * 7, b.y - 50, 9, '255,90,40', 0.8);
  // Brocken und Staub um seine Füße
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05 + b.step;
    oval(
      cx,
      k % 2 ? '#8a7a58' : '#5a4c34',
      b.x + Math.cos(a) * 34,
      b.y + 14 + Math.sin(a) * 9,
      3 + (k % 3),
      2.4,
    );
  }
}

export function cataTop(r) {
  const T = game.tm,
    P = game.P;
  // Lichtsäulen der Schächte, vor den Figuren
  for (const s of r.shafts) {
    const x = s.x * TS,
      y = s.y * TS;
    if (s.off > 0 || !seen(x, y, 80)) continue;
    const g = cx.createLinearGradient(0, y - 120, 0, y + 8);
    g.addColorStop(0, 'rgba(255,240,190,.02)');
    g.addColorStop(1, 'rgba(255,232,160,.3)');
    poly(cx, g, [x - 7, y - 120], [x + 9, y - 120], [x + 19, y + 5], [x - 19, y + 5]);
    for (let k = 0; k < 7; k++)
      box(
        cx,
        'rgba(255,246,214,.8)',
        x - 13 + ((k * 11 + T * 4) % 26),
        y - ((k * 23 + T * 9) % 96),
        1.2,
        1.2,
      );
  }
  if (r.boss) colossus(r.boss);
  // Steine in der Luft
  for (const q of r.rocks) {
    const h = (q.t / 0.95) * 130;
    oval(cx, '#5a4c34', q.x, q.y - h, 7, 6);
    oval(cx, '#8a7a58', q.x - 1.6, q.y - h - 1.6, 4, 3);
  }
  // Staub rieselt
  for (let k = 0; k < 16; k++)
    box(
      cx,
      'rgba(214,194,150,.35)',
      game.cam.x + ((k * 83 + T * 5) % VW),
      game.cam.y + ((k * 47 + T * (14 + (k % 3) * 8)) % VH),
      1.2,
      r.boss ? 3 : 1.4,
    );
  // Aufmerksamkeit der Wache: ein Auge über Lio füllt sich
  if (r.eye > 0.02) {
    const y = P.y - 30;
    oval(cx, 'rgba(12,8,6,.8)', P.x, y, 10, 6);
    oval(cx, '#f2e6cc', P.x, y, 8.6, 4.6);
    oval(cx, r.eye > 0.6 ? '#e8402a' : '#e8a83a', P.x, y, 4.4 * r.eye + 0.8, 4.4 * r.eye + 0.4);
  }
  const s = r.boss && r.shafts.find((q) => Math.hypot(q.x * TS - P.x, q.y * TS - P.y) < 25);
  if (s && !(s.off > 0)) {
    cx.fillStyle = '#ffe9a0';
    cx.font = 'bold 6px "Pixelify Sans"';
    cx.textAlign = 'center';
    cx.fillText('Spiegel (B)', P.x, P.y - 22);
  }
}
