/** Zeichnen des Helden, seiner Klinge und der Gegenstands-Symbole. */
import { worn } from '../game/prizes.js';
import { stat } from '../game/progress.js';
import { game } from '../core/state.js';
import { drawSprite, facingSprite, hasSprite } from './sprites.js';
import { cx, view } from './view.js';
import { deathFall } from './death.js';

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

/** Schwert in der Scheide auf dem Rücken (hinter dem Helden). */
function drawSheathedSword(d) {
  cx.save();
  cx.translate(d === 2 ? 3 : d === 3 ? -3 : 4, -4);
  cx.rotate(d === 1 ? -0.5 : 0.5);
  cx.fillStyle = '#1a1224';
  cx.fillRect(-1.5, -9.5, 3, 11);
  cx.fillStyle = '#7a4a24';
  cx.fillRect(-1, -9, 2, 4);
  cx.fillStyle = '#e8c66a';
  cx.fillRect(-2.5, -5.5, 5, 1.4);
  cx.fillStyle = '#5a3a24';
  cx.fillRect(-1, -4, 2, 5);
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
  // gefallen: Lio sackt zur Seite weg
  const fall = deathFall();
  if (fall > 0) {
    cx.translate(0, fall * 4);
    cx.rotate(fall * (p.dir === 3 ? -1.45 : 1.45));
  }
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
  const d = p.dir;
  if (p.swim) {
    cx.beginPath();
    cx.rect(-10, -20, 20, 23);
    cx.clip();
  }
  cx.translate(0, -Math.round(bob));
  if (!atkOn && game.S.items.sword && d !== 1) drawSheathedSword(d);
  const phase = p.moving ? Math.floor(p.anim * 7) : null;
  const spr = facingSprite('hero', d, phase);
  // Preis aus der BEIZ geht vor, sonst die Kleidung der Zeit
  const wear = worn('lio'),
    era = wear || (game.over && game.over.id !== 'over' ? game.over.id : ''),
    look = PRIZE_LOOK[era] || ERA_LOOK[era] || null;
  drawSprite(spr.name, 0, 8, { flip: spr.flip, swap: look, swapKey: look && era });
  if (d !== 1 && game.S.flags.glassesOn) {
    // Bricks Sonnenbrille: schwarze Gläser mit einem Lichtpunkt
    cx.fillStyle = '#0a0a10';
    if (d === 0) cx.fillRect(-3, -5, 6, 2);
    else cx.fillRect(spr.flip ? -5 : 2, -6, 3, 2);
    cx.fillStyle = 'rgba(255,255,255,.7)';
    cx.fillRect(d === 0 ? -3 : spr.flip ? -5 : 4, d === 0 ? -5 : -6, 1, 1);
  }
  if (!atkOn && game.S.items.sword && d === 1) drawSheathedSword(d);
  if (game.S.talents.ward && !(p.ward > 0) && !view.OUTL) {
    // Schutzlicht bereit: dünner Lichtkranz
    cx.strokeStyle = `rgba(190,230,255,${0.4 + Math.sin(game.tm * 3) * 0.15})`;
    cx.lineWidth = 1;
    cx.beginPath();
    cx.ellipse(0, -1, 11, 12, 0, game.tm, game.tm + 5);
    cx.stroke();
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
  if (p.charge > 0.1)
    drawBlade(p.ang, 12 + Math.min(1, p.charge / stat.spinCharge()) * 2, p.x, p.y - 2);
  if (p.charge > 0.1 && !view.OUTL) {
    const rdy = p.charge >= stat.spinCharge(),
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

/** Kleidung aus der BEIZ-Vitrine (#119). */
export const PRIZE_LOOK = {
  neon: {
    t: '#ff4ad0',
    T: '#a82a90',
    u: '#4ae0ff',
    o: '#e8ff4a',
    O: '#a8c02a',
    p: '#2a2440',
    f: '#f0f0f0',
  },
  trikot: {
    t: '#2a5ae0',
    T: '#1a3a9a',
    u: '#ffffff',
    o: '#ffffff',
    O: '#c8d4e8',
    p: '#f0f4fa',
    f: '#1a2a5a',
  },
  gold: {
    t: '#ffd24a',
    T: '#c08a1a',
    u: '#fff4c0',
    o: '#fffbe0',
    O: '#e0c060',
    p: '#e0a82a',
    f: '#5a3a10',
  },
};

/** Lios Kleidung je Epoche (Farbtausch des Helden-Sprites). */
const ERA_LOOK = {
  // Steinzeit: Fellumhang, Knochenkette statt Schal, Lederhose
  stone: {
    t: '#a8743e',
    T: '#6a4426',
    u: '#d8a868',
    o: '#efe6cf',
    O: '#b8ad94',
    p: '#5a3a22',
    f: '#3a2414',
  },
  // Antike: weiße Toga mit rotem Saum, goldener Gürtel, Sandalen
  anti: {
    t: '#f2efe6',
    T: '#c8c0ac',
    u: '#ffffff',
    o: '#c8402a',
    O: '#8a2418',
    b: '#d8a040',
    y: '#fff0a0',
    p: '#dca07c',
    f: '#8a5a2a',
  },
  // Seefahrt: blauer Seemannsrock, weißes Halstuch, Stulpenstiefel
  sea: {
    t: '#2a4a8a',
    T: '#1a2a5a',
    u: '#4a7ac0',
    o: '#f4f1e8',
    O: '#c8c0ac',
    b: '#5a3a1a',
    y: '#e0b050',
    p: '#e8e0cc',
    f: '#2a1a10',
  },
  // Industrie: braune Weste, rotes Halstuch, graue Hose, Schnürstiefel
  steam: {
    t: '#6a4a2a',
    T: '#4a3018',
    u: '#e8e0cc',
    o: '#c8302a',
    O: '#8a1a14',
    b: '#3a2a1a',
    y: '#c8963a',
    p: '#6a6a74',
    f: '#2a1a10',
  },
  // Zwanziger: Tweedjacke, gestreifte Krawatte, Knickerbocker
  elec: {
    t: '#8a7a5a',
    T: '#5a4e38',
    u: '#f4f1e8',
    o: '#2a4a8a',
    O: '#1a2a5a',
    b: '#3a2a1a',
    y: '#e0b050',
    p: '#6a5a44',
    f: '#1a1010',
  },
  // Moderne: Kapuzenpulli, Jeans, Turnschuhe
  city: {
    t: '#3a8a6a',
    T: '#2a6a4e',
    u: '#e8f0e8',
    o: '#f4f1e8',
    O: '#c8c0ac',
    b: '#3a3a44',
    y: '#e05a8a',
    p: '#3a5a8a',
    f: '#f4f4f4',
  },
  // Zukunft: weißer Raumanzug mit cyanfarbenen Streifen
  space: {
    t: '#e8ecf4',
    T: '#b8c0d0',
    u: '#ffffff',
    o: '#40e0ff',
    O: '#1a80a0',
    b: '#5a6478',
    y: '#40e0ff',
    p: '#d8dce8',
    f: '#5a6478',
  },
};

export function drawItemIcon(it, s) {
  if (hasSprite('icon_' + it)) {
    cx.save();
    cx.scale(s, s);
    drawSprite('icon_' + it, 0, 0);
    cx.restore();
    return;
  }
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
  // Das Amulett wird mit jeder geretteten Flamme heller (Story S4, die Flammenfalle)
  const S = game.S,
    n =
      S.flags.amulet && !(S.flags.amu_taken && game.world.id === 'reactor')
        ? Object.keys(S.done).length
        : 0;
  if (n && !p.swim && p.dir !== 1) {
    const r = 3 + Math.min(10, n) * 0.9 + Math.sin(game.tm * 2.2) * 0.8,
      g = cx.createRadialGradient(p.x, p.y - 1, 0, p.x, p.y - 1, r);
    g.addColorStop(0, `rgba(255,226,150,${0.3 + Math.min(10, n) * 0.05})`);
    g.addColorStop(1, 'rgba(255,190,90,0)');
    cx.fillStyle = g;
    cx.fillRect(p.x - r, p.y - 1 - r, r * 2, r * 2);
  }
  if (p.charge <= 0.1) return;
  const rdy = p.charge >= stat.spinCharge(),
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
