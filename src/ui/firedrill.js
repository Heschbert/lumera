/**
 * Feuer bohren (#58), im Spielbild statt im Fenster: Über dem abgedunkelten Spiel liegt eine
 * große Pixelszene mit Brett, Zunder, Bohrstock und Händen. Wer schnell hin und her wischt,
 * dreht den Stock; die Hitze steigt, Rauch und Glut wachsen. Nachlassen kühlt ab. Es gibt
 * keine Zeitgrenze und kein Verlieren: Bei voller Hitze schlägt die Flamme hoch.
 * Tastatur: Pfeil links/rechts abwechselnd. Gezeichnet auf einem Raster von 160×90 Punkten,
 * ganzzahlig vergrößert, damit es so scharf bleibt wie das Spiel.
 */
import { tone } from '../audio/audio.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { el } from './dom.js';

const W = 160,
  H = 90;
// Flamme beim Entzünden (gleiche Form wie das App-Logo, klein)
const FLAME = [
  '....a....',
  '....aa...',
  '...aaa...',
  '...cccc..',
  '.c.ccccc.',
  '.cccdcccc',
  'cccdddccc',
  'ccdddddcc',
  'eedddddee',
  'eeedddeee',
  '.eeeeeee.',
];
const FCOL = { a: '#ffc14d', c: '#ff9a2e', d: '#fff3d0', e: '#f0641e' };

