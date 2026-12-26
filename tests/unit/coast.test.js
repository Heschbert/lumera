import test from 'node:test';
import assert from 'node:assert/strict';
import { genOver } from '../../src/world/overworld.js';
import { genCity } from '../../src/world/city.js';
import { genSteam } from '../../src/world/steam.js';
import { genSea } from '../../src/world/sea.js';
import { KL, LTR, PLK, SA, SOLID, WA } from '../../src/world/tiles.js';

const w = genOver();
const at = (x, y) => w.t[Math.floor(y) * w.w + Math.floor(x)];
/** Zu Fuß erreichbare Felder ab dem Start, ohne Schwimmen und Werkzeug. */
function walk() {
  const seen = new Set(),
    q = [[Math.floor(w.start.x), Math.floor(w.start.y)]];
  while (q.length) {
    const [x, y] = q.pop(),
      k = x + ',' + y;
    if (seen.has(k) || x < 0 || y < 0 || x >= w.w || y >= w.h) continue;
    if (SOLID.has(at(x, y)) || at(x, y) === WA) continue;
    seen.add(k);
    q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return seen;
}

test('Küste (#106): vom Start aus sind Meer und Strand im Bild', () => {
  // iPhone quer zeigt gut 13 Felder links und 5 Felder unter Lio
  let sea = 0,
    sand = 0;
  for (let y = 58; y <= 69; y++)
    for (let x = 22; x <= 47; x++) {
      if (at(x, y) === WA) sea++;
      if (at(x, y) === SA) sand++;
    }
  assert.ok(sea >= 20, `Wasser im Bild: ${sea}`);
  assert.ok(sand >= 40, `Sand im Bild: ${sand}`);
  assert.equal(at(31, 61), KL, 'Klippe unter dem Leuchtturm');
});

test('Küste (#106): Strand, Leiter, Klippe, Zeitstrudel und Weg ins Moor bleiben zu Fuß erreichbar', () => {
  const seen = walk();
  for (const [x, y, n] of [
    [27, 61, 'Leiter'],
    [27, 63, 'Strand'],
    [30, 60, 'Klippenkante'],
    [24, 60, 'Aldrens Bank'],
    [28, 66, 'Zeitstrudel'],
    [33, 70, 'Boot'],
    [4, 48, 'Wiese im Westen'],
    [12, 75, 'Südstrand zum Moor'],
    [26, 57, 'Waffenübungsplatz'],
  ])
    assert.ok(seen.has(x + ',' + y), n);
  assert.equal(at(27, 62), LTR);
});

test('Küste (#122): das Meer reicht bis an den linken Kartenrand', () => {
  for (let y = 54; y <= 73; y++) assert.equal(at(0, y), WA, 'x 0, y ' + y);
  for (let x = 0; x <= 19; x++) assert.equal(at(x, 66), WA, 'y 66, x ' + x);
});

test('Küste (#106): niemand steht im Wasser oder in der Klippe', () => {
  for (const n of [...w.npcs, ...w.chests, ...w.spawns.map(([id, x, y]) => ({ id, x, y }))]) {
    if (n.x > 40 || n.y < 55 || n.y > 75) continue;
    assert.ok(at(n.x, n.y) !== WA && !SOLID.has(at(n.x, n.y)), n.id);
  }
});

test('Seefahrt (#106): Ankunft am Kai mit Schiffen im Bild, Flaggschiff im Wasser vor der Grotte', () => {
  const m = genSea(),
    ship = (k) => m.lm.find((l) => l.k === k),
    see = (l) => Math.abs(l.x - m.start.x) < 12 && Math.abs(l.y - m.start.y) < 6;
  assert.ok(see(ship('galley')) && see(ship('sloop')), 'zwei Schiffe bei der Ankunft im Bild');
  assert.ok(m.fog[0].x0 - m.start.x < 13, 'Nebelwand bei der Ankunft im Bild');
  const f = ship('flagship'),
    v = m.npcs.find((n) => n.id === 'varga');
  assert.ok(Math.hypot(f.x - v.x, f.y + 1 - v.y) < 4, 'Varga steht am Bug');
  assert.equal(m.t[(f.y + 1) * m.w + 28], WA, 'Wasser neben dem Steg');
  const wreck = ship('wreck'),
    part = m.chests.find((c) => c.id === 'se:m2');
  assert.ok(part.x - (wreck.x + wreck.fw) < 5, 'Kartenteil bei den Wracks');
  assert.equal(
    m.t[(Math.floor(part.y) - 1) * m.w + Math.floor(part.x)],
    PLK,
    'Das Floß legt am Steg an',
  );
});

test('Rußheim und Lumen City (#106): Schlote, Neon und grauer Straßenzug schon bei der Ankunft im Bild', () => {
  const near = (m, k) =>
    m.lm.filter(
      (l) => l.k === k && Math.abs(l.x - m.start.x) < 12 && Math.abs(l.y - m.start.y) < 8,
    );
  const st = genSteam(),
    ci = genCity();
  assert.ok(near(st, 'stack').length >= 4, 'Schornsteine');
  assert.ok(
    st.lm.some((l) => l.k === 'furnace'),
    'Hochofen',
  );
  assert.ok(near(ci, 'neonhouse').length >= 2, 'Neonhäuser');
  assert.ok(ci.grey.x0 - ci.start.x < 12, 'grauer Straßenzug');
  const tower = ci.lm.find((l) => l.k === 'tvtower');
  assert.ok(tower.y * 16 - 128 >= 0, 'Turmspitze liegt auf der Karte');
});
