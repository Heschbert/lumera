/**
 * Das Umspannwerk von Volthafen: Schalthaus mit Uhr, Hof mit Erdungsring, Transformatoren und Zaun als vorgezeichnetes
 * Bild; live dazu Masten, Lichtbögen, Lampen, Uhrzeiger und das Tor, das im Duell unter Strom steht (`world.arcs`).
 */
import { TS } from '../core/config.js';
import { rng } from '../core/rng.js';
import { game } from '../core/state.js';
import { MASTS, SUBSTATION, YARD as Y } from '../world/substation.js';
import { sheet } from './sheet.js';
import { bolt } from './strom.js';
import { cx } from './view.js';
import { lampLit } from './voltnight.js';

const X0 = (Y.x0 - 1) * TS,
  Y0 = 34 * TS,
  W = (Y.x1 - Y.x0 + 3) * TS,
  H = 21 * TS;
const MX = Y.cx * TS,
  CY = SUBSTATION.y * TS;
/** Mitte der Uhr am Schalthaus. */
const CLOCK = [MX, 38.1 * TS];
const FOOT = (Y.hy + 1) * TS;

const box = (g, c, x, y, w, h) => ((g.fillStyle = c), g.fillRect(x, y, w, h));

/** Pflaster, Erdungsring aus Kupfer, Kabelkanäle und Brandspuren. */
function yard(g) {
  const x = Y.x0 * TS,
    y = Y.y0 * TS,
    w = (Y.x1 - Y.x0 + 1) * TS,
    h = (Y.y1 - Y.y0 + 1) * TS,
    r = rng(1925);
  box(g, '#4b4f5c', x, y, w, h);
  for (let b = 0; b < h; b += 24)
    for (let a = 0; a < w; a += 24) {
      const v = Math.floor(r() * 10);
      box(g, `rgb(${84 + v},${88 + v},${102 + v})`, x + a + 0.6, y + b + 0.6, 22.8, 22.8);
      box(g, 'rgba(255,255,255,.07)', x + a + 0.6, y + b + 0.6, 22.8, 1);
    }
  // Kabelkanäle mit Gitterrost von den Transformatoren zur Mitte
  for (const ty of [45.4, 50.2])
    for (const s of [-1, 1]) {
      const a = s < 0 ? 60 * TS : MX + 34;
      box(g, '#23252e', a, ty * TS, 38, 7);
      for (let k = 0; k < 9; k++) box(g, '#737988', a + 1 + k * 4.2, ty * TS + 1, 1.8, 5);
    }
  // Warnstreifen vor Haus und Tor
  for (let k = 0; k < 18; k++) {
    g.fillStyle = k % 2 ? '#2a2a30' : '#d8a52e';
    for (const sy of [FOOT + 2, Y.y1 * TS - 7]) {
      g.beginPath();
      g.moveTo(60 * TS + k * 8, sy + 4);
      g.lineTo(60 * TS + k * 8 + 4, sy);
      g.lineTo(60 * TS + k * 8 + 12, sy);
      g.lineTo(60 * TS + k * 8 + 8, sy + 4);
      g.fill();
    }
  }
  // Erdungsring
  for (const [rx, lw, c] of [
    [58, 7, '#2e313b'],
    [58, 3.4, '#b8703c'],
    [55.6, 0.8, '#eeb27c'],
    [40, 1.6, '#a5653a'],
    [15, 5, '#2e313b'],
    [15, 2.4, '#c98048'],
  ]) {
    g.strokeStyle = c;
    g.lineWidth = lw;
    g.beginPath();
    g.ellipse(MX, CY, rx, rx * 0.82, 0, 0, 7);
    g.stroke();
  }
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    g.strokeStyle = k % 3 ? '#8a5836' : '#c98048';
    g.lineWidth = k % 3 ? 1 : 2.2;
    g.beginPath();
    g.moveTo(MX + Math.cos(a) * 17, CY + Math.sin(a) * 14);
    g.lineTo(MX + Math.cos(a) * 57, CY + Math.sin(a) * 47);
    g.stroke();
  }
  // Blitz im Kern
  g.fillStyle = '#e2b04a';
  g.beginPath();
  g.moveTo(MX + 3, CY - 9);
  g.lineTo(MX - 6, CY + 2);
  g.lineTo(MX - 0.5, CY + 2);
  g.lineTo(MX - 3, CY + 9);
  g.lineTo(MX + 6, CY - 2);
  g.lineTo(MX + 0.5, CY - 2);
  g.fill();
  // Brandspuren und Pfützen
  for (const [dx, dy, s] of [
    [-44, 30, 9],
    [30, -34, 8],
    [52, 14, 7],
    [-20, -46, 6],
  ]) {
    const gr = g.createRadialGradient(MX + dx, CY + dy, 1, MX + dx, CY + dy, s * 1.4);
    gr.addColorStop(0, 'rgba(14,12,18,.7)');
    gr.addColorStop(1, 'rgba(14,12,18,0)');
    g.fillStyle = gr;
    g.fillRect(MX + dx - 14, CY + dy - 14, 28, 28);
  }
  for (const [dx, dy, s] of [
    [48, 50, 12],
    [-52, -20, 9],
  ]) {
    g.fillStyle = 'rgba(120,170,220,.38)';
    g.beginPath();
    g.ellipse(MX + dx, CY + dy, s, s * 0.4, 0, 0, 7);
    g.fill();
    box(g, 'rgba(230,245,255,.5)', MX + dx - s * 0.4, CY + dy - 1.5, s * 0.6, 0.9);
  }
}

