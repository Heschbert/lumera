/** Anzeige: Herzen, Vorräte, Flammen, Bossleiste; Kartenbild für ui/mapview.js. */
import { game } from '../core/state.js';
import { mainDone } from '../game/gate.js';
import { ED } from '../entities/enemies.js';
import { drawItemIcon } from './hero.js';
import { xpNext } from '../game/progress.js';
import { TS } from '../core/config.js';
import { settings } from '../core/settings.js';
import { goalSpotCached } from '../game/goal.js';
import { visibleNpcs } from '../game/story.js';
import { SPOTS } from '../game/evening.js';
import { solemn } from '../game/solemn.js';
import { dlg } from '../ui/dialog.js';
import { DPR, SC, cv, cx, hudL, hudR, hudT } from './view.js';
import { drawSprite } from './sprites.js';
import { drawQuestCard } from './questcard.js';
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
  KL,
  LTR,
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
  const sick = game.P.poison > 0;
  g.addColorStop(0, sick ? '#9cff6a' : low ? '#ff6a6a' : '#ff4a4a');
  g.addColorStop(1, sick ? '#1f6a12' : '#8a0c18');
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
  cx.fillText(`Stufe ${S.lv}`, 100 * u, 7 * u);
  // Erfahrungsbalken
  const xf = S.lv >= 50 ? 1 : Math.min(1, S.xp / xpNext(S.lv));
  cx.fillStyle = 'rgba(255,255,255,.15)';
  cx.fillRect(24 * u, 17 * u, 136 * u, 4 * u);
  cx.fillStyle = '#5ab4ff';
  cx.fillRect(24 * u, 17 * u, 136 * u * xf, 4 * u);
}

/**
 * Zustände am Bildschirmrand (#52): roter Blitz bei Treffern, Herzschlag bei
 * wenig Leben, grünes Pulsieren bei Gift.
 */
function edge(color, a, inner = 0.32) {
  if (a <= 0.01) return;
  const w = cv.width,
    h = cv.height,
    g = cx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * inner,
      w / 2,
      h / 2,
      Math.hypot(w, h) / 2,
    );
  g.addColorStop(0, color + '0)');
  g.addColorStop(1, color + Math.min(0.85, a).toFixed(3) + ')');
  cx.fillStyle = g;
  cx.fillRect(0, 0, w, h);
}

function drawStatusEdge() {
  if (game.state !== 'play') return;
  const S = game.S,
    t = performance.now() / 1000,
    low = S.hp / S.max;
  if (low < 0.25 && S.hp > 0) {
    // Herzschlag: zwei kurze Schläge, schneller je weniger Leben
    const rate = 1.1 + (0.25 - low) * 6,
      ph = (t * rate) % 1,
      beat = Math.max(0, 1 - ph * 6) + 0.6 * Math.max(0, 1 - Math.abs(ph - 0.25) * 6);
    edge('rgba(90,0,8,', 0.45 + beat * 0.4 * (1 - low * 2), 0.18);
    edge('rgba(255,30,40,', beat * 0.35, 0.3);
  }
  if (game.P.poison > 0) {
    const fade = Math.min(1, game.P.poison);
    edge('rgba(14,40,6,', 0.7 * fade, 0.15);
    edge(
      'rgba(170,255,60,',
      (0.35 + 0.25 * Math.sin(t * 5)) * fade,
      0.3 + 0.04 * Math.sin(t * 3.1),
    );
  }
  if (game.hurtFx > 0) edge('rgba(220,20,30,', game.hurtFx * 0.6, 0.22);
}

/** Zuruf einer Spielszene (`r.call`): Satz und kleiner darunter, was zu tun ist; hält das Spiel nie an. */
function drawCall(c) {
  const u = cv.height / 390,
    x = cv.width * 0.43;
  cx.save();
  cx.globalAlpha = Math.max(0, Math.min(1, c.t * 4, (c.life - c.t) * 2.5));
  cx.textAlign = 'center';
  cx.textBaseline = 'middle';
  cx.lineJoin = 'round';
  cx.strokeStyle = 'rgba(4,4,12,.88)';
  for (const [t, size, y, col] of [
    [c.tx, 21, c.sub ? 58 : 36, '#f4ecd8'],
    [c.sub, 17, 30, '#ffd76a'],
  ]) {
    if (!t) continue;
    cx.font = `700 ${Math.round(size * u)}px "Pixelify Sans"`;
    cx.lineWidth = 5.5 * u;
    cx.fillStyle = col;
    cx.strokeText(t, x, cv.height - y * u);
    cx.fillText(t, x, cv.height - y * u);
  }
  cx.restore();
}

