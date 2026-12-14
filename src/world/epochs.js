/**
 * Epochen: jede hat ihre eigene Oberwelt. Lumera (das Mittelalter) ist die
 * Ursprungswelt `over`; der Zeitstrudel verbindet die Epochen.
 *
 * Neue Epoche: Eintrag in EPOCHS, Erzeugung in `gen`, Id in
 * `EPOCH_IDS` (core/save.js) und die Aufgabe in game/quests.js.
 */
import { genOver } from './overworld.js';
import { ANTI_GATE, genAnti } from './antike.js';
import { SEA_GATE, genSea } from './sea.js';
import { STEAM_GATE, genSteam } from './steam.js';
import { ELEC_GATE, genElec } from './elec.js';
import { CITY_GATE, genCity } from './city.js';
import { SPACE_GATE, genSpace } from './space.js';
import { STONE_GATE, genStone } from './stone.js';
import { CB, G, MAR, MT } from './tiles.js';

export const EPOCHS = {
  over: { name: 'Mittelalter', place: 'Lumera', gen: genOver },
  stone: { name: 'Steinzeit', place: 'Ur-Lumera', gen: genStone },
  anti: { name: 'Antike', place: 'Lumeria', gen: genAnti },
  sea: { name: 'Seefahrt', place: 'Lumenhafen', gen: genSea },
  steam: { name: 'Industrie', place: 'Lumenstadt', gen: genSteam },
  elec: { name: 'Elektrizität', place: 'Lumina', gen: genElec },
  city: { name: 'Moderne', place: 'Lumen City', gen: genCity },
  space: { name: 'Zukunft', place: 'Mondstation Lumen', gen: genSpace },
};

/** Schlüssel-Präfix für erkundete Kartenfelder einer Oberwelt (`S.visited`). */
export const visKey = (w) => (w.id === 'over' ? 'o:' : 'o_' + w.id + ':');

/** Ist die Epoche über den Zeitstrudel erreichbar? */
export function epochOpen(id, S) {
  if (id === 'over') return true;
  if (id === 'stone') return !!S.done.moss;
  if (id === 'anti') return !!S.flags.st_end;
  if (id === 'sea') return !!S.flags.ant_end;
  if (id === 'steam') return !!S.flags.sea_end;
  if (id === 'elec') return !!S.flags.steam_end;
  if (id === 'city') return !!S.flags.elec_end;
  if (id === 'space') return !!S.flags.city_end;
  return false;
}

/**
 * Zustand der Welt aus dem Spielstand ableiten, der nicht als Kachel
 * gespeichert ist (z. B. die Palisade öffnet sich, sobald das Feuer brennt).
 */
export function applyEpochState(w, S) {
  const open = (gate, g) => gate.forEach(([x, y]) => (w.t[y * w.w + x] = g));
  if (w.id === 'stone' && S.flags.st_fire) open(STONE_GATE, G);
  if (w.id === 'anti' && S.flags.ant_games) open(ANTI_GATE, MAR);
  if (w.id === 'sea' && S.flags.sea_nav) open(SEA_GATE, CB);
  if (w.id === 'steam' && S.flags.steam_valve) open(STEAM_GATE, CB);
  if (w.id === 'elec' && S.flags.elec_call) open(ELEC_GATE, CB);
  if (w.id === 'city' && S.flags.city_code) open(CITY_GATE, CB);
  if (w.id === 'space' && S.flags.space_land) open(SPACE_GATE, MT);
}
