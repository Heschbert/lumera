import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, sanitizeSave } from '../../src/core/save.js';
import { ANTI_GATE, JUDGE, genAnti } from '../../src/world/anti.js';
import { EPOCHS, applyEpochState, epochOpen, npcShown } from '../../src/world/epochs.js';
import { CAPTAIN, HARBOR, SEA_GATE, genSea, MAP_PARTS } from '../../src/world/sea.js';
import { genOver } from '../../src/world/overworld.js';
import { CITY_GATE, LINA, TERMINAL, genCity } from '../../src/world/city.js';
import { ELEC_GATE, NORA, OPERATOR, SUBSTATION, THEO, genElec } from '../../src/world/elec.js';
import { ENGINEER, LOCO, STEAM_GATE, genSteam } from '../../src/world/steam.js';
import { GREENHOUSE, PILOT, SOLA, SPACE_GATE, genSpace } from '../../src/world/space.js';
import { FLINTS, STONE_GATE, genStone } from '../../src/world/stone.js';
import { BO, BU, EN, PALI, SOLID, VOR, WA } from '../../src/world/tiles.js';
import { SHELLS } from '../../src/game/quests.js';

const passable = (t, can) =>
  t === BU ? can.sword : t === BO ? can.bombs : t === WA ? can.fins : !SOLID.has(t);

function reachable(w, from, can) {
  const start = Math.floor(from.y) * w.w + Math.floor(from.x);
  const seen = new Set([start]);
  const q = [start];
  while (q.length) {
    const i = q.shift(),
      x = i % w.w,
      y = (i - x) / w.w;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w.w || ny >= w.h) continue;
      const j = ny * w.w + nx;
      if (!seen.has(j) && passable(w.t[j], can)) {
        seen.add(j);
        q.push(j);
      }
    }
  }
  return seen;
}
const at = (w, p) => Math.floor(p.y) * w.w + Math.floor(p.x);
/** Kachel selbst oder ein Nachbar erreichbar (Truhen, Eingänge, Bewohner). */
const near = (r, w, p) =>
  [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].some(([dx, dy]) => r.has((Math.floor(p.y) + dy) * w.w + Math.floor(p.x) + dx));

test('Steinzeit: deterministisch, Zeitstrudel am Start, Eingang der Mammuthöhle', () => {
  const a = genStone(),
    b = genStone();
  assert.deepEqual(a.t, b.t);
  assert.equal(a.t[at(a, a.start)], VOR);
  const e = a.ent.find((n) => n.d === 'mammoth');
  assert.equal(a.t[e.y * a.w + e.x], EN);
  for (const [x, y] of STONE_GATE) assert.equal(a.t[y * a.w + x], PALI);
});

test('Steinzeit: Feuersteine und Bewohner mit Schwert und Bomben erreichbar, Höhle erst nach dem Feuer', () => {
  const w = genStone();
  const can = { sword: true, bombs: true };
  const r = reachable(w, w.start, can);
  for (const f of FLINTS) assert.ok(near(r, w, f), `Feuerstein ${f.id}`);
  for (const n of w.npcs) assert.ok(near(r, w, n), `Bewohner ${n.id}`);
  for (const c of w.chests) assert.ok(!SOLID.has(w.t[at(w, c)]), `Truhe ${c.id} frei`);
  const cave = w.ent[0];
  assert.ok(!near(r, w, cave), 'Mammuthöhle vor dem Feuer zu');
  // Ohne Bomben bleibt die Felsnische zu
  const noBomb = reachable(w, w.start, { sword: true });
  assert.ok(!near(noBomb, w, FLINTS[2]), 'Felsnische braucht Bomben');
  // Feuer brennt → Palisade offen
  const S = newSave();
  S.flags.st_fire = 1;
  applyEpochState(w, S);
  const r2 = reachable(w, w.start, can);
  assert.ok(near(r2, w, cave), 'Mammuthöhle nach dem Feuer erreichbar');
  for (const c of w.chests) assert.ok(near(r2, w, c), `Truhe ${c.id} erreichbar`);
});

test('Lumera: Zeitstrudel liegt frei erreichbar am Dorfrand', () => {
  const w = genOver();
  assert.equal(w.t[w.vortex.y * w.w + w.vortex.x], VOR);
  const r = reachable(w, w.start, {});
  assert.ok(r.has(w.vortex.y * w.w + w.vortex.x));
});

