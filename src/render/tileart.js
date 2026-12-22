/** Prozedurale Kachel-Grafik (Boden, Objekte, Wahrzeichen). */
import { drawShip } from './ships.js';
import { drawMetro } from './metro.js';
import { SEA_COL, drawBench, drawBoat, drawCliff, drawLadder, isSea } from './coast.js';
import { lookOf } from './epochlook.js';
import { TS } from '../core/config.js';
import { hash } from '../core/rng.js';
import { game } from '../core/state.js';
import {
  AS,
  BEA,
  BKD,
  BLK,
  BO,
  BU,
  CA,
  CB,
  PALI,
  MAR,
  PLK,
  RL,
  RD,
  MN,
  MT,
  CL,
  CR,
  CRY,
  CRYON,
  CV,
  DE,
  DG,
  DOOR,
  DRY,
  DW,
  EN,
  EX,
  EY,
  EYD,
  FL,
  FO,
  G,
  GT,
  ICE,
  LK,
  LM,
  MU,
  PA,
  PI,
  PIT,
  PLT,
  BND,
  KFL,
  GAP,
  KAB,
  KTOR,
  POST,
  QD,
  REED,
  RSEAL,
  RUN,
  RUNON,
  RF,
  RK,
  RO,
  RU,
  SA,
  SEAL,
  SG,
  SN,
  ST,
  TO,
  TOL,
  TOU,
  TR,
  WA,
  KL,
  LTR,
  WIN,
  WL,
} from '../world/tiles.js';

function shade(g, x, y, w, h, c) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}

/** Festgetretener Sand im Übungshof: warm, ohne Fliesenraster, mit Kieseln und Rechenspuren. */
function yardSand(g, px, py, h, h2) {
  shade(g, px, py, TS, TS, h < 0.5 ? '#c9ad80' : '#c5a97b');
  g.fillStyle = 'rgba(120,84,46,.18)';
  for (let i = 0; i < 5; i++) {
    const a = hash(px + i * 3, py - i),
      b = hash(py + i * 5, px + i);
    g.fillRect(px + a * 15, py + b * 15, 1, 1);
  }
  g.fillStyle = 'rgba(255,240,205,.22)';
  g.fillRect(px + h2 * 13, py + h * 13, 2, 1);
  if (h < 0.12) {
    g.fillStyle = '#9a8466';
    g.beginPath();
    g.ellipse(px + 4 + h2 * 8, py + 5 + h * 30, 1.8, 1.2, 0, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.3)';
    g.fillRect(px + 3.5 + h2 * 8, py + 4.2 + h * 30, 1, 1);
  }
  if (h2 > 0.82) {
    g.fillStyle = 'rgba(110,80,44,.12)';
    g.fillRect(px, py + 5, 16, 1);
    g.fillRect(px, py + 9, 16, 1);
  }
}

/** Palisade aus angespitzten Pfählen (Rand des Übungshofs). */
function palisade(g, px, py, top, below) {
  shade(g, px, py, TS, TS, '#3a2a1c');
  for (let i = 0; i < 4; i++) {
    const x = px + i * 4;
    g.fillStyle = i % 2 ? '#7a5634' : '#86603a';
    g.fillRect(x, py + (top ? 3 : 0), 4, 16 - (top ? 3 : 0));
    if (top) {
      g.beginPath();
      g.moveTo(x, py + 3);
      g.lineTo(x + 2, py);
      g.lineTo(x + 4, py + 3);
      g.fill();
    }
    g.fillStyle = 'rgba(255,230,180,.18)';
    g.fillRect(x, py + (top ? 3 : 0), 1, 16);
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(x + 3, py + (top ? 3 : 0), 1, 16);
  }
  g.fillStyle = '#4a3422';
  g.fillRect(px, py + 6, 16, 2);
  g.fillStyle = '#a07a4a';
  g.fillRect(px, py + 6, 16, 0.6);
  if (below) {
    g.fillStyle = 'rgba(40,24,10,.35)';
    g.fillRect(px, py + 14, 16, 2);
  }
}

/** Alte Steinmauer im Hof (Trennwand mit Riss). */
function yardStone(g, px, py, y, below) {
  shade(g, px, py, TS, TS, '#8a8072');
  g.fillStyle = '#6a6256';
  for (let r = 0; r < 4; r++) {
    g.fillRect(px, py + r * 4 + 3, 16, 1);
    g.fillRect(px + ((r + y) % 2) * 8 + 3, py + r * 4, 1, 3);
  }
  g.fillStyle = 'rgba(255,240,210,.18)';
  g.fillRect(px, py, 16, 1);
  if (below) {
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.fillRect(px, py + 15, 16, 1);
  }
}

