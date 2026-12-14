/** Zeichnet den aktiven Begleiter: Wolf, Mensch oder Roboter, dazu Lebensbalken. */
import { game } from '../core/state.js';
import { COMPANIONS } from '../game/companions.js';
import { npcSwap } from './art/people.js';
import { drawSprite } from './sprites.js';
import { cx, view } from './view.js';

function drawRobot(c, d) {
  const kessel = c.id === 'kessel';
  cx.fillStyle = d.col;
  cx.fillRect(-5, -6, 10, 10);
  cx.fillStyle = kessel ? '#6a4a22' : '#8a94a4';
  cx.fillRect(-5, 2, 10, 2);
  cx.fillRect(-4, 4, 3, 3 + (c.moving && Math.sin(c.anim * 14) > 0 ? -1 : 0));
  cx.fillRect(1, 4, 3, 3 + (c.moving && Math.sin(c.anim * 14) < 0 ? -1 : 0));
  // Kopf
  cx.fillStyle = d.col;
  cx.fillRect(-4, -13, 8, 7);
  cx.fillStyle = '#1a1e28';
  cx.fillRect(-3, -11, 6, 3);
  cx.fillStyle = kessel ? '#ffb24a' : '#6af0ff';
  const look = Math.cos(c.dir) > 0 ? 1 : -1;
  cx.fillRect(-1 + look, -10, 2, 1);
  if (kessel) {
    // Schornstein mit Dampfwölkchen
    cx.fillStyle = '#4a3a2a';
    cx.fillRect(2, -17, 2, 4);
    cx.fillStyle = 'rgba(230,230,240,.6)';
    const t = (c.anim * 1.5) % 1;
    cx.beginPath();
    cx.arc(3 + t * 3, -18 - t * 6, 1.5 + t * 2, 0, 7);
    cx.fill();
  } else {
    cx.fillStyle = '#8a94a4';
    cx.fillRect(-0.5, -16, 1, 3);
    cx.fillStyle = '#ff6a6a';
    cx.fillRect(-1, -17, 2, 1);
  }
}

function drawHuman(c, d) {
  drawSprite(d.body, 0, 8, { swap: npcSwap(d), swapKey: 'comp_' + c.id });
  const side = Math.cos(c.dir) >= 0 ? 1 : -1;
  if (c.id === 'talia') {
    cx.fillStyle = '#c8a040';
    cx.fillRect(side * 5 - 2, -4, 4, 7);
    cx.fillStyle = '#8a6a20';
    cx.fillRect(side * 5 - 1, -2, 2, 3);
  } else if (c.id === 'maren') {
    cx.fillStyle = '#9a7a4a';
    cx.fillRect(side * 6, -10, 1, 15);
    cx.fillStyle = '#d8d8e0';
    cx.fillRect(side * 6 - 1, -12, 3, 2);
  } else if (c.id === 'ida') {
    cx.fillStyle = '#3a3a3a';
    cx.fillRect(-5, -9, 10, 1);
    cx.fillStyle = '#e8c040';
    cx.fillRect(side * 4, -15, 1, 6);
  } else if (c.id === 'kira') {
    cx.fillStyle = '#6af0ff';
    cx.fillRect(-3, -8, 6, 1);
  }
}

export function drawCompanion() {
  const c = game.comp;
  if (!c) return;
  const d = COMPANIONS[c.id];
  cx.save();
  cx.translate(Math.round(c.x), Math.round(c.y));
  if (!view.OUTL) {
    cx.fillStyle = 'rgba(0,0,0,.28)';
    cx.beginPath();
    cx.ellipse(0, 7, d.kind === 'wolf' ? 7 : 6, 2.2, 0, 0, 7);
    cx.fill();
  }
  if (c.down > 0) {
    cx.globalAlpha = 0.6;
    cx.translate(0, 4);
    cx.rotate(Math.PI / 2);
  } else if (c.inv > 0 && Math.floor(c.inv * 12) % 2) cx.globalAlpha = 0.5;
  const hop = c.moving ? -Math.abs(Math.sin(c.anim * 10)) * 1.5 : 0;
  const lunge = c.atk > 0 ? c.atk * 8 : 0;
  cx.translate(Math.cos(c.dir) * lunge, hop + Math.sin(c.dir) * lunge * 0.5);
  if (d.kind === 'wolf') {
    const frame = c.moving && Math.floor(c.anim * 8) % 2 ? 'wolf_1' : 'wolf_0';
    drawSprite(frame, 0, 8, { flip: Math.cos(c.dir) < 0 });
  } else if (d.kind === 'robot') drawRobot(c, d);
  else drawHuman(c, d);
  cx.restore();
  if (view.OUTL) return;
  if (c.down > 0) {
    cx.fillStyle = 'rgba(255,255,255,.8)';
    cx.font = 'bold 6px "Pixelify Sans"';
    cx.fillText('z', c.x + 6 + ((game.tm * 3) % 3), c.y - 4 - ((game.tm * 4) % 6));
  } else if (c.hp < c.max) {
    cx.fillStyle = 'rgba(0,0,0,.6)';
    cx.fillRect(c.x - 8, c.y - 20, 16, 2.5);
    cx.fillStyle = '#6ad08a';
    cx.fillRect(c.x - 8, c.y - 20, (16 * c.hp) / c.max, 2.5);
  }
}
