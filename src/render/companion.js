/** Zeichnet Doggo (#33): Hund mit Posen (stehen, laufen, sitzen, schnüffeln, liegen). */
import { worn } from '../game/prizes.js';
import { game } from '../core/state.js';
import { cx, view } from './view.js';

const COL = {
  fur: '#b07a44',
  dark: '#7a4f2a',
  light: '#ecd0a2',
  ear: '#5e3a1e',
  nose: '#1a1210',
  eye: '#1a1210',
  collar: '#c8303a',
  tag: '#ffd77a',
  tongue: '#ff8a9a',
};

function R(x, y, w, h, col) {
  cx.fillStyle = col;
  cx.fillRect(x, y, w, h);
}

/** Schwanz als kleine Pixelkette, wedelnd. */
function tail(x, y, wag, flat) {
  const a = Math.sin(wag) * (flat ? 0.9 : 0.7);
  for (let i = 1; i <= 4; i++) {
    const tx = x - i * (flat ? 1.3 : 0.9) + (flat ? 0 : Math.sin(a) * i * 0.6),
      ty = flat ? y + Math.sin(a) * i * 0.8 : y - i * 1.1 + Math.cos(a) * 0.4;
    R(Math.round(tx), Math.round(ty), 2, 2, i === 4 ? COL.light : COL.fur);
  }
}

/** Kopf mit Schlappohr, Auge, Schnauze; (hx, hy) = linke obere Ecke. */
function head(c, hx, hy, sleep) {
  R(hx, hy, 6, 6, COL.fur);
  R(hx + 1, hy - 1, 4, 1, COL.fur);
  // Schnauze
  R(hx + 5, hy + 3, 4, 3, COL.light);
  R(hx + 8, hy + 3, 2, 2, COL.nose);
  if (c.bark > 0) {
    // Maul auf
    R(hx + 6, hy + 6, 3, 1, COL.dark);
    R(hx + 7, hy + 6, 1, 1, COL.tongue);
  } else if (c.pet > 0 || (c.pose === 'sit' && Math.sin(game.tm * 2) > 0.6)) {
    // hechelt zufrieden
    R(hx + 6, hy + 6, 2, 2, COL.tongue);
  }
  // Auge
  if (sleep) R(hx + 4, hy + 2, 2, 1, COL.eye);
  else {
    R(hx + 4, hy + 1, 2, 2, COL.eye);
    R(hx + 5, hy + 1, 1, 1, '#ffffff');
  }
  // Schlappohr
  R(hx, hy - 1, 3, 2, COL.ear);
  R(hx - 1, hy + 1, 3, 4, COL.ear);
  if (worn('doggo') === 'shades') {
    R(hx + 2, hy + 1, 5, 2, '#0a0a10');
    R(hx + 5, hy + 1, 1, 1, '#9ad0ff');
  }
}

function collar(x, y) {
  const w = worn('doggo');
  if (w === 'schal') {
    for (let i = 0; i < 4; i++) R(x - 1 + i, y, 1, 3, i % 2 ? '#ffffff' : '#2a5ae0');
    R(x, y + 3, 1, 3, '#2a5ae0');
    R(x + 1, y + 3, 1, 3, '#ffffff');
    return;
  }
  if (w === 'kette') {
    R(x - 1, y, 4, 2, '#ffd24a');
    R(x, y + 2, 3, 3, '#e0a82a');
    R(x + 1, y + 3, 1, 1, '#fff6c8');
    return;
  }
  R(x, y, 2, 3, COL.collar);
  R(x + 1, y + 3, 1, 1, COL.tag);
}

