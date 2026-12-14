import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, sanitizeSave } from '../../src/core/save.js';
import { game } from '../../src/core/state.js';
import {
  BAG_SIZE,
  KINDS,
  MODS,
  addToBag,
  equip,
  gear,
  rollItem,
  rollRarity,
  salvage,
  unequip,
} from '../../src/game/loot.js';
import { attrOf, defense, maxLife, refreshStats } from '../../src/game/progress.js';

/** Fester Zufall für wiederholbare Würfe. */
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

test('Seltenheit: Häufigkeiten und Untergrenze', () => {
  const rnd = seeded(7);
  const n = [0, 0, 0, 0, 0];
  for (let i = 0; i < 20000; i++) n[rollRarity(rnd)]++;
  assert.ok(n[0] > n[1] && n[1] > n[2] && n[2] > n[4], n.join());
  assert.equal(n[3], 0, 'Set-Teile werden noch nicht gewürfelt');
  for (let i = 0; i < 200; i++) assert.ok(rollRarity(rnd, 0, 2) >= 2);
});

test('Gegenstände: jede Art, gültige Werte, wachsen mit der Stufe', () => {
  const rnd = seeded(3);
  for (const kind of KINDS)
    for (const r of [0, 1, 2]) {
      const it = rollItem(10, { rnd, kind, r });
      assert.equal(it.s, kind);
      assert.equal(it.r, r);
      assert.ok(it.n.length > 0);
      for (const [k, v] of Object.entries(it.m)) {
        assert.ok(MODS[k], k);
        assert.ok(Number.isInteger(v) && v > 0, `${k}=${v}`);
      }
    }
  const low = rollItem(1, { rnd: seeded(5), kind: 'weapon', r: 0 }).m.dmg;
  const high = rollItem(30, { rnd: seeded(5), kind: 'weapon', r: 0 }).m.dmg;
  assert.ok(high > low, `${low} < ${high}`);
  const u = rollItem(12, { rnd, r: 4 });
  assert.equal(u.r, 4);
  assert.ok(Object.keys(u.m).length >= 2);
});

test('Anlegen, Ablegen, Zerlegen und Werte', () => {
  game.S = newSave();
  const S = game.S;
  const base = maxLife(S);
  const ring = { u: 1, s: 'ring', b: 'Ring', n: 'Ring', lv: 5, r: 1, m: { vit: 5, life: 10 } };
  const ring2 = { ...ring, u: 2, m: { str: 3 } };
  const armor = { u: 3, s: 'body', b: 'Wams', n: 'Wams', lv: 5, r: 0, m: { def: 9 } };
  for (const it of [ring, ring2, armor]) assert.ok(addToBag(it));
  assert.ok(equip(1) && equip(2) && equip(3));
  assert.equal(S.eq.ring1.u, 1);
  assert.equal(S.eq.ring2.u, 2);
  assert.equal(S.inv.length, 0);
  refreshStats(S);
  assert.equal(S.max, base + 5 * 4 + 10);
  assert.equal(attrOf('str'), 13);
  assert.equal(defense(), 9);
  // Ein drittes Teil gleicher Art tauscht und legt das alte in den Rucksack.
  const better = { ...armor, u: 4, m: { def: 20 } };
  addToBag(better);
  equip(4);
  assert.equal(S.eq.body.u, 4);
  assert.deepEqual(
    S.inv.map((x) => x.u),
    [3],
  );
  assert.ok(unequip('ring2'));
  assert.equal(S.eq.ring2, null);
  const sp = S.sparks;
  const v = salvage(3);
  assert.ok(v.sparks > 0 && S.sparks === sp + v.sparks);
  assert.equal(
    S.inv.some((x) => x.u === 3),
    false,
  );
  // Obergrenzen
  S.eq.feet = { u: 9, s: 'feet', b: 'S', n: 'S', lv: 1, r: 2, m: { spd: 90 } };
  assert.equal(gear(S).spd, MODS.spd.cap);
});

test('Rucksack: voll ist voll', () => {
  game.S = newSave();
  for (let i = 0; i < BAG_SIZE; i++) assert.ok(addToBag(rollItem(3)));
  assert.equal(addToBag(rollItem(3)), false);
  assert.equal(game.S.inv.length, BAG_SIZE);
  assert.equal(new Set(game.S.inv.map((x) => x.u)).size, BAG_SIZE, 'Nummern eindeutig');
});

test('Spielstand: Ausrüstung wird geprüft', () => {
  const s = newSave();
  const ok = { u: 5, s: 'head', b: 'Kappe', n: 'Kappe', lv: 4, r: 1, m: { def: 4, life: 6 } };
  s.eq.head = ok;
  s.eq.feet = { ...ok, u: 6 }; // falsche Art für den Platz
  s.inv = [
    { ...ok, u: 5 }, // doppelt
    { u: 7, s: 'ring', b: 'R', n: 'R', lv: 3, r: 9, m: {} }, // Seltenheit ungültig
    { u: 8, s: 'ring', b: 'R', n: 'R', lv: 3, r: 1, m: { evil: 9999, str: 1e9 } },
    'Unsinn',
  ];
  const out = sanitizeSave(JSON.parse(JSON.stringify(s)));
  assert.equal(out.eq.head.u, 5);
  assert.equal(out.eq.feet, null);
  assert.ok(!out.inv.some((x) => x.u === 5));
  for (const it of out.inv) {
    assert.ok(it.r >= 0 && it.r <= 4);
    assert.equal(it.m.evil, undefined);
    for (const v of Object.values(it.m)) assert.ok(v < 1e6);
  }
  assert.ok(out.inv.length <= BAG_SIZE);
});
