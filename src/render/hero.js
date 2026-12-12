/** Zeichnen des Helden, seiner Klinge und der Gegenstands-Symbole. */
import { game } from '../core/state.js';
import { cx, view } from './view.js';

export function drawHeart(g, x, y, s, fill) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.beginPath();
  g.moveTo(0, 3);
  g.bezierCurveTo(-7, -2, -4, -8, 0, -4);
  g.bezierCurveTo(4, -8, 7, -2, 0, 3);
  g.closePath();
  g.fillStyle = '#3a1a22';
  g.fill();
  g.lineWidth = 1.2;
  g.strokeStyle = '#1a0a10';
  g.stroke();
  if (fill > 0) {
    g.save();
    g.clip();
    g.fillStyle = '#ff4a5c';
    g.fillRect(-7, -8, fill >= 1 ? 14 : 7, 12);
    g.fillStyle = 'rgba(255,255,255,.5)';
    g.fillRect(-4, -5, 2, 2);
    g.restore();
  }
  g.restore();
}

export function drawTrail() {
  const p = game.P,
    tr = p.trail;
  if (tr.length < 2) return;
  cx.save();
  cx.translate(p.x, p.y - 2);
  cx.globalCompositeOperation = 'lighter';
  for (let i = 1; i < tr.length; i++) {
    const A = tr[i - 1],
      B = tr[i],
      al = i / tr.length;
    const g = p.charge > 0 || p.spin > 0 ? '255,200,120' : '255,240,200';
    cx.fillStyle = `rgba(${g},${al * 0.55})`;
    cx.beginPath();
    cx.moveTo(Math.cos(A.a) * A.r * 0.35, Math.sin(A.a) * A.r * 0.35);
    cx.lineTo(Math.cos(A.a) * A.r, Math.sin(A.a) * A.r);
    cx.lineTo(Math.cos(B.a) * B.r, Math.sin(B.a) * B.r);
    cx.lineTo(Math.cos(B.a) * B.r * 0.35, Math.sin(B.a) * B.r * 0.35);
    cx.fill();
  }
  cx.strokeStyle = 'rgba(255,255,255,.9)';
  cx.lineWidth = 1.3;
  cx.beginPath();
  for (let i = 0; i < tr.length; i++) {
    const q = tr[i];
    const X = Math.cos(q.a) * q.r,
      Y = Math.sin(q.a) * q.r;
    i ? cx.lineTo(X, Y) : cx.moveTo(X, Y);
  }
  cx.stroke();
  cx.restore();
}

function drawBlade(ang, reach, x, y) {
  cx.save();
  cx.translate(x, y);
  cx.rotate(ang);
  const L = reach - 3;
  cx.fillStyle = 'rgba(0,0,0,.2)';
  cx.fillRect(3, 1.5, L, 2);
  const g = cx.createLinearGradient(0, -1.5, 0, 1.5);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(1, '#a9b8cc');
  cx.fillStyle = g;
  cx.beginPath();
  cx.moveTo(4, -1.4);
  cx.lineTo(L, -1.1);
  cx.lineTo(L + 3, 0);
  cx.lineTo(L, 1.1);
  cx.lineTo(4, 1.4);
  cx.fill();
  cx.fillStyle = '#ffb24a';
  cx.globalAlpha = 0.85;
  cx.fillRect(4, -0.4, L - 3, 0.8);
  cx.globalAlpha = 1;
  cx.fillStyle = '#e8c66a';
  cx.fillRect(3, -3.2, 1.8, 6.4);
  cx.fillStyle = '#7a4a24';
  cx.fillRect(-0.5, -1, 3.5, 2);
  cx.restore();
}