test('Spielstand: Epoche wird geprüft übernommen', () => {
  const s = newSave();
  s.ep = 'stone';
  assert.equal(sanitizeSave(JSON.parse(JSON.stringify(s))).ep, 'stone');
  s.ep = 'mars';
  assert.equal(sanitizeSave(JSON.parse(JSON.stringify(s))).ep, 'over');
});

test('Antike: deterministisch, Zeitstrudel, Bronzetor und Eingang zum Tempelberg', () => {
  const a = genAnti(),
    b = genAnti();
  assert.deepEqual(a.t, b.t);
  assert.equal(a.t[at(a, a.start)], VOR);
  const e = a.ent.find((n) => n.d === 'labyr');
  assert.equal(a.t[e.y * a.w + e.x], EN);
  for (const [x, y] of ANTI_GATE) assert.equal(a.t[y * a.w + x], PALI);
});

test('Antike: Bewohner und Stadion erreichbar, Tempelberg erst nach dem Archiv', () => {
  const w = genAnti();
  const can = { sword: true, bombs: true };
  const r = reachable(w, w.start, can);
  for (const n of w.npcs) assert.ok(near(r, w, n), `Bewohner ${n.id}`);
  assert.ok(near(r, w, JUDGE), 'Kampfrichter');
  for (const c of w.chests) assert.ok(!SOLID.has(w.t[at(w, c)]), `Truhe ${c.id} frei`);
  const lab = w.ent[0];
  assert.ok(!near(r, w, lab), 'Tempelberg vor dem Archiv zu');
  const noBomb = reachable(w, w.start, { sword: true });
  assert.ok(
    !near(
      noBomb,
      w,
      w.chests.find((c) => c.id === 'an:hp'),
    ),
    'Grotte braucht Bomben',
  );
  const S = newSave();
  S.flags.an_sealed = 1;
  applyEpochState(w, S);
  const r2 = reachable(w, w.start, can);
  assert.ok(near(r2, w, lab), 'Tempelberg nach dem Archiv erreichbar');
  for (const c of w.chests) assert.ok(near(r2, w, c), `Truhe ${c.id} erreichbar`);
});

test('Epochen: Antike öffnet sich nach der Steinzeit', () => {
  const S = newSave();
  assert.ok(!epochOpen('anti', S));
  S.flags.st_end = 1;
  assert.ok(epochOpen('anti', S));
  assert.equal(EPOCHS.anti.gen().id, 'anti');
});

test('Seefahrt: deterministisch, Zeitstrudel, Schlagbaum und Nebelgrotte', () => {
  const a = genSea(),
    b = genSea();
  assert.deepEqual(a.t, b.t);
  assert.equal(a.t[at(a, a.start)], VOR);
  const e = a.ent.find((n) => n.d === 'nebel');
  assert.equal(a.t[e.y * a.w + e.x], EN);
  for (const [x, y] of SEA_GATE) assert.equal(a.t[y * a.w + x], PALI);
});

test('Seefahrt: Hafen, Bewohner und Kartenteile erreichbar, Grotte erst nach der Überfahrt', () => {
  const w = genSea();
  const can = { sword: true, bombs: true };
  const r = reachable(w, w.start, can);
  for (const n of w.npcs) if (n.id !== 'varga') assert.ok(near(r, w, n), `Bewohner ${n.id}`);
  for (const m of MAP_PARTS) assert.ok(near(r, w, m), `Kartenteil ${m.id}`);
  assert.ok(near(r, w, CAPTAIN) && near(r, w, HARBOR), 'Kapitänin und Hafenmeister');
  for (const c of w.chests) assert.ok(!SOLID.has(w.t[at(w, c)]), `Truhe ${c.id} frei`);
  const cave = w.ent[0];
  assert.ok(!near(r, w, cave), 'Grotte vor der Überfahrt zu');
  const noBomb = reachable(w, w.start, { sword: true });
  assert.ok(
    !near(
      noBomb,
      w,
      w.chests.find((c) => c.id === 'se:hp'),
    ),
    'Felsnische braucht Bomben',
  );
  const S = newSave();
  S.flags.sea_map = 1;
  applyEpochState(w, S);
  assert.ok(
    !near(reachable(w, w.start, can), w, cave),
    'die Karte allein öffnet den Schlagbaum nicht',
  );
  S.flags.sea_sail = 1;
  applyEpochState(w, S);
  const r2 = reachable(w, w.start, can);
  assert.ok(near(r2, w, cave), 'Grotte nach der Überfahrt erreichbar');
  assert.ok(
    near(
      r2,
      w,
      w.npcs.find((n) => n.id === 'varga'),
    ),
    'Varga erreichbar',
  );
  for (const c of w.chests) assert.ok(near(r2, w, c), `Truhe ${c.id} erreichbar`);
  const S2 = newSave();
  S2.flags.ant_end = 1;
  assert.ok(epochOpen('sea', S2) && !epochOpen('sea', newSave()));
});

