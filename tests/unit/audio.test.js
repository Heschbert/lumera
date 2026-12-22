import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { SONGS, parsePhrase, stepOf } from '../../src/audio/songs.js';

test('Musik: jede Phrase füllt genau eine Runde, keine schrillen Lagen', () => {
  for (const [k, s] of Object.entries(SONGS)) {
    const len = s.ch.length * (s.bar || 8);
    for (const t of s.ph) {
      const p = parsePhrase(t);
      assert.equal(p.len, len, `${k}: Länge von „${t}“`);
      for (const [m] of Object.values(p.at)) assert.ok(m >= 50 && m <= 74, `${k}: Ton ${m}`);
    }
    for (const c of [...(s.plan || '')]) assert.ok('-01'.includes(c), `${k}: Plan`);
  }
});

test('Musik: Pausen zwischen den Phrasen, kein pausenloses Gedudel (Clubs und Kampf ausgenommen)', () => {
  for (const [k, s] of Object.entries(SONGS)) {
    if (k.startsWith('club') || /^(boss|escape)/.test(k)) continue;
    const n = s.ch.length * (s.bar || 8) * 8;
    let played = 0;
    for (let i = 0; i < n; i++) if (stepOf(k, i).note) played++;
    assert.ok(played / n < 0.3, `${k}: ${played} Töne auf ${n} Achtel`);
    assert.ok(played > 6, `${k}: fast stumm`);
  }
});

test('Musik: jedes im Spiel verlangte Stück gibt es', () => {
  let seen = 0;
  for (const dir of ['world', 'game', 'ui'])
    for (const f of readdirSync(`src/${dir}`).filter((n) => n.endsWith('.js')))
      for (const [, k] of readFileSync(`src/${dir}/${f}`, 'utf8').matchAll(
        /(?:playSong\(|playScene\(|song: |\.song = )'(\w+)'/g,
      )) {
        assert.ok(SONGS[k], `${f}: ${k}`);
        seen++;
      }
  assert.ok(seen > 10);
});

test('Bossmusik: drei Stufen, im Zorn schneller, Schlagmuster füllen den Takt', () => {
  for (const k of ['boss', 'boss2', 'boss3']) {
    const s = SONGS[k];
    assert.ok(s.hot.bpm > s.bpm, k);
    for (const p of [s.beat, s.hot.beat, s.stab, s.hot.stab, s.ost])
      assert.equal(p.length, s.bar, k);
    const n = (hot) => [...Array(64).keys()].filter((i) => stepOf(k, i, hot).hit !== '.').length;
    assert.ok(n(true) > n(false), `${k}: im Zorn dichter`);
  }
});
