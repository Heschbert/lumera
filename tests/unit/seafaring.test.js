/** Seefahrt als Spielszenen: Floß, Überfahrt, Flutkammer, Nebelgänger, Duell mit Varga und alte Spielstände. */
import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, sanitizeSave } from '../../src/core/save.js';
import { game } from '../../src/core/state.js';
import { mkEnemy } from '../../src/entities/enemies.js';
import { hitEnemy } from '../../src/entities/combat.js';
import { newPlayer } from '../../src/entities/player.js';
import { genDuelDeck } from '../../src/game/varga.js';
import { DUN, genDungeon } from '../../src/world/dungeons.js';
import { genSea } from '../../src/world/sea.js';
import { BASIN, BASIN_MAP } from '../../src/world/tide.js';
import { BU, FO, PLK, SOLID, WA } from '../../src/world/tiles.js';
import { BUOYS, CASTAWAYS, GHOSTS, GOAL, START, genVoyage } from '../../src/world/voyage.js';
import { RAFT, RAFT_AT } from '../../src/world/wrecks.js';
import { KITS, solvable } from '../../src/world/kits.js';
import { solveKit } from './helpers/kits.js';

test('Floß: mit fünf Stößen am Steg; das Becken im Hafen entspricht der Karte', () => {
  const s = solveKit('horn', RAFT.m, [0, 8]);
  assert.equal(s?.steps, 5);
  const w = genSea();
  RAFT.m.slice(0, RAFT.h).forEach((row, y) =>
    [...row].forEach((c, x) => {
      const t = w.t[(RAFT.oy + y) * w.w + RAFT.ox + x];
      assert.equal(t === WA, c !== 'o', `Feld ${x},${y}`);
    }),
  );
  assert.equal(RAFT.m[RAFT_AT.y - RAFT.oy][RAFT_AT.x - RAFT.ox], 'D');
  const c = w.chests.find((q) => q.id === 'se:m2');
  assert.deepEqual([c.x, c.y, c.hidden], [RAFT_AT.x + 0.5, RAFT_AT.y + 0.5, 'raft']);
  assert.equal(w.t[(RAFT_AT.y - 1) * w.w + RAFT_AT.x], PLK, 'vom Steg aus zu öffnen');
});

