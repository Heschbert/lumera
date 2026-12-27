/** Text und Bild passen zusammen (#138–#140): Wer spricht oder beschrieben wird, steht auch da. */
import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { guestSpot } from '../../src/game/guests.js';
import { walkable } from '../../src/world/path.js';
import { genStone } from '../../src/world/stone.js';
import { genCity } from '../../src/world/city.js';
import { RIDDLES } from '../../src/world/riddlebook.js';

test('Ankunft in der Steinzeit: Ula steht über Lio, Brick mit Abstand (#140)', () => {
  const w = genStone(),
    far = (id) => {
      const n = w.npcs.find((m) => m.id === id);
      return Math.hypot(n.x - w.vortex.x - 0.5, n.y - w.vortex.y - 0.5);
    };
  assert.ok(far('ula0') < 2, 'Ula: ' + far('ula0'));
  assert.ok(far('brick') > 5 && far('brick') < 9, 'Brick: ' + far('brick'));
});

test('Gäste im Gespräch: freier Platz neben Lio, nie auf jemand anderem', () => {
  const w = genCity(),
    x = w.vortex.x + 0.5,
    y = w.vortex.y + 0.5,
    a = guestSpot(w, x, y);
  assert.ok(a && walkable(w, Math.floor(a.x), Math.floor(a.y)));
  assert.ok(Math.hypot(a.x - x, a.y - y) < 2);
  const b = guestSpot(w, x, y, [a]);
  assert.ok(b && Math.hypot(a.x - b.x, a.y - b.y) >= 1);
});

test('Jedes Denkrätsel erklärt seine Regel in höchstens drei Absätzen', () => {
  for (const [id, r] of Object.entries(RIDDLES)) {
    assert.ok(r.rule?.length >= 2 && r.rule.length <= 3, id);
    for (const t of r.rule) assert.ok(t.length < 130, `${id}: ${t}`);
  }
});
