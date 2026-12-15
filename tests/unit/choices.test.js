import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, sanitizeSave } from '../../src/core/save.js';
import { game } from '../../src/core/state.js';
import {
  balance,
  choose,
  chosen,
  consequence,
  moodOf,
  price,
  remember,
} from '../../src/game/choices.js';
import { maxLife, power } from '../../src/game/progress.js';

const fresh = () => {
  game.S = newSave();
  game.P = null;
  game.comp = null;
  return game.S;
};

test('Entscheidung wird einmal festgehalten und landet im Tagebuch', () => {
  const S = fresh();
  assert.equal(chosen('st_fenn'), undefined);
  assert.equal(choose('st_fenn', 0, { t: 'Falle', k: 'geöffnet', tone: 'mit', light: 1 }), true);
  assert.equal(choose('st_fenn', 1, { t: 'Falle', k: 'weiter', shadow: 1 }), false);
  assert.equal(chosen('st_fenn'), 0);
  assert.equal(S.story.light, 1);
  assert.equal(S.story.shadow, 0);
  assert.equal(S.story.log.length, 1);
  assert.equal(S.story.log[0].ep, 'over');
  consequence('st_fenn', 'Fenn folgt dir.');
  assert.equal(S.story.log[0].out, 'Fenn folgt dir.');
});

test('Figuren merken sich den Ton', () => {
  fresh();
  assert.equal(moodOf('bruk'), '');
  remember('bruk', 'hart');
  remember('bruk', 'mit');
  remember('bruk', 'hart');
  remember('bruk', 'quatsch');
  assert.equal(moodOf('bruk'), 'hart');
});

test('Waage: Licht gibt Leben und Nachlass, Schatten gibt Schaden', () => {
  const S = fresh();
  const life = maxLife(S),
    dmg = power('sword', S);
  assert.equal(balance(S).lean, 'gleich');
  assert.equal(price(100), 100);
  S.story.light = 5;
  assert.equal(balance(S).lean, 'licht');
  assert.ok(maxLife(S) > life);
  assert.equal(price(100), 90);
  assert.equal(price(1), 1);
  S.story.light = 99;
  assert.equal(price(100), 80);
  assert.equal(maxLife(S), Math.round(life * 1.15));
  S.story.light = 0;
  S.story.shadow = 99;
  assert.equal(balance(S).lean, 'schatten');
  assert.ok(Math.abs(power('sword', S) - dmg * 1.3) < 1e-9);
});

test('Tagebuch übersteht Speichern und wird bereinigt', () => {
  const S = fresh();
  choose('st_fenn', 1, { t: 'Falle', k: 'weiter', tone: 'hart', shadow: 1, npc: 'fenn' });
  consequence('st_fenn', 'Allein zurückgelassen.');
  const back = sanitizeSave(JSON.parse(JSON.stringify(S)));
  assert.deepEqual(back.story, S.story);
  const bad = JSON.parse(JSON.stringify(S));
  bad.story.light = 5000;
  bad.story.ch['<x>'] = 1;
  bad.story.log.push({ id: 'nie_gewaehlt', t: 'x', k: 'y' }, 'Unsinn');
  bad.story.mem.fenn.boese = 3;
  const s2 = sanitizeSave(bad);
  assert.equal(s2.story.light, 99);
  assert.equal('<x>' in s2.story.ch, false);
  assert.equal(s2.story.log.length, 1);
  assert.deepEqual(s2.story.mem.fenn, { hart: 1 });
  assert.deepEqual(sanitizeSave({ ...S, story: null }).story.log, []);
});

test('Kapitel 0: Figuren wechseln mit der Nacht, Lumera wird grau', async () => {
  const S = fresh();
  const { genOver } = await import('../../src/world/overworld.js');
  const { epochOpen, greyLevel, npcShown } = await import('../../src/world/epochs.js');
  const w = genOver();
  const ids = () => w.npcs.filter((n) => npcShown(n, S)).map((n) => n.id);
  assert.ok(ids().includes('aldren') && ids().includes('mira'));
  assert.ok(!ids().includes('ysolde') && !ids().includes('morrhan'));
  assert.equal(epochOpen('stone', S), false);
  S.done.moss = true;
  assert.equal(epochOpen('stone', S), false);
  S.flags.c0_stranger = 1;
  assert.ok(ids().includes('morrhan'));
  S.flags.c0_grey = 1;
  assert.ok(ids().includes('mirag') && !ids().includes('mira'));
  S.flags.c0_night = 1;
  assert.ok(ids().includes('ysolde') && !ids().includes('aldren') && !ids().includes('morrhan'));
  assert.equal(epochOpen('stone', S), true);
  assert.equal(greyLevel(S), 0.7);
  S.flags.st_end = S.flags.ant_end = 1;
  assert.ok(Math.abs(greyLevel(S) - 0.5) < 1e-9);
});

test('Kapitel 1: Krohs Entscheidung kostet Leben bis zum Ende des Kapitels', async () => {
  const S = fresh();
  const { maxLife: ml } = await import('../../src/game/progress.js');
  const { fireBurns } = await import('../../src/world/epochs.js');
  const full = ml(S);
  S.flags.st_drain = 1;
  assert.equal(ml(S), Math.round(full * 0.75));
  S.flags.st_end = 1;
  assert.equal(ml(S), full);
  S.flags.st_fire = 1;
  assert.equal(fireBurns(S), true);
  S.flags.st_sab = 1;
  assert.equal(fireBurns(S), false);
  S.done.mammoth = true;
  assert.equal(fireBurns(S), true);
});

