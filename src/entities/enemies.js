/** Gegner: Werte (ED), Erzeugung und Verhalten (KI) inklusive Bosse. */
import { morrhanAI, signTick } from './bossmoves.js';
import { WEAK, bossBuff, bossFalls, bossTick, bossTime } from './bosscore.js';
import { sfx } from '../audio/audio.js';
import { RH, RW, TS } from '../core/config.js';
import { diff } from '../core/settings.js';
import { game } from '../core/state.js';
import { POISON, burst, floatTxt, hurtPlayer } from './combat.js';
import { mistAI, mistWard } from './mist.js';
import { move } from './physics.js';
import { vargaAI, vargaWard } from './varga.js';
import { echoAI, echoWard } from './echo.js';
import { shardAI, shardWard } from './shard.js';
import { duskAI, duskWard } from './dusk.js';
import { kesselAI, kesselWard } from './kessel.js';
import { hoplitAI, hoplitWard } from './hoplit.js';
import { grauAI, grauWard } from './grau.js';
import { catAI } from './cat.js';
import { wolfAI, wolfWard } from './wolf.js';
import { areaLevel, enemyHpMul } from '../game/progress.js';
import { VW } from '../render/view.js';

export const ED = {
  slime: { hp: 2, sp: 26, dmg: 1, r: 6 },
  bat: { hp: 1, sp: 55, dmg: 1, r: 5, fly: 1 },
  knight: { hp: 4, sp: 42, dmg: 2, r: 6 },
  archer: { hp: 3, sp: 32, dmg: 1, r: 6 },
  scorp: { hp: 3, sp: 40, dmg: 2, r: 6 },
  // Strohpuppe im Übungshof (#41): steht still, tut nichts, hält viel aus
  dummy: { hp: 999, sp: 0, dmg: 0, r: 7 },
  // Kapitel 0: bewegt sich nur, solange Lio wegsieht (entities/grau.js)
  grau: { hp: 3, sp: 60, dmg: 1, r: 7 },
  golem: { hp: 38, xp: 12, sp: 30, dmg: 2, r: 13, boss: 1, soft: 0.62, name: 'Moosgolem' },
  wyrm: { hp: 10, sp: 70, dmg: 2, r: 12, boss: 1, name: 'Sandwurm Ruhn' },
  hydra: { hp: 15, sp: 30, dmg: 2, r: 14, boss: 1, name: 'Gezeitenhydra' },
  dimmer: { hp: 20, sp: 0, dmg: 2, r: 11, boss: 1, fly: 1, name: 'Der Verlöscher' },
  // Kapitel 2
  wisp: { hp: 2, sp: 28, dmg: 1, r: 6, fly: 1 },
  warden: { hp: 11, sp: 34, dmg: 2, r: 9, scale: 1.5, name: 'Rostritter', reg: 'ruin' },
  frostgolem: { hp: 16, sp: 34, dmg: 2, r: 13, boss: 1, ai: 'frost', name: 'Frostkoloss' },
  moorhydra: { hp: 18, sp: 30, dmg: 2, r: 14, boss: 1, ai: 'bog', name: 'Moorhydra' },
  rustking: {
    hp: 21,
    sp: 38,
    dmg: 2,
    r: 14,
    boss: 1,
    ai: 'warden',
    scale: 2.1,
    name: 'Rostkönig',
    reg: 'ruin',
  },
  stormwyrm: { hp: 16, sp: 85, dmg: 2, r: 12, boss: 1, ai: 'storm', name: 'Sturmwurm Vael' },
  // Steinzeit
  wolf: { hp: 3, sp: 58, dmg: 2, r: 6 },
  cat: { hp: 13, xp: 8, sp: 84, dmg: 2, r: 11, scale: 2.2, name: 'Säbelzahnkatze' },
  hoplit: { hp: 5, sp: 30, dmg: 2, r: 7 },
  shard: { hp: 6, sp: 62, dmg: 2, r: 7 },
  echo: { hp: 5, sp: 80, dmg: 2, r: 6 },
  dusk: { hp: 4, sp: 46, dmg: 2, r: 6 },
  kessel: { hp: 8, sp: 20, dmg: 2, r: 9 },
  saber: { hp: 3, sp: 44, dmg: 2, r: 6, ai: 'scorp' },
  mammoth: {
    hp: 34,
    xp: 16,
    sp: 32,
    dmg: 2,
    r: 14,
    boss: 1,
    soft: 0.62,
    ai: 'frost',
    name: 'Der Schattenbär',
  },
  // Antike
  boar: { hp: 3, sp: 46, dmg: 1, r: 6, ai: 'scorp' },
  taurox: { hp: 18, sp: 40, dmg: 2, r: 12, boss: 1, ai: 'warden', name: 'Der Bronzekoloss' },
  // Seefahrt
  crab: { hp: 2, sp: 30, dmg: 1, r: 6, ai: 'slime' },
  pirate: { hp: 3, sp: 34, dmg: 1, r: 6, ai: 'archer', reg: 'sea' },
  mist: { hp: 3, sp: 40, dmg: 2, r: 6, fly: 1 },
  varga: { hp: 13, sp: 46, dmg: 2, r: 7, name: 'Admiralin Varga' },
  kraken: { hp: 18, sp: 0, dmg: 2, r: 14, boss: 1, ai: 'hydra', name: 'Der Schattenkraken' },
  // Industrie
  rat: { hp: 2, sp: 40, dmg: 1, r: 6, ai: 'slime' },
  bot: { hp: 4, sp: 38, dmg: 2, r: 6, ai: 'knight' },
  automaton: { hp: 18, sp: 34, dmg: 2, r: 13, boss: 1, ai: 'golem', name: 'Der Große Automat' },
  // Elektrizität
  spark: { hp: 1, sp: 60, dmg: 1, r: 5, fly: 1, ai: 'bat' },
  dynamo: { hp: 18, sp: 34, dmg: 2, r: 14, boss: 1, ai: 'frost', name: 'Der Dynamo' },
  shade: { hp: 14, sp: 48, dmg: 2, r: 7, ai: 'knight', name: 'Der dunkle Lio' },
  morrhan: { hp: 16, sp: 40, dmg: 2, r: 9, ai: 'morrhan', scale: 1.3, name: 'Morrhan' },
  // Moderne
  drone: { hp: 2, sp: 62, dmg: 1, r: 5, fly: 1, ai: 'bat' },
  glitch: { hp: 18, sp: 0, dmg: 2, r: 14, boss: 1, ai: 'hydra', name: 'Störgeist Glitch' },
  // Zukunft
  umbra: { hp: 20, sp: 80, dmg: 2, r: 12, boss: 1, ai: 'storm', name: 'Schattenstern Umbra' },
};

