import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, sanitizeSave } from '../../src/core/save.js';
import { applyEpochState } from '../../src/world/epochs.js';
import { genOver } from '../../src/world/overworld.js';
import { FLINTS, STONE_GATE, genStone } from '../../src/world/stone.js';
import { BO, BU, EN, PALI, SOLID, VOR, WA } from '../../src/world/tiles.js';

const passable = (t, can) =>
  t === BU ? can.sword : t === BO ? can.bombs : t === WA ? can.fins : !SOLID.has(t);

function reachable(w, from, can) {
  const start = Math.floor(from.y) * w.w + Math.floor(from.x);
  const seen = new Set([start]);
  const q = [start];
  while (q.length) {
    const i = q.shift(),
      x = i % w.w,
      y = (i - x) / w.w;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w.w || ny >= w.h) continue;
      const j = ny * w.w + nx;
      if (!seen.has(j) && passable(w.t[j], can)) {
        seen.add(j);
        q.push(j);
      }
    }
  }
  return seen;
}
const at = (w, p) => Math.floor(p.y) * w.w + Math.floor(p.x);
/** Kachel selbst oder ein Nachbar erreichbar (Truhen, Eingänge, Bewohner). */
const near = (r, w, p) =>
  [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].some(([dx, dy]) => r.has((Math.floor(p.y) + dy) * w.w + Math.floor(p.x) + dx));

test('Steinzeit: deterministisch, Zeitstrudel am Start, Eingang der Mammuthöhle', () => {
  const a = genStone(),
    b = genStone();
  assert.deepEqual(a.t, b.t);
  assert.equal(a.t[at(a, a.start)], VOR);
  const e = a.ent.find((n) => n.d === 'mammoth');
  assert.equal(a.t[e.y * a.w + e.x], EN);
  for (const [x, y] of STONE_GATE) assert.equal(a.t[y * a.w + x], PALI);
});

test('Steinzeit: Feuersteine und Bewohner mit Schwert und Bomben erreichbar, Höhle erst nach dem Feuer', () => {
  const w = genStone();
  const can = { sword: true, bombs: true };
  const r = reachable(w, w.start, can);
  for (const f of FLINTS) assert.ok(near(r, w, f), `Feuerstein ${f.id}`);
  for (const n of w.npcs) assert.ok(near(r, w, n), `Bewohner ${n.id}`);
  for (const c of w.chests) assert.ok(!SOLID.has(w.t[at(w, c)]), `Truhe ${c.id} frei`);
  const cave = w.ent[0];
  assert.ok(!near(r, w, cave), 'Mammuthöhle vor dem Feuer zu');
  // Ohne Bomben bleibt die Felsnische zu
  const noBomb = reachable(w, w.start, { sword: true });
  assert.ok(!near(noBomb, w, FLINTS[2]), 'Felsnische braucht Bomben');
  // Feuer brennt → Palisade offen
  const S = newSave();
  S.flags.st_fire = 1;
  applyEpochState(w, S);
  const r2 = reachable(w, w.start, can);
  assert.ok(near(r2, w, cave), 'Mammuthöhle nach dem Feuer erreichbar');
  for (const c of w.chests) assert.ok(near(r2, w, c), `Truhe ${c.id} erreichbar`);
});

test('Lumera: Zeitstrudel liegt frei erreichbar am Dorfrand', () => {
  const w = genOver();
  assert.equal(w.t[w.vortex.y * w.w + w.vortex.x], VOR);
  const r = reachable(w, w.start, {});
  assert.ok(r.has(w.vortex.y * w.w + w.vortex.x));
});

test('Spielstand: Epoche wird geprüft übernommen', () => {
  const s = newSave();
  s.ep = 'stone';
  assert.equal(sanitizeSave(JSON.parse(JSON.stringify(s))).ep, 'stone');
  s.ep = 'mars';
  assert.equal(sanitizeSave(JSON.parse(JSON.stringify(s))).ep, 'over');
});