test('Industrie: deterministisch, Zeitstrudel, Eisentor und Zeche', () => {
  const a = genSteam(),
    b = genSteam();
  assert.deepEqual(a.t, b.t);
  assert.equal(a.t[at(a, a.start)], VOR);
  const e = a.ent.find((n) => n.d === 'mine');
  assert.equal(a.t[e.y * a.w + e.x], EN);
  for (const [x, y] of STEAM_GATE) assert.equal(a.t[y * a.w + x], PALI);
  assert.equal(a.acts[Math.floor(LOCO.x) + ',' + Math.floor(LOCO.y)], 'valve');
});

test('Industrie: Stadt und Bewohner erreichbar, Zeche erst mit Dampf', () => {
  const w = genSteam();
  const can = { sword: true, bombs: true };
  const r = reachable(w, w.start, can);
  for (const n of w.npcs) assert.ok(near(r, w, n), `Bewohner ${n.id}`);
  assert.ok(near(r, w, ENGINEER) && near(r, w, LOCO), 'Ingenieurin und Lok');
  for (const c of w.chests) assert.ok(!SOLID.has(w.t[at(w, c)]), `Truhe ${c.id} frei`);
  const mine = w.ent[0];
  assert.ok(!near(r, w, mine), 'Zeche vor dem Ventil zu');
  const noBomb = reachable(w, w.start, { sword: true });
  assert.ok(
    !near(
      noBomb,
      w,
      w.chests.find((c) => c.id === 'sm:hp'),
    ),
    'Felsnische braucht Bomben',
  );
  const S = newSave();
  S.flags.steam_valve = 1;
  applyEpochState(w, S);
  const r2 = reachable(w, w.start, can);
  assert.ok(near(r2, w, mine), 'Zeche nach dem Ventil erreichbar');
  for (const c of w.chests) assert.ok(near(r2, w, c), `Truhe ${c.id} erreichbar`);
  const S2 = newSave();
  S2.flags.sea_end = 1;
  assert.ok(epochOpen('steam', S2) && !epochOpen('steam', newSave()));
});

test('Elektrizität: deterministisch, Zeitstrudel, Schranke und Kraftwerk', () => {
  const a = genElec(),
    b = genElec();
  assert.deepEqual(a.t, b.t);
  assert.equal(a.t[at(a, a.start)], VOR);
  const e = a.ent.find((n) => n.d === 'plant');
  assert.equal(a.t[e.y * a.w + e.x], EN);
  for (const [x, y] of ELEC_GATE) assert.equal(a.t[y * a.w + x], PALI);
});

test('Elektrizität: Stadt, Umspannwerk und Armenviertel erreichbar, Kraftwerk erst nach dem Schatten', () => {
  const w = genElec();
  const can = { sword: true, bombs: true };
  const r = reachable(w, w.start, can);
  for (const n of w.npcs) assert.ok(near(r, w, n), `Bewohner ${n.id}`);
  assert.ok(near(r, w, NORA) && near(r, w, OPERATOR), 'Edda und Frieda');
  assert.ok(near(r, w, SUBSTATION) && near(r, w, THEO), 'Umspannwerk und Theo');
  for (const c of w.chests) assert.ok(!SOLID.has(w.t[at(w, c)]), `Truhe ${c.id} frei`);
  const plant = w.ent[0];
  assert.ok(!near(r, w, plant), 'Kraftwerk vor dem Schatten zu');
  const noBomb = reachable(w, w.start, { sword: true });
  assert.ok(
    !near(
      noBomb,
      w,
      w.chests.find((c) => c.id === 'el:hp'),
    ),
    'Felsnische braucht Bomben',
  );
  const S = newSave();
  S.flags.el_shade = 1;
  applyEpochState(w, S);
  const r2 = reachable(w, w.start, can);
  assert.ok(near(r2, w, plant), 'Kraftwerk nach dem Schatten erreichbar');
  for (const c of w.chests) assert.ok(near(r2, w, c), `Truhe ${c.id} erreichbar`);
  const S2 = newSave();
  S2.flags.steam_end = 1;
  assert.ok(epochOpen('elec', S2) && !epochOpen('elec', newSave()));
});

