import test from 'node:test';
import assert from 'node:assert/strict';
import { genOver } from '../../src/world/overworld.js';
import { RUNES } from '../../src/world/regions.js';
import { RH, RW } from '../../src/core/config.js';
import { DUN, charsOf, genDungeon, roomSpawns } from '../../src/world/dungeons.js';
import {
  BLK,
  EIS,
  KSO,
  BO,
  BU,
  CV,
  DRY,
  EN,
  EX,
  GT,
  HOOK_OVER,
  POST,
  REED,
  RK,
  RSEAL,
  RUN,
  SOLID,
  WA,
} from '../../src/world/tiles.js';

/** Begehbare Kacheln mit den angegebenen Fähigkeiten. */
function passable(t, can) {
  if (t === BU || t === REED) return can.sword;
  if (t === DRY) return can.lantern;
  if (t === RK) return can.glove;
  if (t === BO) return can.bombs;
  if (t === WA) return can.fins;
  if (t === GT) return can.gate;
  return !SOLID.has(t);
}

/** Breitensuche über die Oberwelt; liefert ein Set erreichbarer Kachel-Indizes. */
/**
 * Sprünge mit dem Enterhaken: von einer Kachel aus, die in gerader Linie
 * (höchstens 7 Kacheln, nur über Abgrund/Wasser/Boden) auf einen Pfosten
 * zeigt, landet man auf der Kachel vor dem Pfosten.
 */
function hookEdges(w, can) {
  const edges = new Map();
  if (!can.hook) return edges;
  for (let i = 0; i < w.t.length; i++) {
    if (w.t[i] !== POST) continue;
    const px = i % w.w,
      py = (i - px) / w.w;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const land = (py - dy) * w.w + px - dx;
      if (!passable(w.t[land], can)) continue;
      for (let k = 2; k <= 7; k++) {
        const sx = px - dx * k,
          sy = py - dy * k;
        if (sx < 0 || sy < 0 || sx >= w.w || sy >= w.h) break;
        const t = w.t[sy * w.w + sx];
        if (!passable(t, can) && !HOOK_OVER.has(t)) break;
        if (passable(t, can)) {
          const from = sy * w.w + sx;
          if (!edges.has(from)) edges.set(from, []);
          edges.get(from).push(land);
        }
      }
    }
  }
  return edges;
}

