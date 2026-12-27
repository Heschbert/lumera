/** Zeichnet Werkzeuge in der Welt (Haken, Wendeflügel, getragener Stein) und berechnet die Dunkelheit. */
import { game } from '../core/state.js';
import { drawSprite } from './sprites.js';
import { cx } from './view.js';

/** Länge eines Tag-Nacht-Zyklus in Sekunden Spielzeit. */
const DAY_LEN = 480;

/** 0 = heller Tag, 1 = tiefe Nacht. */
export function nightFactor(t = game.S ? game.S.time : 0) {
  const ph = (t / DAY_LEN) % 1;
  // Tag 0–0.55, Abend 0.55–0.65, Nacht 0.65–0.9, Morgen 0.9–1
  if (ph < 0.55) return 0;
  if (ph < 0.65) return (ph - 0.55) / 0.1;
  if (ph < 0.9) return 1;
  return 1 - (ph - 0.9) / 0.1;
}

/** Dunkelheit der aktuellen Szene: Deckkraft `a` und Lichtradius `r` um den Helden. */
export function darkness() {
  const d = darkBase();
  // Die Laterne (Flammensegen) hält die Dunkelheit weit zurück
  if (game.P && game.P.lamp > 0) d.r = Math.max(d.r, 130);
  return d;
}

/** Lumen City liegt immer in der Neonnacht, Volthafen in der Nacht der ersten Laternen. */
const ALWAYS_NIGHT = { city: 0.46, elec: 0.7 };

function darkBase() {
  const w = game.world,
    lantern = game.S.items.lantern;
  if (w.ow) {
    const n = Math.max(nightFactor() * 0.5, game.night * 0.72, ALWAYS_NIGHT[w.id] || 0);
    return { a: n, r: lantern ? 96 : 70 };
  }
  if (game.run?.light) return { a: game.run.dark, r: game.run.light };
  // Der Schattenbär zieht das Dunkel zu; nur die Feuerstellen halten es ab
  if (game.boss?.sg?.dark && game.boss.hp > 0) return { a: 0.9, r: 44 };
  if (game.room && game.room.def.dark) return { a: 0.95, r: lantern ? 82 : 30 };
  if (w.cave) return { a: 0.55, r: lantern ? 90 : 60 };
  return { a: w.pal ? w.pal.dark : 0, r: lantern ? 90 : 70 };
}

export function drawTools() {
  const P = game.P;
  const h = game.hook;
  if (h) {
    const sx = P.x,
      sy = P.y - 2;
    const n = Math.max(1, Math.floor(Math.hypot(h.x - sx, h.y - sy) / 5));
    for (let i = 1; i < n; i++) {
      const x = sx + ((h.x - sx) * i) / n,
        y = sy + ((h.y - sy) * i) / n;
      cx.fillStyle = '#1a1224';
      cx.fillRect(x - 1.5, y - 1.5, 3, 3);
      cx.fillStyle = i % 2 ? '#c9c3b5' : '#8a8396';
      cx.fillRect(x - 1, y - 1, 2, 2);
    }
    cx.save();
    cx.translate(h.x, h.y);
    cx.rotate(Math.atan2(h.vy, h.vx));
    cx.fillStyle = '#1a1224';
    cx.fillRect(-3, -4, 7, 8);
    cx.fillStyle = '#e8e2d4';
    cx.fillRect(-2, -3, 5, 6);
    cx.fillStyle = '#8a8396';
    cx.fillRect(1, -3, 2, 1);
    cx.fillRect(1, 2, 2, 1);
    cx.restore();
  }
  const b = game.boom;
  if (b) {
    cx.save();
    cx.translate(b.x, b.y);
    cx.rotate(game.tm * 22);
    drawSprite('icon_boomerang', 0, 0);
    cx.restore();
  }
  if (P.carry) {
    drawSprite('rock_held', P.x, P.y - 12);
  }
}
