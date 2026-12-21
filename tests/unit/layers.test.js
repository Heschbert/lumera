import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

/**
 * Schichtgrenzen (docs/ARCHITECTURE.md, „Schichten“): `world/` und `core/` bleiben frei von DOM,
 * Zeichnen und Spielablauf, damit Karten, Spielstand und Lösbarkeit in Node testbar bleiben.
 * Einzige Ausnahme: `core/save.js` prüft Teile des Spielstands mit den Funktionen ihrer Module.
 */
const SRC = new URL('../../src/', import.meta.url);
const imports = (dir, f) =>
  [
    ...readFileSync(new URL(`${dir}/${f}`, SRC), 'utf8').matchAll(/from '\.\.\/(\w+)\/([\w.]+)'/g),
  ].map((m) => `${m[1]}/${m[2]}`);
const SAVE_DEPS = ['game/progress.js', 'game/loot.js', 'game/companions.js', 'game/choices.js'];

test('world/ importiert nur world/ und core/', () => {
  for (const f of readdirSync(new URL('world', SRC)))
    for (const i of imports('world', f)) assert.ok(/^(world|core)\//.test(i), `world/${f} → ${i}`);
});

test('core/ importiert nur core/ (save.js zusätzlich die Prüffunktionen der Teilsysteme)', () => {
  for (const f of readdirSync(new URL('core', SRC)))
    for (const i of imports('core', f))
      assert.ok(
        i.startsWith('core/') || (f === 'save.js' && SAVE_DEPS.includes(i)),
        `core/${f} → ${i}`,
      );
});

test('Spielstand mit allen Abhängigkeiten lädt ohne DOM', async () => {
  assert.equal(typeof document, 'undefined');
  const m = await import('../../src/core/save.js');
  assert.ok(m.sanitizeSave(m.newSave()));
  for (const d of SAVE_DEPS) await import(`../../src/${d}`);
});
