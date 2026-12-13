import test from 'node:test';
import assert from 'node:assert/strict';
import { genOver } from '../../src/world/overworld.js';
import { DUN, ROOM_CHARS, genDungeon } from '../../src/world/dungeons.js';
import { BO, BU, EN, GT, SOLID, WA } from '../../src/world/tiles.js';

/** Begehbare Kacheln mit den angegebenen Fähigkeiten. */
function passable(t, can) {
  if (t === BU) return can.sword;
  if (t === BO) return can.bombs;
  if (t === WA) return can.fins;
  if (t === GT) return can.gate;
  return !SOLID.has(t);
}

/** Breitensuche über die Oberwelt; liefert ein Set erreichbarer Kachel-Indizes. */
function reachable(w, from, can) {
  const seen = new Set();
  const start = Math.floor(from.y) * w.w + Math.floor(from.x);
  const queue = [start];
  seen.add(start);
  while (queue.length) {
    const i = queue.shift();
    const x = i % w.w;
    const y = (i - x) / w.w;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w.w || ny >= w.h) continue;
      const j = ny * w.w + nx;
      if (!seen.has(j) && passable(w.t[j], can)) {
        seen.add(j);
        queue.push(j);
      }
    }
  }
  return seen;
}

const near = (set, w, p) =>
  [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].some(([dx, dy]) => set.has((Math.floor(p.y) + dy) * w.w + Math.floor(p.x) + dx));

test('Oberwelt wird deterministisch erzeugt', () => {
  const a = genOver();
  const b = genOver();
  assert.equal(a.w, 100);
  assert.equal(a.h, 76);
  assert.deepEqual(a.t, b.t);
  assert.deepEqual(a.g, b.g);
});

test('Oberwelt: jeder Abschnitt ist mit den bis dahin verfügbaren Gegenständen erreichbar', () => {
  const w = genOver();
  const entrance = (d) => w.ent.find((e) => e.d === d);
  for (const e of w.ent) assert.equal(w.t[e.y * w.w + e.x], EN, `Eingang ${e.d}`);

  const start = reachable(w, w.start, {});
  assert.ok(
    near(
      start,
      w,
      w.npcs.find((n) => n.id === 'ysolde'),
    ),
    'Ysolde ohne Gegenstände',
  );

  const phases = [
    ['moss', { sword: true }],
    ['dune', { sword: true, bombs: true }],
    ['tide', { sword: true, bombs: true, fins: true }],
    ['ash', { sword: true, bombs: true, fins: true, bow: true, gate: true }],
  ];
  for (const [d, can] of phases) {
    const r = reachable(w, w.start, can);
    assert.ok(near(r, w, entrance(d)), `Eingang ${d} erreichbar mit ${Object.keys(can)}`);
  }
  const all = reachable(w, w.start, phases.at(-1)[1]);
  for (const n of w.npcs) assert.ok(near(all, w, n), `Bewohner ${n.id} erreichbar`);
  for (const c of w.chests) assert.ok(near(all, w, c), `Truhe ${c.id} erreichbar`);
});

/** Gegenstände, die man beim Betreten des jeweiligen Dungeons sicher hat. */
const ITEMS_BEFORE = {
  moss: ['sword'],
  dune: ['sword', 'bombs'],
  tide: ['sword', 'bombs', 'fins'],
  ash: ['sword', 'bombs', 'fins', 'bow', 'lenses'],
};

/**
 * Prüft, ob der Bossraum erreichbar ist – über alle Reihenfolgen, in denen
 * kleine Schlüssel ausgegeben werden können (Tiefensuche; die Dungeons sind klein).
 * Schlüssel liegen in Truhen (`chest`) oder erscheinen nach dem Leeren (`clear`).
 */
