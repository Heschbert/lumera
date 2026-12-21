import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { issueUrl } = await import('../../src/ui/report.js');
const tpl = (f) =>
  readFileSync(new URL('../../.github/ISSUE_TEMPLATE/' + f, import.meta.url), 'utf8');

// #98: GitHub verwirft den Text, wenn man erst eine Vorlage wählt. Darum öffnet die Meldung
// direkt die Vorlage und füllt deren Felder; die Feldnamen müssen zur Vorlage passen.
test('Fehlermeldung öffnet die Fehler-Vorlage mit allen Feldern', () => {
  const u = new URL(issueUrl('[Bug] x', 'Text', 'Lumera', 'lumera-save:1:abc', 'bug'));
  const q = u.searchParams;
  assert.equal(q.get('template'), 'bug.yml');
  assert.equal(q.get('labels'), 'bug');
  assert.equal(q.get('was'), 'Text');
  assert.equal(q.get('save'), 'lumera-save:1:abc');
  for (const id of ['was', 'wo', 'save']) assert.match(tpl('bug.yml'), new RegExp(`id: ${id}\\b`));
});

test('Änderung öffnet die Änderungs-Vorlage mit Stufe und Labels', () => {
  const q = new URL(issueUrl('[Änderung] y', 'Idee', 'Lumera', '', 'change', 3)).searchParams;
  assert.equal(q.get('template'), 'aenderung.yml');
  assert.equal(q.get('labels'), 'enhancement,stufe-3');
  const t = tpl('aenderung.yml');
  assert.ok(t.includes('- ' + q.get('stufe')), 'Stufe steht so in der Vorlage');
  for (const id of ['was', 'wo', 'save', 'stufe']) assert.match(t, new RegExp(`id: ${id}\\b`));
});
