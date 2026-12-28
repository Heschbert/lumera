/** Orte, von denen geredet wird: gebaut, erreichbar und mit den richtigen Leuten (Block „Orte so groß wie die Worte“). */
import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { SOLID } from '../../src/world/tiles.js';
import { genAnti } from '../../src/world/anti.js';
import { genCity } from '../../src/world/city.js';
import { genElec } from '../../src/world/elec.js';
import { genSea } from '../../src/world/sea.js';
import { genSpace } from '../../src/world/space.js';
import { genSteam } from '../../src/world/steam.js';
import { PAD } from '../../src/world/lumen.js';
import { interiorAt } from '../../src/world/interiors.js';
import { BARREL, FRONT_ROW, GUESTS } from '../../src/world/volthafen.js';

/** Felder, die Lio vom Strudel aus ohne Werkzeug erreicht. */
function walk(w) {
  const q = [[Math.floor(w.start.x), Math.floor(w.start.y)]],
    seen = new Set([q[0].join()]);
  for (const [x, y] of q)
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const k = [x + a, y + b].join();
      if (x + a < 0 || y + b < 0 || x + a >= w.w || y + b >= w.h) continue;
      if (seen.has(k) || SOLID.has(w.t[(y + b) * w.w + x + a])) continue;
      seen.add(k);
      q.push([x + a, y + b]);
    }
  return (x, y) => seen.has([Math.floor(x), Math.floor(y)].join());
}

test('Begehbare Räume: Vor jeder Tür in Aurelia, Lumen City und auf dem Mond kann Lio stehen', () => {
  for (const w of [genAnti(), genCity(), genSpace()]) {
    const at = walk(w),
      doors = Object.keys(w.rooms || {});
    assert.ok(doors.length, w.id);
    for (const k of doors) {
      const [x, y] = k.split(',').map(Number);
      assert.ok(at(x, y + 1), `${w.id}: Tür ${k}`);
      assert.ok(interiorAt(w, x, y), `${w.id}: Raum hinter ${k}`);
    }
  }
});

test('Volthafen: Festbühne, Gäste und Armenviertel sind zu Fuß erreichbar', () => {
  const w = genElec(),
    at = walk(w);
  assert.ok(at(FRONT_ROW.x, FRONT_ROW.y));
  assert.ok(at(BARREL.x, BARREL.y + 1));
  assert.ok(w.lm.some((l) => l.k === 'tribune'));
  assert.ok(w.lm.filter((l) => l.k === 'slumhut' || l.k === 'shack').length >= 8);
  for (const n of w.npcs.filter((m) => /^(gast|slum|nora|theo|hanne|lotte|paula|emil)/.test(m.id)))
    assert.ok(at(n.x, n.y), n.id);
  assert.ok(GUESTS.length >= 15);
});

test('Rußheim: vierzig Kreuze, und das zweite Blatt liegt erreichbar dazwischen', () => {
  const w = genSteam(),
    at = walk(w),
    c = w.chests.find((n) => n.id === 'sm:l2');
  assert.equal(w.lm.filter((l) => l.k === 'cross').length, 40);
  assert.ok(at(c.x, c.y));
});

test('Mondstation: Leute, Startknopf und Rakete sind erreichbar; Schiffsfriedhof: die Kiste auch', () => {
  const w = genSpace(),
    at = walk(w);
  assert.ok(at(PAD.x, PAD.rocket.y + 3), 'vor der Rakete');
  for (const n of w.npcs) assert.ok(at(n.x, n.y), n.id);
  for (const k of ['bridge', 'launchpad', 'starfloor', 'landpad'])
    assert.equal(w.lm.filter((l) => l.k === k).length, 1, k);
  const sea = genSea(),
    c = sea.chests.find((q) => q.id === 'se:m2');
  assert.ok(walk(sea)(c.x - 1, c.y), 'Steg zur Seekiste');
  assert.ok(sea.lm.filter((l) => l.k.startsWith('wreck')).length >= 5);
});

