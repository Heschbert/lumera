import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, sanitizeSave } from '../../src/core/save.js';
import { game } from '../../src/core/state.js';
import { hurtPlayer } from '../../src/entities/combat.js';
import { RISE_CD, WARD_CD, giftTick, rollGift, swingGift } from '../../src/game/gifts.js';
import { giveGlutklinge, takeLoot } from '../../src/game/loot.js';
import { chooseBlessing } from '../../src/game/progress.js';

const fresh = () => {
  game.S = newSave();
  game.world = { id: 'moss' };
  game.over = null;
  game.state = 'play';
  game.P = { x: 100, y: 100, ang: 0, inv: 0, roll: 0 };
  Object.assign(game, {
    ents: [],
    shots: [],
    parts: [],
    floats: [],
    pick: [],
    dustA: [],
    riseAt: 0,
  });
  game.S.hp = game.S.max;
};
const foe = (x, o) => ({ t: 'slime', x, y: 100, r: 6, hp: 50, max: 50, ...o });

test('Schutzlicht fängt einen Treffer ab und lädt dann nach', () => {
  fresh();
  chooseBlessing('nebel', 0);
  hurtPlayer(1, 90, 100);
  assert.equal(game.S.hp, game.S.max);
  game.P.inv = 0;
  for (let i = 0; i < 20 && game.S.hp === game.S.max; i++)
    ((game.P.inv = 0), hurtPlayer(3, 90, 100));
  assert.ok(game.S.hp < game.S.max, 'der nächste Treffer sitzt');
  giftTick(WARD_CD + 0.1);
  game.P.inv = 0;
  const hp = game.S.hp;
  hurtPlayer(1, 90, 100);
  assert.equal(game.S.hp, hp);
});

test('Zweites Licht: richtet einmal auf, erst nach vier Minuten wieder', () => {
  fresh();
  chooseBlessing('lens', 0);
  game.S.hp = 1;
  for (let i = 0; i < 20 && !game.riseAt; i++) ((game.P.inv = 0), hurtPlayer(3, 90, 100));
  assert.ok(game.S.hp > 1);
  assert.equal(game.riseAt, game.S.time + RISE_CD);
});

test('Klingen und Staubwolke entstehen nur mit dem passenden Segen', () => {
  fresh();
  swingGift(0);
  swingGift(1);
  rollGift();
  assert.equal(game.shots.length + game.dustA.length, 0);
  chooseBlessing('dune', 0);
  chooseBlessing('tv', 1);
  swingGift(0);
  assert.equal(game.shots.length, 1);
  swingGift(1);
  assert.equal(game.shots.length, 5);
  chooseBlessing('dune', 1);
  rollGift();
  game.ents = [foe(105), foe(300)];
  giftTick(0.02);
  assert.ok(game.ents[0].stun > 0 && !game.ents[1].stun);
});

test('Alter Spielstand (#115, #117): Adlerauge wandert, die Glutklinge kommt ins Regal', () => {
  const S = newSave();
  S.v = 11;
  S.items.sword = true;
  S.done = { moss: true, dune: true, tide: true };
  S.bless = { moss: 0, dune: 1 };
  const it = { u: 1, s: 'weapon', b: 'Gladius', n: 'Gladius', lv: 12, r: 0, m: { dmg: 20 } };
  S.eq.weapon = it;
  const out = sanitizeSave(JSON.parse(JSON.stringify(S)));
  assert.deepEqual(out.bless, { moss: 0, tide: 1 });
  assert.equal(out.eq.weapon.n, 'Gladius');
  assert.equal(out.relics.Glutklinge.n, 'Glutklinge');
  assert.notEqual(out.relics.Glutklinge.u, 1);
  const again = sanitizeSave(JSON.parse(JSON.stringify(out)));
  assert.deepEqual(again.relics, out.relics, 'nur einmal');
});

test('Neue Reise: Die Glutklinge ist angelegt und geht bei einem besseren Fund nicht verloren', () => {
  fresh();
  giveGlutklinge();
  assert.equal(game.S.eq.weapon.n, 'Glutklinge');
  takeLoot({ u: 77, s: 'weapon', b: 'Gladius', n: 'Gladius', lv: 12, r: 0, m: { dmg: 90 } });
  assert.equal(game.S.eq.weapon.n, 'Gladius');
  assert.ok(game.S.relics.Glutklinge);
});