function drawDog(c) {
  const flip = Math.cos(c.dir) < 0;
  cx.save();
  if (flip) cx.scale(-1, 1);
  const run = c.moving ? c.anim * (c.speed > 110 ? 20 : 14) : 0;
  const sleep = c.pose === 'lie' && (c.down > 0 || c.idle > 13);
  if (c.pose === 'lie') {
    tail(-7, 4, c.wag * (sleep ? 0 : 0.5), true);
    R(-7, 2, 12, 5, COL.fur);
    R(-4, 5, 8, 2, COL.light);
    R(4, 5, 6, 2, COL.fur); // Vorderpfoten
    R(8, 6, 2, 1, COL.light);
    head(c, 4, -2, sleep);
    collar(4, 2);
  } else if (c.pose === 'sit') {
    tail(-2, 6, c.wag, true);
    R(-3, 1, 5, 6, COL.fur); // Keule, eingeklappt
    R(-3, 2, 2, 3, COL.dark);
    R(-3, 6, 3, 1, COL.light); // Hinterpfote
    R(0, -3, 5, 7, COL.fur); // Brust aufrecht
    R(3, -2, 2, 5, COL.light);
    R(2, 3, 2, 4, COL.fur); // Vorderbeine
    R(4, 3, 1, 4, COL.dark);
    R(2, 6, 3, 1, COL.light);
    head(c, 1, -10, false);
    collar(1, -4);
  } else {
    const sn = c.pose === 'sniff';
    const lg = (ph) => Math.round(Math.max(0, Math.sin(run + ph)) * 2);
    tail(-6, -1, c.wag, false);
    // Beine (hinten dunkler)
    R(-5, 3, 2, 4 - lg(Math.PI), COL.dark);
    R(-3, 3, 2, 4 - lg(0), COL.fur);
    R(3, 3, 2, 4 - lg(0.5), COL.dark);
    R(5, 3, 2, 4 - lg(Math.PI + 0.5), COL.fur);
    // Rumpf
    const bob = c.moving ? Math.round(Math.abs(Math.sin(run)) * -1) : 0;
    R(-6, -2 + bob, 12, 5, COL.fur);
    R(-3, 2 + bob, 7, 1, COL.light);
    R(-6, -2 + bob, 3, 1, COL.dark);
    if (sn) {
      head(c, 5, -2 + bob, false);
      collar(5, -2 + bob);
    } else {
      head(c, 5, -8 + bob, false);
      collar(5, -2 + bob);
    }
  }
  cx.restore();
}

export function drawCompanion() {
  const c = game.comp;
  if (!c) return;
  cx.save();
  // ohne Runden: gleitet so weich wie Lio (#68)
  cx.translate(c.x, c.y);
  if (!view.OUTL) {
    cx.fillStyle = 'rgba(0,0,0,.28)';
    cx.beginPath();
    cx.ellipse(0, 5.5, c.pose === 'lie' ? 7 : 5.5, 1.8, 0, 0, 7);
    cx.fill();
  }
  if (c.down > 0) cx.globalAlpha = 0.7;
  else if (c.inv > 0 && Math.floor(c.inv * 12) % 2) cx.globalAlpha = 0.5;
  const hop = c.hop > 0 ? -Math.sin((c.hop / 0.3) * Math.PI) * 4 : 0;
  const lunge = c.atk > 0 ? c.atk * 8 : 0;
  cx.translate(Math.cos(c.dir) * lunge, hop + Math.sin(c.dir) * lunge * 0.5);
  // kleiner, passend zu Lio (#68)
  cx.scale(0.76, 0.76);
  drawDog(c);
  cx.restore();
  if (view.OUTL) return;
  if (c.down > 0) {
    cx.fillStyle = 'rgba(255,255,255,.8)';
    cx.font = 'bold 6px "Pixelify Sans"';
    cx.fillText('z', c.x + 6 + ((game.tm * 3) % 3), c.y - 4 - ((game.tm * 4) % 6));
  } else if (c.hp < c.max) {
    cx.fillStyle = 'rgba(0,0,0,.6)';
    cx.fillRect(c.x - 7, c.y - 16, 14, 2);
    cx.fillStyle = '#6ad08a';
    cx.fillRect(c.x - 7, c.y - 16, (14 * c.hp) / c.max, 2);
  }
}
