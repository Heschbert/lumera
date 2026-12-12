/** Prozedurale Kachel-Grafik (Boden, Objekte, Wahrzeichen). */
import { TS } from '../core/config.js';
import { hash } from '../core/rng.js';
import {
  AS,
  BO,
  BU,
  CA,
  CR,
  DE,
  DG,
  DOOR,
  DW,
  EN,
  EX,
  EY,
  EYD,
  FL,
  FO,
  G,
  GT,
  LK,
  LM,
  PA,
  RF,
  RO,
  SA,
  SG,
  ST,
  TO,
  TR,
  WA,
  WIN,
  WL,
} from '../world/tiles.js';

function shade(g, x, y, w, h, c) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}

export function drawGround(w, g, gid, x, y) {
  const px = x * TS,
    py = y * TS,
    h = hash(x, y),
    h2 = hash(y + 7, x + 3);
  if (gid === FO) {
    const p = w.pal;
    shade(g, px, py, TS, TS, (x + y) % 2 ? p.f1 : p.f2);
    g.fillStyle = 'rgba(0,0,0,.18)';
    g.fillRect(px, py + 15, 16, 1);
    g.fillRect(px + 15, py, 1, 16);
    g.fillStyle = 'rgba(255,255,255,.06)';
    g.fillRect(px, py, 16, 1);
    if (h < 0.15) {
      g.fillStyle = 'rgba(0,0,0,.15)';
      g.fillRect(px + 4 + h * 40, py + 6, 3, 1);
    }
    if (w.def && w.def.pal === 'moss' && h2 < 0.25) {
      g.fillStyle = 'rgba(140,200,90,.35)';
      g.beginPath();
      g.arc(px + h * 16, py + h2 * 60, 2.5, 0, 7);
      g.fill();
    }
    return;
  }
  if (gid === WA) {
    const gr = g.createLinearGradient(px, py, px + 8, py + 16);
    gr.addColorStop(0, '#22b4ee');
    gr.addColorStop(1, '#1488d4');
    g.fillStyle = gr;
    g.fillRect(px, py, TS, TS);
    g.strokeStyle = 'rgba(140,235,255,.35)';
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(px + h * 6, py + 4 + h2 * 4);
    g.quadraticCurveTo(px + 8, py + 1 + h2 * 6, px + 14, py + 6 + h * 4);
    g.moveTo(px + 2, py + 12);
    g.quadraticCurveTo(px + 7, py + 9 + h * 3, px + 12 + h2 * 3, py + 13);
    g.stroke();
    g.lineWidth = 1;
    const isW = (a, b) => {
      if (a < 0 || b < 0 || a >= w.w || b >= w.h) return true;
      return w.t[b * w.w + a] === WA;
    };
    g.fillStyle = 'rgba(0,60,110,.28)';
    if (!isW(x, y - 1)) g.fillRect(px, py, 16, 5);
    g.fillStyle = 'rgba(235,252,255,.85)';
    if (!isW(x, y - 1)) g.fillRect(px, py, 16, 2);
    if (!isW(x - 1, y)) g.fillRect(px, py, 2, 16);
    if (!isW(x + 1, y)) g.fillRect(px + 14, py, 2, 16);
    if (!isW(x, y + 1)) {
      g.fillStyle = 'rgba(0,30,60,.25)';
      g.fillRect(px, py + 14, 16, 2);
    }
    if (!w.pal && h < 0.07) {
      g.fillStyle = '#4f9a43';
      g.beginPath();
      g.ellipse(px + 8, py + 8, 4, 3, 0, 0, 7);
      g.fill();
      g.fillStyle = '#f6c3dc';
      g.beginPath();
      g.arc(px + 9, py + 7, 1.4, 0, 7);
      g.fill();
    }
    return;
  }
  const base = {
    [G]: ['#5ccf4c', '#55c646'],
    [DG]: ['#3fb04c', '#3aa747'],
    [FL]: ['#62d34f', '#5bcb4a'],
    [PA]: ['#f2cc86', '#eac37c'],
    [SA]: ['#ffe199', '#f9d78c'],
    [AS]: ['#7c7090', '#746887'],
  }[gid] || ['#5ccf4c', '#55c646'];
  const m = (Math.sin(x * 0.3) + Math.cos(y * 0.27)) * 0.5;
  shade(g, px, py, TS, TS, h < 0.5 ? base[0] : base[1]);
  g.fillStyle =
    m > 0.55
      ? 'rgba(255,248,170,.16)'
      : m > 0
        ? 'rgba(255,250,200,.06)'
        : m < -0.6
          ? 'rgba(0,50,70,.12)'
          : 'rgba(0,40,30,.05)';
  g.fillRect(px, py, TS, TS);
  if (gid === G || gid === DG || gid === FL) {
    for (let k = 0; k < 4; k++) {
      const a = hash(x * 3 + k, y * 5),
        b = hash(y * 3 + k, x * 7);
      g.fillStyle = k % 2 ? 'rgba(20,90,30,.45)' : 'rgba(210,255,150,.5)';
      g.fillRect(px + a * 14, py + b * 13, 1, 3);
    }
    if (hash(x * 3 + 1, y * 7 + 2) < 0.42) {
      const bx = px + 3 + ((hash(x * 3 + 1, y * 7 + 2) * 20) % 10),
        by = py + 8 + hash(y, x * 5) * 6,
        bd = (hash(x, y * 9) - 0.5) * 2;
      for (let pass = 0; pass < 2; pass++) {
        g.beginPath();
        for (let k = -1; k <= 1; k++) {
          const ox = bx + k * 2.2,
            hh = pass ? 4.5 : 5.5;
          g.moveTo(ox, by);
          g.quadraticCurveTo(ox + bd * 0.4 + k, by - hh * 0.6, ox + bd + k * 1.5, by - hh);
        }
        g.lineWidth = pass ? 1 : 1.4;
        g.strokeStyle = pass ? 'rgba(170,230,120,.75)' : 'rgba(35,95,35,.65)';
        g.stroke();
      }
      g.lineWidth = 1;
    }
    if (gid === FL) {
      const cols = ['#fff4f0', '#ffd34d', '#ff7aa8', '#9fd3ff'];
      for (let k = 0; k < 3; k++) {
        const a = hash(x + k * 9, y),
          b = hash(y + k * 5, x);
        g.fillStyle = cols[(k + Math.floor(h * 4)) % 4];
        g.beginPath();
        g.arc(px + 2 + a * 12, py + 2 + b * 12, 1.4, 0, 7);
        g.fill();
      }
    }
  }
  if (gid === PA) {
    for (let k = 0; k < 3; k++) {
      const a = hash(x + k, y * 2),
        b = hash(y + k, x * 2);
      g.fillStyle = 'rgba(150,100,50,.4)';
      g.beginPath();
      g.arc(px + a * 16, py + b * 16, 1, 0, 7);
      g.fill();
    }
    const gt = (a, b) => {
      if (a < 0 || b < 0 || a >= w.w || b >= w.h) return false;
      const q = w.g[b * w.w + a];
      return (q === G || q === DG || q === FL) && w.t[b * w.w + a] !== PA;
    };
    const gc = h < 0.5 ? '#5ccf4c' : '#55c646';
    const lip = (x0, y0, hz) => {
      g.fillStyle = 'rgba(120,80,30,.18)';
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        g.arc(
          hz ? x0 + 2 + k * 4 : x0 + (x0 > px ? -1 : 1),
          hz ? y0 + (y0 > py ? -1 : 1) : y0 + 2 + k * 4,
          3 + hash(x * 7 + k, y * 3) * 1.2,
          0,
          7,
        );
        g.fill();
      }
      g.fillStyle = gc;
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        g.arc(
          hz ? x0 + 2 + k * 4 : x0,
          hz ? y0 : y0 + 2 + k * 4,
          2.4 + hash(x * 7 + k, y * 3) * 1.3,
          0,
          7,
        );
        g.fill();
      }
    };
    if (gt(x, y - 1)) lip(px, py, 1);
    if (gt(x, y + 1)) lip(px, py + 16, 1);
    if (gt(x - 1, y)) lip(px, py, 0);
    if (gt(x + 1, y)) lip(px + 16, py, 0);
  }
  if (gid === SA) {
    g.strokeStyle = 'rgba(180,140,70,.35)';
    g.beginPath();
    g.moveTo(px, py + 6 + h * 6);
    g.quadraticCurveTo(px + 8, py + 3 + h * 6, px + 16, py + 6 + h * 6);
    g.stroke();
  }
  if (gid === AS) {
    g.fillStyle = 'rgba(30,25,35,.35)';
    g.fillRect(px + h * 14, py + h2 * 14, 2, 1);
    g.fillStyle = 'rgba(255,120,80,.15)';
    if (h < 0.1) g.fillRect(px + 8, py + 8, 1, 1);
  }
}