test('Kulissen: Jeder Bossraum hat eine, und in der Nordwand steht keine Tür im Weg', async () => {
  const { LAIR_IDS } = await import('../../src/render/lairs.js');
  const { DUN } = await import('../../src/world/dungeons.js');
  const epoch = Object.keys(DUN).filter((id) => DUN[id].boss);
  assert.deepEqual([...LAIR_IDS].sort(), epoch.sort());
  for (const id of epoch) {
    const k = Object.keys(DUN[id].rooms).find((r) => DUN[id].rooms[r].boss),
      [x, y] = k.split(',').map(Number),
      north = `${x},${y - 1}`;
    assert.ok(
      !DUN[id].doors.some((d) => d.includes(north + '>' + k) || d.includes(k + '>' + north)),
      id,
    );
  }
});

test('Kleine Dinge in Dungeons (#147): jeder Stil hat welche, nie an Türen, Truhen oder Rätselteilen', async () => {
  const { decorOf, DECOR_PALS } = await import('../../src/render/decor.js');
  const { DUN, genDungeon } = await import('../../src/world/dungeons.js');
  const { DW, FO } = await import('../../src/world/tiles.js');
  for (const id of Object.keys(DUN)) {
    assert.ok(DECOR_PALS.includes(DUN[id].pal), id);
    const w = genDungeon(id),
      list = decorOf(w);
    assert.ok(list.length >= Object.keys(DUN[id].rooms).length, `${id}: nur ${list.length}`);
    for (const [x, y, , , tile, kind] of list) {
      assert.equal(tile, kind === 'wall' ? DW : FO);
      if (kind === 'wall') continue;
      for (const c of w.chests)
        assert.ok(Math.abs(Math.floor(c.x) - x) > 1 || Math.abs(Math.floor(c.y) - y) > 1, id);
      for (const d of w.doors)
        for (const [a, b] of d.tiles)
          if (w.t[b * w.w + a] !== DW)
            assert.ok(Math.abs(a - x) + Math.abs(b - y) > 1, id + ' Tür');
    }
  }
});

test('Moostempel: Die Bomben stehen im Raum des großen Schlüssels, durch den jeder muss', async () => {
  const { DUN } = await import('../../src/world/dungeons.js');
  const { weakTip } = await import('../../src/entities/bosscore.js');
  const r = Object.values(DUN.moss.rooms).find((q) => q.clear === 'bkey');
  assert.equal(r.chest, 'bombs');
  const { game } = await import('../../src/core/state.js');
  game.S = { items: {} };
  assert.ok(!weakTip('golem'), 'Tipp nennt ein Werkzeug, das fehlt');
  game.S.items.bombs = true;
  assert.match(weakTip('golem'), /Bombe/);
});

test('Halle: An beiden Enden liegt die Tür neben der Kerbe und den Knöpfen, nicht darunter', async () => {
  const { hallMid } = await import('../../src/game/camera.js');
  const VW = 415, // iPhone 12 Pro quer, in Spielpixeln
    W = 480,
    notch = 26,
    keys = 57,
    mid = W / 2,
    at = (x) => hallMid(mid, (W - VW) / 2, x, notch, keys) - VW / 2;
  assert.ok(-at(24) >= 23, 'linke Mauer unter der Kerbe');
  assert.ok(W - at(W - 24) <= VW - keys, 'rechte Tür unter den Knöpfen');
  assert.equal(at(mid), mid - VW / 2);
  assert.equal(hallMid(mid, -10, 0, notch, keys), mid);
});

test('Bärenhöhle: Jeder Raum außer Eishalle und Lager hat sein eigenes Bild', async () => {
  const { CAVE_ROOMS } = await import('../../src/render/bearcave.js');
  const { DUN } = await import('../../src/world/dungeons.js');
  const want = Object.entries(DUN.mammoth.rooms)
    .filter(([, r]) => !r.boss && !r.span && !r.of)
    .map(([k]) => k);
  assert.deepEqual([...CAVE_ROOMS].sort(), want.sort());
});
