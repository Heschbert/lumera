/** Kampf: Treffer, Schaden, Rückstoß, Tod, Explosionen und Partikel-Effekte. */
import { moment } from '../render/fx.js';
import { diff } from '../core/settings.js';
import { arenaKill, armsDefeat } from '../game/arms.js';
import { areaLevel, damageTaken, gainXp, power, stat, xpFor } from '../game/progress.js';
import { gear, rollItem } from '../game/loot.js';
import { sfx } from '../audio/audio.js';
import { die } from '../game/death.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { bossDefeated, doorFx } from '../game/rooms.js';
import { setTile } from '../render/chunks.js';
import { fireAt } from '../game/tools.js';
import { compKill } from './companion.js';
import { WEAK, armored, bossArmor, bossBite } from './bosscore.js';
import { hitGift, riseGift, tideGift, wardGift } from '../game/gifts.js';
import { ghostHit } from '../game/stranger.js';
import { BO, BU, CR, DRY, FO, TOU } from '../world/tiles.js';

export function burst(x, y, col, n = 10, sp = 60, life = 0.5, sz = 2, gr = 0) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28,
      s = sp * (0.3 + Math.random() * 0.7);
    game.parts.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: life * (0.6 + Math.random() * 0.6),
      ml: life,
      col,
      sz: sz * (0.6 + Math.random() * 0.7),
      gr,
    });
  }
}

/** So lange wartet eine Meldung auf die vorige am selben Ort, höchstens `FLOAT_MAX` Sekunden. */
const FLOAT_GAP = 0.6,
  FLOAT_MAX = 2.4;

/**
 * Schwebender Text. Zahlen erscheinen sofort; Meldungen mit Wörtern warten, bis die vorige am selben Ort
 * nach oben gezogen ist, sonst lägen nach einem Boss Erfahrung, Stufe und Beute unlesbar übereinander.
 */
export function floatTxt(x, y, t, c) {
  let wait = 0;
  if (/\p{L}{2}/u.test(t))
    for (const f of game.floats)
      if (f.word && Math.abs(f.x - x) < 70 && Math.abs(f.y0 - y) < 26)
        wait = Math.max(wait, (f.wait || 0) + FLOAT_GAP - (1 - Math.max(0, f.life)));
  game.floats.push({
    x,
    y,
    y0: y,
    t,
    c,
    life: 1,
    word: /\p{L}{2}/u.test(t),
    wait: Math.min(FLOAT_MAX, wait),
  });
}

/** Gegner, deren Biss oder Stich vergiftet (#52): Sekunden Gift. */
export const POISON = { scorp: 5, rat: 4, moorhydra: 6 };

/**
 * @param {number} [poison] Sekunden Gift, die der Treffer hinterlässt
 */
export function hurtPlayer(dmg, fx, fy, poison = 0) {
  if (game.P.inv > 0 || game.P.roll > 0 || game.state !== 'play') return;
  if (dmg > 0 && wardGift()) return;
  game.P.atk = 0;
  game.P.spin = 0;
  game.P.charge = 0;
  game.P.queue = false;
  const boss = game.ents.find((e) => e.hp > 0 && !e.arena && (e.boss || e.t === 'morrhan'));
  const taken = damageTaken(dmg * (boss ? bossBite(boss, boss.soft) : 1), undefined, !!boss);
  game.S.hp -= taken;
  game.P.inv = 1.1;
  // Bildschirmrand blitzt rot, stärker je größer der Treffer
  if (taken > 0) game.hurtFx = Math.min(1, 0.45 + (3 * taken) / game.S.max);
  if (taken > 0 && poison > 0) {
    if (!(game.P.poison > 0)) floatTxt(game.P.x, game.P.y - 22, 'Vergiftet!', '#9cff6a');
    game.P.poison = Math.max(game.P.poison || 0, poison);
  }
  if (taken > 0) tideGift();
  if (taken === 0) floatTxt(game.P.x, game.P.y - 14, 'Abgewehrt!', '#bfe6ff');
  const a = Math.atan2(game.P.y - fy, game.P.x - fx);
  game.P.kx = Math.cos(a) * 170;
  game.P.ky = Math.sin(a) * 170;
  game.P.kt = 0.15;
  sfx.hurt(taken / game.S.max);
  game.shake = 0.25;
  burst(game.P.x, game.P.y, '#ff6a6a', 8, 70);
  if (game.S.hp <= 0) {
    game.S.hp = 0;
    if (armsDefeat() || riseGift()) return;
    die();
  }
}

