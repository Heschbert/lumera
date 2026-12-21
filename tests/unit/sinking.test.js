import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave } from '../../src/core/save.js';
import { CREW, SINK_T, genDeck } from '../../src/game/sinking.js';
import { applyEpochState, npcShown } from '../../src/world/epochs.js';
import { genSea } from '../../src/world/sea.js';
import { BU, PLK, WA } from '../../src/world/tiles.js';

test('Zu spät (#111): vom Start führt ein Weg zu allen dreien und zum Bug', () => {
  const w = genDeck(),
    seen = new Set(),
    todo = [[Math.floor(w.start.x), Math.floor(w.start.y)]];
  while (todo.length) {
    const [x, y] = todo.pop(),
      i = y * w.w + x;
    if (seen.has(i) || ![PLK, BU].includes(w.t[i])) continue;
    seen.add(i);
    todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  for (const c of CREW)
    assert.ok(seen.has(Math.floor(c.y) * w.w + Math.floor(c.x)), c.name + ' ist erreichbar');
  assert.ok(seen.has(9 * w.w + 44), 'Bug ist erreichbar');
  assert.ok(SINK_T.easy > SINK_T.normal && SINK_T.normal > SINK_T.hard);
});

test('Das Flaggschiff sinkt nur im neuen Ablauf; am Kai stehen nur Gerettete', () => {
  const alt = genSea(),
    S = newSave();
  S.done.nebel = true;
  applyEpochState(alt, S);
  assert.ok(
    alt.lm.some((l) => l.k === 'flagship'),
    'alter Spielstand behält das Schiff',
  );
  S.flags.sea_lost = S.flags.sea_s_henk = 1;
  const w = genSea();
  applyEpochState(w, S);
  const l = w.lm.find((m) => m.k === 'sunken');
  assert.ok(l);
  assert.equal(w.t[l.y * w.w + l.x], WA);
  for (const c of CREW) {
    const n = w.npcs.find((m) => m.after === 'sea_s_' + c.id);
    assert.ok(n, c.name);
    assert.equal(npcShown(n, S), c.id === 'henk');
  }
});