export function fireDrill(onWin) {
  const cv = el('canvas', {
    id: 'drill',
    'aria-label': 'Feuer bohren: schnell hin und her wischen',
  });
  const quit = el('button', { id: 'drillQuit' }, 'Aufhören');
  document.body.append(cv, quit);
  document.body.classList.add('inmenu');
  game.state = 'mini';
  const g = cv.getContext('2d');
  let s = 1,
    ox = 0,
    oy = 0;
  const fit = () => {
    const d = window.devicePixelRatio || 1;
    cv.width = Math.round(innerWidth * d);
    cv.height = Math.round(innerHeight * d);
    s = Math.max(1, Math.floor(Math.min(cv.width / W, cv.height / H)));
    ox = Math.floor((cv.width - W * s) / 2);
    oy = Math.floor((cv.height - H * s) / 2);
  };
  fit();
  addEventListener('resize', fit);

  let heat = 0,
    phase = 0,
    hand = 0,
    idle = 0,
    won = 0,
    lastX = null,
    dir = 0,
    keyDir = 0,
    raf = 0,
    last = performance.now();
  const smoke = [];

  // Reiben: jede Bewegung zählt nach Weg, schnell muss es sein, sonst gewinnt die Abkühlung
  const rub = (dx) => {
    if (won) return;
    const d = Math.sign(dx);
    if (d && d !== dir) {
      dir = d;
      tone(160 + heat * 3, 0.05, 'sawtooth', 0.02);
    }
    heat = Math.min(100, heat + Math.abs(dx) * 20);
    phase += dx * 6;
    hand = Math.max(-1, Math.min(1, hand + dx * 5));
    idle = 0;
    if (heat >= 100) win();
  };
  const down = (e) => {
    lastX = e.clientX;
    cv.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    if (lastX === null) return;
    rub((e.clientX - lastX) / innerWidth);
    lastX = e.clientX;
  };
  const up = () => (lastX = null);
  const key = (e) => {
    if (e.code === 'Escape') return (e.preventDefault(), end(false));
    const d = e.code === 'ArrowLeft' ? -1 : e.code === 'ArrowRight' ? 1 : 0;
    if (!d) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (d !== keyDir) rub(d * 0.22);
    keyDir = d;
  };
  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  addEventListener('keydown', key, true);
  quit.addEventListener('click', () => end(false));

  function win() {
    won = 0.001;
    heat = 100;
    [0, 4, 7, 12].forEach((n, i) => tone(392 * 2 ** (n / 12), 0.18, 'triangle', 0.05, 0, i * 0.09));
  }
  function end(ok) {
    cancelAnimationFrame(raf);
    removeEventListener('resize', fit);
    removeEventListener('keydown', key, true);
    cv.remove();
    quit.remove();
    document.body.classList.remove('inmenu');
    game.state = 'play';
    store();
    if (ok) onWin();
  }

  const px = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(
      ox + Math.round(x) * s,
      oy + Math.round(y) * s,
      Math.round(w) * s,
      Math.round(h) * s,
    );
  };
  const text = (t, x, y, size, col) => {
    g.font = `700 ${size * s}px "Pixelify Sans",sans-serif`;
    g.textAlign = 'center';
    g.fillStyle = 'rgba(0,0,0,.6)';
    g.fillText(t, ox + x * s + s, oy + y * s + s);
    g.fillStyle = col;
    g.fillText(t, ox + x * s, oy + y * s);
  };

  const frame = () => {
    const now = performance.now(),
      dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!won) heat = Math.max(0, heat - dt * 16);
    else won += dt;
    idle += dt;
    hand *= 1 - Math.min(1, dt * 4);
    // Rauch steigt mit der Hitze
    if (Math.random() < dt * (heat / 100) * 26 + (won ? dt * 20 : 0))
      smoke.push({ x: 78 + Math.random() * 3, y: 66, t: 0, v: 6 + Math.random() * 6 });
    for (const p of smoke) {
      p.t += dt;
      p.y -= p.v * dt;
      p.x += Math.sin(p.t * 3 + p.v) * dt * 6;
    }
    while (smoke.length && smoke[0].t > 2.4) smoke.shift();

    g.clearRect(0, 0, cv.width, cv.height);
    // Spielbild bleibt sichtbar, nur abgedunkelt; warmer Schein wächst mit der Hitze
    g.fillStyle = 'rgba(6,4,14,.86)';
    g.fillRect(0, 0, cv.width, cv.height);
    const cx = ox + 80 * s,
      cy = oy + 68 * s,
      glow = g.createRadialGradient(cx, cy, 0, cx, cy, (20 + heat * 0.7) * s);
    glow.addColorStop(0, `rgba(255,140,40,${0.05 + heat / 260 + (won ? 0.25 : 0)})`);
    glow.addColorStop(1, 'rgba(255,140,40,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, cv.width, cv.height);
    g.imageSmoothingEnabled = false;

    text('Feuer bohren', 80, 10, 8, '#ffd77a');
    // Brett und Zunder
    px(44, 70, 72, 6, '#7a4a24');
    px(44, 70, 72, 1, '#9a6434');
    px(44, 75, 72, 1, '#4a2a14');
    px(71, 66, 18, 4, '#8a6a3a');
    px(74, 64, 12, 2, '#b89a5a');
    // Bohrstock mit wandernden Astknoten: so sieht man ihn drehen
    const sx = 78 + Math.round(hand * 1.5);
    px(sx, 16, 4, 51, '#c08a4a');
    px(sx + 3, 16, 1, 51, '#9a6a34');
    px(sx, 16, 4, 1, '#e0b070');
    for (let i = 0; i < 4; i++) {
      const k = (((phase * 0.6 + i * 0.37) % 1) + 1) % 1;
      px(sx + Math.floor(k * 4), 20 + i * 13, 1, 2, '#6a4422');
    }
    // Hände drücken von beiden Seiten
    const hx = Math.round(hand * 5);
    for (const [x0, flip] of [
      [70, 1],
      [82, -1],
    ]) {
      const x = x0 + hx;
      px(x - (flip > 0 ? 7 : -8), 37, 7, 9, '#6a4a2a'); // Fellärmel
      px(x - (flip > 0 ? 7 : -8), 37, 7, 1, '#8a6a3a');
      px(x, 35, 8, 12, '#e0a878');
      px(x, 45, 8, 2, '#b07850');
      px(flip > 0 ? x + 7 : x, 36, 1, 10, '#f0c098');
      // Finger um den Stock, Daumen oben
      for (const fy of [38, 41, 44]) px(flip > 0 ? x + 3 : x + 1, fy, 4, 1, '#c08860');
      px(flip > 0 ? x + 2 : x + 1, 33, 5, 3, '#e0a878');
      px(flip > 0 ? x + 2 : x + 1, 33, 5, 1, '#f0c098');
    }
    // Glut am Bohrloch
    if (heat > 12) {
      const c = heat > 85 ? '#ffe9a0' : heat > 55 ? '#ff9a2e' : '#c9431a';
      px(78, 66, 3 + (heat > 55 ? 1 : 0), 2, c);
      if (heat > 40 && Math.random() < 0.5)
        px(74 + Math.random() * 12, 63 - Math.random() * 4, 1, 1, '#ffc14d');
    }
    for (const p of smoke) {
      const a = Math.max(0, 0.5 - p.t / 5);
      px(p.x - 1, p.y - 1, 2 + p.t, 2 + p.t, `rgba(200,200,210,${a})`);
    }
    // Flamme beim Entzünden, wächst von unten
    if (won) {
      const grow = Math.min(1, won / 0.6),
        rows = Math.ceil(FLAME.length * grow),
        sc = 2;
      FLAME.slice(FLAME.length - rows).forEach((row, i) =>
        [...row].forEach((ch, x) => {
          if (ch !== '.')
            px(
              80 - 9 + x * sc,
              66 - rows * sc + i * sc + (Math.random() < 0.08 ? -1 : 0),
              sc,
              sc,
              FCOL[ch],
            );
        }),
      );
      if (won > 0.5) text('FEUER!', 80, 30, 16, '#ffd77a');
      if (won > 1.6) return end(true);
    }
    // Hitzeanzeige rechts
    px(128, 16, 7, 56, '#5a3a20');
    px(129, 17, 5, 54, '#140c08');
    const fh = Math.round((54 * heat) / 100);
    px(129, 71 - fh, 5, fh, heat > 85 ? '#ffd36b' : heat > 55 ? '#ff9a2e' : '#f0641e');
    px(127, 16, 9, 1, '#ffd77a');
    // Hinweis, solange nicht gerieben wird
    if (!won && idle > 0.6) {
      const b = Math.round(Math.sin(now / 160) * 2);
      text('◀  schnell hin und her wischen  ▶', 80 + b, 86, 6, '#f4ead2');
    }
    raf = requestAnimationFrame(frame);
  };
  frame();
}
