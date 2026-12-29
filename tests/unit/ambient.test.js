import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave } from '../../src/core/save.js';
import { game } from '../../src/core/state.js';
import { ambientLines } from '../../src/game/ambient.js';
import { AREA_LV, areaLevel } from '../../src/game/progress.js';

test('Sprüche folgen der Lage: nach dem Kapitel andere, je nach Entscheidung', () => {
  const S = newSave(),
    all = (id) => ambientLines(id, S).join(' ');
  for (const id of ['stone', 'anti', 'sea', 'steam', 'elec', 'city', 'space'])
    assert.ok(ambientLines(id, S).length >= 4, id);
  assert.match(all('stone'), /Krohs Speer steht noch am Fels/);
  S.flags.st_end = S.flags.kroh_saved = 1;
  assert.match(all('stone'), /Kroh passt jetzt auf das Feuer auf/);
  assert.doesNotMatch(all('stone'), /Speer steht/);
  for (const e of ['ant_end', 'sea_end', 'steam_end', 'elec_end', 'city_end', 'space_end'])
    S.flags[e] = 1;
  for (const id of ['stone', 'anti', 'sea', 'steam', 'elec', 'city', 'space'])
    assert.ok(
      ambientLines(id, S).every((l) => typeof l === 'string') && ambientLines(id, S).length >= 2,
    );
  assert.doesNotMatch(all('space'), /Morgen startet/);
  S.flags.end_best = 1;
  assert.match(all('over'), /Alle Farben/);
});

test('Gebiete wachsen mit Lio bis zu ihrer Obergrenze, der Moostempel nicht', () => {
  game.S = newSave();
  assert.equal(areaLevel({ id: 'frost' }), AREA_LV.frost);
  game.S.lv = 22;
  assert.equal(areaLevel({ id: 'frost' }), 21);
  assert.equal(areaLevel({ id: 'ash' }), 21);
  assert.equal(areaLevel({ id: 'moss' }), AREA_LV.moss);
  game.S.lv = 50;
  assert.equal(areaLevel({ id: 'ash' }), 28);
  assert.equal(areaLevel({ id: 'stone' }), 9);
  assert.equal(areaLevel({ id: 'reactor' }), 29);
});