/** Zuruf in der Nacht der Leere: groß und umrandet unten im Bild, neben den Tasten, nicht auf den Figuren. */
function drawNightCall() {
  const told = game.run?.call || game.hall?.call;
  if (told && !dlg) return drawCall(told);
  const ev = game.evening;
  const a =
    (ev && SPOTS[ev.i] ? ev : null) ||
    game.nightAct ||
    (game.flee?.t < 5 || game.flee?.lost ? game.flee : null);
  if (!a || dlg) return;
  const tx =
    a === ev
      ? SPOTS[ev.i].call
      : a === game.nightAct
        ? 'Zu Mira! Oder auf ihn los!'
        : !a.hand
          ? 'Nimm Miras Hand!'
          : 'Lauf nach Osten!';
  const u = cv.height / 390;
  cx.save();
  cx.globalAlpha = Math.min(1, a.t * 3);
  cx.font = `700 ${Math.round(24 * u)}px "Pixelify Sans"`;
  cx.textAlign = 'center';
  cx.textBaseline = 'middle';
  cx.lineJoin = 'round';
  cx.lineWidth = 6 * u;
  cx.strokeStyle = 'rgba(4,4,12,.9)';
  cx.fillStyle = '#ffe9a8';
  const x = cv.width * 0.45,
    y = cv.height - 38 * u;
  cx.strokeText(tx, x, y);
  cx.fillText(tx, x, y);
  cx.restore();
}

export function drawHUD() {
  if (game.state === 'title' || game.state === 'end') return;
  drawNightCall();
  drawStatusEdge();
  // Statusfeld: auf niedrigen Bildschirmen (Safari mit Leisten) kleiner, damit es weniger Spielfläche deckt
  const u = DPR * Math.max(0.8, Math.min(1.3, innerHeight / 430));
  const pad = 10 * u;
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
    const parts = game.world.def.main;
    if (parts) item('bkey', `${mainDone()}/${parts.length}`);
    else if (game.S.bkeys[game.world.id]) item('bkey', '');
  }
  cx.restore();
  // Die drei Flammen-Lichter oben sind entfernt (#32): sie verdeckten Risse in Wänden.
  // Fortschritt steht im Menü. Die Linsen zeigen wir nur noch draußen.
  cx.save();
  cx.translate(cv.width / 2, pad + 10 * u);
  // Linsen (Kapitel 2)
  if (game.world.id === 'over' && (game.S.flags.sealSeen || game.S.lenses > 0)) {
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
    // Fundmeldungen dezent und durchscheinend (#76)
    cx.globalAlpha = game.banner.small ? a * 0.72 : a;
    const sm = game.banner.small,
      y = cv.height * (sm ? 0.1 : 0.28);
    cx.font = `700 ${(sm ? 17 : 30) * u}px "Pixelify Sans"`;
    cx.textAlign = 'center';
    if (sm) {
      // dunkles Band, damit die Fundmeldung auf hellem Boden lesbar bleibt
      const w = cx.measureText(game.banner.t).width + 28 * u;
      cx.fillStyle = 'rgba(12,10,24,.45)';
      cx.beginPath();
      cx.roundRect(cv.width / 2 - w / 2, y - 21 * u, w, 30 * u, 8 * u);
      cx.fill();
    }
    cx.fillStyle = 'rgba(0,0,0,.5)';
    cx.fillText(game.banner.t, cv.width / 2 + 2 * u, y + 2 * u);
    cx.fillStyle = '#ffe9a8';
    cx.fillText(game.banner.t, cv.width / 2, y);
    cx.globalAlpha = 1;
  }
  drawGoalArrow(u);
  drawQuestCard(cx, cv, u);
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
    const B = game.boss,
      hit = Math.max(0, 1 - (game.tm - (game.bossHitAt ?? -9)) / 0.35);
    // Zweite Phase: Name pulsiert rot
    cx.fillStyle = B.p2 ? `rgb(255,${120 + Math.round(60 * Math.sin(game.tm * 6))},90)` : '#ffd77a';
    cx.fillText(ED[B.t].name, mid, by - 8 * u);
    cx.save();
    if (hit > 0) cx.translate((Math.random() - 0.5) * 3 * u * hit, 0);
    cx.fillStyle = '#3a1a22';
    cx.fillRect(bx, by, w, 7 * u);
    // Nachlauf: verlorene Lebenskraft schmilzt sichtbar ab
    const f = Math.max(0, B.hp) / B.max;
    B.lag = Math.max(f, (B.lag ?? f) - 0.006);
    cx.fillStyle = '#ffe9c0';
    cx.fillRect(bx, by, w * B.lag, 7 * u);
    cx.fillStyle = B.p2 ? '#ff2a3a' : '#ff4a5c';
    cx.fillRect(bx, by, w * f, 7 * u);
    if (hit > 0) {
      cx.fillStyle = `rgba(255,255,255,${hit * 0.6})`;
      cx.fillRect(bx, by, w * f, 7 * u);
    }
    // Marke bei der Hälfte: dort wechselt der Boss in die zweite Phase
    cx.fillStyle = 'rgba(0,0,0,.7)';
    cx.fillRect(bx + w / 2 - u, by - u, 2 * u, 9 * u);
    cx.restore();
  }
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
/** Flächen der sichtbaren Bildschirmknöpfe in Leinwand-Pixeln, alle halbe Sekunde neu gelesen. */
let btnRects = [],
  btnAt = -1;
