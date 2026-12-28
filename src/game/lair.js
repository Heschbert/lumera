/**
 * Kapitel 1: der Zunder unter der schlafenden Säbelzahnkatze (`world/lair.js`). Anschleichen: Sie atmet, regt sich (`warn`),
 * schaut (`look`). Wer sich dann bewegt, fällt auf (`r.heat` 0 … 1); im hohen Gras sieht sie Lio nicht. Mit dem Zunder in der
 * Hand wacht sie auf: zurück nach Westen, Sprüngen ausweichen, oder kämpfen. Beides geht, beides hat ein Ende.
 */
import { noise, sfx, tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst } from '../entities/combat.js';
import { mkEnemy } from '../entities/enemies.js';
import { say } from '../ui/dialog.js';
import { CAT, EARSHOT, EXIT, GRASS, NEST, genLair, inGrass, NAP, notice } from '../world/lair.js';
import { enterWorld } from './flow.js';
import { openChest } from './items.js';
import { endRun, failRun, halt } from './run.js';

const call = (r, tx, sub = '', life = 4) => (r.call = { tx, sub, t: 0, life });
const away = (o) => Math.hypot(o.x * TS - game.P.x, o.y * TS - game.P.y);

export const lair = {
  flag: 'st_lair',
  dir: 3,
  gen: genLair,
  init: () => ({ st: 'sneak', nap: 'calm', nt: NAP.calm, heat: 0, look: 0, seen: 0, cover: -1 }),
  begin() {
    say([
      '|Zerbissene Knochen, plattes Gras. Hier wohnt jemand.',
      '|Weiter hinten schläft sie. Auf trockenem Gras und Baumschwamm, dem Einzigen, was der Regen nicht erwischt hat.',
    ]);
  },
  tick(r, dt) {
    if (r.call && (r.call.t += dt) > r.call.life) r.call = null;
    const P = game.P,
      x = P.x / TS;
    // Die Kamera schaut dorthin, wo es zählt: erst zur Katze, auf der Flucht nach Westen
    const want =
      r.st === 'sneak'
        ? x < EARSHOT - 3
          ? 14
          : Math.max(0, Math.min(112, (CAT.x - x - 5.5) * TS))
        : r.st === 'flee'
          ? -64
          : 0;
    r.look += (want - r.look) * Math.min(1, dt * 1.8);
    if (r.st === 'sneak') sneak(r, dt);
    else if (r.st === 'caught') caught(r, dt);
    else if (r.st === 'wake') wake(r, dt);
    else flee(r, dt);
  },
  reset(r) {
    r.heat = r.t2 = 0;
    r.nap = 'calm';
    r.nt = NAP.calm;
    r.st = r.taken ? 'flee' : 'sneak';
    r.cat = null;
    if (r.taken) rouse(r);
  },
  land(r) {
    const c = game.over.chests.find((n) => n.id === 'st:f2'),
      x = c.x,
      y = c.y + 1.1;
    enterWorld(game.over, x, y, 1);
    game.S.pos = { x, y };
    if (r.dead) game.S.flags.st_cat = 1;
    say(
      r.dead
        ? ['|Hinter dir im Gras ruft etwas Kleines. Es ruft lange. Dann hört es auf.']
        : [
            '|Am Rand des Grases bleibt sie stehen. Hinter ihr ruft etwas Kleines, und sie dreht um.',
          ],
      () => !game.S.opened[c.id] && openChest(c),
    );
  },
};

