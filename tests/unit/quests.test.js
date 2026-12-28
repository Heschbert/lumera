import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave } from '../../src/core/save.js';
import {
  CHAPTERS,
  QUESTS,
  chapterTally,
  curProgress,
  mainProgress,
  questStatus,
  storyShare,
} from '../../src/game/quests.js';
import { DUN } from '../../src/world/dungeons.js';
import { EPOCHS, EPOCH_ENDS } from '../../src/world/epochs.js';

/** Spielstand, in dem jede Bedingung erfüllt ist: jede Flagge, jeder Fund, alles erledigt. */
function everything() {
  const all = new Proxy({}, { get: (t, k) => (typeof k === 'string' ? 1 : undefined) });
  const S = newSave();
  // Zähler und Stufen (Schwertstufe, Rüstung, Funken …) auf viel
  for (const [k, v] of Object.entries(S)) if (typeof v === 'number') S[k] = 99;
  S.bless = { moss: 0, dune: 1, mammoth: 0, labyr: 1 };
  return { ...S, flags: all, done: all, opened: all, items: all, cleared: all, beacons: all };
}

test('Aufgaben: eindeutige Ids, jeder Schritt mit Text und Bedingung', () => {
  const ids = new Set();
  for (const q of QUESTS) {
    assert.ok(q.id && !ids.has(q.id), `doppelte oder leere Id: ${q.id}`);
    ids.add(q.id);
    assert.ok(q.title && q.steps.length, `${q.id}: Titel oder Schritte fehlen`);
    for (const st of q.steps) {
      assert.ok(st.text, `${q.id}: Schritt ohne Text`);
      assert.equal(typeof st.done, 'function', `${q.id}: ${st.text}`);
    }
  }
});

test('Aufgaben: Zielorte sind Dungeons oder Felder innerhalb der Welt', () => {
  const S = newSave();
  for (const q of QUESTS) {
    const ep = q.ep || 'over';
    const w = ep === 'over' ? { w: 150, h: 112 } : EPOCHS[ep].gen();
    for (const st of q.steps) {
      const at = typeof st.at === 'function' ? st.at(S) : st.at;
      if (!at || at === 'vortex') continue;
      if (typeof at === 'string') {
        assert.ok(DUN[at], `${q.id}: Ziel ${at}`);
      } else {
        const [x, y] = at;
        assert.ok(x >= 0 && y >= 0 && x < w.w && y < w.h, `${q.id}: ${at} außerhalb von ${ep}`);
      }
    }
  }
});

test('Aufgaben: jede ist abschließbar (keine Bedingung widerspricht dem vollen Spielstand)', () => {
  const st = questStatus(everything());
  const open = st.filter((q) => !q.finished).map((q) => `${q.id}: ${q.steps[q.current].text}`);
  assert.deepEqual(open, []);
});

test('Epochen: je eine Aufgabe mit `ep`, `prev` zeigt auf die vorige Epoche', () => {
  const order = Object.keys(EPOCHS);
  for (const ep of order.slice(1)) {
    const qs = QUESTS.filter((q) => q.ep === ep);
    assert.equal(qs.length, 1, `${ep}: ${qs.length} Aufgaben`);
    if (qs[0].prev) assert.ok(order.includes(qs[0].prev), `${ep}: prev ${qs[0].prev}`);
  }
  assert.equal(EPOCH_ENDS.length, order.length - 1);
});

test('Aufgaben folgen dem Spielstand', () => {
  const S = newSave();
  let main = questStatus(S).find((q) => q.id === 'main');
  assert.equal(main.current, 0);
  S.items.sword = true;
  S.done.moss = true;
  main = questStatus(S).find((q) => q.id === 'main');
  assert.equal(main.current, 2);
  assert.equal(new Set(QUESTS.map((q) => q.id)).size, QUESTS.length);
});

test('Hauptgeschichte: Kapitel, Kurzziel und Kartenort für jeden Schritt', () => {
  const S = newSave();
  let mp = mainProgress(S);
  assert.equal(mp.done, 0);
  assert.equal(mp.ch, 0);
  assert.deepEqual(mp.cur.at, [33.5, 62.5]);
  for (const st of mp.steps) {
    assert.ok(st.short.length <= 30, 'Kurzziel zu lang: ' + st.short);
    assert.ok(st.ch >= 0 && st.ch < CHAPTERS.length);
    assert.ok(st.at, 'kein Kartenort: ' + st.text);
  }
  S.items.sword = true;
  Object.assign(S.done, { moss: 1, dune: 1, tide: 1 });
  mp = mainProgress(S);
  assert.equal(mp.ch, 0);
  assert.equal(mp.cur.short, 'Zurück zu Aldren');
  // Nach der Nacht der Leere: Kapitel 1, erst zum Zeitstrudel, dann die Steinzeit-Aufgabe
  S.flags.c0_night = 1;
  mp = mainProgress(S);
  assert.equal(mp.ch, 1);
  assert.equal(mp.cur.at, 'vortex');
  S.flags.ep_stone = 1;
  mp = mainProgress(S);
  assert.equal(mp.ch, 1);
  assert.equal(mp.cur.short, 'Zu Ula');
  assert.equal(curProgress(S, 'over').cur.short, 'Zum Zeitstrudel');
  assert.equal(curProgress(S, 'stone').cur.short, 'Zu Ula');
  for (const f of ['st_end', 'ant_end', 'sea_end', 'steam_end', 'elec_end', 'city_end'])
    S.flags[f] = 1;
  S.flags.ep_space = 1;
  assert.equal(mainProgress(S).ch, 7);
});

test('Kapitelzählung: nie 0/0, fertige Epochen zählen voll (#51)', async () => {
  const s = newSave();
  const t = chapterTally(s);
  assert.equal(t.length, CHAPTERS.length);
  for (const [a, b] of t) assert.ok(b > 0 && a <= b);
  s.flags.st_end = 1;
  const [a, b] = chapterTally(s)[1];
  assert.equal(a, b);
  assert.ok(storyShare(s) > 0 && storyShare(s) < 1);
});

test('Fundorte warten auf ihren Auftrag (#130)', async () => {
  await import('./helpers/dom-stub.js');
  const { chestWaits } = await import('../../src/world/epochs.js');
  const { WAITS } = await import('../../src/game/riddles.js');
  let n = 0;
  for (const ep of ['stone', 'sea', 'steam'])
    for (const c of EPOCHS[ep].gen().chests.filter((q) => q.need)) {
      const S = newSave();
      n++;
      assert.ok(chestWaits(c, S), c.id);
      if (!c.hidden) assert.ok(WAITS[c.rz || c.run], `${c.id}: ohne Satz`);
      S.flags[c.need] = 1;
      assert.ok(!chestWaits(c, S), c.id);
    }
  assert.equal(n, 9);
});

test('Nebenaufgaben sagen, von wem und wozu (#130)', () => {
  for (const q of QUESTS.filter((x) => !x.main && !x.ep))
    assert.ok(q.from && q.why, `${q.id}: from oder why fehlt`);
});
