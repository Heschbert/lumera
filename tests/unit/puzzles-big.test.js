import test from 'node:test';
import assert from 'node:assert/strict';
import { plateRooms, plateSolvable } from './helpers/plates.js';

// Schieberätsel mit vier Blöcken: eigene Datei, damit die lange Suche parallel zu den übrigen Tests läuft.
// Ab fünf Blöcken wird die Suche zu groß (bisher gibt es keinen solchen Raum).
test('kein Schieberätsel mit mehr als vier Blöcken', () => {
  assert.deepEqual(
    plateRooms()
      .filter((p) => p.blocks > 4)
      .map((p) => `${p.id} ${p.k}`),
    [],
  );
});
for (const room of plateRooms().filter((p) => p.blocks === 4))
  test(`Schieberätsel ${room.id} ${room.k} ist lösbar`, () => {
    assert.equal(plateSolvable(room), true);
  });