export function drawHero() {
  const p = game.P;
  const bob = p.moving ? Math.abs(Math.sin(p.anim * 11)) * 1.4 : Math.sin(p.anim * 2) * 0.4;
  const atkOn = p.atk > 0 || p.spin > 0;
  if (atkOn && ((p.sang > Math.PI * 1.05 && p.sang < Math.PI * 1.95) || Math.sin(p.sang) < -0.3)) {
    drawBlade(p.sang, p.sreach, p.x, p.y - 2);
  }
  cx.save();
  cx.translate(p.x, p.y);
  if (p.roll > 0) {
    const k = Math.sin((1 - p.roll / 0.3) * Math.PI);
    cx.scale(1 + k * 0.15, 1 - k * 0.28);
    cx.translate(0, k * 3);
  }
  if (atkOn && p.atk > 0) {
    const k = 1 - p.atk / p.atkDur;
    cx.translate(
      Math.cos(p.ang) * Math.sin(k * Math.PI) * 1.5,
      Math.sin(p.ang) * Math.sin(k * Math.PI) * 1.5,
    );
  }
  if (!p.swim && !view.OUTL) {
    cx.fillStyle = 'rgba(0,0,0,.28)';
    cx.beginPath();
    cx.ellipse(0, 7, 6, 2.2, 0, 0, 7);
    cx.fill();
  }
  if (p.inv > 0 && Math.floor(p.inv * 20) % 2) cx.globalAlpha = 0.4;
  const d = p.dir,
    step = p.moving ? Math.sin(p.anim * 11) : 0;
  if (p.swim) {
    cx.beginPath();
    cx.rect(-10, -20, 20, 23);
    cx.clip();
  }
  cx.translate(0, -bob);
  if (!atkOn && game.S.items.sword && d !== 1) {
    cx.save();
    cx.rotate(d === 2 ? 0.6 : d === 3 ? -0.6 : 0.5);
    cx.fillStyle = '#7a4a24';
    cx.fillRect(-1, -14, 2, 4);
    cx.fillStyle = '#e8c66a';
    cx.fillRect(-2.5, -10.5, 5, 1.4);
    cx.restore();
  }
  if (!atkOn && game.S.items.sword && d === 1) {
    cx.save();
    cx.rotate(0.5);
    cx.fillStyle = '#a9b8cc';
    cx.fillRect(-1, -12, 2, 13);
    cx.fillStyle = '#e8c66a';
    cx.fillRect(-2.5, -12, 5, 1.4);
    cx.fillStyle = '#7a4a24';
    cx.fillRect(-1, -16, 2, 4);
    cx.restore();
  }
  cx.fillStyle = '#3a2a20';
  cx.beginPath();
  cx.ellipse(-2.5, 6 + step * 0.5, 2, 1.6, 0, 0, 7);
  cx.ellipse(2.5, 6 - step * 0.5, 2, 1.6, 0, 0, 7);
  cx.fill();
  // cloak
  const cg = cx.createLinearGradient(0, -3, 0, 6);
  cg.addColorStop(0, '#2ee0cc');
  cg.addColorStop(1, '#0e8f84');
  cx.fillStyle = cg;
  cx.beginPath();
  cx.moveTo(-4.5, -3);
  cx.lineTo(4.5, -3);
  cx.lineTo(6 + (d === 2 ? 1 : 0), 5.5);
  cx.quadraticCurveTo(0, 7, -6 - (d === 3 ? 1 : 0), 5.5);
  cx.fill();
  if (d === 1) {
    cx.fillStyle = '#147068';
    cx.beginPath();
    cx.moveTo(-4, -3);
    cx.lineTo(4, -3);
    cx.lineTo(5, 5);
    cx.lineTo(-5, 5);
    cx.fill();
  }
  // belt + scarf
  cx.fillStyle = '#6b3d1c';
  cx.fillRect(-4.5, 1, 9, 1.5);
  cx.fillStyle = '#ff6f24';
  cx.beginPath();
  cx.ellipse(0, -3.2, 5, 2, 0, 0, 7);
  cx.fill();
  const sw = Math.sin(p.anim * 6) * 1.5;
  if (d !== 0) {
    cx.beginPath();
    cx.moveTo(d === 2 ? 3 : d === 3 ? -3 : 2, -3);
    cx.lineTo((d === 2 ? 8 : d === 3 ? -8 : 4) + sw, 1);
    cx.lineTo((d === 2 ? 6 : d === 3 ? -6 : 2) + sw, 2);
    cx.fill();
  }
  // head
  cx.fillStyle = '#f2c7a0';
  cx.beginPath();
  cx.arc(0, -7.5, 4.6, 0, 7);
  cx.fill();
  cx.fillStyle = '#7a4a24';
  cx.beginPath();
  if (d === 1) {
    cx.arc(0, -7.5, 4.8, 0, 7);
  } else {
    cx.arc(0, -9, 4.8, Math.PI * 0.95, Math.PI * 2.05);
    cx.lineTo(4.6, -7);
  }
  cx.fill();
  if (d === 0 || d === 2 || d === 3) {
    cx.fillStyle = '#7a4a24';
    cx.beginPath();
    cx.moveTo(-4.8, -9);
    cx.quadraticCurveTo(-1, -6, 1, -10);
    cx.quadraticCurveTo(3, -6.5, 4.8, -9);
    cx.fill();
  }
  // eyes
  cx.fillStyle = '#1d2a3a';
  if (d === 0) {
    cx.fillRect(-2.4, -7, 1.3, 1.8);
    cx.fillRect(1.1, -7, 1.3, 1.8);
  } else if (d === 2) {
    cx.fillRect(-3, -7, 1.3, 1.8);
  } else if (d === 3) {
    cx.fillRect(1.7, -7, 1.3, 1.8);
  }
  if (d === 0) {
    cx.fillStyle = 'rgba(255,120,120,.35)';
    cx.fillRect(-3.6, -5.2, 1.6, 1);
    cx.fillRect(2, -5.2, 1.6, 1);
  }
  // lantern on belt
  if (d !== 1) {
    cx.fillStyle = '#e8c66a';
    cx.fillRect(d === 2 ? -6 : 4, 0, 2.5, 3);
    cx.fillStyle = 'rgba(255,220,120,.9)';
    cx.fillRect(d === 2 ? -5.6 : 4.4, 0.6, 1.6, 1.8);
  }
  cx.restore();
  if (p.swim) {
    cx.strokeStyle = 'rgba(220,245,255,.8)';
    cx.lineWidth = 1;
    cx.beginPath();
    cx.ellipse(p.x, p.y + 3, 7 + Math.sin(game.tm * 6), 2.5, 0, 0, 7);
    cx.stroke();
  }
  if (atkOn && !((p.sang > Math.PI * 1.05 && p.sang < Math.PI * 1.95) || Math.sin(p.sang) < -0.3)) {
    drawBlade(p.sang, p.sreach, p.x, p.y - 2);
  }
  if (p.charge > 0.1) drawBlade(p.ang, 12 + Math.min(1, p.charge / 0.55) * 2, p.x, p.y - 2);
  if (p.charge > 0.1 && !view.OUTL) {
    const rdy = p.charge >= 0.55,
      tx = p.x + Math.cos(p.ang) * 11,
      ty = p.y - 2 + Math.sin(p.ang) * 11;
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    const r = rdy ? 6 + Math.sin(game.tm * 30) * 2 : 3 + p.charge * 6;
    const g = cx.createRadialGradient(tx, ty, 0, tx, ty, r);
    g.addColorStop(0, 'rgba(255,240,180,.95)');
    g.addColorStop(1, 'rgba(255,150,60,0)');
    cx.fillStyle = g;
    cx.beginPath();
    cx.arc(tx, ty, r, 0, 7);
    cx.fill();
    cx.restore();
    if (rdy && Math.random() < 0.4)
      game.parts.push({
        x: tx,
        y: ty,
        vx: (Math.random() - 0.5) * 40,
        vy: (Math.random() - 0.5) * 40,
        life: 0.3,
        ml: 0.3,
        col: '#ffe9a8',
        sz: 1.4,
        glow: 1,
      });
  }
  if (p.hold) {
    cx.save();
    cx.translate(p.x, p.y - 20);
    drawItemIcon(p.hold.it, 1);
    cx.restore();
  }
}

