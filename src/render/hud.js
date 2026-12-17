/** Anzeige: Herzen, Vorräte, Flammen, Bossleiste; Kartenbild für ui/mapview.js. */
import { game } from '../core/state.js';
import { ED } from '../entities/enemies.js';
import { drawItemIcon } from './hero.js';
import { xpNext } from '../game/progress.js';
import { TS } from '../core/config.js';
import { settings } from '../core/settings.js';
import { goalSpotCached } from '../game/goal.js';
import { dlg } from '../ui/dialog.js';
import { DPR, SC, cv, cx, hudL, hudR, hudT } from './view.js';
import { drawSprite } from './sprites.js';
import {
  AS,
  BEA,
  PALI,
  MAR,
  PLK,
  RL,
  RD,
  MN,
  MT,
  BO,
  BU,
  CL,
  DG,
  DRY,
  FL,
  G,
  ICE,
  LM,
  MU,
  PA,
  PI,
  PIT,
  REED,
  RF,
  RK,
  RO,
  RU,
  SA,
  SN,
  TR,
  VOR,
  WA,
  WL,
} from '../world/tiles.js';

/** Namen der Orte für die Karte. */
export const PLACE = {
  moss: 'Moostempel',
  dune: 'Dünengewölbe',
  tide: 'Gezeitenschrein',
  ash: 'Aschenturm',
  frost: 'Frostfeste',
  bog: 'Moorgrund',
  ruin: 'Ruinenhalle',
  sky: 'Himmelsstiege',
  mammoth: 'Bärenhöhle',
  labyr: 'Tempelberg',
  nebel: 'Nebelgrotte',
  mine: 'Zeche',
  plant: 'Kraftwerk',
  tv: 'Fernsehturm',
  reactor: 'Sternenreaktor',
};

/**
 * Lebenskugel mit Zahl, Stufe und Erfahrungsbalken oben links. Die Kugel leert
 * sich von oben nach unten; unter einem Viertel pulsiert sie.
 */
function drawLifeOrb(u) {
  const S = game.S,
    r = 12 * u,
    ox = 6 * u,
    oy = 12 * u;
  const f = Math.max(0, Math.min(1, S.hp / S.max));
  const low = f < 0.25 ? 0.5 + Math.sin(game.tm * 8) * 0.5 : 0;
  cx.save();
  cx.fillStyle = '#2a0c10';
  cx.beginPath();
  cx.arc(ox, oy, r, 0, 7);
  cx.fill();
  cx.clip();
  const g = cx.createLinearGradient(0, oy - r, 0, oy + r);
  g.addColorStop(0, low ? '#ff6a6a' : '#ff4a4a');
  g.addColorStop(1, '#8a0c18');
  cx.fillStyle = g;
  cx.fillRect(ox - r, oy + r - 2 * r * f, 2 * r, 2 * r * f);
  cx.fillStyle = 'rgba(255,255,255,.35)';
  cx.beginPath();
  cx.ellipse(ox - 4 * u, oy - 5 * u, 4 * u, 2.5 * u, -0.5, 0, 7);
  cx.fill();
  cx.restore();
  const lv = game.lvUpAt !== undefined && game.tm - game.lvUpAt < 2.5;
  cx.strokeStyle = lv ? '#ffe680' : low ? `rgba(255,90,90,${0.5 + low * 0.5})` : '#c8a050';
  cx.lineWidth = (lv ? 2.5 : 1.5) * u;
  cx.beginPath();
  cx.arc(ox, oy, r, 0, 7);
  cx.stroke();
  cx.textBaseline = 'middle';
  cx.textAlign = 'left';
  cx.font = `700 ${13 * u}px "Pixelify Sans"`;
  cx.fillStyle = '#fff';
  const life = `${Math.ceil(S.hp)} / ${S.max}`;
  cx.fillText(life, 24 * u, 7 * u);
  cx.font = `700 ${10 * u}px "Pixelify Sans"`;
  cx.fillStyle = lv ? '#ffe680' : '#bfe6ff';
  cx.fillText(`Stufe ${S.lv}` + (S.pts ? `  +${S.pts}` : ''), 100 * u, 7 * u);
  // Erfahrungsbalken
  const xf = S.lv >= 50 ? 1 : Math.min(1, S.xp / xpNext(S.lv));
  cx.fillStyle = 'rgba(255,255,255,.15)';
  cx.fillRect(24 * u, 17 * u, 136 * u, 4 * u);
  cx.fillStyle = '#5ab4ff';
  cx.fillRect(24 * u, 17 * u, 136 * u * xf, 4 * u);
}

