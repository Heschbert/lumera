import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanName,
  exportText,
  importText,
  newSave,
  sanitizeSave,
  SAVE_VERSION,
} from '../../src/core/save.js';
import { packSave } from '../../src/core/pack.js';
import { chooseBlessing, maxLife, openBlessings } from '../../src/game/progress.js';
import { game } from '../../src/core/state.js';
import { giveGlutklinge, rollItem } from '../../src/game/loot.js';

test('neuer Spielstand ist gültig und bleibt beim Prüfen gleich', () => {
  const s = newSave();
  assert.equal(s.v, SAVE_VERSION);
  assert.deepEqual(sanitizeSave(structuredClone(s)), s);
});

test('Spielstand übersteht JSON-Rundreise mit Fortschritt', () => {
  const s = newSave();
  Object.assign(s, {
    hp: 37,
    lv: 4,
    xp: 12,
    lifeBonus: 15,
    sparks: 42,
    flames: 2,
    sel: 'bow',
    time: 123.5,
  });
  s.max = 40 + 27 + 15;
  s.bless.moss = 0;
  s.talents = { swiftRoll: 3 };
  s.items.sword = s.items.bow = true;
  giveGlutklinge(s);
  s.done.moss = true;
  s.keys.moss = 1;
  s.flags.eyeL = 1;
  s.tiles.over = { 4512: 0 };
  s.pos = { x: 18.5, y: 14.6 };
  assert.deepEqual(sanitizeSave(JSON.parse(JSON.stringify(s))), s);
});

test('Unsinn und Fremdformate werden abgelehnt', () => {
  for (const bad of [null, 1, 'x', [], {}, { items: 'nope' }]) {
    assert.equal(sanitizeSave(bad), null);
  }
  assert.equal(sanitizeSave({ ...newSave(), v: SAVE_VERSION + 1 }), null);
});

test('Werte werden auf gültige Bereiche begrenzt', () => {
  const s = sanitizeSave({
    items: { sword: 'ja', bow: true },
    hp: 1e9,
    max: -5,
    sparks: Infinity,
    bombs: 'viele',
    flames: 7,
    sel: '<img onerror=alert(1)>',
  });
  assert.equal(s.max, 40, 'Maximum kommt aus den Werten, nicht aus dem Spielstand');
  assert.equal(s.hp, 40);
  assert.equal(s.sparks, 0);
  assert.equal(s.bombs, 0);
  assert.equal(s.flames, 3);
  assert.equal(s.sel, 'bombs');
  assert.equal(s.items.sword, false);
  assert.equal(s.items.bow, true);
});

test('keine Prototype-Pollution, keine fremden Felder', () => {
  const raw = JSON.parse(
    '{"items":{},"__proto__":{"evil":1},"flags":{"__proto__":{"evil":1},"ok":1},' +
      '"tiles":{"over":{"12":3,"-1":2,"abc":1,"5":999}},"extra":"weg"}',
  );
  const s = sanitizeSave(raw);
  assert.equal({}.evil, undefined);
  assert.equal(s.extra, undefined);
  assert.deepEqual(s.flags, { ok: 1 });
  assert.deepEqual(s.tiles.over, { 12: 3 });
});

test('v3 → v4: Kachel-Änderungen der verbreiterten Dungeons werden umgerechnet', () => {
  const old = { ...newSave(), v: 3, tiles: { frost: { [2 * 45 + 7]: 13 }, ash: { 100: 13 } } };
  const s = sanitizeSave(old);
  assert.equal(s.tiles.frost[2 * 60 + 7], 13);
  assert.equal(s.tiles.frost[2 * 45 + 7], undefined);
  assert.equal(s.tiles.ash[100], 13, 'Aschenturm bleibt unverändert');
});

test('v4 → v5: alte Großschlüssel-Truhe geöffnet → ein kleiner Schlüssel für den Flügel', () => {
  const old = {
    ...newSave(),
    v: 4,
    opened: { 'frost:0,0': 1, 'bog:0,0': 1, 'bog:3,0:c': 1 },
    bkeys: { frost: 1, bog: 1 },
    keys: { frost: 0 },
  };
  const s = sanitizeSave(old);
  assert.equal(s.keys.frost, 1);
  assert.equal(s.keys.bog || 0, 0, 'Flügel schon geschafft: nichts dazu');
  assert.equal(sanitizeSave(s).keys.frost, 1, 'nur einmal');
});

