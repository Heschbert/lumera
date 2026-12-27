/** Bild zum Vorspann (`game/opening.js`): Boot im Sturm, Schnee, graue Flut, Kinobalken, Sätze und Titel. */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { SHOTS, SNOW_GIRL, boatAt } from '../game/opening.js';
import { WA } from '../world/tiles.js';
import { drawBoat } from './coast.js';
import { SC, VH, VW, cv, cx } from './view.js';

/** Sekunden, die eine Einstellung auf- und abblendet. */
const FADE = 1.1;

const clamp = (k) => Math.min(1, Math.max(0, k));

/** Zeigt die Einstellung das offene Meer (Bäume und Wiese im Westen fallen weg)? */
export const openSea = () => ['boat', 'grey', 'title'].includes(game.opening?.id);

/** Unter den Figuren, in Weltkoordinaten. */
export function drawOpeningWorld() {
  const o = game.opening;
  if (!o) return;
  const T = game.tm;
  if (openSea()) {
    // Für den Blick aufs offene Meer reicht die Bucht im Westen bis zum Horizont
    const x0 = Math.floor(game.cam.x / TS),
      y0 = Math.floor(game.cam.y / TS);
    const w = game.world;
    for (let y = y0; y <= y0 + VH / TS + 1; y++)
      for (let x = x0; x < 20; x++) {
        // nach Osten hin geht das gemalte Meer weich in die Bucht über
        const a = x < 16 ? 1 : 1 - (x - 15) * 0.2;
        if (x >= 15 && w.t[y * w.w + x] !== WA) continue;
        cx.globalAlpha = a;
        cx.fillStyle = ['#2f7fae', '#2d79a6', '#3184b4'][(x * 7 + y * 13 + ((x * y) % 5)) % 3];
        cx.fillRect(x * TS, y * TS, TS + 0.3, TS + 0.3);
        const s = Math.sin(T * 1.4 + x * 1.7 + y * 2.3) * 2;
        cx.fillStyle = 'rgba(190,225,245,.4)';
        cx.fillRect(x * TS + 3 + s, y * TS + 5 + ((x + y) % 3) * 3, 7, 1);
      }
    cx.globalAlpha = 1;
  }
  if (o.id === 'boat' || o.id === 'winter') {
    // Das alte Boot liegt noch nicht (oder unter Schnee) am Strand
    cx.fillStyle = '#efd49a';
    cx.fillRect(30 * TS, 69 * TS, 4 * TS, 2 * TS);
  }
  if (o.id === 'winter') {
    // Schneedecke über Sand und Wiese, das Meer bleibt dunkel
    const w = game.world,
      x0 = Math.floor(game.cam.x / TS),
      y0 = Math.floor(game.cam.y / TS);
    for (let y = y0; y <= y0 + VH / TS + 1; y++)
      for (let x = x0; x <= x0 + VW / TS + 1; x++) {
        const sea = w.t[y * w.w + x] === WA;
        cx.fillStyle = sea ? 'rgba(20,34,64,.45)' : '#c6d8fa';
        cx.fillRect(x * TS, y * TS, TS + 0.3, TS + 0.3);
      }
    drawSnow(o, w, x0, y0);
  }
  if (o.id === 'boat') {
    const b = boatAt(o.t);
    // Wellenkämme
    cx.strokeStyle = 'rgba(210,230,250,.35)';
    cx.lineWidth = 1;
    for (let i = 0; i < 26; i++) {
      const x = game.cam.x + ((i * 71 + T * 34) % (VW + 40)) - 20,
        y = game.cam.y + ((i * 43) % VH);
      if (x > 28 * TS || y < 60.5 * TS) continue;
      cx.beginPath();
      cx.moveTo(x - 7, y);
      cx.quadraticCurveTo(x, y - 4 - Math.sin(T * 3 + i) * 2, x + 7, y);
      cx.stroke();
    }
    cx.save();
    cx.translate(b.x, b.y);
    cx.rotate(b.a);
    drawBoat(cx, -16, -8);
    // das Bündel im Boot: Decke, ein kleines Gesicht
    cx.fillStyle = '#5a7a8a';
    cx.beginPath();
    cx.ellipse(1, -5, 7, 4.5, 0, 0, 7);
    cx.fill();
    cx.fillStyle = '#f0c8a0';
    cx.beginPath();
    cx.arc(-5, -6.5, 2.6, 0, 7);
    cx.fill();
    cx.fillStyle = '#7a4a22';
    cx.fillRect(-7.4, -9.4, 5, 1.8);
    // Laterne am Bug
    cx.fillStyle = '#3a2616';
    cx.fillRect(12, -16, 1.4, 12);
    cx.fillStyle = '#ffe9a0';
    cx.fillRect(10.8, -18, 4, 4.4);
    cx.restore();
  }
  if (o.id === 'grey' && o.t > 8.6 && o.t < 10.2) {
    // Einen Herzschlag lang steht jemand auf dem Wasser
    const a = o.t < 9.4 ? 1 : Math.max(0, 1 - (o.t - 9.4) / 0.8),
      x = 18.5 * TS,
      y = 65.4 * TS;
    cx.globalAlpha = Math.min(1, a);
    cx.fillStyle = 'rgba(10,8,16,.5)';
    cx.beginPath();
    cx.ellipse(x, y + 12, 16, 4, 0, 0, 7);
    cx.fill();
    cx.fillStyle = '#0c0a14';
    cx.beginPath();
    cx.moveTo(x - 10, y + 12);
    cx.quadraticCurveTo(x - 9, y - 8, x - 6, y - 12);
    cx.quadraticCurveTo(x, y - 26, x + 6, y - 12);
    cx.quadraticCurveTo(x + 9, y - 8, x + 10, y + 12);
    cx.fill();
    cx.fillStyle = '#c8b8ff';
    cx.fillRect(x - 3.6, y - 14, 2.2, 1.8);
    cx.fillRect(x + 1.4, y - 14, 2.2, 1.8);
    cx.globalAlpha = 1;
  }
}

