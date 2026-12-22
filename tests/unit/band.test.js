import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, sanitizeSave } from '../../src/core/save.js';
import { DUN } from '../../src/world/dungeons.js';
import { beltDir, jet } from '../../src/world/band.js';
import { allDoors, entries } from './helpers/plates.js';
import { solveBand } from './helpers/band.js';

/** Züge der kürzesten Lösung je Raum. */
const WANT = { '1,2': 1, '0,1': 4, '2,1': 4, '2,2': 5 };
for (const [k, r] of Object.entries(DUN.mine.rooms).filter(([, q]) => q.pz === 'band'))
  test(`Bandrätsel mine ${k} ist lösbar und nicht schon gelöst`, () => {
    const s = solveBand(r.m, allDoors('mine', k), entries('mine', k)[0] || [6, 0]);
    assert.ok(s, 'keine Lösung');
    assert.equal(s.steps, WANT[k], s.path.join(' · '));
  });

test('Bänder: ein Rad kehrt nur seine Farbe um', () => {
  assert.equal(beltDir('2', {}), 'l');
  assert.equal(beltDir('2', { r: true }), 'r');
  assert.equal(beltDir('7', { r: true }), 'u');
  assert.equal(beltDir('>', { r: true, b: true }), 'r');
  assert.equal(beltDir('.', {}), null);
});

test('Dampf: drei Felder weit, hält am Hindernis und im Schacht', () => {
  const what = (x) => (x === 2 ? 'lore' : x > 8 ? 'wall' : 'open'),
    never = () => false;
  assert.deepEqual(
    jet(0, 0, 1, 0, what, () => true, never),
    { x: 2, y: 0, tx: 5, ty: 0 },
  );
  assert.deepEqual(
    jet(0, 0, 1, 0, what, (x) => x < 4, never),
    { x: 2, y: 0, tx: 3, ty: 0 },
  );
  assert.deepEqual(
    jet(
      0,
      0,
      1,
      0,
      what,
      () => true,
      (x) => x === 4,
    ),
    { x: 2, y: 0, tx: 4, ty: 0 },
  );
  assert.equal(
    jet(-3, 0, 1, 0, what, () => true, never),
    null,
    'zu weit weg',
  );
});

test('Alter Spielstand: Zeche beginnt frisch, Lichtsplitter und Lebenskraut bleiben geholt', () => {
  const old = newSave();
  Object.assign(old, {
    v: 13,
    tiles: { mine: { 5: 13 }, plant: { 7: 13 } },
    opened: { 'mine:1,2:pz': 1, 'mine:0,1': 1, 'mine:0,0': 1, 'plant:1,0': 1 },
    cleared: { 'mine:1,1': 1, 'plant:0,2': 1 },
  });
  const s = sanitizeSave(JSON.parse(JSON.stringify(old)));
  assert.ok(!s.tiles.mine && s.tiles.plant, 'das Kraftwerk bleibt, wie es war');
  assert.deepEqual(Object.keys(s.opened).sort(), ['mine:0,0', 'mine:2,2:pz', 'plant:1,0']);
  assert.deepEqual(Object.keys(s.cleared), ['plant:0,2']);
});
