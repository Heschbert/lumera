/** Hallen, Rätselfelder draußen und Spielszenen: lösbar, ohne Sackgasse, jeder Weg führt ans Ziel. */
import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { DUN } from '../../src/world/dungeons.js';
import { EPOCHS } from '../../src/world/epochs.js';
import { HALLS, HH, HW, at } from '../../src/world/halls.js';
import { KITS, solvable } from '../../src/world/kits.js';
import * as cata from '../../src/world/cata.js';
import * as eva from '../../src/world/eva.js';
import * as lore from '../../src/world/lore.js';
import * as roofs from '../../src/world/roofs.js';
import * as storm from '../../src/world/storm.js';
import * as tube from '../../src/world/tube.js';
import * as wood from '../../src/world/wood.js';
import { looksAt } from '../../src/entities/grau.js';
import { SOLID } from '../../src/world/tiles.js';
import { hallDoors, solveHall } from './helpers/halls.js';
import { solveKit } from './helpers/kits.js';

/** Kürzeste Lösung je Halle (Handgriffe). */
const HALL_STEPS = { moss: 6, mammoth: 8, labyr: 9, mine: 10, plant: 17, tv: 16, reactor: 10 };
for (const [id, want] of Object.entries(HALL_STEPS))
  test(`Halle ${id}: lösbar, ohne Sackgasse, der Ausgang ist danach frei`, () => {
    const H = HALLS[id];
    assert.equal(H.m.length, HH);
    for (const r of H.m) assert.equal(r.length, HW, r);
    const [from, ...to] = hallDoors(id, DUN[id].doors);
    assert.equal(H.tile(at(H, from), H.init(), from), '.', 'Eingang frei');
    const s = solveHall(H, from, to);
    assert.equal(s.steps, want);
    assert.equal(s.dead, 0, 'Sackgassen');
    assert.ok(H.won(H.end()));
  });

test('Rätselfelder draußen: von allen Rändern lösbar, der erste Zug ist nie falsch', () => {
  let n = 0;
  for (const E of Object.values(EPOCHS)) {
    const w = E.gen();
    for (const f of w.fields || []) {
      n++;
      assert.equal(f.m.length, 9);
      const s = solveKit(f.id, f.m, [6, 8], f);
      assert.ok(s, `${w.id} ${f.k}: unlösbar`);
      assert.ok(solvable(f.id, f.m, KITS[f.id].init(f.m), 8 * 13 + 6), f.k);
    }
  }
  assert.ok(n >= 1);
});