/** Winterstrand: Wehen, das eingeschneite Boot, die Spuren der beiden – und der Kreis um Mira, in dem es aufwärts schneit. */
function drawSnow(o, w, x0, y0) {
  const T = game.tm;
  for (let y = y0; y <= y0 + VH / TS + 1; y++)
    for (let x = x0; x <= x0 + VW / TS + 1; x++) {
      const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5,
        k = (h - Math.floor(h)) * 60;
      if (
        k > 9 ||
        Math.hypot(x - 27, y - 67.6) < 3 ||
        w.t[y * w.w + x] === WA ||
        w.t[y * w.w + x + 1] === WA
      )
        continue;
      // Wehe: heller Kamm, blauer Schatten darunter
      const X = x * TS + k,
        Y = y * TS + 3 + k;
      cx.fillStyle = 'rgba(120,146,196,.34)';
      cx.beginPath();
      cx.ellipse(X + 8, Y + 2, 13 + k, 2.6, 0, 0, 7);
      cx.fill();
      cx.fillStyle = '#dde9ff';
      cx.beginPath();
      cx.ellipse(X + 7, Y, 13 + k, 2.4, 0, 0, 7);
      cx.fill();
    }
  // dasselbe Boot am selben Fleck, dreizehn Winter später
  const b = boatAt(99);
  cx.save();
  cx.translate(b.x, 68.4 * TS);
  cx.rotate(0.1);
  drawBoat(cx, -16, -8);
  cx.fillStyle = '#eef4ff';
  cx.beginPath();
  cx.moveTo(-18, -5);
  cx.quadraticCurveTo(-8, -14, 2, -10);
  cx.quadraticCurveTo(12, -14, 18, -7);
  cx.quadraticCurveTo(4, -1, -18, -5);
  cx.fill();
  // angewehter Schnee auf der Landseite
  cx.fillStyle = '#dde9ff';
  cx.beginPath();
  cx.moveTo(4, 7);
  cx.quadraticCurveTo(13, -4, 30, 1);
  cx.quadraticCurveTo(30, 8, 4, 7);
  cx.fill();
  cx.restore();
  // Spuren: nur hinter Aldren und Lio, sonst ist der Schnee unberührt
  cx.fillStyle = 'rgba(96,120,170,.6)';
  for (const n of w.npcs) {
    if (!n.path) continue;
    const [, , px, py, qx, qy] = n.path;
    for (let x = px, i = 0; x > n.x + 0.3; x -= 0.42, i++) {
      const y = py + ((qy - py) * (px - x)) / (px - qx);
      cx.fillRect(x * TS, y * TS + 7 + (i % 2) * 4, 3.4, 2);
    }
  }
  // Der Kreis um Mira: Der Schnee leuchtet, und über ihr steigen die Flocken
  const on = clamp((o.t - SNOW_GIRL.at + 1) / 1),
    burst = Math.max(0, 1 - Math.abs(o.t - SNOW_GIRL.at) / 0.7);
  if (on <= 0) return;
  const gx = SNOW_GIRL.x * TS,
    gy = SNOW_GIRL.y * TS + 3,
    pulse = on * (0.8 + Math.sin(T * 1.7) * 0.2),
    R = 34 + burst * 26,
    glow = cx.createRadialGradient(0, 0, 0, 0, 0, R);
  glow.addColorStop(0, `rgba(150,226,255,${0.75 * pulse})`);
  glow.addColorStop(0.6, `rgba(150,214,255,${0.3 * pulse})`);
  glow.addColorStop(1, 'rgba(150,214,255,0)');
  cx.save();
  cx.translate(gx, gy);
  cx.scale(1, 0.6);
  cx.fillStyle = glow;
  cx.fillRect(-R, -R, R * 2, R * 2);
  cx.restore();
}