export function drawHUD() {
  if (game.state === 'title' || game.state === 'end') return;
  const u = DPR * Math.max(1, Math.min(1.4, innerHeight / 390));
  const pad = 14 * u;
  cx.save();
  const left = pad + hudL * DPR;
  cx.translate(left, pad + hudT * DPR);
  cx.fillStyle = 'rgba(12,14,26,.55)';
  cx.beginPath();
  cx.roundRect(-8 * u, -6 * u, 176 * u, 58 * u, 12 * u);
  cx.fill();
  drawLifeOrb(u);
  cx.font = `700 ${13 * u}px "Pixelify Sans"`;
  cx.textBaseline = 'middle';
  cx.textAlign = 'left';
  let x = 2 * u;
  const row = 34 * u;
  const item = (icon, txt) => {
    cx.save();
    cx.translate(x + 6 * u, row);
    drawItemIcon(icon, 0.95 * u);
    cx.restore();
    cx.fillStyle = '#fff';
    cx.fillText(txt, x + 15 * u, row + 1 * u);
    x += (25 + txt.length * 8) * u;
  };
  cx.save();
  cx.translate(x + 6 * u, row);
  cx.fillStyle = '#ffd24a';
  cx.beginPath();
  cx.moveTo(0, -6 * u);
  cx.lineTo(4 * u, 0);
  cx.lineTo(0, 6 * u);
  cx.lineTo(-4 * u, 0);
  cx.fill();
  cx.restore();
  cx.fillStyle = '#fff';
  cx.fillText(game.S.sparks, x + 15 * u, row + 1 * u);
  x += (25 + String(game.S.sparks).length * 8) * u;
  if (game.S.items.bombs) item('bombs', String(game.S.bombs));
  if (game.S.items.bow) item('bow', String(game.S.arrows));
  if (game.world && game.world.def) {
    item('key', String(game.S.keys[game.world.id] || 0));
    if (game.S.bkeys[game.world.id]) item('bkey', '');
  }
  cx.restore();
  // flames top center
  cx.save();
  cx.translate(cv.width / 2, pad + 10 * u);
  const fc = ['#9fd86a', '#ffcf6a', '#7fe0ff'],
    ids = ['moss', 'dune', 'tide'];
  for (let i = 0; i < 3; i++) {
    cx.save();
    cx.translate((i - 1) * 24 * u, 0);
    if (game.S.done[ids[i]]) {
      cx.scale(u, u);
      drawItemIconColor(fc[i]);
    } else {
      cx.fillStyle = 'rgba(255,255,255,.18)';
      cx.beginPath();
      cx.arc(0, 0, 6 * u, 0, 7);
      cx.fill();
    }
    cx.restore();
  }
  // Linsen (Kapitel 2)
  if (game.S.flags.sealSeen || game.S.lenses > 0) {
    for (let i = 0; i < 4; i++) {
      cx.save();
      cx.translate((i - 1.5) * 16 * u, 16 * u);
      cx.scale(u, u);
      if (i < game.S.lenses) drawSprite('icon_lens', 0, 0);
      else {
        cx.fillStyle = 'rgba(255,255,255,.15)';
        cx.beginPath();
        cx.arc(0, 0, 3.5, 0, 7);
        cx.fill();
      }
      cx.restore();
    }
  }
  cx.restore();
  if (game.banner) {
    const a = Math.min(1, game.banner.life * 2, (2.6 - game.banner.life) * 3);
    cx.globalAlpha = a;
    cx.font = `700 ${30 * u}px "Pixelify Sans"`;
    cx.textAlign = 'center';
    cx.fillStyle = 'rgba(0,0,0,.5)';
    cx.fillText(game.banner.t, cv.width / 2 + 2 * u, cv.height * 0.28 + 2 * u);
    cx.fillStyle = '#ffe9a8';
    cx.fillText(game.banner.t, cv.width / 2, cv.height * 0.28);
    cx.globalAlpha = 1;
  }
  drawGoalArrow(u);
  if (game.boss) {
    // zwischen linkem Rand und den Aktionstasten rechts (B-Taste ~190 px)
    const left = (hudL + 24) * DPR,
      right = cv.width - (hudR + 200) * DPR,
      mid = (left + right) / 2,
      w = Math.min(right - left, 420 * u),
      bx = mid - w / 2,
      by = cv.height - 30 * u;
    cx.fillStyle = 'rgba(0,0,0,.6)';
    cx.beginPath();
    cx.roundRect(bx - 4 * u, by - 18 * u, w + 8 * u, 30 * u, 8 * u);
    cx.fill();
    cx.font = `700 ${11 * u}px "Pixelify Sans"`;
    cx.textAlign = 'center';
    cx.fillStyle = '#ffd77a';
    cx.fillText(ED[game.boss.t].name, mid, by - 8 * u);
    cx.fillStyle = '#3a1a22';
    cx.fillRect(bx, by, w, 7 * u);
    cx.fillStyle = '#ff4a5c';
    cx.fillRect(bx, by, (w * Math.max(0, game.boss.hp)) / game.boss.max, 7 * u);
  }
}

