import './helpers/dom-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

const { issueTitle, issueUrl } = await import('../../src/ui/report.js');

// #104, #105: Mit Issue-Vorlagen kam der Text am iPhone leer an. Die Meldung trägt darum alles im
// Text (`body`), und das Repository hat keine Vorlagen, damit GitHub keine Auswahl davorschaltet.
test('Fehlermeldung: Titel, Label und Bericht stehen im Link', () => {
  const q = new URL(issueUrl('[Bug] x', 'Text mit Spielstand', 'bug')).searchParams;
  assert.equal(q.get('title'), '[Bug] x');
  assert.equal(q.get('labels'), 'bug');
  assert.equal(q.get('body'), 'Text mit Spielstand');
  assert.equal(q.get('template'), null);
  assert.ok(!existsSync(new URL('../../.github/ISSUE_TEMPLATE/', import.meta.url)));
});

test('Verbesserung: ein Label, keine Stufen (#133)', () => {
  const q = new URL(issueUrl('[Verbesserung] y', 'Idee', 'better')).searchParams;
  assert.equal(q.get('labels'), 'enhancement');
});

test('Titel: erster Satz, an einer Wortgrenze gekürzt', () => {
  assert.equal(
    issueTitle('Doggo bleibt hängen. Danach geht nichts.', 'bug'),
    '[Bug] Doggo bleibt hängen.',
  );
  const t = issueTitle(
    'Der Hund soll am Eingang von der Beiz sitzen bleiben im Raum drin bitte',
    'bug',
  );
  assert.ok(t.length <= 6 + 62 && t.endsWith(' …'), t);
  assert.equal(issueTitle('  ', 'better'), '[Verbesserung] Verbesserung im Spiel');
});
