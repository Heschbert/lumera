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

test('game/ und entities/ zeichnen nicht und fassen das DOM nicht an (render/ und ui/ tun das)', () => {
  const bad =
    /\b(cx|cv|document|window|localStorage)\.|\bgetContext\(|\bmatchMedia\(|\bel\(|from '\.\.\/ui\/dom\.js'/;
  const bareView = /import \{[^}]*\b(cx|cv)\b[^}]*\} from '\.\.\/render\/view\.js'/;
  for (const dir of ['game', 'entities'])
    for (const f of readdirSync(new URL(dir, SRC))) {
      if (!f.endsWith('.js')) continue;
      const src = readFileSync(new URL(`${dir}/${f}`, SRC), 'utf8');
      const lines = src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*\*)/.test(l));
      const hit = lines.find((l) => bad.test(l));
      assert.ok(!hit, `${dir}/${f}: ${hit && hit.trim()}`);
      assert.ok(!bareView.test(src), `${dir}/${f} holt cx/cv aus render/view.js`);
    }
});
