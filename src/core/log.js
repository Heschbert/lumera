/**
 * Kurzes Gedächtnis für Fehlerberichte: die letzten Laufzeitfehler und die
 * letzten Dialogzeilen. Nichts davon wird gespeichert oder verschickt, solange
 * der Spieler nicht selbst „Fehler melden“ benutzt.
 */
const MAX_ERR = 10;
const MAX_LINES = 8;
const errs = [];
const lines = [];

const push = (a, v, max) => {
  a.push(v);
  if (a.length > max) a.shift();
};

export function logError(msg) {
  push(
    errs,
    { t: new Date().toISOString().slice(11, 19), msg: String(msg).slice(0, 700) },
    MAX_ERR,
  );
}

export function logLine(s) {
  push(lines, String(s).slice(0, 200), MAX_LINES);
}

export const recentErrors = () => errs.slice();
export const recentLines = () => lines.slice();

/** Fängt unbehandelte Fehler ab (das Spiel läuft weiter, der Bericht kennt sie). */
export function installErrorLog() {
  window.addEventListener('error', (e) => {
    const at = (e.filename || '').split('/').slice(-2).join('/');
    const stack = e.error && e.error.stack ? '\n' + e.error.stack : '';
    logError(`${e.message} @ ${at}:${e.lineno}:${e.colno}${stack}`);
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason;
    logError('Promise: ' + ((r && (r.stack || r.message)) || r));
  });
}