export function drawGround(w, g, gid, x, y) {
  const px = x * TS,
    py = y * TS,
    h = hash(x, y),
    h2 = hash(y + 7, x + 3);
  if (gid === FO && w.yard) return yardSand(g, px, py, h, h2);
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
  // Kabel, Lücken und Bänder zeichnen render/strom.js und render/band.js über dem Boden
  if (w.pal && (gid === KAB || gid === GAP || gid === BND || gid === KFL))
    return drawGround(w, g, FO, x, y);
  if (gid === PLT) {
    if (w.pal) drawGround(w, g, FO, x, y);
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.fillRect(px + 2, py + 3, 12, 11);
    g.fillStyle = '#8a8698';
    g.fillRect(px + 2, py + 2, 12, 10);
    g.fillStyle = '#b9b4c8';
    g.fillRect(px + 3, py + 3, 10, 2);
    g.fillStyle = w.pal ? w.pal.ac : '#ffd24a';
    g.fillRect(px + 7, py + 6, 2, 2);
    return;
  }
  if (gid === ICE) {
    shade(g, px, py, TS, TS, (x + y) % 2 ? '#bfe6f6' : '#b5def2');
    g.strokeStyle = 'rgba(255,255,255,.75)';
    g.beginPath();
    g.moveTo(px + 2 + h * 4, py + 12);
    g.lineTo(px + 10 + h * 4, py + 4);
    g.stroke();
    g.fillStyle = 'rgba(90,150,190,.25)';
    g.fillRect(px, py + 15, 16, 1);
    return;
  }
  if (gid === WA) {
    const sea = isSea(w, x, y),
      gr = g.createLinearGradient(px, py, px + 8, py + 16);
    gr.addColorStop(0, sea ? SEA_COL[sea][0] : '#22b4ee');
    gr.addColorStop(1, sea ? SEA_COL[sea][1] : '#1488d4');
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
      // auch unter Schiffen und Felsen im Meer (Bodenschicht Wasser) keine Uferkante
      return w.t[b * w.w + a] === WA || w.g[b * w.w + a] === WA;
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
    if (!w.pal && !sea && h < 0.07) {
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
  let base = {
    [G]: ['#5ccf4c', '#55c646'],
    [DG]: ['#3fb04c', '#3aa747'],
    [FL]: ['#62d34f', '#5bcb4a'],
    [PA]: ['#f2cc86', '#eac37c'],
    [SA]: ['#ffe199', '#f9d78c'],
    [AS]: ['#7c7090', '#746887'],
    [SN]: ['#eef4fb', '#e6eef8'],
    [CL]: ['#f4f1ff', '#ebe6fb'],
    [MU]: ['#5d6b3c', '#566436'],
    [CB]: ['#8a8478', '#857f73'],
    [MAR]: ['#e8e2d4', '#e2dccd'],
    [PLK]: ['#a8703e', '#a06a3a'],
    [RL]: ['#8a8278', '#837b70'],
    [RD]: ['#4a4c54', '#474950'],
    [MN]: ['#a8a6b0', '#a2a0aa'],
    [MT]: ['#7a8498', '#768094'],
  }[gid] || ['#5ccf4c', '#55c646'];
  // Epochen-Rasen (#90): eigene Grundfarbe, Halme und dunkler Rasen etwas dunkler
  const look = lookOf(w);
  if (gid === AS && w.id === 'steam') base = ['#5d554e', '#574f49']; // Ruß statt violetter Asche
  if (look && (gid === G || gid === DG || gid === FL)) base = look.g;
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
      g.fillStyle = look
        ? look.blade[k % 2 ? 0 : 1]
        : k % 2
          ? 'rgba(20,90,30,.45)'
          : 'rgba(210,255,150,.5)';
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
  if (gid === PLK) {
    // Holzplanken mit Fugen und Nägeln
    g.fillStyle = 'rgba(60,34,16,.45)';
    for (let k = 1; k < 4; k++) g.fillRect(px, py + k * 4, TS, 0.8);
    g.fillStyle = 'rgba(255,220,170,.18)';
    for (let k = 0; k < 4; k++) g.fillRect(px, py + k * 4 + 1, TS, 0.7);
    g.fillStyle = '#4a3020';
    const o = (y % 2) * 8;
    for (let k = 0; k < 4; k++) g.fillRect(px + ((o + 3) % 16), py + k * 4 + 1.6, 1, 1);
  }
  if (gid === RL) {
    // Gleis: Schotter, Holzschwellen und zwei Stahlschienen (quer oder längs)
    g.fillStyle = 'rgba(40,36,32,.35)';
    for (let k = 0; k < 6; k++)
      g.fillRect(px + hash(x * 7 + k, y) * 15, py + hash(y * 5 + k, x) * 15, 1, 1);
    const isRL = (a, b) => a >= 0 && a < w.w && b >= 0 && b < w.h && w.g[b * w.w + a] === RL;
    const vert = !isRL(x - 1, y) && !isRL(x + 1, y);
    const r = (a, b, c, d) =>
      vert ? g.fillRect(px + b, py + a, d, c) : g.fillRect(px + a, py + b, c, d);
    g.fillStyle = '#6a4a2a';
    r(1, 2, 3, 12);
    r(9, 2, 3, 12);
    g.fillStyle = 'rgba(255,220,170,.15)';
    r(1, 2, 1, 12);
    r(9, 2, 1, 12);
    g.fillStyle = '#5a5a64';
    r(0, 4, TS, 2);
    r(0, 10, TS, 2);
    g.fillStyle = '#c8ccd8';
    r(0, 4, TS, 0.8);
    r(0, 10, TS, 0.8);
  }
  if (gid === RD) {
    // Asphalt mit gestricheltem Mittelstreifen (quer oder längs, an Kreuzungen keiner)
    const isRD = (a, b) => a >= 0 && a < w.w && b >= 0 && b < w.h && w.g[b * w.w + a] === RD;
    g.fillStyle = 'rgba(255,255,255,.06)';
    for (let k = 0; k < 5; k++)
      g.fillRect(px + hash(x * 5 + k, y) * 15, py + hash(y * 3 + k, x) * 15, 1, 1);
    const hz = isRD(x - 1, y) || isRD(x + 1, y),
      up = isRD(x, y - 1),
      dn = isRD(x, y + 1);
    g.fillStyle = '#f0e8c8';
    if (hz && dn && !up) g.fillRect(px + 2, py + 15, 8, 1.5);
    else if (hz && up && !dn) g.fillRect(px + 2, py - 0.5, 8, 1.5);
    else if (hz && !up && !dn) g.fillRect(px + 2, py + 7, 8, 2);
    else if (!hz) g.fillRect(px + 7, py + 2, 2, 8);
  }
  if (gid === MN) {
    // Mondstaub mit kleinen Kratern und Fußabdrücken
    if (h < 0.22) {
      const r = 2 + h2 * 3;
      g.fillStyle = 'rgba(60,58,72,.35)';
      g.beginPath();
      g.arc(px + 4 + h2 * 8, py + 4 + h * 30, r, 0, 7);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.18)';
      g.beginPath();
      g.arc(px + 4 + h2 * 8 + 0.6, py + 4 + h * 30 + 0.8, r - 0.8, 0.2, 2.6);
      g.fill();
    }
    g.fillStyle = 'rgba(40,38,50,.25)';
    for (let k = 0; k < 4; k++)
      g.fillRect(px + hash(x * 9 + k, y) * 15, py + hash(y * 7 + k, x) * 15, 1, 1);
  }
  if (gid === MT) {
    // Metallplatten mit Nieten und Leuchtstreifen
    g.fillStyle = 'rgba(30,36,50,.45)';
    g.fillRect(px, py, TS, 0.8);
    g.fillRect(px, py, 0.8, TS);
    g.fillStyle = 'rgba(255,255,255,.12)';
    g.fillRect(px + 1, py + 1, TS - 2, 0.8);
    g.fillStyle = '#c8d0e0';
    for (const [a, b] of [
      [2, 2],
      [13, 2],
      [2, 13],
      [13, 13],
    ])
      g.fillRect(px + a, py + b, 1, 1);
    if ((x + y * 3) % 7 === 0) {
      g.fillStyle = 'rgba(64,224,255,.55)';
      g.fillRect(px + 4, py + 7, 8, 1.5);
    }
  }
  if (gid === MAR) {
    // Marmorplatten: große helle Platten mit feinen Fugen und Adern
    g.fillStyle = 'rgba(120,110,95,.35)';
    if ((x + y) % 2 === 0) g.fillRect(px, py, TS, 0.8);
    g.fillRect(px + ((y % 2) * TS) / 2, py, 0.8, TS);
    g.strokeStyle = 'rgba(150,140,160,.35)';
    g.lineWidth = 0.6;
    g.beginPath();
    const a = hash(x * 3, y * 5) * 12;
    g.moveTo(px + a, py + 2);
    g.quadraticCurveTo(px + 8, py + 8, px + 14 - a / 2, py + 14);
    g.stroke();
  }
  if (gid === CB) {
    // Kopfsteinpflaster: versetzte Reihen heller und dunkler Steine
    g.save();
    g.beginPath();
    g.rect(px, py, TS, TS);
    g.clip();
    for (let r = 0; r < 4; r++) {
      const off = (r + y) % 2 ? 4 : 0;
      for (let c = -1; c < 3; c++) {
        const v = hash(x * 5 + c * 3 + r, y * 7 + r * 11);
        g.fillStyle = v < 0.33 ? '#b8b1a2' : v < 0.66 ? '#a9a293' : '#c6bfb0';
        g.beginPath();
        g.roundRect(px + c * 8 + off + 0.6, py + r * 4 + 0.6, 6.8, 2.9, 1.2);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,.18)';
        g.fillRect(px + c * 8 + off + 1.5, py + r * 4 + 0.9, 4, 0.8);
      }
    }
    if (hash(x * 13, y * 3) < 0.18) {
      g.fillStyle = 'rgba(70,150,60,.55)';
      g.fillRect(px + hash(x, y) * 12 + 2, py + 3.6 + 4 * Math.floor(hash(y, x) * 3), 2, 0.9);
    }
    g.restore();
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
  if (gid === SN) {
    g.fillStyle = 'rgba(150,180,215,.45)';
    g.fillRect(px + h * 13, py + h2 * 13, 3, 1);
    g.fillStyle = '#fff';
    g.fillRect(px + h2 * 14, py + h * 14, 1, 1);
  }
  if (gid === CL) {
    g.fillStyle = 'rgba(190,175,240,.35)';
    g.beginPath();
    g.arc(px + h * 16, py + h2 * 16, 4, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.7)';
    g.beginPath();
    g.arc(px + h2 * 14 + 1, py + h * 12 + 2, 2.5, 0, 7);
    g.fill();
  }
  if (gid === MU) {
    g.fillStyle = 'rgba(40,50,20,.4)';
    g.beginPath();
    g.ellipse(px + 3 + h * 10, py + 4 + h2 * 8, 3, 1.5, 0, 0, 7);
    g.fill();
    if (h2 < 0.3) {
      g.fillStyle = 'rgba(160,200,90,.5)';
      g.fillRect(px + h * 14, py + 10, 1, 4);
    }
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
    h = hash(x, y),
    h2 = hash(y + 7, x + 3);
  const sh = () => {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    g.ellipse(px + 8, py + 14, 7, 2.5, 0, 0, 7);
    g.fill();
  };
  switch (t) {
    case KL:
      return drawCliff(w, g, x, y);
    case LTR:
      return drawLadder(w, g, x, y);
    case PALI: {
      if (w.id === 'sea') {
        // Schlagbaum: rot-weiß gestreifter Balken auf zwei Pfosten
        sh();
        g.fillStyle = '#5a3a22';
        g.fillRect(px + 1, py - 2, 3, 16);
        g.fillRect(px + 12, py - 2, 3, 16);
        for (let k = 0; k < 4; k++) {
          g.fillStyle = (k + x) % 2 ? '#f4f1e8' : '#c83a2a';
          g.fillRect(px + k * 4, py + 2, 4, 4);
        }
        g.fillStyle = 'rgba(0,0,0,.25)';
        g.fillRect(px, py + 6, 16, 1);
        break;
      }
      if (w.id === 'space') {
        // Luftschleuse: Schiebetür aus Stahl mit Warnstreifen und Lampe
        sh();
        g.fillStyle = '#5a6478';
        g.fillRect(px, py - 10, 16, 24);
        g.fillStyle = '#9aa4b8';
        g.fillRect(px + 1, py - 8, 14, 20);
        g.fillStyle = '#7a8498';
        g.fillRect(px + 7.5, py - 8, 1, 20);
        for (let k = 0; k < 4; k++) {
          g.fillStyle = k % 2 ? '#1a1a20' : '#f0c020';
          g.fillRect(px + k * 4, py + 9, 4, 3);
        }
        if (x === 30) {
          g.fillStyle = '#ff3a3a';
          g.fillRect(px + 6, py - 13, 4, 3);
        }
        break;
      }
      if (w.id === 'city') {
        // Bauzaun: Gitterelemente mit rot-weißer Warnbake
        sh();
        g.fillStyle = '#9aa0ac';
        g.fillRect(px, py - 8, 1.5, 22);
        g.fillRect(px + 14.5, py - 8, 1.5, 22);
        g.fillRect(px, py - 8, 16, 1.5);
        g.fillRect(px, py + 12, 16, 1.5);
        g.strokeStyle = 'rgba(200,205,215,.8)';
        g.lineWidth = 0.6;
        g.beginPath();
        for (let k = 2; k < 16; k += 3) {
          g.moveTo(px + k, py - 7);
          g.lineTo(px + k, py + 12);
        }
        for (let k = -5; k < 12; k += 3) {
          g.moveTo(px + 1, py + k);
          g.lineTo(px + 15, py + k);
        }
        g.stroke();
        for (let k = 0; k < 4; k++) {
          g.fillStyle = k % 2 ? '#f4f1e8' : '#d83a2a';
          g.fillRect(px + k * 4, py + 2, 4, 3);
        }
        break;
      }
      if (w.id === 'elec') {
        // Schranke: gelb-schwarzer Schlagbaum mit Warnlampe
        sh();
        g.fillStyle = '#3a3a44';
        g.fillRect(px + 1, py - 2, 3, 16);
        g.fillRect(px + 12, py - 2, 3, 16);
        for (let k = 0; k < 4; k++) {
          g.fillStyle = (k + x) % 2 ? '#1a1a20' : '#f0c020';
          g.fillRect(px + k * 4, py + 2, 4, 4);
        }
        g.fillStyle = '#e83a2a';
        if ((x + y) % 2) g.fillRect(px + 6, py - 4, 4, 3);
        break;
      }
      if (w.id === 'steam') {
        // Eisentor: schwarze Gitterstäbe mit Spitzen und Nietenband
        sh();
        g.fillStyle = '#1a1612';
        g.fillRect(px, py - 6, 16, 20);
        for (let k = 0; k < 5; k++) {
          const x0 = px + 0.5 + k * 3.4;
          g.fillStyle = '#2a2c34';
          g.fillRect(x0, py - 8, 2, 22);
          g.fillStyle = '#6a6e7a';
          g.fillRect(x0, py - 8, 0.6, 22);
          g.fillStyle = '#c8963a';
          g.fillRect(x0 - 0.3, py - 11, 2.6, 3);
        }
        g.fillStyle = '#3a3c44';
        g.fillRect(px, py + 3, 16, 3);
        g.fillStyle = '#c8963a';
        for (let k = 0; k < 4; k++) g.fillRect(px + 1.5 + k * 4, py + 4, 1, 1);
        break;
      }
      if (w.id === 'anti') {
        // Bronzetor: dünne Gitterstäbe vor dunklem Durchgang, Querbänder, Emblem
        sh();
        g.fillStyle = '#1e1812';
        g.fillRect(px, py - 6, 16, 20);
        for (let k = 0; k < 5; k++) {
          const x0 = px + 0.5 + k * 3.4;
          g.fillStyle = '#a87428';
          g.fillRect(x0, py - 8, 2, 22);
          g.fillStyle = '#f6d27a';
          g.fillRect(x0, py - 8, 0.7, 22);
          g.fillStyle = '#e8b850';
          g.beginPath();
          g.moveTo(x0 - 0.6, py - 8);
          g.lineTo(x0 + 1, py - 12);
          g.lineTo(x0 + 2.6, py - 8);
          g.fill();
        }
        g.fillStyle = '#c8902e';
        g.fillRect(px, py - 2, 16, 2);
        g.fillRect(px, py + 9, 16, 2);
        g.fillStyle = '#f6d27a';
        g.fillRect(px, py - 2, 16, 0.6);
        g.fillRect(px, py + 9, 16, 0.6);
        if ((x + y) % 3 === 1) {
          g.fillStyle = '#e8b850';
          g.beginPath();
          g.arc(px + 8, py + 4, 3.2, 0, 7);
          g.fill();
          g.fillStyle = '#8a5a1a';
          g.beginPath();
          g.arc(px + 8, py + 4, 1.6, 0, 7);
          g.fill();
        }
        break;
      }
      // Palisade aus angespitzten Holzpfählen
      sh();
      for (let k = 0; k < 4; k++) {
        const x0 = px + k * 4;
        g.fillStyle = k % 2 ? '#7a5432' : '#8f6640';
        g.fillRect(x0, py - 2, 4, 16);
        g.beginPath();
        g.moveTo(x0, py - 2);
        g.lineTo(x0 + 2, py - 7 - (k % 2) * 2);
        g.lineTo(x0 + 4, py - 2);
        g.fill();
        g.fillStyle = 'rgba(0,0,0,.2)';
        g.fillRect(x0 + 3, py - 2, 1, 16);
      }
      g.fillStyle = '#c9a26a';
      g.fillRect(px, py + 3, 16, 2);
      g.fillRect(px, py + 9, 16, 2);
      break;
    }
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
      const rk = (lookOf(w) || {}).rock || ['#b3aecb', '#6c668c'];
      gr.addColorStop(0, rk[0]);
      gr.addColorStop(1, rk[1]);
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
      if (w.id === 'deck') {
        // Kiste an Deck, mit dem Schwert zu zerschlagen
        g.fillStyle = '#8a5c34';
        g.fillRect(px + 1, py, 14, 14);
        g.fillStyle = '#b07a44';
        g.fillRect(px + 1, py, 14, 5);
        g.strokeStyle = '#4a2e18';
        g.lineWidth = 1.4;
        g.strokeRect(px + 1.7, py + 0.7, 12.6, 12.6);
        g.beginPath();
        g.moveTo(px + 2, py + 13);
        g.lineTo(px + 14, py + 5);
        g.stroke();
        g.lineWidth = 1;
        break;
      }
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
      if (w.yard) {
        if (w.yard.stone(x, y)) yardStone(g, px, py, y, below);
        else palisade(g, px, py, y === 0 || w.t[(y - 1) * w.w + x] !== DW, below);
        break;
      }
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
    case PIT: {
      const up = y > 0 && w.t[(y - 1) * w.w + x] !== PIT;
      g.fillStyle = '#07060c';
      g.fillRect(px, py, 16, 16);
      if (up) {
        g.fillStyle = w.pal ? w.pal.w : '#5a4c3c';
        g.fillRect(px, py, 16, 5);
        g.fillStyle = 'rgba(0,0,0,.5)';
        g.fillRect(px, py + 5, 16, 3);
      }
      g.fillStyle = 'rgba(120,110,160,.12)';
      g.fillRect(px + h * 12, py + 9 + h2 * 5, 2, 1);
      break;
    }
    case POST: {
      sh();
      g.fillStyle = '#5a3c22';
      g.fillRect(px + 5, py + 3, 6, 12);
      g.fillStyle = '#8a6038';
      g.fillRect(px + 5, py + 3, 2, 12);
      g.fillStyle = '#c9c3b5';
      g.fillRect(px + 4, py + 2, 8, 3);
      g.fillStyle = '#e8c66a';
      g.beginPath();
      g.arc(px + 8, py + 2, 2.2, 0, 7);
      g.fill();
      break;
    }
    case TOU:
    case TOL: {
      sh();
      g.fillStyle = '#3a3340';
      g.fillRect(px + 5, py + 6, 6, 9);
      g.fillStyle = '#8a8396';
      g.fillRect(px + 3, py + 4, 10, 3);
      g.fillStyle = t === TOL ? '#ffb24a' : '#2a2430';
      g.fillRect(px + 5, py + 2, 6, 2);
      break;
    }
    case DRY: {
      sh();
      g.strokeStyle = '#7a5a34';
      g.lineWidth = 1.4;
      g.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = -0.3 - (k / 5) * 2.5;
        g.moveTo(px + 8, py + 14);
        g.lineTo(px + 8 + Math.cos(a) * 7, py + 14 + Math.sin(a) * 11);
      }
      g.stroke();
      g.strokeStyle = '#b08a52';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(px + 3, py + 6);
      g.lineTo(px + 6, py + 9);
      g.moveTo(px + 13, py + 5);
      g.lineTo(px + 10, py + 8);
      g.stroke();
      break;
    }
    case RK: {
      sh();
      const gr = g.createRadialGradient(px + 6, py + 5, 1, px + 8, py + 8, 9);
      gr.addColorStop(0, '#8f96a8');
      gr.addColorStop(1, '#4a4f60');
      g.fillStyle = gr;
      g.beginPath();
      g.roundRect(px + 1, py + 2, 14, 13, 4);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.25)';
      g.fillRect(px + 4, py + 4, 6, 2);
      g.fillStyle = '#2a2e3a';
      g.fillRect(px + 6, py + 9, 4, 1);
      break;
    }
    case BLK: {
      g.fillStyle = 'rgba(0,0,0,.35)';
      g.fillRect(px + 1, py + 3, 15, 13);
      g.fillStyle = w.pal ? w.pal.wt : '#9a8a70';
      g.fillRect(px + 1, py + 1, 14, 13);
      g.fillStyle = w.pal ? w.pal.w : '#6a5a40';
      g.fillRect(px + 1, py + 11, 14, 3);
      g.strokeStyle = 'rgba(0,0,0,.35)';
      g.strokeRect(px + 3.5, py + 3.5, 9, 6);
      break;
    }
    case CRY:
    case CRYON: {
      sh();
      g.fillStyle = '#4a4458';
      g.fillRect(px + 4, py + 11, 8, 4);
      g.fillStyle = t === CRY ? '#e04a6a' : '#4ae0a0';
      g.beginPath();
      g.moveTo(px + 8, py + 1);
      g.lineTo(px + 13, py + 7);
      g.lineTo(px + 8, py + 12);
      g.lineTo(px + 3, py + 7);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.beginPath();
      g.moveTo(px + 8, py + 2);
      g.lineTo(px + 10, py + 6);
      g.lineTo(px + 7, py + 7);
      g.fill();
      break;
    }
    case KTOR: {
      g.fillStyle = '#23222a';
      g.fillRect(px, py, 16, 16);
      for (let k = 0; k < 4; k++) {
        g.fillStyle = k % 2 ? '#5a6070' : '#6e7688';
        g.fillRect(px + 1, py + 1 + k * 4, 14, 3);
      }
      g.fillStyle = '#c0a030';
      g.fillRect(px + 7, py, 2, 16);
      break;
    }
    case QD:
    case BKD:
    case SEAL: {
      g.fillStyle = w.pal ? w.pal.w : '#3a3046';
      g.fillRect(px, py, 16, 16);
      g.fillStyle = t === SEAL ? '#2a1c3c' : t === BKD ? '#6a2a2a' : '#4a5468';
      g.fillRect(px + 1, py + 1, 14, 14);
      g.fillStyle = t === SEAL ? '#b06aff' : t === BKD ? '#ffd24a' : w.pal ? w.pal.ac : '#9ad';
      if (t === BKD) {
        // Wächtertor: goldener Ring mit leerer, roter Mulde für das Amulett
        g.beginPath();
        g.arc(px + 8, py + 8, 5.5, 0, 7);
        g.fill();
        g.fillStyle = '#3a1218';
        g.beginPath();
        g.arc(px + 8, py + 8, 3.5, 0, 7);
        g.fill();
        g.fillStyle = '#a81e34';
        g.beginPath();
        g.arc(px + 8, py + 8, 1.6, 0, 7);
        g.fill();
      } else if (t === SEAL) {
        g.beginPath();
        g.arc(px + 8, py + 8, 5, 0, 7);
        g.fill();
        g.fillStyle = '#2a1c3c';
        g.beginPath();
        g.arc(px + 8, py + 8, 3, 0, 7);
        g.fill();
      } else {
        g.fillRect(px + 3, py + 7, 10, 2);
        g.fillRect(px + 7, py + 3, 2, 10);
      }
      break;
    }
    case PI: {
      g.fillStyle = 'rgba(0,0,0,.2)';
      g.beginPath();
      g.ellipse(px + 8, py + 14, 7, 2.5, 0, 0, 7);
      g.fill();
      g.fillStyle = '#5a3c22';
      g.fillRect(px + 7, py + 11, 2, 4);
      for (let k = 0; k < 3; k++) {
        g.fillStyle = '#2f6a52';
        g.beginPath();
        g.moveTo(px + 8, py - 4 + k * 4);
        g.lineTo(px + 14 - k, py + 6 + k * 2);
        g.lineTo(px + 2 + k, py + 6 + k * 2);
        g.fill();
        g.fillStyle = '#f4f8ff';
        g.fillRect(px + 5 + k, py + 3 + k * 3, 6 - k * 2, 1.5);
      }
      break;
    }
    case RU: {
      g.fillStyle = '#8a8274';
      g.fillRect(px, py + 2 + (h < 0.4 ? 3 : 0), 16, 14 - (h < 0.4 ? 3 : 0));
      g.fillStyle = '#a89f8e';
      g.fillRect(px, py + 2 + (h < 0.4 ? 3 : 0), 16, 2);
      g.fillStyle = 'rgba(0,0,0,.25)';
      g.fillRect(px + (y % 2) * 8, py + 8, 1, 4);
      g.fillRect(px, py + 11, 16, 1);
      if (h2 < 0.4) {
        g.fillStyle = '#5c8a3c';
        g.fillRect(px + h * 10, py + 13, 5, 3);
      }
      break;
    }
    case RUN:
    case RUNON: {
      sh();
      // aufrechter Stein mit Rune
      g.fillStyle = '#5a5866';
      g.beginPath();
      g.roundRect(px + 3, py + 1, 10, 14, [5, 5, 1, 1]);
      g.fill();
      g.fillStyle = '#7a7888';
      g.fillRect(px + 4, py + 3, 3, 10);
      g.strokeStyle = t === RUNON ? '#9ff6ff' : '#2a2834';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(px + 8, py + 4);
      g.lineTo(px + 8, py + 12);
      g.moveTo(px + 8, py + 6);
      g.lineTo(px + 11, py + 8);
      g.moveTo(px + 8, py + 9);
      g.lineTo(px + 5, py + 11);
      g.stroke();
      break;
    }
    case RSEAL: {
      g.fillStyle = '#111';
      g.beginPath();
      g.roundRect(px + 1, py, 14, 16, [7, 7, 0, 0]);
      g.fill();
      g.strokeStyle = '#8a6ad8';
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(px + 8, py + 8, 4.5, 0, 7);
      g.moveTo(px + 8, py + 3.5);
      g.lineTo(px + 8, py + 12.5);
      g.moveTo(px + 8, py + 6);
      g.lineTo(px + 11, py + 8);
      g.stroke();
      g.fillStyle = 'rgba(138,106,216,.35)';
      for (let k = 0; k < 3; k++) g.fillRect(px + 3 + k * 4, py + 2, 2, 14);
      break;
    }
    case BEA: {
      sh();
      g.fillStyle = '#6a6478';
      g.fillRect(px + 4, py + 4, 8, 11);
      g.fillStyle = '#9a94a8';
      g.fillRect(px + 3, py + 2, 10, 3);
      g.fillRect(px + 3, py + 13, 10, 2);
      g.fillStyle = '#2a2430';
      g.fillRect(px + 6, py + 6, 4, 5);
      break;
    }
    case CV: {
      g.fillStyle = '#4a4252';
      g.beginPath();
      g.roundRect(px, py, 16, 16, [8, 8, 0, 0]);
      g.fill();
      g.fillStyle = '#0c0a10';
      g.beginPath();
      g.roundRect(px + 3, py + 4, 10, 12, [5, 5, 0, 0]);
      g.fill();
      break;
    }
    case REED: {
      g.strokeStyle = '#6a8a3a';
      g.lineWidth = 1.2;
      g.beginPath();
      for (let k = 0; k < 5; k++) {
        const bx = px + 2 + k * 3;
        g.moveTo(bx, py + 15);
        g.lineTo(bx + (k % 2 ? 1 : -1), py + 3 + hash(x + k, y) * 4);
      }
      g.stroke();
      g.fillStyle = '#7a5032';
      g.fillRect(px + 4, py + 3, 2, 4);
      g.fillRect(px + 10, py + 4, 2, 4);
      g.lineWidth = 1;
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
  if (drawShip(g, l) || drawMetro(g, l)) return;
  if (l.k === 'boat') return drawBoat(g, px, py);
  if (l.k === 'bench') return drawBench(g, px, py);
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
  if (VILLAGE[l.k]) VILLAGE[l.k](g, l.x * TS, l.y * TS);
  if (STONE[l.k]) STONE[l.k](g, l.x * TS, l.y * TS);
  if (ANTI[l.k]) ANTI[l.k](g, l.x * TS, l.y * TS);
  if (SEA[l.k]) SEA[l.k](g, l.x * TS, l.y * TS);
  if (STEAM[l.k]) STEAM[l.k](g, l.x * TS, l.y * TS);
  if (ELEC[l.k]) ELEC[l.k](g, l.x * TS, l.y * TS);
  if (CITY[l.k]) CITY[l.k](g, l.x * TS, l.y * TS);
  if (SPACE[l.k]) SPACE[l.k](g, l.x * TS, l.y * TS);
  if (l.k.startsWith('in_') && INTERIOR[l.k.slice(3)])
    INTERIOR[l.k.slice(3)](g, l.x * TS, l.y * TS, l.pw * TS, l.ph * TS);
  if (l.w) drawHall(g, l);
}

/** Dachziegel in eigener Farbe über ein Hausdach (w × h Kacheln) malen. */
function roof(g, px, py, w, h, base, line, ridge) {
  g.fillStyle = base;
  g.fillRect(px, py, w * TS, h * TS);
  g.fillStyle = line;
  for (let k = 0; k < h * 4; k++) g.fillRect(px, py + k * 4 + 3, w * TS, 1);
  for (let r = 0; r < h * 4; r++)
    for (let c = (r % 2) * 3; c < w * TS; c += 6) g.fillRect(px + c, py + r * 4, 1, 3);
  g.fillStyle = ridge;
  g.fillRect(px, py, w * TS, 3);
}

/** Hängeschild mit kleinem Bild. */
function hangSign(g, x, y, bg, drawIcon) {
  g.fillStyle = '#4a3020';
  g.fillRect(x - 1, y - 4, 2, 4);
  g.fillStyle = '#3a2414';
  g.beginPath();
  g.roundRect(x - 8, y, 16, 12, 2);
  g.fill();
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect(x - 7, y + 1, 14, 10, 2);
  g.fill();
  drawIcon(x, y + 6);
}

const rr = (g, x, y, w, h, r, c) => {
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
const shadow = (g, x, y, w) => {
  g.fillStyle = 'rgba(0,0,0,.22)';
  g.fillRect(x + 1, y, w - 2, 3);
};

/** Möbel in Innenräumen (Pixel-Box x, y, w, h). */
/** Pixel-Buchstaben (5×7) für Neonschilder: scharf und lesbar statt verschwommener Schrift. */
const GLYPHS = {
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
};

/** Neon-Schriftzug in Pixelbuchstaben, mittig um (cx, cy); `p` = Pixelgröße. */
function neonText(g, txt, cx, cy, p, col, glow) {
  const w = txt.length * 6 * p - p,
    x0 = Math.round(cx - w / 2),
    y0 = Math.round(cy - 3.5 * p);
  const dots = (c, d) => {
    g.fillStyle = c;
    [...txt].forEach((ch, i) =>
      (GLYPHS[ch] || []).forEach((row, ry) =>
        [...row].forEach((v, rx) => {
          if (v === '1')
            g.fillRect(x0 + (i * 6 + rx) * p - d, y0 + ry * p - d, p + 2 * d, p + 2 * d);
        }),
      ),
    );
  };
  g.save();
  g.globalAlpha = 0.35;
  dots(glow, Math.max(1, p * 0.6));
  g.globalAlpha = 1;
  dots(col, 0);
  g.restore();
}

const INTERIOR = {
  bed(g, x, y, w, h) {
    shadow(g, x, y + h - 2, w);
    rr(g, x + 1, y + 1, w - 2, h - 3, 3, '#6b4424');
    rr(g, x + 2, y + 2, w - 4, h - 6, 2, '#e8e0d0');
    rr(g, x + 3, y + 3, w - 6, 6, 2, '#ffffff');
    rr(g, x + 2, y + 12, w - 4, h - 16, 2, '#c05050');
    g.fillStyle = '#a03a3a';
    g.fillRect(x + 2, y + 12, w - 4, 2);
  },
  fireplace(g, x, y, w) {
    rr(g, x, y - 6, w, 22, 2, '#8a7a70');
    g.fillStyle = '#6a5a52';
    for (let i = 0; i < 4; i++) g.fillRect(x + (i % 2) * 6, y - 4 + i * 5, w, 1);
    rr(g, x + 6, y + 2, w - 12, 13, [6, 6, 0, 0], '#2a1a14');
    g.fillStyle = '#ff7a2a';
    g.fillRect(x + 9, y + 9, w - 18, 6);
    g.fillStyle = '#ffd24a';
    g.fillRect(x + 12, y + 11, w - 24, 4);
  },
  table(g, x, y, w, h) {
    shadow(g, x, y + h - 2, w);
    rr(g, x + 2, y + 3, w - 4, h - 7, 3, '#8a5a30');
    g.fillStyle = '#a8703a';
    g.fillRect(x + 3, y + 4, w - 6, 2);
    rr(g, x + 7, y + 8, 6, 5, 2, '#e8e0d0');
    rr(g, x + w - 13, y + 12, 6, 5, 2, '#e8e0d0');
    g.fillStyle = '#c05030';
    g.fillRect(x + 9, y + 9, 2, 2);
    for (const cx2 of [x - 3, x + w - 3]) rr(g, cx2, y + 8, 6, 9, 2, '#6b4424');
  },
  shelf(g, x, y, w) {
    rr(g, x, y - 8, w, 22, 1, '#6b4424');
    const c = ['#c05050', '#5070c0', '#50a060', '#d0a040', '#8050a0'];
    for (let r = 0; r < 2; r++) {
      g.fillStyle = '#4a2e18';
      g.fillRect(x + 1, y - 7 + r * 10 + 8, w - 2, 2);
      for (let i = 0; i < w / 4 - 1; i++) {
        g.fillStyle = c[(i + r * 2) % c.length];
        g.fillRect(x + 2 + i * 4, y - 6 + r * 10, 3, 8);
      }
    }
  },
  goods(g, x, y, w) {
    INTERIOR.shelf(g, x, y, w);
    for (let i = 0; i < w / 10; i++) {
      rr(g, x + 3 + i * 10, y + 6, 7, 7, 2, ['#e04a3a', '#4ae0a0', '#ffd24a', '#7aa8ff'][i % 4]);
      g.fillStyle = 'rgba(255,255,255,.6)';
      g.fillRect(x + 4 + i * 10, y + 7, 2, 2);
    }
  },
  rug(g, x, y, w, h) {
    rr(g, x + 2, y + 2, w - 4, h - 4, 4, '#8a3a4a');
    g.strokeStyle = '#e8c66a';
    g.lineWidth = 1.5;
    g.strokeRect(x + 5, y + 5, w - 10, h - 10);
  },
  window(g, x, y) {
    rr(g, x + 2, y + 3, 12, 10, 1, '#3a2414');
    g.fillStyle = '#9ad8ff';
    g.fillRect(x + 3, y + 4, 10, 8);
    g.fillStyle = '#3a2414';
    g.fillRect(x + 7.5, y + 4, 1, 8);
    g.fillRect(x + 3, y + 7.5, 10, 1);
  },
  plant(g, x, y) {
    rr(g, x + 4, y + 9, 8, 6, 2, '#b0603a');
    g.fillStyle = '#4a9a4a';
    for (const [a, b] of [
      [4, 4],
      [8, 2],
      [11, 5],
      [6, 7],
      [10, 8],
    ]) {
      g.beginPath();
      g.arc(x + a, y + b, 3, 0, 7);
      g.fill();
    }
  },
  counter(g, x, y, w) {
    shadow(g, x, y + 14, w);
    rr(g, x, y + 1, w, 13, 2, '#7a4e2a');
    g.fillStyle = '#a8703a';
    g.fillRect(x, y + 1, w, 3);
    rr(g, x + 10, y - 3, 8, 5, 1, '#e8c66a');
    rr(g, x + w - 24, y - 4, 6, 6, 2, '#4ae0a0');
  },
  barrel(g, x, y) {
    rr(g, x + 2, y + 1, 12, 14, 4, '#8a5a30');
    g.fillStyle = '#4a3020';
    g.fillRect(x + 2, y + 4, 12, 1.5);
    g.fillRect(x + 2, y + 11, 12, 1.5);
  },
  crates(g, x, y, w) {
    for (let i = 0; i < w / 16; i++) {
      rr(g, x + i * 16 + 1, y + 2, 14, 13, 1, '#b08050');
      g.strokeStyle = '#6b4424';
      g.lineWidth = 1;
      g.strokeRect(x + i * 16 + 2, y + 3, 12, 11);
      g.beginPath();
      g.moveTo(x + i * 16 + 2, y + 3);
      g.lineTo(x + i * 16 + 14, y + 14);
      g.stroke();
    }
  },
  weapons(g, x, y, w) {
    rr(g, x, y - 6, w, 20, 1, '#5a3a22');
    for (let i = 0; i < w / 10; i++) {
      g.fillStyle = '#c0c8d8';
      g.fillRect(x + 4 + i * 10, y - 4, 2, 14);
      g.fillStyle = '#8a5a30';
      g.fillRect(x + 2 + i * 10, y + 7, 6, 2);
    }
  },
  armor(g, x, y) {
    g.fillStyle = '#6b4424';
    g.fillRect(x + 7, y + 8, 2, 8);
    rr(g, x + 3, y - 2, 10, 11, 3, '#9098a8');
    rr(g, x + 5, y - 7, 6, 6, 3, '#9098a8');
    g.fillStyle = '#c0c8d8';
    g.fillRect(x + 4, y - 1, 8, 2);
  },
  bench(g, x, y, w) {
    rr(g, x, y - 2, w, 14, 2, '#6b4424');
    g.fillStyle = '#3a3e48';
    g.fillRect(x + 6, y + 2, 10, 3);
    g.fillRect(x + w - 14, y + 1, 4, 6);
    g.fillStyle = '#c0c8d8';
    g.fillRect(x + 20, y + 2, 12, 2);
  },
  // Übungshof (#41)
  hay(g, x, y, w) {
    for (let i = 0; i < w / 16; i++) {
      const a = x + i * 16;
      shadow(g, a, y + 13, 16);
      rr(g, a + 1, y + 2, 14, 12, 3, '#d8b860');
      g.fillStyle = '#b89440';
      for (let k = 0; k < 5; k++) g.fillRect(a + 2 + k * 3, y + 3, 1, 10);
      g.fillStyle = '#7a5a2a';
      g.fillRect(a + 1, y + 5, 14, 1);
      g.fillRect(a + 1, y + 10, 14, 1);
      g.fillStyle = 'rgba(255,245,200,.5)';
      g.fillRect(a + 3, y + 2, 9, 1);
    }
  },
  target(g, x, y) {
    shadow(g, x, y + 14, 16);
    g.fillStyle = '#6b4424';
    g.fillRect(x + 3, y + 8, 2, 8);
    g.fillRect(x + 11, y + 8, 2, 8);
    for (const [r, c] of [
      [7, '#e8dcc0'],
      [5.5, '#c0402a'],
      [4, '#e8dcc0'],
      [2.5, '#c0402a'],
      [1, '#3a2414'],
    ]) {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x + 8, y + 5, r, 0, 7);
      g.fill();
    }
    g.fillStyle = '#5a3a22';
    g.fillRect(x + 9, y + 2, 4, 1);
    g.fillRect(x + 4, y + 7, 1, 3);
  },
  banner(g, x, y) {
    g.fillStyle = '#4a3422';
    g.fillRect(x + 2, y - 2, 12, 2);
    rr(g, x + 3, y, 10, 14, 1, '#7a2a2a');
    g.fillStyle = '#5a1a1a';
    g.beginPath();
    g.moveTo(x + 3, y + 13);
    g.lineTo(x + 8, y + 10);
    g.lineTo(x + 13, y + 13);
    g.lineTo(x + 13, y + 15);
    g.lineTo(x + 3, y + 15);
    g.fill();
    // Flamme der Wärter
    g.fillStyle = '#ffc860';
    g.beginPath();
    g.moveTo(x + 8, y + 2);
    g.quadraticCurveTo(x + 11, y + 6, x + 8, y + 9);
    g.quadraticCurveTo(x + 5, y + 6, x + 8, y + 2);
    g.fill();
    g.fillStyle = '#fff0c0';
    g.fillRect(x + 7.5, y + 5, 1, 3);
  },
  torch(g, x, y) {
    shadow(g, x + 4, y + 14, 8);
    g.fillStyle = '#4a3422';
    g.fillRect(x + 7, y + 1, 2, 15);
    rr(g, x + 5, y - 1, 6, 4, 1, '#3a3036');
    g.fillStyle = '#ff8a2a';
    g.beginPath();
    g.moveTo(x + 8, y - 8);
    g.quadraticCurveTo(x + 11, y - 3, x + 8, y);
    g.quadraticCurveTo(x + 5, y - 3, x + 8, y - 8);
    g.fill();
    g.fillStyle = '#ffe08a';
    g.fillRect(x + 7.3, y - 4, 1.4, 3);
  },
  well(g, x, y) {
    shadow(g, x, y + 14, 16);
    rr(g, x + 1, y + 4, 14, 11, 3, '#8a8072');
    g.fillStyle = '#6a6256';
    g.fillRect(x + 1, y + 9, 14, 1);
    rr(g, x + 3, y + 5, 10, 4, 2, '#22303a');
    g.fillStyle = 'rgba(150,200,230,.5)';
    g.fillRect(x + 5, y + 6, 4, 1);
    g.fillStyle = '#5a3a22';
    g.fillRect(x + 6, y + 3, 4, 3);
  },
  coal(g, x, y, w) {
    rr(g, x + 1, y + 4, w - 2, 11, 3, '#3a3036');
    g.fillStyle = '#1a1418';
    for (let i = 0; i < 8; i++) g.fillRect(x + 4 + ((i * 7) % (w - 8)), y + 5 + (i % 3) * 3, 3, 3);
  },
  stove(g, x, y, w) {
    rr(g, x, y - 6, w, 20, 2, '#5a5058');
    g.fillStyle = '#ff7a2a';
    g.fillRect(x + 6, y + 6, w - 12, 4);
    rr(g, x + 8, y - 4, 14, 8, 3, '#8a8a9a');
    g.fillStyle = '#e8d8a0';
    g.fillRect(x + 10, y - 3, 10, 2);
  },
  toys(g, x, y) {
    rr(g, x + 3, y + 6, 7, 7, 1, '#e04a3a');
    rr(g, x + 14, y + 4, 9, 6, 2, '#4a8ae0');
    g.fillStyle = '#ffd24a';
    g.beginPath();
    g.arc(x + 26, y + 10, 3, 0, 7);
    g.fill();
  },
  bar(g, x, y, w) {
    shadow(g, x, y + 14, w);
    rr(g, x, y + 1, w, 13, 2, '#2a1a3a');
    g.fillStyle = '#ff4ad0';
    g.fillRect(x, y + 1, w, 2);
    g.fillStyle = '#4ae0ff';
    g.fillRect(x, y + 12, w, 1);
    for (let i = 0; i < 4; i++)
      rr(g, x + 10 + i * 24, y - 3, 4, 6, 1, ['#ffd24a', '#4ae0a0', '#ff6a6a', '#c9a0ff'][i]);
  },
  bottles(g, x, y, w) {
    rr(g, x, y - 8, w, 22, 1, '#1a1228');
    const c = ['#4ae0a0', '#ff4ad0', '#ffd24a', '#7aa8ff', '#ff7a4a'];
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < w / 6; i++) {
        g.fillStyle = c[(i + r) % c.length];
        g.fillRect(x + 2 + i * 6, y - 6 + r * 10, 3, 7);
        g.fillRect(x + 3 + i * 6, y - 8 + r * 10, 1, 2);
      }
  },
  speaker(g, x, y) {
    rr(g, x + 1, y - 6, 14, 22, 2, '#141018');
    for (const [b, r] of [
      [0, 5],
      [10, 3],
    ]) {
      g.fillStyle = '#3a3048';
      g.beginPath();
      g.arc(x + 8, y + 2 + b, r, 0, 7);
      g.fill();
    }
  },
  dj(g, x, y, w) {
    rr(g, x, y, w, 14, 2, '#141018');
    g.fillStyle = '#4ae0ff';
    g.fillRect(x, y, w, 2);
    for (const a of [10, w - 10]) {
      g.fillStyle = '#2a2a3a';
      g.beginPath();
      g.arc(x + a, y + 7, 5, 0, 7);
      g.fill();
      g.fillStyle = '#ff4ad0';
      g.fillRect(x + a - 1, y + 6, 2, 2);
    }
  },
  slots(g, x, y, w) {
    for (let i = 0; i < w / 16; i++) {
      const sx = x + i * 16;
      rr(g, sx + 1, y - 8, 14, 23, 3, ['#c03040', '#3050c0', '#30a060'][i % 3]);
      rr(g, sx + 3, y - 4, 10, 7, 1, '#fff6d8');
      g.fillStyle = '#c03040';
      g.fillRect(sx + 5, y - 2, 2, 3);
      g.fillStyle = '#ffd24a';
      g.fillRect(sx + 9, y - 2, 2, 3);
      g.fillStyle = '#ffd24a';
      g.fillRect(sx + 4, y + 6, 8, 2);
    }
  },
  cards(g, x, y, w, h) {
    shadow(g, x, y + h - 2, w);
    rr(g, x + 1, y + 2, w - 2, h - 5, 8, '#5a3a22');
    rr(g, x + 3, y + 4, w - 6, h - 9, 6, '#1f6a3a');
    for (let i = 0; i < 3; i++) rr(g, x + 8 + i * 6, y + 10, 5, 7, 1, '#ffffff');
    g.fillStyle = '#ffd24a';
    for (let i = 0; i < 4; i++) g.fillRect(x + 8 + i * 4, y + h - 13, 3, 3);
  },
  sofa(g, x, y, w) {
    rr(g, x, y + 1, w, 14, 4, '#7a2a6a');
    rr(g, x + 2, y + 4, w - 4, 8, 3, '#a03a8a');
  },
  /** Vitrine mit den Preisen der BEIZ (#119): Trikot, Brille, Kette und Platte hinter Glas. */
  prizes(g, x, y, w) {
    shadow(g, x, y + 14, w);
    rr(g, x + 1, y - 9, w - 2, 24, 2, '#3a2416');
    rr(g, x + 3, y - 7, w - 6, 14, 1, '#1a2438');
    g.fillStyle = '#3a6ae0';
    g.fillRect(x + 5, y - 4, 7, 8);
    g.fillStyle = '#ffffff';
    g.fillRect(x + 8, y - 4, 1, 8);
    g.fillStyle = '#ffd24a';
    g.fillRect(x + 14, y - 3, 5, 1);
    g.fillRect(x + 14, y - 3, 1, 4);
    g.fillRect(x + 18, y - 3, 1, 4);
    g.fillRect(x + 15, y + 1, 3, 2);
    g.fillStyle = '#0a0a10';
    g.fillRect(x + 21, y - 4, 7, 7);
    g.fillStyle = '#ff4ad0';
    g.fillRect(x + 24, y - 1, 1, 1);
    g.fillStyle = 'rgba(200,230,255,.35)';
    g.fillRect(x + 4, y - 6, 2, 12);
    g.fillRect(x + 20, y - 6, 1, 12);
    g.fillStyle = '#ffd24a';
    g.fillRect(x + 3, y + 9, w - 6, 1);
  },
  /** Roter Teppich und Bricks Bild (nach der Eröffnung als BRICKS). */
  carpet(g, x, y, w, h) {
    g.fillStyle = '#8a1a2a';
    g.fillRect(x + 1, y, w - 2, h);
    g.fillStyle = '#d8a83a';
    g.fillRect(x + 1, y, 1, h);
    g.fillRect(x + w - 2, y, 1, h);
  },
  photo(g, x, y) {
    rr(g, x - 1, y - 2, 18, 17, 1, '#d8a83a');
    rr(g, x + 1, y, 14, 13, 1, '#d8c8b0');
    g.fillStyle = '#c89a70';
    g.fillRect(x + 5, y + 2, 6, 6);
    g.fillStyle = '#1a1210';
    g.fillRect(x + 5, y + 1, 6, 2);
    g.fillStyle = '#0a0a10';
    g.fillRect(x + 4, y + 4, 8, 2);
    g.fillStyle = '#16161e';
    g.fillRect(x + 3, y + 8, 10, 5);
    g.fillStyle = '#ffffff';
    g.fillRect(x + 7, y + 8, 2, 3);
  },
  /** Boxsack an einer Kette (für Bodys Kraftprobe). */
  boxsack(g, x, y) {
    shadow(g, x + 2, y + 14, 12);
    g.fillStyle = '#8a8a9a';
    for (let i = 0; i < 4; i++) g.fillRect(x + 7, y - 14 + i * 4, 2, 3);
    rr(g, x + 3, y - 2, 10, 16, 4, '#8a1a24');
    rr(g, x + 4, y, 3, 11, 2, '#b8323e');
    g.fillStyle = '#2a0a10';
    g.fillRect(x + 3, y + 3, 10, 1);
    g.fillRect(x + 3, y + 10, 10, 1);
  },
  /** Neonschild an der Rückwand: BEIZ (nach Bricks Tod: BRICKS). */
  neon(g, x, y, w) {
    rr(g, x + 2, y + 2, w - 4, 12, 2, '#0a0614');
    g.strokeStyle = '#5ff2ff';
    g.lineWidth = 1;
    g.strokeRect(x + 2.5, y + 2.5, w - 5, 11);
    neonText(
      g,
      game.S?.flags?.brick_club ? 'BRICKS' : 'BEIZ',
      x + w / 2,
      y + 8,
      1,
      '#ffe0fa',
      '#ff4fd8',
    );
  },
  dance() {},
};

const VILLAGE = {
  /** Kräuterstube der Heilerin: Moosdach, Kräuterbündel unter der Traufe, Schild mit Blatt. */
  herb(g, px, py) {
    roof(g, px, py, 5, 2, '#5a7a3a', '#465f2c', '#33461f');
    const ey = py + 2 * TS;
    for (let i = 0; i < 5; i++) {
      const x = px + 6 + i * 16;
      g.fillStyle = '#5a3a22';
      g.fillRect(x, ey, 1, 3);
      g.fillStyle = ['#6a9a4a', '#a0a050', '#7ab060', '#b07ab0', '#6a9a4a'][i];
      g.beginPath();
      g.moveTo(x - 2.5, ey + 3);
      g.lineTo(x + 3.5, ey + 3);
      g.lineTo(x + 0.5, ey + 9);
      g.fill();
    }
    hangSign(g, px + 2.5 * TS + 18, ey + 14, '#e8e0c0', (x, y) => {
      g.fillStyle = '#4a8a3a';
      g.beginPath();
      g.ellipse(x, y, 3, 4.5, 0.6, 0, 7);
      g.fill();
      g.fillStyle = '#2a5a20';
      g.fillRect(x - 0.5, y - 3, 1, 6);
    });
  },
  /** Archiv der Wärter: Schieferdach mit Flammenfirst, Schild mit Buch. */
  archive(g, px, py) {
    roof(g, px, py, 5, 2, '#4a4a5e', '#36364a', '#262636');
    g.fillStyle = '#ffc860';
    g.beginPath();
    g.moveTo(px + 40, py - 8);
    g.quadraticCurveTo(px + 44, py - 3, px + 40, py + 1);
    g.quadraticCurveTo(px + 36, py - 3, px + 40, py - 8);
    g.fill();
    hangSign(g, px + 2.5 * TS + 18, py + 2 * TS + 4, '#d8d0c0', (x, y) => {
      g.fillStyle = '#7a2a2a';
      g.fillRect(x - 5, y - 3, 10, 7);
      g.fillStyle = '#f0e6c8';
      g.fillRect(x - 4, y - 2, 3.5, 5);
      g.fillRect(x + 0.5, y - 2, 3.5, 5);
    });
  },
  /** Waffenübungsplatz hinter dem Leuchtturm: Sand, Strohpuppen, Zielscheibe, Tor mit Schild. */
  armsyard(g, px, py) {
    const ix = px + TS,
      iy = py + TS;
    g.fillStyle = '#c9ad80';
    g.fillRect(ix, iy, 5 * TS, 3 * TS);
    g.fillStyle = 'rgba(120,84,46,.25)';
    for (let i = 0; i < 30; i++) g.fillRect(ix + ((i * 37) % 80), iy + ((i * 23) % 48), 1, 1);
    // zwei Strohpuppen
    for (const [dx, dy] of [
      [14, 22],
      [40, 30],
    ]) {
      g.fillStyle = '#6b4424';
      g.fillRect(ix + dx - 1, iy + dy - 4, 2, 12);
      g.fillStyle = '#d8b860';
      g.beginPath();
      g.ellipse(ix + dx, iy + dy - 2, 4, 5, 0, 0, 7);
      g.fill();
      g.fillStyle = '#c8a878';
      g.beginPath();
      g.arc(ix + dx, iy + dy - 9, 3, 0, 7);
      g.fill();
      g.fillStyle = '#7a5a2a';
      g.fillRect(ix + dx - 6, iy + dy - 4, 12, 1.5);
    }
    // Zielscheibe
    for (const [r, c] of [
      [6, '#e8dcc0'],
      [4.5, '#c0402a'],
      [3, '#e8dcc0'],
      [1.5, '#c0402a'],
    ]) {
      g.fillStyle = c;
      g.beginPath();
      g.arc(ix + 66, iy + 16, r, 0, 7);
      g.fill();
    }
    // Tor: zwei Pfosten, Querbalken mit gekreuzten Klingen
    const gx = px + 3 * TS,
      gy = py + 4 * TS;
    g.fillStyle = '#2a1a10';
    g.fillRect(gx + 2, gy + 2, 12, 14);
    g.fillStyle = '#6b4424';
    g.fillRect(gx - 2, gy - 10, 4, 26);
    g.fillRect(gx + 14, gy - 10, 4, 26);
    g.fillStyle = '#86603a';
    g.fillRect(gx - 4, gy - 12, 24, 5);
    g.strokeStyle = '#d8dce8';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(gx + 3, gy - 17);
    g.lineTo(gx + 13, gy - 9);
    g.moveTo(gx + 13, gy - 17);
    g.lineTo(gx + 3, gy - 9);
    g.stroke();
    g.fillStyle = '#c0402a';
    g.fillRect(gx + 6.5, gy - 8, 3, 6);
  },
  /** Steinbrunnen auf dem Dorfplatz (2×2 Kacheln). */
  fountain(g, px, py) {
    const cx0 = px + TS,
      cy0 = py + TS + 2;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    g.ellipse(cx0, cy0 + 9, 16, 6, 0, 0, 7);
    g.fill();
    g.fillStyle = '#7d7a86';
    g.beginPath();
    g.ellipse(cx0, cy0 + 3, 15, 10, 0, 0, 7);
    g.fill();
    g.fillStyle = '#a6a3b0';
    g.beginPath();
    g.ellipse(cx0, cy0, 15, 10, 0, 0, 7);
    g.fill();
    g.fillStyle = '#3f8fd0';
    g.beginPath();
    g.ellipse(cx0, cy0, 11.5, 7, 0, 0, 7);
    g.fill();
    g.fillStyle = '#6fc0f2';
    g.beginPath();
    g.ellipse(cx0 - 2, cy0 - 1.5, 7, 3.5, 0, 0, 7);
    g.fill();
    // Säule mit Schale
    g.fillStyle = '#8d8a97';
    g.fillRect(cx0 - 2, cy0 - 12, 4, 12);
    g.fillStyle = '#b8b5c2';
    g.beginPath();
    g.ellipse(cx0, cy0 - 12, 6, 2.6, 0, 0, 7);
    g.fill();
    g.fillStyle = '#6fc0f2';
    g.beginPath();
    g.ellipse(cx0, cy0 - 12.3, 4, 1.5, 0, 0, 7);
    g.fill();
    // ein paar Münzen glitzern am Grund
    g.fillStyle = '#ffd34d';
    g.fillRect(cx0 + 4, cy0 + 2, 1.6, 1.2);
    g.fillRect(cx0 - 6, cy0 + 3, 1.6, 1.2);
  },
  /** Straßenlaterne (1 Kachel). */
  lamp(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    g.ellipse(px + 8, py + 15, 4, 1.6, 0, 0, 7);
    g.fill();
    g.fillStyle = '#3b3442';
    g.fillRect(px + 7, py - 4, 2, 19);
    g.fillRect(px + 5, py + 13, 6, 2);
    g.fillStyle = '#2a2430';
    g.fillRect(px + 4, py - 11, 8, 2);
    g.fillRect(px + 5, py - 3, 6, 1.5);
    g.fillStyle = '#ffe08a';
    g.fillRect(px + 5, py - 9, 6, 6);
    g.fillStyle = '#fff6d0';
    g.fillRect(px + 6, py - 8, 2, 3);
  },
  /** Gemüsegarten mit Zaun und Vogelscheuche (4×3 Kacheln). */
  garden(g, px, py) {
    const W = 4 * TS,
      H = 3 * TS;
    g.fillStyle = '#7a5434';
    g.fillRect(px + 2, py + 4, W - 4, H - 6);
    g.fillStyle = '#6a462a';
    for (let r = 0; r < 4; r++) g.fillRect(px + 4, py + 9 + r * 10, W - 8, 3);
    // Kohl und Karotten
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 6; c++) {
        if (r === 1 && c === 3) continue;
        const x = px + 8 + c * 9,
          y = py + 8 + r * 10;
        if ((r + c) % 2) {
          g.fillStyle = '#3f9a3a';
          g.beginPath();
          g.arc(x, y, 3.2, 0, 7);
          g.fill();
          g.fillStyle = '#7bd06a';
          g.beginPath();
          g.arc(x - 0.8, y - 0.8, 1.6, 0, 7);
          g.fill();
        } else {
          g.fillStyle = '#ff8a2a';
          g.fillRect(x - 1, y - 1, 2, 2.5);
          g.fillStyle = '#4fbf3a';
          g.fillRect(x - 1.5, y - 4, 1, 3);
          g.fillRect(x + 0.5, y - 4, 1, 3);
        }
      }
    // Zaun rundherum
    g.fillStyle = '#c99a5e';
    g.fillRect(px, py + 3, W, 1.6);
    g.fillRect(px, py + H - 4, W, 1.6);
    g.fillRect(px, py + 3, 1.6, H - 6);
    g.fillRect(px + W - 1.6, py + 3, 1.6, H - 6);
    g.fillStyle = '#a87a44';
    for (let k = 0; k <= 8; k++) {
      g.fillRect(px + k * 8 - (k === 8 ? 2 : 0), py, 2, 7);
      g.fillRect(px + k * 8 - (k === 8 ? 2 : 0), py + H - 7, 2, 7);
    }
    for (let k = 1; k < 6; k++) {
      g.fillRect(px, py + k * 8, 2, 4);
      g.fillRect(px + W - 2, py + k * 8, 2, 4);
    }
    // Vogelscheuche
    const sx = px + 8 + 3 * 9,
      sy = py + 18;
    g.fillStyle = '#6b4424';
    g.fillRect(sx - 1, sy - 6, 2, 14);
    g.fillRect(sx - 8, sy - 2, 16, 2);
    g.fillStyle = '#c4473a';
    g.fillRect(sx - 4, sy - 3, 8, 7);
    g.fillStyle = '#f0d9a0';
    g.beginPath();
    g.arc(sx, sy - 8, 3.4, 0, 7);
    g.fill();
    g.fillStyle = '#8a6a2a';
    g.fillRect(sx - 5, sy - 12, 10, 2);
    g.fillRect(sx - 3, sy - 15, 6, 3);
    g.fillStyle = '#2a1a10';
    g.fillRect(sx - 1.6, sy - 9, 1, 1);
    g.fillRect(sx + 0.8, sy - 9, 1, 1);
  },
  /** Laden: gestreifte Markise über der Front, Schild mit Münzbeutel. */
  shop(g, px, py) {
    roof(g, px, py, 5, 2, '#3f7fc0', '#2c5f94', '#1f4670');
    const ay = py + 2 * TS;
    for (let i = 0; i < 10; i++) {
      g.fillStyle = i % 2 ? '#fff6e0' : '#d84a4a';
      g.fillRect(px + i * 8, ay, 8, 7);
      g.beginPath();
      g.arc(px + i * 8 + 4, ay + 7, 4, 0, Math.PI);
      g.fill();
    }
    g.fillStyle = 'rgba(0,0,0,.18)';
    g.fillRect(px, ay + 11, 80, 3);
    hangSign(g, px + 2.5 * TS + 18, ay + 14, '#f0e2b0', (x, y) => {
      g.fillStyle = '#c88a1a';
      g.beginPath();
      g.arc(x, y + 1, 3.5, 0, 7);
      g.fill();
      g.fillRect(x - 1.5, y - 4, 3, 2);
      g.fillStyle = '#ffd24a';
      g.fillRect(x - 0.5, y - 1, 1, 3);
    });
  },
  /** Marktstand: Holztheke mit Obstkisten und gestreiftem Dach. */
  stall(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.2)';
    g.fillRect(px + 1, py + 28, 30, 4);
    g.fillStyle = '#6b4424';
    g.fillRect(px + 2, py + 4, 2, 24);
    g.fillRect(px + 28, py + 4, 2, 24);
    g.fillStyle = '#9a6a3a';
    g.fillRect(px + 1, py + 17, 30, 11);
    g.fillStyle = '#7a4e2a';
    g.fillRect(px + 1, py + 17, 30, 2);
    const fruit = ['#e04a3a', '#f0b030', '#7ac040', '#a050c0'];
    for (let i = 0; i < 4; i++) {
      g.fillStyle = '#c09060';
      g.fillRect(px + 3 + i * 7, py + 12, 6, 5);
      g.fillStyle = fruit[i];
      for (let j = 0; j < 3; j++) {
        g.beginPath();
        g.arc(px + 4.5 + i * 7 + j * 1.5, py + 11.5 - (j % 2), 1.6, 0, 7);
        g.fill();
      }
    }
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 ? '#fff6e0' : '#3f9a5a';
      g.fillRect(px + i * 8, py, 8, 6);
      g.beginPath();
      g.arc(px + i * 8 + 4, py + 6, 4, 0, Math.PI);
      g.fill();
    }
  },
  /** Schmiede: Schieferdach, Kamin, Schild mit Amboss. */
  smithy(g, px, py) {
    roof(g, px, py, 5, 2, '#5a5f6e', '#41454f', '#2c2f38');
    g.fillStyle = '#6e5a4a';
    g.fillRect(px + 60, py - 10, 10, 18);
    g.fillStyle = '#4a3a30';
    g.fillRect(px + 58, py - 12, 14, 4);
    hangSign(g, px + 2.5 * TS + 18, py + 2 * TS + 4, '#d8d0c0', (x, y) => {
      g.fillStyle = '#3a3e48';
      g.fillRect(x - 5, y - 2, 10, 3);
      g.fillRect(x - 2, y + 1, 4, 2);
      g.fillRect(x - 4, y + 3, 8, 1.5);
      g.fillRect(x + 4, y - 1, 2, 1.5);
    });
  },
  /** Esse (2×2) und Amboss davor. */
  forge(g, px, py) {
    const fx = px + TS,
      fy = py;
    g.fillStyle = 'rgba(0,0,0,.22)';
    g.fillRect(fx + 1, fy + 28, 30, 4);
    g.fillStyle = '#7a7480';
    g.fillRect(fx + 2, fy + 6, 28, 22);
    g.fillStyle = '#5a5460';
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 4; c++) g.fillRect(fx + 2 + c * 7 + (r % 2) * 3, fy + 6 + r * 4.4, 1, 4);
    g.fillStyle = '#3a3036';
    g.beginPath();
    g.roundRect(fx + 8, fy + 14, 16, 12, [7, 7, 0, 0]);
    g.fill();
    g.fillStyle = '#ff7a2a';
    g.fillRect(fx + 10, fy + 20, 12, 6);
    g.fillStyle = '#ffd24a';
    g.fillRect(fx + 12, fy + 22, 8, 4);
    // Amboss
    const ax = px,
      ay = py + TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(ax + 2, ay + 13, 12, 3);
    g.fillStyle = '#6b4424';
    g.fillRect(ax + 4, ay + 9, 8, 5);
    g.fillStyle = '#3a3e48';
    g.fillRect(ax + 1, ay + 4, 13, 4);
    g.fillRect(ax + 5, ay + 8, 6, 2);
    g.fillRect(ax + 13, ay + 5, 3, 2);
    g.fillStyle = '#8a90a0';
    g.fillRect(ax + 1, ay + 4, 13, 1);
  },
  /** Die BEIZ: altes Fachwerkhaus mit viel zu modernem Neonschild, Fässer, Bänke. */
  tavern(g, px, py) {
    roof(g, px, py, 7, 2, '#3f7a3a', '#2c5a2a', '#1f441e');
    // Fachwerk auf den Wänden
    g.fillStyle = '#7a4e2a';
    for (let i = 0; i <= 7; i++)
      g.fillRect(px + i * TS - (i === 7 ? 2 : 0), py + 2 * TS, 2, 2 * TS);
    g.fillRect(px, py + 3 * TS - 1, 7 * TS, 2);
    // Neonschild „BEIZ“ über der Tür – gehört eigentlich in eine andere Zeit
    const nx = px + 3.5 * TS,
      ny = py + 2 * TS + 7;
    g.fillStyle = '#1a1024';
    g.beginPath();
    g.roundRect(nx - 19, ny - 8, 38, 14, 3);
    g.fill();
    // Pixelbuchstaben statt Schrift: auf dem Handy scharf und lesbar
    neonText(g, 'BEIZ', nx, ny - 0.5, 1, '#ffe0fa', '#ff4fd8');
    g.strokeStyle = '#5ff2ff';
    g.lineWidth = 1;
    g.strokeRect(nx - 18.5, ny - 7.5, 37, 13);
    // rotes Absperrseil vor der Tür
    g.fillStyle = '#c8c8d0';
    g.fillRect(px + 2 * TS + 6, py + 3 * TS + 6, 2, 9);
    g.fillRect(px + 5 * TS + 8, py + 3 * TS + 6, 2, 9);
    g.strokeStyle = '#d0203a';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(px + 2 * TS + 7, py + 3 * TS + 7);
    g.quadraticCurveTo(px + 2.5 * TS + 4, py + 3 * TS + 12, px + 3 * TS, py + 3 * TS + 8);
    g.moveTo(px + 4 * TS, py + 3 * TS + 8);
    g.quadraticCurveTo(px + 4.5 * TS + 4, py + 3 * TS + 12, px + 5 * TS + 9, py + 3 * TS + 7);
    g.stroke();
    // Laternen neben der Tür
    for (const lx of [2.3, 4.7]) {
      g.fillStyle = '#3a2a1a';
      g.fillRect(px + lx * TS - 2, py + 3 * TS + 2, 5, 7);
      g.fillStyle = '#ffd77a';
      g.fillRect(px + lx * TS - 1, py + 3 * TS + 3, 3, 5);
    }
    // Fässer und Bierbänke
    const barrel = (x, y) => {
      g.fillStyle = '#8a5a30';
      g.beginPath();
      g.roundRect(x, y, 10, 12, 3);
      g.fill();
      g.fillStyle = '#4a3020';
      g.fillRect(x, y + 3, 10, 1.5);
      g.fillRect(x, y + 8, 10, 1.5);
    };
    barrel(px + 7 * TS + 3, py + 2 * TS + 2);
    const bench = (x, y) => {
      g.fillStyle = 'rgba(0,0,0,.2)';
      g.fillRect(x + 1, y + 13, 14, 3);
      g.fillStyle = '#9a6a3a';
      g.fillRect(x + 1, y + 4, 14, 7);
      g.fillStyle = '#6b4424';
      g.fillRect(x + 2, y + 11, 2, 3);
      g.fillRect(x + 12, y + 11, 2, 3);
      g.fillStyle = '#e8c66a';
      g.fillRect(x + 4, y + 2, 3, 4);
      g.fillRect(x + 10, y + 2, 3, 4);
      g.fillStyle = '#fff6e0';
      g.fillRect(x + 4, y + 1, 3, 1.5);
      g.fillRect(x + 10, y + 1, 3, 1.5);
    };
    bench(px - TS, py + 3 * TS);
    bench(px + 7 * TS, py + 3 * TS);
  },
};