export function drawItemIcon(it, s) {
  cx.save();
  cx.scale(s, s);
  if (it === 'sword') {
    cx.rotate(-0.8);
    cx.fillStyle = '#e8eef5';
    cx.fillRect(-1.5, -9, 3, 13);
    cx.fillStyle = '#ffb24a';
    cx.fillRect(-1.5, -9, 3, 3);
    cx.fillStyle = '#e8c66a';
    cx.fillRect(-4, 3, 8, 2);
    cx.fillStyle = '#8a5a32';
    cx.fillRect(-1, 5, 2, 4);
  } else if (it === 'bombs') {
    cx.fillStyle = '#2a2f45';
    cx.beginPath();
    cx.arc(0, 1, 5.5, 0, 7);
    cx.fill();
    cx.fillStyle = '#8a90b0';
    cx.beginPath();
    cx.arc(-2, -1, 1.5, 0, 7);
    cx.fill();
    cx.strokeStyle = '#c9a46a';
    cx.lineWidth = 1.5;
    cx.beginPath();
    cx.moveTo(2, -4);
    cx.quadraticCurveTo(4, -8, 6, -7);
    cx.stroke();
    cx.fillStyle = '#ffd24a';
    cx.beginPath();
    cx.arc(6, -7, 1.5, 0, 7);
    cx.fill();
  } else if (it === 'bow') {
    cx.strokeStyle = '#c4733a';
    cx.lineWidth = 2;
    cx.beginPath();
    cx.arc(-3, 0, 8, -1.2, 1.2);
    cx.stroke();
    cx.strokeStyle = '#eee';
    cx.lineWidth = 0.8;
    cx.beginPath();
    cx.moveTo(-0.1, -7.4);
    cx.lineTo(-0.1, 7.4);
    cx.stroke();
    cx.fillStyle = '#ddd';
    cx.fillRect(-4, -0.6, 10, 1.2);
    cx.fillStyle = '#ff6a4a';
    cx.beginPath();
    cx.moveTo(8, 0);
    cx.lineTo(5, -2);
    cx.lineTo(5, 2);
    cx.fill();
  } else if (it === 'fins') {
    cx.fillStyle = '#3fb8d8';
    cx.beginPath();
    cx.moveTo(-6, 4);
    cx.quadraticCurveTo(-8, -6, -2, -6);
    cx.lineTo(-1, 4);
    cx.fill();
    cx.beginPath();
    cx.moveTo(6, 4);
    cx.quadraticCurveTo(8, -6, 2, -6);
    cx.lineTo(1, 4);
    cx.fill();
  } else if (it === 'key') {
    cx.fillStyle = '#e8c66a';
    cx.beginPath();
    cx.arc(0, -4, 3.5, 0, 7);
    cx.fill();
    cx.fillStyle = '#1b1b2b';
    cx.beginPath();
    cx.arc(0, -4, 1.4, 0, 7);
    cx.fill();
    cx.fillStyle = '#e8c66a';
    cx.fillRect(-1, -1, 2, 9);
    cx.fillRect(1, 4, 3, 1.5);
    cx.fillRect(1, 6.5, 2, 1.5);
  } else if (it === 'heart') {
    drawHeart(cx, 0, 0, 1.2, 1);
  } else if (it === 'flame') {
    const g = cx.createRadialGradient(0, 0, 1, 0, 0, 10);
    g.addColorStop(0, 'rgba(255,240,180,1)');
    g.addColorStop(1, 'rgba(255,150,60,0)');
    cx.fillStyle = g;
    cx.beginPath();
    cx.arc(0, 0, 10, 0, 7);
    cx.fill();
    cx.fillStyle = '#ffd24a';
    cx.beginPath();
    cx.moveTo(0, -8);
    cx.quadraticCurveTo(6, 0, 0, 6);
    cx.quadraticCurveTo(-6, 0, 0, -8);
    cx.fill();
  } else {
    cx.fillStyle = '#ffe78a';
    cx.beginPath();
    cx.moveTo(0, -6);
    cx.lineTo(4, 0);
    cx.lineTo(0, 6);
    cx.lineTo(-4, 0);
    cx.fill();
  }
  cx.restore();
}

export function heroGlow() {
  const p = game.P;
  if (p.charge <= 0.1) return;
  const rdy = p.charge >= 0.55,
    tx = p.x + Math.cos(p.ang) * 11,
    ty = p.y - 2 + Math.sin(p.ang) * 11;
  cx.save();
  cx.globalCompositeOperation = 'lighter';
  const r = rdy ? 6 + Math.sin(game.tm * 30) * 2 : 3 + p.charge * 6;
  const g = cx.createRadialGradient(tx, ty, 0, tx, ty, r);
  g.addColorStop(0, 'rgba(255,240,180,.95)');
  g.addColorStop(1, 'rgba(255,150,60,0)');
  cx.fillStyle = g;
  cx.beginPath();
  cx.arc(tx, ty, r, 0, 7);
  cx.fill();
  cx.restore();
}
