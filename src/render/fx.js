/**
 * Effekte für große Momente: Kinobalken bei langen Gesprächen, Lichtstrahlen,
 * Druckwellen, Farbschimmer und Zeitlupe. Spielcode ruft nur `moment(art, x, y)`
 * auf (Weltkoordinaten); `drawFxWorld` zeichnet in der Welt, `drawFxScreen` darüber.
 */
import { game } from '../core/state.js';
import { burst } from '../entities/combat.js';
import { cv, cx } from './view.js';

const fx = {
  bars: 0,
  rays: [],
  waves: [],
  tint: null,
  slow: 0,
  trip: null,
  tripT: 0,
  intro: null,
};

/** Dauer der Boss-Vorstellung in Sekunden (Tippen überspringt). */
export const INTRO_LEN = 3.4;

/**
 * Boss-Vorstellung (#29): Kinobalken, die Kamera fährt an den Boss heran, Name und
 * Untertitel erscheinen groß, dann beginnt der Kampf (`done`). Die Spielzeit steht still
 * (`introOn()` in `game/update.js`), Tippen oder eine Taste überspringt.
 */
export function bossIntro(e, name, sub, done) {
  fx.intro = { e, name, sub, t: 0, done, skip: 0 };
  game.shake = Math.max(game.shake, 0.3);
}

/** Läuft gerade eine Boss-Vorstellung? */
export const introOn = () => !!fx.intro;

/** Boss-Vorstellung abkürzen (springt ins Ausblenden). */
export function skipIntro() {
  if (fx.intro && fx.intro.t < INTRO_LEN - 0.35) fx.intro.t = INTRO_LEN - 0.35;
}

/** Zoomstärke der Vorstellung (1 = normal) und Brennpunkt in Weltkoordinaten. */
export function introView() {
  const I = fx.intro;
  if (!I) return null;
  const t = I.t,
    up = Math.min(1, t / 0.7),
    down = Math.min(1, Math.max(0, (INTRO_LEN - t) / 0.45));
  const k = Math.min(1 - (1 - up) ** 3, down);
  return { z: 1 + 0.5 * k, k, x: I.e.x, y: I.e.y - (I.e.r || 10) * 0.6 };
}

if (typeof window !== 'undefined') window.addEventListener('pointerdown', () => skipIntro(), true);

/** BEIZ-Rausch: blow (alles schnell), wiese (alles langsam), molly (Sicht verschoben), mix (alles durcheinander). */
export function startTrip(kind, secs = 14) {
  fx.trip = kind;
  fx.tripT = secs;
}

/** Welche Art Rausch läuft gerade (`null`: keiner). Beim Mix die Grundart `mix`. */
export const tripKind = () => fx.trip;

/** Rausch beenden (Gegenmittel). */
export function endTrip() {
  fx.trip = null;
  fx.tripT = 0;
}

const STUCK = ['blow', 'wiese', 'molly', 'mix'];

/** Aktuelle Wirkung (beim Mix wechselt sie alle drei Sekunden). */
function tripNow() {
  if (!fx.trip) return null;
  if (fx.trip !== 'mix') return fx.trip;
  return ['blow', 'wiese', 'molly'][Math.floor(fx.tripT / 3) % 3];
}

/** Faktor für die Spielzeit (Zeitlupe nach dem letzten Bosstreffer). */
export const timeScale = () => {
  if (fx.slow > 0) return 0.3;
  const t = tripNow();
  return t === 'blow' ? 1.7 : t === 'wiese' ? 0.45 : 1;
};

/** Lichtstrahlen aus einem Weltpunkt. */
function rays(x, y, col, dur = 1.6, n = 10) {
  fx.rays.push({ x, y, col, t: 0, dur, n, rot: Math.random() * 6 });
}

/** Breiter Lichtring, der sich ausbreitet. */
function wave(x, y, col, r = 90, dur = 0.7, delay = 0) {
  fx.waves.push({ x, y, col, r, t: -delay, dur });
}

/** Bildschirm kurz einfärben. */
function tint(col, a = 0.35, dur = 1.2) {
  fx.tint = { col, a, t: 0, dur };
}

/**
 * Einen großen Moment inszenieren.
 * @param {'gate'|'boss'|'phase'|'flame'|'light'|'shadow'|'still'|'level'} kind
 */