/** Bauwerke der Steinzeit (Ur-Dorf und Mammuthöhle). */
const STONE = {
  /** Hütte aus Fellen über einem Gerüst aus Stangen und Mammutknochen (3×3). */
  hut(g, px, py) {
    const W = 3 * TS,
      H = 3 * TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    g.ellipse(px + W / 2, py + H - 3, W / 2, 5, 0, 0, 7);
    g.fill();
    // Fellkuppel
    const dome = (c, inset) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(px + 2 + inset, py + H - 3);
      g.quadraticCurveTo(px + W / 2, py - 10 + inset * 2, px + W - 2 - inset, py + H - 3);
      g.closePath();
      g.fill();
    };
    dome('#6a4426', 0);
    dome('#8a5a32', 3);
    dome('#a8743e', 9);
    // Fellflecken und Nähte
    g.fillStyle = 'rgba(60,34,16,.55)';
    for (let k = 0; k < 7; k++) {
      const a = hash(px + k, py),
        b = hash(py + k, px);
      g.beginPath();
      g.ellipse(px + 8 + a * (W - 16), py + 12 + b * (H - 22), 2.5, 1.6, a * 3, 0, 7);
      g.fill();
    }
    // Stangen ragen oben heraus
    g.strokeStyle = '#4a2e18';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(px + W / 2 - 3, py + 2);
    g.lineTo(px + W / 2 - 8, py - 9);
    g.moveTo(px + W / 2 + 3, py + 2);
    g.lineTo(px + W / 2 + 8, py - 9);
    g.stroke();
    // Mammut-Stoßzähne als Eingangsbogen
    g.strokeStyle = '#f4ecd8';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(px + W / 2 - 9, py + H - 2);
    g.quadraticCurveTo(px + W / 2 - 11, py + H - 22, px + W / 2 - 1, py + H - 24);
    g.moveTo(px + W / 2 + 9, py + H - 2);
    g.quadraticCurveTo(px + W / 2 + 11, py + H - 22, px + W / 2 + 1, py + H - 24);
    g.stroke();
    // dunkler Eingang
    g.fillStyle = '#24140a';
    g.beginPath();
    g.moveTo(px + W / 2 - 7, py + H - 2);
    g.quadraticCurveTo(px + W / 2, py + H - 26, px + W / 2 + 7, py + H - 2);
    g.closePath();
    g.fill();
  },
  /** Feuerplatz mit Steinkreis und Holzstapel (2×2). */
  firepit(g, px, py) {
    const cx0 = px + TS,
      cy0 = py + TS + 4;
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.beginPath();
    g.ellipse(cx0, cy0 + 2, 15, 9, 0, 0, 7);
    g.fill();
    g.fillStyle = '#3a2a20';
    g.beginPath();
    g.ellipse(cx0, cy0, 11, 7, 0, 0, 7);
    g.fill();
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      g.fillStyle = k % 2 ? '#8a8494' : '#a6a1ae';
      g.beginPath();
      g.ellipse(cx0 + Math.cos(a) * 13, cy0 + Math.sin(a) * 8, 3.4, 2.6, 0, 0, 7);
      g.fill();
    }
    g.strokeStyle = '#6a4424';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(cx0 - 7, cy0 + 3);
    g.lineTo(cx0 + 6, cy0 - 4);
    g.moveTo(cx0 + 7, cy0 + 3);
    g.lineTo(cx0 - 6, cy0 - 4);
    g.moveTo(cx0, cy0 + 4);
    g.lineTo(cx0, cy0 - 6);
    g.stroke();
  },
  /** Felswand mit Höhlenmalerei (3×2). */
  paintrock(g, px, py) {
    const W = 3 * TS,
      H = 2 * TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + H - 3, W - 4, 4);
    g.fillStyle = '#7a7080';
    g.beginPath();
    g.roundRect(px, py - 8, W, H + 6, [10, 14, 4, 4]);
    g.fill();
    g.fillStyle = '#9a90a2';
    g.beginPath();
    g.roundRect(px + 3, py - 5, W - 6, H - 2, [8, 12, 3, 3]);
    g.fill();
    // Malereien: Mammut, Jäger, Sonne, Handabdruck
    g.fillStyle = '#a0401e';
    g.beginPath();
    g.ellipse(px + 14, py + 6, 7, 5, 0, 0, 7);
    g.fill();
    g.fillRect(px + 8, py + 9, 2, 6);
    g.fillRect(px + 17, py + 9, 2, 6);
    g.fillRect(px + 6, py + 4, 2, 9);
    g.strokeStyle = '#a0401e';
    g.lineWidth = 1.2;
    g.beginPath();
    for (const hx of [30, 36]) {
      g.moveTo(px + hx, py + 2);
      g.lineTo(px + hx, py + 9);
      g.moveTo(px + hx - 3, py + 15);
      g.lineTo(px + hx, py + 9);
      g.lineTo(px + hx + 3, py + 15);
      g.moveTo(px + hx - 3, py + 5);
      g.lineTo(px + hx + 4, py + 3);
    }
    g.stroke();
    g.beginPath();
    g.arc(px + 30, py + 0, 1.8, 0, 7);
    g.arc(px + 36, py + 0, 1.8, 0, 7);
    g.fill();
    g.fillStyle = '#e0a020';
    g.beginPath();
    g.arc(px + 42, py - 1, 3, 0, 7);
    g.fill();
    g.fillStyle = '#f0f0e0';
    g.globalAlpha = 0.75;
    g.fillRect(px + 22, py + 15, 4, 5);
    g.fillRect(px + 21, py + 12, 1, 4);
    g.fillRect(px + 23, py + 11, 1, 4);
    g.fillRect(px + 25, py + 12, 1, 4);
    g.globalAlpha = 1;
  },
  /** Hinkelstein (1 Kachel, ragt nach oben). */
  menhir(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    g.ellipse(px + 8, py + 14, 6, 2.2, 0, 0, 7);
    g.fill();
    g.fillStyle = '#7d7888';
    g.beginPath();
    g.moveTo(px + 3, py + 14);
    g.quadraticCurveTo(px + 2, py - 6, px + 8, py - 12);
    g.quadraticCurveTo(px + 14, py - 6, px + 13, py + 14);
    g.closePath();
    g.fill();
    g.fillStyle = '#a19cae';
    g.beginPath();
    g.moveTo(px + 5, py + 12);
    g.quadraticCurveTo(px + 4, py - 4, px + 8, py - 9);
    g.lineTo(px + 8, py + 12);
    g.closePath();
    g.fill();
    g.fillStyle = '#5a9a4a';
    g.fillRect(px + 9, py + 4, 3, 2);
    g.fillRect(px + 4, py + 9, 2, 2);
  },
  /** Knochen im Gras (Deko, begehbar). */
  bones(g, px, py) {
    g.strokeStyle = '#efe6cf';
    g.lineCap = 'round';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(px + 3, py + 11);
    g.lineTo(px + 12, py + 7);
    g.moveTo(px + 5, py + 5);
    g.lineTo(px + 10, py + 13);
    g.stroke();
    g.fillStyle = '#efe6cf';
    for (const [x, y] of [
      [3, 11],
      [12, 7],
      [5, 5],
      [10, 13],
    ]) {
      g.beginPath();
      g.arc(px + x, py + y, 1.6, 0, 7);
      g.fill();
    }
    g.lineCap = 'butt';
  },
  /** Eingang der Mammuthöhle: Felsmassiv mit Mammutschädel über dem Loch (7×4). */
  mamcave(g, px, py) {
    const W = 7 * TS,
      H = 4 * TS;
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.fillRect(px + 4, py + H - 4, W - 8, 6);
    g.fillStyle = '#5e5868';
    g.beginPath();
    g.moveTo(px - 4, py + H);
    g.lineTo(px + 6, py + 6);
    g.lineTo(px + 30, py - 12);
    g.lineTo(px + 62, py - 16);
    g.lineTo(px + 92, py - 8);
    g.lineTo(px + W + 4, py + 10);
    g.lineTo(px + W + 6, py + H);
    g.closePath();
    g.fill();
    g.fillStyle = '#7a7488';
    g.beginPath();
    g.moveTo(px + 8, py + H - 4);
    g.lineTo(px + 14, py + 10);
    g.lineTo(px + 34, py - 6);
    g.lineTo(px + 60, py - 10);
    g.lineTo(px + 86, py - 2);
    g.lineTo(px + W - 6, py + 14);
    g.lineTo(px + W - 4, py + H - 4);
    g.closePath();
    g.fill();
    // Höhlenloch
    g.fillStyle = '#0c0a10';
    g.beginPath();
    g.moveTo(px + 3 * TS - 6, py + H);
    g.quadraticCurveTo(px + 3.5 * TS, py + 18, px + 4 * TS + 6, py + H);
    g.closePath();
    g.fill();
    // Mammutschädel mit Stoßzähnen
    const sx = px + 3.5 * TS,
      sy = py + 14;
    g.fillStyle = '#e8dec4';
    g.beginPath();
    g.ellipse(sx, sy, 11, 8, 0, 0, 7);
    g.fill();
    g.fillStyle = '#2a2018';
    g.beginPath();
    g.ellipse(sx - 5, sy - 1, 2.6, 2, 0, 0, 7);
    g.ellipse(sx + 5, sy - 1, 2.6, 2, 0, 0, 7);
    g.fill();
    g.strokeStyle = '#f6f0e0';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(sx - 6, sy + 5);
    g.quadraticCurveTo(sx - 22, sy + 16, sx - 18, sy - 2);
    g.moveTo(sx + 6, sy + 5);
    g.quadraticCurveTo(sx + 22, sy + 16, sx + 18, sy - 2);
    g.stroke();
  },
};

