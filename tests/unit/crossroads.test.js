import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { game } from '../../src/core/state.js';
import { newSave } from '../../src/core/save.js';
import { CROSS, addCrossNpcs, archiveLines, crossNpc } from '../../src/game/crossroads.js';
import { EPOCHS } from '../../src/world/epochs.js';
import { SOLID } from '../../src/world/tiles.js';

test('Wegkreuzungen (#87): jede Figur steht in ihrer Epoche auf einem freien Feld', () => {
  for (const id of Object.keys(CROSS)) {
    const w = EPOCHS[id].gen();
    const before = w.npcs.length;
    addCrossNpcs(w);
    addCrossNpcs(w); // doppelt aufgerufen: keine Doppelten
    assert.equal(w.npcs.length, before + CROSS[id].length, id);
    for (const d of CROSS[id]) {
      const n = crossNpc(w, d.id);
      const t = w.t[Math.floor(n.y) * w.w + Math.floor(n.x)];
      assert.ok(!SOLID.has(t), `${d.id} steht in einer Mauer`);
      const other = w.npcs.find((o) => o !== n && Math.hypot(o.x - n.x, o.y - n.y) < 1);
      assert.ok(!other, `${d.id} steht auf ${other && other.id}`);
    }
  }
});

test('Archivarin: jede Entscheidung hinterlässt eine Spur, ohne Entscheidungen keine', () => {
  game.S = newSave();
  assert.deepEqual(archiveLines(game.S), []);
  Object.assign(game.S.story.ch, {
    x_seed: 0,
    x_deser: 1,
    x_garn: 1,
    x_streik: 0,
    x_patent: 1,
    x_mia: 0,
  });
  assert.equal(archiveLines(game.S).length, 6);
});