/**
 * Untertitel der Bosse für die Vorstellung (#29), abgeglichen mit der Story-Bibel
 * (docs/bibel): Kapitel 0 grauer Staub und Aldo, ab Kapitel 1 je ein Schattenkern.
 */
export const BOSS_SUB = {
  golem: 'Der graue Staub hat ihn geweckt',
  wyrm: 'Unter den Dünen, wo der Staub sich sammelt',
  hydra: 'Drei Köpfe im grauen Wasser',
  dimmer: 'Einst Aldo, der Wärter. Jetzt löscht er Licht.',
  frostgolem: 'Er hat dem Nordwind die Stimme genommen',
  moorhydra: 'Was im Moor verrottet, lebt in ihr',
  rustking: 'Er hütet die Bibliothek der Leuchtturmwärter',
  stormwyrm: 'Über der Wolkenhöhe gehört der Himmel ihm',
  mammoth: 'Kroh, verwandelt durch Morrhans schwarzen Stein',
  taurox: 'Wächter des versiegelten Tempelbergs',
  kraken: 'Er lauert unter Vargas Flaggschiff',
  varga: 'Zehn Jahre hat sie das Meer mit Licht gefüttert',
  automaton: 'Baron Stahls Maschine, die nie müde wird',
  dynamo: 'Jedes Licht in Volthafen frisst eine Erinnerung',
  glitch: 'Das Programm, das Menschen aus der Welt löscht',
  umbra: 'Das Herz der Leere',
  shade: 'Er hat dein Gesicht. Und schwarze Augen.',
  morrhan: 'Elias Morr. Der letzte Schattenträger – und der erste.',
};

/** Stufe der Vorstellung: 1 Heiligtum, 2 Schattenkern/Kapitelboss, 3 Finale. */
export const BOSS_TIER = {
  dimmer: 2,
  rustking: 2,
  mammoth: 2,
  taurox: 2,
  kraken: 2,
  varga: 2,
  automaton: 2,
  dynamo: 2,
  glitch: 2,
  shade: 2,
  umbra: 3,
  morrhan: 3,
};

/** Abwehr je Art: wahr, wenn ein Treffer nichts ausrichtet (`hitEnemy`). */
const WARD = {
  shard: shardWard,
  echo: echoWard,
  dusk: duskWard,
  mist: mistWard,
  varga: vargaWard,
  grau: grauWard,
  wolf: wolfWard,
  hoplit: hoplitWard,
  kessel: kesselWard,
};
/** Eigenes Verhalten je Art, sonst die Muster unten. */
const OWN_AI = {
  shard: shardAI,
  echo: echoAI,
  dusk: duskAI,
  mist: mistAI,
  varga: vargaAI,
  grau: grauAI,
  wolf: wolfAI,
  cat: catAI,
  hoplit: hoplitAI,
  kessel: kesselAI,
};

export function mkEnemy(t, x, y) {
  const d = ED[t];
  // Schwierigkeit: Lebenskraft und Tempo aller Gegner
  const D = diff();
  const base = d.boss ? Math.max(6, Math.round(d.hp * D.hp)) : d.hp * D.hp;
  // Gegner wachsen mit der Stufe des Gebiets (siehe game/progress.js)
  const lv = areaLevel();
  const hp = base * enemyHpMul(lv) * (d.boss ? 1 - 0.06 * bossFalls(t) : 1);
  const o = {
    t,
    ai: d.ai || t,
    ward: WARD[t],
    scale: d.scale,
    reg: d.reg,
    x,
    y,
    w: d.r * 2 - 2,
    h: d.r * 2 - 2,
    hp,
    max: hp,
    base: d.xp || d.hp, // Erfahrung: zählt auch dann wie früher, wenn ein Boss länger durchhält
    lv,
    hm: enemyHpMul(lv),
    sp: d.sp * D.sp,
    dmg: d.dmg,
    r: d.r,
    fly: d.fly,
    boss: d.boss,
    soft: d.soft,
    st: 'idle',
    tt: Math.random() * 2,
    vx: 0,
    vy: 0,
    kx: 0,
    ky: 0,
    kt: 0,
    fl: 0,
    dir: Math.random() * 6.28,
    anim: Math.random() * 5,
    cool: 1 + Math.random() * 2,
    hits: 0,
    inv: 0,
    sx: x,
    sy: y,
  };
  // Endgegner: größer, zäher, mit zweiter Phase (#73)
  if (d.boss) bossBuff(o, BOSS_TIER[t] || 1);
  return o;
}

const inSafe = (S, x, y) =>
  !!S && x >= S.x0 * TS && x < S.x1 * TS && y >= S.y0 * TS && y < S.y1 * TS;
/** Liegt der Punkt im sicheren Dorf der aktuellen Oberwelt? */
export const inVillage = (x, y) => inSafe(game.world && game.world.safe, x, y);