function buttonRects() {
  if (Math.abs(game.tm - btnAt) < 0.5) return btnRects;
  btnAt = game.tm;
  btnRects = [];
  for (const b of document.querySelectorAll('.btn')) {
    const r = b.getBoundingClientRect();
    if (r.width && r.height && getComputedStyle(b).visibility !== 'hidden')
      btnRects.push([r.left * DPR, r.top * DPR, r.right * DPR, r.bottom * DPR]);
  }
  return btnRects;
}

/**
 * Rückt einen Punkt zur Bildmitte hin, bis er mit Abstand `m` neben allen Knöpfen liegt (#99:
 * zeigt das Ziel nach rechts unten, lag der Pfeil sonst unter A, B und den Symbolen).
 */
function clearOfButtons(x, y, m) {
  const cxm = cv.width / 2,
    cym = cv.height / 2,
    rs = buttonRects();
  for (let t = 1; t > 0.2; t -= 0.03) {
    const px = cxm + (x - cxm) * t,
      py = cym + (y - cym) * t;
    if (!rs.some((r) => px > r[0] - m && px < r[2] + m && py > r[1] - m && py < r[3] + m))
      return [px, py];
  }
  return [x, y];
}

/** Geglätteter Zustand des Richtungspfeils (Winkel, Sichtbarkeit, letzter Zeitpunkt). */
const arrow = { ang: null, a: 0, star: 0, tm: 0, calm: 1 };

/**
 * Ruhiger Richtungspfeil: Liegt das Ziel außerhalb des Bildes, wandert ein
 * kleiner Pfeil auf einer Ellipse am Bildrand entlang und zeigt dorthin. Ist das Ziel im Bild,
 * steht dort ein stiller Stern. Alles blendet weich ein und aus.
 */
