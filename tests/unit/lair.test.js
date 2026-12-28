/** Katzenrevier (Kapitel 1): Karte, Deckung und Fairness beim Anschleichen. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAT,
  EARSHOT,
  EXIT,
  GRASS,
  LAIR_START,
  NAP,
  NEST,
  genLair,
  inGrass,
  notice,
} from '../../src/world/lair.js';
import { FLINTS } from '../../src/world/stone.js';
import { SOLID } from '../../src/world/tiles.js';
import { SPD } from '../../src/core/config.js';

/** Kürzester Weg in Feldern zwischen zwei Stellen, sonst Infinity. */
function way(w, a, b) {
  const s = [Math.floor(a.x), Math.floor(a.y)],
    seen = new Map([[s.join(), 0]]),
    q = [s];
  for (const [x, y] of q) {
    const n = seen.get(x + ',' + y);
    if (x === Math.floor(b.x) && y === Math.floor(b.y)) return n;
    for (const [i, j] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const k = x + i + ',' + (y + j);
      if (seen.has(k) || SOLID.has(w.t[(y + j) * w.w + x + i] ?? 1)) continue;
      seen.set(k, n + 1);
      q.push([x + i, y + j]);
    }
  }
  return Infinity;
}

test('Katzenrevier: vom Rand über jede Grasinsel zum Nest und zurück', () => {
  const w = genLair();
  for (const p of [...GRASS, NEST, CAT]) assert.ok(way(w, LAIR_START, p) < 80, JSON.stringify(p));
  assert.equal(GRASS.length, 3);
  assert.ok(GRASS.every((g) => inGrass(g.x, g.y)) && !inGrass(NEST.x, NEST.y));
  assert.ok(LAIR_START.x > EXIT - 2 && EARSHOT > LAIR_START.x + 8);
});

test('Katzenrevier: von Deckung zu Deckung reicht die kürzeste Ruhe', () => {
  const w = genLair(),
    reach = (NAP.calm * 0.8 + NAP.warn) * (SPD / 16);
  for (let i = 1; i < GRASS.length; i++)
    assert.ok(way(w, GRASS[i - 1], GRASS[i]) - 2 < reach, `Insel ${i}`);
});

test('Katzenrevier: Wer steht, fällt in einem Blick nicht auf, wer läuft, schon', () => {
  assert.ok(notice(false, false) * NAP.look < 1);
  assert.ok(notice(true, false) * NAP.look > 1);
  assert.equal(notice(false, true), 0);
});

test('Der Zunder liegt im Katzenrevier, die anderen Fundorte haben ein Rätsel', () => {
  assert.deepEqual(
    FLINTS.map((f) => f.rz || f.run),
    ['stones', 'lair', 'logjam'],
  );
});
