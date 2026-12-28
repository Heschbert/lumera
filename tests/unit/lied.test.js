/** Die leere Arena bei Nacht (Kapitel 2): alles erreichbar, genug Zeit für jeden, auch das Vorbeigehen zählt. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { FALLEN, LIED_START, SEAT, genLied } from '../../src/world/lied.js';
import { SOLID } from '../../src/world/tiles.js';

test('Leere Arena: vom Tor führt ein Weg zu Morrhan und zu jedem im Sand', () => {
  const w = genLied(),
    q = [[Math.floor(LIED_START.x), Math.floor(LIED_START.y)]],
    seen = new Set([q[0].join()]);
  for (const [x, y] of q)
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const k = [x + a, y + b].join();
      if (seen.has(k) || SOLID.has(w.t[(y + b) * w.w + x + a])) continue;
      seen.add(k);
      q.push([x + a, y + b]);
    }
  for (const o of [...FALLEN, SEAT])
    assert.ok(seen.has([o.x, o.y].map(Math.floor).join()), JSON.stringify(o));
  // Der Sand ist geschlossen: niemand läuft über die Ränge hinaus
  assert.ok(q.every(([x, y]) => x > 4 && x < 22 && y > 26 && y < 42));
});