test('Moderne: deterministisch, Zeitstrudel, Bauzaun und Fernsehturm', () => {
  const a = genCity(),
    b = genCity();
  assert.deepEqual(a.t, b.t);
  assert.equal(a.t[at(a, a.start)], VOR);
  const e = a.ent.find((n) => n.d === 'tv');
  assert.equal(a.t[e.y * a.w + e.x], EN);
  for (const [x, y] of CITY_GATE) assert.equal(a.t[y * a.w + x], PALI);
  assert.equal(a.acts[Math.floor(TERMINAL.x) + ',' + Math.floor(TERMINAL.y)], 'code');
});

test('Moderne: Stadt und Bewohner erreichbar, Turm erst nach Code und U-Bahn', () => {
  const w = genCity();
  const can = { sword: true, bombs: true };
  const r = reachable(w, w.start, can);
  for (const n of w.npcs) assert.ok(near(r, w, n), `Bewohner ${n.id}`);
  assert.ok(near(r, w, LINA) && near(r, w, TERMINAL), 'Lina und Terminal');
  for (const c of w.chests) assert.ok(!SOLID.has(w.t[at(w, c)]), `Truhe ${c.id} frei`);
  const tower = w.ent[0];
  assert.ok(!near(r, w, tower), 'Turm vor dem Code zu');
  const noBomb = reachable(w, w.start, { sword: true });
  assert.ok(
    !near(
      noBomb,
      w,
      w.chests.find((c) => c.id === 'ci:hp'),
    ),
    'Felsnische braucht Bomben',
  );
  const S = newSave();
  S.flags.city_code = S.flags.ci_metro = 1; // der Bauzaun geht erst nach der U-Bahn auf (game/tube.js)
  applyEpochState(w, S);
  const r2 = reachable(w, w.start, can);
  assert.ok(near(r2, w, tower), 'Turm nach der U-Bahn erreichbar');
  for (const c of w.chests) assert.ok(near(r2, w, c), `Truhe ${c.id} erreichbar`);
  const S2 = newSave();
  S2.flags.elec_end = 1;
  assert.ok(epochOpen('city', S2) && !epochOpen('city', newSave()));
});

test('Zukunft: deterministisch, Zeitstrudel, Luftschleuse und Reaktor', () => {
  const a = genSpace(),
    b = genSpace();
  assert.deepEqual(a.t, b.t);
  assert.equal(a.t[at(a, a.start)], VOR);
  const e = a.ent.find((n) => n.d === 'reactor');
  assert.equal(a.t[e.y * a.w + e.x], EN);
  for (const [x, y] of SPACE_GATE) assert.equal(a.t[y * a.w + x], PALI);
});

test('Zukunft: Station, Gewächshaus und Besatzung erreichbar, Reaktor erst nach Solas Befehl', () => {
  const w = genSpace();
  const can = { sword: true, bombs: true };
  const r = reachable(w, w.start, can);
  for (const n of w.npcs) assert.ok(near(r, w, n), `Besatzung ${n.id}`);
  assert.ok(near(r, w, SOLA) && near(r, w, PILOT), 'Sola und Juri');
  assert.ok(near(r, w, GREENHOUSE), 'Landeplatz im Gewächshaus');
  for (const c of w.chests) assert.ok(!SOLID.has(w.t[at(w, c)]), `Truhe ${c.id} frei`);
  const reactor = w.ent[0];
  assert.ok(!near(r, w, reactor), 'Reaktor vor Solas Befehl zu');
  const noBomb = reachable(w, w.start, { sword: true });
  assert.ok(
    !near(
      noBomb,
      w,
      w.chests.find((c) => c.id === 'sp:hp'),
    ),
    'Felsnische braucht Bomben',
  );
  const S = newSave();
  S.flags.sp_sola = 1;
  applyEpochState(w, S);
  const r2 = reachable(w, w.start, can);
  assert.ok(near(r2, w, reactor), 'Reaktor nach Solas Befehl erreichbar');
  for (const c of w.chests) assert.ok(near(r2, w, c), `Truhe ${c.id} erreichbar`);
  const S2 = newSave();
  S2.flags.city_end = 1;
  assert.ok(epochOpen('space', S2) && !epochOpen('space', newSave()));
});