function drawGoalArrow(u) {
  const dt = Math.min(0.1, Math.max(0, game.tm - arrow.tm));
  arrow.tm = game.tm;
  const on =
    settings.goal &&
    settings.arrow &&
    game.state === 'play' &&
    !dlg &&
    (game.world.ow || game.world.goal) &&
    !solemn();
  const g = on ? goalSpotCached() : null;
  let wantArrow = 0,
    wantStar = 0,
    gx = 0,
    gy = 0,
    px = 0,
    py = 0,
    target = arrow.ang;
  // Soll Lio mit jemandem sprechen, hängt der Stern über genau dieser Figur
  const who = g && visibleNpcs().find((n) => Math.hypot(n.x - g.x, n.y - g.y) < 1.6);
  game.goalNpc = who || null;
  if (g) {
    gx = ((who ? who.x : g.x) * TS - game.cam.x) * SC;
    gy = ((who ? who.y * TS - 12 : g.y * TS) - game.cam.y) * SC;
    px = (game.P.x - game.cam.x) * SC;
    py = (game.P.y - 4 - game.cam.y) * SC;
    // Wie weit liegt das Ziel im Bild? Negativ: draußen. Statt hart umzuschalten (#67)
    // gleitet der Pfeil mit wachsendem `inside` vom Rand zum Ziel und geht in den Stern über.
    const m = 40 * u,
      edge = Math.min(gx - m, cv.width - m - gx, gy - m, cv.height - m - gy),
      inside = Math.max(0, Math.min(1, (edge + 50 * u) / (100 * u)));
    wantStar = inside > 0.5 ? 1 : 0;
    wantArrow = 1 - inside;
    target = Math.atan2(gy - py, gx - px);
  }
  // weich ein- und ausblenden
  const k = Math.min(1, dt * 4);
  arrow.a += (wantArrow - arrow.a) * k;
  arrow.glide = (arrow.glide || 0) + (1 - wantArrow - (arrow.glide || 0)) * k;
  arrow.star += (wantStar - arrow.star) * k;
  // wie die Zielanzeige: nach ein paar Sekunden blasser (#124)
  arrow.calm +=
    ((game.goalCalm ? 0.4 : 1) - arrow.calm) * Math.min(1, dt * (game.goalCalm ? 0.4 : 4));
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
    // kleiner, wippender Stern (#57) mit Lichtschein und Strahl nach unten zur Figur
    const bob = Math.sin(game.tm * 3) * 2 * u,
      sy = gy - (who ? 23 * SC : 18 * u) + bob,
      col = g.pinned ? '127,224,255' : '255,215,122';
    cx.globalAlpha = arrow.star * Math.max(0.55, arrow.calm);
    const gl = cx.createRadialGradient(gx, sy, 1, gx, sy, 22 * u);
    gl.addColorStop(0, `rgba(${col},.55)`);
    gl.addColorStop(1, `rgba(${col},0)`);
    cx.fillStyle = gl;
    cx.fillRect(gx - 24 * u, sy - 24 * u, 48 * u, 48 * u);
    const beam = cx.createLinearGradient(0, sy, 0, gy + 19 * SC);
    beam.addColorStop(0, `rgba(${col},.35)`);
    beam.addColorStop(1, `rgba(${col},0)`);
    cx.fillStyle = beam;
    cx.fillRect(gx - 2 * u, sy, 4 * u, gy + 19 * SC - sy);
    if (who) {
      // Lichtring zu Füßen der gesuchten Figur
      for (const o of [0, 0.5]) {
        const p = (game.tm * 0.7 + o) % 1;
        cx.strokeStyle = `rgba(${col},${0.95 * (1 - p)})`;
        cx.lineWidth = 3 * u;
        cx.beginPath();
        cx.ellipse(gx, gy + 19 * SC, (5 + p * 8) * SC, (1.8 + p * 3) * SC, 0, 0, 7);
        cx.stroke();
      }
    }
    cx.lineWidth = 1.5 * u;
    cx.strokeStyle = 'rgba(40,24,0,.85)';
    cx.fillStyle = g.pinned ? '#7fe0ff' : '#ffd77a';
    star5(gx, sy, (10 + Math.sin(game.tm * 6) * 0.8) * u);
  }
  if (arrow.a > 0.02) {
    // Auf einer Ellipse am Bildrand: so bleiben die Ecken (Lebensanzeige,
    // Knöpfe) frei, und der Pfeil wandert ruhig mit der Richtung mit.
    const c = Math.cos(arrow.ang),
      s = Math.sin(arrow.ang);
    const rx = cv.width / 2 - 40 * u,
      ry = cv.height / 2 - 46 * u;
    // vom Rand zum Ziel gleiten, je näher es ins Bild kommt
    const gl = Math.min(1, arrow.glide),
      ex = cv.width / 2 + c * rx,
      ey = cv.height / 2 + s * ry;
    // Goldener Pfeil ohne Scheibe, pulsiert leicht und zeigt nach außen
    const pulse = 1.4 + Math.sin(game.tm * 4) * 0.1;
    cx.globalAlpha = arrow.a * 0.92 * arrow.calm;
    const [ax, ay] = clearOfButtons(
      ex + (gx - c * 26 * u - ex) * gl,
      ey + (gy - s * 26 * u - ey) * gl,
      22 * u,
    );
    cx.translate(ax, ay);
    cx.rotate(arrow.ang);
    cx.scale(pulse * u, pulse * u);
    cx.shadowColor = g.pinned ? 'rgba(90,210,255,.7)' : 'rgba(255,200,90,.6)';
    cx.shadowBlur = 8 * u;
    cx.beginPath();
    cx.moveTo(14, 0);
    cx.lineTo(-6, -11);
    cx.lineTo(-1, 0);
    cx.lineTo(-6, 11);
    cx.closePath();
    const gr = cx.createLinearGradient(-6, -11, 14, 0);
    gr.addColorStop(0, g.pinned ? '#d6f6ff' : '#fff2c0');
    gr.addColorStop(1, g.pinned ? '#2aa8e0' : '#f0b23a');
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
    [KL]: [134, 118, 104],
    [LTR]: [176, 130, 80],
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