export function updEnemy(e, dt) {
  const ox = e.x,
    oy = e.y;
  updEnemyInner(e, dt * bossTime(e));
  bossTick(e, dt);
  if (!game.world.safe || e.boss || e.arena || !inVillage(e.x, e.y)) return;
  if (!inVillage(ox, oy)) {
    // an der Dorfgrenze umkehren
    e.x = ox;
    e.y = oy;
    e.dir = (e.dir || 0) + Math.PI;
  } else {
    // irgendwie hineingeraten (Rückstoß o. Ä.): sanft hinaus zum nächsten Rand
    const S = game.world.safe;
    const d = [
      [e.x - S.x0 * TS, -1, 0],
      [S.x1 * TS - e.x, 1, 0],
      [e.y - S.y0 * TS, 0, -1],
      [S.y1 * TS - e.y, 0, 1],
    ].sort((a, b) => a[0] - b[0])[0];
    e.x += d[1] * 60 * dt;
    e.y += d[2] * 60 * dt;
  }
}

function updEnemyInner(e, dt) {
  e.anim += dt;
  e.inv = Math.max(0, e.inv - dt);
  e.fl = Math.max(0, e.fl - dt);
  e.sq = Math.max(0, (e.sq || 0) - dt * 5);
  // Strohpuppe und der Fremde am Waldpfad (#94, Bewegung in game/stranger.js) handeln nicht selbst
  if (e.ai === 'dummy' || e.ghost) {
    e.kt = 0;
    return;
  }
  if (game.world.ow && Math.hypot(e.x - game.P.x, e.y - game.P.y) > VW) return;
  if (e.boss) bossHelp(e, dt);
  if (e.stun > 0) {
    e.stun -= dt;
    if (e.kt > 0) {
      e.kt -= dt;
      move(e, e.kx * dt, 0);
      move(e, 0, e.ky * dt);
    }
    return;
  }
  if (e.kt > 0) {
    e.kt -= dt;
    move(e, e.kx * dt, 0);
    move(e, 0, e.ky * dt);
    return;
  }
  const dx = game.P.x - e.x,
    dy = game.P.y - e.y,
    dist = Math.hypot(dx, dy),
    ang = Math.atan2(dy, dx);
  e.tt -= dt;
  e.hide =
    (e.ai === 'wyrm' && e.st === 'under') ||
    (e.ai === 'bog' && e.st === 'under') ||
    (e.ai === 'storm' && (e.st === 'sky' || e.st === 'strike' || e.st === 'storm'));
  if (e.fake && ((e.fake -= dt) <= 0 || !(game.boss && game.boss.hp > 0))) return void (e.hp = 0);
  if (e.boss && signTick(e, dt, mkEnemy)) {
    // im Sprung trifft er wie sonst auch
    if (dist < e.r + 5 && !e.hide) hurtPlayer(e.dmg, e.x, e.y);
    return;
  }
  if (e.t === 'morrhan' && e.st === 'gone') e.hide = true;
  // Nebel allein tut nicht weh, und Varga trifft nur mit dem Säbel
  // `soft`: längerer Kampf, dafür schwächere Treffer (Anteil, siehe `bossBite`), und benommen tut er nicht weh:
  // Sonst bestrafte die Lücke den, der sie nutzt
  const harmless = ((e.ward || e.t === 'cat') && e.st !== 'lunge') || (e.soft && e.st === 'stun');
  if (dist < e.r + 5 && !e.hide && !harmless && e.kt <= 0)
    hurtPlayer(e.dmg, e.x, e.y, POISON[e.t] || 0);
  if (e.ai === 'morrhan') return morrhanAI(e, dt, { dist, ang });
  if (OWN_AI[e.ai]) return OWN_AI[e.ai](e, dt, { dist, ang });
  if (BOSS_AI[e.ai]) return BOSS_AI[e.ai](e, dt, { dist, ang });
  switch (e.ai) {
    case 'slime': {
      if (e.tt <= 0) {
        e.tt = 0.8 + Math.random() * 1.2;
        e.dir = dist < 90 && Math.random() < 0.6 ? ang : Math.random() * 6.28;
        e.hop = 0.45;
      }
      if (e.hop > 0) {
        e.hop -= dt;
        move(e, Math.cos(e.dir) * e.sp * 1.8 * dt, Math.sin(e.dir) * e.sp * 1.8 * dt);
      }
      break;
    }
    case 'bat': {
      if (dist < 110) {
        e.dir += Math.sin(e.anim * 3) * dt * 2;
        const a = ang + Math.sin(e.anim * 4) * 0.8;
        move(e, Math.cos(a) * e.sp * dt, Math.sin(a) * e.sp * dt);
      } else {
        if (e.tt <= 0) {
          e.tt = 1 + Math.random();
          // Nicht über die ganze Karte davonfliegen: ab fünf Kacheln zurück zum Startplatz
          const far = Math.hypot(e.sx - e.x, e.sy - e.y) > 80;
          e.dir = far ? Math.atan2(e.sy - e.y, e.sx - e.x) : Math.random() * 6.28;
        }
        move(e, Math.cos(e.dir) * 20 * dt, Math.sin(e.dir) * 20 * dt);
      }
      break;
    }
    case 'knight': {
      e.cool -= dt;
      if (e.st === 'wind') {
        if (e.tt <= 0) {
          e.st = 'lunge';
          e.tt = 0.28;
          e.dir = e.la;
        }
        break;
      }
      if (e.st === 'lunge') {
        const r = move(e, Math.cos(e.dir) * 165 * dt, Math.sin(e.dir) * 165 * dt);
        if (e.tt <= 0 || r.hitX || r.hitY) {
          e.st = 'idle';
          e.tt = 0.7;
          e.cool = 1.2;
        }
        break;
      }
      if (dist < 46 && e.cool <= 0) {
        e.st = 'wind';
        e.tt = 0.4;
        e.la = ang;
        break;
      }
      if (dist < 120) {
        move(e, Math.cos(ang) * e.sp * dt, 0);
        move(e, 0, Math.sin(ang) * e.sp * dt);
      } else {
        if (e.tt <= 0) {
          e.tt = 1.5 + Math.random() * 2;
          e.dir = [0, 1.57, 3.14, 4.71][Math.floor(Math.random() * 4)];
        }
        const r = move(e, Math.cos(e.dir) * 22 * dt, Math.sin(e.dir) * 22 * dt);
        if (r.hitX || r.hitY) e.tt = 0;
      }
      break;
    }
    case 'scorp': {
      if (e.st === 'dash') {
        const r = move(e, Math.cos(e.dir) * 150 * dt, Math.sin(e.dir) * 150 * dt);
        if (e.tt <= 0 || r.hitX || r.hitY) {
          e.st = 'idle';
          e.tt = 1 + Math.random();
        }
      } else {
        if (e.st === 'wind') {
          if (e.tt <= 0) {
            e.st = 'dash';
            e.tt = 0.45;
          }
          break;
        }
        if (e.tt <= 0) {
          if (dist < 110) {
            e.st = 'wind';
            e.dir = ang;
            e.tt = 0.3;
          } else {
            e.dir = Math.random() * 6.28;
            e.tt = 1;
          }
        }
        move(e, Math.cos(e.dir) * 15 * dt, Math.sin(e.dir) * 15 * dt);
      }
      break;
    }
    case 'archer': {
      e.cool -= dt;
      if (dist < 70) move(e, -Math.cos(ang) * e.sp * dt, -Math.sin(ang) * e.sp * dt);
      else if (dist > 130)
        move(e, Math.cos(ang) * e.sp * 0.6 * dt, Math.sin(ang) * e.sp * 0.6 * dt);
      else {
        if (e.tt <= 0) {
          e.tt = 1;
          e.dir = ang + 1.57 * (Math.random() < 0.5 ? 1 : -1);
        }
        move(e, Math.cos(e.dir) * 18 * dt, Math.sin(e.dir) * 18 * dt);
      }
      if (e.cool <= 0 && dist < 170) {
        e.cool = 2 + Math.random();
        const a =
            Math.abs(dx) > Math.abs(dy)
              ? dx < 0
                ? Math.PI
                : 0
              : dy < 0
                ? -Math.PI / 2
                : Math.PI / 2,
          aa = dist < 120 ? ang : a;
        game.shots.push({
          x: e.x,
          y: e.y,
          vx: Math.cos(aa) * 140,
          vy: Math.sin(aa) * 140,
          k: 'earrow',
          life: 2,
          dmg: 1,
          // im Moorgrund sind die Pfeilspitzen in Sumpfgift getaucht
          poison: game.world.id === 'bog' ? 4 : 0,
        });
        sfx.bow();
      }
      break;
    }
    case 'golem': {
      if (e.st === 'walk') {
        move(e, Math.cos(ang) * e.sp * dt, Math.sin(ang) * e.sp * dt);
        if (e.tt <= 0) {
          e.st = 'wind';
          e.tt = 0.7;
          e.dir = ang;
        }
      } else if (e.st === 'wind') {
        if (e.tt <= 0) {
          e.st = 'charge';
          e.tt = 1.6;
        }
      } else if (e.st === 'charge') {
        const r = move(e, Math.cos(e.dir) * 170 * dt, Math.sin(e.dir) * 170 * dt);
        if (Math.random() < 0.5)
          burst(e.x, e.y + 10, e.t === 'automaton' ? '#e8e8f0' : '#8a7a5a', 1, 30, 0.4);
        if (r.hitX || r.hitY || e.tt <= 0) {
          // Moosgolem in der zweiten Hälfte: Er dreht an der Wand um und stürmt ein zweites Mal
          const again = e.t === 'golem' && e.p2 && !e.twice;
          e.twice = again ? 1 : 0;
          e.st = again ? 'wind' : 'stun';
          e.tt = again ? 0.6 : e.t === 'golem' ? 2.3 : 1.2;
          if (again) e.dir = ang;
          game.shake = 0.3;
          sfx.door();
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * 6.28;
            game.shots.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 90,
              vy: Math.sin(a) * 90,
              k: 'rock',
              life: 1.2,
              dmg: 1,
            });
          }
        }
      } else if (e.st === 'stun') {
        if (e.tt <= 0) {
          e.st = 'walk';
          // der Moosgolem fackelt nicht lange: Sein Sturmlauf ist der Kern des Kampfes
          e.tt = e.t === 'golem' ? 1.1 + Math.random() * 0.7 : 2 + Math.random();
        }
      }
      if ((e.t === 'golem' ? e.p2 : e.hp / e.hm <= 8) && !e.split) {
        e.split = 1;
        const m = e.t === 'automaton' ? 'rat' : 'slime';
        game.ents.push(mkEnemy(m, e.x - 20, e.y), mkEnemy(m, e.x + 20, e.y));
      }
      break;
    }
    case 'wyrm': {
      if (e.st === 'walk' || e.st === 'idle') {
        e.st = 'under';
        e.tt = 2;
      }
      if (e.st === 'under') {
        move(e, Math.cos(ang) * e.sp * dt, Math.sin(ang) * e.sp * dt);
        if (Math.random() < 0.6)
          game.parts.push({
            x: e.x + (Math.random() - 0.5) * 20,
            y: e.y + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 40,
            vy: -30,
            life: 0.4,
            ml: 0.4,
            col: '#e1bf80',
            sz: 2,
            gr: 120,
          });
        if (e.tt <= 0) {
          e.st = 'rise';
          e.tt = 0.7;
        }
      } else if (e.st === 'rise') {
        if (e.tt <= 0) {
          e.st = 'up';
          e.tt = 3; // genug für eine Bombe samt Zünder
          game.shake = 0.3;
          sfx.door();
          const n = e.hp / e.hm < 8 ? 12 : 8;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * 6.28;
            game.shots.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 100,
              vy: Math.sin(a) * 100,
              k: 'rock',
              life: 1.6,
              dmg: 1,
            });
          }
        }
      } else if (e.st === 'up') {
        // Solange die Schwachstelle offen liegt, kommt er nicht weg
        if (e.tt <= 0 && !(e.open > 0)) {
          e.st = 'under';
          e.tt = 1.8 + Math.random();
        }
      }
      break;
    }
    case 'hydra': {
      const ox = game.room.x * RW * TS + (RW * TS) / 2;
      e.x = ox + Math.sin(e.anim * 0.6) * 60;
      e.y = game.room.y * RH * TS + 3 * TS;
      e.cool -= dt;
      if (e.cool <= 0) {
        e.cool = e.hp / e.hm < 10 ? 0.9 : 1.3;
        e.shotN = (e.shotN || 0) + 1;
        // Glitch ruft ab und zu eine Drohne zu Hilfe
        if (e.t === 'glitch' && e.shotN % 6 === 0 && game.ents.length < 4) {
          game.ents.push(mkEnemy('drone', e.x, e.y + 20));
          burst(e.x, e.y + 20, '#ff40c0', 10, 60);
        }
        const head = [-14, 0, 14][e.shotN % 3];
        if (e.shotN % 4 === 0) {
          for (let i = -2; i <= 2; i++) {
            const a = ang + i * 0.28;
            game.shots.push({
              x: e.x + head,
              y: e.y,
              vx: Math.cos(a) * 95,
              vy: Math.sin(a) * 95,
              k: 'orb',
              life: 3,
              dmg: 1,
              col: e.t === 'kraken' ? '#a050c0' : e.t === 'glitch' ? '#ff40c0' : '#7fe0ff',
            });
          }
        } else {
          const a = Math.atan2(game.P.y - e.y, game.P.x - e.x - head);
          game.shots.push({
            x: e.x + head,
            y: e.y,
            vx: Math.cos(a) * 125,
            vy: Math.sin(a) * 125,
            k: 'orb',
            life: 3,
            dmg: 1,
            col: e.t === 'kraken' ? '#a050c0' : e.t === 'glitch' ? '#ff40c0' : '#7fe0ff',
          });
        }
        sfx.bow();
      }
      break;
    }
    case 'wisp': {
      e.cool -= dt;
      const a = ang + Math.sin(e.anim * 1.7) * 1.2;
      const want = dist > 70 ? 1 : dist < 45 ? -1 : 0.2;
      move(e, Math.cos(a) * e.sp * want * dt, Math.sin(a) * e.sp * want * dt);
      if (e.cool <= 0 && dist < 130) {
        e.cool = 2.4 + Math.random();
        game.shots.push({
          x: e.x,
          y: e.y,
          vx: Math.cos(ang) * 80,
          vy: Math.sin(ang) * 80,
          k: 'orb',
          life: 2.5,
          dmg: 1,
          col: '#7fe0d0',
        });
        sfx.bow();
      }
      break;
    }
    case 'warden': {
      // Gepanzerter Ritter: schwerer Ausfallschritt mit Schockwelle
      e.cool -= dt;
      if (e.st === 'wind') {
        if (e.tt <= 0) {
          e.st = 'lunge';
          e.tt = 0.34;
          e.dir = e.la;
        }
        break;
      }
      if (e.st === 'lunge') {
        const r = move(e, Math.cos(e.dir) * 150 * dt, Math.sin(e.dir) * 150 * dt);
        if (e.tt <= 0 || r.hitX || r.hitY) {
          e.st = 'idle';
          e.tt = 0.9;
          e.cool = e.boss ? 1.1 : 1.6;
          game.shake = 0.2;
          sfx.door();
          const n = e.boss ? 10 : 6;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * 6.28;
            game.shots.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 85,
              vy: Math.sin(a) * 85,
              k: 'rock',
              life: 1,
              dmg: 1,
            });
          }
          if (e.boss && e.hp < e.max / 2 && game.ents.length < 4) {
            const m = e.t === 'taurox' ? 'boar' : 'knight';
            game.ents.push(mkEnemy(m, e.x - 30, e.y), mkEnemy(m, e.x + 30, e.y));
            burst(e.x, e.y, '#ffb24a', 20, 80);
          }
        }
        break;
      }
      if (dist < 70 && e.cool <= 0) {
        e.st = 'wind';
        e.tt = 0.55;
        e.la = ang;
        break;
      }
      move(e, Math.cos(ang) * e.sp * dt, 0);
      move(e, 0, Math.sin(ang) * e.sp * dt);
      break;
    }
    case 'dimmer': {
      const rx = game.room.x * RW * TS,
        ry = game.room.y * RH * TS;
      e.cool -= dt;
      if (e.st === 'shield' || e.st === 'walk' || e.st === 'idle') {
        e.st = 'shield';
        if (e.tt <= 0) {
          burst(e.x, e.y, '#8a6aff', 16, 90);
          e.x = rx + (3 + Math.random() * 9) * TS;
          e.y = ry + (2.5 + Math.random() * 4) * TS;
          if (Math.hypot(e.x - game.P.x, e.y - game.P.y) < 50) {
            e.x = rx + RW * TS - e.x + rx;
          }
          e.tt = e.hp / e.hm < 13 ? 2 : 2.8;
          e.tele = (e.tele || 0) + 1;
          burst(e.x, e.y, '#8a6aff', 16, 90);
          const n = e.hp / e.hm < 13 ? 7 : 3;
          for (let i = 0; i < n; i++) {
            const a = ang + (i - (n - 1) / 2) * 0.32;
            game.shots.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 110,
              vy: Math.sin(a) * 110,
              k: 'orb',
              life: 3,
              dmg: 2,
              col: '#b06aff',
            });
          }
          if (e.hp / e.hm < 13 && e.tele % 2 === 0 && game.ents.length < 5) {
            game.ents.push(mkEnemy('bat', e.x - 16, e.y), mkEnemy('bat', e.x + 16, e.y));
          }
          if (game.S.items.bow && game.S.arrows < 2 && !game.pick.some((p) => p.k === 'arrow'))
            game.pick.push({
              k: 'arrow',
              x: rx + (2 + Math.random() * 11) * TS,
              y: ry + 8 * TS,
              t: 0,
            });
        }
      } else if (e.st === 'open') {
        if (e.tt <= 0) {
          e.st = 'shield';
          e.shield = 1;
          e.tt = 0.5;
        }
      }
      break;
    }
  }
}