test('Profile: Name wird bereinigt, Datei hin und zurück', async () => {
  assert.equal(
    cleanName('  Lio\u0007 der Mutige und noch viel mehr Text  '),
    'Lio der Mutige und n',
  );
  assert.equal(cleanName(42), '');
  const S = newSave();
  S.name = 'Testprofil';
  S.lv = 12;
  const back = await importText(exportText(S));
  assert.equal(back.name, 'Testprofil');
  assert.equal(back.lv, 12);
  const packed = await importText(await packSave(S));
  assert.equal(packed.lv, 12, 'gepackter Stand aus einem Fehlerbericht geht auch');
  assert.equal(await importText('kein Spielstand'), null);
  assert.equal(await importText('{"items":3}'), null);
  assert.equal(sanitizeSave({ items: {}, name: { x: 1 } }).name, '');
});

test('Version 8: alte Dorf-Kachelreste fallen weg, der Rest der Oberwelt bleibt', () => {
  const W = 150,
    village = 60 * W + 45,
    far = 20 * W + 100;
  const t = sanitizeSave({ ...newSave(), v: 7, tiles: { over: { [village]: 0, [far]: 0 } } });
  assert.equal(t.tiles.over[village], undefined);
  assert.equal(t.tiles.over[far], 0);
});

test('Spielstand v1 wird auf das aktuelle Format übernommen', () => {
  const v1 = {
    items: { sword: true, bombs: true },
    max: 10,
    hp: 7,
    flames: 1,
    done: { moss: true },
  };
  const s = sanitizeSave(v1);
  assert.equal(s.v, SAVE_VERSION);
  assert.equal(s.lenses, 0);
  assert.equal(s.lifeBonus, 20, 'zwei gefundene Herzen werden zu 20 Leben');
  assert.equal(s.max, 60);
  assert.equal(s.lv, 1);
  assert.equal(s.items.sword, true);
  assert.equal(s.items.hook, false);
  assert.equal(s.swordLv, 1);
  assert.equal(s.armor, 0);
  assert.deepEqual(s.talents, {});
});

test('neue Felder werden begrenzt', () => {
  const s = sanitizeSave({
    v: 6,
    items: {},
    swordLv: 9,
    armor: -3,
    sel: 'glove',
    lv: 99,
    hp: 9999,
  });
  assert.equal(s.swordLv, 3);
  assert.equal(s.armor, 0);
  assert.equal(s.lv, 50);
  assert.equal(s.max, maxLife(s));
  assert.equal(s.hp, s.max, 'Leben nie über dem Maximum');
  assert.equal(s.sel, 'bombs', 'Kraftreif ist passiv und nicht auf B legbar');
});

test('Spielstand v6: Splitter kommen zurück, Talente entfallen seit v11', () => {
  const s = sanitizeSave({
    v: 6,
    items: {},
    shards: 1,
    talents: { quickSpin: 1, luck: 1, foo: 1 },
  });
  assert.deepEqual(s.talents, {}, 'Ränge kommen nur noch aus Flammensegen (#100)');
  assert.equal(s.shards, 4, '1 übrig + 2 + 1 zurück');
  assert.equal(s.skill, null);
  const t = sanitizeSave({ v: 7, items: {}, talents: { bolt: 9 }, skill: 'bolt', lp: -4 });
  assert.equal(t.skill, null, 'ohne Segen keine Fähigkeit');
  assert.equal(t.lp, 0);
});

test('v2-Spielstand: Kachel-Änderungen der Oberwelt werden auf die neue Breite umgerechnet', () => {
  // Kachel (x=63, y=60) in der alten 100er-Breite
  const s = sanitizeSave({
    v: 2,
    items: {},
    tiles: { over: { [60 * 100 + 63]: 0 }, frost: { 5: 13 } },
  });
  assert.deepEqual(Object.keys(s.tiles.over), [String(60 * 150 + 63)]);
  assert.deepEqual(s.tiles.frost, { 5: 13 });
});

