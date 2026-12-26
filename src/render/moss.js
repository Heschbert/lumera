/**
 * Der Moosforst in Kapitel 0: Vor dem Sieg im Moostempel ist er ausgeblichen, je tiefer im Wald, desto grauer. Mit dem
 * Moosfeuer läuft die Farbe als Welle vom Tempel zurück (`game.mossWave`, gesetzt in `game/flow.js`). Wo der Fremde
 * stand, bleibt danach ein grauer Fleck, bis zur Nacht der Leere.
 */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { MEET } from '../game/stranger.js';
import { cx } from './view.js';

/** Tempeltor, Umkreis der vollen Blässe und ihr Rand (Felder). */
const TEMPLE = [18.5, 13],
  FULL = 16,
  EDGE = 40;
/** Sekunden, die die Farbe vom Tempel bis zum Waldrand braucht. */
export const MOSS_WAVE_T = 3.4;
const PALE = 0.8;

/** Wie blass der Wald an der Stelle (Felder) ist: 0 bunt bis `PALE`. */
export function forestPale(x, y) {
  const S = game.S;
  if (!S || S.done.moss) return 0;
  const d = Math.hypot(x - TEMPLE[0], y - TEMPLE[1]);
  return PALE * Math.max(0, Math.min(1, (EDGE - d) / (EDGE - FULL)));
}

/** Boden und Bauten eines Kartenstücks einmal ausbleichen (aus `render/chunks.js`), Weltpixel. */
export function bakePale(g, x, y, w, h) {
  if (!game.S || game.S.done.moss) return;
  const [tx, ty] = [TEMPLE[0] * TS, TEMPLE[1] * TS];
  const far = Math.hypot(Math.max(x - tx, 0, tx - x - w), Math.max(y - ty, 0, ty - y - h));
  if (far > EDGE * TS) return;
  const c = g.createRadialGradient(tx, ty, FULL * TS, tx, ty, EDGE * TS);
  c.addColorStop(0, `rgba(128,128,128,${PALE})`);
  c.addColorStop(1, 'rgba(128,128,128,0)');
  g.globalCompositeOperation = 'saturation';
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
  g.globalCompositeOperation = 'source-over';
}

const paleTrees = new Map();
/** Baumkrone in vier Stufen ausgeblichen, je Bild und Stufe einmal gezeichnet. */
export function paleTree(img, x, y) {
  const lv = Math.round((forestPale(x, y) / PALE) * 4);
  if (!lv) return img;
  let set = paleTrees.get(img);
  if (!set) paleTrees.set(img, (set = []));
  if (set[lv]) return set[lv];
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'saturation';
  g.fillStyle = `rgba(128,128,128,${(PALE * lv) / 4})`;
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(img, 0, 0);
  return (set[lv] = c);
}

/** Entzieht einem Kreis die Farbe. `stops`: [Anteil am Halbmesser, Stärke]. */
function drain(x, y, r, stops, camX, camY, sc) {
  const X = (x * TS - camX) * sc,
    Y = (y * TS - camY) * sc,
    R = r * TS * sc,
    { width: W, height: H } = cx.canvas;
  if (X + R < 0 || Y + R < 0 || X - R > W || Y - R > H) return;
  const g = cx.createRadialGradient(X, Y, 0, X, Y, R);
  for (const [at, a] of stops)
    g.addColorStop(Math.max(0, Math.min(1, at)), `rgba(128,128,128,${a})`);
  cx.save();
  cx.globalCompositeOperation = 'saturation';
  cx.fillStyle = g;
  const x0 = Math.max(0, X - R),
    y0 = Math.max(0, Y - R);
  cx.fillRect(x0, y0, Math.min(W, X + R) - x0, Math.min(H, Y + R) - y0);
  cx.restore();
}

/** Nach der Welt zeichnen (Bildkoordinaten). */
export function mossPale(camX, camY, sc) {
  const S = game.S;
  if (game.world.id !== 'over' || !S || game.opening) return;
  const [x, y] = TEMPLE;
  if (!S.done.moss) return; // bis dahin steckt die Blässe in Boden und Bäumen
  const p = game.mossWave === undefined ? 1 : (game.tm - game.mossWave) / MOSS_WAVE_T;
  if (p < 1) {
    const k = Math.max(0, p) ** 1.4;
    drain(
      x,
      y,
      EDGE,
      [
        [0, 0],
        [k, 0],
        [k + 0.05, PALE * (1 - k)],
        [1, 0],
      ],
      camX,
      camY,
      sc,
    );
    // heller Saum der Welle
    const X = (x * TS - camX) * sc,
      Y = (y * TS - camY) * sc;
    cx.save();
    cx.strokeStyle = `rgba(190,255,140,${0.26 * (1 - k)})`;
    cx.lineWidth = 7 * sc;
    cx.beginPath();
    cx.arc(X, Y, Math.max(1, k * EDGE * TS * sc), 0, 7);
    cx.stroke();
    cx.restore();
  }
  // Der Fremde: Wo er steht und stand, verliert das Moos seine Farbe
  if (S.flags.c0_night) return;
  const m = game.meet;
  if (m)
    drain(
      m.e.x / TS,
      m.e.y / TS,
      4 + Math.min(2.5, m.t * 0.4),
      [
        [0, 1],
        [0.6, 1],
        [1, 0],
      ],
      camX,
      camY,
      sc,
    );
  if (m || S.flags.c0_meet)
    drain(
      MEET.x,
      MEET.y,
      6,
      [
        [0, 1],
        [0.65, 1],
        [1, 0],
      ],
      camX,
      camY,
      sc,
    );
}
