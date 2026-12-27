import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave } from '../../src/core/save.js';
import { game } from '../../src/core/state.js';
import { settings } from '../../src/core/settings.js';
import { newPlayer } from '../../src/entities/player.js';
import { mkEnemy, updEnemy } from '../../src/entities/enemies.js';
import { hitEnemy } from '../../src/entities/combat.js';
import { SIGN } from '../../src/entities/bossmoves.js';
import { genDungeonFull } from '../../src/game/rooms.js';
import { RH, RW, TS } from '../../src/core/config.js';

/** Bossraum des Dungeons `d` mit Boss `t`; Lio steht unten in der Mitte. */
function arena(d, t) {
  settings.diff = 'normal';
  game.S = newSave();
  game.S.lv = 20;
  game.S.max = game.S.hp = 1e6;
  game.world = genDungeonFull(d);
  const def = game.world.def,
    k = Object.keys(def.rooms).find((r) => def.rooms[r].boss),
    [x, y] = k.split(',').map(Number);
  game.room = { x, y, k, def: def.rooms[k] };
  game.P = newPlayer((x * RW + 7.5) * TS, (y * RH + 8) * TS);
  Object.assign(game, { ents: [], shots: [], pick: [], parts: [], floats: [], tm: 0, mor: null });
  const e = mkEnemy(t, (x * RW + 7.5) * TS, (y * RH + 3.5) * TS);
  game.ents.push(e);
  game.boss = e;
  return e;
}
/** `sec` Sekunden Kampf ohne Gegenwehr; `see` sammelt gesehene Geschosse und Zeichen. */
function run(e, sec) {
  const seen = new Set();
  for (let i = 0; i < sec * 60; i++) {
    game.tm += 1 / 60;
    game.S.hp = 1e6;
    game.P.inv = 0;
    for (const o of [...game.ents]) if (o.hp > 0) updEnemy(o, 1 / 60);
    for (const s of game.shots) {
      seen.add(s.k);
      if (s.warn > 0) s.warn -= 1 / 60;
      else {
        s.life -= 1 / 60;
        s.tick && s.tick(s, 1 / 60);
      }
    }
    game.shots = game.shots.filter((s) => s.life > 0);
    if (e.sg) seen.add(e.sg.arms ? 'steam' : 'dark');
    if (game.ents.some((o) => o.fake)) seen.add('copy');
    assert.ok(Number.isFinite(e.x) && Number.isFinite(game.P.x), 'Platz verloren');
    seen.add('st:' + e.st);
  }
  return seen;
}

const WANT = {
  moss: ['golem', 'dust'],
  mammoth: ['mammoth', 'dark'],
  labyr: ['taurox', 'disc'],
  nebel: ['kraken', 'tentacle'],
  mine: ['automaton', 'steam'],
  plant: ['dynamo', 'arc'],
  tv: ['glitch', 'copy'],
  reactor: ['umbra', 'hole'],
};
for (const [d, [t, sign]] of Object.entries(WANT))
  test(`Boss ${t}: zeigt den Angriff seiner Zeit und kämpft danach weiter`, () => {
    const e = arena(d, t);
    const seen = run(e, 40);
    assert.ok(seen.has(sign), [...seen].join(' '));
    assert.ok(
      [...seen].filter((s) => s.startsWith('st:')).length > 1 || t === 'kraken' || t === 'glitch',
    );
    assert.ok(t === 'glitch' || SIGN[t].cd >= 6, 'Zeichen zu häufig');
  });

test('Schattenbär: Wer am Feuer steht, blendet ihn; die Schwachstelle liegt offen', () => {
  const e = arena('mammoth', 'mammoth');
  SIGN.mammoth.start(e);
  const r = game.room;
  game.P.x = (r.x * RW + 3.5) * TS;
  game.P.y = (r.y * RH + 2.5) * TS;
  for (let i = 0; i < 180 && e.sg; i++) SIGN.mammoth.tick(e, 1 / 60);
  assert.ok(e.open > 0 && e.st === 'stun', 'Feuer blendet nicht');
});

test('Glitch: Kopien zerplatzen beim ersten Treffer und verschwinden mit ihm', () => {
  const e = arena('tv', 'glitch');
  run(e, 6);
  const c = game.ents.filter((o) => o.fake);
  assert.ok(c.length >= 2 && c.every((o) => !o.boss));
  const xp = game.S.xp;
  c[0].inv = 0;
  hitEnemy(c[0], 1, game.P.x, game.P.y, 'sword');
  assert.ok(c[0].hp <= 0 && game.S.xp === xp, 'Kopie gibt Erfahrung');
  e.hp = 0;
  updEnemy(c[1], 1 / 60);
  assert.ok(c[1].hp <= 0, 'Kopie überlebt den Boss');
});

test('Morrhan: Staubfächer, Flammen, Schritt durch den Staub, Innehalten; in Phase 2 erlischt der Boden', () => {
  let e = arena('reactor', 'morrhan');
  let seen = run(e, 30);
  for (const k of ['orb', 'flame', 'claim', 'st:gone', 'st:pause']) assert.ok(seen.has(k), k);
  assert.ok(!seen.has('void'));
  e = arena('reactor', 'morrhan');
  game.mor = { phase: 2, e };
  seen = run(e, 30);
  assert.ok(seen.has('void') && seen.has('st:pause'));
  e.hp = e.max * 0.3;
  run(e, 2);
  assert.ok(e.hummed, 'summt nicht');
});

test('Moosgolem: an der Wand lange benommen und harmlos, in der zweiten Hälfte zwei Sturmläufe', () => {
  const charges = (p2) => {
    const e = arena('moss', 'golem');
    Object.assign(e, { st: 'walk', tt: 0, sgCd: 99, split: 1 });
    if (p2) Object.assign(e, { hp: e.max * 0.4, p2: 1, waveCd: 99 });
    let n = 0,
      last = '';
    for (let i = 0; i < 900 && e.st !== 'stun'; i++) {
      e.sgCd = e.waveCd = 99;
      updEnemy(e, 1 / 60);
      if (e.st === 'charge' && last !== 'charge') n++;
      last = e.st;
    }
    assert.equal(e.st, 'stun');
    assert.ok(e.tt > 2, 'Lücke zu kurz');
    // die Lücke nutzen, ohne bestraft zu werden
    game.shots = [];
    Object.assign(game.P, { x: e.x, y: e.y, inv: 0, roll: 0 });
    game.state = 'play';
    const hp = game.S.hp;
    updEnemy(e, 1 / 60);
    assert.equal(game.S.hp, hp, 'benommen tut er weh');
    return n;
  };
  assert.equal(charges(false), 1);
  assert.equal(charges(true), 2);
});
