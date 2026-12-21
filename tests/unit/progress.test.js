import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, sanitizeSave } from '../../src/core/save.js';
import { DIFFICULTIES, sanitizeSettings, settings } from '../../src/core/settings.js';
import { game } from '../../src/core/state.js';
import {
  addLife,
  areaLevel,
  buyUpgrade,
  damageTaken,
  gainXp,
  BRANCHES,
  SKILL_COST,
  learnTalent,
  maxLight,
  rank,
  resetTalents,
  restoreTalents,
  skillCost,
  talentFree,
  power,
  spendPoint,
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

test('Talentbaum: Punkte je Stufe und Splitter, Voraussetzungen, Ränge', () => {
  fresh();
  assert.equal(talentFree(), 0);
  assert.ok(learnTalent('edge'), 'ohne Punkt nicht lernbar');
  game.S.shards = 1;
  assert.equal(talentFree(), 1, 'ein Splitter = ein Punkt');
  assert.equal(learnTalent('edge'), null);
  assert.equal(rank('edge'), 1);
  assert.ok(power('sword') > 1.04, 'Scharfe Klinge wirkt');
  gainXp(100000);
  assert.equal(talentFree(), game.S.lv - 1, 'ein Punkt je Stufenaufstieg');
  assert.match(learnTalent('finisher'), /Braucht/, 'erst das Talent darüber');
  assert.match(learnTalent('bombBag'), /Funkenmagnet/);
  assert.equal(learnTalent('magnet'), null);
  for (let i = 0; i < 3; i++) assert.equal(learnTalent('bombBag'), null);
  assert.equal(rank('bombBag'), 3);
  assert.equal(stat.maxBombs(), 50);
  assert.match(learnTalent('bombBag'), /voll/);
  game.S.lv = 3;
  assert.match(learnTalent('storm'), /Stufe 14/);
  assert.equal(new Set(TALENTS.map((t) => t.id)).size, TALENTS.length, 'eindeutige IDs');
  for (const t of TALENTS) {
    assert.ok(
      BRANCHES.some((b) => b.id === t.br),
      t.id,
    );
    if (t.req) assert.ok(TALENTS.find((x) => x.id === t.req).row < t.row, t.id);
    assert.equal(typeof t.desc(1), 'string');
  }
});

test('Lichtkugel: Fähigkeiten kosten Licht, Zurücksetzen kostet Funken', () => {
  fresh();
  game.S.shards = 5;
  assert.equal(learnTalent('bolt'), null);
  assert.equal(game.S.skill, 'bolt', 'erste Fähigkeit liegt gleich auf der Kugel');
  assert.equal(skillCost('bolt'), SKILL_COST.bolt);
  assert.equal(maxLight(), 20);
  game.S.sparks = 5;
  assert.ok(resetTalents(), 'zu wenig Funken');
  game.S.sparks = 100;
  assert.equal(resetTalents(), null);
  assert.equal(game.S.sparks, 80);
  assert.equal(game.S.skill, null);
  assert.equal(talentFree(), 5, 'Punkte bleiben erhalten');
  // Rückgängig (#46: versehentliches Neuordnen beim Orakel)
  const back = sanitizeSave(JSON.parse(JSON.stringify(game.S)));
  assert.equal(back.talentBak.talents.bolt, 1, 'Sicherung übersteht Speichern und Laden');
  assert.equal(restoreTalents(), null);
  assert.equal(rank('bolt'), 1);
  assert.equal(game.S.skill, 'bolt');
  assert.ok(restoreTalents(), 'nur einmal');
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
  assert.ok(damageTaken(1, 1) > base * 3, 'späte Gebiete treffen härter');
  game.world = { id: 'moss' };
  game.S.armor = 2;
  assert.ok(damageTaken(2, 1) < 12);
  settings.diff = 'easy';
  assert.ok(damageTaken(2, 1) < damageTaken(2, 1) + 1);
  game.S.attr.dex = 60;
  assert.equal(damageTaken(2, 0), 0, 'hohes Geschick weicht aus');
  assert.equal(damageTaken(0, 1), 0);
});

test('Erfahrung, Stufenaufstieg und Wertepunkte', () => {
  fresh();
  assert.equal(game.S.max, 40);
  assert.equal(gainXp(xpNext(1) - 1), 0);
  assert.equal(gainXp(1), 1);
  assert.equal(game.S.lv, 2);
  assert.equal(game.S.pts, 5);
  assert.equal(game.S.max, 44);
  assert.ok(spendPoint('vit'));
  assert.equal(game.S.max, 48);
  assert.ok(!spendPoint('nope'));
  const p0 = power('sword');
  spendPoint('str');
  assert.ok(power('sword') > p0);
  addLife(15);
  assert.equal(game.S.max, 63);
  assert.equal(game.S.hp, 63);
  gainXp(1e9);
  assert.equal(game.S.lv, 50);
});

test('Erfahrung: Nachzügler holen auf, Überflieger lernen wenig', () => {
  fresh();
  assert.equal(areaLevel({ id: 'reactor' }), 29);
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
  const keys = ['dmg', 'hp', 'sp', 'heart', 'revive', 'xp'];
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
