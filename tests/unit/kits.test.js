import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, sanitizeSave } from '../../src/core/save.js';
import { DUN } from '../../src/world/dungeons.js';
import { KITS, VEC, find, next, plain, solvable } from '../../src/world/kits.js';
import { entryOf } from './helpers/plates.js';
import { solveKit } from './helpers/kits.js';

/** Züge der kürzesten Lösung je Rätselraum, in der Reihenfolge des Wegs (Fackel: Schritte und Züge). */
const WANT = {
  mammoth: { '3,1': 17, '2,1': 26, '1,0': 36, '1,1': 46 },
  labyr: { '1,3': 1, '0,2': 4, '2,3': 5, '2,1': 5 },
  nebel: { '2,1': 1, '2,0': 4, '3,0': 6, '3,1': 8 },
  tv: { '0,4': 1, '0,3': 4, '0,1': 6, '0,0': 6 },
  reactor: { '3,2': 1, '3,1': 6, '2,0': 6, '1,2': 8 },
};
for (const [id, rooms] of Object.entries(WANT))
  for (const k of Object.keys(rooms))
    test(`Zeitwerkzeug ${id} ${k}: lösbar, und der Weg führt weiter`, () => {
      const def = DUN[id],
        r = def.rooms[k];
      assert.equal(r.pz, def.kit);
      const s = solveKit(def.kit, r.m, entryOf(id, k));
      assert.ok(s, 'keine Lösung');
      assert.equal(s.steps, rooms[k]);
    });

test('Fackel: verliert je Feld Glut, Feuer frischt auf, Zugluft löscht', () => {
  const m = ['.f..z........', ...Array(8).fill('.............')],
    K = KITS.fire;
  let s = K.step(m, K.init(m), 2);
  assert.equal(s.fl, 12);
  s = K.step(m, s, 3);
  assert.equal(s.fl, 11);
  assert.equal(K.step(m, s, 4).fl, 0);
});

test('Sturmhorn: alle Boote zugleich, vertäute bleiben liegen, der Strudel wirft zurück', () => {
  const m = ['LwwDwLww@....', ...Array(8).fill('.............')],
    K = KITS.horn;
  const s = K.act(m, K.init(m), 100, 3);
  assert.deepEqual(plain(s).b, [-4, 5], 'Boot 1 liegt am Steg, Boot 2 kam aus dem Strudel zurück');
  assert.ok(K.won(m, s));
});

test('Hologramm: Wand offen, solange es auf der Platte steht; Tausch bringt Lio dorthin', () => {
  const m = ['a.A.m........', ...Array(8).fill('.............')],
    K = KITS.holo;
  let s = K.act(m, K.init(m), 0);
  assert.equal(K.solid(m, s, 2), false);
  s = K.act(m, s, 3);
  assert.equal(s.at, 0);
  assert.equal(K.solid(m, s, 2), true);
});

test('Schwebegurt: hält an Wand und Platte, nie über dem Abgrund', () => {
  const m = ['.OO+.........', '.OOO.........', 'OOOOOOOOOOOOO', ...Array(6).fill('.............')],
    K = KITS.grav,
    s = K.init(m);
  assert.equal(K.act(m, s, 0, 3).at, 3);
  assert.equal(K.act(m, s, 13, 3).at, 25);
  assert.equal(K.act(m, s, 13, 0).at, 104, 'fliegt über die Rinne weiter');
  assert.equal(next(12, 3), -1);
  assert.equal(VEC.length, 4);
  assert.deepEqual(find(m, '+'), [3]);
});

test('Alter Spielstand: fünf Dungeons beginnen frisch, geholte Kräuter bleiben geholt', () => {
  const old = newSave();
  Object.assign(old, {
    v: 14,
    opened: {
      'labyr:2,1': 1,
      'labyr:0,1': 1,
      'tv:0,1': 1,
      'nebel:4,0': 1,
      'reactor:0,0': 1,
      'mine:0,0': 1,
    },
    cleared: { 'tv:0,3': 1, 'mine:0,2': 1 },
  });
  const s = sanitizeSave(JSON.parse(JSON.stringify(old)));
  assert.deepEqual(Object.keys(s.opened).sort(), [
    'labyr:0,1',
    'mine:0,0',
    'nebel:4,0',
    'reactor:0,0',
    'tv:1,2',
  ]);
  assert.deepEqual(Object.keys(s.cleared), ['mine:0,2']);
});

test('Sackgassen: Nebelgrotte 3,0 ist nach einem Stoß nach Norden verfahren, sonst lösbar', () => {
  const m = DUN.nebel.rooms['3,0'].m,
    K = KITS.horn,
    s = K.init(m);
  assert.ok(solvable('horn', m, s, 0));
  assert.equal(solvable('horn', m, plain(K.act(m, s, 0, 1)), 0), false);
  for (const d of [0, 2, 3])
    assert.ok(solvable('horn', m, plain(K.act(m, s, 0, d)), 0), 'Zug ' + d);
  for (const [id, kit] of [
    ['nebel', 'horn'],
    ['reactor', 'grav'],
  ])
    for (const [k, r] of Object.entries(DUN[id].rooms))
      if (r.pz === kit) {
        const [x, y] = entryOf(id, k);
        assert.ok(solvable(kit, r.m, KITS[kit].init(r.m), y * 13 + x), id + ' ' + k);
      }
});