test('v8 → v9 → v11: Fenn wird Doggo, andere werden Weggefährten, ihre Ausrüstung kommt zu Lio', () => {
  const item = (kind) => rollItem(3, { kind, r: 1 });
  const [w1, b1, w2, t2] = [item('weapon'), item('body'), item('weapon'), item('amulet')];
  const old = {
    ...newSave(),
    v: 8,
    comp: {
      have: {
        fenn: { lv: 3, eq: { weapon: w1, body: b1, trinket: null } },
        talia: { lv: 2, eq: { weapon: w2, body: null, trinket: t2 } },
      },
      act: 'fenn',
      heart: 'talia',
    },
    inv: [],
    flags: { gone_fenn: 1 },
  };
  const s = sanitizeSave(JSON.parse(JSON.stringify(old)));
  assert.ok(s.comp.have.doggo, 'Doggo fehlt');
  assert.ok(!s.comp.have.fenn && !s.comp.have.talia, 'alte Begleiter laufen noch mit');
  assert.equal(s.comp.act, 'doggo');
  assert.equal(s.comp.heart, '');
  assert.ok(s.flags.ally_talia && s.flags.gone_doggo, 'Flaggen fehlen');
  // v11 (#100): keine Begleiter-Ausrüstung, kein Rucksack – das Beste je Platz trägt Lio
  assert.equal(s.comp.have.doggo.eq, undefined);
  assert.equal(s.eq.body.u, b1.u);
  assert.equal(s.eq.amulet.u, t2.u);
  assert.ok([w1.u, w2.u].includes(s.eq.weapon.u));
  assert.ok(s.sparks > old.sparks, 'die schwächere Waffe wurde zu Funken');
  assert.equal(s.inv, undefined);
});

test('v10 → v11 (#100): vier Plätze, Grundwerte werden Eigenschaften, Segen werden nachgewählt', () => {
  const it = (u, sl, m, r = 1) => ({ u, s: sl, b: 'Teil', n: 'Teil ' + u, lv: 5, r, m });
  const old = {
    ...newSave(),
    v: 10,
    eq: {
      head: it(1, 'head', { def: 4 }),
      weapon: it(2, 'weapon', { dmg: 8, str: 2 }),
      ring1: it(3, 'ring', { crit: 3 }),
      ring2: it(4, 'ring', { crit: 3, luck: 8 }),
    },
    inv: [it(5, 'weapon', { dmg: 4 }), it(6, 'feet', { spd: 4 })],
    talents: { edge: 5 },
    attr: { str: 30, dex: 10, vit: 10, spi: 10 },
    pts: 4,
    done: { moss: true, dune: true },
    sparks: 0,
  };
  delete old.bless;
  const s = sanitizeSave(JSON.parse(JSON.stringify(old)));
  assert.deepEqual(Object.keys(s.eq).sort(), ['amulet', 'body', 'ring', 'weapon']);
  assert.equal(s.eq.weapon.u, 2);
  assert.equal(s.eq.weapon.m.dmg, 8 + 2 * 3, 'Stärke +2 wird +6 % Schwertschaden');
  assert.equal(s.eq.ring.u, 4, 'der stärkere Ring bleibt');
  assert.ok(s.sparks > 0, 'Kopf, Füße, zweiter Ring und alte Waffe werden Funken');
  assert.deepEqual(s.talents, {});
  assert.equal(s.attr, undefined);
  assert.equal(s.pts, undefined);
  game.S = s;
  assert.deepEqual(
    openBlessings(s).map((b) => b.at),
    ['moss', 'dune'],
    'Segen der befreiten Flammen werden nachgewählt',
  );
  assert.ok(chooseBlessing('moss', 1, s));
  assert.deepEqual(s.talents, { heartBloom: 2 });
  assert.equal(sanitizeSave(JSON.parse(JSON.stringify(s))).bless.moss, 1);
});

test('v9 → v10 (#88): Epochen-Dungeons beginnen frisch, besiegte behalten zwei Schlüssel', () => {
  const old = {
    ...newSave(),
    v: 9,
    tiles: { mammoth: { 5: 1 }, frost: { 7: 2 } },
    opened: { 'mammoth:0,0': 1, 'frost:0,1': 1 },
    cleared: { 'labyr:1,1': 1 },
    visited: { 'mammoth:1,2': 1 },
    keys: { mammoth: 1, frost: 1 },
    done: { labyr: true },
  };
  const s = sanitizeSave(old);
  assert.ok(!s.tiles.mammoth && s.tiles.frost, 'Kacheln');
  assert.ok(!s.opened['mammoth:0,0'] && s.opened['frost:0,1'], 'Truhen');
  assert.ok(!s.cleared['labyr:1,1'] && !s.visited['mammoth:1,2'], 'Räume');
  assert.equal(s.keys.mammoth, 0);
  assert.equal(s.keys.labyr, 2);
  assert.equal(s.keys.frost, 1);
});