/** Mindestabstand zwischen zwei Rückstößen eines Gegners in Sekunden (#82). */
export const POISE_CD = 0.9;

export function hitEnemy(e, dmg, fx, fy, src, kb = 1) {
  if (e.inv > 0 || e.hp <= 0) return;
  if (e.hide) return;
  if (e.ghost) return ghostHit(e);
  if (e.ward?.(e, src, fx, fy)) return;
  if (e.ai === 'dimmer' && e.shield > 0) {
    if (src === 'arrow') {
      e.shield = 0;
      e.st = 'open';
      e.tt = 3.5;
      sfx.secret();
      burst(e.x, e.y, '#bfefff', 20, 90);
      floatTxt(e.x, e.y - 20, 'Schild gebrochen!', '#bfefff');
    } else {
      e.sh = (e.sh || 0) + 1;
      e.inv = 0.25;
      sfx.door();
      burst(e.x, e.y, '#8a6aff', 6, 50);
      if (e.sh >= 4) {
        e.sh = 0;
        e.shield = 0;
        e.st = 'open';
        e.tt = 3;
        floatTxt(e.x, e.y - 20, 'Schild gebrochen!', '#bfefff');
      }
    }
    return;
  }
  // Begleiter bringen ihren Schaden fertig mit; Lios Werte gelten nur für Lio.
  const own = src !== 'comp';
  if (own) dmg *= power(src);
  const g = gear();
  const crit = own && Math.random() < (g.crit + stat.crit()) / 100;
  if (crit) dmg *= 2;
  const armor = armored(e) && !WEAK[e.t].includes(src);
  dmg = bossArmor(e, src, dmg) * (e.soak ?? 1);
  e.hp -= dmg;
  e.lastSrc = src;
  if (own && g.ls && game.S.hp < game.S.max)
    game.S.hp = Math.min(game.S.max, game.S.hp + Math.max(1, Math.round((dmg * 10 * g.ls) / 100)));
  e.inv = e.boss ? 0.3 : 0.2;
  const a = Math.atan2(e.y - fy, e.x - fx);
  // Standfestigkeit (#82): Wer ausholt, lässt sich nur von starken Schlägen (Kombo-Ende,
  // Rundumschlag) unterbrechen, und Rückstoß wirkt höchstens alle POISE_CD Sekunden.
  // Sonst hielt Draufhauen jeden Gegner im Dauer-Taumel, und Ausweichen lohnte nie.
  const busy = e.st === 'wind' || e.st === 'lunge';
  // `firm` (Varga): lässt sich von der Klinge nicht aus dem Tritt bringen
  if (!e.boss && !e.firm && (kb > 1 || (!busy && game.tm - (e.kbAt ?? -9) >= POISE_CD))) {
    e.kbAt = game.tm;
    e.kx = Math.cos(a) * 200 * kb;
    e.ky = Math.sin(a) * 200 * kb;
    e.kt = 0.14 + kb * 0.04;
    if (busy) {
      e.st = 'idle';
      e.tt = 0.6;
    }
  }
  e.fl = 0.14;
  e.sq = 1;
  sfx.hit({ kb, crit, boss: e.boss, armor });
  game.hs = Math.max(game.hs, kb > 1 ? 0.085 : 0.055);
  game.parts.push({
    x: ((e.x + fx) / 2) * 0.4 + e.x * 0.6,
    y: ((e.y + fy) / 2) * 0.4 + e.y * 0.6 - 3,
    vx: 0,
    vy: 0,
    life: 0.2,
    ml: 0.2,
    col: 'spark',
    sz: 10 + kb * 3,
    a: a,
  });
  burst(e.x, e.y, '#fff3c4', 8, 110, 0.35, 2);
  floatTxt(
    e.x + (Math.random() - 0.5) * 6,
    e.y - e.r - 4,
    String(Math.max(1, Math.round(dmg * 10))) + (crit ? '!' : ''),
    crit ? '#ff7a3a' : !own ? '#9ad0ff' : kb > 1 ? '#ffb24a' : '#fff',
  );
  game.shake = Math.max(game.shake, e.boss ? 0.14 : 0.08 * kb);
  // Herzen aus dem Boss nur auf „Entspannt“ (#82); sonst heilte jeder dritte Treffer.
  if (e.boss && e.hp > 0 && ++e.hits % 3 === 0 && diff().heart > 1 && game.S.hp < game.S.max)
    game.pick.push({
      k: 'heart',
      x: e.x + (game.P.x - e.x) * 0.5,
      y: e.y + (game.P.y - e.y) * 0.5,
      t: 0,
    });
  if (e.boss) {
    game.bossHitAt = game.tm;
    // Phasenwechsel bei halber Lebenskraft sichtbar machen (#31)
    if (!e.p2 && e.hp > 0 && e.hp <= e.max / 2) {
      e.p2 = 1;
      moment('phase', e.x, e.y);
      sfx.rage();
      floatTxt(e.x, e.y - e.r - 16, 'Zorn erwacht!', '#ff6a5a');
    }
  }
  if (own) hitGift(e, src, crit);
  if (e.hp <= 0) killEnemy(e);
}