/** Bauwerke der Antike (Polis Lumeria und Labyrinth). */
const ANTI = {
  /** Tempel mit Giebel und sechs Säulen (7×4). */
  parthenon(g, px, py) {
    const W = 7 * TS,
      H = 4 * TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + H - 3, W - 4, 5);
    // Stufen
    for (let k = 0; k < 3; k++) {
      g.fillStyle = k % 2 ? '#d8d2c2' : '#ece6d8';
      g.fillRect(px - 2 + k * 2, py + H - 6 - k * 4, W + 4 - k * 4, 4);
    }
    // Cella (dunkler Innenraum)
    g.fillStyle = '#6a5e50';
    g.fillRect(px + 8, py + 6, W - 16, H - 18);
    g.fillStyle = '#ffcf60';
    g.globalAlpha = 0.5;
    g.fillRect(px + W / 2 - 4, py + 22, 8, 10);
    g.globalAlpha = 1;
    // Säulen
    for (let k = 0; k < 6; k++) {
      const x0 = px + 5 + k * ((W - 16) / 5);
      g.fillStyle = '#f4f0e6';
      g.fillRect(x0, py + 4, 6, H - 16);
      g.fillStyle = '#cfc8b6';
      g.fillRect(x0 + 4, py + 4, 2, H - 16);
      g.fillRect(x0 + 2, py + 6, 0.8, H - 20);
      g.fillStyle = '#e4ddcc';
      g.fillRect(x0 - 1, py + 2, 8, 3);
      g.fillRect(x0 - 1, py + H - 13, 8, 2);
    }
    // Gebälk und Giebel
    g.fillStyle = '#e8e2d2';
    g.fillRect(px - 2, py - 3, W + 4, 6);
    g.fillStyle = '#c84a3a';
    g.fillRect(px - 2, py + 1, W + 4, 1.5);
    g.fillStyle = '#f4f0e6';
    g.beginPath();
    g.moveTo(px - 4, py - 3);
    g.lineTo(px + W / 2, py - 20);
    g.lineTo(px + W + 4, py - 3);
    g.closePath();
    g.fill();
    g.fillStyle = '#d6cfbd';
    g.beginPath();
    g.moveTo(px + 6, py - 5);
    g.lineTo(px + W / 2, py - 15);
    g.lineTo(px + W - 6, py - 5);
    g.closePath();
    g.fill();
    // goldene Sonne im Giebel
    g.fillStyle = '#e0b040';
    g.beginPath();
    g.arc(px + W / 2, py - 9, 3, 0, 7);
    g.fill();
  },
  /** Wohnhaus mit weißen Wänden und rotem Ziegeldach (4×3). */
  domus(g, px, py) {
    const W = 4 * TS,
      H = 3 * TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + H - 3, W - 4, 4);
    g.fillStyle = '#f2ece0';
    g.fillRect(px + 2, py + 14, W - 4, H - 15);
    g.fillStyle = '#ddd5c4';
    g.fillRect(px + 2, py + H - 5, W - 4, 4);
    // Dach
    g.fillStyle = '#b84a2e';
    g.beginPath();
    g.moveTo(px - 2, py + 16);
    g.lineTo(px + 8, py + 2);
    g.lineTo(px + W - 8, py + 2);
    g.lineTo(px + W + 2, py + 16);
    g.closePath();
    g.fill();
    g.strokeStyle = '#8a3420';
    g.lineWidth = 1;
    for (let k = 0; k < 7; k++) {
      g.beginPath();
      g.moveTo(px + 6 + k * 9, py + 3);
      g.lineTo(px + 1 + k * 10, py + 15);
      g.stroke();
    }
    g.fillStyle = '#d8643e';
    g.fillRect(px + 8, py + 1, W - 16, 2);
    // Tür und Fenster
    g.fillStyle = '#5a3a22';
    g.beginPath();
    g.roundRect(px + W / 2 - 5, py + H - 17, 10, 16, [5, 5, 0, 0]);
    g.fill();
    g.fillStyle = '#3a4a6a';
    g.fillRect(px + 8, py + 22, 6, 5);
    g.fillRect(px + W - 14, py + 22, 6, 5);
    // Blumenkübel
    g.fillStyle = '#c8603a';
    g.fillRect(px + 4, py + H - 7, 5, 5);
    g.fillStyle = '#e04a7a';
    g.fillRect(px + 4, py + H - 10, 2, 2);
    g.fillRect(px + 7, py + H - 9, 2, 2);
  },
  /** Bronzestatue auf Sockel (1 Kachel, ragt hoch). */
  statue(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px - 1, py + 13, 18, 4);
    g.fillStyle = '#e8e2d2';
    g.fillRect(px - 1, py + 4, 18, 11);
    g.fillStyle = '#c8c0ae';
    g.fillRect(px - 1, py + 12, 18, 3);
    g.fillStyle = '#4a8a7a';
    g.fillRect(px + 5, py - 8, 6, 12);
    g.fillRect(px + 3, py - 7, 2, 7);
    g.fillRect(px + 11, py - 16, 2, 10);
    g.beginPath();
    g.arc(px + 8, py - 11, 3.4, 0, 7);
    g.fill();
    g.fillStyle = '#7ac0a8';
    g.fillRect(px + 6, py - 7, 1.5, 9);
    g.fillStyle = '#ffcf60';
    g.beginPath();
    g.arc(px + 12, py - 18, 2.4, 0, 7);
    g.fill();
  },
  /** Einzelne Säule (1 Kachel). */
  column(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    g.ellipse(px + 8, py + 14, 7, 2.4, 0, 0, 7);
    g.fill();
    g.fillStyle = '#dcd5c4';
    g.fillRect(px + 2, py + 11, 12, 4);
    g.fillStyle = '#f4f0e6';
    g.fillRect(px + 4, py - 10, 8, 22);
    g.fillStyle = '#cfc8b6';
    g.fillRect(px + 10, py - 10, 2, 22);
    g.fillRect(px + 6.5, py - 8, 0.8, 18);
    g.fillStyle = '#e8e2d2';
    g.fillRect(px + 2, py - 13, 12, 3);
  },
  /** Bemalte Amphore (1 Kachel). */
  amphora(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    g.ellipse(px + 8, py + 14, 5, 2, 0, 0, 7);
    g.fill();
    g.fillStyle = '#c8642e';
    g.beginPath();
    g.ellipse(px + 8, py + 6, 5, 7, 0, 0, 7);
    g.fill();
    g.fillRect(px + 6, py - 4, 4, 5);
    g.fillRect(px + 5, py - 5, 6, 1.5);
    g.fillRect(px + 6.5, py + 12, 3, 2);
    g.strokeStyle = '#c8642e';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(px + 4, py, 2, 1.5, 4.7);
    g.arc(px + 12, py, 2, -1.6, 1.6);
    g.stroke();
    g.fillStyle = '#2a1a10';
    g.fillRect(px + 3.5, py + 4, 9, 3);
    g.fillStyle = '#c8642e';
    g.fillRect(px + 5, py + 4.6, 1.4, 1.8);
    g.fillRect(px + 8, py + 4.6, 1.4, 1.8);
    g.fillRect(px + 11, py + 4.6, 1, 1.8);
  },
  /** Zypresse (1 Kachel, schlank und hoch). */
  cypress(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.22)';
    g.beginPath();
    g.ellipse(px + 8, py + 14, 6, 2.4, 0, 0, 7);
    g.fill();
    g.fillStyle = '#5a3c22';
    g.fillRect(px + 7, py + 9, 2, 6);
    g.fillStyle = '#1f6a3a';
    g.beginPath();
    g.ellipse(px + 8, py - 2, 5, 13, 0, 0, 7);
    g.fill();
    g.fillStyle = '#2f8a4a';
    g.beginPath();
    g.ellipse(px + 6.5, py - 4, 2.6, 10, 0, 0, 7);
    g.fill();
  },
  /** Zuschauertribüne am Stadion (9×1). */
  stand(g, px, py) {
    const W = 9 * TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px, py + 13, W, 4);
    for (let k = 0; k < 3; k++) {
      g.fillStyle = k % 2 ? '#d8d2c2' : '#ece6d8';
      g.fillRect(px, py - 10 + k * 8, W, 8);
    }
    // Zuschauer
    const cols = ['#c8402a', '#3a7ac0', '#e0b050', '#f2efe6', '#6a9a3a'];
    for (let k = 0; k < 20; k++) {
      const x0 = px + 4 + k * 7 + (k % 2) * 2;
      const y0 = py - 13 + (k % 3) * 8;
      g.fillStyle = cols[k % 5];
      g.fillRect(x0, y0 + 2, 4, 4);
      g.fillStyle = '#e8b890';
      g.beginPath();
      g.arc(x0 + 2, y0, 2, 0, 7);
      g.fill();
    }
  },
  /** Eingang zum Labyrinth: Torbau mit Stierhörnern (9×4). */
  labyrinth(g, px, py) {
    const W = 9 * TS,
      H = 4 * TS;
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.fillRect(px + 2, py + H - 3, W - 4, 5);
    g.fillStyle = '#b8a888';
    g.fillRect(px, py - 4, W, H + 2);
    // Mäander-Fries
    g.fillStyle = '#8a7a5a';
    g.fillRect(px, py - 4, W, 7);
    g.fillStyle = '#e0d4b4';
    for (let k = 0; k < W / 8; k++) {
      const x0 = px + k * 8;
      g.fillRect(x0 + 1, py - 3, 5, 1);
      g.fillRect(x0 + 5, py - 3, 1, 4);
      g.fillRect(x0 + 2, py, 4, 1);
      g.fillRect(x0 + 2, py - 2, 1, 2);
    }
    // Quadermauer
    g.fillStyle = 'rgba(80,64,40,.35)';
    for (let r = 0; r < 6; r++)
      for (let c = 0; c < 9; c++) g.fillRect(px + c * 16 + (r % 2) * 8, py + 5 + r * 9, 15, 0.8);
    // dunkles Tor
    g.fillStyle = '#120c08';
    g.beginPath();
    g.roundRect(px + 4 * TS - 4, py + 22, TS + 8, H - 22, [10, 10, 0, 0]);
    g.fill();
    // Stierhörner über dem Tor
    g.strokeStyle = '#f0e6d0';
    g.lineWidth = 3.5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(px + W / 2 - 4, py + 16);
    g.quadraticCurveTo(px + W / 2 - 22, py + 14, px + W / 2 - 20, py - 2);
    g.moveTo(px + W / 2 + 4, py + 16);
    g.quadraticCurveTo(px + W / 2 + 22, py + 14, px + W / 2 + 20, py - 2);
    g.stroke();
    g.lineCap = 'butt';
    g.fillStyle = '#8a4a2a';
    g.beginPath();
    g.arc(px + W / 2, py + 15, 5, 0, 7);
    g.fill();
    // Fackeln
    for (const fx of [px + 3 * TS - 2, px + 6 * TS + 2]) {
      g.fillStyle = '#5a3a22';
      g.fillRect(fx - 1, py + 30, 3, 10);
      g.fillStyle = '#ffb040';
      g.beginPath();
      g.ellipse(fx + 0.5, py + 27, 2.6, 4, 0, 0, 7);
      g.fill();
    }
  },
};

