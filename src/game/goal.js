/** Ort des aktuellen Hauptziels auf der Oberwelt (für Karte und Richtungspfeil). */
import { game } from '../core/state.js';
import { curProgress, questStatus } from './quests.js';
import { nextRune } from './runes.js';

/**
 * Aufgabe, die im Menü angetippt wurde (#44): der Pfeil zeigt zu ihrem aktuellen Schritt, aber nur,
 * wenn der Schritt einen Ort hat. Rätsel ohne Ort bekommen keinen Pfeil.
 */
export function pinnedStep() {
  if (!game.pin || !game.over || game.over.id !== 'over') return null;
  const q = questStatus(game.S).find((x) => x.id === game.pin);
  if (!q || q.finished || q.main || q.ep) return null;
  const st = q.steps[q.current];
  return st && st.at ? st : null;
}

/** Feld des aktuellen Hauptziels auf der Oberwelt, oder null. */
export function goalSpot() {
  if (!game.S) return null;
  const pin = pinnedStep();
  const cur = pin || curProgress(game.S, game.over ? game.over.id : 'over').cur;
  if (!cur || !cur.at || !game.over) return null;
  const pinned = !!pin;
  if (Array.isArray(cur.at))
    return { x: cur.at[0], y: cur.at[1], label: cur.short, d: null, pinned };
  if (cur.at.startsWith('rune:')) {
    const p = nextRune(game.S, cur.at.slice(5));
    return p ? { ...p, label: 'Runenstein', d: null, pinned } : null;
  }
  const e = game.over.ent.find((n) => n.d === cur.at && !n.cave);
  return e ? { x: e.x + 0.5, y: e.y, label: cur.short, d: cur.at, pinned } : null;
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