test('Miras Muscheln: eine pro Epoche, ohne Werkzeuge vom Zeitstrudel aus erreichbar', () => {
  const worlds = [genStone(), genAnti(), genSea(), genSteam(), genElec(), genCity(), genSpace()];
  for (const id of SHELLS) {
    const hits = worlds.flatMap((w) => w.chests.filter((c) => c.id === id).map((c) => [w, c]));
    assert.equal(hits.length, 1, id);
    const [w, c] = hits[0];
    assert.equal(c.it, 'shell');
    assert.ok(!SOLID.has(w.t[at(w, c)]), id + ' liegt in einer Wand');
    assert.ok(near(reachable(w, w.start, { sword: true }), w, c), id + ' nicht erreichbar');
  }
});

test('Zeiten haben Platz und einen eigenen Schnitt (#137)', () => {
  const worlds = [genStone(), genAnti(), genSea(), genSteam(), genElec(), genCity(), genSpace()];
  const spots = {};
  for (const w of worlds) {
    assert.ok(w.w * w.h > 60 * 46 * 1.6, w.id + ' ist zu klein');
    const e = w.ent[0];
    spots[w.id] = [w.vortex, e, ...w.chests.filter((c) => /:(hp|s|o|shell)$/.test(c.id))].map(
      (p) => [p.x / w.w, p.y / w.h],
    );
    // Vor jeder Figur ist Luft: höchstens zwei Nachbarn auf Armlänge (außer in der Festmenge von Volthafen)
    const calm = w.npcs.filter((q) => !q.after && !q.id.startsWith('gast'));
    for (const n of calm) {
      const close = calm.filter((m) => m !== n && Math.hypot(m.x - n.x, m.y - n.y) < 2);
      assert.ok(close.length < 3, `${w.id}: Gedränge bei ${n.id}`);
    }
  }
  // Strudel, Eingang und Truhen liegen in keinen zwei Zeiten gleich
  const ids = Object.keys(spots);
  for (const a of ids)
    for (const b of ids)
      if (a < b)
        for (const i of [0, 1])
          assert.ok(
            Math.hypot(spots[a][i][0] - spots[b][i][0], spots[a][i][1] - spots[b][i][1]) > 0.005,
            `${a} und ${b}: ${i ? 'Eingang' : 'Strudel'} an derselben Stelle`,
          );
  for (const id of ['hp', 's', 'o', 'shell']) {
    const all = worlds
      .map((w) => [w, w.chests.find((c) => c.id.endsWith(':' + id))])
      .filter(([, c]) => c)
      .map(([w, c]) => [w.id, c.x / w.w, c.y / w.h]);
    for (const [i, p] of all.entries())
      for (const q of all.slice(i + 1))
        assert.ok(Math.hypot(p[1] - q[1], p[2] - q[2]) > 0.04, `Truhe ${id}: ${p[0]} wie ${q[0]}`);
  }
});

test('Jedes Bauwerk hat einen eigenen Namen: keine Zeit zeichnet das Haus einer anderen', () => {
  // gewollt in mehreren Zeiten gleich gezeichnet
  const shared = new Set(['fountain', 'lamp', 'stall']);
  const seen = {};
  for (const id in EPOCHS)
    for (const l of EPOCHS[id].gen().lm || []) (seen[l.k] ||= new Set()).add(id);
  const twice = Object.keys(seen).filter((k) => seen[k].size > 1 && !shared.has(k));
  assert.deepEqual(twice, []);
});

test('Nacht der Leere: Nur Aldren, Mira und der Fremde sind draußen', () => {
  const S = newSave(),
    out = () =>
      genOver()
        .npcs.filter((n) => npcShown(n, S))
        .map((n) => n.id)
        .sort();
  const day = out().length;
  S.flags.c0_stranger = 1;
  assert.deepEqual(out(), ['aldren', 'mira', 'morrhan']);
  delete S.flags.c0_stranger;
  S.flags.c0_night = 1;
  assert.ok(out().length > day / 2, 'danach ist das Dorf wieder da');
});
