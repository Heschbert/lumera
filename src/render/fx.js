/**
 * Effekte für große Momente: Kinobalken bei langen Gesprächen, Lichtstrahlen,
 * Druckwellen, Farbschimmer und Zeitlupe. Spielcode ruft nur `moment(art, x, y)`
 * auf (Weltkoordinaten); `drawFxWorld` zeichnet in der Welt, `drawFxScreen` darüber.
 */
import { game } from '../core/state.js';
import { burst } from '../entities/combat.js';
import { sfx } from '../audio/audio.js';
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

/**
 * Stufen der Boss-Vorstellung (#29): je wichtiger der Gegner, desto größer der Auftritt.
 * 1 Wächter der alten Heiligtümer, 2 Träger eines Schattenkerns (Kapitelboss),
 * 3 das Finale (Umbra, Morrhan). `len` Dauer, `z` Zoom, `at` Zeitpunkt des Namens.
 */
const TIERS = {
  1: { len: 3.0, z: 1.4, at: 0.5, size: 36, col: '#ffe2a0', line: '#c0402a' },
  2: { len: 4.0, z: 1.6, at: 0.95, size: 42, col: '#ffd4b0', line: '#ff4a30', ray: '#ff7040' },
  3: { len: 5.4, z: 1.8, at: 1.9, size: 44, col: '#f2e4ff', line: '#a050ff', ray: '#b070ff' },
};

/**
 * Boss-Vorstellung (#29): Kinobalken, die Kamera fährt an den Boss heran, Name und
 * Untertitel erscheinen groß, dann beginnt der Kampf (`done`). Die Spielzeit steht still
 * (`introOn()` in `game/update.js`); sie läuft immer ganz durch.
 * Stufe 2: Brüllen mit Druckwelle, der Name schlägt ein. Stufe 3: erst Dunkelheit und
 * Blitze, dann erscheint der Name Buchstabe für Buchstabe.
 */
export function bossIntro(e, name, sub, done, tier = 1) {
  const T = TIERS[tier] || TIERS[1];
  fx.intro = { e, name, sub, t: 0, done, tier, T, ev: {}, pt: null };
  game.shake = Math.max(game.shake, tier > 1 ? 0.15 : 0.3);
}

/** Läuft gerade eine Boss-Vorstellung? */
export const introOn = () => !!fx.intro;

/** Boss-Vorstellung abkürzen (springt ins Ausblenden). */

/** Zoomstärke der Vorstellung (1 = normal) und Brennpunkt in Weltkoordinaten. */
export function introView() {
  const I = fx.intro;
  if (!I) return null;
  const t = I.t,
    up = Math.min(1, t / (I.tier === 3 ? 1.6 : 0.7)),
    down = Math.min(1, Math.max(0, (I.T.len - t) / 0.45));
  const k = Math.min(1 - (1 - up) ** 3, down);
  return { z: 1 + (I.T.z - 1) * k, k, x: I.e.x, y: I.e.y - (I.e.r || 10) * 0.6 };
}

/** Wo der Boss nach dem Zoom im Bild steht (setzt `render/scene.js`). */
export function setIntroPt(x, y) {
  if (fx.intro) fx.intro.pt = [x, y];
}

/** Ereignisse der Vorstellung zu festen Zeitpunkten (einmal je Vorstellung). */
function introEvents(I) {
  const once = (k, at, fn) => {
    if (I.t >= at && !I.ev[k]) {
      I.ev[k] = 1;
      fn();
    }
  };
  const { x, y } = I.e;
  if (I.tier === 3) {
    once('f1', 0.55, () => (sfx.bomb(), (game.shake = 0.4)));
    once('f2', 1.15, () => (sfx.bomb(), (game.shake = 0.5)));
  }
  if (I.tier >= 2)
    once('roar', I.T.at - 0.25, () => {
      sfx.boss();
      game.shake = Math.max(game.shake, I.tier === 3 ? 1.1 : 0.75);
      rays(x, y, I.T.ray, 2.2, I.tier === 3 ? 16 : 12);
      wave(x, y, '#ffffff', 120, 0.8);
      wave(x, y, I.T.ray, 200, 1.1, 0.15);
      if (I.tier === 3) wave(x, y, '#5a2a9a', 280, 1.4, 0.35);
      tint(I.tier === 3 ? '#3a0a6a' : '#8a1a10', 0.55, 1.4);
      burst(x, y, I.T.ray, 30, 150, 0.9, 3);
    });
}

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
 * @param {'solve'|'master'|'gate'|'boss'|'phase'|'flame'|'light'|'shadow'|'still'|'level'} kind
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
  } else if (kind === 'solve' || kind === 'master') {
    // Rätsel gelöst: ein Atemzug Zeitlupe, dann läuft das Licht durch den Raum
    const m = kind === 'master';
    fx.slow = m ? 0.5 : 0.3;
    rays(x, y - 6, m ? '#ffd77a' : '#fff3c4', m ? 2.2 : 1.4, m ? 14 : 9);
    wave(x, y, '#fff3c4', 130, 0.9);
    wave(x, y, m ? '#ffb84a' : '#ffe680', 220, 1.3, 0.2);
    tint('#ffd77a', m ? 0.4 : 0.25, 1.4);
    burst(x, y, '#ffe9a8', m ? 44 : 24, 130, 1.1, 3, -30);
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
    introEvents(I);
    if (I.t >= I.T.len) {
      fx.intro = null;
      I.done && I.done();
    }
  }
  const want = I ? (I.t < I.T.len - 0.4 ? 1.2 + 0.3 * I.tier : 0) : cinema ? 1 : 0;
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

