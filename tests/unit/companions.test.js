import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, sanitizeSave } from '../../src/core/save.js';
import { game } from '../../src/core/state.js';
import {
  BOND_AT,
  COMP_IDS,
  SPECIAL_AT,
  addBond,
  bondLevel,
  compDamage,
  compEquip,
  compStats,
  compUnequip,
  joinCompanion,
  setActive,
  setHeart,
  talkLine,
} from '../../src/game/companions.js';
import { addToBag } from '../../src/game/loot.js';

const fresh = () => {
  game.S = newSave();
  game.P = null;
  game.comp = null;
  return game.S;
};

test('Begleiter aufnehmen, wählen und Gefährte des Herzens', () => {
  const S = fresh();
  assert.equal(COMP_IDS.length, 7);
  assert.ok(joinCompanion('fenn'));
  assert.equal(joinCompanion('fenn'), false, 'nicht doppelt');
  assert.equal(joinCompanion('nobody'), false);
  assert.equal(S.comp.act, 'fenn', 'erster Begleiter läuft sofort mit');
  joinCompanion('talia');
  assert.equal(S.comp.act, 'fenn');
  assert.ok(setActive('talia'));
  assert.equal(S.comp.act, 'talia');
  assert.equal(setActive('kira'), false, 'nur wer dabei ist');
  const before = compStats('fenn').max;
  assert.ok(setHeart('fenn'));
  assert.ok(compStats('fenn').max > before, 'Gefährte des Herzens ist stärker');
});

test('Bindung: Stufen, Herz zählt mehr, Obergrenze', () => {
  const S = fresh();
  joinCompanion('fenn');
  joinCompanion('kira');
  assert.equal(bondLevel(0), 0);
  assert.equal(bondLevel(BOND_AT[SPECIAL_AT]), SPECIAL_AT);
  assert.ok(addBond('fenn', BOND_AT[1]), 'neue Stufe wird gemeldet');
  setHeart('kira');
  addBond('kira', 10);
  assert.equal(S.comp.have.kira.bond, 15);
  addBond('fenn', 99999);
  assert.equal(bondLevel(S.comp.have.fenn.bond), 5);
  // Reden gibt einmal Bindung, dann erst wieder nach zwei Minuten
  S.time = 500;
  const b = S.comp.have.kira.bond;
  assert.ok(talkLine('kira').line.length > 0);
  const b2 = S.comp.have.kira.bond;
  assert.ok(b2 > b);
  talkLine('kira');
  assert.equal(S.comp.have.kira.bond, b2);
  S.time = 700;
  talkLine('kira');
  assert.ok(S.comp.have.kira.bond > b2);
});

test('Begleiter-Ausrüstung kommt aus dem Rucksack und geht zurück', () => {
  const S = fresh();
  joinCompanion('talia');
  const w = {
    u: 11,
    s: 'weapon',
    b: 'Gladius',
    n: 'Gladius',
    lv: 5,
    r: 1,
    m: { dmg: 40, life: 20 },
  };
  const ring = { u: 12, s: 'ring', b: 'Ring', n: 'Ring', lv: 5, r: 1, m: { vit: 2 } };
  addToBag(w);
  addToBag(ring);
  const base = compStats('talia');
  assert.equal(compEquip('talia', 'body', 11), false, 'Waffe passt nicht auf Rüstung');
  assert.ok(compEquip('talia', 'weapon', 11));
  assert.ok(compEquip('talia', 'trinket', 12), 'Ringe sind Schmuck');
  assert.equal(S.inv.length, 0);
  const st = compStats('talia');
  assert.ok(st.dmg > base.dmg && st.max === base.max + 20 + 6);
  assert.ok(compUnequip('talia', 'weapon'));
  assert.equal(S.inv[0].u, 11);
});

test('Begleiter nehmen Schaden nach Gebietsstufe und Abwehr', () => {
  fresh();
  assert.ok(compDamage(2, 0, 10) > compDamage(2, 0, 1));
  assert.ok(compDamage(2, 40, 10) < compDamage(2, 0, 10));
  assert.ok(compDamage(1, 999, 1) >= 1);
});

test('Spielstand: Begleiter werden geprüft', () => {
  const s = newSave();
  s.comp = {
    have: {
      fenn: { bond: 1e9, eq: { weapon: { u: 3, s: 'ring', b: 'R', n: 'R', lv: 1, r: 1, m: {} } } },
      evil: { bond: 5 },
      kira: 'Unsinn',
    },
    act: 'evil',
    heart: 'fenn',
  };
  s.inv = [{ u: 7, s: 'ring', b: 'R', n: 'R', lv: 1, r: 1, m: { str: 1 } }];
  s.comp.have.fenn.eq.trinket = { u: 7, s: 'ring', b: 'R', n: 'R', lv: 1, r: 1, m: { str: 1 } };
  const out = sanitizeSave(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(Object.keys(out.comp.have), ['fenn']);
  assert.equal(out.comp.have.fenn.bond, BOND_AT[5]);
  assert.equal(out.comp.have.fenn.eq.weapon, null, 'Ring ist keine Waffe');
  assert.equal(out.comp.have.fenn.eq.trinket, null, 'Nummer schon im Rucksack');
  assert.equal(out.comp.act, '');
  assert.equal(out.comp.heart, 'fenn');
});
