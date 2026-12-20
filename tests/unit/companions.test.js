import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, sanitizeSave } from '../../src/core/save.js';
import { game } from '../../src/core/state.js';
import {
  BOND_AT,
  COMP_IDS,
  SPECIAL_AT,
  addBond,
  ally,
  bondLevel,
  compDamage,
  compEquip,
  compStats,
  compUnequip,
  joinCompanion,
  leaveCompanion,
  petDoggo,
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

test('Nur Doggo läuft mit; Gefährten der Geschichte werden vermerkt (#33)', () => {
  const S = fresh();
  assert.deepEqual(COMP_IDS, ['doggo']);
  assert.ok(joinCompanion('doggo'));
  assert.equal(joinCompanion('doggo'), false, 'nicht doppelt');
  assert.equal(joinCompanion('nobody'), false);
  assert.equal(S.comp.act, 'doggo', 'Doggo läuft sofort mit');
  assert.ok(joinCompanion('talia'));
  assert.ok(ally('talia') && !S.comp.have.talia, 'Talia läuft nicht mit');
  assert.equal(setActive('talia'), false);
  assert.ok(setActive(''));
  assert.ok(setActive('doggo'));
  const before = compStats('doggo').max;
  assert.ok(setHeart('doggo'));
  assert.ok(compStats('doggo').max > before, 'Gefährte des Herzens ist stärker');
  assert.ok(leaveCompanion('talia'));
  assert.ok(!ally('talia') && S.flags.gone_talia);
  assert.equal(joinCompanion('talia'), false, 'wer geht, kommt nicht zurück');
});

test('Bindung: Stufen, Herz zählt mehr, Kraulen und Streicheln', () => {
  const S = fresh();
  joinCompanion('doggo');
  assert.equal(bondLevel(0), 0);
  assert.equal(bondLevel(BOND_AT[SPECIAL_AT]), SPECIAL_AT);
  assert.ok(addBond('doggo', BOND_AT[1]), 'neue Stufe wird gemeldet');
  setHeart('doggo');
  const b0 = S.comp.have.doggo.bond;
  addBond('doggo', 10);
  assert.equal(S.comp.have.doggo.bond, b0 + 15);
  // Kraulen gibt einmal Bindung, dann erst wieder nach zwei Minuten
  S.time = 500;
  const b = S.comp.have.doggo.bond;
  assert.ok(talkLine('doggo').line.length > 0);
  const b2 = S.comp.have.doggo.bond;
  assert.ok(b2 > b);
  talkLine('doggo');
  assert.equal(S.comp.have.doggo.bond, b2);
  // Streicheln: alle 30 Sekunden ein wenig
  petDoggo();
  const b3 = S.comp.have.doggo.bond;
  assert.ok(b3 > b2);
  S.time = 510;
  petDoggo();
  assert.equal(S.comp.have.doggo.bond, b3);
  S.time = 540;
  petDoggo();
  assert.ok(S.comp.have.doggo.bond > b3);
  addBond('doggo', 99999);
  assert.equal(bondLevel(S.comp.have.doggo.bond), 5);
});

test('Doggo trägt Halsband und Weste aus dem Rucksack', () => {
  const S = fresh();
  joinCompanion('doggo');
  const vest = { u: 11, s: 'body', b: 'Weste', n: 'Weste', lv: 5, r: 1, m: { life: 20 } };
  const ring = { u: 12, s: 'ring', b: 'Ring', n: 'Ring', lv: 5, r: 1, m: { vit: 2 } };
  addToBag(vest);
  addToBag(ring);
  const base = compStats('doggo');
  assert.equal(compEquip('doggo', 'trinket', 11), false, 'Weste ist kein Halsband');
  assert.equal(compEquip('doggo', 'weapon', 11), false, 'kein Waffenplatz');
  assert.ok(compEquip('doggo', 'body', 11));
  assert.ok(compEquip('doggo', 'trinket', 12), 'Ringe gehen ans Halsband');
  assert.equal(S.inv.length, 0);
  assert.equal(compStats('doggo').max, base.max + 20 + 6);
  assert.ok(compUnequip('doggo', 'body'));
  assert.equal(S.inv[0].u, 11);
});

test('Begleiter nehmen Schaden nach Gebietsstufe und Abwehr', () => {
  fresh();
  assert.ok(compDamage(2, 0, 10) > compDamage(2, 0, 1));
  assert.ok(compDamage(2, 40, 10) < compDamage(2, 0, 10));
  assert.ok(compDamage(1, 999, 1) >= 1);
});

test('Spielstand v8 → v9: Fenn wird Doggo, die anderen werden Weggefährten', () => {
  const s = newSave();
  s.v = 8;
  const it = (u, slot) => ({ u, s: slot, b: 'X', n: 'X', lv: 1, r: 1, m: {} });
  s.comp = {
    have: {
      fenn: { bond: 50, eq: { weapon: it(1, 'weapon'), body: it(2, 'body'), trinket: null } },
      maren: { bond: 10, eq: { weapon: it(3, 'weapon'), body: null, trinket: it(4, 'ring') } },
    },
    act: 'maren',
    heart: 'fenn',
  };
  s.inv = [];
  const out = sanitizeSave(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(Object.keys(out.comp.have), ['doggo']);
  assert.equal(out.comp.have.doggo.bond, 50);
  assert.equal(out.comp.have.doggo.eq.body.u, 2);
  assert.equal(out.comp.act, 'doggo');
  assert.equal(out.comp.heart, 'doggo');
  assert.ok(out.flags.ally_maren);
  assert.deepEqual(out.inv.map((x) => x.u).sort(), [1, 3, 4], 'Ausrüstung zurück im Rucksack');
});

test('Spielstand: Begleiter werden geprüft', () => {
  const s = newSave();
  const ring = { u: 7, s: 'ring', b: 'R', n: 'R', lv: 1, r: 1, m: { str: 1 } };
  s.comp = {
    have: {
      doggo: {
        bond: 1e9,
        eq: { body: { u: 3, s: 'ring', b: 'R', n: 'R', lv: 1, r: 1, m: {} }, trinket: ring },
      },
      evil: { bond: 5 },
    },
    act: 'evil',
    heart: 'doggo',
  };
  s.inv = [ring];
  const out = sanitizeSave(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(Object.keys(out.comp.have), ['doggo']);
  assert.equal(out.comp.have.doggo.bond, BOND_AT[5]);
  assert.equal(out.comp.have.doggo.eq.body, null, 'Ring ist keine Weste');
  assert.equal(out.comp.have.doggo.eq.trinket, null, 'Nummer schon im Rucksack');
  assert.equal(out.comp.act, '');
  assert.equal(out.comp.heart, 'doggo');
});

test('Doggo-Pflege: unterwegs sinkt es, im Dorf erholt er sich, Füttern hilft (#68)', async () => {
  const { careState, careTick, feedComp } = await import('../../src/game/companions.js');
  const S = fresh();
  joinCompanion('doggo');
  const c = S.comp.have.doggo;
  assert.equal(careState('doggo', S), 'happy', 'startet satt und froh');
  careTick(60 * 30, S);
  assert.equal(c.food, 0, 'nach 30 Minuten mit Lio hungrig');
  assert.equal(careState('doggo', S), 'sad');
  const n = S.comp.treats;
  assert.equal(feedComp('doggo', S), '');
  assert.equal(S.comp.treats, n - 1);
  assert.equal(c.food, 40);
  setActive('', S);
  careTick(60 * 5, S);
  assert.ok(c.food >= 99 && c.mood >= 99, 'im Dorf wieder voll');
  S.comp.treats = 0;
  c.food = 10;
  assert.match(feedComp('doggo', S), /Keine Leckerli/);
});

test('Doggo-Pflege: alte Spielstände bekommen volle Werte, Unsinn wird begrenzt (#68)', () => {
  const S = fresh();
  joinCompanion('doggo');
  const old = JSON.parse(JSON.stringify(S));
  delete old.comp.have.doggo.food;
  delete old.comp.have.doggo.mood;
  delete old.comp.treats;
  const a = sanitizeSave(old);
  assert.equal(a.comp.have.doggo.food, 80);
  assert.equal(a.comp.have.doggo.mood, 80);
  assert.equal(a.comp.treats, 3);
  old.comp.have.doggo.food = 9999;
  old.comp.treats = -5;
  const b = sanitizeSave(old);
  assert.equal(b.comp.have.doggo.food, 100);
  assert.equal(b.comp.treats, 0);
});