function killEnemy(e) {
  if (e.arena) return arenaKill(e);
  if (e.fake) {
    // Kopie von Glitch: zerplatzt in Pixel, keine Beute
    e.dead = 0.3;
    burst(e.x, e.y, '#ff40c0', 24, 130, 0.6, 3);
    return;
  }
  game.S.kills = (game.S.kills || 0) + 1;
  // Für die Arena merken, welche Gegnerart Lio schon bezwungen hat (und wo am stärksten)
  const B = (game.S.beat ||= {});
  B[e.t] = Math.max(B[e.t] || 0, areaLevel());
  if (e.t === 'warden') game.S.flags.wardenDown = 1;
  rewardXp(e);
  compKill(e.lastSrc === 'comp');
  if (!e.boss) sfx.enemyDie();
  game.hs = Math.max(game.hs, 0.1);
  game.flash = 0.12;
  if (!e.boss) {
    e.dead = 0.3;
  }
  burst(
    e.x,
    e.y,
    e.boss ? '#ffd77a' : '#d8d0ff',
    e.boss ? 40 : 14,
    e.boss ? 140 : 80,
    0.7,
    e.boss ? 3 : 2,
  );
  dropLoot(e);
  if (e.boss) {
    game.fell = null;
    bossDefeated(e);
    return;
  }
  // Sammler-Segen (Glückskind) verschiebt den Wurf Richtung Beute
  const r = Math.random() * (1 - stat.dropBonus());
  if (r < 0.28) game.pick.push({ k: 'spark', v: 1, x: e.x, y: e.y, t: 0 });
  else if (r < 0.36) game.pick.push({ k: 'spark', v: 5, x: e.x, y: e.y, t: 0 });
  else if (r < 0.36 + 0.16 * diff().heart && game.S.hp < game.S.max)
    game.pick.push({ k: 'heart', x: e.x, y: e.y, t: 0 });
  else if (r < 0.6 && game.S.items.bombs) game.pick.push({ k: 'bomb', x: e.x, y: e.y, t: 0 });
  else if (r < 0.7 && game.S.items.bow) game.pick.push({ k: 'arrow', x: e.x, y: e.y, t: 0 });
  if (game.boss && game.boss.ai === 'dimmer' && game.S.arrows < 3 && game.S.items.bow)
    game.pick.push({ k: 'arrow', x: e.x, y: e.y, t: 0 });
}