/** Über der Dunkelheit: Flocken, die über Mira aufwärts treiben. */
function risingSnow(o) {
  const T = game.tm,
    on = clamp((o.t - SNOW_GIRL.at + 1) / 1);
  for (let i = 0; i < 22; i++) {
    const p = (T * (0.13 + (i % 4) * 0.025) + i * 0.37) % 1,
      a = i * 2.4 + T * 0.5,
      x = SNOW_GIRL.x * TS + Math.cos(a) * (8 + (i % 5) * 4),
      y = SNOW_GIRL.y * TS + 6 + Math.sin(a) * 6 - p * 62;
    cx.fillStyle = `rgba(205,244,255,${Math.sin(p * Math.PI) * 0.95 * on})`;
    cx.fillRect((x - game.cam.x) * SC, (y - game.cam.y) * SC, 1.7 * SC, 1.7 * SC);
  }
}

/** Zusätzliche Lichter der Einstellung (Aldrens Laterne, Leuchtfeuer). */
export function openingLights(lights) {
  const o = game.opening;
  if (!o) return;
  for (const n of game.world.npcs)
    if (n.id === 'aldren') lights.push([n.x * TS + 6, n.y * TS - 6, o.id === 'boat' ? 52 : 70]);
  if (o.id === 'winter') {
    // Mondlicht auf dem Boot; der Schein im Schnee kommt erst mit Mira
    lights.push([27.4 * TS, 68 * TS, 74]);
    const on = clamp(o.t - SNOW_GIRL.at + 1);
    if (on > 0) lights.push([SNOW_GIRL.x * TS, SNOW_GIRL.y * TS, 84 * on]);
  }
  if (o.id === 'light') lights.push([31.5 * TS, 53 * TS, 150], [32.2 * TS, 61 * TS, 90]);
  if (o.id === 'boat' && o.bolt > 0) lights.push([18 * TS, 66 * TS, 30 + 420 * o.bolt]);
}

function wrap(text, max) {
  const out = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? line + ' ' + word : word;
    if (cx.measureText(next).width > max && line) (out.push(line), (line = word));
    else line = next;
  }
  return [...out, line];
}

