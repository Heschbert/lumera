/**
 * Epochen: jede hat ihre eigene Oberwelt. Lumera (das Mittelalter) ist die
 * Ursprungswelt `over`; der Zeitstrudel verbindet die Epochen.
 *
 * Neue Epoche: Eintrag in EPOCHS, Erzeugung in `gen`, Id in
 * `EPOCH_IDS` (core/save.js) und die Aufgabe in game/quests.js.
 */
import { genOver } from './overworld.js';
import { STONE_GATE, genStone } from './stone.js';
import { G } from './tiles.js';

export const EPOCHS = {
  over: { name: 'Mittelalter', place: 'Lumera', gen: genOver },
  stone: { name: 'Steinzeit', place: 'Ur-Lumera', gen: genStone },
};

/** Schlüssel-Präfix für erkundete Kartenfelder einer Oberwelt (`S.visited`). */
export const visKey = (w) => (w.id === 'over' ? 'o:' : 'o_' + w.id + ':');

/** Ist die Epoche über den Zeitstrudel erreichbar? */
export function epochOpen(id, S) {
  if (id === 'over') return true;
  if (id === 'stone') return !!S.done.moss;
  return false;
}

/**
 * Zustand der Welt aus dem Spielstand ableiten, der nicht als Kachel
 * gespeichert ist (z. B. die Palisade öffnet sich, sobald das Feuer brennt).
 */
export function applyEpochState(w, S) {
  if (w.id === 'stone' && S.flags.st_fire) for (const [x, y] of STONE_GATE) w.t[y * w.w + x] = G;
}
