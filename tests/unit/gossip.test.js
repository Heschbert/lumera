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
  assert.ok(all.length > 90);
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
  assert.match(list[nextTopic(list, 99, seen, S).i].p[0], /Schattenbär/);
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

test('Nicht jeder hält Reden (#137): je Zeit höchstens vier Plaudertaschen, alle anderen haben kurze Sprüche', async () => {
  const { SOLO } = await import('../../src/game/chatter.js');
  const src = (ep) =>
    readFileSync(new URL(`../../src/game/${ep}.js`, import.meta.url), 'utf8').match(
      /const LINES = \{([\s\S]*?)\n\};/,
    )[1];
  for (const ep of ['stone', 'anti', 'sea', 'steam', 'elec', 'city', 'space']) {
    const talkers = [...src(ep).matchAll(/^ {2}(\w+): \[/gm)].map((m) => m[1]);
    assert.ok(talkers.length <= 5, `${ep}: ${talkers}`);
    const world = await import(`../../src/world/${ep}.js`);
    const { npcs } = world['gen' + ep[0].toUpperCase() + ep.slice(1)]();
    const quiet = npcs.filter(
      (n) => !talkers.includes(n.id) && !GOSSIP[ep][n.id] && !SOLO[ep][n.id],
    );
    // Wer hier noch steht, ist eine Figur der Geschichte mit eigenem Gespräch
    const game = readFileSync(new URL(`../../src/game/${ep}.js`, import.meta.url), 'utf8');
    // (eine Menge wie volk0, volk1 … hat gemeinsame Sprüche unter ihrem Namen ohne Zahl)
    for (const n of quiet)
      assert.ok(
        [n.id, n.id.replace(/\d+$/, '')].some((id) => game.includes(`'${id}'`)),
        `${ep}: ${n.id} hat nichts zu sagen`,
      );
  }
});