/** Bauwerke der Seefahrt (Hafenstadt Lumenhafen und Nebelgrotte). */
const SEA = {
  /** Galeone vor Anker (7×4, liegt im Wasser). */
  galleon(g, px, py) {
    const W = 7 * TS,
      H = 4 * TS;
    // Wasserlinie
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.beginPath();
    g.ellipse(px + W / 2, py + H - 6, W / 2 + 2, 5, 0, 0, 7);
    g.fill();
    // Rumpf
    g.fillStyle = '#5a3418';
    g.beginPath();
    g.moveTo(px - 4, py + 26);
    g.lineTo(px + W + 6, py + 22);
    g.lineTo(px + W - 8, py + H - 6);
    g.lineTo(px + 8, py + H - 6);
    g.closePath();
    g.fill();
    g.fillStyle = '#7a4a24';
    g.fillRect(px + 4, py + 30, W - 10, 3);
    g.fillStyle = '#e0b050';
    g.fillRect(px + 2, py + 26, W, 1.5);
    // Kanonenluken
    g.fillStyle = '#1a1008';
    for (let k = 0; k < 6; k++) g.fillRect(px + 12 + k * 14, py + 36, 4, 3);
    // Heckaufbau
    g.fillStyle = '#6a3e1c';
    g.fillRect(px - 2, py + 14, 22, 13);
    g.fillStyle = '#ffd77a';
    g.fillRect(px + 2, py + 17, 3, 3);
    g.fillRect(px + 8, py + 17, 3, 3);
    g.fillRect(px + 14, py + 17, 3, 3);
    // Masten und Segel
    for (const [mx, h] of [
      [40, 52],
      [76, 44],
    ]) {
      g.fillStyle = '#4a2e18';
      g.fillRect(px + mx, py + 26 - h, 2.5, h);
      // Segel eingerollt: Kein Schiff läuft aus
      for (const dy of [30, 46]) {
        g.fillStyle = '#4a2e18';
        g.fillRect(px + mx - 15, py + dy - h, 32, 1.6);
        g.fillStyle = '#f6f1e2';
        g.beginPath();
        g.roundRect(px + mx - 14, py + dy + 1 - h, 30, 5, 2.5);
        g.fill();
        g.fillStyle = 'rgba(120,96,60,.7)';
        for (let k = 0; k < 4; k++) g.fillRect(px + mx - 9 + k * 7, py + dy + 1 - h, 1, 5);
      }
    }
    // Wimpel
    g.fillStyle = '#c83a2a';
    g.beginPath();
    g.moveTo(px + 42, py - 26);
    g.lineTo(px + 54, py - 23);
    g.lineTo(px + 42, py - 20);
    g.fill();
    // Bugspriet
    g.strokeStyle = '#4a2e18';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(px + W - 2, py + 22);
    g.lineTo(px + W + 18, py + 10);
    g.stroke();
  },
  /** Kontor (Handelshaus) mit Giebeln und Wappen (5×4). */
  kontor(g, px, py) {
    const W = 5 * TS,
      H = 4 * TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + H - 3, W - 4, 4);
    g.fillStyle = '#d8b878';
    g.fillRect(px, py + 10, W, H - 10);
    g.fillStyle = '#c8a868';
    g.fillRect(px, py + H - 6, W, 6);
    // Treppengiebel
    g.fillStyle = '#b8483a';
    for (let k = 0; k < 4; k++) g.fillRect(px + k * 6, py + 10 - k * 5, W - k * 12, 5);
    g.fillStyle = '#d8b878';
    g.fillRect(px + 30, py - 8, 20, 6);
    // Fenster in zwei Reihen
    g.fillStyle = '#2a3a5a';
    for (let r = 0; r < 2; r++)
      for (let c = 0; c < 4; c++) {
        if (r === 1 && (c === 1 || c === 2)) continue;
        g.fillRect(px + 7 + c * 18, py + 16 + r * 18, 8, 10);
        g.fillStyle = '#f4f1e8';
        g.fillRect(px + 7 + c * 18, py + 20 + r * 18, 8, 1);
        g.fillStyle = '#2a3a5a';
      }
    // Tor und Wappen
    g.fillStyle = '#4a2a14';
    g.beginPath();
    g.roundRect(px + W / 2 - 9, py + H - 22, 18, 22, [9, 9, 0, 0]);
    g.fill();
    g.fillStyle = '#e0b050';
    g.beginPath();
    g.arc(px + W / 2, py + 6, 5, 0, 7);
    g.fill();
    g.fillStyle = '#2a4a8a';
    g.fillRect(px + W / 2 - 1, py + 2, 2, 8);
  },
  /** Erfinderwerkstatt mit Windrad und Zahnrad (4×3). */
  workshop(g, px, py) {
    const W = 4 * TS,
      H = 3 * TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + H - 3, W - 4, 4);
    g.fillStyle = '#8a6a4a';
    g.fillRect(px + 2, py + 12, W - 4, H - 12);
    g.fillStyle = '#6a4a2a';
    for (let k = 0; k < 6; k++) g.fillRect(px + 2 + k * 11, py + 12, 1.2, H - 12);
    g.fillStyle = '#4a5a6a';
    g.beginPath();
    g.moveTo(px - 2, py + 14);
    g.lineTo(px + W / 2, py);
    g.lineTo(px + W + 2, py + 14);
    g.closePath();
    g.fill();
    // großes Zahnrad an der Wand
    const gx = px + 14,
      gy = py + 28;
    g.fillStyle = '#c8a040';
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      g.fillRect(gx + Math.cos(a) * 7 - 1.5, gy + Math.sin(a) * 7 - 1.5, 3, 3);
    }
    g.beginPath();
    g.arc(gx, gy, 6, 0, 7);
    g.fill();
    g.fillStyle = '#6a4a2a';
    g.beginPath();
    g.arc(gx, gy, 2, 0, 7);
    g.fill();
    // Tür und Fenster mit Bauplan
    g.fillStyle = '#3a2414';
    g.fillRect(px + W - 22, py + H - 18, 11, 18);
    g.fillStyle = '#e8e0c8';
    g.fillRect(px + 28, py + 18, 8, 7);
    g.strokeStyle = '#3a6aaa';
    g.lineWidth = 0.6;
    g.strokeRect(px + 29, py + 19, 6, 5);
    // Windrad auf dem Dach
    g.fillStyle = '#4a2e18';
    g.fillRect(px + W - 12, py - 14, 2, 16);
    g.fillStyle = '#f4f1e8';
    for (const [dx, dy] of [
      [-8, -1],
      [2, -1],
      [-1, -9],
      [-1, 1],
    ])
      g.fillRect(px + W - 11 + dx, py - 15 + dy, dx ? 7 : 2, dx ? 2 : 7);
  },
  /** Bürgerhaus der Renaissance: schmal, bunt, mit Erker (3×3). */
  rhouse(g, px, py) {
    const W = 3 * TS,
      H = 3 * TS;
    const cols = ['#e8c070', '#d88a6a', '#9ac0d8', '#b8d890'];
    const c = cols[Math.floor((px + py) / 16) % 4];
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + H - 3, W - 4, 4);
    g.fillStyle = c;
    g.fillRect(px + 2, py + 6, W - 4, H - 6);
    g.fillStyle = 'rgba(0,0,0,.12)';
    g.fillRect(px + 2, py + H - 5, W - 4, 5);
    // Giebel
    g.fillStyle = '#8a3a2a';
    g.beginPath();
    g.moveTo(px, py + 8);
    g.lineTo(px + W / 2, py - 10);
    g.lineTo(px + W, py + 8);
    g.closePath();
    g.fill();
    g.fillStyle = c;
    g.beginPath();
    g.arc(px + W / 2, py + 2, 3, 0, 7);
    g.fill();
    // Fenster mit Läden
    for (const [wx, wy] of [
      [8, 14],
      [W - 16, 14],
      [8, 28],
    ]) {
      g.fillStyle = '#2a3a5a';
      g.fillRect(px + wx, py + wy, 7, 8);
      g.fillStyle = '#3a7a4a';
      g.fillRect(px + wx - 2, py + wy, 2, 8);
      g.fillRect(px + wx + 7, py + wy, 2, 8);
    }
    g.fillStyle = '#4a2a14';
    g.fillRect(px + W - 18, py + H - 16, 10, 16);
    g.fillStyle = '#e0b050';
    g.fillRect(px + W - 11, py + H - 9, 1.5, 1.5);
  },
  /** Fracht: Kiste und Fass (1 Kachel). */
  cargo(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 1, py + 13, 15, 3);
    g.fillStyle = '#9a6a3a';
    g.fillRect(px + 1, py + 2, 9, 12);
    g.strokeStyle = '#5a3a1a';
    g.lineWidth = 1;
    g.strokeRect(px + 1.5, py + 2.5, 8, 11);
    g.beginPath();
    g.moveTo(px + 1.5, py + 2.5);
    g.lineTo(px + 9.5, py + 13.5);
    g.stroke();
    g.fillStyle = '#7a4a24';
    g.beginPath();
    g.roundRect(px + 9, py + 5, 7, 10, 2);
    g.fill();
    g.fillStyle = '#3a2a1a';
    g.fillRect(px + 9, py + 7, 7, 1);
    g.fillRect(px + 9, py + 12, 7, 1);
  },
  /** Kanone auf Lafette (1 Kachel). */
  cannon(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px, py + 13, 16, 3);
    g.fillStyle = '#5a3a1a';
    g.fillRect(px + 2, py + 8, 10, 5);
    g.fillStyle = '#3a2a1a';
    g.beginPath();
    g.arc(px + 4, py + 13, 2.5, 0, 7);
    g.arc(px + 10, py + 13, 2.5, 0, 7);
    g.fill();
    g.fillStyle = '#3a3a48';
    g.beginPath();
    g.roundRect(px + 1, py + 4, 15, 5, 2.5);
    g.fill();
    g.fillStyle = '#6a6a7a';
    g.fillRect(px + 3, py + 5, 10, 1);
    g.fillStyle = '#111';
    g.beginPath();
    g.arc(px + 15.5, py + 6.5, 1.8, 0, 7);
    g.fill();
  },
  /** Leuchtturm rot-weiß, ragt hoch über die Kacheln (2×2). */
  farol(g, px, py) {
    const cx0 = px + TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    g.ellipse(cx0, py + 2 * TS - 2, 14, 4, 0, 0, 7);
    g.fill();
    for (let k = 0; k < 6; k++) {
      const y0 = py + 2 * TS - 4 - k * 11,
        hw = 11 - k * 0.8;
      g.fillStyle = k % 2 ? '#f4f1e8' : '#c83a2a';
      g.beginPath();
      g.moveTo(cx0 - hw, y0);
      g.lineTo(cx0 + hw, y0);
      g.lineTo(cx0 + hw - 0.8, y0 - 11);
      g.lineTo(cx0 - hw + 0.8, y0 - 11);
      g.closePath();
      g.fill();
    }
    const top = py + 2 * TS - 4 - 66;
    g.fillStyle = '#2a2a3a';
    g.fillRect(cx0 - 9, top - 2, 18, 3);
    g.fillStyle = '#3a4a5a';
    g.fillRect(cx0 - 6, top - 12, 12, 10);
    g.fillStyle = 'rgba(200,230,255,.5)';
    g.fillRect(cx0 - 4, top - 10, 8, 7);
    g.fillStyle = '#c83a2a';
    g.beginPath();
    g.moveTo(cx0 - 8, top - 12);
    g.lineTo(cx0, top - 20);
    g.lineTo(cx0 + 8, top - 12);
    g.closePath();
    g.fill();
    g.fillStyle = '#4a2a14';
    g.beginPath();
    g.roundRect(cx0 - 4, py + 2 * TS - 13, 8, 10, [4, 4, 0, 0]);
    g.fill();
  },
  /** Eingang der Nebelgrotte: Klippe mit Höhlenmaul, Seetang und Muscheln (7×4). */
  seacave(g, px, py) {
    const W = 7 * TS,
      H = 4 * TS;
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.fillRect(px + 4, py + H - 4, W - 8, 6);
    g.fillStyle = '#4a5a68';
    g.beginPath();
    g.moveTo(px - 4, py + H);
    g.lineTo(px + 4, py + 8);
    g.lineTo(px + 26, py - 10);
    g.lineTo(px + 58, py - 14);
    g.lineTo(px + 90, py - 6);
    g.lineTo(px + W + 4, py + 12);
    g.lineTo(px + W + 6, py + H);
    g.closePath();
    g.fill();
    g.fillStyle = '#6a7a88';
    g.beginPath();
    g.moveTo(px + 8, py + H - 4);
    g.lineTo(px + 14, py + 12);
    g.lineTo(px + 32, py - 4);
    g.lineTo(px + 60, py - 8);
    g.lineTo(px + 84, py);
    g.lineTo(px + W - 6, py + 16);
    g.lineTo(px + W - 4, py + H - 4);
    g.closePath();
    g.fill();
    g.fillStyle = '#081018';
    g.beginPath();
    g.moveTo(px + 3 * TS - 8, py + H);
    g.quadraticCurveTo(px + 3.5 * TS, py + 14, px + 4 * TS + 8, py + H);
    g.closePath();
    g.fill();
    // Seetang über dem Eingang
    g.strokeStyle = '#2a7a4a';
    g.lineWidth = 1.6;
    for (let k = 0; k < 7; k++) {
      const x0 = px + 3 * TS - 4 + k * 4;
      g.beginPath();
      g.moveTo(x0, py + 22 + (k % 2) * 2);
      g.quadraticCurveTo(x0 + 2, py + 28, x0, py + 32 + (k % 3) * 3);
      g.stroke();
    }
    // Muscheln
    g.fillStyle = '#f0d8c8';
    for (const [mx, my] of [
      [20, 40],
      [86, 34],
      [96, 46],
    ]) {
      g.beginPath();
      g.arc(px + mx, py + my, 3, Math.PI, 0);
      g.fill();
    }
  },
};