export function moment(kind, x = game.P?.x || 0, y = game.P?.y || 0) {
  if (kind === 'gate') {
    burst(x, y, '#d8c8a8', 18, 70, 0.7, 2.5);
    wave(x, y, '#fff3c4', 60, 0.6);
    game.shake = Math.max(game.shake, 0.35);
  } else if (kind === 'boss') {
    fx.slow = 0.9;
    game.flash = Math.max(game.flash || 0, 0.5);
    game.shake = Math.max(game.shake, 0.8);
    rays(x, y, '#fff0c0', 2.4, 14);
    wave(x, y, '#ffffff', 140, 0.9);
    wave(x, y, '#ffd77a', 200, 1.2, 0.25);
    wave(x, y, '#ffb84a', 260, 1.4, 0.5);
    for (let i = 0; i < 4; i++)
      setTimeout(
        () =>
          burst(
            x + (Math.random() - 0.5) * 50,
            y + (Math.random() - 0.5) * 40,
            '#ffe9a8',
            26,
            150,
            0.9,
            3,
          ),
        i * 180,
      );
  } else if (kind === 'phase') {
    // Boss wechselt in die zweite Phase: kurzes Innehalten, roter Puls, Druckwelle
    game.hs = Math.max(game.hs || 0, 0.3);
    game.shake = Math.max(game.shake, 0.7);
    game.flash = Math.max(game.flash || 0, 0.25);
    tint('#c0202a', 0.5, 1.3);
    wave(x, y, '#ff5a4a', 120, 0.8);
    wave(x, y, '#ffb07a', 180, 1.1, 0.2);
    burst(x, y, '#ff7a5a', 30, 140, 0.8, 3);
  } else if (kind === 'flame') {
    rays(x, y - 8, '#ffd77a', 2.6, 12);
    wave(x, y, '#ffd77a', 160, 1.1);
    tint('#ffb84a', 0.45, 1.8);
    burst(x, y, '#ffe9a8', 40, 120, 1.2, 3, -30);
  } else if (kind === 'light') {
    tint('#ffd77a', 0.45, 1.4);
    wave(x, y, '#fff3c4', 80, 0.8);
  } else if (kind === 'shadow') {
    tint('#5a2a9a', 0.7, 1.6);
    wave(x, y, '#9a6aff', 80, 0.9);
    game.shake = Math.max(game.shake, 0.2);
  } else if (kind === 'still') {
    tint('#8ab4ff', 0.35, 1.2);
  } else if (kind === 'level') {
    rays(x, y - 6, '#ffe680', 1.4, 8);
    wave(x, y, '#ffe680', 110, 0.8);
  }
}

/** Kinobalken an (bei langen Gesprächen) oder aus. Pro Bild aufrufen. */
export function fxTick(dt, cinema) {
  const I = fx.intro;
  if (I) {
    I.t += dt;
    if (I.t >= INTRO_LEN) {
      fx.intro = null;
      I.done && I.done();
    }
  }
  const want = I ? (I.t < INTRO_LEN - 0.4 ? 1.5 : 0) : cinema ? 1 : 0;
  fx.bars += (want - fx.bars) * Math.min(1, dt * (I ? 7 : 5));
  if (fx.slow > 0) fx.slow -= dt;
  // Easter Egg: wer im Rausch durch den Zeitstrudel ging, bleibt drauf (Flaggen `trip_*`)
  if (!fx.trip && game.state !== 'title' && game.S && game.S.flags) {
    const st = STUCK.find((k) => game.S.flags['trip_' + k]);
    if (st) startTrip(st, 1e9);
  }
  if (fx.trip) {
    fx.tripT -= dt;
    if (fx.tripT <= 0 || game.state === 'title') fx.trip = null;
    const molly = tripNow() === 'molly';
    // Molly: Farben verschieben sich, die Welt schwankt
    cv.style.filter = molly
      ? `hue-rotate(${Math.round((game.tm * 90) % 360)}deg) saturate(1.6)`
      : '';
    if (molly) game.tipsy = Math.max(game.tipsy || 0, 2);
  } else if (cv.style.filter) cv.style.filter = '';
  for (const r of fx.rays) r.t += dt;
  for (const w of fx.waves) w.t += dt;
  fx.rays = fx.rays.filter((r) => r.t < r.dur);
  fx.waves = fx.waves.filter((w) => w.t < w.dur);
  if (fx.tint) {
    fx.tint.t += dt;
    if (fx.tint.t >= fx.tint.dur) fx.tint = null;
  }
}

