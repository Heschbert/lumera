import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { game } from '../../src/core/state.js';
import { newSave } from '../../src/core/save.js';
import { mkEnemy, updEnemy } from '../../src/entities/enemies.js';
import { move, wallBetween } from '../../src/entities/physics.js';
import { genOver } from '../../src/world/overworld.js';
import { BU, KL, SOLID, TR, WL } from '../../src/world/tiles.js';

function field() {
  game.S = newSave();
  game.state = 'play';
  Object.assign(game, { parts: [], pick: [], shots: [], ents: [], tm: 0, room: null });
  game.P = { x: 88, y: 88, w: 10, h: 10, inv: 9, roll: 0, atk: 0 };
  game.world = { id: 'feld', ow: true, w: 20, h: 20, t: new Uint8Array(400), chests: [], npcs: [] };
}

test('Fledermäuse fliegen über Büsche und Bäume, nicht durch Häuser und Klippen (#121)', () => {
  for (const [tile, free] of [
    [BU, true],
    [TR, true],
    [WL, false],
    [KL, false],
  ]) {
    field();
    for (let y = 0; y < 20; y++) game.world.t[y * 20 + 7] = tile;
    const bat = mkEnemy('bat', 152, 88),
      slime = mkEnemy('slime', 152, 88);
    for (let i = 0; i < 60; i++) for (const e of [bat, slime]) move(e, -1, 0);
    assert.equal(bat.x < 100, free, `Kachel ${tile}`);
    assert.ok(slime.x > 120, 'der Schleim bleibt davor');
    assert.equal(wallBetween(88, 88, 152, 88, 1), !free, 'Schwert trifft, wo sie fliegt');
  }
});

test('Lumera: jede Fledermaus erreicht Lio in ihrer Nähe (#121)', () => {
  field();
  const w = (game.world = genOver());
  for (const [t, sx, sy] of w.spawns.filter((s) => s[0] === 'bat')) {
    if (SOLID.has(w.t[sy * w.w + sx])) continue;
    const e = mkEnemy(t, sx * 16 + 8, sy * 16 + 8);
    game.P.x = e.x - 60;
    game.P.y = e.y + 50;
    let near = false;
    for (let i = 0; i < 480 && !near; i++) {
      e.anim += 1 / 60;
      updEnemy(e, 1 / 60);
      near = Math.hypot(e.x - game.P.x, e.y - game.P.y) < 14;
    }
    assert.ok(near, `Fledermaus ${sx},${sy} hängt fest`);
  }
});
