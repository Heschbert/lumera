/** Ort des aktuellen Hauptziels auf der Oberwelt (für Karte und Richtungspfeil). */
import { game } from '../core/state.js';
import { curProgress, questStatus } from './quests.js';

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
  // Der Zeitstrudel liegt in jeder Welt woanders
  const v = game.over.vortex;
  if (cur.at === 'vortex')
    return v ? { x: v.x + 0.5, y: v.y + 0.5, label: cur.short, d: null, pinned } : null;
  const e = game.over.ent.find((n) => n.d === cur.at && !n.cave);
  return e ? { x: e.x + 0.5, y: e.y, label: cur.short, d: cur.at, pinned } : null;
}

let cached = null,
  cachedAt = -1;

/** Räume mit eigener Aufgabe (Museum, Archiv): Der Stern zeigt drinnen, wohin. */
function roomSpot() {
  const at = game.world.goal(game.S);
  return at && { x: at[0], y: at[1], label: '', d: null, pinned: false };
}

/** Wie goalSpot(), aber höchstens viermal pro Sekunde neu berechnet (für jedes Bild). */
export function goalSpotCached() {
  if (cachedAt < 0 || Math.abs(game.tm - cachedAt) > 0.25) {
    cached = game.world?.goal ? roomSpot() : goalSpot();
    cachedAt = game.tm;
  }
  return cached;
}