test('Kapitel 2: Talias Wunde bleibt, alte Spielstände überspringen die neuen Szenen', async () => {
  const S = fresh();
  const { compStats, joinCompanion } = await import('../../src/game/companions.js');
  joinCompanion('talia', S);
  const full = compStats('talia', S).max;
  S.flags.talia_hurt = 1;
  assert.equal(compStats('talia', S).max, Math.round(full * 0.8));
  const old = newSave();
  old.flags.ant_met = old.flags.ant_games = 1;
  const f = sanitizeSave(JSON.parse(JSON.stringify(old))).flags;
  assert.ok(f.an_spy && f.an_arena && f.an_council && f.an_oracle && f.an_sealed);
  assert.ok(!f.an_pyth, 'Pytheras Entscheidung steht noch aus');
});

test('Kapitel 3: Wer geht, kommt nicht zurück; alte Spielstände öffnen die Grotte', async () => {
  const S = fresh();
  const { joinCompanion, leaveCompanion } = await import('../../src/game/companions.js');
  joinCompanion('talia', S);
  joinCompanion('maren', S);
  S.comp.heart = 'talia';
  assert.equal(leaveCompanion('talia', S), true);
  assert.ok(!S.comp.have.talia && S.comp.heart === '' && S.comp.act === 'maren');
  assert.equal(joinCompanion('talia', S), false, 'Talia kommt nicht zurück');
  const old = newSave();
  old.flags.sea_nav = 1;
  const f = sanitizeSave(JSON.parse(JSON.stringify(old))).flags;
  assert.ok(f.sea_met && f.sea_map && !f.sea_varga);
});

test('Kapitel 4: Liste der Vierzig zählt, alte Spielstände überspringen die Zeugen', async () => {
  const S = fresh();
  const { fortyFound } = await import('../../src/game/quests.js');
  assert.equal(fortyFound(S), 0);
  for (const id of ['sm:l1', 'sm:l2', 'sm:l3']) S.opened[id] = 1;
  assert.equal(fortyFound(S), 3);
  const old = newSave();
  old.flags.steam_valve = 1;
  const f = sanitizeSave(JSON.parse(JSON.stringify(old))).flags;
  assert.ok(f.steam_hid && f.steam_wit && !f.steam_stahl);
});

test('Kapitel 5: Hinweise auf Theo, Kessels Motor, alte Spielstände überspringen den Schatten', async () => {
  const S = fresh();
  const { broHints } = await import('../../src/game/quests.js');
  const { compStats, joinCompanion } = await import('../../src/game/companions.js');
  assert.equal(broHints(S), 0);
  S.flags.el_h1 = S.flags.el_h3 = 1;
  assert.equal(broHints(S), 2);
  joinCompanion('kessel', S);
  const before = compStats('kessel', S);
  S.flags.kessel_motor = 1;
  const after = compStats('kessel', S);
  assert.ok(after.dmg > before.dmg && after.max > before.max, 'Motor macht Kessel stärker');
  const old = newSave();
  old.flags.elec_call = 1;
  const f = sanitizeSave(JSON.parse(JSON.stringify(old))).flags;
  assert.ok(f.el_arr && f.el_ida && f.el_shade && !f.el_edda);
});

test('Kapitel 6: Brick fehlt nach seinem Tod überall, alte Spielstände überspringen das Museum', async () => {
  const S = fresh();
  const { npcShown } = await import('../../src/world/epochs.js');
  const brick = { id: 'brick' };
  assert.ok(npcShown(brick, S));
  S.flags.brick_dead = 1;
  assert.ok(!npcShown(brick, S), 'Brick ist fort');
  const old = newSave();
  old.flags.city_code = 1;
  const f = sanitizeSave(JSON.parse(JSON.stringify(old))).flags;
  assert.ok(f.ci_arr && f.ci_museum && f.ci_brick && !f.ci_sven);
  const glasses = {
    u: 7,
    s: 'head',
    b: 'Sonnenbrille',
    n: 'Bricks Sonnenbrille',
    lv: 5,
    r: 4,
    m: {},
  };
  const { sanitizeItem } = await import('../../src/game/loot.js');
  assert.deepEqual(sanitizeItem(glasses), glasses, 'Sonnenbrille ohne Werte bleibt erhalten');
});

test('Kapitel 7: Enden hängen an Lios Entscheidungen', async () => {
  const S = fresh();
  const { endings, bearers, PAGES } = await import('../../src/game/choices.js');
  assert.deepEqual(endings(S), { dark: false, best: false, normal: true });
  for (const f of [
    'kroh_saved',
    'pyth_saved',
    'varga_alive',
    'stahl_freed',
    'edda_saved',
    'an_proph',
  ])
    S.flags[f] = 1;
  PAGES.forEach((_, i) => (S.flags['page_' + (i + 1)] = 1));
  assert.equal(bearers(S).saved, 5);
  assert.ok(endings(S).best, 'bestes Ende offen');
  S.flags.shade_dead = 1;
  assert.ok(!endings(S).best, 'vernichteter Schatten verhindert das beste Ende');
  const D = fresh();
  for (const f of ['kroh_dead', 'pyth_dead', 'varga_dead', 'stahl_dead', 'edda_dead', 'shade_dead'])
    D.flags[f] = 1;
  assert.ok(endings(D).dark, 'dunkles Ende offen');
  D.flags.no_dark_end = 1;
  assert.ok(!endings(D).dark, 'Umarmung schließt das dunkle Ende aus');
});
