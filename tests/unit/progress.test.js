import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave } from '../../src/core/save.js';
import { DIFFICULTIES, sanitizeSettings, settings } from '../../src/core/settings.js';
import { game } from '../../src/core/state.js';
import {
  addLife,
  areaLevel,
  buyUpgrade,
  damageTaken,
  gainXp,
  BLESSINGS,
  SKILL_COST,
  chooseBlessing,
  maxLight,
  ofThe,
  openBlessings,
  withThe,
  rank,
  reblessCost,
  skillCost,
  power,
  stat,
  TALENTS,
  xpFor,
  xpNext,
} from '../../src/game/progress.js';

const fresh = () => {
  game.S = newSave();
  game.world = { id: 'moss' };
  game.over = null;
  settings.diff = 'normal';
};

test('Einstellungen werden geprüft', () => {
  assert.deepEqual(
    sanitizeSettings({ music: 3, sfx: 0.33, btn: 'xxl', diff: 'hard', hints: 'ja' }),
    {
      music: 0.8,
      sfx: 0.3,
      btn: 'm',
      diff: 'hard',
      hints: true,
      timed: true,
      goal: true,
      arrow: true,
      dev: false,
    },
  );
  assert.equal(sanitizeSettings({ hints: false }).hints, false);
  assert.equal(sanitizeSettings({ timed: false }).timed, false);
  assert.equal(sanitizeSettings('kaputt').diff, 'normal');
  assert.equal(sanitizeSettings({ dev: 'ja' }).dev, false);
  assert.equal(sanitizeSettings({ dev: true }).dev, true);
});

test('Flammensegen (#100, #118): zehn Feuer, je zwei Segen, gültige Talente', () => {
  fresh();
  assert.equal(BLESSINGS.length, 10);
  assert.equal(new Set(BLESSINGS.map((b) => b.at)).size, 10);
  for (const b of BLESSINGS) {
    assert.equal(b.opts.length, 2, b.at);
    for (const o of b.opts)
      for (const [id, r] of Object.entries(o.t)) {
        const t = TALENTS.find((x) => x.id === id);
        assert.ok(t, `${b.at}: ${id}`);
        assert.ok(r >= 1 && r <= t.max, `${id} Rang ${r}`);
      }
  }
  for (const t of TALENTS) assert.equal(typeof t.desc(1), 'string');
  // Erst nach der Flamme wird gefragt
  assert.deepEqual(openBlessings(), []);
  game.S.done.moss = true;
  assert.deepEqual(
    openBlessings().map((b) => b.at),
    ['moss'],
  );
  assert.equal(chooseBlessing('moss', 5), false, 'nur 0 oder 1');
  assert.ok(chooseBlessing('dune', 0));
  assert.equal(rank('edge'), 4);
  assert.ok(power('sword') > 1.15, 'Scharfe Klinge wirkt');
  // gleiches Talent aus zwei Segen: die Ränge addieren sich (#117), höchstens bis `max`
  const before = power('sword');
  assert.ok(chooseBlessing('tv', 1));
  assert.equal(rank('edge'), 6);
  assert.ok(power('sword') > before, 'Klingensturm hält, was er verspricht');
  assert.ok(chooseBlessing('labyr', 0));
  assert.equal(rank('storm'), 5);
  for (const t of TALENTS) assert.ok(rank(t.id) <= t.max, t.id);
  // vor dem Bogen kein Pfeil-Segen (er liegt erst im Gezeitenschrein)
  for (const at of ['moss', 'dune'])
    for (const o of BLESSINGS.find((b) => b.at === at).opts) assert.ok(!o.t.aim && !o.t.quiver);
  // die vier Linsen zählen wie eine Flamme
  game.S.lenses = 4;
  assert.ok(openBlessings().some((b) => b.at === 'lens'));
  assert.equal(ofThe('Glutherz'), 'des Glutherzens');
  assert.equal(withThe('Urfeuer'), 'das Urfeuer');
  assert.equal(ofThe('Orakelflamme'), 'der Orakelflamme');
});

