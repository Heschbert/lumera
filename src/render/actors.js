/** Zeichnen von Figuren und Objekten: Bewohner, Gegner, Truhen, Geschosse, Aufsammelbares. */
import { TS } from '../core/config.js';
import { hash } from '../core/rng.js';
import { game } from '../core/state.js';
import { drawHeart, drawItemIcon } from './hero.js';
import { cx, view } from './view.js';
import { dlg } from '../ui/dialog.js';

export function drawNPC(n) {
  const x = n.x * TS,
    y = n.y * TS,
    s = n.kid ? 0.85 : 1;
  cx.save();
  cx.translate(x, y);
  if (!view.OUTL) {
    cx.fillStyle = 'rgba(0,0,0,.28)';
    cx.beginPath();
    cx.ellipse(0, 7, 6, 2.2, 0, 0, 7);
    cx.fill();
  }
  cx.scale(s, s);
  const b = Math.sin(game.tm * 2 + n.x) * 0.5;
  cx.translate(0, b);
  cx.fillStyle = n.col;
  cx.beginPath();
  cx.moveTo(-5, -3);
  cx.lineTo(5, -3);
  cx.lineTo(6.5, 6.5);
  cx.lineTo(-6.5, 6.5);
  cx.fill();
  cx.fillStyle = 'rgba(255,255,255,.15)';
  cx.fillRect(-5, -3, 3, 9);
  cx.fillStyle = '#f0c49c';
  cx.beginPath();
  cx.arc(0, -7.5, 4.6, 0, 7);
  cx.fill();
  cx.fillStyle = n.hair;
  cx.beginPath();
  cx.arc(0, -9, 4.9, Math.PI * 0.9, Math.PI * 2.1);
  cx.fill();
  cx.fillStyle = '#1d2a3a';
  cx.fillRect(-2.4, -7, 1.2, 1.6);
  cx.fillRect(1.2, -7, 1.2, 1.6);
  if (n.id === 'mavi') {
    cx.fillStyle = '#ffd24a';
    cx.beginPath();
    cx.arc(0, -13, 1.8, 0, 7);
    cx.fill();
  }
  if (n.id === 'ysolde') {
    cx.strokeStyle = '#8a5a32';
    cx.lineWidth = 1.5;
    cx.beginPath();
    cx.moveTo(7, -6);
    cx.lineTo(7, 7);
    cx.stroke();
    cx.fillStyle = '#ffd77a';
    cx.beginPath();
    cx.arc(7, -7, 2, 0, 7);
    cx.fill();
  }
  cx.restore();
  if (!view.OUTL && Math.hypot(game.P.x - x, game.P.y - y) < 28 && !dlg) {
    cx.fillStyle = '#fff';
    cx.font = 'bold 8px Nunito';
    cx.textAlign = 'center';
    cx.fillStyle = 'rgba(20,20,40,.75)';
    cx.beginPath();
    cx.roundRect(x - 6, y - 26 + Math.sin(game.tm * 4), 12, 10, 3);
    cx.fill();
    cx.fillStyle = '#ffd77a';
    cx.fillText('A', x, y - 18.5 + Math.sin(game.tm * 4));
  }
}

export function npcPrompt(n) {
  const x = n.x * TS,
    y = n.y * TS;
  if (Math.hypot(game.P.x - x, game.P.y - y) < 28 && !dlg) {
    cx.font = 'bold 8px Nunito';
    cx.textAlign = 'center';
    cx.fillStyle = 'rgba(20,20,40,.8)';
    cx.beginPath();
    cx.roundRect(x - 6, y - 26 + Math.sin(game.tm * 4), 12, 10, 3);
    cx.fill();
    cx.fillStyle = '#ffd77a';
    cx.fillText('A', x, y - 18.5 + Math.sin(game.tm * 4));
  }
}

export function enemyShadow(e) {
  if (e.hp <= 0) return;
  if (e.t === 'wyrm' && e.st === 'under') return;
  cx.fillStyle = e.fly ? 'rgba(0,0,0,.2)' : 'rgba(0,0,0,.3)';
  cx.beginPath();
  if (e.fly) cx.ellipse(e.x, e.y + 10, e.r * 0.8, 2, 0, 0, 7);
  else cx.ellipse(e.x, e.y + e.r * 0.8, e.r * 0.9, e.r * 0.35, 0, 0, 7);
  cx.fill();
}