/** Linke Kanten der vier Bogenfenster. */
const WINS = [7, 25].flatMap((d) => [Y.hx0 * TS + d, (Y.hx1 + 1) * TS - d - 12]);

/** Schalthaus aus Backstein: abgestufter Mittelturm mit Uhr, hohe Bogenfenster, Schriftzug und Stahltür. */
function hall(g) {
  const x = Y.hx0 * TS - 4,
    w = (Y.hx1 - Y.hx0 + 1) * TS + 8,
    y = 37.9 * TS,
    h = FOOT - y;
  box(g, 'rgba(8,8,16,.4)', x + 4, FOOT - 1, w, 7);
  const bricks = (a, b, c, d) => {
    box(g, '#7d4237', a, b, c, d);
    for (let q = 0; q * 4 < d; q++)
      for (let p = q % 2 ? -4 : 0; p < c; p += 8) {
        const l = Math.max(0, p),
          e = Math.min(c, p + 7);
        box(
          g,
          (p + q * 5) % 3 ? '#8f4e40' : '#9c5a49',
          a + l,
          b + q * 4,
          e - l,
          Math.min(3.3, d - q * 4),
        );
      }
  };
  bricks(x, y, w, h);
  // Mittelturm
  bricks(MX - 31, y - 32, 62, h + 32);
  bricks(MX - 22, y - 42, 44, 12);
  for (const [a, b, c] of [
    [x - 2, y - 2, w + 4],
    [MX - 34, y - 34, 68],
    [MX - 24, y - 44, 48],
  ]) {
    box(g, '#d8c8a4', a, b, c, 4);
    box(g, '#8d7c60', a, b + 4, c, 1.4);
  }
  // Lisenen und Sockel
  for (const a of [x, x + 45, x + w - 51, x + w - 6]) {
    box(g, '#c4b08a', a, y + 5, 6, h - 5);
    box(g, '#e6d8b6', a, y + 5, 1.6, h - 5);
  }
  for (const s of [-1, 1]) box(g, '#d8c8a4', MX + s * 28 - 3, y - 28, 6, h + 28);
  box(g, '#5a5560', x, FOOT - 7, w, 7);
  // Bogenfenster (Licht kommt live)
  for (const a of WINS) {
    g.fillStyle = '#d8c8a4';
    g.beginPath();
    g.roundRect(a - 2, y + 14, 16, 48, [8, 8, 0, 0]);
    g.fill();
    glass(g, a, y + 16, '#1d2230');
  }
  // Schrift über der Tür
  box(g, '#1b1d27', MX - 43, y + 15, 86, 12);
  box(g, '#e2b04a', MX - 43, y + 26, 86, 1);
  g.font = 'bold 8px Georgia, serif';
  g.textAlign = 'center';
  g.fillStyle = '#f0c860';
  g.fillText('UMSPANNWERK', MX, y + 23.5, 78);
  // Stahltür mit Warnschild
  box(g, '#d8c8a4', MX - 16, FOOT - 41, 32, 41);
  box(g, '#343a48', MX - 13, FOOT - 38, 26, 38);
  box(g, '#1c202a', MX - 0.6, FOOT - 38, 1.2, 38);
  for (const s of [-1, 1]) {
    box(g, '#4a5264', MX + s * 6.7 - 5, FOOT - 35, 10, 13);
    box(g, '#4a5264', MX + s * 6.7 - 5, FOOT - 19, 10, 15);
  }
  g.fillStyle = '#f0c030';
  g.beginPath();
  g.moveTo(MX, FOOT - 32);
  g.lineTo(MX + 6, FOOT - 22);
  g.lineTo(MX - 6, FOOT - 22);
  g.fill();
  box(g, '#1a1a1a', MX - 0.8, FOOT - 29, 1.6, 4);
  // Zifferblatt
  for (const [r, c] of [
    [15, '#2a2430'],
    [13.4, '#d9a441'],
    [12, '#f4ecd2'],
  ]) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(...CLOCK, r, 0, 7);
    g.fill();
  }
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    box(
      g,
      '#2a2430',
      CLOCK[0] + Math.sin(a) * 10 - 0.6,
      CLOCK[1] - Math.cos(a) * 10 - 0.6,
      1.3,
      1.3,
    );
  }
  // Durchführungen auf dem Dach
  for (const a of [x + 14, x + 32, x + w - 32, x + w - 14]) insulator(g, a, y - 2, 13);
}
function glass(g, x, y, c) {
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(x, y, 12, 44, [6, 6, 0, 0]);
  g.fill();
  box(g, '#141822', x + 5.4, y, 1.2, 44);
  for (let k = 1; k < 4; k++) box(g, '#141822', x, y + k * 11, 12, 1);
}