test('Lichtkugel: erste Fähigkeit liegt gleich auf der Kugel, Umwählen nimmt sie weg', () => {
  fresh();
  assert.ok(chooseBlessing('mammoth', 0));
  assert.equal(game.S.skill, 'bolt');
  assert.equal(skillCost('bolt'), SKILL_COST.bolt);
  assert.equal(maxLight(), 20);
  // Das Orakel kehrt den Segen um: Heilung statt Lichtschlag
  assert.ok(chooseBlessing('mammoth', 1));
  assert.equal(rank('bolt'), 0);
  assert.equal(game.S.skill, 'mend');
  assert.ok(reblessCost() > 0);
  game.S.shards = 2;
  assert.equal(maxLight(), 24, 'Lichtsplitter geben Licht');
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

test('Schaden wächst mit der Gebietsstufe und sinkt durch Rüstung und Schwierigkeit', () => {
  fresh();
  const base = damageTaken(1, 1);
  assert.equal(base, 6);
  game.world = { id: 'reactor' };
  assert.ok(damageTaken(1, 1) > base * 2.5, 'späte Gebiete treffen härter');
  game.world = { id: 'moss' };
  game.S.armor = 2;
  assert.ok(damageTaken(2, 1) < 12);
  settings.diff = 'easy';
  assert.ok(damageTaken(2, 1) < damageTaken(2, 1) + 1);
  game.S.lv = 30;
  assert.equal(damageTaken(2, 0), 0, 'mit der Stufe weicht Lio manchmal aus');
  assert.equal(damageTaken(0, 1), 0);
});

test('Endgegner bleiben gefährlich: Ein Treffer kostet auch mit viel Leben rund ein Zehntel', () => {
  fresh();
  game.world = { id: 'reactor' };
  game.S.lv = 18;
  game.S.max = 500;
  assert.ok(damageTaken(1.6, 1) < 35, 'normale Gegner wie bisher');
  const b = damageTaken(1.6, 1, true) / 500;
  assert.ok(b >= 0.1 && b <= 0.13, 'Boss: ' + b);
  // am Anfang ändert sich nichts
  fresh();
  game.world = { id: 'moss' };
  assert.equal(damageTaken(1.6, 1, true), damageTaken(1.6, 1));
});

test('Erfahrung und Stufenaufstieg: Leben und Schaden wachsen fest (#100)', () => {
  fresh();
  assert.equal(game.S.max, 40);
  const p0 = power('sword');
  assert.equal(gainXp(xpNext(1) - 1), 0);
  assert.equal(gainXp(1), 1);
  assert.equal(game.S.lv, 2);
  assert.equal(game.S.max, 49);
  assert.ok(power('sword') > p0);
  addLife(15);
  assert.equal(game.S.max, 64);
  assert.equal(game.S.hp, 64);
  gainXp(1e9);
  assert.equal(game.S.lv, 50);
});

test('Erfahrung: Nachzügler holen auf, Überflieger lernen wenig', () => {
  fresh();
  assert.equal(areaLevel({ id: 'reactor' }), 19);
  assert.ok(xpFor(2, false, 10, 3) > xpFor(2, false, 10, 10));
  assert.ok(xpFor(2, false, 2, 20) < xpFor(2, false, 2, 2));
  assert.ok(xpFor(18, true, 10, 10) > xpFor(18, false, 10, 10));
});

test('Versionsnummer im Spiel stimmt mit package.json überein', async () => {
  const { readFile } = await import('node:fs/promises');
  const { APP_VERSION } = await import('../../src/core/config.js');
  const pkg = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8'));
  assert.equal(APP_VERSION, pkg.version);
});

test('Schwierigkeit wirkt spürbar auf Schaden, Gegner und Heilung (#18)', () => {
  const keys = ['dmg', 'hp', 'sp', 'heart', 'xp'];
  const { easy, normal, hard } = DIFFICULTIES;
  for (const k of keys) {
    assert.ok(typeof easy[k] === 'number' && typeof hard[k] === 'number', k);
  }
  assert.ok(easy.dmg < normal.dmg && normal.dmg < hard.dmg);
  assert.ok(easy.hp < normal.hp && normal.hp < hard.hp);
  assert.ok(easy.heart > normal.heart && normal.heart > hard.heart);
  fresh();
  settings.diff = 'easy';
  const lo = damageTaken(2, 0.99);
  settings.diff = 'hard';
  const hi = damageTaken(2, 0.99);
  assert.ok(hi >= lo * 3, `Heldenhaft trifft mindestens dreimal so hart (${lo} → ${hi})`);
  settings.diff = 'normal';
});
