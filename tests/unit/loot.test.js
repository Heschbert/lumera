import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, sanitizeSave } from '../../src/core/save.js';
import { game } from '../../src/core/state.js';
import {
  KINDS,
  MODS,
  gear,
  lootText,
  rollItem,
  rollRarity,
  salvageValue,
  takeLoot,
  UNIQUES,
  growUniques,
  pinned,
  swapAlt,
  wearRelic,
} from '../../src/game/loot.js';
import { defense, maxLife, refreshStats } from '../../src/game/progress.js';

/** Fester Zufall für wiederholbare Würfe. */
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

test('Seltenheit: Häufigkeiten und Untergrenze', () => {
  const rnd = seeded(7);
  const n = [0, 0, 0, 0, 0];
  for (let i = 0; i < 20000; i++) n[rollRarity(rnd)]++;
  assert.ok(n[0] > n[1] && n[1] > n[2] && n[2] > n[4], n.join());
  assert.equal(n[3], 0, 'Set-Teile werden noch nicht gewürfelt');
  for (let i = 0; i < 200; i++) assert.ok(rollRarity(rnd, 0, 2) >= 2);
});

test('Gegenstände: jede Art, gültige Werte, wachsen mit der Stufe', () => {
  const rnd = seeded(3);
  for (const kind of KINDS)
    for (const r of [0, 1, 2]) {
      const it = rollItem(10, { rnd, kind, r });
      assert.equal(it.s, kind);
      assert.equal(it.r, r);
      assert.ok(it.n.length > 0);
      for (const [k, v] of Object.entries(it.m)) {
        assert.ok(MODS[k], k);
        assert.ok(Number.isInteger(v) && v > 0, `${k}=${v}`);
      }
    }
  const low = rollItem(1, { rnd: seeded(5), kind: 'weapon', r: 0 }).m.dmg;
  const high = rollItem(30, { rnd: seeded(5), kind: 'weapon', r: 0 }).m.dmg;
  assert.ok(high > low, `${low} < ${high}`);
  const u = rollItem(12, { rnd, r: 4 });
  assert.equal(u.r, 4);
  assert.ok(Object.keys(u.m).length >= 2);
});

/** Einfaches Teil für die Tests. */
const part = (u, m, s = 'body', r = 0) => ({ u, s, b: 'Wams', n: 'Teil ' + u, lv: 5, r, m });

test('Funde (#100, #113): besser wird angelegt, das alte Teil bleibt als Ersatz und jederzeit tauschbar', () => {
  game.S = newSave();
  const S = game.S;
  const base = maxLife(S);
  const armor = part(3, { def: 9, life: 10 });
  let r = takeLoot(armor);
  assert.ok(r.put && !r.old && S.eq.body === armor, 'leerer Platz: anlegen');
  refreshStats(S);
  assert.equal(S.max, base + 10);
  assert.equal(defense(), 9);
  const better = part(5, { def: 30 });
  r = takeLoot(better);
  assert.ok(r.put && S.eq.body === better && S.alt.body === armor, 'altes Teil wird Ersatz');
  assert.equal(S.sparks, 0);
  assert.match(lootText(r), /angelegt/);
  const worse = part(4, { def: 3 });
  r = takeLoot(worse);
  assert.equal(r.where, 'melt', 'schwächer als der Ersatz: Funken');
  assert.equal(S.sparks, salvageValue(worse).sparks);
  // Bosse werfen zwei Teile: beide Plätze behalten ihren Ersatz
  const ring = part(6, { crit: 4, spd: 5 }, 'ring');
  takeLoot(ring);
  takeLoot(part(7, { dmg: 30 }, 'ring'));
  takeLoot(part(8, { def: 60 }));
  assert.ok(S.alt.ring === ring && S.alt.body === better);
  // Tauschen geht hin und zurück und übersteht das Laden
  assert.ok(swapAlt('ring'));
  assert.ok(S.eq.ring === ring && S.alt.ring.u === 7 && pinned('ring'));
  const back = sanitizeSave(JSON.parse(JSON.stringify(S)));
  assert.ok(back.eq.ring.u === 6 && back.alt.ring.u === 7);
  // Selbst gewählt: ein besserer Fund verdrängt das Teil nicht
  r = takeLoot(part(9, { dmg: 60 }, 'ring'));
  assert.ok(r.where === 'alt' && S.eq.ring === ring && S.alt.ring.u === 9);
  // Obergrenzen
  S.eq.ring = { u: 9, s: 'ring', b: 'R', n: 'R', lv: 1, r: 2, m: { spd: 90 } };
  assert.equal(gear(S).spd, MODS.spd.cap);
});

test('Spielstand: Ausrüstung wird geprüft', () => {
  const s = newSave();
  const ok = { u: 5, s: 'ring', b: 'Ring', n: 'Ring', lv: 4, r: 1, m: { crit: 4, life: 6 } };
  s.eq.ring = ok;
  s.eq.weapon = { ...ok, u: 6 }; // falsche Art für den Platz
  s.eq.body = { u: 7, s: 'body', b: 'R', n: 'R', lv: 3, r: 9, m: {} }; // Seltenheit ungültig
  s.eq.amulet = { u: 8, s: 'amulet', b: 'R', n: 'R', lv: 3, r: 1, m: { evil: 9999, life: 1e9 } };
  const out = sanitizeSave(JSON.parse(JSON.stringify(s)));
  assert.equal(out.eq.ring.u, 5);
  assert.equal(out.eq.weapon, null);
  assert.equal(out.eq.body, null);
  assert.deepEqual(out.eq.amulet.m, {}, 'unbekannt und unsinnig groß fallen weg');
});

test('Einzelstücke (#114): nie Funken, nur bei bekannter Figur, jedes einmal, wachsen mit', () => {
  game.S = newSave();
  const S = game.S;
  const rnd = seeded(11);
  assert.equal(rollItem(5, { rnd, r: 4 }).r, 2, 'vor der Nacht kennt Lio noch keine Geschichte');
  S.flags.c0_night = 1;
  const a = rollItem(5, { rnd, r: 4, kind: 'weapon' });
  assert.equal(a.n, 'Aldrens Klinge');
  takeLoot(a);
  assert.equal(rollItem(5, { rnd, r: 4, kind: 'weapon' }).r, 2, 'jedes nur einmal');
  const sp = S.sparks;
  const big = part(50, { dmg: 500 }, 'weapon', 2);
  const r = takeLoot(big);
  assert.ok(r.put && S.relics['Aldrens Klinge'] === a && S.sparks === sp, 'verdrängt: ins Regal');
  const dmg = a.m.dmg;
  S.lv = 20;
  growUniques(S);
  assert.ok(a.lv === 20 && a.m.dmg > dmg, 'wächst mit Lios Stufe');
  const back = sanitizeSave(JSON.parse(JSON.stringify(S)));
  assert.equal(back.relics['Aldrens Klinge'].lv, 20);
  assert.ok(wearRelic('Aldrens Klinge'));
  assert.ok(S.eq.weapon === a && S.alt.weapon === big && !S.relics['Aldrens Klinge']);
  // schwächer als das Angelegte: ebenfalls ins Regal, nicht zu Funken
  S.eq.amulet = part(51, { life: 900 }, 'amulet', 2);
  const m = rollItem(20, { rnd, r: 4, kind: 'amulet' });
  assert.equal(takeLoot(m).where, 'relic');
  for (const u of UNIQUES) assert.ok(u.f, u.n);
});