/** Ziegelmuster auf eine Fläche malen. */
function bricks(g, x, y, w, h, c1, c2) {
  g.fillStyle = c1;
  g.fillRect(x, y, w, h);
  g.fillStyle = c2;
  for (let r = 0; r * 4 < h; r++) {
    g.fillRect(x, y + r * 4, w, 0.8);
    for (let k = (r % 2) * 4; k < w; k += 8) g.fillRect(x + k, y + r * 4, 0.8, 4);
  }
}

/** Wahrzeichen der Industrie (Lumenstadt). */
const STEAM = {
  /** Fabrik mit Sägezahndach und zwei hohen Schornsteinen (6×4). */
  factory(g, px, py) {
    const W = 6 * TS,
      H = 4 * TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + H - 3, W - 4, 4);
    // Schornsteine
    for (const cx0 of [px + 10, px + W - 22]) {
      bricks(g, cx0, py - 40, 10, 54, '#8a3a2a', 'rgba(40,10,6,.45)');
      g.fillStyle = '#3a2a24';
      g.fillRect(cx0 - 1, py - 42, 12, 4);
      g.fillStyle = 'rgba(255,220,180,.15)';
      g.fillRect(cx0, py - 38, 2, 52);
    }
    bricks(g, px, py + 14, W, H - 14, '#a84a34', 'rgba(60,16,8,.4)');
    // Sägezahndach mit Glasflächen
    for (let k = 0; k < 4; k++) {
      const x0 = px + k * 24;
      g.fillStyle = '#4a4a54';
      g.beginPath();
      g.moveTo(x0, py + 16);
      g.lineTo(x0 + 24, py + 4);
      g.lineTo(x0 + 24, py + 16);
      g.closePath();
      g.fill();
      g.fillStyle = '#8ab0c8';
      g.fillRect(x0 + 21, py + 6, 3, 10);
    }
    // Fensterreihe mit Rundbögen
    for (let k = 0; k < 6; k++) {
      const wx = px + 5 + k * 15;
      g.fillStyle = '#2a2a34';
      g.beginPath();
      g.roundRect(wx, py + 24, 9, 12, [4, 4, 0, 0]);
      g.fill();
      g.fillStyle = '#6a6a74';
      g.fillRect(wx + 4, py + 24, 1, 12);
      g.fillRect(wx, py + 30, 9, 1);
    }
    // Tor und Schild
    g.fillStyle = '#3a2a1a';
    g.fillRect(px + W / 2 - 10, py + H - 20, 20, 20);
    g.fillStyle = '#5a4a3a';
    for (let k = 0; k < 4; k++) g.fillRect(px + W / 2 - 10, py + H - 18 + k * 5, 20, 1);
    g.fillStyle = '#e8dcb8';
    g.fillRect(px + W / 2 - 16, py + 18, 32, 5);
    g.fillStyle = '#3a2a1a';
    for (let k = 0; k < 7; k++) g.fillRect(px + W / 2 - 13 + k * 4, py + 19.5, 2, 2);
  },
  /** Bahnhof mit Bahnsteigdach, Uhr und Namensschild (6×3). */
  station(g, px, py) {
    const W = 6 * TS,
      H = 3 * TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + H - 3, W - 4, 4);
    g.fillStyle = '#d8c8a0';
    g.fillRect(px + 2, py + 8, W - 4, H - 8);
    g.fillStyle = '#a87050';
    for (let k = 0; k < 6; k++) g.fillRect(px + 2 + k * 18, py + 8, 3, H - 8);
    // Dach
    g.fillStyle = '#4a5a6a';
    g.beginPath();
    g.moveTo(px - 3, py + 10);
    g.lineTo(px + 10, py - 6);
    g.lineTo(px + W - 10, py - 6);
    g.lineTo(px + W + 3, py + 10);
    g.closePath();
    g.fill();
    g.fillStyle = '#6a7a8a';
    g.fillRect(px + 10, py - 6, W - 20, 2);
    // Uhr im Giebel
    g.fillStyle = '#f4f1e8';
    g.beginPath();
    g.arc(px + W / 2, py + 2, 5, 0, 7);
    g.fill();
    g.strokeStyle = '#1a1a2a';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(px + W / 2, py + 2);
    g.lineTo(px + W / 2, py - 1.5);
    g.moveTo(px + W / 2, py + 2);
    g.lineTo(px + W / 2 + 2.5, py + 2);
    g.stroke();
    // Fenster, Türen
    for (let k = 0; k < 5; k++) {
      const wx = px + 8 + k * 18;
      g.fillStyle = k === 2 ? '#3a2414' : '#2a3a5a';
      g.beginPath();
      g.roundRect(wx, py + 20, 9, k === 2 ? H - 20 : 12, [4, 4, 0, 0]);
      g.fill();
    }
    // Namensschild
    g.fillStyle = '#1a3a6a';
    g.fillRect(px + W / 2 - 22, py + 11, 44, 6);
    g.fillStyle = '#f4f1e8';
    for (let k = 0; k < 10; k++) g.fillRect(px + W / 2 - 19 + k * 4, py + 12.5, 2, 3);
  },
  /** Dampflok mit Schlot, Kessel, Führerhaus und roten Rädern (4×2). */
  loco(g, px, py) {
    const W = 4 * TS;
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.fillRect(px, py + 26, W, 5);
    // Kessel
    g.fillStyle = '#22242c';
    g.beginPath();
    g.roundRect(px + 4, py + 4, 40, 16, 7);
    g.fill();
    g.fillStyle = '#4a4e5a';
    g.fillRect(px + 8, py + 6, 32, 2);
    g.fillStyle = '#c8963a';
    for (const bx of [px + 16, px + 28]) g.fillRect(bx, py + 4, 2, 16);
    // Schlot und Dom
    g.fillStyle = '#1a1a20';
    g.fillRect(px + 8, py - 10, 7, 15);
    g.fillRect(px + 6, py - 12, 11, 3);
    g.fillStyle = '#c8963a';
    g.beginPath();
    g.ellipse(px + 24, py + 3, 4, 4, 0, Math.PI, 0);
    g.fill();
    // Lampe vorn
    g.fillStyle = '#ffe080';
    g.beginPath();
    g.arc(px + 4, py + 12, 2.5, 0, 7);
    g.fill();
    // Führerhaus
    g.fillStyle = '#2a2c34';
    g.fillRect(px + 42, py - 6, 20, 26);
    g.fillStyle = '#9a2a20';
    g.fillRect(px + 40, py - 9, 24, 4);
    g.fillStyle = '#ffd080';
    g.fillRect(px + 46, py - 2, 12, 8);
    g.fillStyle = '#2a2c34';
    g.fillRect(px + 51.5, py - 2, 1, 8);
    // Rahmen, Räder, Kuppelstange
    g.fillStyle = '#9a2a20';
    g.fillRect(px + 2, py + 19, W - 4, 3);
    g.fillRect(px, py + 14, 4, 8);
    for (const [wx, r] of [
      [px + 12, 6],
      [px + 27, 6],
      [px + 52, 5],
    ]) {
      g.fillStyle = '#b8322a';
      g.beginPath();
      g.arc(wx, py + 25, r, 0, 7);
      g.fill();
      g.fillStyle = '#1a1a20';
      g.beginPath();
      g.arc(wx, py + 25, r - 2, 0, 7);
      g.fill();
      g.fillStyle = '#d8d8e0';
      g.beginPath();
      g.arc(wx, py + 25, 1.4, 0, 7);
      g.fill();
    }
    g.fillStyle = '#d8d8e0';
    g.fillRect(px + 12, py + 23, 15, 1.4);
  },
  /** Uhrturm auf dem Platz (2×2, ragt hoch hinaus). */
  clocktower(g, px, py) {
    const W = 2 * TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + 28, W - 4, 5);
    bricks(g, px + 4, py - 34, W - 8, 64, '#a84a34', 'rgba(60,16,8,.4)');
    g.fillStyle = '#d8c8a0';
    g.fillRect(px + 2, py + 22, W - 4, 8);
    g.fillRect(px + 3, py - 36, W - 6, 3);
    // Spitzdach
    g.fillStyle = '#3a5a5a';
    g.beginPath();
    g.moveTo(px + 1, py - 34);
    g.lineTo(px + W / 2, py - 56);
    g.lineTo(px + W - 1, py - 34);
    g.closePath();
    g.fill();
    g.fillStyle = '#e0b050';
    g.fillRect(px + W / 2 - 0.5, py - 62, 1, 7);
    // Zifferblatt
    g.fillStyle = '#f4f1e8';
    g.beginPath();
    g.arc(px + W / 2, py - 22, 8, 0, 7);
    g.fill();
    g.strokeStyle = '#3a2a1a';
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = '#3a2a1a';
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      g.fillRect(px + W / 2 + Math.cos(a) * 6.3 - 0.5, py - 22 + Math.sin(a) * 6.3 - 0.5, 1, 1);
    }
    // Tür
    g.fillStyle = '#3a2414';
    g.beginPath();
    g.roundRect(px + W / 2 - 5, py + 14, 10, 16, [5, 5, 0, 0]);
    g.fill();
  },
  /** Backstein-Reihenhaus mit Schornstein und weißen Fensterrahmen (3×3). */
  brickhouse(g, px, py) {
    const W = 3 * TS,
      H = 3 * TS;
    const cols = ['#a84a34', '#8a4a3a', '#b0604a'];
    const c = cols[Math.floor((px + py) / 16) % 3];
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + H - 3, W - 4, 4);
    bricks(g, px + 2, py + 8, W - 4, H - 8, c, 'rgba(50,14,6,.4)');
    // Dach mit Schornstein
    g.fillStyle = '#3a3a44';
    g.beginPath();
    g.moveTo(px, py + 10);
    g.lineTo(px + 8, py - 4);
    g.lineTo(px + W - 8, py - 4);
    g.lineTo(px + W, py + 10);
    g.closePath();
    g.fill();
    bricks(g, px + W - 14, py - 12, 6, 10, '#8a3a2a', 'rgba(40,10,6,.4)');
    // Fenster
    for (const [wx, wy] of [
      [7, 14],
      [W - 15, 14],
      [7, 30],
    ]) {
      g.fillStyle = '#f4f1e8';
      g.fillRect(px + wx - 1, py + wy - 1, 10, 11);
      g.fillStyle = '#2a3a5a';
      g.fillRect(px + wx, py + wy, 8, 9);
      g.fillStyle = '#f4f1e8';
      g.fillRect(px + wx + 3.5, py + wy, 1, 9);
    }
    g.fillStyle = '#2a4a3a';
    g.fillRect(px + W - 18, py + H - 16, 10, 16);
    g.fillStyle = '#e0b050';
    g.fillRect(px + W - 11, py + H - 9, 1.5, 1.5);
  },
  /** Gaslaterne (1 Kachel). */
  gaslamp(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 4, py + 13, 8, 3);
    g.fillStyle = '#2a2c34';
    g.fillRect(px + 7, py - 12, 2, 26);
    g.fillRect(px + 5, py + 12, 6, 2);
    g.fillRect(px + 4, py - 16, 8, 2);
    g.fillStyle = '#ffe8a0';
    g.fillRect(px + 5, py - 14, 6, 6);
    g.fillStyle = '#2a2c34';
    g.fillRect(px + 7.5, py - 14, 1, 6);
    g.beginPath();
    g.moveTo(px + 4, py - 16);
    g.lineTo(px + 8, py - 20);
    g.lineTo(px + 12, py - 16);
    g.fill();
  },
  /** Kohlenhaufen (2×2). */
  coal(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 1, py + 26, 30, 5);
    g.fillStyle = '#1a1a20';
    g.beginPath();
    g.moveTo(px, py + 30);
    g.quadraticCurveTo(px + 6, py + 6, px + 16, py + 4);
    g.quadraticCurveTo(px + 26, py + 6, px + 32, py + 30);
    g.closePath();
    g.fill();
    g.fillStyle = '#4a4a58';
    for (let k = 0; k < 14; k++) {
      const a = hash(px + k, py) * 24,
        b = hash(py + k, px) * 18;
      g.fillRect(px + 4 + a, py + 10 + b, 2, 1.4);
    }
  },
  /** Ladekran am Kanal (2×2). */
  crane(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + 27, 28, 5);
    g.fillStyle = '#5a3a22';
    g.fillRect(px + 4, py + 18, 24, 12);
    g.fillStyle = '#8a5a32';
    g.fillRect(px + 4, py + 18, 24, 2);
    g.strokeStyle = '#2a2c34';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(px + 16, py + 18);
    g.lineTo(px + 16, py - 20);
    g.lineTo(px - 10, py - 14);
    g.stroke();
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(px + 16, py - 6);
    g.lineTo(px - 2, py - 16);
    g.moveTo(px - 8, py - 14);
    g.lineTo(px - 8, py + 4);
    g.stroke();
    g.fillStyle = '#7a5a3a';
    g.fillRect(px - 12, py + 4, 8, 6);
  },
  /** Zecheneingang im Hang mit Förderturm (7×4). */
  minegate(g, px, py) {
    const W = 7 * TS,
      H = 4 * TS;
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.fillRect(px + 4, py + H - 4, W - 8, 6);
    // Halde
    g.fillStyle = '#4a4248';
    g.beginPath();
    g.moveTo(px - 4, py + H);
    g.lineTo(px + 10, py + 6);
    g.lineTo(px + 40, py - 6);
    g.lineTo(px + 80, py - 2);
    g.lineTo(px + W + 4, py + 14);
    g.lineTo(px + W + 6, py + H);
    g.closePath();
    g.fill();
    g.fillStyle = '#5e565c';
    g.beginPath();
    g.moveTo(px + 8, py + H - 4);
    g.lineTo(px + 16, py + 10);
    g.lineTo(px + 42, py);
    g.lineTo(px + 76, py + 4);
    g.lineTo(px + W - 6, py + 18);
    g.lineTo(px + W - 4, py + H - 4);
    g.closePath();
    g.fill();
    // Förderturm mit Seilrad
    g.strokeStyle = '#2a2c34';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(px + 70, py + 20);
    g.lineTo(px + 82, py - 34);
    g.lineTo(px + 94, py + 20);
    g.moveTo(px + 74, py + 2);
    g.lineTo(px + 90, py + 2);
    g.moveTo(px + 77, py - 14);
    g.lineTo(px + 87, py - 14);
    g.stroke();
    g.strokeStyle = '#8a2a20';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(px + 82, py - 34, 7, 0, 7);
    g.stroke();
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(px + 75, py - 34);
    g.lineTo(px + 89, py - 34);
    g.moveTo(px + 82, py - 41);
    g.lineTo(px + 82, py - 27);
    g.stroke();
    // Stolleneingang mit Holzrahmen
    const ex = px + 3 * TS,
      ey = py + 2 * TS;
    g.fillStyle = '#0a0808';
    g.fillRect(ex - 4, ey, TS + 8, H - 2 * TS);
    g.fillStyle = '#6a4a2a';
    g.fillRect(ex - 7, ey - 2, 4, H - 2 * TS + 2);
    g.fillRect(ex + TS + 3, ey - 2, 4, H - 2 * TS + 2);
    g.fillRect(ex - 9, ey - 6, TS + 18, 5);
    g.fillStyle = '#8a6a3a';
    g.fillRect(ex - 9, ey - 6, TS + 18, 1.2);
    // Schild „Glück auf“: zwei gekreuzte Hämmer
    g.strokeStyle = '#e0b050';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(ex + 3, ey - 16);
    g.lineTo(ex + 13, ey - 8);
    g.moveTo(ex + 13, ey - 16);
    g.lineTo(ex + 3, ey - 8);
    g.stroke();
    g.lineWidth = 1;
  },
};

