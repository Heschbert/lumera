/** Anzeige: Herzen, Vorräte, Gegenstand, Minikarte und Kartenbildschirm. */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { ED } from '../entities/enemies.js';
import { drawHeart, drawItemIcon } from './hero.js';
import { DPR, bRect, cv, cx, hudL, hudT, view } from './view.js';
import { AS, BO, BU, DG, FL, G, LM, PA, RF, RO, SA, TR, WA, WL } from '../world/tiles.js';

export function drawHUD() {
  if (game.state === 'title' || game.state === 'end') return;
  const u = DPR * Math.max(1, Math.min(1.4, innerHeight / 390));
  const pad = 14 * u;
  cx.save();
  const left = pad + hudL * DPR;
  cx.translate(left, pad + hudT * DPR);
  cx.fillStyle = 'rgba(12,14,26,.55)';
  cx.beginPath();
  cx.roundRect(-8 * u, -6 * u, Math.max(150, (game.S.max / 2) * 17 + 20) * u, 58 * u, 12 * u);
  cx.fill();
  for (let i = 0; i < game.S.max / 2; i++) {
    const f = Math.max(0, Math.min(1, (game.S.hp - i * 2) / 2));
    drawHeart(cx, (8 + i * 17) * u, 10 * u, 1.45 * u, f >= 1 ? 1 : f > 0 ? 0.5 : 0);
  }
  cx.font = `800 ${13 * u}px Nunito`;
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
  if (game.world && game.world.id !== 'over') {
    item('key', String(game.S.keys[game.world.id] || 0));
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
  cx.restore();
  // selected item
  {
    const r = bRect;
    if (r) {
      cx.save();
      cx.translate(r.x * DPR, (r.y - 14) * DPR);
      cx.fillStyle = 'rgba(12,14,26,.6)';
      cx.beginPath();
      cx.arc(0, 0, 13 * DPR, 0, 7);
      cx.fill();
      if (game.S.items.bombs || game.S.items.bow) {
        drawItemIcon(game.S.sel, 1.1 * DPR);
      }
      cx.restore();
    }
  }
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
  if (game.boss) {
    const w = Math.min(cv.width * 0.5, 420 * u),
      bx = cv.width / 2 - w / 2,
      by = cv.height - 30 * u;
    cx.fillStyle = 'rgba(0,0,0,.6)';
    cx.beginPath();
    cx.roundRect(bx - 4 * u, by - 18 * u, w + 8 * u, 30 * u, 8 * u);
    cx.fill();
    cx.font = `700 ${11 * u}px "Pixelify Sans"`;
    cx.textAlign = 'center';
    cx.fillStyle = '#ffd77a';
    cx.fillText(ED[game.boss.t].name, cv.width / 2, by - 8 * u);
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

function buildMini() {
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
  };
  for (let i = 0; i < game.over.w * game.over.h; i++) {
    const c = C[game.over.t[i]] || C[game.over.g[i]] || [100, 170, 80];
    im.data.set([c[0], c[1], c[2], 255], i * 4);
  }
  g.putImageData(im, 0, 0);
}

export function drawMap() {
  cx.fillStyle = 'rgba(5,6,14,.85)';
  cx.fillRect(0, 0, cv.width, cv.height);
  const u = DPR;
  cx.textAlign = 'center';
  cx.font = `700 ${20 * u}px "Pixelify Sans"`;
  cx.fillStyle = '#ffe9a8';
  if (game.world.id === 'over') {
    if (!game.miniC) buildMini();
    cx.fillText('Karte von Lumera', cv.width / 2, 30 * u);
    const s = Math.min((cv.width - 60 * u) / game.over.w, (cv.height - 80 * u) / game.over.h),
      mx = cv.width / 2 - (game.over.w * s) / 2,
      my = 46 * u;
    cx.imageSmoothingEnabled = false;
    cx.drawImage(game.miniC, mx, my, game.over.w * s, game.over.h * s);
    cx.imageSmoothingEnabled = true;
    for (let y = 0; y < Math.ceil(game.over.h / 8); y++)
      for (let x = 0; x < Math.ceil(game.over.w / 8); x++) {
        if (!game.S.visited['o:' + x + ',' + y]) {
          cx.fillStyle = 'rgba(10,12,24,.88)';
          cx.fillRect(mx + x * 8 * s, my + y * 8 * s, 8 * s + 1, 8 * s + 1);
        }
      }
    const mk = (tx, ty, c, label) => {
      cx.fillStyle = c;
      cx.beginPath();
      cx.arc(mx + tx * s, my + ty * s, 5 * u, 0, 7);
      cx.fill();
      cx.strokeStyle = '#000';
      cx.lineWidth = 1.5 * u;
      cx.stroke();
      cx.font = `700 ${10 * u}px Nunito`;
      cx.fillStyle = '#fff';
      cx.fillText(label, mx + tx * s, my + ty * s - 9 * u);
    };
    game.over.ent.forEach((e) =>
      mk(
        e.x + 0.5,
        e.y,
        game.S.done[e.d] ? '#ffd24a' : '#ff5a5a',
        { moss: 'Moostempel', dune: 'Dünengewölbe', tide: 'Gezeitenschrein', ash: 'Aschenturm' }[
          e.d
        ],
      ),
    );
    mk(31.5, 58, '#bfe6ff', 'Leuchtturm');
    mk(50, 62, '#fff', 'Dorf');
    cx.fillStyle = '#2bd3c5';
    cx.beginPath();
    cx.arc(
      mx + (game.P.x / TS) * s,
      my + (game.P.y / TS) * s,
      (4 + Math.sin(game.tm * 6)) * u,
      0,
      7,
    );
    cx.fill();
  } else {
    const d = game.world.def;
    cx.fillText(game.world.pal.name, cv.width / 2, 30 * u);
    const s = Math.min(60 * u, (cv.height - 110 * u) / d.gh),
      mx = cv.width / 2 - (d.gw * s) / 2,
      my = 50 * u;
    for (const k in d.rooms) {
      const [x, y] = k.split(',').map(Number);
      const v = game.S.visited[game.world.id + ':' + k];
      cx.fillStyle = v
        ? game.room && game.room.k === k
          ? '#2bd3c5'
          : '#5a6a8a'
        : 'rgba(255,255,255,.08)';
      cx.fillRect(mx + x * s + 3, my + y * s + 3, s - 6, s - 6);
      if (d.rooms[k].boss) {
        cx.fillStyle = '#ff5a5a';
        cx.beginPath();
        cx.arc(mx + x * s + s / 2, my + y * s + s / 2, 6 * u, 0, 7);
        cx.fill();
      }
    }
    cx.font = `700 ${13 * u}px Nunito`;
    cx.fillStyle = '#fff';
    cx.fillText(
      'Schlüssel: ' + (game.S.keys[game.world.id] || 0),
      cv.width / 2,
      my + d.gh * s + 24 * u,
    );
  }
  cx.font = `600 ${12 * u}px Nunito`;
  cx.fillStyle = '#9aa6c4';
  cx.fillText(
    'Tippe auf „Karte“ zum Schließen · Spielzeit ' +
      fmtTime(game.S.time) +
      ' · Flammen ' +
      game.S.flames +
      '/3 · ' +
      Math.round(view.fps) +
      ' FPS',
    cv.width / 2,
    cv.height - 14 * u,
  );
}

export function fmtTime(t) {
  const m = Math.floor(t / 60),
    h = Math.floor(m / 60);
  return (h ? h + 'h ' : '') + (m % 60) + 'min';
}
