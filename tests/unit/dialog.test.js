import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

/**
 * Dialog-Diät (#84): höchstens 4 Seiten am Stück. Gezählt werden die Zeichenketten in jedem
 * `say([...])` unter src/game/. Wenn-dann-Alternativen (`...(x ? [..] : [..])`) zählen hier doppelt,
 * deshalb liegt die Grenze bei 6 – eine echte Textwand (7 und mehr Seiten) fällt sofort auf.
 */
const MAX = 6;
const DIR = new URL('../../src/game/', import.meta.url);

function blocks(src) {
  const out = [];
  const re = /\b(say|rest)\(\s*\[/g;
  let m;
  while ((m = re.exec(src))) {
    let i = m.index + m[0].length,
      d = 1,
      n = 0,
      q = null;
    for (; i < src.length && d > 0; i++) {
      const c = src[i];
      if (q) {
        if (c === '\\') i++;
        else if (c === q) ((q = null), d === 1 && n++);
        continue;
      }
      if (c === "'" || c === '"' || c === '`') q = c;
      else if ('[({'.includes(c)) d++;
      else if ('])}'.includes(c)) d--;
    }
    out.push({ line: src.slice(0, m.index).split('\n').length, n });
  }
  return out;
}

test('Dialoge: keine Textwand – höchstens 4 Seiten am Stück (#84)', () => {
  const long = [];
  for (const f of readdirSync(DIR).filter((f) => f.endsWith('.js')))
    for (const b of blocks(readFileSync(new URL(f, DIR), 'utf8')))
      if (b.n > MAX) long.push(`${f}:${b.line} (${b.n})`);
  assert.deepEqual(long, [], 'zu lange Dialogblöcke');
});

test('Spielstart: Vorspann unter einer Minute, höchstens 2 kurze Sätze je Einstellung (game/opening.js)', async () => {
  await import('./helpers/dom-stub.js');
  const { SHOTS } = await import('../../src/game/opening.js');
  assert.ok(SHOTS.reduce((n, s) => n + s.dur, 0) <= 50, 'zu lang');
  for (const s of SHOTS) {
    assert.ok(s.text.length <= 2, s.id);
    s.text.forEach(([at, tx], i) => {
      assert.ok(tx.length <= 90, `${s.id}: ${tx}`);
      const until = s.text[i + 1] ? s.text[i + 1][0] : s.dur;
      assert.ok((until - at) * 24 >= tx.length, `${s.id}: zu kurz zum Lesen`);
    });
  }
  assert.ok(SHOTS.at(-1).live, 'endet im Spiel');
  const src = readFileSync(new URL('../../src/ui/screens.js', import.meta.url), 'utf8');
  const start = src.slice(src.indexOf('function startGame'), src.indexOf('export function ending'));
  for (const b of blocks(start)) assert.ok(b.n <= 1, `startGame: ${b.n} Seiten Begrüßung`);
});

test('Prolog bis zum Auftrag: höchstens 2 Seiten je Block (game/prologue.js, talkAldren)', () => {
  const src = readFileSync(new URL('prologue.js', DIR), 'utf8');
  const part = src.slice(src.indexOf('function talkAldren'), src.indexOf('if (shrineDone(S))'));
  for (const b of blocks(part)) assert.ok(b.n <= 2, `prologue.js talkAldren (${b.n} Seiten)`);
});