// ---------------------------------------------------------------------------
// Bosse aus Kapitel 2: eigene Angriffsmuster
// ---------------------------------------------------------------------------

/**
 * Bodengefahr: erst eine Warnung (`warn` Sekunden, harmlos), dann kurz aktiv.
 * Arten: 'spike' (Eisdorn), 'icicle' (Eiszapfen), 'bolt' (Blitz).
 */
function hazard(x, y, k, warn, o = {}) {
  const rock = !!(game.boss && game.boss.t === 'mammoth');
  // das Dynamo-Ungetüm schleudert Blitze statt Eis
  if (game.boss && game.boss.t === 'dynamo') k = 'bolt';
  game.shots.push({
    x,
    y,
    vx: 0,
    vy: 0,
    k,
    warn,
    wmax: warn,
    life: 0.35,
    area: 10,
    dmg: 1,
    rock,
    ...o,
  });
}

/** Farben der Frost-Angriffe; das Mammut wirft stattdessen Steine und Staub. */
const ic = (e) => (e.t === 'mammoth' ? '#8a70c8' : e.t === 'dynamo' ? '#fff070' : '#bfe6ff');
const dust = (e) => (e.t === 'mammoth' ? '#a8a0b8' : e.t === 'dynamo' ? '#fff6c0' : '#d8f4ff');