/** Über allem, in Bildschirmpixeln. */
export function drawOpeningScreen() {
  const o = game.opening;
  if (!o) return;
  const s = SHOTS[o.i],
    W = cv.width,
    H = cv.height,
    T = game.tm,
    u = H / 390,
    left = s.dur - o.t;
  cx.save();
  cx.setTransform(1, 0, 0, 1, 0, 0);
  if (s.weather === 'rain') {
    cx.strokeStyle = 'rgba(190,210,240,.38)';
    cx.lineWidth = 1.2 * u;
    cx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = ((i * 83.7 - T * 340 * u) % (W + 80)) + (i % 2 ? W : 0),
        y = (i * 57.3 + T * (900 + (i % 5) * 90) * u) % H,
        X = ((x % (W + 80)) + W + 80) % (W + 80);
      cx.moveTo(X, y);
      cx.lineTo(X - 6 * u, y + 17 * u);
    }
    cx.stroke();
  }
  if (s.weather === 'snow') {
    cx.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 90; i++) {
      const r = (1.2 + (i % 4) * 0.7) * u,
        x = (i * 97.3 + Math.sin(T * 0.8 + i) * 22 * u + W) % W,
        y = (i * 61.7 + T * (26 + (i % 5) * 9) * u) % H;
      cx.fillRect(x, y, r * 2, r * 2);
    }
  }
  if (o.id === 'winter') risingSnow(o);
  if (o.id === 'grey') {
    // Die Farbe läuft aus dem Bild
    cx.globalCompositeOperation = 'saturation';
    cx.fillStyle = `rgba(0,0,0,${clamp((o.t - 1) / 6)})`;
    cx.fillRect(0, 0, W, H);
    cx.globalCompositeOperation = 'source-over';
  }
  if (o.id === 'title') {
    cx.fillStyle = '#05040c';
    cx.fillRect(0, 0, W, H);
    for (let i = 0; i < 50; i++) {
      const p = (T * 0.12 + i * 0.021 * 7) % 1;
      cx.fillStyle = `rgba(150,150,165,${(1 - p) * 0.35})`;
      cx.fillRect((i * 137.5) % W, H * (0.95 - p * 0.9), 2.4 * u, 2.4 * u);
    }
    const a = clamp((o.t - 0.4) / 0.9) * clamp(left / 0.7);
    cx.globalAlpha = a;
    cx.textAlign = 'center';
    cx.font = `700 ${Math.round(74 * u)}px "Pixelify Sans"`;
    cx.shadowColor = '#ffb040';
    cx.shadowBlur = 26 * u;
    cx.fillStyle = '#ffe7a0';
    cx.fillText('LUMERA', W / 2, H * 0.47);
    cx.shadowBlur = 0;
    cx.globalAlpha = a * clamp((o.t - 1.2) / 0.8);
    cx.font = `500 ${Math.round(15 * u)}px "Pixelify Sans"`;
    cx.fillStyle = '#9aa0b8';
    cx.fillText('Kapitel 0', W / 2, H * 0.58);
    cx.font = `600 ${Math.round(21 * u)}px "Pixelify Sans"`;
    cx.fillStyle = '#e8e4f0';
    cx.fillText('Die Nacht der Leere', W / 2, H * 0.655);
    cx.globalAlpha = 1;
  }
  // Blende zwischen den Einstellungen; der Morgen löst den Titel sanft ab
  // Sturm → Winter: kein Schwarz, das Weiß des Blitzes wird zum Schnee
  const white =
    o.id === 'boat' ? 1 - left / 0.4 : o.id === 'winter' ? (1 - clamp(o.t / 1.9)) ** 1.6 : 0;
  if (white > 0) {
    cx.fillStyle = `rgba(228,237,252,${white})`;
    cx.fillRect(0, 0, W, H);
  }
  const dark = s.live
    ? 1 - o.t / 0.8
    : Math.max(o.id === 'winter' ? 0 : 1 - o.t / FADE, o.id === 'boat' ? 0 : 1 - left / FADE, 0);
  if (dark > 0 && o.id !== 'title') {
    cx.fillStyle = `rgba(0,0,0,${dark})`;
    cx.fillRect(0, 0, W, H);
  }
  // Kinobalken; am Morgen öffnen sie sich und geben das Spiel frei
  const bar = H * 0.13 * (s.live ? 1 - clamp((o.t - 2.2) / 2) : 1);
  cx.fillStyle = '#000';
  cx.fillRect(0, 0, W, bar);
  cx.fillRect(0, H - bar, W, bar);
  // Sätze
  let cur = null,
    end = s.dur - 0.7;
  for (const [i, [at, tx]] of s.text.entries())
    if (o.t >= at) ((cur = [at, tx]), (end = s.text[i + 1] ? s.text[i + 1][0] - 0.3 : s.dur - 0.7));
  if (cur) {
    const a = clamp((o.t - cur[0]) / 0.6) * clamp((end - o.t) / 0.4);
    cx.globalAlpha = a;
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    cx.font = `600 ${Math.round(19 * u)}px "Pixelify Sans"`;
    const lines = wrap(cur[1], W * 0.74),
      y0 = H - bar - (lines.length * 25 + 2) * u;
    cx.lineWidth = 5 * u;
    cx.lineJoin = 'round';
    cx.strokeStyle = 'rgba(4,4,12,.85)';
    cx.fillStyle = '#fff4d8';
    lines.forEach((l, i) => {
      cx.strokeText(l, W / 2, y0 + (i * 25 + 12) * u);
      cx.fillText(l, W / 2, y0 + (i * 25 + 12) * u);
    });
  }
  cx.restore();
}