/** Wahrzeichen der Zwanzigerjahre (Lumina). */
const ELEC = {
  /** Lichtspielhaus mit Leuchtreklame und Glühbirnenrahmen (6×4). */
  cinema(g, px, py) {
    const W = 6 * TS,
      H = 4 * TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + H - 3, W - 4, 4);
    g.fillStyle = '#e8d8b8';
    g.fillRect(px, py + 4, W, H - 4);
    // Art-déco-Stufen oben
    g.fillStyle = '#d8c8a0';
    g.fillRect(px + 12, py - 2, W - 24, 6);
    g.fillRect(px + 30, py - 8, W - 60, 6);
    g.fillStyle = '#b89a60';
    for (let k = 0; k < 7; k++) g.fillRect(px + 6 + k * 14, py + 4, 2, H - 4);
    // Schriftzug-Tafel
    g.fillStyle = '#2a1a3a';
    g.fillRect(px + 10, py + 10, W - 20, 12);
    g.fillStyle = '#ffe080';
    for (let k = 0; k < 6; k++) g.fillRect(px + 16 + k * 11, py + 13, 7, 6);
    // Vordach mit Glühbirnenrand
    g.fillStyle = '#8a2a3a';
    g.fillRect(px + 4, py + 28, W - 8, 6);
    g.fillStyle = '#fff0b0';
    for (let k = 0; k < 15; k++) g.fillRect(px + 6 + k * 6, py + 29.5, 2, 2);
    // Plakate und Türen
    g.fillStyle = '#3a6a9a';
    g.fillRect(px + 6, py + 38, 12, 18);
    g.fillStyle = '#c84a3a';
    g.fillRect(px + W - 18, py + 38, 12, 18);
    g.fillStyle = '#f4f1e8';
    g.fillRect(px + 9, py + 42, 6, 2);
    g.fillRect(px + W - 15, py + 42, 6, 2);
    g.fillStyle = '#3a2414';
    g.fillRect(px + W / 2 - 12, py + 38, 24, H - 38);
    g.fillStyle = '#e0b050';
    g.fillRect(px + W / 2 - 0.5, py + 38, 1, H - 38);
  },
  /** Fernmeldeamt mit Uhr, Telefonzeichen und Antennendraht (6×4). */
  exchange(g, px, py) {
    const W = 6 * TS,
      H = 4 * TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + H - 3, W - 4, 4);
    g.fillStyle = '#c8b8a0';
    g.fillRect(px + 2, py + 6, W - 4, H - 6);
    g.fillStyle = '#a8987e';
    g.fillRect(px + 2, py + H - 8, W - 4, 8);
    // Flachdach mit Gesims
    g.fillStyle = '#5a5a64';
    g.fillRect(px, py + 2, W, 5);
    // Fenster in zwei Reihen
    for (let r = 0; r < 2; r++)
      for (let c = 0; c < 5; c++) {
        if (r === 1 && c === 2) continue;
        g.fillStyle = '#2a3a5a';
        g.fillRect(px + 8 + c * 17, py + 14 + r * 18, 8, 12);
        g.fillStyle = '#e8e0cc';
        g.fillRect(px + 8 + c * 17, py + 19 + r * 18, 8, 1);
      }
    // Tür und Schild mit Telefonhörer
    g.fillStyle = '#3a2414';
    g.fillRect(px + W / 2 - 7, py + H - 22, 14, 22);
    g.fillStyle = '#e0b050';
    g.fillRect(px + W / 2 - 9, py + H - 28, 18, 5);
    g.fillStyle = '#2a2a34';
    g.fillRect(px + W / 2 - 5, py + H - 27, 10, 1.5);
    g.fillRect(px + W / 2 - 6, py + H - 26.5, 2, 2.5);
    g.fillRect(px + W / 2 + 4, py + H - 26.5, 2, 2.5);
    // Antennenmast auf dem Dach
    g.strokeStyle = '#2a2c34';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(px + W - 14, py + 2);
    g.lineTo(px + W - 14, py - 22);
    g.moveTo(px + W - 19, py - 16);
    g.lineTo(px + W - 9, py - 16);
    g.moveTo(px + W - 14, py - 22);
    g.lineTo(px + 12, py - 6);
    g.stroke();
    g.fillStyle = '#2a2c34';
    g.fillRect(px + 11, py - 8, 2, 10);
  },
  /** Straßenbahnwagen mit Stromabnehmer (4×2). */
  tram(g, px, py) {
    const W = 4 * TS;
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.fillRect(px + 1, py + 26, W - 2, 5);
    g.fillStyle = '#e8c040';
    g.beginPath();
    g.roundRect(px + 1, py - 2, W - 2, 26, 5);
    g.fill();
    g.fillStyle = '#c83a2a';
    g.fillRect(px + 1, py + 16, W - 2, 6);
    g.fillStyle = '#f4f1e8';
    g.fillRect(px + 1, py + 2, W - 2, 2);
    // Fenster
    g.fillStyle = '#2a3a5a';
    for (let k = 0; k < 5; k++) g.fillRect(px + 4 + k * 12, py + 5, 8, 9);
    g.fillStyle = 'rgba(255,255,255,.35)';
    for (let k = 0; k < 5; k++) g.fillRect(px + 4 + k * 12, py + 5, 2, 9);
    // Nummer
    g.fillStyle = '#f4f1e8';
    g.fillRect(px + W / 2 - 4, py + 17, 8, 4);
    g.fillStyle = '#2a2a34';
    g.fillRect(px + W / 2 - 1, py + 17.5, 1, 3);
    g.fillRect(px + W / 2 + 1, py + 17.5, 1, 3);
    // Räder
    g.fillStyle = '#1a1a20';
    for (const wx of [px + 10, px + W - 10]) {
      g.beginPath();
      g.arc(wx, py + 25, 3.5, 0, 7);
      g.fill();
    }
    // Stromabnehmer
    g.strokeStyle = '#2a2c34';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(px + W / 2 - 6, py - 2);
    g.lineTo(px + W / 2 + 4, py - 14);
    g.lineTo(px + W / 2 + 12, py - 14);
    g.stroke();
  },
  /** Zeitungskiosk mit rundem Dach (2×2). */
  kiosk(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + 27, 28, 5);
    g.fillStyle = '#3a6a4a';
    g.fillRect(px + 3, py + 8, 26, 22);
    g.fillStyle = '#f4f1e8';
    g.fillRect(px + 6, py + 12, 20, 10);
    g.fillStyle = '#2a2a34';
    for (let k = 0; k < 4; k++) g.fillRect(px + 8 + k * 5, py + 14, 3, 6);
    g.fillStyle = '#c84a3a';
    g.fillRect(px + 13, py + 14, 3, 3);
    g.fillStyle = '#2a4a3a';
    g.beginPath();
    g.ellipse(px + 16, py + 8, 16, 6, 0, Math.PI, 0);
    g.fill();
    g.fillStyle = '#e0b050';
    g.fillRect(px + 15, py - 2, 2, 4);
  },
  /** Mietshaus im Art-déco-Stil mit Balkonen (3×3). */
  apartment(g, px, py) {
    const W = 3 * TS,
      H = 3 * TS;
    const cols = ['#e8d0a8', '#c8d8c0', '#d8c0c8'];
    const c = cols[Math.floor((px + py) / 16) % 3];
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + H - 3, W - 4, 4);
    g.fillStyle = c;
    g.fillRect(px + 2, py - 4, W - 4, H + 4);
    g.fillStyle = 'rgba(0,0,0,.12)';
    g.fillRect(px + 2, py - 4, W - 4, 3);
    g.fillRect(px + W / 2 - 1, py - 4, 2, H + 4);
    // Fenster in drei Reihen, Balkone
    for (let r = 0; r < 3; r++)
      for (const wx of [6, W - 14]) {
        if (r === 2 && wx > 10) continue;
        g.fillStyle = '#2a3a5a';
        g.fillRect(px + wx, py + 1 + r * 13, 8, 9);
        g.fillStyle = '#5a5a64';
        if (r === 1) g.fillRect(px + wx - 1, py + 10 + r * 13, 10, 2);
      }
    g.fillStyle = '#3a2414';
    g.fillRect(px + W - 16, py + H - 14, 10, 14);
    g.fillStyle = '#e0b050';
    g.fillRect(px + W - 15, py + H - 17, 8, 2);
  },
  /** Elektrische Straßenlaterne (1 Kachel). */
  elamp(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 4, py + 13, 8, 3);
    g.fillStyle = '#3a4a3a';
    g.fillRect(px + 7, py - 14, 2, 28);
    g.fillRect(px + 5, py + 11, 6, 3);
    g.fillRect(px + 7, py - 16, 6, 2);
    g.fillStyle = '#d8d8c8';
    g.beginPath();
    g.ellipse(px + 12, py - 13, 3, 2, 0, 0, Math.PI);
    g.fill();
  },
  /** Litfaßsäule mit Plakaten (1 Kachel). */
  advert(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + 13, 12, 3);
    g.fillStyle = '#4a5a4a';
    g.fillRect(px + 2, py - 12, 12, 26);
    g.fillStyle = '#f0e0b0';
    g.fillRect(px + 3, py - 8, 5, 8);
    g.fillStyle = '#c84a3a';
    g.fillRect(px + 8, py - 9, 5, 9);
    g.fillStyle = '#6aa0d0';
    g.fillRect(px + 4, py + 2, 8, 8);
    g.fillStyle = '#2a3a2a';
    g.beginPath();
    g.ellipse(px + 8, py - 12, 7, 3, 0, Math.PI, 0);
    g.fill();
    g.fillRect(px + 7, py - 18, 2, 4);
  },
  /** Funkturm aus Stahlgitter (2×2, ragt hoch hinaus). */
  radiotower(g, px, py) {
    const cx0 = px + TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + 27, 28, 5);
    g.strokeStyle = '#8a2a20';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(px + 3, py + 30);
    g.lineTo(cx0 - 1, py - 70);
    g.moveTo(px + 29, py + 30);
    g.lineTo(cx0 + 1, py - 70);
    for (let k = 0; k < 8; k++) {
      const y0 = py + 30 - k * 12.5,
        y1 = y0 - 12.5;
      const hw0 = 13 - k * 1.6,
        hw1 = 13 - (k + 1) * 1.6;
      g.moveTo(cx0 - hw0, y0);
      g.lineTo(cx0 + hw1, y1);
      g.moveTo(cx0 + hw0, y0);
      g.lineTo(cx0 - hw1, y1);
    }
    g.stroke();
    g.fillStyle = '#e8e0cc';
    g.fillRect(cx0 - 8, py - 20, 16, 2);
    g.fillRect(cx0 - 5, py - 46, 10, 2);
  },
  /** Strommast aus Holz mit Isolatoren (1 Kachel). */
  pylon(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 4, py + 13, 8, 3);
    g.fillStyle = '#6a4a2a';
    g.fillRect(px + 7, py - 26, 3, 40);
    g.fillRect(px - 2, py - 22, 21, 2);
    g.fillStyle = '#e8f0f8';
    for (const dx of [-1, 7.5, 16]) g.fillRect(px + dx, py - 25, 2, 3);
  },
  /** Kraftwerk mit Schornsteinen, Hochspannungsspulen und Tor (7×4). */
  powerplant(g, px, py) {
    const W = 7 * TS,
      H = 4 * TS;
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.fillRect(px + 2, py + H - 3, W - 4, 5);
    // Schornsteine
    g.fillStyle = '#6a6a74';
    g.fillRect(px + 8, py - 30, 9, 40);
    g.fillRect(px + W - 17, py - 30, 9, 40);
    g.fillStyle = '#c84a3a';
    g.fillRect(px + 8, py - 26, 9, 3);
    g.fillRect(px + W - 17, py - 26, 9, 3);
    // Halle
    g.fillStyle = '#b8a890';
    g.fillRect(px, py + 6, W, H - 6);
    g.fillStyle = '#8a7a68';
    g.beginPath();
    g.moveTo(px - 2, py + 8);
    g.lineTo(px + W / 2, py - 6);
    g.lineTo(px + W + 2, py + 8);
    g.closePath();
    g.fill();
    // hohe Fenster
    for (let k = 0; k < 6; k++) {
      if (k === 2 || k === 3) continue;
      g.fillStyle = '#2a3a5a';
      g.beginPath();
      g.roundRect(px + 8 + k * 16, py + 14, 8, 26, [4, 4, 0, 0]);
      g.fill();
    }
    // Blitz-Zeichen über dem Tor
    g.fillStyle = '#ffd040';
    g.beginPath();
    g.moveTo(px + W / 2 + 2, py + 8);
    g.lineTo(px + W / 2 - 4, py + 18);
    g.lineTo(px + W / 2, py + 18);
    g.lineTo(px + W / 2 - 2, py + 26);
    g.lineTo(px + W / 2 + 4, py + 15);
    g.lineTo(px + W / 2, py + 15);
    g.closePath();
    g.fill();
    // Tor
    const ex = px + 3 * TS,
      ey = py + 2 * TS;
    g.fillStyle = '#0c0c12';
    g.fillRect(ex - 3, ey, TS + 6, H - 2 * TS);
    g.fillStyle = '#4a4a54';
    g.fillRect(ex - 5, ey - 3, TS + 10, 3);
    // Spulen links und rechts
    for (const sx of [px + 2, px + W - 12]) {
      g.fillStyle = '#c8743a';
      for (let k = 0; k < 5; k++) g.fillRect(sx, py + H - 26 + k * 4, 10, 3);
      g.fillStyle = '#9aa0b0';
      g.beginPath();
      g.arc(sx + 5, py + H - 30, 4, 0, 7);
      g.fill();
    }
  },
};

/** Wahrzeichen der modernen Stadt (Lumen City). */
const CITY = {
  /** Hochhaus aus Glas mit Fensterraster (4×4, ragt weit nach oben). */
  skyscraper(g, px, py) {
    const W = 4 * TS,
      H = 4 * TS,
      top = py - 70;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + H - 3, W - 4, 4);
    g.fillStyle = '#3a5a7a';
    g.fillRect(px + 2, top, W - 4, H + 70);
    g.fillStyle = '#2a4460';
    g.fillRect(px + W / 2, top, W / 2 - 2, H + 70);
    for (let r = 0; r < 14; r++)
      for (let c = 0; c < 6; c++) {
        const lit = hash(px + c * 7, py + r * 3) < 0.35;
        g.fillStyle = lit ? '#ffe8a0' : c < 3 ? '#8ab8d8' : '#6a98b8';
        g.fillRect(px + 5 + c * 9.5, top + 4 + r * 9, 6, 6);
      }
    g.fillStyle = '#5a6a7a';
    g.fillRect(px, top - 4, W, 5);
    g.fillRect(px + W / 2 - 1, top - 18, 2, 14);
    // Eingang
    g.fillStyle = '#1a2a3a';
    g.fillRect(px + W / 2 - 10, py + H - 14, 20, 14);
    g.fillStyle = '#9ad8ff';
    g.fillRect(px + W / 2 - 9, py + H - 13, 8, 13);
    g.fillRect(px + W / 2 + 1, py + H - 13, 8, 13);
  },
  /** Bürogebäude mit Fensterbändern und Logo (6×4). */
  office(g, px, py) {
    const W = 6 * TS,
      H = 4 * TS,
      top = py - 20;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + H - 3, W - 4, 4);
    g.fillStyle = '#d8dce4';
    g.fillRect(px + 2, top, W - 4, H + 20);
    for (let r = 0; r < 5; r++) {
      g.fillStyle = '#4a7a9a';
      g.fillRect(px + 4, top + 6 + r * 13, W - 8, 7);
      g.fillStyle = 'rgba(255,255,255,.3)';
      g.fillRect(px + 4, top + 6 + r * 13, W - 8, 1.5);
    }
    g.fillStyle = '#9aa0ac';
    g.fillRect(px, top - 3, W, 4);
    // Logo
    g.fillStyle = '#e05a8a';
    g.beginPath();
    g.arc(px + W - 16, top + 3, 5, 0, 7);
    g.fill();
    // Drehtür
    g.fillStyle = '#2a3a4a';
    g.fillRect(px + W / 2 - 9, py + H - 14, 18, 14);
    g.fillStyle = '#9ad8ff';
    g.fillRect(px + W / 2 - 8, py + H - 13, 7, 13);
    g.fillRect(px + W / 2 + 1, py + H - 13, 7, 13);
  },
  /** Auto (2×1); Farbe nach Lage. */
  car(g, px, py) {
    const cols = ['#d83a3a', '#3a7ad8', '#e8c040', '#3aa86a'];
    const c = cols[Math.floor((px * 3 + py) / 16) % 4];
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.fillRect(px + 1, py + 12, 30, 4);
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(px + 1, py + 3, 30, 10, 3);
    g.fill();
    g.beginPath();
    g.roundRect(px + 7, py - 3, 17, 8, [4, 4, 0, 0]);
    g.fill();
    g.fillStyle = '#9ad8ff';
    g.fillRect(px + 9, py - 1, 6, 5);
    g.fillRect(px + 16, py - 1, 6, 5);
    g.fillStyle = '#1a1a20';
    for (const wx of [px + 7, px + 25]) {
      g.beginPath();
      g.arc(wx, py + 13, 3, 0, 7);
      g.fill();
    }
    g.fillStyle = '#fff6c0';
    g.fillRect(px + 29, py + 6, 2, 2);
    g.fillStyle = '#ff5a4a';
    g.fillRect(px + 1, py + 6, 2, 2);
  },
  /** Ampel (1 Kachel). */
  trafficlight(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 4, py + 13, 8, 3);
    g.fillStyle = '#3a3c44';
    g.fillRect(px + 7, py - 6, 2, 20);
    g.fillStyle = '#1a1a20';
    g.fillRect(px + 4, py - 20, 8, 16);
    g.fillStyle = '#4a1a1a';
    g.beginPath();
    g.arc(px + 8, py - 16, 2.2, 0, 7);
    g.fill();
    g.fillStyle = '#4a3a1a';
    g.beginPath();
    g.arc(px + 8, py - 12, 2.2, 0, 7);
    g.fill();
    g.fillStyle = '#1a4a2a';
    g.beginPath();
    g.arc(px + 8, py - 8, 2.2, 0, 7);
    g.fill();
  },
  /** Zugangsterminal mit Bildschirm und Tastenfeld (1 Kachel). */
  terminal(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + 13, 12, 3);
    g.fillStyle = '#5a5e6a';
    g.fillRect(px + 3, py - 8, 10, 22);
    g.fillStyle = '#0a1a2a';
    g.fillRect(px + 4, py - 6, 8, 7);
    g.fillStyle = '#c8ccd8';
    for (let r = 0; r < 2; r++)
      for (let c = 0; c < 3; c++) g.fillRect(px + 4.5 + c * 2.6, py + 3 + r * 3, 1.8, 1.8);
  },
  /** Imbissbude mit Markise (2×2). */
  imbiss(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + 27, 28, 5);
    g.fillStyle = '#e8e4dc';
    g.fillRect(px + 3, py + 8, 26, 22);
    g.fillStyle = '#2a2a30';
    g.fillRect(px + 6, py + 12, 20, 8);
    g.fillStyle = '#ffd040';
    g.fillRect(px + 8, py + 14, 5, 4);
    g.fillStyle = '#c84a2a';
    g.fillRect(px + 15, py + 14, 8, 3);
    for (let k = 0; k < 7; k++) {
      g.fillStyle = k % 2 ? '#f4f1e8' : '#d83a3a';
      g.fillRect(px + 1 + k * 4.3, py + 3, 4.3, 6);
    }
    g.fillStyle = '#ffd040';
    g.fillRect(px + 6, py - 4, 20, 6);
    g.fillStyle = '#c83a2a';
    for (let k = 0; k < 5; k++) g.fillRect(px + 8 + k * 3.6, py - 2.5, 2.4, 3);
  },
  /** Videowand auf Stelzen (2×2); das Bild malt scene.js. */
  videowall(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + 27, 28, 5);
    g.fillStyle = '#3a3c44';
    g.fillRect(px + 6, py + 10, 3, 20);
    g.fillRect(px + 23, py + 10, 3, 20);
    g.fillStyle = '#1a1a20';
    g.fillRect(px - 2, py - 10, 36, 22);
    g.fillStyle = '#0a0a12';
    g.fillRect(px, py - 8, 32, 18);
  },
  /** Bushaltestelle mit Glasdach und Schild (2×1). */
  busstop(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 1, py + 13, 30, 3);
    g.fillStyle = 'rgba(160,210,240,.5)';
    g.fillRect(px + 2, py - 8, 26, 20);
    g.fillStyle = '#5a5e6a';
    g.fillRect(px + 1, py - 10, 28, 3);
    g.fillRect(px + 2, py - 8, 1.5, 22);
    g.fillRect(px + 26.5, py - 8, 1.5, 22);
    g.fillStyle = '#7a5a3a';
    g.fillRect(px + 5, py + 6, 20, 3);
    g.fillStyle = '#3a8a4a';
    g.beginPath();
    g.arc(px + 30, py - 12, 4, 0, 7);
    g.fill();
    g.fillStyle = '#ffd040';
    g.fillRect(px + 28.5, py - 13.5, 3, 3);
    g.fillStyle = '#5a5e6a';
    g.fillRect(px + 29.5, py - 8, 1, 22);
  },
  /** Café mit Markise und Tischen (3×3). */
  cafe(g, px, py) {
    const W = 3 * TS,
      H = 3 * TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + H - 3, W - 4, 4);
    g.fillStyle = '#f0e4d0';
    g.fillRect(px + 2, py - 6, W - 4, H + 6);
    g.fillStyle = '#5a6a7a';
    g.fillRect(px, py - 8, W, 3);
    g.fillStyle = '#9ad8ff';
    g.fillRect(px + 6, py + 2, 14, 12);
    g.fillRect(px + 26, py + 2, 14, 12);
    for (let k = 0; k < 8; k++) {
      g.fillStyle = k % 2 ? '#f4f1e8' : '#3a8a6a';
      g.fillRect(px + 2 + k * 5.5, py + 16, 5.5, 6);
    }
    g.fillStyle = '#3a2414';
    g.fillRect(px + W / 2 - 5, py + H - 14, 10, 14);
    g.fillStyle = '#3a8a6a';
    g.fillRect(px + 8, py + 26, 6, 1.5);
    g.fillRect(px + 10.5, py + 27, 1, 6);
    g.fillRect(px + W - 14, py + 26, 6, 1.5);
    g.fillRect(px + W - 11.5, py + 27, 1, 6);
  },
  /** Modernes Stadthaus mit Flachdach und großen Fenstern (3×3). */
  cityhouse(g, px, py) {
    const W = 3 * TS,
      H = 3 * TS;
    const cols = ['#e8e4dc', '#d8e0e8', '#e8d8c8'];
    const c = cols[Math.floor((px + py) / 16) % 3];
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + H - 3, W - 4, 4);
    g.fillStyle = c;
    g.fillRect(px + 2, py - 8, W - 4, H + 8);
    g.fillStyle = '#5a5e6a';
    g.fillRect(px, py - 10, W, 3);
    g.fillStyle = '#9a6a4a';
    g.fillRect(px + 2, py - 7, 14, H + 7);
    for (const [wx, wy, ww] of [
      [20, -4, 22],
      [20, 10, 22],
      [5, 4, 8],
    ]) {
      g.fillStyle = '#4a7a9a';
      g.fillRect(px + wx, py + wy, ww, 9);
      g.fillStyle = 'rgba(255,255,255,.3)';
      g.fillRect(px + wx, py + wy, ww, 1.5);
    }
    g.fillStyle = '#2a2a30';
    g.fillRect(px + 22, py + H - 14, 10, 14);
  },
  /** Moderne Straßenlaterne (1 Kachel). */
  streetlight(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 4, py + 13, 8, 3);
    g.fillStyle = '#6a6e7a';
    g.fillRect(px + 7, py - 18, 2, 32);
    g.fillRect(px + 7, py - 18, 8, 2);
    g.fillStyle = '#f0f4ff';
    g.fillRect(px + 10, py - 16, 5, 1.5);
  },
  /** Handymast mit Antennenblöcken (2×2, ragt hoch hinaus). */
  antenna(g, px, py) {
    const cx0 = px + TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 4, py + 27, 24, 5);
    g.fillStyle = '#9aa0ac';
    g.fillRect(cx0 - 2, py - 60, 4, 90);
    g.fillStyle = '#d8dce4';
    for (const [dy, s] of [
      [-56, 6],
      [-40, 5],
    ]) {
      g.fillRect(cx0 - s - 4, py + dy, 4, 12);
      g.fillRect(cx0 + s, py + dy, 4, 12);
    }
    g.fillStyle = '#5a5e6a';
    g.fillRect(px + 8, py + 18, 16, 12);
  },
  /** Fernsehturm: Sockelbau mit Tor, schlanker Schaft und Kugel (7×4). */
  tvtower(g, px, py) {
    const W = 7 * TS,
      H = 4 * TS,
      cx0 = px + W / 2;
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.fillRect(px + 2, py + H - 3, W - 4, 5);
    // Schaft und Kugel
    g.fillStyle = '#c8ccd8';
    g.fillRect(cx0 - 6, py - 90, 12, 100);
    g.fillStyle = '#9aa0ac';
    g.fillRect(cx0 + 1, py - 90, 5, 100);
    g.fillStyle = '#b8bcc8';
    g.beginPath();
    g.arc(cx0, py - 92, 15, 0, 7);
    g.fill();
    g.fillStyle = '#5a7a9a';
    g.fillRect(cx0 - 15, py - 94, 30, 4);
    g.fillStyle = '#e8ecf4';
    g.beginPath();
    g.arc(cx0 - 5, py - 98, 4, 0, 7);
    g.fill();
    g.fillStyle = '#9aa0ac';
    g.fillRect(cx0 - 1.5, py - 128, 3, 22);
    g.fillStyle = '#d83a3a';
    g.fillRect(cx0 - 1.5, py - 120, 3, 3);
    // Sockelbau
    g.fillStyle = '#d8dce4';
    g.fillRect(px, py + 6, W, H - 6);
    g.fillStyle = '#4a7a9a';
    for (let k = 0; k < 6; k++) {
      if (k === 2 || k === 3) continue;
      g.fillRect(px + 6 + k * 17, py + 14, 12, 26);
    }
    g.fillStyle = '#9aa0ac';
    g.fillRect(px - 2, py + 4, W + 4, 4);
    const ex = px + 3 * TS,
      ey = py + 2 * TS;
    g.fillStyle = '#0c0e16';
    g.fillRect(ex - 3, ey, TS + 6, H - 2 * TS);
    g.fillStyle = '#e05a8a';
    g.fillRect(ex - 5, ey - 4, TS + 10, 3);
  },
};