/** Wird aufgerufen, wenn die Warnzeit einer Bodengefahr endet. */
export function strike(s) {
  const own = {
    tentacle: '#a050c0',
    arc: '#fff6a0',
    void: '#6a6478',
    flame: s.col,
    claim: '#c8a0ff',
    cannon: '#dff4ff',
  }[s.k];
  if (own) {
    const [w, h] = s.rect || [6, 6];
    for (let i = 0; i < 6; i++)
      burst(
        s.x + (Math.random() - 0.5) * 2 * w,
        s.y + (Math.random() - 0.5) * 2 * h,
        own,
        3,
        60,
        0.4,
      );
    game.shake = Math.max(game.shake || 0, 0.12);
    if (s.k !== 'void') sfx.door();
    return;
  }
  if (s.tick) return;
  if (s.k === 'bolt') {
    game.shake = Math.max(game.shake, 0.18);
    burst(s.x, s.y, '#fff6a0', 10, 90, 0.35);
    sfx.door();
  } else if (s.k === 'icicle') {
    burst(s.x, s.y, '#d8f4ff', 10, 70, 0.4);
    sfx.door();
  } else {
    burst(s.x, s.y, '#bfe6ff', 5, 50, 0.3);
  }
}

/** Ein Batzen Moorschleim fliegt im Bogen und hinterlässt eine Giftlache. */
function lob(e, tx, ty, dur = 0.9) {
  game.shots.push({
    x: e.x,
    y: e.y,
    sx: e.x,
    sy: e.y - 10,
    tx,
    ty,
    vx: 0,
    vy: 0,
    k: 'glob',
    lob: dur,
    t: 0,
    life: 9,
    dmg: 1,
  });
}

