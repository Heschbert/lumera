import './helpers/dom-stub.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { game } from '../../src/core/state.js';
import { newSave } from '../../src/core/save.js';

const { cardTick, questWatch, SHOW_SIDE } = await import('../../src/game/questfx.js');

const run = (secs, busy) => {
  for (let t = 0; t < secs; t += 0.05) {
    cardTick(0.05, busy);
    if (!busy) questWatch(0.05);
  }
};
const card = (age) => {
  game.S = newSave();
  game.state = 'play';
  game.questCard = null;
  questWatch(0.05);
  const life = SHOW_SIDE - age;
  game.questCard = { kind: 'side', head: 'Neue Nebenaufgabe', t: 'Probe', life, show: SHOW_SIDE };
};

test('Aufgaben-Band verschwindet auch im Gespräch oder Spiel (#148)', () => {
  card(2);
  run(0.6, true);
  assert.equal(game.questCard, null);
  run(1, false);
  assert.equal(game.questCard, null, 'gelesenes Band kommt nicht wieder');
});

test('Ungelesenes Band kommt nach dem Gespräch genau einmal wieder', () => {
  card(0.2);
  run(5, true);
  assert.equal(game.questCard, null);
  run(0.2, false);
  assert.equal(game.questCard?.t, 'Probe');
  run(0.6, true);
  run(1, false);
  assert.equal(game.questCard, null);
});