test('v15 → v16: Düne und Gezeiten ohne Ostflügel, geöffnete Truhen und Siege bleiben', () => {
  const s = sanitizeSave({
    ...newSave(),
    v: 15,
    tiles: { dune: { 5: 1 }, tide: { 9: 1 }, frost: { 7: 2 } },
    opened: { 'dune:2,1': 1 },
    done: { dune: true },
  });
  assert.ok(!s.tiles.dune && !s.tiles.tide && s.tiles.frost);
  assert.ok(s.opened['dune:2,1'] && s.done.dune);
});

test('v16 → v17: Alte Kachel-Änderungen liegen nicht als Wiese im größeren Meer (#122)', () => {
  const at = (x, y) => y * 150 + x;
  const s = sanitizeSave({
    ...newSave(),
    v: 16,
    tiles: { over: { [at(5, 60)]: 1, [at(30, 75)]: 1, [at(60, 60)]: 2 } },
  });
  assert.equal(s.v, SAVE_VERSION);
  assert.deepEqual(s.tiles.over, { [at(60, 60)]: 2 });
});

test('v17 → v18: Größere Zeiten verwerfen alte Kacheln, Karte und Standort, nicht den Fortschritt (#137)', () => {
  const s = sanitizeSave({
    ...newSave(),
    v: 17,
    ep: 'anti',
    pos: { x: 12, y: 30 },
    tiles: { anti: { 700: 0 }, over: { 9000: 0 }, frost: { 7: 2 } },
    visited: { 'o_anti:1,2': 1, 'o:3,3': 1, 'frost:0,1': 1 },
    opened: { 'an:hp': 1 },
    flags: { an_arena: 1 },
  });
  assert.ok(!s.tiles.anti && s.tiles.over && s.tiles.frost, 'Kacheln');
  assert.deepEqual(Object.keys(s.visited).sort(), ['frost:0,1', 'o:3,3']);
  assert.ok(!s.pos && s.ep === 'anti' && s.opened['an:hp'] && s.flags.an_arena);
  const home = sanitizeSave({ ...newSave(), v: 17, pos: { x: 50, y: 60 } });
  assert.deepEqual(home.pos, { x: 50, y: 60 }, 'in Lumera bleibt der Standort');
});

test('In der Nacht der Leere geladen: Das Dorf ist wieder wach, nach der Nacht bleibt alles', () => {
  const s = sanitizeSave({ ...newSave(), flags: { c0_stranger: 1, c0_meet: 1 } });
  assert.ok(!s.flags.c0_stranger && s.flags.c0_meet);
});

test('v25 → v26: Der neue Moostempel beginnt frisch, geholte Truhen bleiben; wer dort war, hat den Waldpfad hinter sich', () => {
  const old = {
    ...newSave(),
    v: 25,
    tiles: { moss: { 7: 2 }, frost: { 7: 2 } },
    opened: { 'moss:0,1': 1, 'moss:2,0': 1, 'moss:0,0': 1 },
    cleared: { 'moss:0,2': 1 },
    visited: { 'moss:1,2': 1 },
    keys: { moss: 1 },
  };
  const s = sanitizeSave(JSON.parse(JSON.stringify(old)));
  assert.ok(!s.tiles.moss && s.tiles.frost);
  assert.deepEqual(Object.keys(s.opened).sort(), ['moss:0,0', 'moss:0,1']);
  assert.ok(!s.cleared['moss:0,2'] && !s.keys.moss && s.flags.c0_wood);
  const won = sanitizeSave({ ...newSave(), v: 25, done: { moss: true } });
  assert.ok(won.keys.moss && won.bkeys.moss && won.cleared['moss:1,1:pz'] && won.flags.c0_wood);
  assert.ok(!sanitizeSave({ ...newSave(), v: 25 }).flags.c0_wood);
});

test('Schwierigkeit gehört zum Spielstand, Unbekanntes wird verworfen (#145)', () => {
  assert.equal(sanitizeSave({ ...newSave(), diff: 'hard' }).diff, 'hard');
  assert.equal(sanitizeSave({ ...newSave(), diff: 'toString' }).diff, null);
  assert.equal(sanitizeSave({ items: {} }).diff, null);
});
