/**
 * Debug-Version: `?debug` in der Adresse. Dann ist der Testmodus an, der Reiter
 * „Fehler melden“ sichtbar, und der Held bekommt beim Laden alle Werkzeuge, damit
 * man auch weiterspielen kann, wenn irgendwo etwas klemmt.
 */
import { ITEM_NAMES } from './save.js';

export const DEBUG =
  typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug');

/** Alle Werkzeuge und volle Vorräte. Die Klinge erst, wenn Aldren sie übergeben hat. */
export function debugKit(S) {
  for (const n of ITEM_NAMES) if (n !== 'sword' || S.flags.amulet) S.items[n] = true;
  S.bombs = Math.max(S.bombs || 0, 30);
  S.arrows = Math.max(S.arrows || 0, 60);
  if (!S.sel) S.sel = 'bombs';
}
