/**
 * Lios Fall (#95): Bild erstarrt, die Kamera rückt heran, die Farben weichen, nur Lio glüht rot.
 * Sein Licht bricht als Funkenwirbel aus ihm, dann schließt sich das Schwarz von außen nach innen.
 * Zustand: `game.death = {t, boss}` (gesetzt in `entities/combat.js → die()`, Zeit in `game/update.js`).
 */
import { game } from '../core/state.js';
import { SC, cx, cv } from './view.js';

/** Dauer der Szene in Sekunden; danach erscheint die Tafel „Gefallen…“. */
export const DEATH_T = 2.6;

const ease = (k) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;

/** Wie weit Lio zusammengesackt ist (0 … 1), für `drawHero`. */
export function deathFall() {
  return game.death ? ease(game.death.t / 0.7) : 0;
}

/** Bildschirmebene: Heranzoomen, Entfärben, Glut, Funken, Abblende. */
export function drawDeath(camX, camY) {
  const d = game.death;
  if (!d) return;
  const t = d.t;
  const W = cv.width,
    H = cv.height;
  let hx = (game.P.x - camX) * SC,
    hy = (game.P.y - camY) * SC;
  // Kamera rückt an Lio heran
  const z = 1 + 0.45 * ease(t / 1.4);
  if (z > 1.001) {
    const w = W / z,
      h = H / z;
    const x0 = Math.max(0, Math.min(W - w, hx - w / 2)),
      y0 = Math.max(0, Math.min(H - h, hy - h / 2));
    cx.drawImage(cv, x0, y0, w, h, 0, 0, W, H);
    hx = (hx - x0) * z;
    hy = (hy - y0) * z;
  }
  const u = SC * z; // Bildpunkte je Weltpunkt
  cx.save();
  // Farben weichen aus der Welt
  cx.globalCompositeOperation = 'saturation';
  cx.fillStyle = `rgba(0,0,0,${0.9 * ease(t / 0.8)})`;
  cx.fillRect(0, 0, W, H);
  // nur Lio glüht noch rot, pulsierend und erlöschend
  cx.globalCompositeOperation = 'lighter';
  const glow = (1 - ease((t - 1.2) / 1.2)) * (0.55 + 0.25 * Math.sin(t * 14));
  const gr = cx.createRadialGradient(hx, hy, 0, hx, hy, 30 * u);
  gr.addColorStop(0, `rgba(255,40,30,${glow})`);
  gr.addColorStop(0.4, `rgba(200,10,10,${0.45 * glow})`);
  gr.addColorStop(1, 'rgba(255,0,0,0)');
  cx.fillStyle = gr;
  cx.fillRect(hx - 30 * u, hy - 30 * u, 60 * u, 60 * u);
  // sein Licht bricht als Funkenwirbel heraus
  if (t > 0.45) {
    const k = t - 0.45;
    for (let i = 0; i < 48; i++) {
      const life = 1.1 + (i % 7) * 0.12;
      const q = k / life;
      if (q >= 1) continue;
      const a = i * 2.39996 + k * (1.6 + (i % 5) * 0.4);
      const r = (6 + ease(q) * (40 + (i % 9) * 9)) * u;
      const s = (1 - q) * (2 + (i % 3) * 0.8) * u;
      cx.fillStyle =
        i % 3 ? `rgba(255,${150 + (i % 4) * 25},70,${1 - q})` : `rgba(255,240,200,${1 - q})`;
      cx.fillRect(hx + Math.cos(a) * r - s / 2, hy - 4 * u + Math.sin(a) * r * 0.7 - s / 2, s, s);
    }
  }
  cx.globalCompositeOperation = 'source-over';
  // Schwarz schließt sich von außen nach innen um Lio
  const c = ease((t - 1.5) / 1.0);
  if (c > 0) {
    const R = Math.hypot(W, H) * (1 - c) + 1;
    const g = cx.createRadialGradient(hx, hy, R * 0.6, hx, hy, R);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,1)');
    cx.fillStyle = g;
    cx.fillRect(0, 0, W, H);
    if (c >= 0.999) {
      cx.fillStyle = '#000';
      cx.fillRect(0, 0, W, H);
    }
  }
  cx.restore();
}
