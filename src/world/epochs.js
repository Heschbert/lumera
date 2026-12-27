/**
 * Epochen: jede hat ihre eigene Oberwelt. Lumera (das Mittelalter) ist die
 * Ursprungswelt `over`; der Zeitstrudel verbindet die Epochen.
 *
 * Neue Epoche: Eintrag in EPOCHS, Erzeugung in `gen`, Id in
 * `EPOCH_IDS` (core/save.js) und die Aufgabe in game/quests.js.
 */
import { genOver } from './overworld.js';
import { ANTI_GATE, genAnti } from './anti.js';
import { SEA_GATE, genSea } from './sea.js';
import { STEAM_GATE, genSteam } from './steam.js';
import { ELEC_GATE, genElec } from './elec.js';
import { CITY_GATE, genCity } from './city.js';
import { SPACE_GATE, genSpace } from './space.js';
import { STONE_GATE, genStone } from './stone.js';
import { CB, G, MAR, MT, WA } from './tiles.js';

export const EPOCHS = {
  over: { name: 'Mittelalter', place: 'Lumera', gen: genOver },
  stone: { name: 'Steinzeit', place: 'Ur-Lumera', gen: genStone },
  anti: { name: 'Antike', place: 'Aurelia', gen: genAnti },
  sea: { name: 'Seefahrt', place: 'Kap Weißwind', gen: genSea },
  steam: { name: 'Industrie', place: 'Rußheim', gen: genSteam },
  elec: { name: 'Elektrizität', place: 'Volthafen', gen: genElec },
  city: { name: 'Moderne', place: 'Lumen City', gen: genCity },
  space: { name: 'Zukunft', place: 'Mondstation Lumen', gen: genSpace },
};

/** Schlüssel-Präfix für erkundete Kartenfelder einer Oberwelt (`S.visited`). */
export const visKey = (w) => (w.id === 'over' ? 'o:' : 'o_' + w.id + ':');

/** Flaggen der geretteten Flammen in den Epochen (Steinzeit bis Zukunft). */
export const EPOCH_ENDS = [
  'st_end',
  'ant_end',
  'sea_end',
  'steam_end',
  'elec_end',
  'city_end',
  'space_end',
];

/** Wie viele Epochen-Flammen Lio schon gerettet hat. */
export const flamesSaved = (S) => EPOCH_ENDS.filter((f) => S.flags[f]).length;

/** Wie grau Lumera ist (0 = bunt): nach der Nacht der Leere, mit jeder Flamme und jedem Leuchtfeuer weniger. */
export function greyLevel(S) {
  if (!S.flags.c0_night || S.flags.void_gone) return 0;
  const fires = (S.done.dune ? 1 : 0) + (S.done.tide ? 1 : 0);
  return Math.max(0, 0.8 - flamesSaved(S) * 0.1 - fires * 0.05);
}

/** Nacht der Leere: Nur sie sind draußen, das Dorf schläft. */
const NIGHT_CAST = new Set(['aldren', 'mira', 'mirag', 'morrhan']);

/** Steht ein Bewohner gerade in der Welt? (`after`/`until`: Flaggen der Geschichte) */
export function npcShown(n, S) {
  if (S.flags.c0_stranger && !S.flags.c0_night && !NIGHT_CAST.has(n.id)) return false;
  if (n.hidden || (n.comp && S.comp.have[n.comp])) return false;
  // Brick ist im Fernsehturm gestorben und fehlt danach in allen Welten
  if (n.id === 'brick' && S.flags.brick_dead) return false;
  // Mira ist im normalen Ende in den Riss gegangen; mit ihrer Kette findet sie zurück
  if (n.id === 'mirag' && S.flags.mira_gone && !S.flags.mira_back) return false;
  // Bestes Ende: Der Unfall geschah nie. Mira bleibt nur, wenn die Kette sie hält (Story S3)
  if (n.id === 'mirag' && S.flags.void_gone) return false;
  if (n.id === 'mirah') return !!(S.flags.void_gone && S.flags.mira_chain);
  if (n.after && !S.flags[n.after]) return false;
  return !(n.until && S.flags[n.until]);
}

/** Truhe oder Fundort, mit dem Lio noch nichts anfangen kann (`need`: Flagge des Auftrags, #130). */
export const chestWaits = (c, S) => !!c.need && !S.flags[c.need] && !S.opened[c.id];

/** Brennt das Urfeuer? (Nach Krohs Sabotage erst wieder, wenn die Bärenhöhle befreit ist.) */
export const fireBurns = (S) => !!S.flags.st_fire && (!S.flags.st_sab || !!S.done.mammoth);

/** Ist die Epoche über den Zeitstrudel erreichbar? */
export function epochOpen(id, S) {
  if (id === 'over') return true;
  if (id === 'stone') return !!S.flags.c0_night;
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
  if (w.id === 'sea' && S.flags.sea_lost && S.done.nebel) {
    // Story S5: Vom Flaggschiff ragen nur noch Mastspitzen aus dem Wasser
    const l = w.lm.find((m) => m.k === 'flagship');
    if (l) {
      l.k = 'sunken';
      for (let y = l.y; y < l.y + 4; y++) for (let x = l.x; x < l.x + 7; x++) w.t[y * w.w + x] = WA;
    }
  }
  const open = (gate, g) => gate.forEach(([x, y]) => (w.t[y * w.w + x] = g));
  if (w.id === 'stone' && S.flags.st_fire) open(STONE_GATE, G);
  if (w.id === 'anti' && S.flags.an_sealed) open(ANTI_GATE, MAR);
  if (w.id === 'sea' && S.flags.sea_sail) open(SEA_GATE, CB);
  if (w.id === 'steam' && S.flags.steam_valve) open(STEAM_GATE, CB);
  if (w.id === 'elec' && S.flags.el_shade) open(ELEC_GATE, CB);
  if (w.id === 'city' && (S.flags.ci_metro || S.done.tv)) open(CITY_GATE, CB);
  if (w.id === 'space' && S.flags.sp_sola) open(SPACE_GATE, MT);
}
