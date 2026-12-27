/**
 * Stahltore (`h`-Türen) der Zeitwerkzeug-Dungeons: Sie öffnen sich, wenn alle Räume in `def.main` gelöst sind
 * (`solveRoom` in tools.js). Hier stehen die Worte dazu und die Einführung beim ersten Anblick.
 */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { say } from '../ui/dialog.js';
import { ally } from './companions.js';

const GATES = {
  plant: {
    flag: 'pl_in',
    room: '1,2',
    first: () => [
      '|Ein Stahltor, darüber vier Lampen. Alle vier brennen.',
      ally('ida')
        ? 'Ida|Vier Hauptleitungen halten das Tor zu. Dahinter steht der Dynamo. Wir kommen nur rein, wenn wir ihren Strom umlenken.'
        : '|Vier dicke Kabel laufen von dort in die Wände. Wer das Tor öffnen will, muss den Strom umlenken.',
    ],
    look: (n, all) =>
      `${n ? `${n} von ${all} Lampen sind dunkel.` : 'Vier Lampen brennen darüber.'} Es hält, solange Strom in den Hauptleitungen fließt.`,
    step: 'Leitung',
  },
  mine: {
    flag: 'mi_in',
    room: '1,1',
    first: () => [
      '|Das Kesselhaus. Ein Stahltor, darüber vier dunkle Lampen.',
      '|An der Wand ein Schild, in Stahls Handschrift: „Drei Öfen und das Presswerk, dann öffnet der Druck das Tor. Kein Mensch betritt den Hochofen.“',
    ],
    look: (n, all) =>
      `${n ? `${n} von ${all} Lampen brennen.` : 'Vier dunkle Lampen darüber.'} Es öffnet sich erst, wenn alle drei Öfen brennen und das Presswerk steht.`,
    step: 'Druck',
  },
  labyr: {
    flag: 'an_in',
    room: '0,1',
    first: () => [
      '|Ein Bronzetor, darüber vier Sonnenscheiben. Dahinter scharrt etwas Großes.',
      '|In den Stein gemeißelt: „Vier Hallen, vier Sonnen. Was im Dunkeln steht, bleibt im Dunkeln.“',
    ],
    look: (n, all) =>
      `${n ? `${n} von ${all} Scheiben leuchten.` : 'Vier dunkle Scheiben darüber.'} Es öffnet sich, wenn in allen vier Hallen die Sonne scheint.`,
    step: 'Sonne',
  },
  tv: {
    flag: 'tv_in',
    room: '0,0',
    first: () => [
      '|Eine Studiotür aus Stahl. Vier rote Lampen darüber, wie bei einer Aufnahme.',
      '|Auf dem Schild steht: „Ruhe, wir senden.“ Dahinter lacht jemand, immer dieselben zwei Sekunden.',
    ],
    look: (n, all) =>
      `${n ? `${n} von ${all} Lampen sind aus.` : 'Vier rote Lampen darüber.'} Sie öffnet sich, wenn keine Leitung mehr sendet.`,
    step: 'Sender',
  },
  reactor: {
    flag: 'sp_in',
    room: '1,2',
    first: () => [
      '|Das Schott zum Kern. Vier Anzeigen darüber.',
      '|Auf dem Schild steht: „Zugang nur mit vier geladenen Kammern. Kinder verboten.“ Jemand hat eine kleine Sonne daneben gemalt.',
    ],
    look: (n, all) =>
      `${n ? `${n} von ${all} Kammern sind geladen.` : 'Vier leere Anzeigen darüber.'} Es öffnet sich, wenn alle Energiezellen eingesammelt sind und die Kerne sitzen.`,
    step: 'Kammer',
  },
};

/** Wie viele Haupträume sind gelöst? */
export const mainDone = (w = game.world) =>
  (w.def?.main || []).filter((k) => game.S.cleared[w.id + ':' + k + ':pz']).length;

/** Lio untersucht das Tor. */
export function gateTalk() {
  const g = GATES[game.world.id];
  say(['|Ein Stahltor. ' + g.look(mainDone(), game.world.def.main.length)]);
}

/** Meldung nach einem gelösten Hauptraum, oder ''. */
export function gateStep(k) {
  const main = game.world.def.main || [];
  return main.includes(k) ? `${GATES[game.world.id].step} ${mainDone()} von ${main.length}` : '';
}

/** Beim ersten Betreten des Raums mit dem Tor: Blick hinauf und zwei Sätze. */
export function gateTick() {
  const S = game.S,
    g = GATES[game.world.id];
  if (!g || !game.world.def || S.flags[g.flag] || S.done[game.world.id]) return;
  if (game.state !== 'play' || game.fadeDir || game.room?.k !== g.room) return;
  S.flags[g.flag] = 1;
  const d = game.world.doors.find((q) => q.ty === 'h');
  if (d) game.camFocus = { x: (d.tiles[1][0] + 0.5) * TS, y: (d.tiles[1][1] + 1.5) * TS };
  // erst der Blick zum Tor, dann zurück zu Lio und dem, der neben ihm spricht
  const [look, ...rest] = g.first();
  say([look], () => {
    game.camFocus = null;
    say(rest);
  });
}
