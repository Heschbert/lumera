import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { game } from '../../src/core/state.js';
import { beat, beatTick, fadeActor, glide, glideTick, sceneOn } from '../../src/game/beat.js';

test('Atempausen laufen der Reihe nach, keine geht verloren', () => {
  game.beats = [];
  const out = [];
  beat(0.2, () => (out.push('a'), beat(0.1, () => out.push('c'))));
  beat(0.1, () => out.push('b'));
  assert.ok(sceneOn());
  for (let i = 0; i < 20; i++) beatTick(0.05);
  assert.deepEqual(out, ['a', 'b', 'c']);
  assert.ok(!sceneOn());
});

test('Figuren gehen und blenden, statt zu springen', () => {
  const n = { x: 2, y: 3 };
  game.world = { npcs: [n] };
  game.glides = [];
  game.P = null;
  glide(n, 4, 3, 1);
  glideTick(0.5);
  assert.ok(n.x > 2.5 && n.x < 3.5 && n.walk === 1);
  for (let i = 0; i < 20; i++) glideTick(0.05);
  assert.ok(n.x === 4 && n.walk === 0);
  fadeActor(n, 0, 0.5);
  glideTick(0.25);
  assert.ok(n.alpha > 0.3 && n.alpha < 0.7);
  for (let i = 0; i < 20; i++) glideTick(0.05);
  assert.equal(game.world.npcs.length, 0);
});
