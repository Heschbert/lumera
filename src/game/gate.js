/**
 * Wächtertore (`h`-Türen) der Zeitwerkzeug-Dungeons: Jeder Hauptraum bringt ein Viertel des Wächteramuletts (Bild:
 * `render/bossgate.js`). Sie öffnen sich, wenn alle Räume in `def.main` gelöst sind
 * (`solveRoom` in tools.js). Hier stehen die Worte dazu und die Einführung beim ersten Anblick.
 */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { say } from '../ui/dialog.js';
import { ally } from './companions.js';

const PARTS = (n, all) =>
  n
    ? `In der Mulde sitzen ${n} von ${all} Vierteln des Amuletts.`
    : 'Die runde Mulde für das Amulett ist leer.';

const GATES = {
  plant: {
    flag: 'pl_in',
    room: '1,2',
    first: () => [
      '|Ein Wächtertor mit einer runden, leeren Mulde. Sein Amulett ist in vier Teile zerbrochen.',
      ally('ida')
        ? 'Ida|Vier Hauptleitungen halten das Tor zu. Dahinter steht der Dynamo. Wenn wir ihren Strom umlenken, gibt jede ihr Viertel her.'
        : '|Vier dicke Kabel laufen von dort in die Wände. Wer den Strom umlenkt, bekommt je ein Viertel.',
    ],
    look: (n, all) => `${PARTS(n, all)} Jede umgelenkte Hauptleitung bringt ein Viertel.`,
  },
  mine: {
    flag: 'mi_in',
    room: '1,1',
    first: () => [
      '|Das Kesselhaus. Ein Wächtertor mit einer runden, leeren Mulde, geteilt in vier Viertel.',
      '|An der Wand ein Schild, in Stahls Handschrift: „Drei Öfen und das Presswerk, dann öffnet der Druck das Tor. Kein Mensch betritt den Hochofen.“',
    ],
    look: (n, all) => `${PARTS(n, all)} Drei Öfen und das Presswerk halten die Viertel fest.`,
  },
  labyr: {
    flag: 'an_in',
    room: '0,1',
    first: () => [
      '|Ein Wächtertor aus Bronze, in der Mitte eine runde Mulde, geteilt in vier Viertel. Dahinter scharrt etwas Großes.',
      '|In den Stein gemeißelt: „Vier Hallen, vier Sonnen. Was im Dunkeln steht, bleibt im Dunkeln.“',
    ],
    look: (n, all) => `${PARTS(n, all)} Jede Halle, in der die Sonne scheint, bringt ein Viertel.`,
  },
  tv: {
    flag: 'tv_in',
    room: '0,0',
    first: () => [
      '|Ein Wächtertor mitten im Studio. In der runden Mulde fehlen vier Viertel.',
      '|Auf dem Schild steht: „Ruhe, wir senden.“ Dahinter lacht jemand, immer dieselben zwei Sekunden.',
    ],
    look: (n, all) => `${PARTS(n, all)} Jeder Sender, der schweigt, bringt ein Viertel.`,
  },
  reactor: {
    flag: 'sp_in',
    room: '1,2',
    first: () => [
      '|Das Tor zum Reaktor, ein Wächtertor. In der runden Mulde fehlen vier Viertel.',
      '|Auf dem Schild steht: „Zugang nur mit vier geladenen Kammern. Kinder verboten.“ Jemand hat eine kleine Sonne daneben gemalt.',
    ],
    look: (n, all) => `${PARTS(n, all)} Jede geladene Kammer bringt ein Viertel.`,
  },
};

/** Wie viele Haupträume sind gelöst? */
export const mainDone = (w = game.world) =>
  (w.def?.main || []).filter((k) => game.S.cleared[w.id + ':' + k + ':pz']).length;

/** Lio untersucht das Tor. */
export function gateTalk() {
  const g = GATES[game.world.id];
  say(['|Ein Wächtertor. ' + g.look(mainDone(), game.world.def.main.length)]);
}

/** Meldung nach einem gelösten Hauptraum, oder ''. */
export function gateStep(k) {
  const main = game.world.def.main || [];
  if (!main.includes(k)) return '';
  const n = mainDone();
  return n < main.length
    ? `Ein Viertel des Wächteramuletts: ${n} von ${main.length}`
    : 'Das Wächteramulett ist ganz!';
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