export function drawChest(c) {
  if (c.hidden && !game.S.cleared[game.world.id + ':' + c.hidden]) return;
  const x = c.x * TS,
    y = c.y * TS,
    op = game.S.opened[c.id];
  cx.save();
  cx.translate(x, y);
  cx.fillStyle = 'rgba(0,0,0,.3)';
  cx.beginPath();
  cx.ellipse(0, 6, 8, 2.5, 0, 0, 7);
  cx.fill();
  cx.fillStyle = '#8a5226';
  cx.fillRect(-7, -3, 14, 9);
  cx.fillStyle = '#e8c66a';
  cx.fillRect(-7, -3, 14, 1.5);
  cx.fillRect(-7, 4.5, 14, 1.5);
  if (op) {
    cx.fillStyle = '#3a2410';
    cx.fillRect(-6, -5, 12, 3);
    cx.fillStyle = '#a8682e';
    cx.fillRect(-7, -10, 14, 5);
  } else {
    cx.fillStyle = '#a8682e';
    cx.beginPath();
    cx.roundRect(-7, -8, 14, 6, [4, 4, 0, 0]);
    cx.fill();
    cx.fillStyle = '#e8c66a';
    cx.fillRect(-1.5, -4, 3, 3.5);
    if (Math.sin(game.tm * 3 + c.x) > 0.7) {
      cx.fillStyle = 'rgba(255,255,255,.8)';
      cx.fillRect(4, -7, 1.5, 1.5);
    }
  }
  cx.restore();
}