function drawItemIconColor(c) {
  cx.fillStyle = c;
  cx.beginPath();
  cx.moveTo(0, -8);
  cx.quadraticCurveTo(6, 0, 0, 6);
  cx.quadraticCurveTo(-6, 0, 0, -8);
  cx.fill();
  cx.fillStyle = '#fff6c8';
  cx.beginPath();
  cx.moveTo(0, -3);
  cx.quadraticCurveTo(2.5, 1, 0, 3.5);
  cx.quadraticCurveTo(-2.5, 1, 0, -3);
  cx.fill();
}

function star5(x, y, r) {
  cx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5,
      rr = i % 2 ? r * 0.45 : r;
    cx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  cx.closePath();
  cx.fill();
  cx.stroke();
}

/**
 * Richtungspfeil zum Ziel der Hauptgeschichte (nur Oberwelt). Liegt das Ziel
 * außerhalb des Bildes, zeigt ein Pfeil am Rand in seine Richtung; ist es im
 * Bild, schwebt ein kleiner Stern darüber.
 */
/** Geglätteter Zustand des Richtungspfeils (Winkel, Sichtbarkeit, letzter Zeitpunkt). */
const arrow = { ang: null, a: 0, star: 0, tm: 0 };

/**
 * Ruhiger Richtungspfeil: Liegt das Ziel außerhalb des Bildes, wandert ein
 * kleiner Pfeil auf einer Ellipse am Bildrand entlang und zeigt dorthin. Ist das Ziel im Bild,
 * steht dort ein stiller Stern. Alles blendet weich ein und aus.
 */
