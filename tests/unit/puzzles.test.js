import test from 'node:test';
import assert from 'node:assert/strict';
import { DUN } from '../../src/world/dungeons.js';
import { solvePlates } from './sokoban.js';

/** Felder direkt hinter den Türen eines Raums, durch die man hereinkommt. */
function entries(id, k) {
  const out = [];
  for (const s of DUN[id].doors) {
    const [a, rest] = s.split('>');
    const [b, ty] = rest.split(':');
    if (a !== k && b !== k) continue;
    if (ty === 'q') continue; // öffnet sich erst, wenn das Rätsel gelöst ist
    const other = a === k ? b : a;
    const [kx, ky] = k.split(',').map(Number);
    const [ox, oy] = other.split(',').map(Number);
    if (ox < kx) out.push([0, 4]);
    else if (ox > kx) out.push([12, 4]);
    else if (oy < ky) out.push([6, 0]);
    else out.push([6, 8]);
  }
  if (k === DUN[id].st) out.push([6, 8]);
  return out;
}

for (const id of Object.keys(DUN))
  for (const [k, r] of Object.entries(DUN[id].rooms)) {
    if (r.pz !== 'plates' || !r.m) continue;
    const blocks = r.m.join('').split('B').length - 1;
    // Mit vier Blöcken wird die Suche zu groß; diese Räume sind von Hand geprüft.
    if (blocks > 3) continue;
    test(`Schieberätsel ${id} ${k} ist lösbar`, () => {
      const ent = entries(id, k);
      assert.ok(ent.length, 'Raum hat einen Zugang');
      // Die Truhe ($) steht von Anfang an im Weg; die Rätseltruhe (%) erscheint erst danach.
      const m = r.m.map((row) => row.replace('$', '#'));
      assert.ok(solvePlates(m, ent, { glove: id === 'ruin' }), 'keine Lösung gefunden');
    });
  }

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