function reachable(w, from, can) {
  const hooks = hookEdges(w, can);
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
    for (const j of hooks.get(i) || []) {
      if (!seen.has(j)) {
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
  assert.equal(a.w, 150);
  assert.equal(a.h, 112);
  assert.deepEqual(a.t, b.t);
  assert.deepEqual(a.g, b.g);
});

test('Oberwelt: jeder Abschnitt ist mit den bis dahin verfügbaren Gegenständen erreichbar', () => {
  const w = genOver();
  const entrance = (d) => w.ent.find((e) => e.d === d);
  for (const e of w.ent)
    assert.equal(w.t[e.y * w.w + e.x], e.cave ? CV : RUNES[e.d] ? RSEAL : EN, `Eingang ${e.d}`);

  const start = reachable(w, w.start, {});
  assert.ok(
    near(
      start,
      w,
      w.npcs.find((n) => n.id === 'ysolde'),
    ),
    'Ysolde ohne Gegenstände',
  );

  const base = { sword: true, bombs: true, fins: true };
  const phases = [
    ['moss', { sword: true }],
    ['dune', { sword: true, bombs: true }],
    ['tide', base],
    ['frost', base],
    ['bog', { ...base, hook: true }],
    ['ruin', { ...base, hook: true, lantern: true }],
    ['sky', { ...base, hook: true, lantern: true, glove: true }],
    ['ash', { ...base, bow: true, gate: true }],
  ];
  for (const [d, can] of phases) {
    const r = reachable(w, w.start, can);
    assert.ok(near(r, w, entrance(d)), `Eingang ${d} erreichbar mit ${Object.keys(can)}`);
    for (const [x, y] of RUNES[d] || []) {
      assert.equal(w.t[y * w.w + x], RUN, `Runenstein ${d} ${x},${y}`);
      assert.ok(
        near(r, w, { x, y }),
        `Runenstein ${d} ${x},${y} erreichbar mit ${Object.keys(can)}`,
      );
    }
  }
  // Ohne das jeweilige Werkzeug darf die Region nicht erreichbar sein.
  const gated = [
    ['frost', { sword: true, bombs: true }],
    ['bog', base],
    ['ruin', { ...base, hook: true }],
    ['sky', { ...base, hook: true, lantern: true }],
  ];
  for (const [d, can] of gated) {
    const r = reachable(w, w.start, can);
    assert.ok(!near(r, w, entrance(d)), `Eingang ${d} NICHT erreichbar mit ${Object.keys(can)}`);
  }
  const every = {
    ...base,
    bow: true,
    gate: true,
    hook: true,
    lantern: true,
    glove: true,
    boomerang: true,
  };
  const allR = reachable(w, w.start, every);
  for (const e of w.ent) assert.ok(near(allR, w, e), `Eingang ${e.d} erreichbar`);
  for (const b of w.beacons) assert.ok(near(allR, w, b), `Leuchtfeuer ${b.id} erreichbar`);
  for (const n of w.npcs) assert.ok(near(allR, w, n), `Bewohner ${n.id} erreichbar`);
  for (const c of w.chests) assert.ok(near(allR, w, c), `Truhe ${c.id} erreichbar`);
});

/** Gegenstände, die man beim Betreten des jeweiligen Dungeons sicher hat. */
const ITEMS_BEFORE = {
  moss: ['sword'],
  dune: ['sword', 'bombs'],
  tide: ['sword', 'bombs', 'fins'],
  ash: ['sword', 'bombs', 'fins', 'bow', 'lenses'],
  frost: ['sword', 'bombs', 'fins'],
  bog: ['sword', 'bombs', 'fins', 'hook'],
  ruin: ['sword', 'bombs', 'fins', 'hook', 'lantern'],
  sky: ['sword', 'bombs', 'fins', 'hook', 'lantern', 'glove'],
  mammoth: ['sword', 'bombs'],
  labyr: ['sword', 'bombs'],
  nebel: ['sword', 'bombs'],
  mine: ['sword', 'bombs'],
  plant: ['sword', 'bombs'],
  tv: ['sword', 'bombs'],
  reactor: ['sword', 'bombs'],
};
/** Alle Werkzeuge (für Höhlen, die man zu jeder Zeit wieder besuchen kann). */
const ALL_TOOLS = [
  'sword',
  'bombs',
  'fins',
  'bow',
  'hook',
  'lantern',
  'glove',
  'boomerang',
  'magnet',
  'jet',
  'fire',
  'beam',
  'horn',
  'holo',
  'grav',
];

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
            (d.ty === 'h' && def.main.every((m) => rooms.has(m) && canSolve(m, have))) ||
            (d.ty === 'k' && have.has('bkey')) ||
            (d.ty === 's' && have.has('lenses')) ||
            // Abkürzung: geht nur von der Rückseite (zweiter Raum) auf
            (d.ty === 'z' && from === d.b));
        if (open) {
          rooms.add(rooms.has(d.a) ? d.b : d.a);
          grew = true;
        }
      });
    }
    if (rooms.has(bossRoom)) return true;
    const keyCount = [...rooms]
      .flatMap((r) =>
        loot(r, new Set([...startItems, 'bow', 'lantern', 'hook', 'boomerang', 'magnet', 'jet'])),
      )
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
      assert.ok('olbeqkszh'.includes(ty), `Türtyp ${ty}`);
      const [ax, ay] = a.split(',').map(Number);
      const [bx, by] = b.split(',').map(Number);
      assert.equal(Math.abs(ax - bx) + Math.abs(ay - by), 1, `Tür ${s} verbindet Nachbarn`);
    }
    assert.ok(def.rooms[def.st], 'Startraum existiert');
    if (def.cave) assert.ok(!Object.values(def.rooms).some((r) => r.boss), 'Höhle ohne Boss');
    for (const k of rooms) {
      const r = def.rooms[k];
      if (r.m) {
        assert.equal(r.m.length, 9, `Raum ${k}: 9 Kartenzeilen`);
        for (const row of r.m) {
          assert.equal(row.length, 13, `Raum ${k}: Zeile "${row}" hat 13 Zeichen`);
          for (const ch of row) assert.ok(ch in charsOf(def), `Raum ${k}: Zeichen "${ch}"`);
        }
      }
      if (r.pzChest) assert.ok(r.pz, `Raum ${k}: Rätseltruhe braucht ein Rätsel`);
    }
    if (!def.cave)
      assert.equal(rooms.filter((k) => def.rooms[k].boss).length, 1, 'genau ein Bossraum');
    const w = genDungeon(id);
    assert.equal(w.w, def.gw * 15);
    assert.equal(w.doors.length, def.doors.length);
  });

  if (DUN[id].cave)
    test(`Höhle ${id}: Schatz ist mit allen Werkzeugen erreichbar`, () => {
      const r = DUN[id].rooms[DUN[id].st];
      const have = new Set(ALL_TOOLS);
      const need = r.pzNeed ? r.pzNeed.split('|').some((n) => have.has(n)) : true;
      assert.ok((r.chest || r.pzChest) && need);
    });
  else
    test(`Dungeon ${id}: Bossraum ist lösbar erreichbar`, () => {
      assert.ok(ITEMS_BEFORE[id], `Gegenstände vor ${id} eingetragen`);
      assert.ok(solvable(DUN[id], ITEMS_BEFORE[id]));
    });
}