/** Stufe 3: Dunkelheit mit zwei Blitzen, in denen der Boss kurz zu sehen ist; glühende Augen. */
function drawIntroDark(I) {
  const end = I.T.at - 0.1;
  if (I.t > end + 0.4) return;
  const flash = (I.t > 0.55 && I.t < 0.68) || (I.t > 1.15 && I.t < 1.3);
  const fade = I.t < 0.25 ? I.t / 0.25 : I.t > end ? 1 - (I.t - end) / 0.4 : 1;
  cx.save();
  cx.globalAlpha = Math.max(0, flash ? 0.1 : 0.92 * fade);
  cx.fillStyle = '#05030a';
  cx.fillRect(0, 0, cv.width, cv.height);
  if (flash) {
    cx.globalAlpha = 0.35;
    cx.fillStyle = '#e8dcff';
    cx.fillRect(0, 0, cv.width, cv.height);
  } else if (I.pt && I.t > 0.3) {
    // zwei Augen im Dunkeln
    const u = cv.height / 400,
      [ex, ey] = I.pt,
      p = 0.6 + 0.4 * Math.sin(I.t * 9);
    cx.globalAlpha = Math.min(1, (I.t - 0.3) * 3) * fade * p;
    cx.fillStyle = I.T.ray;
    cx.shadowColor = I.T.ray;
    cx.shadowBlur = 14 * u;
    for (const dx of [-7, 7]) cx.fillRect(ex + dx * u - 3 * u, ey - 2 * u, 6 * u, 3 * u);
  }
  cx.restore();
}

/** Name und Untertitel der Boss-Vorstellung, unten im Bild über dem Kinobalken. */
function drawIntroText(I) {
  if (I.tier === 3) drawIntroDark(I);
  const u = cv.height / 400,
    T = I.T;
  const a = (from, len = 0.35) => Math.max(0, Math.min(1, (I.t - from) / len));
  const out = Math.max(0, Math.min(1, (T.len - I.t) / 0.4));
  const kn = a(T.at, I.tier === 2 ? 0.18 : 0.35),
    ks = a(T.at + (I.tier === 3 ? 0.12 * I.name.length + 0.3 : 0.45));
  const y = cv.height * 0.76,
    mid = cv.width / 2;
  cx.save();
  cx.textAlign = 'center';
  // dunkler Streifen hinter der Schrift
  cx.globalAlpha = 0.6 * kn * out;
  const g = cx.createLinearGradient(0, 0, cv.width, 0);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.5, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  cx.fillStyle = g;
  cx.fillRect(0, y - (T.size + 4) * u, cv.width, (T.size + 30) * u);
  let name = I.name,
    nx = mid,
    sc = 1;
  if (I.tier === 1) {
    // gleitet von links herein, Buchstaben rücken zusammen
    nx = mid - (1 - kn) ** 2 * 60 * u;
    if ('letterSpacing' in cx) cx.letterSpacing = `${Math.round(2 * u + (1 - kn) * 10 * u)}px`;
  } else if (I.tier === 2) {
    // schlägt aus der Tiefe ein
    sc = 1 + 1.2 * (1 - kn) ** 2;
    if ('letterSpacing' in cx) cx.letterSpacing = `${Math.round(3 * u)}px`;
  } else {
    // Buchstabe für Buchstabe, jeder mit einem dumpfen Schlag
    const n = Math.max(0, Math.min(name.length, Math.floor((I.t - T.at) / 0.12) + 1));
    if (I.t >= T.at && n > (I.ev.chars || 0)) {
      I.ev.chars = n;
      sfx.hit();
      game.shake = Math.max(game.shake, 0.25);
    }
    name = name.slice(0, I.t >= T.at ? n : 0);
    if ('letterSpacing' in cx) cx.letterSpacing = `${Math.round(5 * u)}px`;
  }
  cx.globalAlpha = (I.tier === 3 ? 1 : kn) * out;
  cx.font = `700 ${T.size * u}px "Pixelify Sans"`;
  cx.translate(nx, y);
  cx.scale(sc, sc);
  if (I.tier > 1) {
    cx.shadowColor = T.line;
    cx.shadowBlur = 16 * u;
  }
  cx.fillStyle = 'rgba(0,0,0,.75)';
  cx.fillText(name, 3 * u, 3 * u);
  cx.fillStyle = T.col;
  cx.fillText(name, 0, 0);
  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.shadowBlur = 0;
  if ('letterSpacing' in cx) cx.letterSpacing = '0px';
  // feine Linie unter dem Namen
  const lw = (140 + 20 * I.tier) * u * ks;
  cx.fillStyle = T.line;
  cx.fillRect(mid - lw / 2, y + 9 * u, lw, 2 * u);
  if (I.sub) {
    cx.globalAlpha = ks * out;
    cx.font = `400 ${14 * u}px "Pixelify Sans"`;
    cx.fillStyle = '#e8d8c0';
    cx.fillText(I.sub, mid, y + 28 * u);
  }
  if (I.t > 1) {
    cx.globalAlpha = 0.5 * out;
    cx.font = `400 ${9 * u}px "Pixelify Sans"`;
    cx.textAlign = 'right';
    cx.fillStyle = '#e8d8c0';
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
  intro: fx.intro ? { name: fx.intro.name, t: fx.intro.t, tier: fx.intro.tier } : null,
});