/** In Weltkoordinaten zeichnen (nach der Welt, vor dem Licht). */
export function drawFxWorld() {
  for (const r of fx.rays) {
    const k = r.t / r.dur,
      a = Math.sin(Math.PI * k);
    cx.save();
    cx.translate(r.x, r.y);
    cx.rotate(r.rot + r.t * 0.6);
    cx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < r.n; i++) {
      cx.rotate((Math.PI * 2) / r.n);
      const len = 70 + 90 * k,
        w = 6 + (i % 3) * 3;
      const g = cx.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, r.col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      cx.globalAlpha = a * 0.5;
      cx.fillStyle = g;
      cx.beginPath();
      cx.moveTo(0, 0);
      cx.lineTo(len, -w);
      cx.lineTo(len, w);
      cx.closePath();
      cx.fill();
    }
    cx.restore();
  }
  for (const w of fx.waves) {
    if (w.t < 0) continue;
    const k = w.t / w.dur,
      e = 1 - (1 - k) ** 2;
    cx.save();
    cx.globalAlpha = (1 - k) * 0.85;
    cx.strokeStyle = w.col;
    cx.lineWidth = 6 * (1 - k) + 1;
    cx.beginPath();
    cx.arc(w.x, w.y, 6 + w.r * e, 0, Math.PI * 2);
    cx.stroke();
    cx.restore();
  }
}

/** Über dem Bild zeichnen: Farbschimmer und Kinobalken. */
export function drawFxScreen() {
  if (fx.tint) {
    const k = fx.tint.t / fx.tint.dur;
    const a = fx.tint.a * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85);
    const g = cx.createRadialGradient(
      cv.width / 2,
      cv.height / 2,
      cv.height * 0.2,
      cv.width / 2,
      cv.height / 2,
      cv.width * 0.7,
    );
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, fx.tint.col);
    cx.globalAlpha = Math.max(0, a);
    cx.fillStyle = g;
    cx.fillRect(0, 0, cv.width, cv.height);
    cx.globalAlpha = 1;
  }
  if (fx.bars > 0.01) {
    const h = Math.round(cv.height * 0.09 * fx.bars);
    cx.fillStyle = '#000';
    cx.fillRect(0, 0, cv.width, h);
    cx.fillRect(0, cv.height - h, cv.width, h);
  }
  if (fx.intro) drawIntroText(fx.intro);
}

/** Name und Untertitel der Boss-Vorstellung, unten im Bild über dem Kinobalken. */
function drawIntroText(I) {
  const u = cv.height / 400;
  const a = (from, len = 0.35) => Math.max(0, Math.min(1, (I.t - from) / len));
  const out = Math.max(0, Math.min(1, (INTRO_LEN - I.t) / 0.4));
  const kn = a(0.5),
    ks = a(0.95);
  const y = cv.height * 0.76,
    mid = cv.width / 2;
  cx.save();
  cx.textAlign = 'center';
  // dunkler Streifen hinter der Schrift
  cx.globalAlpha = 0.55 * kn * out;
  const g = cx.createLinearGradient(0, 0, cv.width, 0);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.5, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  cx.fillStyle = g;
  cx.fillRect(0, y - 40 * u, cv.width, 66 * u);
  // Name: gleitet von links herein, Buchstaben rücken zusammen
  cx.globalAlpha = kn * out;
  const sp = (1 - kn) * 10 * u;
  cx.font = `700 ${38 * u}px "Pixelify Sans"`;
  if ('letterSpacing' in cx) cx.letterSpacing = `${Math.round(2 * u + sp)}px`;
  const nx = mid - (1 - kn) ** 2 * 60 * u;
  cx.fillStyle = 'rgba(0,0,0,.7)';
  cx.fillText(I.name, nx + 3 * u, y + 3 * u);
  cx.fillStyle = '#ffe2a0';
  cx.fillText(I.name, nx, y);
  if ('letterSpacing' in cx) cx.letterSpacing = '0px';
  // feine Linie unter dem Namen
  const lw = 180 * u * kn;
  cx.fillStyle = '#c0402a';
  cx.fillRect(mid - lw / 2, y + 8 * u, lw, 2 * u);
  if (I.sub) {
    cx.globalAlpha = ks * out;
    cx.font = `400 ${14 * u}px "Pixelify Sans"`;
    cx.fillStyle = '#e8d8c0';
    cx.fillText(I.sub, mid, y + 26 * u);
  }
  if (I.t > 1.2) {
    cx.globalAlpha = 0.5 * out;
    cx.font = `400 ${9 * u}px "Pixelify Sans"`;
    cx.textAlign = 'right';
    cx.fillText('Tippen zum Überspringen', cv.width - 14 * u, cv.height - 8 * u);
  }
  cx.restore();
}

/** Für Tests: aktueller Zustand. */
export const fxState = () => ({
  bars: fx.bars,
  rays: fx.rays.length,
  waves: fx.waves.length,
  tint: !!fx.tint,
  slow: fx.slow > 0,
  trip: tripNow(),
  intro: fx.intro ? { name: fx.intro.name, t: fx.intro.t } : null,
});
