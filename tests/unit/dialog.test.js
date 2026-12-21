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