export function drawEnemy(e) {
  cx.save();
  cx.translate(e.x, e.y);
  const a = e.anim;
  if (e.hp <= 0) {
    const k = 1 - e.dead / 0.3;
    cx.globalAlpha = Math.max(0, 1 - k);
    cx.scale(1 + k * 0.6, 1 - k * 0.5);
    e.fl = 1;
  } else if (e.sq > 0) {
    cx.scale(1 + e.sq * 0.35, 1 - e.sq * 0.25);
  }
  if (e.st === 'wind') {
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    cx.fillStyle = `rgba(255,60,40,${0.35 + Math.sin(game.tm * 40) * 0.25})`;
    cx.beginPath();
    cx.arc(0, 0, e.r + 5, 0, 7);
    cx.fill();
    cx.restore();
    cx.fillStyle = '#ff4a3a';
    cx.font = 'bold 10px Nunito';
    cx.textAlign = 'center';
    cx.fillText('!', 0, -e.r - 6);
  }
  if (!view.OUTL && !(e.t === 'wyrm' && e.st === 'under') && !e.fly) {
    cx.fillStyle = 'rgba(0,0,0,.28)';
    cx.beginPath();
    cx.ellipse(0, e.r * 0.8, e.r * 0.9, e.r * 0.35, 0, 0, 7);
    cx.fill();
  }
  if (!view.OUTL && e.fly) {
    cx.fillStyle = 'rgba(0,0,0,.2)';
    cx.beginPath();
    cx.ellipse(0, 10, e.r * 0.8, 2, 0, 0, 7);
    cx.fill();
  }
  const flash = e.fl > 0;
  const col = (c) => (flash ? '#fff' : c);
  switch (e.t) {
    case 'slime': {
      const sq = e.hop > 0 ? Math.sin(((0.45 - e.hop) / 0.45) * Math.PI) : 0,
        sx = 1 + sq * 0.0 - Math.sin(a * 4) * 0.06,
        sy = 1 + sq * 0.3 + Math.sin(a * 4) * 0.06;
      cx.translate(0, -sq * 6);
      cx.scale(sx, sy);
      const c1 =
        game.world.id === 'dune' || (game.world.id === 'over' && e.x > 64 * TS && e.y > 50 * TS)
          ? '#e0a040'
          : '#5ad06a';
      const g = cx.createRadialGradient(-2, -3, 1, 0, 0, 8);
      g.addColorStop(0, col('#d8ffd0'));
      g.addColorStop(0.3, col(c1));
      g.addColorStop(1, col('#2a7a3a'));
      cx.fillStyle = g;
      cx.beginPath();
      cx.moveTo(-7, 5);
      cx.quadraticCurveTo(-8, -7, 0, -7);
      cx.quadraticCurveTo(8, -7, 7, 5);
      cx.closePath();
      cx.fill();
      cx.fillStyle = '#132';
      cx.fillRect(-3, -2, 1.6, 2.5);
      cx.fillRect(1.4, -2, 1.6, 2.5);
      break;
    }
    case 'bat': {
      cx.translate(0, Math.sin(a * 6) * 2 - 4);
      const w = Math.sin(a * 18) * 5;
      cx.fillStyle = col('#4a3a6a');
      cx.beginPath();
      cx.moveTo(0, 0);
      cx.lineTo(-9, -3 - w);
      cx.lineTo(-6, 2);
      cx.lineTo(-3, 1);
      cx.moveTo(0, 0);
      cx.lineTo(9, -3 - w);
      cx.lineTo(6, 2);
      cx.lineTo(3, 1);
      cx.fill();
      cx.fillStyle = col('#6a5a8a');
      cx.beginPath();
      cx.arc(0, 0, 3.5, 0, 7);
      cx.fill();
      cx.fillStyle = '#ff5a5a';
      cx.fillRect(-1.8, -1, 1.2, 1.2);
      cx.fillRect(0.6, -1, 1.2, 1.2);
      break;
    }
    case 'knight': {
      const b = Math.abs(Math.sin(a * 8));
      cx.translate(0, -b);
      cx.fillStyle = col('#5a6a8a');
      cx.fillRect(-5, -2, 10, 8);
      cx.fillStyle = col('#8a9ab8');
      cx.beginPath();
      cx.arc(0, -6, 5, 0, 7);
      cx.fill();
      cx.fillStyle = '#1a1a2a';
      cx.fillRect(-3.5, -6.5, 7, 2);
      cx.fillStyle = col('#d23c2a');
      cx.beginPath();
      cx.moveTo(0, -11);
      cx.quadraticCurveTo(5, -13, 6, -8);
      cx.lineTo(1, -9);
      cx.fill();
      cx.fillStyle = col('#3a4a6a');
      cx.beginPath();
      cx.roundRect(-9, -3, 5, 8, 2);
      cx.fill();
      cx.fillStyle = '#e8c66a';
      cx.fillRect(-7.5, 0, 2, 2);
      cx.fillStyle = '#ccd';
      cx.fillRect(5, -6, 1.5, 10);
      break;
    }
    case 'archer': {
      cx.fillStyle = col('#3a5a3a');
      cx.beginPath();
      cx.moveTo(-5, -3);
      cx.lineTo(5, -3);
      cx.lineTo(6, 6);
      cx.lineTo(-6, 6);
      cx.fill();
      cx.fillStyle = col('#2a4a2a');
      cx.beginPath();
      cx.arc(0, -6.5, 5, 0, 7);
      cx.fill();
      cx.fillStyle = '#e8c0a0';
      cx.beginPath();
      cx.arc(0, -5.5, 3, 0, 7);
      cx.fill();
      cx.fillStyle = '#ff5a5a';
      cx.fillRect(-1.8, -6, 1.2, 1.2);
      cx.fillRect(0.8, -6, 1.2, 1.2);
      cx.strokeStyle = '#c4733a';
      cx.lineWidth = 1.5;
      cx.beginPath();
      cx.arc(4, 0, 6, -1.3, 1.3);
      cx.stroke();
      break;
    }
    case 'scorp': {
      const c1 = col('#c4502a');
      cx.fillStyle = c1;
      cx.beginPath();
      cx.ellipse(0, 1, 6, 4.5, 0, 0, 7);
      cx.fill();
      cx.strokeStyle = c1;
      cx.lineWidth = 2;
      cx.beginPath();
      cx.moveTo(0, -2);
      cx.quadraticCurveTo(0, -10, 5, -9 + Math.sin(a * 6));
      cx.stroke();
      cx.fillStyle = '#ffd24a';
      cx.beginPath();
      cx.arc(5, -9 + Math.sin(a * 6), 1.6, 0, 7);
      cx.fill();
      cx.fillStyle = c1;
      cx.beginPath();
      cx.arc(-7, 3, 2.4, 0, 7);
      cx.arc(7, 3, 2.4, 0, 7);
      cx.fill();
      cx.fillStyle = '#111';
      cx.fillRect(-2.5, 0, 1.3, 1.3);
      cx.fillRect(1.2, 0, 1.3, 1.3);
      break;
    }
    case 'golem': {
      const sh = e.st === 'wind' ? Math.sin(a * 60) * 1.5 : 0;
      cx.translate(sh, 0);
      cx.fillStyle = col('#5a6a50');
      cx.beginPath();
      cx.roundRect(-13, -14, 26, 26, 8);
      cx.fill();
      cx.fillStyle = col('#7fa86a');
      for (let k = 0; k < 6; k++) {
        cx.beginPath();
        cx.arc(-10 + hash(k, 2) * 20, -14 + hash(2, k) * 10, 3 + hash(k, k) * 3, 0, 7);
        cx.fill();
      }
      cx.fillStyle = col('#46553f');
      cx.beginPath();
      cx.roundRect(-19, -6, 7, 14, 3);
      cx.roundRect(12, -6, 7, 14, 3);
      cx.fill();
      cx.fillStyle = e.st === 'stun' ? '#888' : '#ffe24a';
      cx.beginPath();
      cx.arc(-5, -4, 2.2, 0, 7);
      cx.arc(5, -4, 2.2, 0, 7);
      cx.fill();
      if (e.st === 'stun') {
        cx.fillStyle = '#fff';
        for (let k = 0; k < 3; k++) {
          const aa = a * 5 + k * 2.1;
          cx.fillRect(Math.cos(aa) * 10 - 1, -18 + Math.sin(aa) * 3, 2, 2);
        }
      }
      break;
    }
    case 'wyrm': {
      if (e.st === 'under') {
        cx.fillStyle = 'rgba(120,80,30,.45)';
        cx.beginPath();
        cx.ellipse(0, 4, 12, 5, 0, 0, 7);
        cx.fill();
        break;
      }
      const rise = e.st === 'rise' ? (0.5 - e.tt) / 0.5 : 1;
      cx.beginPath();
      cx.rect(-20, -40, 40, 46);
      cx.clip();
      cx.translate(0, (1 - rise) * 30);
      cx.fillStyle = col('#b0703a');
      cx.beginPath();
      cx.ellipse(0, 0, 10, 14, 0, 0, 7);
      cx.fill();
      for (let k = 0; k < 4; k++) {
        cx.fillStyle = col(k % 2 ? '#c4844a' : '#9a5a2a');
        cx.fillRect(-9, -8 + k * 5, 18, 2);
      }
      cx.fillStyle = col('#d8945a');
      cx.beginPath();
      cx.arc(0, -14, 9, 0, 7);
      cx.fill();
      cx.fillStyle = '#2a0a0a';
      cx.beginPath();
      cx.ellipse(0, -11, 5, 3 + Math.sin(a * 8), 0, 0, 7);
      cx.fill();
      cx.fillStyle = '#fff';
      cx.beginPath();
      cx.moveTo(-4, -13);
      cx.lineTo(-3, -10);
      cx.lineTo(-2, -13);
      cx.moveTo(4, -13);
      cx.lineTo(3, -10);
      cx.lineTo(2, -13);
      cx.fill();
      cx.fillStyle = '#ffe24a';
      cx.beginPath();
      cx.arc(-4, -18, 1.8, 0, 7);
      cx.arc(4, -18, 1.8, 0, 7);
      cx.fill();
      cx.fillStyle = 'rgba(120,80,30,.45)';
      cx.beginPath();
      cx.ellipse(0, 6, 14, 4, 0, 0, 7);
      cx.fill();
      break;
    }
    case 'hydra': {
      cx.fillStyle = col('#2f6f8a');
      cx.beginPath();
      cx.ellipse(0, 6, 18, 9, 0, 0, 7);
      cx.fill();
      [-14, 0, 14].forEach((hx, i) => {
        const yy = -14 + Math.sin(a * 3 + i) * 3;
        cx.strokeStyle = col('#3f8faa');
        cx.lineWidth = 5;
        cx.beginPath();
        cx.moveTo(hx * 0.5, 2);
        cx.quadraticCurveTo(hx, -4, hx, yy);
        cx.stroke();
        cx.fillStyle = col('#4fafc8');
        cx.beginPath();
        cx.ellipse(hx, yy, 5, 4, 0, 0, 7);
        cx.fill();
        cx.fillStyle = '#ff4a5a';
        cx.fillRect(hx - 3, yy - 2, 1.5, 1.5);
        cx.fillRect(hx + 1.5, yy - 2, 1.5, 1.5);
      });
      cx.fillStyle = 'rgba(200,240,255,.5)';
      cx.beginPath();
      cx.ellipse(0, 13, 22, 3, 0, 0, 7);
      cx.fill();
      break;
    }
    case 'dimmer': {
      const fl = Math.sin(a * 3) * 2;
      cx.translate(0, fl - 6);
      const g = cx.createRadialGradient(0, 0, 2, 0, 0, 18);
      g.addColorStop(0, 'rgba(80,40,120,.6)');
      g.addColorStop(1, 'rgba(80,40,120,0)');
      cx.fillStyle = g;
      cx.beginPath();
      cx.arc(0, 0, 18, 0, 7);
      cx.fill();
      cx.fillStyle = col('#1a1222');
      cx.beginPath();
      cx.moveTo(-10, 10);
      cx.quadraticCurveTo(-12, -6, 0, -14);
      cx.quadraticCurveTo(12, -6, 10, 10);
      for (let k = 0; k < 5; k++)
        cx.lineTo(10 - k * 5, 10 + (k % 2 ? 4 : 0) + Math.sin(a * 6 + k) * 1.5);
      cx.fill();
      cx.fillStyle = col('#e8e0f0');
      cx.beginPath();
      cx.ellipse(0, -5, 5, 6, 0, 0, 7);
      cx.fill();
      cx.fillStyle = '#b06aff';
      cx.beginPath();
      cx.ellipse(-2, -5, 1.3, 2, 0, 0, 7);
      cx.ellipse(2, -5, 1.3, 2, 0, 0, 7);
      cx.fill();
      if (e.shield) {
        cx.strokeStyle = `rgba(176,106,255,${0.5 + Math.sin(a * 8) * 0.3})`;
        cx.lineWidth = 1.5;
        cx.beginPath();
        cx.arc(0, -2, 15, 0, 7);
        cx.stroke();
      }
      break;
    }
  }
  cx.restore();
  if (!e.boss && e.hp < e.max && e.hp > 0) {
    cx.fillStyle = 'rgba(0,0,0,.5)';
    cx.fillRect(e.x - 7, e.y - e.r - 8, 14, 2);
    cx.fillStyle = '#ff5a5a';
    cx.fillRect(e.x - 7, e.y - e.r - 8, (14 * e.hp) / e.max, 2);
  }
}

