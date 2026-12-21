import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, sanitizeSave } from '../../src/core/save.js';
import { MEMORIES, isLost, lostCount, miraNews, priceHint } from '../../src/game/memory.js';
import { SHELLS } from '../../src/game/quests.js';
import { endings } from '../../src/game/choices.js';
import { npcShown } from '../../src/world/epochs.js';

test('Miras Preis (#107): sechs Erinnerungen, je eine Muschel, Verlust und Rückkehr', () => {
  assert.equal(MEMORIES.length, 6);
  for (const m of MEMORIES) assert.ok(SHELLS.includes(m.shell), m.shell);
  const S = newSave();
  // alter Spielstand: gerettet, aber nie bezahlt – gilt als gehalten
  S.flags.kroh_saved = 1;
  assert.equal(lostCount(S), 0);
  S.flags.mem_kroh = 1;
  assert.ok(isLost(MEMORIES[0], S));
  S.opened['st:shell'] = 1;
  assert.equal(lostCount(S), 0, 'die Muschel bringt sie zurück');
  // nach dem Laden bleibt alles erhalten
  const back = sanitizeSave(JSON.parse(JSON.stringify(S)));
  assert.equal(back.flags.mem_kroh, 1);
});

test('Preis wird erst genannt, wenn Lio ihn kennt; Hinweis, wenn Mira Neues weiß', () => {
  const S = newSave();
  assert.equal(priceHint('pyth', S), '');
  S.flags.mem_known = 1;
  assert.match(priceHint('pyth', S), /Aldrens Stimme/);
  S.opened['an:shell'] = 1;
  assert.match(priceHint('pyth', S), /Muschel/);
  assert.equal(miraNews(S), false, 'vor dem Ende der Steinzeit nichts');
  S.flags.st_end = 1;
  assert.ok(miraNews(S), 'Seite 8 wartet');
  S.flags.page_8 = 1;
  assert.equal(miraNews(S), false);
  S.flags.mem_edda = 1;
  assert.ok(miraNews(S), 'neue Lücke');
});

test('Enden (#109): Bedingungen unverändert; Mira bleibt im besten Ende nur mit der Kette', () => {
  const S = newSave();
  for (const f of [
    'kroh_saved',
    'pyth_saved',
    'varga_alive',
    'stahl_freed',
    'edda_saved',
    'an_proph',
  ])
    S.flags[f] = 1;
  for (let i = 1; i <= 8; i++) S.flags['page_' + i] = 1;
  assert.ok(endings(S).best);
  S.flags.void_gone = S.flags.c0_grey = 1;
  assert.ok(!npcShown({ id: 'mirag', after: 'c0_grey' }, S));
  assert.ok(!npcShown({ id: 'mirah' }, S), 'ohne Kette ist der Strand leer');
  S.flags.mira_chain = 1;
  assert.ok(npcShown({ id: 'mirah' }, S));
});
