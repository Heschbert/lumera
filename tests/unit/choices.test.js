import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, sanitizeSave } from '../../src/core/save.js';
import { game } from '../../src/core/state.js';
import {
  balance,
  choose,
  chosen,
  consequence,
  moodOf,
  price,
  remember,
} from '../../src/game/choices.js';
import { maxLife, power } from '../../src/game/progress.js';

const fresh = () => {
  game.S = newSave();
  game.P = null;
  game.comp = null;
  return game.S;
};

test('Entscheidung wird einmal festgehalten und landet im Tagebuch', () => {
  const S = fresh();
  assert.equal(chosen('st_fenn'), undefined);
  assert.equal(choose('st_fenn', 0, { t: 'Falle', k: 'geöffnet', tone: 'mit', light: 1 }), true);
  assert.equal(choose('st_fenn', 1, { t: 'Falle', k: 'weiter', shadow: 1 }), false);
  assert.equal(chosen('st_fenn'), 0);
  assert.equal(S.story.light, 1);
  assert.equal(S.story.shadow, 0);
  assert.equal(S.story.log.length, 1);
  assert.equal(S.story.log[0].ep, 'over');
  consequence('st_fenn', 'Fenn folgt dir.');
  assert.equal(S.story.log[0].out, 'Fenn folgt dir.');
});

test('Figuren merken sich den Ton', () => {
  fresh();
  assert.equal(moodOf('bruk'), '');
  remember('bruk', 'hart');
  remember('bruk', 'mit');
  remember('bruk', 'hart');
  remember('bruk', 'quatsch');
  assert.equal(moodOf('bruk'), 'hart');
});

test('Waage: Licht gibt Leben und Nachlass, Schatten gibt Schaden', () => {
  const S = fresh();
  const life = maxLife(S),
    dmg = power('sword', S);
  assert.equal(balance(S).lean, 'gleich');
  assert.equal(price(100), 100);
  S.story.light = 5;
  assert.equal(balance(S).lean, 'licht');
  assert.ok(maxLife(S) > life);
  assert.equal(price(100), 90);
  assert.equal(price(1), 1);
  S.story.light = 99;
  assert.equal(price(100), 80);
  assert.equal(maxLife(S), Math.round(life * 1.15));
  S.story.light = 0;
  S.story.shadow = 99;
  assert.equal(balance(S).lean, 'schatten');
  assert.ok(Math.abs(power('sword', S) - dmg * 1.3) < 1e-9);
});

test('Tagebuch übersteht Speichern und wird bereinigt', () => {
  const S = fresh();
  choose('st_fenn', 1, { t: 'Falle', k: 'weiter', tone: 'hart', shadow: 1, npc: 'fenn' });
  consequence('st_fenn', 'Allein zurückgelassen.');
  const back = sanitizeSave(JSON.parse(JSON.stringify(S)));
  assert.deepEqual(back.story, S.story);
  const bad = JSON.parse(JSON.stringify(S));
  bad.story.light = 5000;
  bad.story.ch['<x>'] = 1;
  bad.story.log.push({ id: 'nie_gewaehlt', t: 'x', k: 'y' }, 'Unsinn');
  bad.story.mem.fenn.boese = 3;
  const s2 = sanitizeSave(bad);
  assert.equal(s2.story.light, 99);
  assert.equal('<x>' in s2.story.ch, false);
  assert.equal(s2.story.log.length, 1);
  assert.deepEqual(s2.story.mem.fenn, { hart: 1 });
  assert.deepEqual(sanitizeSave({ ...S, story: null }).story.log, []);
});