/** Porzellan-Isolator, Fuß bei (x, y). */
function insulator(g, x, y, h) {
  box(g, '#4a3a34', x - 1, y - h, 2, h);
  for (let k = 0; k < h / 3 - 1; k++) {
    box(g, '#a4674a', x - 3.4, y - 3 - k * 3, 6.8, 2);
    box(g, '#dc9c74', x - 3.4, y - 3 - k * 3, 6.8, 0.7);
  }
  g.fillStyle = '#d9dee8';
  g.beginPath();
  g.arc(x, y - h, 2.2, 0, 7);
  g.fill();
}

/** Transformator mit Kühlrippen, Fuß bei y (2 × 3 Felder). */
function trafo(g, x, y) {
  box(g, 'rgba(6,6,14,.45)', x - 1, y - 3, 35, 6);
  box(g, '#39434c', x + 1, y - 32, 30, 32);
  box(g, '#586873', x + 1, y - 32, 30, 5);
  box(g, '#7b8d99', x + 1, y - 32, 30, 1.2);
  for (let k = 0; k < 7; k++) {
    box(g, '#262e36', x + 2.4 + k * 4, y - 25, 1.4, 20);
    box(g, '#51606b', x + 3.8 + k * 4, y - 25, 1.8, 20);
  }
  box(g, '#1f252c', x - 1, y - 4, 34, 4);
  box(g, '#e0b030', x + 11, y - 19, 10, 7);
  box(g, '#1a1a1a', x + 15.4, y - 18, 1.4, 5);
  for (const d of [6, 16, 26]) insulator(g, x + d, y - 31, 12);
}

