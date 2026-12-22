import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, sanitizeSave } from '../../src/core/save.js';
import { DUN, genDungeon } from '../../src/world/dungeons.js';
import { flow, magnetMove } from '../../src/world/strom.js';
import { EIS, KTOR } from '../../src/world/tiles.js';
import { entries } from './helpers/plates.js';
import { solveStrom } from './helpers/strom.js';

const rooms = Object.keys(DUN).flatMap((id) =>
  Object.entries(DUN[id].rooms)
    .filter(([, r]) => r.pz === 'strom')
    .map(([k, r]) => ({ id, k, r })),
);

/** Alle Türen eines Raums (auch Rätseltüren: davor bleibt kein Block liegen). */
const allDoors = (id, k) => {
  const [kx, ky] = k.split(',').map(Number),
    out = k === DUN[id].st ? [[6, 8]] : [];
  for (const s of DUN[id].doors) {
    const [a, b] = s.split(':')[0].split('>');
    if (a !== k && b !== k) continue;
    const [x, y] = (a === k ? b : a).split(',').map(Number);
    out.push(x < kx ? [0, 4] : x > kx ? [12, 4] : y < ky ? [6, 0] : [6, 8]);
  }
  return out;
};

const WANT = { '1,2': 1, '2,2': 4, '2,0': 5, '0,0': 5 };
for (const { id, k, r } of rooms)
  test(`Stromrätsel ${id} ${k} ist lösbar und nicht schon gelöst`, () => {
    const s = solveStrom(r.m, allDoors(id, k), entries(id, k)[0] || [0, 4]);
    assert.ok(s, 'keine Lösung');
    assert.equal(s.steps, WANT[k], s.path.join(' '));
  });

test('Magnet: zieht bis vor Lio, stößt ab bis zum Hindernis', () => {
  const block = (x, y) => x === 5 && y === 0,
    open = (x) => x >= 0 && x < 9;
  assert.deepEqual(magnetMove(1, 0, 1, 0, block, open, open), {
    x: 5,
    y: 0,
    tx: 2,
    ty: 0,
    push: false,
  });
  assert.deepEqual(magnetMove(4, 0, 1, 0, block, open, open), {
    x: 5,
    y: 0,
    tx: 8,
    ty: 0,
    push: true,
  });
  assert.equal(
    magnetMove(1, 0, 1, 0, block, (x) => x !== 3, open),
    null,
    'Wand im Weg',
  );
});

test('Strom fließt nur über Kabel und Eisen', () => {
  const live = flow([[0, 0]], (x, y) => y === 0 && x > 0 && x !== 3 && x < 6);
  assert.deepEqual([...live].sort(), ['1,0', '2,0']);
});

test('Kraftwerk: Blöcke und Stahltor stehen, alter Spielstand beginnt es frisch', () => {
  const w = genDungeon('plant');
  assert.ok(w.blocks.filter((b) => b.t === EIS).length >= 11);
  const h = w.doors.find((d) => d.ty === 'h');
  assert.equal(w.t[h.tiles[0][1] * w.w + h.tiles[0][0]], KTOR);
  const old = newSave();
  Object.assign(old, {
    v: 12,
    tiles: { plant: { 5: 13 }, moss: { 7: 2 } },
    opened: { 'plant:0,0': 1, 'plant:2,2:pz': 1, 'plant:2,0': 1, 'moss:0,1': 1 },
    cleared: { 'plant:0,2': 1, 'moss:1,1': 1 },
  });
  const s = sanitizeSave(JSON.parse(JSON.stringify(old)));
  assert.ok(!s.tiles.plant && s.tiles.moss);
  assert.deepEqual(Object.keys(s.opened).sort(), ['moss:0,1', 'plant:1,0', 'plant:2,2:pz']);
  assert.deepEqual(Object.keys(s.cleared), ['moss:1,1']);
});