/** Ein zufälliger freier Punkt im Raum (mit Abstand zu den Wänden). */
function roomPoint(m = 1.6) {
  const rx = game.room.x * RW * TS,
    ry = game.room.y * RH * TS;
  return [
    rx + (m + Math.random() * (RW - 2 * m)) * TS,
    ry + (m + Math.random() * (RH - 2 * m)) * TS,
  ];
}

function ring(e, n, sp, col, k = 'orb', off = 0) {
  for (let i = 0; i < n; i++) {
    const a = off + (i / n) * 6.28;
    game.shots.push({
      x: e.x,
      y: e.y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      k,
      life: 2,
      dmg: 1,
      col,
    });
  }
}

/** Nächster Angriff aus einem Muster (Phase 2 ab halber Lebenskraft). */
function nextMove(e, p1, p2) {
  const pat = e.hp <= e.max / 2 ? p2 : p1;
  e.pi = ((e.pi ?? -1) + 1) % pat.length;
  return pat[e.pi];
}

const BOSS_AI = {
  /**
   * Frostkoloss: Eisspur (Dornenreihe auf den Helden zu), Eiszapfenhagel,
   * Sturmangriff gegen die Wand (danach benommen = Trefferfenster) und in
   * Phase 2 ein Wirbel, der Eissplitter spiralförmig verschießt.
   */
  frost(e, dt, { dist, ang }) {
    const p2 = e.hp <= e.max / 2;
    if (p2 && !e.rage) {
      e.rage = 1;
      // der Schattenbär löscht zum Auftakt der zweiten Hälfte das Licht
      if (e.t === 'mammoth') e.sgCd = 0.8;
      floatTxt(
        e.x,
        e.y - 26,
        e.t === 'mammoth'
          ? 'Der Bär brüllt!'
          : e.t === 'dynamo'
            ? 'Das Ungetüm knistert!'
            : 'Der Koloss tobt!',
        ic(e),
      );
      burst(e.x, e.y, dust(e), 24, 100);
    }
    switch (e.st) {
      case 'idle':
      case 'walk': {
        e.st = 'walk';
        move(e, Math.cos(ang) * e.sp * dt, Math.sin(ang) * e.sp * dt);
        if (e.tt <= 0) {
          e.mv = nextMove(e, ['slam', 'charge', 'hail'], ['spin', 'slam', 'hail', 'charge']);
          e.st = 'wind';
          e.tt = e.mv === 'charge' ? 0.7 : 0.55;
          e.dir = ang;
          e.la = ang;
        }
        break;
      }
      case 'wind': {
        if (e.tt > 0) break;
        if (e.mv === 'slam') {
          game.shake = 0.3;
          sfx.door();
          burst(e.x, e.y + 10, dust(e), 14, 80);
          const arms = p2 ? [-0.35, 0, 0.35] : [0];
          for (const da of arms)
            for (let i = 1; i <= 8; i++)
              hazard(
                e.x + Math.cos(e.la + da) * i * 15,
                e.y + Math.sin(e.la + da) * i * 15,
                'spike',
                0.25 + i * 0.08,
              );
          e.st = 'rest';
          e.tt = 1.1;
        } else if (e.mv === 'hail') {
          sfx.door();
          game.shake = 0.15;
          hazard(game.P.x, game.P.y, 'icicle', 0.95);
          const n = p2 ? 6 : 4;
          for (let i = 0; i < n; i++) {
            const [hx, hy] = roomPoint();
            hazard(hx, hy, 'icicle', 1.1 + Math.random() * 0.8);
          }
          e.st = 'rest';
          e.tt = 0.9;
        } else if (e.mv === 'charge') {
          e.st = 'charge';
          e.tt = 1.6;
        } else {
          e.st = 'spin';
          e.tt = 2.4;
          e.cool = 0;
        }
        break;
      }
      case 'charge': {
        const r = move(e, Math.cos(e.dir) * 180 * dt, Math.sin(e.dir) * 180 * dt);
        if (Math.random() < 0.5) burst(e.x, e.y + 10, dust(e), 1, 30, 0.4);
        if (r.hitX || r.hitY || e.tt <= 0) {
          e.st = 'stun';
          e.tt = r.hitX || r.hitY ? 2.8 : 1.4;
          game.shake = 0.35;
          sfx.door();
          ring(e, 8, 85, ic(e));
          for (let i = 0; i < 3; i++) {
            const [hx, hy] = roomPoint();
            hazard(hx, hy, 'icicle', 0.7 + i * 0.25);
          }
        }
        break;
      }
      case 'spin': {
        move(e, Math.cos(ang) * 28 * dt, Math.sin(ang) * 28 * dt);
        e.cool -= dt;
        if (e.cool <= 0) {
          e.cool = 0.13;
          e.sa = (e.sa || 0) + 0.5;
          for (const off of [0, Math.PI]) {
            const a = e.sa + off;
            game.shots.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 95,
              vy: Math.sin(a) * 95,
              k: 'orb',
              life: 2,
              dmg: 1,
              col: ic(e),
            });
          }
        }
        if (e.tt <= 0) {
          e.st = 'stun';
          e.tt = 1.3;
        }
        break;
      }
      case 'rest':
      case 'stun':
        if (e.tt <= 0) {
          e.st = 'walk';
          e.tt = (p2 ? 1.2 : 1.8) + Math.random() * 0.8;
        }
        break;
    }
  },

  /**
   * Moorhydra: taucht ab und an anderer Stelle wieder auf (mit Ring aus
   * Sumpfkugeln), spuckt gezielt und wirft Schleimbatzen, die Giftlachen
   * hinterlassen. Mit jedem verlorenen Kopf ruft sie Irrlichter.
   */
  bog(e, dt, { dist, ang }) {
    const heads = e.hp > (e.max * 2) / 3 ? 3 : e.hp > e.max / 3 ? 2 : 1;
    if (e.heads && heads < e.heads) {
      burst(e.x, e.y - 14, '#b0d070', 26, 110);
      sfx.secret();
      floatTxt(e.x, e.y - 30, 'Ein Kopf fällt!', '#d8f0a0');
      if (game.ents.length < 6)
        game.ents.push(mkEnemy('wisp', e.x - 30, e.y + 20), mkEnemy('wisp', e.x + 30, e.y + 20));
    }
    e.heads = heads;
    const rx = game.room.x * RW * TS,
      ry = game.room.y * RH * TS;
    switch (e.st) {
      case 'idle':
      case 'walk':
        e.st = 'up';
        e.tt = 4;
        e.cool = 0.8;
        break;
      case 'up': {
        e.cool -= dt;
        if (e.cool <= 0) {
          e.cool = (heads === 1 ? 0.95 : heads === 2 ? 1.2 : 1.45) + Math.random() * 0.3;
          e.shotN = (e.shotN || 0) + 1;
          const hx = [[-14, 0, 14], [-8, 8], [0]][3 - heads][e.shotN % heads];
          if (e.shotN % 3 === 0) {
            const n = 4 - heads + 1;
            lob(e, game.P.x, game.P.y);
            for (let i = 1; i < n; i++) {
              const a = Math.random() * 6.28,
                r = 22 + Math.random() * 20;
              lob(e, game.P.x + Math.cos(a) * r, game.P.y + Math.sin(a) * r, 0.8 + i * 0.15);
            }
          } else {
            const spread = heads === 1 ? [-0.25, 0, 0.25] : [0];
            for (const da of spread) {
              const a = Math.atan2(game.P.y - e.y + 12, game.P.x - e.x - hx) + da;
              game.shots.push({
                x: e.x + hx,
                y: e.y - 12,
                vx: Math.cos(a) * 120,
                vy: Math.sin(a) * 120,
                k: 'orb',
                life: 3,
                dmg: 1,
                col: '#b0e070',
              });
            }
          }
          sfx.bow();
        }
        if (e.tt <= 0) {
          e.st = 'sink';
          e.tt = 0.6;
        }
        break;
      }
      case 'sink':
        if (e.tt <= 0) {
          e.st = 'under';
          e.tt = 1.1;
          const spots = [
            [3.5, 3],
            [7.5, 3],
            [11.5, 3],
            [4.5, 6.5],
            [10.5, 6.5],
          ].map(([sx, sy]) => [rx + sx * TS, ry + sy * TS]);
          const far = spots.filter(
            ([sx, sy]) =>
              Math.hypot(sx - game.P.x, sy - game.P.y) > 60 && Math.hypot(sx - e.x, sy - e.y) > 20,
          );
          const pick = (far.length ? far : spots)[Math.floor(Math.random() * (far.length || 5))];
          e.x = pick[0];
          e.y = pick[1];
        }
        break;
      case 'under':
        if (Math.random() < 0.5)
          game.parts.push({
            x: e.x + (Math.random() - 0.5) * 24,
            y: e.y + (Math.random() - 0.5) * 8,
            vx: 0,
            vy: -20,
            life: 0.4,
            ml: 0.4,
            col: '#8ab050',
            sz: 2,
          });
        if (e.tt <= 0) {
          e.st = 'rise';
          e.tt = 0.5;
        }
        break;
      case 'rise':
        if (e.tt <= 0) {
          e.st = 'up';
          e.tt = 4.5 + heads * 0.5;
          e.cool = 0.9;
          game.shake = 0.2;
          sfx.door();
          ring(e, heads === 1 ? 14 : 10, 90, '#b0e070', 'orb', Math.random());
        }
        break;
    }
    void dist;
    void ang;
  },

  /**
   * Sturmwurm Vael: verschwindet in den Wolken, sein Schatten jagt den Helden,
   * dann stößt er herab. Ruft Blitze und bläst in Phase 2 mit Sturmböen.
   */
  storm(e, dt, { dist, ang }) {
    const p2 = e.hp <= e.max / 2;
    switch (e.st) {
      case 'idle':
      case 'walk':
        e.st = 'sky';
        e.tt = 2;
        break;
      case 'sky': {
        const sp = p2 ? e.sp * 1.2 : e.sp;
        if (dist > 2) move(e, Math.cos(ang) * sp * dt, Math.sin(ang) * sp * dt);
        if (e.tt <= 0) {
          e.st = 'strike';
          e.tt = 0.75;
        }
        break;
      }
      case 'strike':
        if (e.tt <= 0) {
          e.st = 'rise';
          e.tt = 0.25;
        }
        break;
      case 'rise':
        if (e.tt <= 0) {
          e.st = 'up';
          e.tt = p2 ? 3 : 3.2;
          e.cool = 0.8;
          game.shake = 0.35;
          sfx.door();
          ring(e, p2 ? 12 : 8, 100, '#fff6a0');
          e.mv = nextMove(e, ['storm', 'sky'], ['gust', 'storm', 'sky']);
        }
        break;
      case 'up': {
        if (e.mv === 'gust') {
          // Böe: drückt den Helden weg und schleudert Federn
          const a = Math.atan2(game.P.y - e.y, game.P.x - e.x);
          if (game.P.roll <= 0) move(game.P, Math.cos(a) * 60 * dt, Math.sin(a) * 60 * dt);
          if (Math.random() < 0.6)
            game.parts.push({
              x: e.x + (Math.random() - 0.5) * 30,
              y: e.y + (Math.random() - 0.5) * 30,
              vx: Math.cos(a) * 160,
              vy: Math.sin(a) * 160,
              life: 0.5,
              ml: 0.5,
              col: 'rgba(230,240,255,.8)',
              sz: 1.5,
            });
          e.cool -= dt;
          if (e.cool <= 0) {
            e.cool = 0.7;
            for (let i = -2; i <= 2; i++) {
              const fa = ang + i * 0.22;
              game.shots.push({
                x: e.x,
                y: e.y,
                vx: Math.cos(fa) * 105,
                vy: Math.sin(fa) * 105,
                k: 'orb',
                life: 2.5,
                dmg: 1,
                col: '#c8bcf4',
              });
            }
            sfx.bow();
          }
        }
        if (e.tt <= 0) {
          if (e.mv === 'storm') {
            e.st = 'storm';
            e.tt = p2 ? 3.2 : 2.6;
            const n = p2 ? 7 : 5;
            hazard(game.P.x, game.P.y, 'bolt', 1.1);
            for (let i = 1; i < n; i++) {
              const [hx, hy] = roomPoint();
              hazard(hx, hy, 'bolt', 0.8 + i * 0.22);
            }
            // zweiter Blitz folgt dem Helden
            hazard(game.P.x, game.P.y, 'bolt', 1.9, { follow: 1 });
          } else {
            e.st = 'sky';
            e.tt = 1.6 + Math.random() * 0.6;
          }
        }
        break;
      }
      case 'storm':
        if (e.tt <= 0) {
          e.st = 'sky';
          e.tt = 1.4;
        }
        break;
    }
  },
};

