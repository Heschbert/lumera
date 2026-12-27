/**
 * Mondstation Lumen: Ankunft unter der Kuppel, die Kommandobrücke zum Umsehen und die Szene, in der Morrhan vor der
 * Kamera steht und Sola die Schleuse öffnet.
 */
import { playScene, sfx } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { bark } from '../render/barks.js';
import { buildLayer, setTile } from '../render/chunks.js';
import { say } from '../ui/dialog.js';
import { genInterior } from '../world/interiors.js';
import { ATRIUM, BRIDGE } from '../world/lumen.js';
import { GREENHOUSE, SPACE_GATE } from '../world/space.js';
import { MT } from '../world/tiles.js';
import { beat, glide } from './beat.js';
import { enterWorld, transition } from './flow.js';
import { stage } from './stage.js';

/** Ankunft im Gewächshaus: Sola und zwei Wachen, dann der Blick hinüber ins Atrium. */
export function spaceArrive() {
  const f = game.S.flags;
  if (f.sp_arr) return;
  const { x, y } = GREENHOUSE,
    guard = (id, a, b) => ({ id, name: '', col: '#3a4258', hair: '#2a2a34', x: a, y: b, dir: 3 });
  stage(
    {
      x,
      y,
      dir: 2,
      stay: true,
      keep: ['flora', 'sola'],
      move: { sola: [x - 2.6, y] },
      cast: [guard('x_w1', x - 3.6, y - 1.3), guard('x_w2', x - 3.6, y + 1.3)],
    },
    (end) => {
      game.stageFocus.head = (y - 4.2) * TS; // Lio und Sola über das Textfeld
      say(
        [
          '|Metall unter den Füßen. Über dir Glas, dahinter schwarzer Himmel. Eine Sirene: „Eindringling in Kuppel B.“',
          'Sola|Keine Bewegung! Kommandantin Sola, Mondstation Lumen. Du bist entweder ein Saboteur oder der schlechteste Tourist des Jahrhunderts.',
          '|„Morgen startet euer Reaktor. Dann stirbt hier ein Kind, und daraus wird etwas, das alle Zeiten auffrisst.“',
          'Sola|Der Reaktorstart stimmt. Der Rest klingt nach Raumkoller. Beweise es mir – und lass die Finger von meinem Reaktor.',
        ],
        () => {
          f.sp_arr = f.space_met = 1;
          store();
          end(lookOver);
        },
      );
    },
  );
}

/** Schwenk ins Atrium: die Erde aus Licht, darunter ein kniendes Kind. */
function lookOver() {
  game.stageFocus = { x: ATRIUM.x * TS, y: 42.4 * TS, low: 44 * TS, head: 38.2 * TS, zoom: 1 };
  beat(1.8, () =>
    say(
      [
        '|Hinter der Kuppel, im Atrium, dreht sich ein blauer Planet aus Licht. Die Erde. Weit weg. Darunter singt jemand.',
      ],
      () => (game.stageFocus = null),
    ),
  );
}

/** Sprüche der Leute auf der Station, je Kürzel vor und nach dem Finale. */
const CREW_LINES = {
  lum0: [
    'Die Tanks sind voll. Bitte hier nicht hüpfen.',
    'Der nächste Flug geht zur Erde. Endlich mal Regen.',
  ],
  lum1: [
    'Siebzig Meter hoch. Und sie fliegt mit Mathe.',
    'Wir haben sie umgetauft. Frag Nova, wie sie heißt.',
  ],
  lum2: [
    'Morgen drückt Nova den Knopf. Alle kommen.',
    'Den Knopf haben wir stillgelegt. Die Schleife bleibt dran.',
  ],
  lum3: [
    'Ich suche mein Haus. Es ist da unten irgendwo.',
    'Ich hab es gefunden. Der kleine Punkt. Da.',
  ],
};
/** Leute der Station antworten im Vorbeigehen. */
export function crewTalk(n) {
  bark(n, CREW_LINES[n.id][game.S.flags.space_end ? 1 : 0], 3);
  return true;
}

const alarm = () => game.S.flags.sp_sola && !game.S.done.reactor;

