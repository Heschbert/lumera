import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newSave } from '../../src/core/save.js';
import { repairKeys } from '../../src/game/repair.js';
import { DUN, genDungeon } from '../../src/world/dungeons.js';
import { FO } from '../../src/world/tiles.js';

test('frische Dungeons: genug Schlüssel für jede Tür, nichts wird nachgereicht', () => {
  for (const id of Object.keys(DUN)) {
    const fix = repairKeys(genDungeon(id), newSave());
    assert.deepEqual(fix, { keys: 0, bkey: false }, id);
  }
});

test('Frostfeste: Schlüsseltruhen leer, Flügeltür zu → ein Schlüssel nachgereicht', () => {
  const w = genDungeon('frost');
  const S = newSave();
  for (const c of w.chests) if (c.it === 'key') S.opened[c.id] = 1;
  // erste Schlüsseltür ist schon offen
  const first = w.doors.find((d) => d.ty === 'l');
  for (const [x, y] of first.tiles) w.t[y * w.w + x] = FO;
  const fix = repairKeys(w, S);
  assert.equal(fix.keys, 1);
  assert.equal(S.keys.frost, 1);
  assert.deepEqual(repairKeys(w, S), { keys: 0, bkey: false }, 'nur einmal');
});

test('Großschlüssel-Truhe geöffnet, aber kein großer Schlüssel → nachgereicht', () => {
  const w = genDungeon('bog');
  const S = newSave();
  for (const c of w.chests) if (c.it === 'bkey') S.opened[c.id] = 1;
  assert.equal(repairKeys(w, S).bkey, true);
  assert.equal(S.bkeys.bog, 1);
});

test('Ruinenhalle: Flügeltür zuerst geöffnet, Haupttür zu, kein Schlüssel erreichbar → einer nachgereicht', () => {
  const w = genDungeon('ruin');
  const S = newSave();
  for (const c of w.chests) if (c.it === 'key' && !c.id.endsWith(':0,0')) S.opened[c.id] = 1;
  const wing = w.doors.find((d) => d.ty === 'l' && d.a === '2,1');
  for (const [x, y] of wing.tiles) w.t[y * w.w + x] = FO;
  assert.equal(repairKeys(w, S).keys, 1);
  assert.equal(S.keys.ruin, 1);
});
