import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, sanitizeSave } from '../../src/core/save.js';
import { quizRound } from '../../src/game/beiz.js';
import { slotWin } from '../../src/ui/games/slots.js';
import { PRIZES, addMarks, buyPrize, ownedTracks, wear, worn } from '../../src/game/prizes.js';

test('Quiz (#120): fünf Fragen mit vier verschiedenen Antworten, nur Erlebtes', () => {
  const neu = newSave(),
    alt = newSave();
  alt.flames = 3;
  alt.comp.have.doggo = {};
  for (const k of ['st_end', 'st_kroh', 'an_pyth', 'sea_varga', 'sea_lost', 'steam_stahl'])
    alt.flags[k] = 1;
  const seen = { neu: new Set(), alt: new Set() };
  for (let i = 0; i < 400; i++)
    for (const [name, S] of [
      ['neu', neu],
      ['alt', alt],
    ]) {
      const r = quizRound(S);
      assert.equal(r.length, 5);
      assert.equal(new Set(r.map((q) => q[0])).size, 5);
      for (const q of r) {
        assert.equal(q.length, 5, q[0]);
        assert.equal(new Set(q.slice(1)).size, 4, q[0]);
        seen[name].add(q[0]);
      }
      assert.equal(r.filter((q) => /KSC|Karlsruher/.test(q[0])).length, 2);
    }
  assert.ok(![...seen.neu].some((q) => /Kroh|Schattenkern|Vargas|Flaggschiff/.test(q)));
  assert.ok([...seen.alt].some((q) => /Vargas/.test(q)));
});

test('Vitrine (#119): kaufen, tragen, je Träger nur ein Stück, übersteht das Laden', () => {
  const S = newSave();
  assert.ok(buyPrize('neon', S), 'ohne Bierdeckel gibt es nichts');
  addMarks(30, S);
  assert.equal(buyPrize('neon', S), null);
  assert.equal(worn('lio', S), 'neon');
  assert.equal(buyPrize('gold', S), null);
  assert.equal(worn('lio', S), 'gold');
  assert.equal(buyPrize('shades', S), null);
  assert.equal(buyPrize('club3', S), null);
  assert.deepEqual(ownedTracks(S), ['club3']);
  assert.ok(buyPrize('gold', S), 'nicht doppelt');
  wear('gold', S);
  assert.equal(worn('lio', S), '');
  assert.equal(S.marks, 30 - 4 - 10 - 3 - 4);
  assert.equal(new Set(PRIZES.map((p) => p.id)).size, PRIZES.length);
  const b = sanitizeSave(JSON.parse(JSON.stringify(S)));
  assert.equal(b.marks, S.marks);
  assert.equal(worn('doggo', b), 'shades');
});

test('Funkelautomat: Sieben zahlt den Jackpot, drei Gleiche 40, ein Paar 8', () => {
  assert.equal(slotWin([4, 4, 4]), 100);
  assert.equal(slotWin([1, 1, 1]), 40);
  assert.equal(slotWin([2, 5, 2]), 8);
  assert.equal(slotWin([0, 1, 2]), 0);
});