function solvable(def, startItems) {
  const doors = def.doors.map((s) => {
    const [a, rest] = s.split('>');
    const [b, ty, need] = rest.split(':');
    return { a, b, ty, need };
  });
  /** Kann das Rätsel eines Raums mit diesen Gegenständen gelöst werden? */
  const canSolve = (r, have) => {
    const need = def.rooms[r].pzNeed;
    return !need || need.split('|').some((n) => have.has(n));
  };
  const loot = (r, have) =>
    [
      def.rooms[r].chest,
      def.rooms[r].clear,
      def.rooms[r].pz && canSolve(r, have) ? def.rooms[r].pzChest : null,
    ].filter(Boolean);
  const bossRoom = Object.keys(def.rooms).find((k) => def.rooms[k].boss);
  const seen = new Set();

  const explore = (opened) => {
    const rooms = new Set([def.st]);
    const have = new Set(startItems);
    let grew = true;
    while (grew) {
      grew = false;
      for (const r of rooms) loot(r, have).forEach((it) => have.add(it));
      doors.forEach((d, i) => {
        if (rooms.has(d.a) === rooms.has(d.b)) return;
        const from = rooms.has(d.a) ? d.a : d.b;
        const open =
          (!d.need || have.has(d.need)) &&
          (d.ty === 'o' ||
            opened.has(i) ||
            (d.ty === 'b' && have.has('bombs')) ||
            (d.ty === 'e' && have.has('bow')) ||
            (d.ty === 'q' && def.rooms[from].pz && canSolve(from, have)) ||
            (d.ty === 'k' && have.has('bkey')) ||
            (d.ty === 's' && have.has('lenses')));
        if (open) {
          rooms.add(rooms.has(d.a) ? d.b : d.a);
          grew = true;
        }
      });
    }
    if (rooms.has(bossRoom)) return true;
    const keyCount = [...rooms]
      .flatMap((r) => loot(r, new Set([...startItems, 'bow', 'lantern', 'hook', 'boomerang'])))
      .filter((it) => it === 'key').length;
    if (keyCount - opened.size <= 0) return false;
    return doors.some((d, i) => {
      if (d.ty !== 'l' || opened.has(i) || rooms.has(d.a) === rooms.has(d.b)) return false;
      const next = new Set([...opened, i]);
      const id = [...next].sort().join();
      if (seen.has(id)) return false;
      seen.add(id);
      return explore(next);
    });
  };
  return explore(new Set());
}

for (const id of Object.keys(DUN)) {
  test(`Dungeon ${id}: Aufbau ist konsistent`, () => {
    const def = DUN[id];
    const rooms = Object.keys(def.rooms);
    for (const k of rooms) {
      const [x, y] = k.split(',').map(Number);
      assert.ok(x >= 0 && y >= 0 && x < def.gw && y < def.gh, `Raum ${k} im Raster`);
    }
    for (const s of def.doors) {
      const [a, rest] = s.split('>');
      const [b, ty] = rest.split(':');
      assert.ok(rooms.includes(a) && rooms.includes(b), `Tür ${s} verbindet echte Räume`);
      assert.ok('olbeqks'.includes(ty), `Türtyp ${ty}`);
      const [ax, ay] = a.split(',').map(Number);
      const [bx, by] = b.split(',').map(Number);
      assert.equal(Math.abs(ax - bx) + Math.abs(ay - by), 1, `Tür ${s} verbindet Nachbarn`);
    }
    assert.ok(def.rooms[def.st], 'Startraum existiert');
    for (const k of rooms) {
      const r = def.rooms[k];
      if (r.m) {
        assert.equal(r.m.length, 9, `Raum ${k}: 9 Kartenzeilen`);
        for (const row of r.m) {
          assert.equal(row.length, 13, `Raum ${k}: Zeile "${row}" hat 13 Zeichen`);
          for (const ch of row) assert.ok(ch in ROOM_CHARS, `Raum ${k}: Zeichen "${ch}"`);
        }
      }
      if (r.pzChest) assert.ok(r.pz, `Raum ${k}: Rätseltruhe braucht ein Rätsel`);
    }
    assert.equal(rooms.filter((k) => def.rooms[k].boss).length, 1, 'genau ein Bossraum');
    const w = genDungeon(id);
    assert.equal(w.w, def.gw * 15);
    assert.equal(w.doors.length, def.doors.length);
  });

  test(`Dungeon ${id}: Bossraum ist lösbar erreichbar`, () => {
    assert.ok(solvable(DUN[id], ITEMS_BEFORE[id]));
  });
}