export function drawObj(w, g, t, x, y) {
  const px = x * TS,
    py = y * TS,
    h = hash(x, y);
  const sh = () => {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    g.ellipse(px + 8, py + 14, 7, 2.5, 0, 0, 7);
    g.fill();
  };
  switch (t) {
    case TR: {
      g.fillStyle = 'rgba(0,0,0,.22)';
      g.beginPath();
      g.ellipse(px + 8, py + 13, 10, 4, 0, 0, 7);
      g.fill();
      g.fillStyle = '#5a3c22';
      g.fillRect(px + 6, py + 7, 4, 8);
      g.fillStyle = '#7a5432';
      g.fillRect(px + 6, py + 7, 1.5, 8);
      // Kronen werden als zwischengespeicherte Sprites in scene.js gezeichnet.
      break;
    }
    case RO:
    case LM: {
      if (t === LM) break;
      const gr = g.createLinearGradient(px, py, px, py + 16);
      gr.addColorStop(0, '#b3aecb');
      gr.addColorStop(1, '#6c668c');
      g.fillStyle = gr;
      g.beginPath();
      g.roundRect(px, py, 16, 16, 3);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.2)';
      g.fillRect(px + 2, py + 1, 10, 2);
      g.strokeStyle = 'rgba(40,36,50,.4)';
      g.beginPath();
      g.moveTo(px + 4 + h * 6, py + 4);
      g.lineTo(px + 8, py + 10);
      g.lineTo(px + 6 + h * 6, py + 15);
      g.stroke();
      break;
    }
    case BO: {
      sh();
      const gr = g.createRadialGradient(px + 6, py + 5, 1, px + 8, py + 8, 9);
      gr.addColorStop(0, '#b0a490');
      gr.addColorStop(1, '#6d6252');
      g.fillStyle = gr;
      g.beginPath();
      g.ellipse(px + 8, py + 8, 7.5, 7, 0, 0, 7);
      g.fill();
      g.strokeStyle = 'rgba(50,40,30,.6)';
      g.beginPath();
      g.moveTo(px + 5, py + 4);
      g.lineTo(px + 8, py + 8);
      g.lineTo(px + 6, py + 12);
      g.moveTo(px + 8, py + 8);
      g.lineTo(px + 12, py + 9);
      g.stroke();
      break;
    }
    case BU: {
      sh();
      g.fillStyle = '#24903a';
      g.beginPath();
      g.arc(px + 8, py + 8, 7, 0, 7);
      g.fill();
      g.fillStyle = '#62d45a';
      for (let k = 0; k < 5; k++) {
        g.beginPath();
        g.arc(px + 4 + hash(x + k, y) * 8, py + 4 + hash(y + k, x) * 7, 2.6, 0, 7);
        g.fill();
      }
      g.fillStyle = 'rgba(255,255,255,.25)';
      g.beginPath();
      g.arc(px + 5, py + 5, 1.5, 0, 7);
      g.fill();
      break;
    }
    case RF: {
      const top = y === 0 || w.t[(y - 1) * w.w + x] !== RF;
      g.fillStyle = '#e5553d';
      g.fillRect(px, py, 16, 16);
      g.fillStyle = '#b83a2b';
      for (let k = 0; k < 4; k++) g.fillRect(px, py + k * 4 + 3, 16, 1);
      for (let k = 0; k < 4; k++) g.fillRect(px + ((k * 5 + (y % 2) * 3) % 16), py, 1, 16);
      if (top) {
        g.fillStyle = '#7a2c24';
        g.fillRect(px, py, 16, 3);
        g.fillStyle = '#d9675a';
        g.fillRect(px, py + 3, 16, 1);
      }
      break;
    }
    case WL:
    case WIN:
    case DOOR: {
      g.fillStyle = '#ecdfc2';
      g.fillRect(px, py, 16, 16);
      g.fillStyle = '#8a5a36';
      g.fillRect(px, py, 16, 2);
      g.fillRect(px, py, 2, 16);
      g.fillRect(px + 14, py, 2, 16);
      if (t === WIN) {
        g.fillStyle = '#5a3a22';
        g.fillRect(px + 3, py + 4, 10, 8);
        g.fillStyle = '#ffd77a';
        g.fillRect(px + 4, py + 5, 8, 6);
        g.fillStyle = '#5a3a22';
        g.fillRect(px + 7.5, py + 5, 1, 6);
      }
      if (t === DOOR) {
        g.fillStyle = '#6a4024';
        g.beginPath();
        g.roundRect(px + 3, py + 3, 10, 13, [5, 5, 0, 0]);
        g.fill();
        g.fillStyle = '#e8c66a';
        g.fillRect(px + 10, py + 10, 1.5, 1.5);
      }
      g.fillStyle = 'rgba(0,0,0,.2)';
      g.fillRect(px, py + 15, 16, 1);
      break;
    }
    case SG: {
      sh();
      g.fillStyle = '#6b4a2a';
      g.fillRect(px + 7, py + 8, 2, 7);
      g.fillStyle = '#b8874e';
      g.beginPath();
      g.roundRect(px + 2, py + 2, 12, 8, 2);
      g.fill();
      g.fillStyle = '#6b4a2a';
      g.fillRect(px + 4, py + 4, 8, 1);
      g.fillRect(px + 4, py + 6.5, 6, 1);
      break;
    }
    case ST: {
      sh();
      if (w.pal) {
        g.fillStyle = w.pal.w;
        g.fillRect(px + 2, py + 2, 12, 13);
        g.fillStyle = w.pal.wt;
        g.fillRect(px + 2, py + 1, 12, 4);
        g.fillStyle = 'rgba(0,0,0,.25)';
        g.fillRect(px + 2, py + 12, 12, 3);
      } else {
        g.fillStyle = '#8f8a9a';
        g.beginPath();
        g.moveTo(px + 4, py + 15);
        g.lineTo(px + 5, py + 1);
        g.lineTo(px + 11, py + 1);
        g.lineTo(px + 12, py + 15);
        g.fill();
        g.fillStyle = '#b8b3c4';
        g.fillRect(px + 5, py + 1, 3, 14);
        g.fillStyle = '#6dd3ff';
        g.fillRect(px + 7, py + 5, 2, 3);
      }
      break;
    }
    case DE: {
      sh();
      g.strokeStyle = '#5a4a40';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(px + 8, py + 15);
      g.lineTo(px + 8, py + 5);
      g.lineTo(px + 4, py + 1);
      g.moveTo(px + 8, py + 8);
      g.lineTo(px + 13, py + 3);
      g.stroke();
      g.lineWidth = 1;
      break;
    }
    case CA: {
      sh();
      g.fillStyle = '#3f8f4a';
      g.beginPath();
      g.roundRect(px + 6, py + 1, 4, 14, 2);
      g.fill();
      g.beginPath();
      g.roundRect(px + 2, py + 5, 3, 6, 1.5);
      g.fill();
      g.beginPath();
      g.roundRect(px + 11, py + 3, 3, 6, 1.5);
      g.fill();
      g.fillStyle = '#ff7aa8';
      g.beginPath();
      g.arc(px + 8, py + 1, 1.6, 0, 7);
      g.fill();
      break;
    }
    case EN: {
      g.fillStyle = '#111';
      g.beginPath();
      g.roundRect(px + 1, py, 14, 16, [7, 7, 0, 0]);
      g.fill();
      g.fillStyle = 'rgba(255,220,140,.15)';
      g.fillRect(px + 3, py + 10, 10, 6);
      break;
    }
    case DW: {
      const p = w.pal,
        below = y + 1 < w.h && w.t[(y + 1) * w.w + x] !== DW && w.t[(y + 1) * w.w + x] !== LK;
      g.fillStyle = p.w;
      g.fillRect(px, py, 16, 16);
      g.fillStyle = p.wt;
      g.globalAlpha = 0.35;
      g.fillRect(px + (y % 2) * 8, py + 2, 8, 1);
      g.fillRect(px, py + 9, 16, 1);
      g.globalAlpha = 1;
      if (below) {
        g.fillStyle = p.wt;
        g.fillRect(px, py + 12, 16, 4);
        g.fillStyle = 'rgba(0,0,0,.25)';
        g.fillRect(px, py + 15, 16, 1);
      }
      break;
    }
    case LK: {
      g.fillStyle = w.pal.w;
      g.fillRect(px, py, 16, 16);
      g.fillStyle = '#7a5226';
      g.fillRect(px + 1, py + 1, 14, 14);
      g.fillStyle = '#5a3a18';
      g.fillRect(px + 1, py + 5, 14, 1);
      g.fillRect(px + 1, py + 10, 14, 1);
      g.fillStyle = '#e8c66a';
      g.beginPath();
      g.arc(px + 8, py + 7, 2.5, 0, 7);
      g.fill();
      g.fillRect(px + 7, py + 7, 2, 5);
      break;
    }
    case CR: {
      drawObj(w, g, DW, x, y);
      g.strokeStyle = 'rgba(0,0,0,.55)';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(px + 3, py + 2);
      g.lineTo(px + 7, py + 7);
      g.lineTo(px + 5, py + 11);
      g.lineTo(px + 9, py + 15);
      g.moveTo(px + 7, py + 7);
      g.lineTo(px + 13, py + 5);
      g.stroke();
      g.lineWidth = 1;
      break;
    }
    case GT: {
      g.fillStyle = 'rgba(0,0,0,.4)';
      g.fillRect(px, py, 16, 16);
      g.fillStyle = '#5a5d6a';
      for (let k = 0; k < 4; k++) g.fillRect(px + 1 + k * 4, py, 2, 16);
      g.fillStyle = '#8a8d9a';
      g.fillRect(px, py + 3, 16, 2);
      g.fillRect(px, py + 11, 16, 2);
      break;
    }
    case EX: {
      g.fillStyle = '#1a1a22';
      g.fillRect(px + 1, py, 14, 16);
      for (let k = 0; k < 4; k++) {
        g.fillStyle = `rgba(255,255,255,${0.25 - k * 0.05})`;
        g.fillRect(px + 2, py + k * 4, 12, 2);
      }
      break;
    }
    case EY:
    case EYD: {
      if (w.pal) {
        g.fillStyle = w.pal.w;
        g.fillRect(px, py, 16, 16);
      } else drawObj(w, g, RO, x, y);
      g.fillStyle = '#f4f0e6';
      g.beginPath();
      g.ellipse(px + 8, py + 8, 6, 4.5, 0, 0, 7);
      g.fill();
      g.fillStyle = t === EY ? '#d2362a' : '#3fbf5a';
      g.beginPath();
      g.arc(px + 8, py + 8, 3, 0, 7);
      g.fill();
      g.fillStyle = '#111';
      g.beginPath();
      g.arc(px + 8, py + 8, 1.4, 0, 7);
      g.fill();
      break;
    }
    case TO: {
      sh();
      g.fillStyle = '#3a3340';
      g.fillRect(px + 4, py + 7, 8, 8);
      g.fillStyle = '#6a6070';
      g.fillRect(px + 3, py + 5, 10, 3);
      break;
    }
  }
}

