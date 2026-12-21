import test from 'node:test';
import assert from 'node:assert/strict';
import { DUN } from '../../src/world/dungeons.js';
import { entries, plateRooms, plateSolvable } from './helpers/plates.js';

// Räume mit bis zu drei Blöcken; vier Blöcke in puzzles-big.test.js (läuft parallel).
for (const room of plateRooms().filter((p) => p.blocks <= 3))
  test(`Schieberätsel ${room.id} ${room.k} ist lösbar`, () => {
    assert.equal(plateSolvable(room), true);
  });

test('Schieberätsel: keine zwei Räume mit derselben Karte (#23)', () => {
  const seen = new Map();
  for (const id of Object.keys(DUN))
    for (const [k, r] of Object.entries(DUN[id].rooms)) {
      if (r.pz !== 'plates' || !r.m) continue;
      const key = r.m.join('/');
      assert.ok(!seen.has(key), `${id} ${k} gleicht ${seen.get(key)}`);
      seen.set(key, `${id} ${k}`);
    }
});

test('Flügel: jeder Dungeon außer dem Aschenturm hat vier Spalten', () => {
  for (const id of ['moss', 'dune', 'tide', 'frost', 'bog', 'ruin', 'sky']) {
    assert.equal(DUN[id].gw, 4, id);
    const boss = DUN[id].doors.find((d) => d.split('>').some((p) => p.startsWith('1,0')));
    assert.ok(boss.endsWith(':k'), `${id}: Bosstür braucht den großen Schlüssel (${boss})`);
  }
});

/** Felder, die Lio von den Zugängen aus zu Fuß erreicht (ohne Abgründe, Wasser, Blöcke). */
function reachable(m, ent, glove) {
  const walk = (c) => '._%$'.includes(c) || (glove && c === 'R');
  const seen = new Set(ent.map(([x, y]) => y * 13 + x));
  const st = [...seen];
  while (st.length) {
    const p = st.pop();
    const x = p % 13,
      y = (p - x) / 13;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx > 12 || ny > 8 || seen.has(ny * 13 + nx)) continue;
      if (walk(m[ny][nx])) (seen.add(ny * 13 + nx), st.push(ny * 13 + nx));
    }
  }
  return seen;
}

test('Fackel- und Kristallrätsel: jedes Ziel ist von einem erreichbaren Feld aus zu treffen', () => {
  const bad = [];
  for (const id of Object.keys(DUN))
    for (const [k, r] of Object.entries(DUN[id].rooms)) {
      if ((r.pz !== 'torches' && r.pz !== 'crystal') || !r.m) continue;
      const ent = entries(id, k);
      const seen = reachable(r.m, ent, id === 'ruin');
      const target = r.pz === 'torches' ? 't' : 'C';
      // Fernwaffen treffen über Abgründe und Wasser hinweg in gerader Linie
      const ranged = /bow|boomerang|hook/.test(r.pz === 'crystal' ? r.pzNeed || '' : '');
      const clear = (c) => '._%$O~'.includes(c);
      for (let y = 0; y < 9; y++)
        for (let x = 0; x < 13; x++) {
          if (r.m[y][x] !== target) continue;
          let ok = false;
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ])
            for (let s = 1; s < 13 && !ok; s++) {
              const nx = x + dx * s,
                ny = y + dy * s;
              if (nx < 0 || ny < 0 || nx > 12 || ny > 8) break;
              if (seen.has(ny * 13 + nx)) ok = true;
              else if (!ranged || !clear(r.m[ny][nx])) break;
            }
          if (!ok) bad.push(`${id} ${k} ${target}@${x},${y}`);
        }
    }
  assert.deepEqual(bad, []);
});