test('Überfahrt: Der Rumpf kommt vom Hafen zum Flaggschiff, zu allen Bojen und Schiffbrüchigen', () => {
  const w = genVoyage(),
    // so breit wie der Rumpf: ringsum ein Feld Wasser
    free = (x, y) =>
      [-1, 0, 1].every((a) => [-1, 0, 1].every((b) => w.t[(y + b) * w.w + x + a] === WA));
  const seen = new Set(),
    todo = [[START.x, START.y]];
  while (todo.length) {
    const [x, y] = todo.pop(),
      k = y * w.w + x;
    if (seen.has(k) || !free(x, y)) continue;
    seen.add(k);
    todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  for (const p of [GOAL, ...BUOYS, ...CASTAWAYS, ...GHOSTS])
    assert.ok(seen.has(p.y * w.w + p.x), `${p.x},${p.y}`);
  assert.equal(CASTAWAYS.length, 4);
});

test('Flutkammer: zwei Felder ein Raum, ein trockener Weg vor und nach der Flut, lösbar', () => {
  const w = genDungeon('nebel'),
    walk = (wet) => {
      const seen = new Set(),
        todo = [[3 * 15 + 7, 2 * 11 + 1]];
      while (todo.length) {
        const [x, y] = todo.pop(),
          k = x + ',' + y,
          pool = x >= BASIN.ox && x < BASIN.ox + BASIN.w && y >= BASIN.oy && y < BASIN.oy + BASIN.h;
        if (seen.has(k) || y < 23 || SOLID.has(w.t[y * w.w + x]) || (wet && pool)) continue;
        seen.add(k);
        todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
      return seen.has(4 * 15 + 7 + ',23');
    };
  assert.equal(DUN.nebel.rooms['4,2'].of, '3,2');
  assert.ok(walk(false), 'trocken von Tür zu Tür');
  assert.ok(!walk(true), 'die Flut trennt die Ufer');
  for (let y = 0; y < BASIN.h; y++)
    for (let x = 0; x < BASIN.w; x++)
      assert.equal(w.t[(BASIN.oy + y) * w.w + BASIN.ox + x], FO, 'der Grund ist frei');
  assert.equal(solveKit('horn', BASIN_MAP, [0, 0])?.steps, 6);
  // Es gibt keinen „Raum neu“-Knopf: Kein Stoß darf in eine Sackgasse führen
  noDeadEnd(BASIN_MAP);
  noDeadEnd(RAFT.m);
});

/** Von jeder erreichbaren Stellung führt noch ein Weg zum Ziel. */
function noDeadEnd(m) {
  const K = KITS.horn,
    seen = new Set(),
    todo = [K.init(m)];
  while (todo.length) {
    const s = todo.pop(),
      k = s.b.join();
    if (seen.has(k) || K.won(m, s)) continue;
    seen.add(k);
    assert.ok(solvable('horn', m, s, 0), 'Sackgasse bei ' + k);
    for (let d = 0; d < 4; d++) {
      const t = K.act(m, s, 0, d);
      if (t) todo.push({ b: t.b });
    }
  }
}

const stage = () => {
  game.S = newSave();
  game.S.items.sword = true;
  game.world = genDuelDeck();
  game.P = newPlayer(100, 100);
  game.ents = [];
};

test('Nebelgänger: Hiebe gehen durch den Nebel, das Horn bläst ihn frei, nach dem Ausfall ist er offen', () => {
  stage();
  const e = mkEnemy('mist', 120, 100),
    hp = e.hp;
  hitEnemy(e, 2, 100, 100, 'sword');
  assert.equal(e.hp, hp, 'im Nebel');
  e.inv = 0;
  hitEnemy(e, 1, 100, 100, 'horn');
  assert.ok(e.bare > 0);
  const now = e.hp;
  e.inv = 0;
  hitEnemy(e, 2, 100, 100, 'sword');
  assert.ok(e.hp < now, 'freigeblasen');
  const f = mkEnemy('mist', 120, 100);
  f.st = 'rest';
  hitEnemy(f, 2, 100, 100, 'sword');
  assert.ok(f.hp < f.max, 'ausgepumpt');
});

test('Varga: Deckung hält von vorn, nicht von hinten, und das Horn bricht sie', () => {
  stage();
  const at = (st) => Object.assign(mkEnemy('varga', 120, 100), { st, tt: 1, la: Math.PI });
  const front = at('guard');
  hitEnemy(front, 2, 100, 100, 'sword');
  assert.equal(front.hp, front.max);
  assert.equal(front.st, 'wind', 'sie stößt sofort nach');
  const back = at('guard');
  hitEnemy(back, 2, 140, 100, 'sword');
  assert.ok(back.hp < back.max);
  const horn = at('guard');
  hitEnemy(horn, 1, 100, 100, 'horn', 0);
  assert.equal(horn.st, 'open');
});

test('Vargas Deck: vom Einstieg führt ein Weg zu ihr, die Masten geben Deckung', () => {
  const w = genDuelDeck();
  assert.ok([PLK, BU].includes(w.t[Math.floor(w.start.y) * w.w + Math.floor(w.start.x)]));
  assert.equal(w.t[7 * w.w + 15], PLK);
  assert.equal(w.lm.filter((l) => l.k === 'deckpost').length, 4);
});

test('v18 → v19: Schlagbaum bleibt offen, wo er offen war; das Horn wird nachgereicht', () => {
  const at = (flags) => sanitizeSave({ ...newSave(), v: 18, flags });
  assert.ok(at({ sea_met: 1, sea_map: 1 }).flags.sea_sail);
  assert.ok(at({ sea_met: 1 }).items.horn && !at({ sea_met: 1 }).flags.sea_sail);
  assert.ok(!at({}).items.horn);
  assert.ok(!sanitizeSave({ ...newSave(), flags: { sea_met: 1, sea_map: 1 } }).flags.sea_sail);
});
