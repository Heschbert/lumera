/** Hallen, Rätselfelder draußen und Spielszenen: lösbar, ohne Sackgasse, jeder Weg führt ans Ziel. */
import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { DUN } from '../../src/world/dungeons.js';
import { EPOCHS } from '../../src/world/epochs.js';
import { HALLS, HH, HW, at } from '../../src/world/halls.js';
import { KITS, solvable } from '../../src/world/kits.js';
import * as cata from '../../src/world/cata.js';
import * as storm from '../../src/world/storm.js';
import { SOLID } from '../../src/world/tiles.js';
import { hallDoors, solveHall } from './helpers/halls.js';
import { solveKit } from './helpers/kits.js';

/** Kürzeste Lösung je Halle (Handgriffe). */
const HALL_STEPS = { mammoth: 8, labyr: 9 };
for (const [id, want] of Object.entries(HALL_STEPS))
  test(`Halle ${id}: lösbar, ohne Sackgasse, der Ausgang ist danach frei`, () => {
    const H = HALLS[id];
    assert.equal(H.m.length, HH);
    for (const r of H.m) assert.equal(r.length, HW, r);
    const [from, ...to] = hallDoors(id, DUN[id].doors);
    assert.equal(H.tile(at(H, from), H.init(), from), '.', 'Eingang frei');
    const s = solveHall(H, from, to);
    assert.equal(s.steps, want);
    assert.equal(s.dead, 0, 'Sackgassen');
    assert.ok(H.won(H.end()));
  });

test('Rätselfelder draußen: von allen Rändern lösbar, der erste Zug ist nie falsch', () => {
  let n = 0;
  for (const E of Object.values(EPOCHS)) {
    const w = E.gen();
    for (const f of w.fields || []) {
      n++;
      assert.equal(f.m.length, 9);
      const s = solveKit(f.id, f.m, [6, 8], f);
      assert.ok(s, `${w.id} ${f.k}: unlösbar`);
      assert.ok(solvable(f.id, f.m, KITS[f.id].init(f.m), 8 * 13 + 6), f.k);
    }
  }
  assert.ok(n >= 1);
});

/** Alle Felder, die Lio in einer Spielszene zu Fuß erreicht; `open` öffnet Felder (Gitter). */
function walk(w, from, open = new Set()) {
  const seen = new Set(),
    todo = [[from.x, from.y]];
  while (todo.length) {
    const [x, y] = todo.pop(),
      k = Math.floor(y) * w.w + Math.floor(x);
    if (seen.has(k) || (SOLID.has(w.t[k]) && !open.has(k))) continue;
    seen.add(k);
    todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return { seen, has: (p) => seen.has(Math.floor(p.y) * w.w + Math.floor(p.x)) };
}

test('Katakomben: Käfige, Schächte und Winde sind erreichbar, die Treppe erst hinter dem Gitter', () => {
  const w = cata.genVault(),
    r = walk(w, cata.VAULT_START),
    open = new Set();
  for (const p of [...cata.CELLS, ...cata.SHAFTS, cata.WINCH, cata.BREACH])
    assert.ok(r.has(p), p.x + ',' + p.y);
  assert.ok(!r.has(cata.STAIRS), 'Treppe ohne Gitter');
  for (const g of cata.BARS)
    for (const [a, b] of [
      [-1, -1],
      [0, -1],
      [-1, 0],
      [0, 0],
    ])
      open.add((g.y + b) * w.w + g.x + a);
  assert.ok(walk(w, cata.VAULT_START, open).has(cata.STAIRS));
  for (const g of cata.WATCH)
    for (const [x, y] of [g.a, g.b]) assert.ok(r.has({ x, y }), 'Wache in der Wand');
});

test('Schneesturm: vom Lager zu allen Feuern und zur Höhle; Schutz liegt auf dem Weg', () => {
  const w = storm.genStorm(),
    seen = new Set(),
    todo = [[storm.TRAIL_START.x, storm.TRAIL_START.y]];
  while (todo.length) {
    const [x, y] = todo.pop(),
      k = Math.floor(y) * w.w + Math.floor(x);
    if (seen.has(k) || SOLID.has(w.t[k])) continue;
    seen.add(k);
    todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  for (const p of [...storm.HEARTHS, ...storm.LAST_FIRES, storm.CAVE, storm.SPEAR])
    assert.ok(seen.has(p.y * w.w + p.x), `${p.x},${p.y}`);
  assert.equal(storm.LAST_FIRES.length, 3);
  let lee = 0;
  for (const k of seen) if (storm.sheltered(w, k % w.w, Math.floor(k / w.w))) lee++;
  assert.ok(lee / seen.size > 0.12, 'Windschatten: ' + lee / seen.size);
});