/** Zaun an den Seiten und hinten. */
function fences(g) {
  const pier = (x, y) => {
    box(g, 'rgba(0,0,0,.35)', x, y + 1, 11, 4);
    box(g, '#8f4e40', x, y - 26, 10, 28);
    box(g, '#a8624f', x, y - 26, 3, 28);
    box(g, '#d8c8a4', x - 1, y - 29, 12, 4);
  };
  for (const [a, b] of [
    [Y.x0 * TS, Y.hx0 * TS - 4],
    [(Y.hx1 + 1) * TS + 4, (Y.x1 + 1) * TS],
  ])
    bars(g, a, b, (Y.y0 + 1) * TS);
  for (const x of [Y.x0 * TS + 1, (Y.x1 + 1) * TS - 11]) {
    for (let y = Y.y0 * TS + 20; y < Y.y1 * TS; y += 3) {
      box(g, '#1e2029', x + 4, y, 2.4, 2);
      box(g, '#555b6b', x + 4, y - 19, 2.4, 1.2);
    }
    for (let y = Y.y0 + 1; y < Y.y1; y += 3.6) pier(x, y * TS);
  }
}

/** Eisengitter von a bis b mit Spitzen, Fuß bei y. */
function bars(g, a, b, y) {
  for (let x = a + 2; x < b - 1; x += 5) {
    box(g, '#1d1f28', x, y - 21, 1.7, 21);
    box(g, '#62687a', x, y - 21, 0.6, 21);
    g.fillStyle = '#c9983e';
    g.beginPath();
    g.moveTo(x - 1, y - 21);
    g.lineTo(x + 0.8, y - 25.5);
    g.lineTo(x + 2.6, y - 21);
    g.fill();
  }
  box(g, '#2a2d38', a, y - 18, b - a, 2);
  box(g, '#2a2d38', a, y - 5, b - a, 2);
}

let base = null,
  mast = null,
  front = null;

/** Zeichnet das Werk in den Kachelspeicher. */
export function drawSubstation(g) {
  if (!base) {
    const [c, b] = sheet(X0, Y0, W, H);
    yard(b);
    fences(b);
    hall(b);
    for (const x of [58, 69])
      for (const y of [45.6, 49, 52.4]) trafo(b, x * TS - (x > 60 ? 1 : -1), y * TS);
    base = c;
  }
  g.drawImage(base, X0, Y0, W, H);
}

const MH = 104;
/** Stahlgittermast mit drei Auslegern, Fuß in der Bildmitte unten. */
function drawMast() {
  const [c, g] = sheet(-34, -MH - 14, 68, MH + 20);
  g.fillStyle = 'rgba(6,6,14,.45)';
  g.beginPath();
  g.ellipse(2, 0, 13, 4, 0, 0, 7);
  g.fill();
  box(g, '#6b6f7a', -10, -5, 20, 6);
  box(g, '#8f94a2', -10, -5, 20, 1.4);
  const wide = (y) => 8 - (-y / MH) * 5.6;
  g.lineCap = 'round';
  const line = (x0, y0, x1, y1, lw, col) => {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  };
  for (let y = -4; y > -MH + 6; y -= 11) {
    const a = wide(y),
      b = wide(y - 11);
    line(-a, y, b, y - 11, 1.1, '#4d5464');
    line(a, y, -b, y - 11, 1.1, '#6a7284');
    line(-b, y - 11, b, y - 11, 1, '#5a6172');
  }
  line(-8, -4, -2.4, -MH, 2.4, '#8b93a6');
  line(8, -4, 2.4, -MH, 2.4, '#3d4352');
  for (const [y, w] of [
    [-MH + 4, 17],
    [-MH + 24, 27],
    [-MH + 44, 21],
  ]) {
    line(-w, y, w, y, 2.4, '#5a6172');
    line(-w, y - 0.8, w, y - 0.8, 0.8, '#a5adbe');
    line(-w, y, 0, y - 8, 1, '#5a6172');
    line(w, y, 0, y - 8, 1, '#5a6172');
    for (const x of [-w + 2, w - 2])
      for (let k = 0; k < 3; k++) {
        box(g, '#a4674a', x - 2.6, y + 2 + k * 2.8, 5.2, 1.8);
        box(g, '#e8b08a', x - 2.6, y + 2 + k * 2.8, 5.2, 0.6);
      }
  }
  // Kupferkugel, an der die Lichtbögen ansetzen
  g.fillStyle = '#b8703c';
  g.beginPath();
  g.arc(0, -MH - 5, 5.5, 0, 7);
  g.fill();
  g.fillStyle = '#f0b882';
  g.beginPath();
  g.arc(-1.6, -MH - 6.8, 1.9, 0, 7);
  g.fill();
  return c;
}

