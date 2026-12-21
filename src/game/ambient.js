/**
 * Umgebungssprüche (#85): Bewohner in der Nähe sagen ab und zu etwas, als Sprechblase, ohne dass
 * das Spiel anhält. Je Epoche ein paar Sätze, die die Welt lebendig machen und Hinweise streuen.
 * Figuren der Geschichte (mit eigenem Gespräch, siehe `QUIET_IDS`) und Wegkreuzungen bleiben still.
 */
import { game } from '../core/state.js';
import { bark } from '../render/barks.js';
import { dlg } from '../ui/dialog.js';
import { npcShown } from '../world/epochs.js';

export const AMBIENT = {
  over: [
    'Hast du die grauen Flecken im Meer gesehen?',
    'Hadra schmiedet heute wieder bis in die Nacht.',
    'Mein Huhn legt seit Tagen keine Eier. Seltsam.',
    'Der Leuchtturm brennt. Dann ist alles gut.',
  ],
  overGrey: [
    'Wie hieß noch … mein Nachbar?',
    'Seit jener Nacht ist alles so blass.',
    'Ysolde hält das Licht. Gut so.',
    'Es kommt Farbe zurück. Ein bisschen.',
  ],
  stone: [
    'Feuer gut. Feuer warm.',
    'Große Katzen im Osten. Vorsicht.',
    'Kroh redet nicht mehr.',
    'Ula weiß alles.',
  ],
  anti: [
    'Das Orakel spricht nur noch vom Untergang.',
    'Fünf Drachmen auf die Gladiatorin!',
    'Im Archiv riecht es nach Staub und Geheimnissen.',
    'Der Tempelberg grollt seit Tagen.',
  ],
  sea: [
    'Keiner fährt mehr raus. Nicht ins Graue Meer.',
    'Der Koch kann Karten lesen. Sagt er.',
    'Mein Bruder ist auf der Flotte der Admiralin.',
    'Bei den Wracks spukt es.',
  ],
  steam: [
    'Wieder einer in der Fabrik verschwunden.',
    'Der Baron zahlt gut. Zu gut.',
    'Pass auf die Wachen auf, Junge.',
    'Ruß. Immer nur Ruß.',
  ],
  elec: [
    'Nie wieder dunkel! Ist das nicht wunderbar?',
    'Ich hab vergessen, wie meine Straße heißt.',
    'Das Licht summt so komisch.',
    'Die Funkerin hört Stimmen, sagt man.',
  ],
  city: [
    'Hast du das Video gesehen?',
    'Komisch, die Straße da drüben ist ganz grau.',
    'Akku leer. Schon wieder.',
    'Die Drohnen sind heute überall.',
  ],
  space: [
    'Morgen startet der Reaktor. Endlich.',
    'Nova hat wieder vom Jungen mit dem Licht geträumt.',
    'Die Erde sieht von hier so klein aus.',
    'Sauerstoff: 98 Prozent. Alles gut.',
  ],
};

/** Figuren mit eigener Rolle in der Geschichte: sprechen nicht nebenbei. */
const QUIET = /^(x_|aldren|mira|mirag|mirah|hood|nova|morrhan|ysolde|brick|cat|bushspirit)/;
/** Abstand in Kacheln und Pause zwischen zwei Sprüchen. */
const RANGE = 8,
  GAP = [9, 15];

let wait = 5,
  last = -1;

/** Jedes Bild: ab und zu sagt jemand in der Nähe etwas. */
export function ambientTick(dt) {
  const w = game.world,
    S = game.S;
  if (!w || !w.ow || !S || game.state !== 'play' || dlg || game.night) return;
  wait -= dt;
  if (wait > 0) return;
  wait = GAP[0] + Math.random() * (GAP[1] - GAP[0]);
  const lines =
    AMBIENT[w.id === 'over' && S.flags.c0_night && !S.flags.void_gone ? 'overGrey' : w.id];
  if (!lines) return;
  const P = game.P;
  const near = (w.npcs || []).filter(
    (n) =>
      !QUIET.test(n.id) &&
      !n.comp &&
      npcShown(n, S) &&
      Math.hypot(n.x * 16 - P.x, n.y * 16 - P.y) < RANGE * 16,
  );
  if (!near.length) return;
  const n = near[Math.floor(Math.random() * near.length)];
  let k = Math.floor(Math.random() * lines.length);
  if (k === last) k = (k + 1) % lines.length;
  last = k;
  bark(n, lines[k], 3.2);
}