function drawGoalArrow(u) {
  const dt = Math.min(0.1, Math.max(0, game.tm - arrow.tm));
  arrow.tm = game.tm;
  const on = settings.goal && settings.arrow && game.state === 'play' && !dlg && game.world.ow;
  const g = on ? goalSpotCached() : null;
  let wantArrow = 0,
    wantStar = 0,
    gx = 0,
    gy = 0,
    px = 0,
    py = 0,
    target = arrow.ang;
  if (g) {
    gx = (g.x * TS - game.cam.x) * SC;
    gy = (g.y * TS - game.cam.y) * SC;
    px = (game.P.x - game.cam.x) * SC;
    py = (game.P.y - 4 - game.cam.y) * SC;
    const m = 40 * u,
      inView = gx > m && gx < cv.width - m && gy > m && gy < cv.height - m;
    const far = Math.hypot(gx - px, gy - py) > 70 * u;
    wantStar = inView ? 1 : 0;
    wantArrow = far && !inView ? 1 : 0;
    target = Math.atan2(gy - py, gx - px);
  }
  // weich ein- und ausblenden
  const k = Math.min(1, dt * 4);
  arrow.a += (wantArrow - arrow.a) * k;
  arrow.star += (wantStar - arrow.star) * k;
  if (target !== null) {
    if (arrow.ang === null) arrow.ang = target;
    // kürzester Drehweg, stark gedämpft
    let d = target - arrow.ang;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    arrow.ang += d * Math.min(1, dt * 3);
  }
  if (!g || (arrow.a < 0.02 && arrow.star < 0.02)) return;
  cx.save();
  cx.lineWidth = 1.5 * u;
  cx.strokeStyle = 'rgba(40,24,0,.8)';
  if (arrow.star > 0.02) {
    cx.globalAlpha = arrow.star * 0.9;
    cx.fillStyle = '#ffd77a';
    star5(gx, gy - 20 * u, 6 * u);
  }
  if (arrow.a > 0.02) {
    // Auf einer Ellipse am Bildrand: so bleiben die Ecken (Lebensanzeige,
    // Knöpfe) frei, und der Pfeil wandert ruhig mit der Richtung mit.
    const c = Math.cos(arrow.ang),
      s = Math.sin(arrow.ang);
    const rx = cv.width / 2 - 40 * u,
      ry = cv.height / 2 - 46 * u;
    // Goldener Pfeil ohne Scheibe, pulsiert leicht und zeigt nach außen
    const pulse = 1.4 + Math.sin(game.tm * 4) * 0.1;
    cx.globalAlpha = arrow.a * 0.92;
    cx.translate(cv.width / 2 + c * rx, cv.height / 2 + s * ry);
    cx.rotate(arrow.ang);
    cx.scale(pulse * u, pulse * u);
    cx.shadowColor = 'rgba(255,200,90,.6)';
    cx.shadowBlur = 8 * u;
    cx.beginPath();
    cx.moveTo(14, 0);
    cx.lineTo(-6, -11);
    cx.lineTo(-1, 0);
    cx.lineTo(-6, 11);
    cx.closePath();
    const gr = cx.createLinearGradient(-6, -11, 14, 0);
    gr.addColorStop(0, '#fff2c0');
    gr.addColorStop(1, '#f0b23a');
    cx.fillStyle = gr;
    cx.fill();
    cx.shadowBlur = 0;
    cx.lineWidth = 1.6;
    cx.lineJoin = 'round';
    cx.strokeStyle = 'rgba(50,28,0,.9)';
    cx.stroke();
  }
  cx.restore();
}

export function buildMini() {
  game.miniC = document.createElement('canvas');
  game.miniC.width = game.over.w;
  game.miniC.height = game.over.h;
  const g = game.miniC.getContext('2d'),
    im = g.createImageData(game.over.w, game.over.h);
  const C = {
    [G]: [102, 179, 81],
    [DG]: [75, 145, 66],
    [FL]: [110, 185, 90],
    [PA]: [217, 188, 128],
    [SA]: [236, 211, 148],
    [TR]: [38, 110, 52],
    [WA]: [47, 134, 201],
    [RO]: [120, 116, 130],
    [AS]: [110, 104, 116],
    [LM]: [150, 140, 120],
    [BO]: [140, 120, 100],
    [BU]: [60, 140, 60],
    [RF]: [185, 71, 58],
    [WL]: [236, 223, 194],
    [SN]: [236, 242, 250],
    [PI]: [47, 106, 82],
    [ICE]: [190, 228, 245],
    [CL]: [240, 236, 255],
    [MU]: [90, 104, 58],
    [RU]: [138, 130, 116],
    [PIT]: [12, 10, 18],
    [RK]: [74, 79, 96],
    [DRY]: [170, 130, 80],
    [REED]: [106, 138, 58],
    [BEA]: [127, 224, 255],
    [VOR]: [120, 60, 220],
    [PALI]: [140, 100, 60],
    [MAR]: [226, 220, 205],
    [PLK]: [168, 112, 62],
    [RL]: [110, 100, 92],
    [RD]: [70, 72, 80],
    [MN]: [160, 158, 168],
    [MT]: [120, 130, 150],
  };
  for (let i = 0; i < game.over.w * game.over.h; i++) {
    const c = C[game.over.t[i]] || C[game.over.g[i]] || [100, 170, 80];
    im.data.set([c[0], c[1], c[2], 255], i * 4);
  }
  g.putImageData(im, 0, 0);
}

export function fmtTime(t) {
  const m = Math.floor(t / 60),
    h = Math.floor(m / 60);
  return (h ? h + 'h ' : '') + (m % 60) + 'min';
}
