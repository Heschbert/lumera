import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { newSave, sanitizeSave } from '../../src/core/save.js';
import { GOSSIP, holds, nextTopic, topics } from '../../src/game/gossip.js';

const all = [];
for (const ep in GOSSIP)
  for (const id in GOSSIP[ep]) GOSSIP[ep][id].forEach((t, i) => all.push([`${ep}.${id}[${i}]`, t]));

test('Gespräche: Aufbau stimmt (Seiten, Fragen, Antworten)', () => {
  assert.ok(all.length > 120);
  for (const [at, t] of all) {
    assert.ok(t.p.length && t.p.length <= 4, at);
    for (const p of t.p) assert.match(p, /^[^|]*\|.+/, at);
    if (!t.q) continue;
    assert.ok(!t.p[t.p.length - 1].startsWith('|'), at + ': Frage braucht einen Sprecher');
    assert.ok(t.q.length >= 2 && t.q.length <= 4, at);
    for (const [a, ...r] of t.q) {
      assert.ok(a.length < 40 && r.length, at);
      for (const p of r) assert.match(p, /^[^|]*\|.+/, at);
    }
  }
});

test('Gespräche: jede Bedingung benutzt eine Flagge, die das Spiel setzt', () => {
  const dir = new URL('../../src/game/', import.meta.url);
  const src = readdirSync(dir)
    .filter((f) => f.endsWith('.js') && !/^(gossip|chatter)/.test(f))
    .map((f) => readFileSync(new URL(f, dir), 'utf8'))
    .join('\n');
  for (const [at, t] of all)
    for (const c of (t.if || '').split(' ').filter(Boolean)) {
      const k = c.replace('!', '').replace('done:', '');
      assert.ok(new RegExp(`\\b${k}\\b`).test(src), `${at}: ${k}`);
    }
});

test('Gespräche: erst alles einmal, dann Wiederholung; Neuigkeiten zuerst', () => {
  const S = newSave();
  const list = topics('stone', 'gru', ['Gru|Hallo.', 'Gru|Zweitens.']);
  const open = list.filter((t) => holds(t.if, S)).length;
  let seen = 0;
  const got = [];
  for (let k = 0; k < open; k++) {
    const r = nextTopic(list, list.length - 2, seen, S);
    got.push(r.i);
    seen = r.seen;
  }
  assert.equal(got[0], list.length - 2, 'zuerst stellt er sich vor');
  assert.equal(new Set(got).size, open);
  const again = nextTopic(list, 99, seen, S);
  assert.notEqual(again.i, got[got.length - 1]);
  S.done.mammoth = true;
  assert.match(list[nextTopic(list, 99, seen, S).i].p[0], /Mammut/);
  for (const [ep, ids] of Object.entries(GOSSIP))
    for (const id in ids) assert.ok(ids[id].length + 7 <= 26, ep + id);
});

test('Gespräche: der Spielstand merkt sich Gesagtes und wirft Unsinn weg', () => {
  const S = newSave();
  S.talk = { over_brann: 5, x: 'a', y: -1 };
  assert.deepEqual(sanitizeSave(S).talk, { over_brann: 5 });
  const old = newSave();
  delete old.talk;
  assert.deepEqual(sanitizeSave(old).talk, {});
});