/**
 * Beute: Normale Gegner lassen manchmal Ausrüstung oder einen Heiltrank fallen,
 * Bosse immer zwei Teile, eines davon mindestens selten.
 */
function dropLoot(e) {
  const luck = gear().luck / 100;
  const lv = areaLevel();
  const at = (i) => ({ x: e.x + (i - 0.5) * 18, y: e.y + 6 });
  if (e.boss) {
    [rollItem(lv, { min: 2, boost: 0.3 + luck }), rollItem(lv, { min: 1, boost: luck })].forEach(
      (it, i) => game.pick.push({ k: 'loot', it, ...at(i), t: 0 }),
    );
    game.pick.push({ k: 'potion', x: e.x, y: e.y - 10, t: 0 });
    return;
  }
  const r = Math.random();
  if (r < 0.09 * (1 + luck) * (1 + stat.dropBonus()))
    game.pick.push({ k: 'loot', it: rollItem(lv, { boost: luck * 0.3 }), x: e.x, y: e.y, t: 0 });
  else if (r > 0.94) game.pick.push({ k: 'potion', x: e.x, y: e.y, t: 0 });
}

/** Erfahrung für einen besiegten Gegner; bei einem Stufenaufstieg gibt es eine Feier. */
function rewardXp(e) {
  const xp = Math.round(xpFor(e.base || 1, e.boss) * diff().xp);
  floatTxt(e.x, e.y - e.r - 14, `+${xp} EP`, '#9ad8ff');
  const ups = gainXp(xp);
  if (!ups) return;
  sfx.secret();
  game.flash = 0.3;
  burst(game.P.x, game.P.y, '#ffe680', 30, 120, 0.8, 3);
  floatTxt(game.P.x, game.P.y - 26, `Stufe ${game.S.lv}!`, '#ffe680');
  game.lvUpAt = game.tm;
  moment('level');
}

export function explode(b) {
  sfx.bomb();
  game.shake = 0.35;
  burst(b.x, b.y, '#ffb24a', 26, 140, 0.6, 3);
  burst(b.x, b.y, '#666', 16, 60, 0.9, 4);
  for (let i = 0; i < 8; i++)
    game.parts.push({
      x: b.x,
      y: b.y,
      vx: 0,
      vy: 0,
      life: 0.35,
      ml: 0.35,
      col: 'ring',
      sz: stat.bombR(),
    });
  const tx = Math.floor(b.x / TS),
    ty = Math.floor(b.y / TS);
  for (let y = ty - 1; y <= ty + 1; y++)
    for (let x = tx - 1; x <= tx + 1; x++) {
      if (x < 0 || y < 0 || x >= game.world.w || y >= game.world.h) continue;
      if (Math.hypot((x + 0.5) * TS - b.x, (y + 0.5) * TS - b.y) > TS * 1.6) continue;
      const t = game.world.t[y * game.world.w + x];
      if (t === BO) {
        setTile(game.world, x, y, game.world.g[y * game.world.w + x], true);
        sfx.secret();
      }
      if (t === BU) setTile(game.world, x, y, game.world.g[y * game.world.w + x]);
      if (t === DRY || t === TOU) fireAt(x, y);
      if (t === CR) {
        const d =
          game.world.doors &&
          game.world.doors.find((d) => d.tiles.some(([a, c]) => a === x && c === y));
        (d ? d.tiles : [[x, y]]).forEach(([a, c]) => setTile(game.world, a, c, FO, true));
        doorFx(d ? d.tiles : [[x, y]]);
        sfx.secret();
      }
    }
  for (const e of game.ents) {
    if (Math.hypot(e.x - b.x, e.y - b.y) < stat.bombR() + e.r)
      hitEnemy(e, e.boss ? 3 : 4, b.x, b.y, 'bomb');
  }
  if (Math.hypot(game.P.x - b.x, game.P.y - b.y) < 24) hurtPlayer(2, b.x, b.y);
}
