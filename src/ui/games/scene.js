/**
 * Gemeinsames Gerüst der Wischszenen (#58): Statt eines Fensters liegt eine große Pixelszene
 * über dem abgedunkelten Spiel. Raster 160×90 Punkte, ganzzahlig vergrößert (so scharf wie das
 * Spiel). Das Gerüst liefert Zeichnen (`px`, `text`), Fingergesten (Tippen, Wischen, Halten,
 * Ziehen), Tasten, „Aufhören“ und ein klares Rundenende: `win`/`lose` zeigen einen großen
 * Stempel und sperren die Eingabe, bis der nächste Versuch beginnt.
 */
import { tone } from '../../audio/audio.js';
import { store } from '../../core/save.js';
import { game } from '../../core/state.js';
import { el } from '../dom.js';

export const W = 160,
  H = 90;

/** Kurze Siegesmelodie. */
const fanfare = (base = 392, type = 'triangle') =>
  [0, 4, 7, 12].forEach((n, i) => tone(base * 2 ** (n / 12), 0.18, type, 0.05, 0, i * 0.09));

/**
 * Öffnet eine Szene. `o`: title, label, onWin, draw(sc), tick(dt, sc), down(x, y), move(x, y, dx, dy),
 * up(x, y), tap(x, y), swipe(dx, dy, dt), flick(dx, dy, tempo) sofort beim Wischen statt erst beim Loslassen, key(e) → true wenn verarbeitet, onEnd() beim Schließen, dim (Abdunklung 0–1).
 * Koordinaten der Gesten im Raster. Gibt das Szenenobjekt `sc` zurück.
 */