/**
 * Munition für die Schwachstelle (#83): Fehlen Pfeile oder Bomben, liegt alle 6 s Nachschub im Raum,
 * damit der Panzer nie unlösbar wird.
 */
function bossAmmo(e, dt) {
  const w = WEAK[e.t],
    S = game.S;
  if (!w) return;
  e.at = (e.at ?? 3) - dt;
  if (e.at > 0) return;
  e.at = 6;
  const need = [
    ['arrow', 'bow', 'arrows'],
    ['bomb', 'bombs', 'bombs'],
  ].find(([k, it, n]) => w.includes(k) && S.items[it] && S[n] < 3);
  if (!need || game.pick.some((p) => p.k === need[0])) return;
  const [x, y] = roomPoint(2.5);
  game.pick.push({ k: need[0], x, y, t: 0 });
  burst(x, y, '#ffd76a', 8, 40);
}

/**
 * Hilfe im Bosskampf: Wer wenig Leben hat, findet ab und zu ein Herz im Raum
 * (auf „Entspannt“ lässt zudem jeder dritte Treffer am Boss eins fallen, siehe combat.js).
 */
function bossHelp(e, dt) {
  bossAmmo(e, dt);
  // #82: seltener und erst bei wenig Leben; auf „Heldenhaft“ gar nicht
  const h = diff().heart;
  if (h < 1) return;
  e.ht = (e.ht ?? 10) - dt;
  if (e.ht > 0) return;
  e.ht = h > 1 ? 10 : 20;
  if (game.S.hp > game.S.max * (h > 1 ? 0.5 : 0.3) || game.pick.some((p) => p.k === 'heart'))
    return;
  const [x, y] = roomPoint(2.5);
  game.pick.push({ k: 'heart', x, y, t: 0 });
  burst(x, y, '#ff8a9a', 10, 50);
}
