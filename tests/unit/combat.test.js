import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { game } from '../../src/core/state.js';
import { newSave } from '../../src/core/save.js';
import { floatTxt, hitEnemy, hurtPlayer } from '../../src/entities/combat.js';
import {
  OPEN_T,
  SHUT_T,
  WEAK,
  armored,
  bossBite,
  bossBuff,
  bossTick,
} from '../../src/entities/bosscore.js';
import { BOSS_SUB, BOSS_TIER, ED, mkEnemy } from '../../src/entities/enemies.js';
import { genDungeonFull } from '../../src/game/rooms.js';

/** Frischer Kampfzustand: Lio mitten in einem leeren Dungeon. */
function arena() {
  game.S = newSave();
  game.P = { x: 100, y: 100, inv: 0, roll: 0, atk: 0 };
  game.state = 'play';
  game.world = { id: 'moss', ow: false, safe: null };
  game.parts = [];
  game.pick = [];
  game.ents = [];
  game.hs = 0;
  game.shake = 0;
  game.tm = 0;
}

test('Treffer auf Lio: Leben sinkt, danach kurz unverwundbar, Rolle weicht aus', () => {
  arena();
  const hp0 = game.S.hp;
  hurtPlayer(2, 90, 100);
  const hp1 = game.S.hp;
  assert.ok(hp1 < hp0, 'kein Schaden');
  assert.ok(game.P.inv > 0, 'keine Schonzeit');
  hurtPlayer(2, 90, 100);
  assert.equal(game.S.hp, hp1, 'Treffer in der Schonzeit');
  game.P.inv = 0;
  game.P.roll = 0.2;
  hurtPlayer(2, 90, 100);
  assert.equal(game.S.hp, hp1, 'Treffer trotz Rolle');
});

test('Gift: ein giftiger Treffer hinterlässt Gift, ein abgewehrter nicht', () => {
  arena();
  hurtPlayer(2, 90, 100, 5);
  assert.equal(game.P.poison, 5);
  arena();
  hurtPlayer(0, 90, 100, 5);
  assert.ok(!(game.P.poison > 0), 'Gift ohne Schaden');
});

test('Gegnertabelle: sinnvolle Werte, jeder Boss hat Untertitel und Bedeutung 1–3', () => {
  for (const [t, d] of Object.entries(ED)) {
    assert.ok(d.hp > 0 && d.r > 0 && d.sp >= 0, `${t}: Werte`);
    if (!d.boss) continue;
    assert.ok(BOSS_SUB[t], `${t}: Untertitel fehlt`);
    assert.ok([undefined, 1, 2, 3].includes(BOSS_TIER[t]), `${t}: Bedeutung`);
  }
});

test('Bosse: größer und zäher als ihr Grundwert, je wichtiger desto zäher (#73)', () => {
  arena();
  for (const [t, d] of Object.entries(ED)) {
    if (!d.boss) continue;
    const e = mkEnemy(t, 100, 60);
    assert.ok(e.max > d.hp, `${t}: nicht zäher`);
    assert.ok(e.scale > (d.scale || 1) && e.r > d.r, `${t}: nicht größer`);
  }
  const hp = (tier) => {
    const e = { hp: 10, r: 10 };
    bossBuff(e, tier);
    return e.max;
  };
  assert.ok(hp(1) < hp(2) && hp(2) < hp(3), 'Bedeutung wirkt nicht');
});

test('Boss: ab halbem Leben zweite Phase, dann härter; bei 0 besiegt und gezählt', () => {
  arena();
  // im Bossraum des Moostempels
  game.world = genDungeonFull('moss');
  const k = Object.keys(game.world.def.rooms).find((r) => game.world.def.rooms[r].boss);
  const [rx, ry] = k.split(',').map(Number);
  game.room = { x: rx, y: ry, k, def: game.world.def.rooms[k] };
  const boss = game.world.def.rooms[k].boss;
  const e = mkEnemy(boss, 100, 60);
  game.ents.push(e);
  const dmg0 = e.dmg || 2;
  while (!e.p2 && e.hp > 0) {
    e.inv = 0;
    hitEnemy(e, 0.5, 100, 100, 'sword');
  }
  assert.ok(e.p2 && e.hp > 0, 'keine zweite Phase');
  bossTick(e, 0.016);
  assert.ok(e.rage && e.dmg > dmg0, 'Zorn macht nicht härter');
  const kills = game.S.kills || 0;
  for (let i = 0; i < 500 && e.hp > 0; i++) {
    e.inv = 0;
    hitEnemy(e, 1, 100, 100, 'sword');
  }
  assert.ok(e.hp <= 0, 'Boss stirbt nicht');
  assert.equal(game.S.kills, kills + 1, 'Sieg nicht gezählt');
  assert.ok(game.S.beat[boss] >= 1, 'für die Arena nicht gemerkt');
});

test('Gegner: in der Schonzeit kein zweiter Treffer', () => {
  arena();
  const e = mkEnemy('knight', 120, 100);
  hitEnemy(e, 1, 100, 100, 'sword');
  const hp = e.hp;
  hitEnemy(e, 1, 100, 100, 'sword');
  assert.equal(e.hp, hp);
});

