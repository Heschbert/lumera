/**
 * Spielen ohne Netz: meldet den Service Worker (`sw.js`) an und zeigt auf dem Startbildschirm, ob alle Dateien auf dem
 * Gerät liegen. Fehlt etwas, holt der Service Worker es bei der Nachfrage nach.
 */
import { el } from './dom.js';

const TEXT = {
  load: 'Lädt für ohne Netz …',
  yes: '✓ Läuft auch ohne Netz',
  no: 'Ohne Netz noch nicht bereit',
};
let state = '';
const badge = el('span', { id: 'offline' });

function set(s) {
  state = s;
  badge.textContent = TEXT[s] || '';
  badge.className = s;
}
/** Zeile für den Startbildschirm; bleibt leer, wo es keinen Service Worker gibt. */
export const offlineBadge = () => badge;

async function check() {
  const reg = await navigator.serviceWorker.ready;
  const ch = new MessageChannel();
  ch.port1.onmessage = (e) => set(e.data ? 'yes' : 'no');
  reg.active.postMessage('offline?', [ch.port2]);
}

export function initOffline() {
  const sw = navigator.serviceWorker;
  if (!sw) return;
  if (state !== 'yes') set('load');
  sw.register('sw.js')
    .then(check)
    .catch(() => set(sw.controller ? 'yes' : ''));
  // Neue Fassung übernommen oder Netz wieder da: noch einmal nachsehen
  sw.addEventListener('controllerchange', check);
  addEventListener('online', check);
}