/** Alle Felder, die Lio in einer Spielszene zu Fuß erreicht; `open` öffnet Felder (Gitter). */
function walk(w, from, open = new Set()) {
  const seen = new Set(),
    todo = [[from.x, from.y]];
  while (todo.length) {
    const [x, y] = todo.pop(),
      k = Math.floor(y) * w.w + Math.floor(x);
    if (seen.has(k) || (SOLID.has(w.t[k]) && !open.has(k))) continue;
    seen.add(k);
    todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return { seen, has: (p) => seen.has(Math.floor(p.y) * w.w + Math.floor(p.x)) };
}

test('Lorenfahrt: ein Weg ohne Kratzer mit allen Verschütteten, auch von jedem Halt aus', () => {
  const V = 128,
    HOP = 0.26,
    px = lore.SEG * 16;
  /** Gleise, auf denen man unbeschadet durchkommt; `all`: Verschüttete sind Pflicht. */
  const run = (from, all) => {
    let at = new Set([1]),
      s0 = from;
    for (const [s, row] of lore.TRACK) {
      assert.equal(row.length, 3);
      if (s <= from) continue;
      const hops = Math.floor((((s - s0) * px) / V - 0.35) / HOP),
        next = new Set();
      const m = row.indexOf('m');
      for (const a of at)
        for (let b = 0; b < 3; b++)
          if (Math.abs(a - b) <= hops && !'#_'.includes(row[b]) && (!all || m < 0 || m === b))
            next.add(b);
      assert.ok(next.size, `Abschnitt ${s}: kein Gleis frei`);
      at = next;
      s0 = s;
    }
  };
  for (const s of lore.STOPS) run(s, false);
  run(0, true);
});

test('Dächer: Mit den Gondeln sind alle Reklamen, Menschen und der Ausstieg erreichbar, ohne sie nicht', () => {
  const w = roofs.genRoofs(),
    open = new Set(),
    r = walk(w, roofs.ROOF_START);
  assert.ok(!r.has(roofs.ROOF_END));
  // Jeder Haken liegt an einem Dach, das man ohne ihn erreicht
  for (const l of roofs.LIFTS) {
    const now = walk(w, roofs.ROOF_START, open);
    assert.ok(now.has({ x: l.x, y: l.y + roofs.CELL }), 'Haken ' + l.c);
    for (const q of l.all)
      for (const [a, b] of [
        [-1, -1],
        [0, -1],
        [-1, 0],
        [0, 0],
      ])
        open.add((q.y + b) * w.w + q.x + a);
  }
  const all = walk(w, roofs.ROOF_START, open);
  for (const p of [...roofs.SIGNS, ...roofs.LOST, roofs.ROOF_END])
    assert.ok(all.has(p), p.x + ',' + p.y);
  assert.equal(roofs.LOST.length, 3);
});

test('U-Bahn: Ausgang, Schlafende und beide Seiten jedes Gleises sind erreichbar; die Suchlichter lassen Lücken', () => {
  const w = tube.genTube(),
    r = walk(w, tube.TUBE_START);
  for (const p of [...tube.SLEEPERS, tube.TUBE_END]) assert.ok(r.has(p), p.x + ',' + p.y);
  assert.equal(tube.SLEEPERS.length, 3);
  for (const x of tube.TRACKS) {
    assert.ok(r.has({ x: x - 2.5, y: 9 }) || r.has({ x: x - 2.5, y: 5 }), 'vor Gleis ' + x);
    assert.ok(r.has({ x: x + 2.5, y: 9 }) || r.has({ x: x + 2.5, y: 5 }), 'hinter Gleis ' + x);
  }
  // Am Startplatz sucht nie eine Drohne
  for (const d of tube.PATROL) assert.ok(d.x - d.rx - 2.2 > tube.TUBE_START.x, 'Drohne am Start');
});

test('Außenbords: Bojen, Tanks, Kapseln und Schleuse liegen im Freien, die Risse nicht auf dem Weg', () => {
  const w = eva.genEva(),
    r = walk(w, w.start);
  for (const p of [...eva.BUOYS, ...eva.TANKS, ...eva.PODS, ...eva.RIFTS, eva.HATCH_EVA])
    assert.ok(r.has(p), p.x + ',' + p.y);
  for (const q of eva.RIFTS) {
    for (const b of eva.BUOYS) assert.ok(Math.hypot(q.x - b.x, q.y - b.y) > 7, 'Boje am Riss');
    // Mindestens ein Weg am Riss vorbei, außerhalb des Sogs
    const free = Array.from({ length: eva.EVA_H }, (_, y) => y + 0.5).filter(
      (y) => Math.abs(y - q.y) > 6.6 && !SOLID.has(w.t[Math.floor(y) * w.w + q.x]),
    );
    assert.ok(free.length >= 3, 'kein Weg am Riss vorbei');
  }
  // Mit den Tanks reicht die Luft auch bei gemächlichem Tempo
  const secs = ((eva.HATCH_EVA.x - eva.BUOYS[0].x) * 16) / 62;
  assert.ok(secs * 1.25 < 46 * (1 + 0.4 * eva.TANKS.length), 'Luft zu knapp');
});

test('Katakomben: Käfige, Schächte und Winde sind erreichbar, die Treppe erst hinter dem Gitter', () => {
  const w = cata.genVault(),
    r = walk(w, cata.VAULT_START),
    open = new Set();
  for (const p of [...cata.CELLS, ...cata.SHAFTS, cata.WINCH, cata.BREACH])
    assert.ok(r.has(p), p.x + ',' + p.y);
  assert.ok(!r.has(cata.STAIRS), 'Treppe ohne Gitter');
  for (const g of cata.BARS)
    for (const [a, b] of [
      [-1, -1],
      [0, -1],
      [-1, 0],
      [0, 0],
    ])
      open.add((g.y + b) * w.w + g.x + a);
  assert.ok(walk(w, cata.VAULT_START, open).has(cata.STAIRS));
  for (const g of cata.WATCH)
    for (const [x, y] of [g.a, g.b]) assert.ok(r.has({ x, y }), 'Wache in der Wand');
});

test('Schneesturm: vom Lager zu allen Feuern und zur Höhle; Schutz liegt auf dem Weg', () => {
  const w = storm.genStorm(),
    seen = new Set(),
    todo = [[storm.TRAIL_START.x, storm.TRAIL_START.y]];
  while (todo.length) {
    const [x, y] = todo.pop(),
      k = Math.floor(y) * w.w + Math.floor(x);
    if (seen.has(k) || SOLID.has(w.t[k])) continue;
    seen.add(k);
    todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  for (const p of [...storm.HEARTHS, ...storm.LAST_FIRES, storm.CAVE, storm.SPEAR])
    assert.ok(seen.has(p.y * w.w + p.x), `${p.x},${p.y}`);
  assert.equal(storm.LAST_FIRES.length, 3);
  let lee = 0;
  for (const k of seen) if (storm.sheltered(w, k % w.w, Math.floor(k / w.w))) lee++;
  assert.ok(lee / seen.size > 0.12, 'Windschatten: ' + lee / seen.size);
});

test('Halt nach einem Rückschlag liegt nie in einer Wand, auch vor den Käfigen der Katakomben', async () => {
  const { halt } = await import('../../src/game/run.js'),
    w = cata.genVault(),
    ok = walk(w, cata.VAULT_START);
  for (const c of cata.CELLS)
    for (const d of [-1.4, 0, 1.4]) {
      const r = { w, at: null };
      halt(r, c.x, c.y + d);
      assert.ok(ok.has(r.at), `${c.x},${c.y + d} → ${r.at.x},${r.at.y}`);
    }
});

test('Waldpfad: Der ganze Weg, Lichtung und Ausgang sind frei; Schwaden und Ereignisse liegen in Reihe', () => {
  const w = wood.genWood(),
    r = walk(w, wood.WOOD_START);
  for (const p of wood.PTS)
    for (const o of [-20, 0, 20])
      assert.ok(r.has({ x: Math.max(1, p.x / 16), y: (p.y + o) / 16 }), `${p.x},${p.y + o}`);
  assert.ok(r.has(wood.GLADE) && r.has(wood.WOOD_END));
  const row = [wood.BANDS[0], wood.FIRST, wood.SECOND, wood.TURN, wood.BANDS[1], wood.GLADE_S];
  for (let i = 1; i < row.length; i++) assert.ok(row[i] - row[i - 1] > 90, 'zu dicht: ' + row);
  // Eine Rolle (61 Pixel) trägt durch jeden Schwaden
  assert.ok(wood.BAND_R * 2 < 40);
});

test('Grauling: Lio sieht, was vor ihm steht, nie zwei Gegner auf beiden Seiten', () => {
  const P = { x: 0, y: 0 };
  for (let dir = 0; dir < 4; dir++) {
    const at = [
      [0, 60],
      [0, -60],
      [-60, 0],
      [60, 0],
    ][dir];
    assert.ok(looksAt({ ...P, dir }, ...at));
    assert.ok(!looksAt({ ...P, dir }, -at[0], -at[1]));
  }
});

test('Wächtertor: vor jedem Endgegner steht eins, nie öffnet es ein gewöhnlicher Schlüssel (#141)', async () => {
  const { bossGate } = await import('../../src/render/bossgate.js'),
    { genDungeon } = await import('../../src/world/dungeons.js');
  for (const id of Object.keys(DUN)) {
    if (!DUN[id].boss || id === 'ash') continue; // Aschenturm: Schattensiegel
    const g = bossGate(genDungeon(id));
    assert.ok(g, id);
    assert.ok(g.d.ty !== 'l' && g.d.ty !== 'o', `${id}: ${g.d.ty}`);
  }
});