function sneak(r, dt) {
  const P = game.P,
    x = P.x / TS,
    y = P.y / TS,
    grass = inGrass(x, y);
  r.grass = grass;
  const near = x > EARSHOT;
  if (near && !r.told) {
    r.told = 1;
    halt(r, EARSHOT - 1, y);
    call(r, 'Regt sie sich: stehen bleiben!', 'Im hohen Gras sieht sie dich nicht', 6.5);
  }
  // Atem der Katze: Schlaf, Regen, Schauen
  if (near && (r.nt -= dt) <= 0) {
    r.nap = { calm: 'warn', warn: 'look', look: 'calm' }[r.nap];
    r.nt = NAP[r.nap] * (r.nap === 'calm' ? 0.8 + Math.random() * 0.5 : 1);
    // Nach zwei Fehlversuchen schläft sie fester
    if (r.falls > 1 && r.nap === 'calm') r.nt += 1;
    if (r.nap === 'warn') tone(150, 0.55, 'sawtooth', 0.045, -50);
    if (r.nap === 'look') tone(620, 0.16, 'triangle', 0.04, 160);
    if (r.nap === 'calm') noise(0.9, 0.03, 300);
  }
  const moving = P.moving || P.roll > 0,
    was = r.heat;
  if (r.nap === 'look') r.heat += notice(moving, grass) * dt;
  else r.heat = Math.max(0, r.heat - dt * 0.55);
  if (was < 0.5 && r.heat >= 0.5) tone(880, 0.1, 'square', 0.03, 0);
  // Schläge in ihrer Nähe, Sprengungen und Schritte vor ihrer Nase wecken sie immer
  const loud = (P.atk > 0 || P.spin > 0) && away(CAT) < 130,
    bombs = game.bombsA.length;
  if (loud || bombs < (r.bombs || 0) || away(CAT) < 19) r.heat = 1;
  r.bombs = bombs;
  if (r.heat >= 1) return spotted(r);
  // Jede Grasinsel ist ein Halt
  if (grass && !moving) {
    const i = GRASS.findIndex((g) => Math.hypot(g.x - x, g.y - y) < 2.4);
    if (i > r.cover) {
      r.cover = i;
      halt(r, GRASS[i].x, GRASS[i].y);
    }
  }
  if (away(NEST) < 22) grab(r);
}

function spotted(r) {
  r.st = 'caught';
  r.t2 = 0;
  r.call = null;
  game.shake = 0.3;
  sfx.rage();
}

/** Entdeckt: Sie springt, dann geht es am letzten Halt weiter. */
function caught(r, dt) {
  const P = game.P;
  r.t2 += dt;
  P.vx = P.vy = 0;
  if (r.t2 < 0.75) return;
  burst(P.x, P.y, '#ff6a5a', 14, 80, 0.5, 2.4);
  sfx.hurt(0.3);
  game.S.hp = Math.max(1, Math.round(game.S.hp - game.S.max * 0.15));
  failRun('Sie hat dich gesehen. Warte, bis sie wieder schläft.', 0.4);
}

function grab(r) {
  r.st = 'wake';
  r.t2 = 0;
  r.taken = 1;
  r.nap = 'calm';
  halt(r, NEST.x - 0.6, NEST.y + 0.4);
  game.P.hold = { it: 'tinder', t: 1.2 };
  sfx.pick();
  noise(0.25, 0.09, 1800);
  call(r, 'Trocken! Der Zunder knistert …', '', 1.4);
}

/** Ein Atemzug Stille, dann ist sie wach. */
function wake(r, dt) {
  r.t2 += dt;
  if (r.t2 > 0.7) r.nap = 'look';
  if (r.t2 < 1.5) return;
  r.st = 'flee';
  rouse(r);
}

function rouse(r) {
  const e = mkEnemy('cat', CAT.x * TS, CAT.y * TS);
  e.cool = 0.9;
  e.mv = 'charge';
  if (r.falls > 1) e.sp *= 0.85;
  r.cat = e;
  game.ents = [e];
  game.shake = 0.45;
  sfx.rage();
  tone(70, 1, 'sawtooth', 0.07, 50);
  call(r, 'Sie ist wach! Lauf zurück!', 'Duckt sie sich, springt sie gleich: Rolle', 6);
}

function flee(r, dt) {
  const P = game.P,
    e = r.cat;
  if (e && e.hp <= 0 && !r.dead) {
    r.dead = 1;
    call(r, 'Sie steht nicht mehr auf.', 'Geh zurück, woher du kamst', 5);
  }
  // Ihr Junges ruft, solange niemand kommt
  if (r.dead && (r.cry = (r.cry ?? 2) - dt) < 0) {
    r.cry = 3.4;
    tone(740, 0.35, 'sine', 0.04, -190);
    tone(690, 0.4, 'sine', 0.035, -200, 0.45);
  }
  if (P.x / TS > EXIT) return;
  if (!r.dead && e && !r.stay) {
    r.stay = 1.4;
    e.home = 1;
    e.st = 'idle';
    P.inv = 3;
    tone(740, 0.35, 'sine', 0.045, -190);
    tone(690, 0.4, 'sine', 0.04, -200, 0.45);
  }
  if (!r.dead && (r.stay -= dt) > 0) return;
  endRun();
}
