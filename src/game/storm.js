/**
 * Kapitel 1: mit der letzten Glut des Urfeuers durch den Schneesturm (`world/storm.js`). Die Flamme (`r.glow`, 1 … 0)
 * wird kleiner, im Windstoß schnell; Windschatten und Feuerstellen retten sie. Wo ihr Licht endet, stehen Wölfe.
 * Vor der Höhle wartet das Rudel: Erst wenn alle drei Feuer brennen, weicht es.
 */
import { noise, sfx, tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from '../entities/combat.js';
import { mkEnemy } from '../entities/enemies.js';
import { move } from '../entities/physics.js';
import { say } from '../ui/dialog.js';
import { CAVE, HEARTHS, LAST_FIRES, PACK_X, SPEAR, genStorm, sheltered } from '../world/storm.js';
import { STONE_GATE } from '../world/stone.js';
import { SOLID } from '../world/tiles.js';
import { enterWorld } from './flow.js';
import { endRun, failRun, halt } from './run.js';

/** Glut je Sekunde: ruhig, im Windstoß, im Windschatten. */
const FADE = 0.034,
  GUST = 0.21,
  LEE = 0.012;
/** Windstoß: Ruhe, Heulen (Vorwarnung), Stoß. */
const CALM = 4.6,
  HOWL = 1.3,
  BLOW = 2.3;
const NEAR = 40;

const near = (o, r = NEAR) => Math.hypot(o.x * TS - game.P.x, o.y * TS - game.P.y) < r;

export const storm = {
  flag: 'st_storm',
  dir: 3,
  gen: genStorm,
  gate: (S, w, x, y) =>
    w.id === 'stone' &&
    S.flags.st_sab &&
    !S.flags.st_storm &&
    !S.done.mammoth &&
    Math.abs(y - STONE_GATE[1][1] - 0.5) < 1.3 &&
    x > STONE_GATE[1][0] - 1.5 &&
    x < STONE_GATE[2][0] + 1.5,
  init: () => ({
    glow: 1,
    wind: 0,
    dark: 0.88,
    light: 88,
    cold: 0,
    howl: 0,
    lit: [],
    fires: HEARTHS.map((h) => ({ ...h, on: 0 })),
    last: LAST_FIRES.map((h) => ({ ...h, on: 0 })),
    wave: 3,
  }),
  begin() {
    say([
      '|Der Wind reißt dir die Worte vom Mund. Unter dem Fell trägst du die letzte Glut des Urfeuers.',
      '|Heult der Wind, such Schutz hinter einem Felsen. Geht die Glut aus, bist du allein mit dem, was da draußen geht.',
    ]);
  },
  tick(r, dt) {
    const P = game.P,
      lee = sheltered(r.w, P.x / TS, P.y / TS);
    r.lee = lee;
    // Wind
    if (r.won) r.wind = 0; // der Sturm legt sich
    r.wind += dt;
    const c = CALM + HOWL + BLOW,
      p = r.wind % c,
      was = r.phase;
    r.phase = p < CALM ? 0 : p < CALM + HOWL ? 1 : 2;
    if (r.phase === 1 && was === 0) {
      noise(1.6, 0.09, 420);
      tone(180, 1.4, 'sine', 0.05, 90);
    }
    if (r.phase === 2 && was === 1) noise(2.4, 0.13, 760);
    const blow = r.phase === 2;
    if (blow && !lee) move(P, -46 * dt, 0);
    // Glut
    const fire = [...r.fires, ...r.last].find((f) => f.on && near(f, 52));
    if (fire) r.glow = Math.min(1, r.glow + dt * 0.9);
    else r.glow = Math.max(0, r.glow - dt * (blow && !lee ? GUST : lee ? LEE : FADE));
    if (r.glow > 0 && Math.random() < dt * 14)
      burst(P.x + 6, P.y - 8, '#ffb24a', 1, 18, 0.5, 1.8, -30);
    r.light = 20 + 76 * Math.sqrt(r.glow) + Math.sin(game.tm * 11) * 2;
    kindle(r, dt);
    // ohne Glut: Kälte
    if (r.glow <= 0) {
      if (!r.cold) floatTxt(P.x, P.y - 22, 'Die Glut ist aus!', '#a8d0ff');
      r.cold += dt;
      if (r.cold > 5) return failRun('Du erwachst an der Glut. Jemand hat sie wieder angeblasen.');
    } else r.cold = 0;
    wolves(r, dt);
    if (!r.spear && near(SPEAR, 34)) {
      r.spear = 1;
      say([
        '|Ein kleiner Speer steckt im Schnee, viel zu klein für einen Jäger. Am Schaft hängen Perlen, von einem Kind aufgefädelt.',
        '|Kroh ist hier stehen geblieben. Lange. Der Schnee ist ganz festgetreten.',
      ]);
    }
    if (r.won && near(CAVE, 46)) endRun();
  },
  reset(r) {
    r.glow = 1;
    r.cold = 0;
    r.wind = 0;
    r.wave = 3;
  },
  land() {
    const den = game.over.ent.find((e) => e.d === 'mammoth'),
      x = den.x + 0.5,
      y = den.y + 10.4;
    enterWorld(game.over, x, y, 1);
    game.S.pos = { x, y };
    say(['|Der Sturm bleibt hinter dir. Vor dir atmet die Höhle. Ihr Eingang ist zugefroren.']);
  },
};

/** Feuerstellen: herangehen genügt, solange die Glut lebt. */
function kindle(r, dt) {
  if (r.glow <= 0.02) return;
  for (const f of [...r.fires, ...r.last]) {
    if (f.on || !near(f, 30)) continue;
    f.t = (f.t || 0) + dt;
    if (f.t < 0.35) continue;
    f.on = 1;
    sfx.flame();
    burst(f.x * TS, f.y * TS - 6, '#ffb24a', 34, 90, 1, 3, -60);
    halt(r, f.x, f.y + 1.6);
    if (r.last.includes(f)) {
      const n = r.last.filter((q) => q.on).length;
      floatTxt(f.x * TS, f.y * TS - 26, `${n} von ${r.last.length} Feuern`, '#ffe680');
      if (n === r.last.length) flee(r);
    } else floatTxt(f.x * TS, f.y * TS - 26, 'Die Glut lebt auf', '#ffe0a0');
  }
}

/** Das Rudel weicht: Stille, dann ist der Weg frei. */
function flee(r) {
  r.won = 1;
  game.shake = 0.3;
  noise(1.2, 0.08, 300);
  for (const e of game.ents) if (e.t === 'wolf') e.flee = 9;
  floatTxt(game.P.x, game.P.y - 34, 'Das Rudel weicht zurück', '#9fe8a0');
}

/** Wölfe am Rand des Lichts: je kleiner die Glut, desto mehr. */
function wolves(r, dt) {
  const P = game.P,
    deep = P.x / TS > PACK_X && !r.won,
    want = r.won ? 0 : deep ? 5 : P.x / TS < 14 ? 0 : r.glow < 0.35 ? 4 : 2;
  if (deep && !r.pack) {
    r.pack = 1;
    tone(330, 1.6, 'sine', 0.05, 140);
    tone(247, 1.8, 'sine', 0.05, 120, 0.5);
    floatTxt(P.x, P.y - 34, 'Das Rudel! Entzünde alle drei Feuer!', '#ffd0a0');
  }
  r.wave -= dt;
  if (r.wave > 0 || game.ents.filter((e) => e.hp > 0).length >= want) return;
  r.wave = deep ? 2.2 : 4;
  // aus dem Dunkel, nie vor Lios Füßen
  for (let k = 0; k < 12; k++) {
    const a = Math.random() * 6.28,
      x = P.x + Math.cos(a) * 128,
      y = P.y + Math.sin(a) * 92,
      t = r.w.t[Math.floor(y / TS) * r.w.w + Math.floor(x / TS)];
    if (t === undefined || SOLID.has(t)) continue;
    game.ents.push(mkEnemy('wolf', x, y));
    return;
  }
}
