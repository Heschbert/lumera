/** Ort des aktuellen Hauptziels auf der Oberwelt (für Karte und Richtungspfeil). */
import { game } from '../core/state.js';
import { curProgress } from './quests.js';
import { nextRune } from './runes.js';

/** Feld des aktuellen Hauptziels auf der Oberwelt, oder null. */
export function goalSpot() {
  if (!game.S) return null;
  const cur = curProgress(game.S, game.over ? game.over.id : 'over').cur;
  if (!cur || !cur.at || !game.over) return null;
  if (Array.isArray(cur.at)) return { x: cur.at[0], y: cur.at[1], label: cur.short, d: null };
  if (cur.at.startsWith('rune:')) {
    const p = nextRune(game.S, cur.at.slice(5));
    return p ? { ...p, label: 'Runenstein', d: null } : null;
  }
  const e = game.over.ent.find((n) => n.d === cur.at && !n.cave);
  return e ? { x: e.x + 0.5, y: e.y, label: cur.short, d: cur.at } : null;
}

let cached = null,
  cachedAt = -1;

/** Wie goalSpot(), aber höchstens viermal pro Sekunde neu berechnet (für jedes Bild). */
export function goalSpotCached() {
  if (cachedAt < 0 || Math.abs(game.tm - cachedAt) > 0.25) {
    cached = goalSpot();
    cachedAt = game.tm;
  }
  return cached;
}