export function drawShot(s) {
  cx.save();
  cx.translate(s.x, s.y);
  if (s.k === 'arrow' || s.k === 'earrow') {
    cx.rotate(Math.atan2(s.vy, s.vx));
    cx.fillStyle = s.pl ? '#f0e0c0' : '#aab';
    cx.fillRect(-6, -0.7, 10, 1.4);
    cx.fillStyle = s.pl ? '#ff7a4a' : '#556';
    cx.beginPath();
    cx.moveTo(6, 0);
    cx.lineTo(3, -2.5);
    cx.lineTo(3, 2.5);
    cx.fill();
    cx.fillStyle = '#ddd';
    cx.fillRect(-7, -1.8, 2, 3.6);
  } else if (s.k === 'rock') {
    cx.fillStyle = '#8a7a5a';
    cx.beginPath();
    cx.arc(0, 0, 3, 0, 7);
    cx.fill();
  } else {
    const g = cx.createRadialGradient(0, 0, 0, 0, 0, 6);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.4, s.col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = g;
    cx.beginPath();
    cx.arc(0, 0, 6, 0, 7);
    cx.fill();
  }
  cx.restore();
}

export function drawPick(p) {
  const b = Math.sin(p.t * 5) * 1.5;
  cx.save();
  cx.translate(p.x, p.y - 3 + b);
  cx.fillStyle = 'rgba(0,0,0,.25)';
  cx.beginPath();
  cx.ellipse(0, 6 - b, 4, 1.5, 0, 0, 7);
  cx.fill();
  if (p.k === 'spark') {
    cx.rotate(p.t * 2);
    cx.fillStyle = p.v > 1 ? '#7fd0ff' : '#ffd24a';
    cx.beginPath();
    cx.moveTo(0, -5);
    cx.lineTo(3, 0);
    cx.lineTo(0, 5);
    cx.lineTo(-3, 0);
    cx.fill();
    cx.fillStyle = 'rgba(255,255,255,.7)';
    cx.fillRect(-1, -3, 1.5, 2);
  } else if (p.k === 'heart') drawHeart(cx, 0, 0, 0.75, 1);
  else if (p.k === 'bomb') drawItemIcon('bombs', 0.7);
  else if (p.k === 'arrow') {
    cx.rotate(-0.7);
    cx.fillStyle = '#f0e0c0';
    cx.fillRect(-5, -0.7, 9, 1.4);
    cx.fillStyle = '#ff7a4a';
    cx.beginPath();
    cx.moveTo(6, 0);
    cx.lineTo(3, -2.5);
    cx.lineTo(3, 2.5);
    cx.fill();
  } else if (p.k === 'hc') {
    cx.scale(1.4, 1.4);
    drawHeart(cx, 0, 0, 1, 1);
  } else if (p.k === 'flame') {
    cx.scale(1.4, 1.4);
    drawItemIcon('flame', 1);
  }
  cx.restore();
}
