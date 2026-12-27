/** Sprungliste des Testmodus: jeder Stand ist lesbar, und vor jedem Ziel ist Platz. */
import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sanitizeSave } from '../../src/core/save.js';
import { spotBefore } from '../../src/ui/jump.js';
import { CHAPTERS } from '../../src/game/quests.js';
import { genOver } from '../../src/world/overworld.js';
import { EPOCHS } from '../../src/world/epochs.js';
import { SOLID } from '../../src/world/tiles.js';

const list = JSON.parse(readFileSync(new URL('../../assets/stands.json', import.meta.url), 'utf8'));

test('Sprungliste: alle Kapitel, jeder Stand lesbar, vor jedem Ziel ein freier Platz', () => {
  const worlds = {};
  assert.equal(new Set(list.map((j) => j.ch)).size, CHAPTERS.length);
  for (const j of list) {
    const S = sanitizeSave(structuredClone(j.s));
    assert.ok(S, j.t);
    const ep = S.ep || 'over',
      w = (worlds[ep] ||= ep === 'over' ? genOver() : EPOCHS[ep].gen());
    if (!j.at) continue;
    const p = spotBefore(w, j.at);
    assert.ok(p, `${j.ch} ${j.t}: kein Platz`);
    assert.ok(!SOLID.has(w.t[Math.floor(p.y) * w.w + Math.floor(p.x)]), j.t);
  }
});
