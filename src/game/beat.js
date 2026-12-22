/**
 * Ruhe in den Szenen: Atempausen (`beat`), Wege statt Sprünge (`glide`), sanftes Kommen und Gehen (`fadeActor`).
 * Alles läuft in Spielzeit (Pause, Menü und Zeitlupe gelten also auch hier) und hält Lio so lange an.
 */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';

/** Nach `t` Sekunden Bild ohne Text geht es mit `fn` weiter. Zählt erst, wenn Blende und Dialog vorbei sind. */
export function beat(t, fn) {
  (game.beats ||= []).push({ t, fn });
}

/** Läuft gerade eine Atempause oder eine langsame Blende? Dann ruht das Spiel. */
export const sceneOn = () => !!game.beats?.length || !!(game.fadeDir && game.fadeSlow);

/** Pause herunterzählen (aus update.js, nur ohne Blende, Dialog und Boss-Vorstellung). */
export function beatTick(dt) {
  const b = game.beats?.[0];
  if (!b || (b.t -= dt) > 0) return;
  game.beats.shift();
  b.fn();
}

/** Figur (Felder) oder Lio (`game.P`) geht nach x, y. Dauer nach der Entfernung, wenn `secs` fehlt. */
export function glide(o, x, y, secs) {
  const u = o === game.P ? TS : 1,
    g = { o, x0: o.x, y0: o.y, x1: x * u, y1: y * u, t: 0 };
  const d = Math.hypot(g.x1 - g.x0, g.y1 - g.y0) / u;
  stopGlide(o);
  if (d < 0.05) return;
  g.d = secs || Math.max(0.35, d / 3.4);
  (game.glides ||= []).push(g);
}

/** Weg abbrechen (z. B. wenn der Spieler oder ein Ablauf übernimmt). */
export function stopGlide(o) {
  const g = game.glides?.find((n) => n.o === o && 'x1' in n);
  if (!g) return;
  game.glides = game.glides.filter((n) => n !== g);
  if (o !== game.P) o.walk = 0;
}

/** Figur auf Deckkraft `a` blenden; bei 0 verschwindet sie danach aus der Welt. */
export function fadeActor(o, a, secs = 0.8) {
  (game.glides ||= []).push({ o, a0: o.alpha ?? 1, a1: a, t: 0, d: secs, w: game.world });
}

/** Jedes Bild (aus update.js), auch während jemand spricht. */
export function glideTick(dt) {
  if (!game.glides?.length) return;
  for (const g of [...game.glides]) {
    g.t += dt;
    const q = Math.min(1, g.t / g.d);
    if ('a1' in g) {
      // 0 hieße für den Zeichner „keine Angabe“
      g.o.alpha = Math.max(0.01, g.a0 + (g.a1 - g.a0) * q);
      if (q >= 1 && g.a1 === 0 && g.w?.npcs) g.w.npcs = g.w.npcs.filter((n) => n !== g.o);
    } else {
      const k = q * q * (3 - 2 * q);
      g.o.x = g.x0 + (g.x1 - g.x0) * k;
      g.o.y = g.y0 + (g.y1 - g.y0) * k;
      if (g.o === game.P) ((game.P.moving = q < 1), (game.P.anim += dt));
      else g.o.walk = q < 1 ? 1 : 0;
    }
    if (q >= 1) game.glides = game.glides.filter((n) => n !== g);
  }
}

/** Weltwechsel, Neustart, Laden: nichts Altes läuft weiter. */
export function clearGlides() {
  game.glides = [];
}
