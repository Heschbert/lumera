import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave } from '../../src/core/save.js';
import { SAVE_TAG, packSave, unpackSave } from '../../src/core/pack.js';

test('Fehlerbericht: Spielstand packen und wieder auspacken', async () => {
  const S = newSave();
  S.flags.page_8 = 1;
  S.sparks = 1234;
  const p = await packSave(S);
  assert.ok(p.startsWith(SAVE_TAG));
  assert.ok(p.length < JSON.stringify(S).length);
  // auch eingebettet in einen ganzen Bericht
  const back = await unpackSave('### Spielstand\n```\n' + p + '\n```');
  assert.deepEqual(back, S);
  assert.equal(await unpackSave('kein Spielstand'), null);
  assert.equal(await unpackSave(SAVE_TAG + 'kaputt'), null);
});
