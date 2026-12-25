import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { landSpot, route, walkable } from '../../src/world/path.js';
import { G, TR, WA } from '../../src/world/tiles.js';
import { game } from '../../src/core/state.js';
import { newSave } from '../../src/core/save.js';
import { glideTick, gliding, stopStroll, stroll } from '../../src/game/beat.js';
import { nextEpoch } from '../../src/game/flow.js';

/** Kleine Karte: . Wiese, ~ Wasser, # Baum. */
function map(rows) {
  const t = rows.flatMap((r) => [...r].map((c) => ({ '.': G, '~': WA, '#': TR })[c]));
  return { w: rows[0].length, h: rows.length, t, start: { x: 0.5, y: 0.5 } };
}

test('Weg um Hindernisse herum, keiner durchs Wasser', () => {
  const w = map(['.....', '.###.', '.....', '~~~~~', '.....']);
  const free = (x, y) => walkable(w, x, y);
  const way = route(1, 0, (x, y) => x === 1 && y === 2, free);
  assert.deepEqual(way, [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 2],
  ]);
  assert.equal(
    route(1, 0, (x, y) => y === 4, free),
    null,
  );
});

test('Gespeicherter Ort im Wasser wird zum nächsten festen Feld', () => {
  const w = map(['~~~.', '~~~~']);
  assert.deepEqual(landSpot(w, { x: 0.5, y: 0.5 }), { x: 3.5, y: 0.5 });
  assert.deepEqual(landSpot(w, { x: 3.2, y: 0.7 }), { x: 3.2, y: 0.7 });
});

test('Lio geht zum Gespräch; danach steuert sofort wieder der Spieler', () => {
  const P = (game.P = { x: 8, y: 8, anim: 0 });
  game.glides = [];
  stroll(P, [
    [1.5, 0.5],
    [1.5, 2.5],
  ]);
  assert.deepEqual(gliding(P), { x: 24, y: 40 });
  glideTick(0.1);
  assert.ok(P.x > 8 && P.y === 8 && P.moving);
  for (let i = 0; i < 40; i++) glideTick(0.05);
  assert.ok(P.x === 24 && P.y === 40 && !gliding(P));
  stroll(P, [[4.5, 2.5]]);
  stopStroll();
  assert.equal(gliding(P), null);
});

test('Nach einem Kapitel führt der Strudel direkt in die nächste, noch unbekannte Zeit (#123)', () => {
  const S = newSave();
  assert.equal(nextEpoch('stone', S), null);
  S.flags.c0_night = S.flags.st_end = 1;
  assert.equal(nextEpoch('stone', S), 'anti');
  S.flags.ep_anti = 1;
  assert.equal(nextEpoch('stone', S), null);
  assert.equal(nextEpoch('over', S), null);
});
