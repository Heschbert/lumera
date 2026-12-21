import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { game } from '../../src/core/state.js';
import { newSave } from '../../src/core/save.js';
import { digSpots, digUp, digsFound } from '../../src/game/dig.js';
import { EPOCHS } from '../../src/world/epochs.js';
import { SOLID } from '../../src/world/tiles.js';

test('Spürhund (#92): feste, frei zugängliche Grabstellen, 26 insgesamt, je einmal auszugraben', () => {
  let total = 0;
  for (const id of Object.keys(EPOCHS)) {
    const w = EPOCHS[id].gen();
    const a = digSpots(w).map((s) => s.id),
      b = digSpots({ ...EPOCHS[id].gen(), digs: null }).map((s) => s.id);
    assert.deepEqual(a, b, id + ': nicht fest');
    for (const s of digSpots(w)) {
      const x = Math.floor(s.x),
        y = Math.floor(s.y);
      for (const o of [0, 1, -1, w.w, -w.w]) assert.ok(!SOLID.has(w.t[y * w.w + x + o]), s.id);
    }
    total += digSpots(w).length;
  }
  assert.equal(total, 26);
  game.S = newSave();
  game.world = { id: 'stone' };
  const s = { id: 'dig:stone:1', i: 1, x: 5, y: 5 };
  const sp = game.S.sparks;
  digUp(s);
  digUp(s);
  assert.ok(game.S.sparks > sp, 'kein Fund');
  assert.equal(digsFound(game.S), 1);
});