export function openScene(o) {
  const cv = el('canvas', { id: 'drill', 'aria-label': o.label || o.title });
  const quit = el('button', { id: 'drillQuit' }, 'Aufhören');
  document.body.append(cv, quit);
  document.body.classList.add('inmenu');
  game.state = 'mini';
  const g = cv.getContext('2d');
  const timers = [];
  let raf = 0,
    last = performance.now(),
    start = null,
    prev = null,
    stampThen = null;

  const sc = {
    g,
    s: 1,
    ox: 0,
    oy: 0,
    t: 0,
    msg: '',
    info: '',
    stampTx: '',
    stampT: 0,
    locked: false,
    held: false,
    shake: 0,
    px(x, y, w, h, c) {
      g.fillStyle = c;
      g.fillRect(
        sc.ox + Math.round(x) * sc.s,
        sc.oy + Math.round(y) * sc.s,
        Math.max(0, Math.round(w)) * sc.s,
        Math.max(0, Math.round(h)) * sc.s,
      );
    },
    /** Schrift mit Schatten; passt sie nicht in `max` Rasterpunkte, wird sie kleiner. */
    text(t, x, y, size, col, align = 'center', max = 0) {
      g.font = `700 ${size * sc.s}px "Pixelify Sans",sans-serif`;
      const w = max && g.measureText(t).width / sc.s;
      if (w > max) {
        size *= max / w;
        g.font = `700 ${size * sc.s}px "Pixelify Sans",sans-serif`;
      }
      g.textAlign = align;
      g.fillStyle = 'rgba(0,0,0,.65)';
      const o = Math.max(1, Math.round((size * sc.s) / 12));
      g.fillText(t, sc.ox + x * sc.s + o, sc.oy + y * sc.s + o);
      g.fillStyle = col;
      g.fillText(t, sc.ox + x * sc.s, sc.oy + y * sc.s);
    },
    /** Weicher Lichtschein um einen Rasterpunkt. */
    glow(x, y, r, rgb, a) {
      const cx = sc.ox + x * sc.s,
        cy = sc.oy + y * sc.s,
        gr = g.createRadialGradient(cx, cy, 0, cx, cy, r * sc.s);
      gr.addColorStop(0, `rgba(${rgb},${a})`);
      gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr;
      g.fillRect(cx - r * sc.s, cy - r * sc.s, 2 * r * sc.s, 2 * r * sc.s);
    },
    /** Pixelzeichnung aus Textzeilen (Zeichen → Farbe, '.' leer). */
    sprite(rows, pal, x, y, k = 1) {
      rows.forEach((row, j) =>
        [...row].forEach(
          (ch, i) => ch !== '.' && pal[ch] && sc.px(x + i * k, y + j * k, k, k, pal[ch]),
        ),
      );
    },
    /** Aufruf nach `secs` Sekunden Szenenzeit (endet mit der Szene). */
    after(secs, f) {
      timers.push({ t: secs, f });
    },
    stamp(tx, secs = 1.3, then = null) {
      sc.stampTx = tx;
      sc.stampT = secs;
      stampThen = then;
    },
    /** Gewonnen: Stempel, Melodie, dann schließen und `onWin`. */
    win(tx = 'Geschafft!', secs = 1.7) {
      if (sc.locked) return;
      sc.locked = true;
      fanfare();
      sc.stamp(tx, secs, () => sc.end(true));
    },
    /** Runde verloren: Stempel, Eingabe gesperrt, dann `onLose` (Szene endet) oder `again()`. */
    lose(tx = 'Vorbei!', again = null, secs = 1.6) {
      if (sc.locked) return;
      sc.locked = true;
      sc.held = false;
      tone(150, 0.35, 'sawtooth', 0.04, -40);
      sc.stamp(tx, secs, () => {
        if (o.onLose) {
          sc.end(false);
          return o.onLose();
        }
        sc.locked = false;
        again && again();
      });
    },
    end(ok) {
      if (sc.closed) return;
      sc.closed = true;
      cancelAnimationFrame(raf);
      removeEventListener('resize', fit);
      removeEventListener('keydown', key, true);
      removeEventListener('keyup', keyUp, true);
      cv.remove();
      quit.remove();
      o.onEnd?.();
      document.body.classList.remove('inmenu');
      game.state = 'play';
      store();
      if (ok && o.onWin) o.onWin();
    },
  };

  const fit = () => {
    const d = window.devicePixelRatio || 1;
    cv.width = Math.round(innerWidth * d);
    cv.height = Math.round(innerHeight * d);
    sc.s = Math.max(1, Math.floor(Math.min(cv.width / W, cv.height / H)));
    sc.ox = Math.floor((cv.width - W * sc.s) / 2);
    sc.oy = Math.floor((cv.height - H * sc.s) / 2);
  };
  fit();
  addEventListener('resize', fit);

  const grid = (e) => {
    const d = window.devicePixelRatio || 1;
    return [(e.clientX * d - sc.ox) / sc.s, (e.clientY * d - sc.oy) / sc.s];
  };
  cv.addEventListener('pointerdown', (e) => {
    cv.setPointerCapture?.(e.pointerId);
    const [x, y] = grid(e);
    start = { x, y, t: performance.now(), flicked: false };
    prev = [x, y];
    sc.held = !sc.locked;
    if (!sc.locked) o.down?.(x, y);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!start) return;
    const [x, y] = grid(e);
    if (!sc.locked) {
      o.move?.(x, y, x - prev[0], y - prev[1]);
      const dx = x - start.x,
        dy = y - start.y,
        way = Math.hypot(dx, dy);
      if (o.flick && !start.flicked && way > 7) {
        start.flicked = true;
        o.flick(dx, dy, way / Math.max(0.03, (performance.now() - start.t) / 1000));
      }
    }
    prev = [x, y];
  });
  const up = (e) => {
    if (!start) return;
    const [x, y] = grid(e);
    const dx = x - start.x,
      dy = y - start.y,
      dt = (performance.now() - start.t) / 1000;
    const flicked = start.flicked;
    start = null;
    const was = sc.held;
    sc.held = false;
    if (sc.locked || !was) return;
    o.up?.(x, y);
    if (flicked) return;
    if (Math.hypot(dx, dy) > 6) o.swipe?.(dx, dy, dt);
    else o.tap?.(x, y);
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  const key = (e) => {
    if (e.code === 'Escape') {
      e.preventDefault();
      return sc.end(false);
    }
    if (sc.locked || !o.key) return;
    if (o.key(e, true)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  };
  const keyUp = (e) => {
    if (o.key && !sc.locked && o.key(e, false)) e.stopImmediatePropagation();
  };
  addEventListener('keydown', key, true);
  addEventListener('keyup', keyUp, true);
  quit.addEventListener('click', () => sc.end(false));

  const frame = () => {
    if (sc.closed) return;
    const now = performance.now(),
      dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    sc.t += dt;
    for (let i = timers.length - 1; i >= 0; i--)
      if ((timers[i].t -= dt) <= 0) timers.splice(i, 1)[0].f();
    if (sc.stampT > 0 && (sc.stampT -= dt) <= 0) {
      sc.stampTx = '';
      const f = stampThen;
      stampThen = null;
      f && f();
    }
    if (sc.closed) return;
    o.tick?.(dt, sc);
    if (sc.closed) return;
    sc.shake = Math.max(0, sc.shake - dt);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    // das Spiel bleibt sichtbar, nur abgedunkelt
    g.fillStyle = `rgba(6,4,14,${o.dim ?? 0.93})`;
    g.fillRect(0, 0, cv.width, cv.height);
    if (sc.shake > 0)
      g.setTransform(
        1,
        0,
        0,
        1,
        (Math.random() - 0.5) * 3 * sc.s,
        (Math.random() - 0.5) * 3 * sc.s,
      );
    g.imageSmoothingEnabled = false;
    o.draw(sc);
    g.setTransform(1, 0, 0, 1, 0, 0);
    sc.text(o.title, W / 2, 9, 7, '#ffd77a');
    // breite Handys zeigen seitlich mehr als das Raster
    const wide = cv.width / sc.s - 8;
    if (sc.info) sc.text(sc.info, W / 2, 17, 5, '#f4ead2', 'center', wide);
    if (sc.msg) sc.text(sc.msg, W / 2, 87, 5, '#f4ead2', 'center', wide);
    if (sc.stampTx) {
      g.save();
      g.translate(sc.ox + (W / 2) * sc.s, sc.oy + 44 * sc.s);
      g.rotate(-0.08);
      g.font = `700 ${16 * sc.s}px "Pixelify Sans",sans-serif`;
      const w = g.measureText(sc.stampTx).width + 12 * sc.s;
      g.fillStyle = 'rgba(26,18,48,.94)';
      g.fillRect(-w / 2, -13 * sc.s, w, 19 * sc.s);
      g.strokeStyle = '#ffd77a';
      g.lineWidth = sc.s;
      g.strokeRect(-w / 2, -13 * sc.s, w, 19 * sc.s);
      g.fillStyle = '#ffd77a';
      g.textAlign = 'center';
      g.fillText(sc.stampTx, 0, 2 * sc.s);
      g.restore();
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return sc;
}
