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
    pts: 3,
    lifeBonus: 15,
    sparks: 42,
    flames: 2,
    sel: 'bow',
    time: 123.5,
  });
  s.attr.vit = 12;
  s.max = 40 + 12 + 8 + 15;
  s.items.sword = s.items.bow = true;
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
  const old = { ...newSave(), v: 3, tiles: { moss: { [2 * 45 + 7]: 13 }, ash: { 100: 13 } } };
  const s = sanitizeSave(old);
  assert.equal(s.tiles.moss[2 * 60 + 7], 13);
  assert.equal(s.tiles.moss[2 * 45 + 7], undefined);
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