/** Wahrzeichen der Zukunft (Mondstation Lumen). */
const SPACE = {
  /** Sternwarte: Kuppel mit Spalt und Teleskop (4×4). */
  observatory(g, px, py) {
    const W = 4 * TS,
      H = 4 * TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + H - 3, W - 4, 4);
    g.fillStyle = '#c8d0e0';
    g.fillRect(px + 4, py + 24, W - 8, H - 24);
    g.fillStyle = '#e8ecf4';
    g.beginPath();
    g.arc(px + W / 2, py + 26, W / 2 - 4, Math.PI, 0);
    g.fill();
    g.fillStyle = '#9aa4b8';
    g.beginPath();
    g.arc(px + W / 2 + 6, py + 26, W / 2 - 10, Math.PI * 1.1, Math.PI * 1.9);
    g.fill();
    g.fillStyle = '#1a2038';
    g.fillRect(px + W / 2 - 3, py + 2, 6, 24);
    g.fillStyle = '#5a6478';
    g.save();
    g.translate(px + W / 2, py + 14);
    g.rotate(-0.6);
    g.fillRect(-2, -14, 5, 16);
    g.restore();
    g.fillStyle = '#40e0ff';
    g.fillRect(px + 6, py + 36, W - 12, 2);
    g.fillStyle = '#1a2038';
    g.beginPath();
    g.roundRect(px + W / 2 - 6, py + H - 16, 12, 16, [6, 6, 0, 0]);
    g.fill();
  },
  /** Kommandozentrale mit Glasfront und Antennen (6×4). */
  command(g, px, py) {
    const W = 6 * TS,
      H = 4 * TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + H - 3, W - 4, 4);
    g.fillStyle = '#d8dce8';
    g.beginPath();
    g.roundRect(px + 2, py + 2, W - 4, H - 2, [14, 14, 2, 2]);
    g.fill();
    g.fillStyle = '#b8c0d0';
    g.fillRect(px + 2, py + H - 10, W - 4, 10);
    g.fillStyle = '#1a3050';
    g.beginPath();
    g.roundRect(px + 10, py + 10, W - 20, 18, 8);
    g.fill();
    g.fillStyle = 'rgba(64,224,255,.35)';
    g.fillRect(px + 14, py + 13, W - 28, 3);
    g.fillStyle = '#1a2038';
    g.fillRect(px + W / 2 - 8, py + H - 20, 16, 20);
    g.fillStyle = '#40e0ff';
    g.fillRect(px + W / 2 - 8, py + H - 22, 16, 2);
    g.strokeStyle = '#9aa4b8';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(px + 12, py + 4);
    g.lineTo(px + 12, py - 16);
    g.moveTo(px + W - 14, py + 4);
    g.lineTo(px + W - 14, py - 10);
    g.stroke();
    g.fillStyle = '#e8ecf4';
    g.beginPath();
    g.ellipse(px + W - 14, py - 12, 7, 3, -0.3, 0, Math.PI);
    g.fill();
  },
  /** Sockel des Hologramms; den Planeten malt scene.js (2×2). */
  hologram(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 4, py + 26, 24, 5);
    g.fillStyle = '#5a6478';
    g.beginPath();
    g.ellipse(px + 16, py + 24, 13, 5, 0, 0, 7);
    g.fill();
    g.fillStyle = '#8a94a8';
    g.beginPath();
    g.ellipse(px + 16, py + 22, 11, 4, 0, 0, 7);
    g.fill();
    g.fillStyle = '#40e0ff';
    g.beginPath();
    g.ellipse(px + 16, py + 22, 7, 2.4, 0, 0, 7);
    g.fill();
  },
  /** Versorgungsautomat des Quartiermeisters (2×2). */
  supply(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + 27, 28, 5);
    g.fillStyle = '#d8dce8';
    g.beginPath();
    g.roundRect(px + 3, py - 4, 26, 34, 4);
    g.fill();
    g.fillStyle = '#1a2038';
    g.fillRect(px + 6, py, 20, 14);
    g.fillStyle = '#ffd040';
    g.fillRect(px + 8, py + 2, 4, 4);
    g.fillStyle = '#e05a8a';
    g.fillRect(px + 14, py + 2, 4, 4);
    g.fillStyle = '#40e0ff';
    g.fillRect(px + 20, py + 2, 4, 4);
    g.fillRect(px + 8, py + 8, 16, 3);
    g.fillStyle = '#5a6478';
    g.fillRect(px + 8, py + 18, 16, 6);
  },
  /** Steuerkonsole mit Bildschirmen (2×2). */
  console(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + 27, 28, 5);
    g.fillStyle = '#8a94a8';
    g.fillRect(px + 2, py + 12, 28, 18);
    g.fillStyle = '#1a2038';
    g.fillRect(px + 3, py - 2, 12, 12);
    g.fillRect(px + 17, py - 2, 12, 12);
    g.fillStyle = '#5ae05a';
    g.fillRect(px + 5, py + 2, 8, 1);
    g.fillRect(px + 5, py + 5, 5, 1);
    g.fillStyle = '#40e0ff';
    g.beginPath();
    g.arc(px + 23, py + 4, 4, 0, 7);
    g.stroke();
    for (let k = 0; k < 6; k++) {
      g.fillStyle = ['#e05a8a', '#ffd040', '#5ae05a'][k % 3];
      g.fillRect(px + 5 + k * 4, py + 16, 2, 2);
    }
  },
  /** Wohnmodul: Kuppel mit Bullaugen (3×3). */
  habitat(g, px, py) {
    const W = 3 * TS,
      H = 3 * TS;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + H - 3, W - 4, 4);
    g.fillStyle = '#e8ecf4';
    g.beginPath();
    g.arc(px + W / 2, py + H - 6, W / 2 - 1, Math.PI, 0);
    g.fill();
    g.fillRect(px + 1, py + H - 8, W - 2, 8);
    g.fillStyle = '#b8c0d0';
    g.fillRect(px + 1, py + H - 4, W - 2, 4);
    g.strokeStyle = 'rgba(90,100,120,.4)';
    g.lineWidth = 0.8;
    g.beginPath();
    g.arc(px + W / 2, py + H - 6, W / 2 - 8, Math.PI, 0);
    g.stroke();
    g.fillStyle = '#1a3050';
    for (const [ox, oy] of [
      [10, 22],
      [W - 10, 22],
    ]) {
      g.beginPath();
      g.arc(px + ox, py + oy, 3.5, 0, 7);
      g.fill();
    }
    g.fillStyle = '#1a2038';
    g.beginPath();
    g.roundRect(px + W / 2 - 5, py + H - 14, 10, 14, [5, 5, 0, 0]);
    g.fill();
    g.fillStyle = '#40e0ff';
    g.fillRect(px + W / 2 - 5, py + H - 16, 10, 1.5);
  },
  /** Leuchtbake (1 Kachel); das Blinken malt scene.js. */
  beacon(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 4, py + 13, 8, 3);
    g.fillStyle = '#8a94a8';
    g.fillRect(px + 6, py - 6, 4, 20);
    g.fillStyle = '#d8dce8';
    g.fillRect(px + 5, py - 9, 6, 4);
  },
  /** Solarpaneele (2×1). */
  solar(g, px, py) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + 2, py + 13, 28, 3);
    g.fillStyle = '#8a94a8';
    g.fillRect(px + 15, py + 4, 2, 10);
    g.fillStyle = '#1a3070';
    g.beginPath();
    g.moveTo(px, py + 6);
    g.lineTo(px + 4, py - 4);
    g.lineTo(px + 32, py - 4);
    g.lineTo(px + 28, py + 6);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(140,180,255,.6)';
    g.lineWidth = 0.6;
    g.beginPath();
    for (let k = 1; k < 6; k++) {
      g.moveTo(px + k * 5.3 + 1, py + 6);
      g.lineTo(px + k * 5.3 + 4, py - 4);
    }
    g.moveTo(px + 2, py + 1);
    g.lineTo(px + 30, py + 1);
    g.stroke();
  },
  /** Rakete auf der Startrampe (3×3, ragt hoch hinaus). */
  rocket(g, px, py) {
    const cx0 = px + 1.5 * TS;
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.fillRect(px + 2, py + 42, 44, 6);
    g.fillStyle = '#5a6478';
    g.fillRect(px + 2, py + 36, 44, 8);
    g.fillStyle = '#e8ecf4';
    g.beginPath();
    g.moveTo(cx0 - 9, py + 36);
    g.lineTo(cx0 - 9, py - 30);
    g.quadraticCurveTo(cx0, py - 60, cx0 + 9, py - 30);
    g.lineTo(cx0 + 9, py + 36);
    g.closePath();
    g.fill();
    g.fillStyle = '#c8d0e0';
    g.fillRect(cx0 + 3, py - 30, 6, 66);
    g.fillStyle = '#d83a3a';
    g.beginPath();
    g.moveTo(cx0 - 9, py + 20);
    g.lineTo(cx0 - 18, py + 38);
    g.lineTo(cx0 - 9, py + 36);
    g.closePath();
    g.moveTo(cx0 + 9, py + 20);
    g.lineTo(cx0 + 18, py + 38);
    g.lineTo(cx0 + 9, py + 36);
    g.closePath();
    g.fill();
    g.fillStyle = '#1a3050';
    g.beginPath();
    g.arc(cx0, py - 18, 4.5, 0, 7);
    g.fill();
    g.fillStyle = '#40e0ff';
    g.beginPath();
    g.arc(cx0 - 1, py - 19, 1.8, 0, 7);
    g.fill();
    g.fillStyle = '#e05a8a';
    g.fillRect(cx0 - 9, py + 2, 18, 3);
  },
  /** Krater (2×2). */
  crater(g, px, py) {
    g.fillStyle = '#86848e';
    g.beginPath();
    g.ellipse(px + 16, py + 17, 15, 12, 0, 0, 7);
    g.fill();
    g.fillStyle = '#5a5866';
    g.beginPath();
    g.ellipse(px + 16, py + 18, 11, 8, 0, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.25)';
    g.beginPath();
    g.ellipse(px + 18, py + 21, 8, 4, 0, 0, Math.PI);
    g.fill();
  },
  /** Sternenreaktor: Kuppelbau mit Energieringen und Schleusentor (7×4). */
  reactor(g, px, py) {
    const W = 7 * TS,
      H = 4 * TS,
      cx0 = px + W / 2;
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.fillRect(px + 2, py + H - 3, W - 4, 5);
    g.fillStyle = '#c8d0e0';
    g.fillRect(px, py + 16, W, H - 16);
    g.fillStyle = '#e8ecf4';
    g.beginPath();
    g.arc(cx0, py + 18, 34, Math.PI, 0);
    g.fill();
    g.strokeStyle = '#40e0ff';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(cx0, py + 4, 40, 8, 0, Math.PI * 1.05, Math.PI * 1.95);
    g.stroke();
    g.beginPath();
    g.ellipse(cx0, py - 4, 30, 6, 0, Math.PI * 1.05, Math.PI * 1.95);
    g.stroke();
    g.fillStyle = '#9aa4b8';
    g.fillRect(px, py + 16, W, 3);
    for (const sx of [px + 6, px + W - 22]) {
      g.fillStyle = '#1a3050';
      g.beginPath();
      g.roundRect(sx, py + 24, 16, 14, 4);
      g.fill();
    }
    const ex = px + 3 * TS,
      ey = py + 2 * TS;
    g.fillStyle = '#0a0c18';
    g.fillRect(ex - 3, ey, TS + 6, H - 2 * TS);
    for (let k = 0; k < 6; k++) {
      g.fillStyle = k % 2 ? '#1a1a20' : '#f0c020';
      g.fillRect(ex - 5 + k * ((TS + 10) / 6), ey - 4, (TS + 10) / 6, 3);
    }
  },
};

/** Eingangsgebäude der Dungeons aus Kapitel 2 (Grundfläche l.w × l.h Kacheln). */
function drawHall(g, l) {
  const px = l.x * TS,
    py = l.y * TS,
    W = l.w * TS,
    H = l.h * TS,
    dx = px + Math.floor(l.w / 2) * TS,
    dy = py + H - TS;
  const door = (c) => {
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(dx + 1, dy - 6, 14, 22, [7, 7, 0, 0]);
    g.fill();
  };
  g.fillStyle = 'rgba(0,0,0,.25)';
  g.fillRect(px + 2, py + H - 4, W - 4, 6);
  if (l.k === 'frostgate') {
    g.fillStyle = '#8ab0cc';
    g.fillRect(px, py + 8, W, H - 8);
    g.fillStyle = '#cfe4f2';
    g.fillRect(px + 2, py + 8, W - 4, H - 14);
    for (let k = 0; k < l.w; k++) {
      g.fillStyle = '#f4fbff';
      g.beginPath();
      g.moveTo(px + k * TS + 2, py + 10);
      g.lineTo(px + k * TS + 8, py - 6 - (k % 2) * 8);
      g.lineTo(px + k * TS + 14, py + 10);
      g.fill();
    }
    g.fillStyle = 'rgba(127,224,255,.5)';
    for (let k = 1; k < l.w - 1; k += 2) g.fillRect(px + k * TS + 5, py + 22, 6, 10);
    door('#16283a');
  } else if (l.k === 'bogtree') {
    g.fillStyle = '#4a3420';
    g.beginPath();
    g.moveTo(px + 6, py + H);
    g.quadraticCurveTo(px + W / 2, py + 10, px + W - 6, py + H);
    g.fill();
    g.fillStyle = '#5a4026';
    g.fillRect(px + W / 2 - 22, py + 10, 44, H - 10);
    g.fillStyle = '#6e5032';
    g.fillRect(px + W / 2 - 18, py + 10, 6, H - 12);
    const blobs = [
      [0.15, 0.1, 16],
      [0.4, -0.15, 20],
      [0.65, -0.1, 19],
      [0.88, 0.12, 15],
      [0.5, 0.15, 18],
    ];
    for (const [fx, fy, r] of blobs) {
      g.fillStyle = '#3e5a26';
      g.beginPath();
      g.arc(px + W * fx, py + H * fy, r, 0, 7);
      g.fill();
      g.fillStyle = '#5a7a34';
      g.beginPath();
      g.arc(px + W * fx - 4, py + H * fy - 4, r * 0.6, 0, 7);
      g.fill();
    }
    door('#120c06');
    g.fillStyle = 'rgba(200,224,112,.6)';
    g.fillRect(dx + 5, dy - 2, 2, 2);
    g.fillRect(dx + 10, dy + 1, 2, 2);
  } else if (l.k === 'ruinhall') {
    g.fillStyle = '#8a8274';
    g.fillRect(px, py + 14, W, H - 14);
    g.fillStyle = '#a89f8e';
    g.beginPath();
    g.moveTo(px - 4, py + 16);
    g.lineTo(px + W * 0.45, py - 4);
    g.lineTo(px + W * 0.55, py + 2);
    g.lineTo(px + W * 0.7, py - 2);
    g.lineTo(px + W + 4, py + 16);
    g.fill();
    g.fillStyle = '#c8bfae';
    for (let k = 0; k < 5; k++) {
      const cx0 = px + 6 + k * ((W - 20) / 4);
      const broken = k === 1 || k === 4;
      g.fillRect(cx0, py + (broken ? 30 : 18), 8, H - (broken ? 32 : 20));
    }
    g.fillStyle = '#5c8a3c';
    g.fillRect(px + 4, py + H - 8, 12, 6);
    g.fillRect(px + W - 20, py + 18, 8, 5);
    door('#1a140c');
  } else if (l.k === 'skyspire') {
    g.fillStyle = '#d0c8ea';
    g.fillRect(px + 6, py + 10, W - 12, H - 10);
    g.fillStyle = '#f4f0ff';
    g.fillRect(px + 10, py + 10, W - 20, H - 12);
    g.fillStyle = '#8a78c8';
    g.beginPath();
    g.moveTo(px + 2, py + 14);
    g.lineTo(px + W / 2, py - 40);
    g.lineTo(px + W - 2, py + 14);
    g.fill();
    g.fillStyle = '#b0a0e8';
    g.beginPath();
    g.moveTo(px + W / 2, py - 40);
    g.lineTo(px + W / 2 + 6, py + 14);
    g.lineTo(px + W - 2, py + 14);
    g.fill();
    g.fillStyle = '#ffe9a8';
    g.beginPath();
    g.arc(px + W / 2, py - 40, 3, 0, 7);
    g.fill();
    door('#2a2058');
  }
}