/** Südzaun mit Torpfeilern und Bogen; Figuren gehen dahinter vorbei und unter dem Bogen durch. */
function drawFront() {
  const [c, g] = sheet(X0, Y.y1 * TS - 48, W, 72),
    y = (Y.y1 + 1) * TS - 3,
    l = Y.gx0 * TS,
    r = (Y.gx1 + 1) * TS;
  bars(g, Y.x0 * TS + 8, l - 8, y);
  bars(g, r + 8, (Y.x1 + 1) * TS - 8, y);
  for (const x of [Y.x0 * TS, (Y.x1 + 1) * TS - 12, l - 13, r - 1]) {
    const gate = x > l - 20 && x < r + 5,
      h = gate ? 41 : 29;
    box(g, 'rgba(6,6,14,.4)', x + 1, y, 15, 4);
    box(g, '#8f4e40', x, y - h, 14, h + 1);
    box(g, '#a8624f', x, y - h, 4, h + 1);
    for (let k = 3; k < h; k += 5) box(g, 'rgba(50,20,20,.35)', x, y - k, 14, 0.8);
    box(g, '#d8c8a4', x - 2, y - h - 4, 18, 5);
    box(g, '#5a5560', x - 1, y - 5, 16, 6);
  }
  // Eisenbogen mit Blitz
  g.strokeStyle = '#1d1f28';
  g.lineWidth = 2.6;
  for (const d of [0, 6]) {
    g.beginPath();
    g.moveTo(l - 6, y - 45 + d);
    g.quadraticCurveTo(MX, y - 66 + d * 1.4, r + 6, y - 45 + d);
    g.stroke();
  }
  g.fillStyle = '#e2b04a';
  g.beginPath();
  g.moveTo(MX + 3, y - 62);
  g.lineTo(MX - 5, y - 52);
  g.lineTo(MX - 0.5, y - 52);
  g.lineTo(MX - 3, y - 43);
  g.lineTo(MX + 5, y - 54);
  g.lineTo(MX + 0.5, y - 54);
  g.fill();
  return c;
}

const near = () => Math.abs(game.P.x - MX) < 30 * TS && Math.abs(game.P.y - CY) < 26 * TS;
const lit = () => lampLit(MX / TS, CY / TS);
const TOPS = MASTS.map(([x, y]) => [x * TS + 8, y * TS + 12 - MH - 5]);

/** Stärke des Lichtbogens zwischen den Masten (0–1): ab und zu, im Duell öfter. */
function arcNow() {
  const every = game.shade ? 3.4 : 6.5,
    t = game.tm % every;
  return t < 1.3 ? Math.sin((t / 1.3) * Math.PI) : 0;
}

/** Alles, was unter den Figuren leuchtet: Fenster, Uhr, Kontrolllampen, Ring. */
export function substationFx(lights) {
  if (!near()) return;
  const on = lit(),
    T = game.tm;
  if (on) {
    for (const [i, x] of WINS.entries()) {
      glass(cx, x, 37.9 * TS + 16, i % 2 ? '#ffcf7a' : '#ffdc98');
      lights.push([x + 6, 41 * TS, 34]);
    }
    for (const x of [58, 69])
      for (const y of [45.6, 49, 52.4]) {
        box(
          cx,
          Math.sin(T * 1.7 + x + y) > -0.3 ? '#7dff9a' : '#2a6a3c',
          x * TS + 27,
          y * TS - 29,
          2.4,
          2.4,
        );
        lights.push([x * TS + 16, y * TS - 20, 26]);
      }
    lights.push([MX, CY, 84], [CLOCK[0], CLOCK[1], 46]);
  }
  // Uhr: kurz vor zwölf, bis der dunkle Lio spricht
  const f = game.S.flags,
    min = f.el_ida && !f.el_shade_talk && !game.midnight ? -4 : f.el_shade_talk ? 6 : 0;
  cx.strokeStyle = '#1d1826';
  cx.lineCap = 'round';
  for (const [a, l, lw] of [
    [((min / 60) * Math.PI) / 6, 6, 2],
    [(min / 60) * Math.PI * 2, 9.4, 1.2],
  ]) {
    cx.lineWidth = lw;
    cx.beginPath();
    cx.moveTo(...CLOCK);
    cx.lineTo(CLOCK[0] + Math.sin(a) * l, CLOCK[1] - Math.cos(a) * l);
    cx.stroke();
  }
  cx.lineCap = 'butt';
  // Im Duell glüht der Erdungsring violett
  if (game.shade?.e) {
    const p = 0.4 + 0.2 * Math.sin(T * 2.6);
    cx.strokeStyle = `rgba(176,110,255,${p})`;
    for (const [rx, lw] of [
      [58, 3],
      [15, 2.4],
    ]) {
      cx.lineWidth = lw;
      cx.beginPath();
      cx.ellipse(MX, CY, rx, rx * 0.82, 0, 0, 7);
      cx.stroke();
    }
    lights.push([MX, CY, 130]);
  }
}