test('Standfestigkeit (#82): Ausholen hält leichten Schlägen stand, Rückstoß nicht im Dauertakt', () => {
  arena();
  const e = mkEnemy('knight', 120, 100);
  e.st = 'wind';
  e.tt = 0.4;
  hitEnemy(e, 0.1, 100, 100, 'sword');
  assert.equal(e.st, 'wind', 'leichter Schlag bricht das Ausholen ab');
  assert.ok(!(e.kt > 0), 'beim Ausholen zurückgestoßen');
  e.inv = 0;
  hitEnemy(e, 0.1, 100, 100, 'sword', 1.6);
  assert.equal(e.st, 'idle', 'Kombo-Ende unterbricht nicht');
  // zweiter leichter Rückstoß kurz danach bleibt aus
  e.st = 'walk';
  e.kt = 0;
  e.inv = 0;
  game.tm = 0.3;
  hitEnemy(e, 0.1, 100, 100, 'sword');
  assert.ok(!(e.kt > 0), 'Rückstoß im Dauertakt');
  game.tm = 1.5;
  e.inv = 0;
  hitEnemy(e, 0.1, 100, 100, 'sword');
  assert.ok(e.kt > 0, 'nach der Pause wieder Rückstoß');
});

test('Boss-Herzen (#82): nur auf „Entspannt“ lässt jeder dritte Treffer ein Herz fallen', async () => {
  const { settings } = await import('../../src/core/settings.js');
  for (const [diffId, want] of [
    ['normal', 0],
    ['easy', 1],
  ]) {
    arena();
    settings.diff = diffId;
    game.S.hp = 1;
    const e = mkEnemy('golem', 120, 100);
    for (let i = 0; i < 3; i++) {
      e.inv = 0;
      hitEnemy(e, 0.01, 100, 100, 'sword');
    }
    assert.equal(game.pick.filter((p) => p.k === 'heart').length, want, diffId);
  }
  settings.diff = 'normal';
});

test('Schwachstellen (#83): Panzer hält die Klinge ab, das Werkzeug öffnet ihn auf Zeit', () => {
  arena();
  for (const t of Object.keys(WEAK)) assert.ok(ED[t] && ED[t].boss, 'kein Boss: ' + t);
  const e = mkEnemy('golem', 120, 100);
  assert.ok(armored(e));
  let hp = e.hp;
  hitEnemy(e, 1, 100, 100, 'sword');
  const armoredHit = hp - e.hp;
  e.inv = 0;
  hp = e.hp;
  hitEnemy(e, 1, 100, 100, 'bomb');
  assert.ok(!armored(e) && e.stun > 0, 'Bombe öffnet nicht');
  e.inv = 0;
  hp = e.hp;
  hitEnemy(e, 1, 100, 100, 'sword');
  assert.ok(hp - e.hp > armoredHit * 3, 'offen trifft die Klinge nicht voll');
  // Fenster läuft ab, danach hält der Panzer eine Weile auch der Bombe stand
  for (let t = 0; t < OPEN_T + 0.1; t += 0.05) bossTick(e, 0.05);
  assert.ok(armored(e) && e.shut > 0, 'Panzer schließt nicht');
  e.inv = 0;
  hitEnemy(e, 1, 100, 100, 'bomb');
  assert.ok(armored(e), 'sofort wieder offen (Dauer-Taumel)');
  for (let t = 0; t < SHUT_T + 0.1; t += 0.05) bossTick(e, 0.05);
  e.inv = 0;
  hitEnemy(e, 1, 100, 100, 'bomb');
  assert.ok(!armored(e), 'nach der Pause öffnet die Bombe wieder');
});

test('Talente mit sichtbarer Wirkung (#93): Sog zieht heran, Kettenlicht springt über', async () => {
  const { spinAttack } = await import('../../src/entities/player.js');
  const { castSkill } = await import('../../src/game/skills.js');
  arena();
  game.S.talents = { pull: 1 };
  const e = mkEnemy('slime', 150, 100);
  game.ents.push(e);
  spinAttack();
  assert.ok(e.kx < 0 && e.kt > 0, 'Sog zieht nicht heran');
  arena();
  game.S.talents = { bolt: 1, chain: 1 };
  game.S.skill = 'bolt';
  game.S.lp = 50;
  const a = mkEnemy('slime', 110, 100),
    b = mkEnemy('slime', 170, 100);
  game.ents.push(a, b);
  const hp = b.hp;
  castSkill('bolt');
  assert.ok(b.hp < hp, 'Kettenlicht springt nicht über');
});

test('Meldungen am selben Ort warten aufeinander, Schadenszahlen nicht', () => {
  arena();
  game.floats = [];
  floatTxt(100, 80, '+1395 EP', '#fff');
  floatTxt(104, 76, 'Stufe 10!', '#fff');
  floatTxt(100, 80, '53!', '#fff');
  floatTxt(100, 80, 'Schnelle Rolle!', '#fff');
  floatTxt(300, 80, 'Heiltrank', '#fff');
  const w = game.floats.map((f) => +f.wait.toFixed(1));
  assert.deepEqual(w, [0, 0.6, 0, 1.2, 0]);
});

test('Nach einem Sturz am selben Endgegner wird es etwas leichter, bei anderen nicht', () => {
  arena();
  game.fell = null;
  const a = mkEnemy('golem', 120, 100);
  game.fell = { t: 'golem', n: 2 };
  const b = mkEnemy('golem', 120, 100);
  assert.ok(b.max < a.max && b.max > a.max * 0.8);
  assert.equal(bossBite(b), 0.75);
  assert.equal(bossBite(mkEnemy('mammoth', 120, 100)), 1);
  game.fell.n = 99;
  assert.equal(bossBite(b), 0.5);
  game.fell = null;
});