test('Truhen versperren in keinem Dungeonraum den Weg zwischen den Türen', () => {
  for (const id of Object.keys(DUN)) {
    const w = genDungeon(id);
    for (const k of Object.keys(DUN[id].rooms)) {
      const [rx, ry] = k.split(',').map(Number),
        ox = rx * RW,
        oy = ry * RH;
      const inRoom = (x, y) => x >= ox && x < ox + RW && y >= oy && y < oy + RH;
      const doorT = new Set();
      for (const d of w.doors)
        for (const [x, y] of d.tiles) if (inRoom(x, y)) doorT.add(x + ',' + y);
      const chestT = new Set(
        w.chests
          .map((c) => [Math.floor(c.x), Math.floor(c.y)])
          .filter(([x, y]) => inRoom(x, y))
          .map(([x, y]) => x + ',' + y),
      );
      const pass = (x, y, chests) => {
        const key = x + ',' + y;
        if (!inRoom(x, y)) return false;
        if (doorT.has(key)) return true;
        if (chests && chestT.has(key)) return false;
        const t = w.t[y * w.w + x];
        return t === BLK || t === EIS || t === KSO || t === WA || !SOLID.has(t);
      };
      const reach = (chests) => {
        const st = [...doorT][0];
        const seen = new Set(st ? [st] : []);
        const q = st ? [st.split(',').map(Number)] : [];
        while (q.length) {
          const [x, y] = q.pop();
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const nk = x + dx + ',' + (y + dy);
            if (!seen.has(nk) && pass(x + dx, y + dy, chests)) {
              seen.add(nk);
              q.push([x + dx, y + dy]);
            }
          }
        }
        return seen;
      };
      const free = reach(false),
        withChests = reach(true);
      const cut = [...free].filter((t) => !withChests.has(t) && !chestT.has(t));
      assert.equal(cut.length, 0, `${id} ${k}: Truhe schneidet ${cut.length} Felder ab`);
    }
  }
});

test('Dorf Lumera: jede Figur ist ohne Werkzeug erreichbar (#12)', () => {
  const w = genOver();
  const start = reachable(w, w.start, {});
  const village = w.npcs.filter((n) => n.x > 30 && n.x < 70 && n.y > 45 && n.y < 80);
  assert.ok(
    village.some((n) => n.id === 'hadra'),
    'Hadra fehlt im Dorf',
  );
  for (const n of village) assert.ok(near(start, w, n), `${n.id} bei ${n.x},${n.y} unerreichbar`);
});

test('Gegner starten nie in Wänden oder abgeschnittenen Ecken (#6)', () => {
  for (const id of Object.keys(DUN)) {
    const w = genDungeon(id);
    for (const [k, def] of Object.entries(DUN[id].rooms)) {
      if (!def.e) continue;
      const [rx, ry] = k.split(',').map(Number);
      const spots = roomSpawns(w, k, def.e.length);
      const doors = w.doors.flatMap((d) => d.tiles);
      for (let i = 0; i < w.t.length; i++)
        if (w.t[i] === EX) doors.push([i % w.w, Math.floor(i / w.w)]);
      const inside = ([x, y]) =>
        x > rx * RW && y > ry * RH && x < (rx + 1) * RW - 1 && y < (ry + 1) * RH - 1;
      // Vom Gegner zu Fuß zu einer Tür des Raums
      for (const s of spots) {
        const sx = Math.floor(s[0]),
          sy = Math.floor(s[1]);
        assert.ok(!SOLID.has(w.t[sy * w.w + sx]), `${id} ${k}: Gegner in einer Wand`);
        const seen = new Set([sx + ',' + sy]),
          q = [[sx, sy]];
        let door = false;
        while (q.length && !door) {
          const [x, y] = q.pop();
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const n = [x + dx, y + dy];
            if (doors.some(([a, b]) => a === n[0] && b === n[1])) door = true;
            const t = w.t[n[1] * w.w + n[0]];
            if (!seen.has(n.join()) && inside(n) && (t === WA || t === BLK || !SOLID.has(t))) {
              seen.add(n.join());
              q.push(n);
            }
          }
        }
        assert.ok(door, `${id} ${k}: Gegner bei ${sx},${sy} ist abgeschnitten`);
      }
    }
  }
});
