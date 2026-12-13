import test from 'node:test';
import assert from 'node:assert/strict';
import { SAVE_VERSION, newSave, sanitizeSave } from '../../src/core/save.js';
import { sanitizeSettings, settings } from '../../src/core/settings.js';
import { game } from '../../src/core/state.js';
import {
  addHeartPiece,
  buyUpgrade,
  damageTaken,
  learnTalent,
  stat,
  TALENTS,
} from '../../src/game/progress.js';
import { CHAPTERS, QUESTS, mainProgress, questStatus } from '../../src/game/quests.js';

const fresh = () => {
  game.S = newSave();
  settings.diff = 'normal';
};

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
  assert.equal(s.max, 10);
  assert.equal(s.items.sword, true);
  assert.equal(s.items.hook, false);
  assert.equal(s.swordLv, 1);
  assert.equal(s.armor, 0);
  assert.deepEqual(s.talents, {});
});

test('neue Felder werden begrenzt', () => {
  const s = sanitizeSave({ items: {}, swordLv: 9, armor: -3, hpieces: 12, sel: 'glove' });
  assert.equal(s.swordLv, 3);
  assert.equal(s.armor, 0);
  assert.equal(s.hpieces, 3);
  assert.equal(s.sel, 'bombs', 'Kraftreif ist passiv und nicht auf B legbar');
});

test('Einstellungen werden geprüft', () => {
  assert.deepEqual(
    sanitizeSettings({ music: 3, sfx: 0.33, btn: 'xxl', diff: 'hard', hints: 'ja' }),
    { music: 0.8, sfx: 0.3, btn: 'm', diff: 'hard', hints: true, goal: true, dev: false },
  );
  assert.equal(sanitizeSettings({ hints: false }).hints, false);
  assert.equal(sanitizeSettings('kaputt').diff, 'normal');
  assert.equal(sanitizeSettings({ dev: 'ja' }).dev, false);
  assert.equal(sanitizeSettings({ dev: true }).dev, true);
});

test('Talente kosten Splitter und wirken', () => {
  fresh();
  assert.equal(stat.maxBombs(), 30);
  assert.ok(learnTalent('bombBag'), 'ohne Splitter nicht lernbar');
  game.S.shards = 3;
  assert.equal(learnTalent('bombBag'), null);
  assert.equal(game.S.shards, 2);
  assert.equal(stat.maxBombs(), 50);
  assert.ok(learnTalent('bombBag'), 'nicht doppelt');
  assert.equal(new Set(TALENTS.map((t) => t.id)).size, TALENTS.length, 'eindeutige IDs');
});

test('Schmied: Stufen kosten Erz und Funken', () => {
  fresh();
  assert.ok(buyUpgrade('sword'));
  Object.assign(game.S, { ore: 10, sparks: 500 });
  assert.equal(buyUpgrade('sword'), null);
  assert.equal(stat.swordBonus(), 1);
  assert.equal(buyUpgrade('sword'), null);
  assert.equal(stat.swordBonus(), 2);
  assert.ok(buyUpgrade('sword'), 'Stufe 3 ist das Maximum');
  assert.equal(game.S.ore, 4);
});

test('Rüstung und Schwierigkeit verringern Schaden', () => {
  fresh();
  assert.equal(damageTaken(2), 2);
  game.S.armor = 1;
  assert.equal(damageTaken(2), 1);
  assert.equal(damageTaken(1), 1);
  settings.diff = 'easy';
  const sum = [1, 1, 1, 1].reduce((a, d) => a + damageTaken(d), 0);
  assert.equal(sum, 2, 'Entspannt halbiert über mehrere Treffer');
});

test('vier Herzteile ergeben ein Herz', () => {
  fresh();
  assert.equal(addHeartPiece(), false);
  addHeartPiece();
  addHeartPiece();
  assert.equal(addHeartPiece(), true);
  assert.equal(game.S.max, 8);
  assert.equal(game.S.hpieces, 0);
});

test('Aufgaben folgen dem Spielstand', () => {
  fresh();
  let main = questStatus(game.S).find((q) => q.id === 'main');
  assert.equal(main.current, 0);
  game.S.items.sword = true;
  game.S.done.moss = true;
  main = questStatus(game.S).find((q) => q.id === 'main');
  assert.equal(main.current, 2);
  assert.equal(new Set(QUESTS.map((q) => q.id)).size, QUESTS.length);
});

test('v2-Spielstand: Kachel-Änderungen der Oberwelt werden auf die neue Breite umgerechnet', () => {
  // Kachel (x=63, y=60) in der alten 100er-Breite
  const s = sanitizeSave({
    v: 2,
    items: {},
    tiles: { over: { [60 * 100 + 63]: 0 }, moss: { 5: 13 } },
  });
  assert.deepEqual(Object.keys(s.tiles.over), [String(60 * 150 + 63)]);
  assert.deepEqual(s.tiles.moss, { 5: 13 });
});

test('Hauptgeschichte: Kapitel, Kurzziel und Kartenort für jeden Schritt', () => {
  const S = newSave();
  let mp = mainProgress(S);
  assert.equal(mp.done, 0);
  assert.equal(mp.ch, 0);
  assert.deepEqual(mp.cur.at, [31.5, 58.5]);
  for (const st of mp.steps) {
    assert.ok(st.short.length <= 30, 'Kurzziel zu lang: ' + st.short);
    assert.ok(st.ch >= 0 && st.ch < CHAPTERS.length);
    assert.ok(st.at, 'kein Kartenort: ' + st.text);
  }
  S.items.sword = true;
  Object.assign(S.done, { moss: 1, dune: 1, tide: 1 });
  mp = mainProgress(S);
  assert.equal(mp.ch, 1);
  assert.equal(mp.cur.at, 'ash');
  Object.assign(S.done, { frost: 1, bog: 1, ruin: 1, sky: 1, ash: 1 });
  Object.assign(S.flags, { gate: 1, sealSeen: 1, sealBroken: 1 });
  mp = mainProgress(S);
  assert.equal(mp.cur, null);
  assert.equal(mp.done, mp.total);
});

test('Versionsnummer im Spiel stimmt mit package.json überein', async () => {
  const { readFile } = await import('node:fs/promises');
  const { APP_VERSION } = await import('../../src/core/config.js');
  const pkg = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8'));
  assert.equal(APP_VERSION, pkg.version);
});
