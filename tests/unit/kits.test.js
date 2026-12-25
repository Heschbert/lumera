import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, sanitizeSave } from '../../src/core/save.js';
import { DUN } from '../../src/world/dungeons.js';
import {
  KITS,
  VEC,
  find,
  goals,
  marks,
  next,
  plain,
  solvable,
  starAt,
} from '../../src/world/kits.js';
import { entryOf } from './helpers/plates.js';
import { solveKit } from './helpers/kits.js';

/** Züge der kürzesten Lösung je Rätselraum, in der Reihenfolge des Wegs (Fackel: Schritte und Züge). */
const WANT = {
  mammoth: { '3,1': 17, '2,1': 33, '1,0': 35, '1,1': 37 },
  labyr: { '1,3': 1, '0,2': 6, '2,3': 8, '2,1': 10 },
  nebel: { '2,1': 1, '2,0': 5, '3,0': 8, '3,1': 11 },
  tv: { '0,4': 1, '0,3': 4, '0,1': 8, '0,0': 9 },
  reactor: { '3,2': 1, '3,1': 2, '2,0': 7, '1,2': 10 },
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
      if (r.par) assert.equal(r.par, s.steps, 'Meisterstern rechnet mit dem kürzesten Weg');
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

test('Sackgassen: Nebelgrotte 3,0 kann man verfahren (Raum neu leuchtet), der erste Stoß ist nie falsch', () => {
  const m = DUN.nebel.rooms['3,0'].m,
    K = KITS.horn,
    s = K.init(m);
  assert.ok(solvable('horn', m, s, 0));
  for (const d of [0, 1, 2, 3])
    assert.ok(solvable('horn', m, plain(K.act(m, s, 0, d)), 0), 'Zug ' + d);
  const seen = new Set(),
    todo = [s];
  let dead = false;
  while (todo.length && !dead) {
    const q = todo.pop(),
      key = JSON.stringify(q);
    if (seen.has(key)) continue;
    seen.add(key);
    dead = !solvable('horn', m, q, 0);
    for (let d = 0; d < 4; d++) {
      const t = K.act(m, q, 0, d);
      if (t) todo.push(plain(t));
    }
  }
  assert.ok(dead);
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

test('Sternenreaktor: kein Zug führt in eine Sackgasse, von überall geht es zu jeder Tür (Review 3)', () => {
  const W = 13;
  for (const k of ['3,1', '2,0', '1,2']) {
    const m = DUN.reactor.rooms[k].m,
      K = KITS.grav,
      [x, y] = entryOf('reactor', k);
    const seen = new Set(),
      todo = [[plain(K.init(m)), y * W + x]];
    while (todo.length) {
      const [s, i] = todo.pop(),
        key = JSON.stringify(s) + i;
      if (seen.has(key)) continue;
      seen.add(key);
      assert.ok(solvable('grav', m, s, i), `${k}: Sackgasse auf Feld ${i}`);
      for (let d = 0; d < 4; d++) {
        const t = K.act(m, s, i, d);
        if (t) todo.push([plain(t), t.at]);
        const n = next(i, d);
        if (n >= 0 && '.%+*'.includes(m[Math.floor(n / W)][n % W])) todo.push([K.step(m, s, n), n]);
      }
    }
    assert.ok(seen.size > 20, k);
  }
});

test('Meisterstern: ein Viertel Luft über dem kürzesten Weg; Teilziele zählen in jedem Baukasten', () => {
  assert.deepEqual([4, 8, 11].map(starAt), [5, 10, 14]);
  for (const id of ['mammoth', 'labyr', 'nebel', 'tv', 'reactor'])
    for (const r of Object.values(DUN[id].rooms))
      if (r.pz) {
        const kit = DUN[id].kit,
          K = KITS[kit];
        assert.equal(marks(kit, K.init(r.m)).length, 0, id);
        assert.deepEqual(marks(kit, K.done(r.m)).sort(), goals(kit, r.m).sort(), id);
      }
});
