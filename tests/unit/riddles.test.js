/** Denkrätsel vor den Toren (#129): lösbar, eindeutig, nie zufällig zu gewinnen, Tipps führen immer ans Ziel. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, solve } from '../../src/world/riddles.js';
import { RIDDLES } from '../../src/world/riddlebook.js';
import { FLINTS } from '../../src/world/stone.js';
import { MAP_PARTS } from '../../src/world/sea.js';
import { FORTY } from '../../src/world/steam.js';

const all = Object.entries(RIDDLES);
const perms = (n) =>
  n
    ? perms(n - 1).flatMap((p) =>
        Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)]),
      )
    : [[]];

test('Jeder Fundort vor den Toren hat ein eigenes Rätsel', () => {
  const ids = [...FLINTS, ...MAP_PARTS, ...FORTY].filter((c) => !c.hidden).map((c) => c.rz);
  // das neunte ist das Floß im Schiffsfriedhof (seafaring.test.js)
  assert.equal(new Set(ids).size, 8);
  for (const id of ids) assert.ok(RIDDLES[id], id);
});

test('Kein Rätsel ist schon gelöst, Tipps führen in endlich vielen Schritten ans Ziel', () => {
  for (const [id, r] of all) {
    const K = KINDS[r.kind];
    let s = K.init(r),
      n = 0;
    assert.ok(!K.won(r, s), id + ' ist von Anfang an gelöst');
    while (!K.won(r, s) && n < 40) {
      s = K.tip(r, s);
      assert.ok(s, id + ': kein Tipp');
      n++;
    }
    assert.ok(K.won(r, s), id + ': Tipps führen nicht ans Ziel');
  }
});

test('Zugrätsel brauchen genug Züge', () => {
  const want = { stones: 5, logjam: 13, compass: 8, clam: 8, memory: 11 };
  const got = Object.fromEntries(Object.keys(want).map((k) => [k, solve(RIDDLES[k]).length]));
  assert.deepEqual(got, want);
});

test('Reihenfolgen: genau eine Lösung, und jeder Hinweis wird gebraucht', () => {
  for (const [id, r] of all.filter(([, q]) => q.kind === 'order')) {
    const fits = (skip) =>
      perms(5).filter((s) => {
        const pos = r.items.map((_, i) => s.indexOf(i));
        return r.clues.every(([, ok], i) => i === skip || ok(pos));
      });
    assert.deepEqual(fits(-1), [r.sol], id);
    r.clues.forEach(([t], i) => assert.ok(fits(i).length > 1, `${id}: überflüssig: ${t}`));
  }
});

test('Schatullen: jede Runde hat genau eine Antwort, alle drei kommen vor', () => {
  const at = RIDDLES.caskets.rounds.map(KINDS.lies.where);
  assert.ok(at.every(Boolean), at.join());
  assert.equal(new Set(at).size, 3);
  for (let n = 0; n < 12; n++)
    assert.equal(new Set(KINDS.lies.init(RIDDLES.caskets, n).ids).size, 3, 'Runde doppelt');
});

test('Waage: Raten gewinnt nie, zweimal richtig wiegen immer', () => {
  const r = RIDDLES.bundles,
    K = KINDS.scale;
  const weigh = (s, l, rr) =>
    K.act(r, { ...s, side: s.side.map((_, i) => (l.includes(i) ? 1 : rr.includes(i) ? 2 : 0)) });
  let s = K.init(r);
  for (let i = 0; i < 9; i++) assert.equal(K.take(s, i), null);
  assert.equal(weigh(s, [0, 1], [2]), null, 'ungleich viele');
  // schlechte Wägung: danach bleibt immer mehr als eins übrig
  const bad = weigh(weigh(s, [0], [1]), [2], [3]);
  assert.ok(bad.cand.length > 1 && bad.cand.every((i) => !K.take(bad, i)));
  s = weigh(s, [0, 1, 2], [3, 4, 5]);
  s = weigh(s, [s.cand[0]], [s.cand[1]]);
  assert.equal(s.cand.length, 1);
  assert.ok(K.take(s, s.cand[0]).won);
});

test('Buchstabenräder: Lösung einstellbar, Geheimschrift und Morsezeichen passen', () => {
  for (const id of ['cipher', 'morse'])
    RIDDLES[id].wheels.forEach((w, i) => {
      assert.ok(w.includes(RIDDLES[id].word[i]), id);
      assert.notEqual(w[0], RIDDLES[id].word[i], id + ': Rad steht schon richtig');
      assert.equal(new Set(w).size, w.length, id);
    });
  const back = RIDDLES.cipher.note[0]
    .split(' ')
    .map((c, i) => String.fromCharCode(c.charCodeAt(0) - i - 1))
    .join('');
  assert.equal(back, RIDDLES.cipher.word);
  assert.equal(new Set(Object.values(RIDDLES.morse.morse)).size, 8);
});
