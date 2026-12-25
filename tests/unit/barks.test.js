import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { placeBark } from '../../src/render/barks.js';
import { PAIRS, SOLO } from '../../src/game/chatter.js';
import { soloLines } from '../../src/game/ambient.js';
import { newSave } from '../../src/core/save.js';
import { EPOCHS } from '../../src/world/epochs.js';
import { genOver } from '../../src/world/overworld.js';

const VIEW = [0, 0, 400, 192];
const hit = (b, t) => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1];

test('Sprechblase verdeckt weder die Figur selbst noch Nachbarn und bleibt im Bild (#126)', () => {
  const me = [191, 81, 209, 109];
  for (const near of [
    [[191, 55, 209, 83]], // jemand direkt darüber
    [[215, 81, 233, 109]],
    [
      [165, 60, 183, 88],
      [217, 60, 235, 88],
    ],
  ]) {
    const { box } = placeBark(200, 100, 80, 18, [me, ...near], VIEW);
    for (const t of [me, ...near]) assert.ok(!hit(box, t), JSON.stringify([box, t]));
    assert.ok(box[0] >= 0 && box[1] >= 0 && box[2] <= 400 && box[3] <= 192);
  }
  // am oberen Bildrand weicht sie zur Seite aus
  const top = placeBark(200, 14, 80, 18, [[191, -5, 209, 23]], VIEW);
  assert.ok(!hit(top.box, [191, -5, 209, 23]));
});

test('Der Platz bleibt, solange er frei ist', () => {
  const a = placeBark(200, 100, 80, 18, [], VIEW);
  assert.equal(placeBark(203, 100, 80, 18, [], VIEW, a.i).i, a.i);
});

test('Eigene Sprüche und Wortwechsel gehören zu Figuren, die es gibt; nichts doppelt', () => {
  const all = [];
  for (const id of Object.keys(SOLO)) {
    const w = id === 'over' ? genOver() : EPOCHS[id].gen();
    const ids = new Set(w.npcs.map((n) => n.id));
    for (const who of Object.keys(SOLO[id])) assert.ok(ids.has(who), `${id}:${who}`);
    for (const p of PAIRS[id]) {
      assert.ok(p.length % 2 === 0 && p.length >= 4);
      for (let i = 0; i < p.length; i += 2) assert.ok(ids.has(p[i]), `${id}:${p[i]}`);
    }
    for (const l of Object.values(SOLO[id]).flat(1)) all.push(typeof l === 'string' ? l : l[1]);
  }
  const lines = all.filter((l) => l.length > 3);
  assert.equal(new Set(lines).size, lines.length);
  assert.ok(
    lines.every((l) => l.length <= 84),
    lines.find((l) => l.length > 84),
  );
});

test('Bedingte Sprüche folgen den Flaggen', () => {
  const S = newSave();
  assert.ok(soloLines('sea', 'grumo', S).some((l) => /Henk/.test(l)));
  S.flags.sea_end = 1;
  assert.ok(!soloLines('sea', 'grumo', S).some((l) => /Henk/.test(l)));
});