export function drawLandmark(g, l) {
  const px = l.x * TS,
    py = l.y * TS;
  if (l.k === 'temple') {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 4, py + 86, 108, 8);
    g.fillStyle = '#5b6a55';
    g.fillRect(px, py + 18, 112, 72);
    g.fillStyle = '#71836a';
    g.beginPath();
    g.moveTo(px - 6, py + 22);
    g.lineTo(px + 56, py - 6);
    g.lineTo(px + 118, py + 22);
    g.fill();
    g.fillStyle = '#46553f';
    for (let k = 0; k < 5; k++) g.fillRect(px + 8 + k * 22, py + 30, 8, 58);
    g.fillStyle = '#8fa686';
    for (let k = 0; k < 5; k++) g.fillRect(px + 8 + k * 22, py + 30, 3, 58);
    g.fillStyle = '#2a1f18';
    g.beginPath();
    g.roundRect(px + 46, py + 58, 20, 32, [10, 10, 0, 0]);
    g.fill();
    g.fillStyle = '#7fcf5a';
    for (let k = 0; k < 26; k++) {
      g.globalAlpha = 0.6;
      g.beginPath();
      g.arc(
        px + hash(k, 1) * 112,
        py + 18 + hash(1, k) * 24 + (k % 3) * 20,
        3 + hash(k, k) * 4,
        0,
        7,
      );
      g.fill();
    }
    g.globalAlpha = 1;
    g.fillStyle = '#9fd86a';
    g.beginPath();
    g.arc(px + 56, py + 10, 4, 0, 7);
    g.fill();
  }
  if (l.k === 'bigtree') {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    g.ellipse(px, py + 12, 38, 10, 0, 0, 7);
    g.fill();
    g.fillStyle = '#5a3a20';
    g.beginPath();
    g.moveTo(px - 14, py + 14);
    g.quadraticCurveTo(px - 6, py - 10, px - 8, py - 30);
    g.lineTo(px + 8, py - 30);
    g.quadraticCurveTo(px + 6, py - 10, px + 14, py + 14);
    g.fill();
    const blobs = [
      [0, -52, 34, '#1d5a2a'],
      [-26, -38, 24, '#21652e'],
      [26, -40, 24, '#21652e'],
      [-8, -62, 22, '#2b7a38'],
      [14, -56, 20, '#2f8540'],
      [-18, -48, 14, '#3f9a4a'],
      [4, -70, 12, '#4fae55'],
    ];
    blobs.forEach(([a, b, r, c]) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(px + a, py + b, r, 0, 7);
      g.fill();
    });
    g.fillStyle = '#ffe78a';
    for (let k = 0; k < 12; k++) {
      g.globalAlpha = 0.7;
      g.beginPath();
      g.arc(px - 30 + hash(k, 3) * 60, py - 80 + hash(3, k) * 50, 1.3, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  if (l.k === 'lighthouse') {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    g.ellipse(px, py, 26, 7, 0, 0, 7);
    g.fill();
    g.fillStyle = '#e9e4da';
    g.beginPath();
    g.moveTo(px - 18, py);
    g.lineTo(px - 11, py - 92);
    g.lineTo(px + 11, py - 92);
    g.lineTo(px + 18, py);
    g.fill();
    g.fillStyle = '#c4483a';
    [
      [-16.5, -20, -14.6, -34],
      [-13.4, -52, -11.9, -66],
    ].forEach(([a, b, c, d]) => {
      g.beginPath();
      g.moveTo(px + a, py + b);
      g.lineTo(px + c, py + d);
      g.lineTo(px - c, py + d);
      g.lineTo(px - a, py + b);
      g.fill();
    });
    g.fillStyle = '#3a3442';
    g.fillRect(px - 14, py - 96, 28, 5);
    g.fillStyle = '#4a5468';
    g.fillRect(px - 9, py - 112, 18, 16);
    g.fillStyle = '#2a2a32';
    g.beginPath();
    g.moveTo(px - 12, py - 112);
    g.lineTo(px, py - 124);
    g.lineTo(px + 12, py - 112);
    g.fill();
    g.fillStyle = '#5a3a22';
    g.beginPath();
    g.roundRect(px - 5, py - 14, 10, 14, [5, 5, 0, 0]);
    g.fill();
  }
  if (l.k === 'tower') {
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.beginPath();
    g.ellipse(px, py, 60, 10, 0, 0, 7);
    g.fill();
    g.fillStyle = '#2e2636';
    g.beginPath();
    g.moveTo(px - 70, py - 2);
    g.lineTo(px - 40, py - 40);
    g.lineTo(px + 40, py - 40);
    g.lineTo(px + 70, py - 2);
    g.fill();
    g.fillStyle = '#3d3348';
    g.fillRect(px - 28, py - 120, 56, 90);
    g.fillStyle = '#4f4260';
    g.fillRect(px - 28, py - 120, 10, 90);
    g.fillStyle = '#231c2a';
    g.beginPath();
    g.moveTo(px - 36, py - 118);
    g.lineTo(px, py - 170);
    g.lineTo(px + 36, py - 118);
    g.fill();
    g.fillStyle = '#ff6a4a';
    g.globalAlpha = 0.8;
    [
      [-10, -100],
      [10, -80],
      [-6, -60],
    ].forEach(([a, b]) => g.fillRect(px + a - 2, py + b, 4, 8));
    g.globalAlpha = 1;
    g.fillStyle = '#120e16';
    g.beginPath();
    g.roundRect(px - 9, py - 28, 18, 26, [9, 9, 0, 0]);
    g.fill();
  }
  if (l.k === 'vault') {
    g.fillStyle = 'rgba(0,0,0,.2)';
    g.fillRect(px - 74, py - 4, 148, 8);
    g.fillStyle = '#c79a5a';
    g.beginPath();
    g.moveTo(px - 72, py);
    g.lineTo(px, py - 96);
    g.lineTo(px + 72, py);
    g.fill();
    g.fillStyle = '#e2bb7a';
    g.beginPath();
    g.moveTo(px - 72, py);
    g.lineTo(px, py - 96);
    g.lineTo(px - 10, py);
    g.fill();
    g.strokeStyle = 'rgba(120,80,30,.35)';
    for (let k = 1; k < 8; k++) {
      g.beginPath();
      g.moveTo(px - 72 + k * 9, py - k * 12);
      g.lineTo(px + 72 - k * 9, py - k * 12);
      g.stroke();
    }
    g.fillStyle = '#3a2410';
    g.beginPath();
    g.roundRect(px - 9, py - 26, 18, 26, [9, 9, 0, 0]);
    g.fill();
    g.fillStyle = '#ffcf6a';
    g.beginPath();
    g.arc(px, py - 60, 5, 0, 7);
    g.fill();
  }
  if (l.k === 'shrine') {
    g.fillStyle = '#d8e6ee';
    g.fillRect(px - 26, py - 20, 52, 20);
    g.fillStyle = '#4f8fb8';
    g.beginPath();
    g.moveTo(px - 32, py - 34);
    g.lineTo(px, py - 52);
    g.lineTo(px + 32, py - 34);
    g.lineTo(px + 28, py - 28);
    g.lineTo(px - 28, py - 28);
    g.fill();
    g.fillStyle = '#eef6fa';
    [-22, -11, 11, 22].forEach((a) => g.fillRect(px + a - 2, py - 30, 4, 30));
    g.fillStyle = '#16303f';
    g.beginPath();
    g.roundRect(px - 7, py - 22, 14, 22, [7, 7, 0, 0]);
    g.fill();
  }
}
