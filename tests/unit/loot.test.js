import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, sanitizeSave } from '../../src/core/save.js';
import { game } from '../../src/core/state.js';
import {
  KINDS,
  MODS,
  gear,
  lootText,
  rollItem,
  rollRarity,
  salvageValue,
  takeLoot,
  undoSwap,
} from '../../src/game/loot.js';
import { defense, maxLife, refreshStats } from '../../src/game/progress.js';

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

test('Funde (#100): besser wird angelegt, schwächer wird zu Funken, Zurücktauschen', () => {
  game.S = newSave();
  const S = game.S;
  const base = maxLife(S);
  const armor = { u: 3, s: 'body', b: 'Wams', n: 'Wams', lv: 5, r: 0, m: { def: 9, life: 10 } };
  let r = takeLoot(armor);
  assert.ok(r.put && !r.old && S.eq.body === armor, 'leerer Platz: anlegen');
  refreshStats(S);
  assert.equal(S.max, base + 10);
  assert.equal(defense(), 9);
  const worse = { ...armor, u: 4, m: { def: 3 } };
  const sp = S.sparks;
  r = takeLoot(worse);
  assert.ok(!r.put && S.eq.body === armor, 'schwächer: nicht anlegen');
  assert.equal(S.sparks, sp + salvageValue(worse).sparks);
  const better = { ...armor, u: 5, m: { def: 30 } };
  r = takeLoot(better);
  assert.ok(r.put && r.old === armor && S.eq.body === better);
  assert.equal(S.sparks, sp + salvageValue(worse).sparks + salvageValue(armor).sparks);
  assert.match(lootText(r), /angelegt/);
  // Zurücktauschen: altes Teil zurück, Funken verrechnet
  assert.ok(undoSwap(S));
  assert.equal(S.eq.body, armor);
  assert.equal(S.sparks, sp + salvageValue(worse).sparks + salvageValue(better).sparks);
  assert.equal(undoSwap(S), false, 'nur einmal');
  // Obergrenzen
  S.eq.ring = { u: 9, s: 'ring', b: 'R', n: 'R', lv: 1, r: 2, m: { spd: 90 } };
  assert.equal(gear(S).spd, MODS.spd.cap);
});

test('Spielstand: Ausrüstung wird geprüft', () => {
  const s = newSave();
  const ok = { u: 5, s: 'ring', b: 'Ring', n: 'Ring', lv: 4, r: 1, m: { crit: 4, life: 6 } };
  s.eq.ring = ok;
  s.eq.weapon = { ...ok, u: 6 }; // falsche Art für den Platz
  s.eq.body = { u: 7, s: 'body', b: 'R', n: 'R', lv: 3, r: 9, m: {} }; // Seltenheit ungültig
  s.eq.amulet = { u: 8, s: 'amulet', b: 'R', n: 'R', lv: 3, r: 1, m: { evil: 9999, life: 1e9 } };
  const out = sanitizeSave(JSON.parse(JSON.stringify(s)));
  assert.equal(out.eq.ring.u, 5);
  assert.equal(out.eq.weapon, null);
  assert.equal(out.eq.body, null);
  assert.deepEqual(out.eq.amulet.m, {}, 'unbekannt und unsinnig groß fallen weg');
});
