import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { game } from '../../src/core/state.js';
import { newSave } from '../../src/core/save.js';
import { hitEnemy, hurtPlayer } from '../../src/entities/combat.js';
import { bossBuff, bossTick } from '../../src/entities/bosscore.js';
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
  assert.ok(e.rage && e.dmg === dmg0 + 1, 'Zorn macht nicht härter');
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