/** Masten und Südzaun, nach Tiefe einsortiert; das Tor steht im Duell unter Strom. */
export function substationTall(list, lights) {
  if (!near()) return;
  mast ||= drawMast();
  front ||= drawFront();
  for (const [x, y] of MASTS)
    list.push([
      y * TS + 13,
      () => cx.drawImage(mast, x * TS + 8 - 34, y * TS + 12 - MH - 14, 68, MH + 20),
    ]);
  list.push([
    (Y.y1 + 1) * TS - 2,
    () => {
      cx.drawImage(front, X0, Y.y1 * TS - 48, W, 72);
      const y = (Y.y1 + 1) * TS - 3,
        l = Y.gx0 * TS,
        r = (Y.gx1 + 1) * TS;
      if (lit())
        for (const x of [l - 6, r + 6]) {
          cx.fillStyle = '#fff3c8';
          cx.beginPath();
          cx.arc(x, y - 49, 4.4, 0, 7);
          cx.fill();
          lights.push([x, y - 40, 50]);
        }
      if (!game.world.arcs) return;
      for (let k = 0; k < 4; k++) {
        bolt(l, y - 6 - k * 9, r, y - 6 - k * 9, 'rgba(150,120,255,.45)', 3, k * 7);
        bolt(l, y - 6 - k * 9, r, y - 6 - k * 9, '#e4dcff', 1, k * 7);
      }
      lights.push([MX, y - 14, 60]);
    },
  ]);
}

/** Über den Figuren: Leitungen vom Haus über die Masten zum Netz und der Lichtbogen dazwischen. */
export function substationSky(lights) {
  if (!near()) return;
  cx.lineWidth = 0.9;
  cx.strokeStyle = 'rgba(16,16,24,.85)';
  const wire = (x0, y0, x1, y1, sag) => {
    cx.beginPath();
    cx.moveTo(x0, y0);
    cx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag, x1, y1);
    cx.stroke();
  };
  for (const [i, [x, y]] of TOPS.entries()) {
    const s = i ? 1 : -1,
      tx = (i ? 69 : 58) * TS + 16;
    // zu den drei Transformatoren
    for (const [k, ty] of [45.6, 49, 52.4].entries())
      wire(x + s * [15, 25, 19][k], y + [17, 37, 57][k], tx - s * 4, ty * TS - 43, 9);
    // hinaus in die Stadt und ins Land
    wire(x + s * 15, y + 14, x + s * 190, y - 26, 26);
    wire(x + s * 25, y + 34, x + s * 200, y - 6, 26);
  }
  const p = lit() ? arcNow() : 0;
  if (p <= 0.02) return;
  const [[ax, ay], [bx, by]] = TOPS;
  cx.globalAlpha = p;
  bolt(ax, ay, bx, by, game.shade ? 'rgba(150,100,255,.5)' : 'rgba(110,170,255,.45)', 4.5, 2);
  bolt(ax, ay, bx, by, '#eef4ff', 1.4, 2);
  cx.globalAlpha = 1;
  lights.push([MX, ay, 60 + p * 110], [MX, CY - 30, 40 + p * 90]);
}