/** Gespräche auf der Brücke. */
export function bridgeTalk(n) {
  const k = game.S.done.reactor ? 2 : alarm() ? 1 : 0;
  say([
    n.id === 'br_funk'
      ? [
          'Funkerin|Lumen an Erde, Lumen an Erde. Die Antwort braucht anderthalb Sekunden. Man gewöhnt sich ans Warten.',
          'Funkerin|Ich habe die Erde gerufen. Bis Hilfe kommt, dauert es drei Tage. Wir haben zehn Minuten.',
          'Funkerin|Ich habe der Erde gesagt, dass alles gut ist. Sie haben gefragt, wer du bist. Ich wusste es nicht.',
        ][k]
      : [
          'Navigator|Finger weg von dem Hebel in der Mitte. Der öffnet die Schleuse zum Reaktor.',
          'Navigator|Der Start lässt sich von hier nicht stoppen. Jemand hat uns ausgesperrt. Jemand mit Dr. Morrs Kennwort.',
          'Navigator|Reaktor stabil. Ich schaue trotzdem alle zehn Sekunden hin.',
        ][k],
  ]);
}

/** Bildschirm oder Fenster ansehen (`bridge:<id>`). */
export function bridgeLook(id) {
  const k = game.S.done.reactor ? 2 : alarm() ? 1 : 0;
  say([
    {
      clock: [
        '|„Reaktorstart: morgen, 09:00 Uhr.“ Jemand hat einen Stern danebengemalt.',
        '|Die Zahlen laufen rückwärts.',
        '|„Reaktor stabil. Kein Start geplant.“',
      ],
      window: [
        '|Die Erde hängt im Schwarzen, halb im Schatten. Dahinten, unter der weißen Kuppel, wartet der Reaktor.',
        '|Die weiße Kuppel pulsiert violett. Davor hängt die Erde, als wäre nichts.',
        '|Die Erde. Von hier sieht man keine Grenzen und keine Jahreszahlen.',
      ],
      cam: [
        '|Die Kamera zeigt die Schleuse zum Reaktor. Sie ist zu.',
        '|Die Schleuse steht offen. Niemand ist mehr zu sehen.',
        '|Die Schleuse steht offen. Zwei Techniker tragen Kabel hinaus.',
      ],
    }[id][k],
  ]);
}

/** Nach Solas „Ich glaube dir“: Alarm, alle rennen auf die Brücke. Danach steht Lio vor der Tür, die Schleuse ist offen. */
export function bridgeScene() {
  const f = game.S.flags,
    { tx, ty } = BRIDGE;
  transition(() => {
    const w = genInterior('bruecke');
    game.lastDoor = { x: tx, y: ty };
    buildLayer(w);
    enterWorld(w, 10.9, 8.2, 1);
    const sola = {
      ...game.over.npcs.find((n) => n.id === 'sola'),
      x: 8.9,
      y: 7.6,
      dir: 1,
    };
    w.npcs.push(sola);
    game.bridge = { alarm: 1, cam: 'mor', t0: game.tm };
    game.stageFocus = { x: 10.5 * TS, y: 5 * TS, low: 7 * TS, head: -0.9 * TS, zoom: 1.05 };
    playScene('dread');
    beat(1.6, () =>
      say(
        [
          '|Auf dem Monitor: ein grauer Mann in schwarzem Mantel an der Luftschleuse. Violette Augen. Er sieht direkt in die Kamera.',
          'Morrhan|Es muss geschehen, Junge. Sonst gibt es mich nicht. Und dann finde ich sie nie wieder.',
          'Navigator|Kommandantin, der Start lässt sich von hier nicht stoppen!',
          'Sola|Dann eben von Hand. Ich öffne dir die Schleuse.',
        ],
        () => pull(sola),
      ),
    );
  }, 1);

  function pull(sola) {
    glide(sola, 10.2, 5.7, 0.9);
    beat(1.1, () => {
      sola.dir = 1;
      game.bridge = { ...game.bridge, cam: 'open', at: game.tm };
      sfx.flame();
      game.shake = 0.4;
      beat(1.8, () => {
        sola.dir = 0;
        say(
          [
            'Sola|Nimm meinen Schwebegurt. Die Schleuse braucht vier Energiezellen aus dem Krater. Geh. Halt ihn auf.',
          ],
          leave,
        );
      });
    });
  }

  function leave() {
    f.sp_sola = 1;
    game.S.items.grav = true;
    game.S.sel = 'grav';
    transition(() => {
      game.bridge = null;
      game.stageFocus = null;
      playScene(null);
      enterWorld(game.over, tx + 0.5, ty + 1.5, 0);
      game.banner = null;
      for (const [x, y] of SPACE_GATE) setTile(game.over, x, y, MT);
      store();
    }, 0.6);
  }
}
