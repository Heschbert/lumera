/**
 * Denkrätsel vor den Toren (#129): Worte, Belohnung und Anschluss an Fundorte und Gespräche.
 * Aufgaben stehen in `world/riddlebook.js`, das Bild macht `ui/games/riddle.js`.
 * `S.flags['rz_' + id]` merkt sich ein gelöstes Rätsel.
 */
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { say } from '../ui/dialog.js';
import { openRiddle } from '../ui/minigames.js';
import { showBanner } from './flow.js';

/** Funken für ein Rätsel ohne Tipp. */
const PRIZE = 25;

/** Worte davor (beim ersten Mal lang, dann kurz) und danach. */
const TALK = {
  stones: {
    pre: ['|Neun Steine. Darunter liegt der Feuerstein. Er kommt frei, wenn alle neun stehen.'],
    again: '|Der Steinkreis. Noch stehen nicht alle Steine.',
    post: '|Alle Steine stehen. Der Boden öffnet sich, und da liegt der Feuerstein.',
  },
  logjam: {
    pre: [
      '|Ein eingestürzter Unterstand. Ganz unten liegt trockenes Holz. Zieh es vorsichtig heraus.',
    ],
    again: '|Das trockene Holz steckt noch fest.',
    post: '|Geschafft. Das Holz ist trocken.',
  },
  caskets: {
    pre: [
      'Kleon|Die großen Feuer? Darüber gibt es eine alte Rolle. Sie liegt in einer von drei Schatullen.',
      'Kleon|Auf jeder steht ein Satz, aber nicht alle sind wahr. Ich sage dir, wie viele stimmen. Das machst du dreimal.',
    ],
    again: 'Kleon|Noch einmal? Such die Schatulle mit der Rolle.',
    post: 'Kleon|Gefunden! Das ist die Rolle.',
  },
  compass: {
    pre: [
      '|Ein Schloss aus vier Messingringen. In jedem Ring ist eine Kerbe. Dahinter liegt ein Stück der Karte.',
    ],
    again: '|Das Kompassschloss. Die Kerben stehen noch durcheinander.',
    post: '|Alle vier Kerben zeigen nach Norden. Das Schloss klickt, und eine Steinplatte schwenkt auf.',
  },
  clam: {
    pre: [
      '|Eine Riesenmuschel mit einem Stück der Karte darin. Daneben drei Krüge und ein Zettel: „Sie öffnet sich nur bei genau fünf Maß Meerwasser.“',
    ],
    again: '|Die Muschel wartet auf genau fünf Maß.',
    post: '|Du gießt fünf Maß hinein. Ganz langsam geht die Muschel auf. Du greifst schnell zu.',
  },
  night: {
    pre: [
      'Hanna|Drei Zeugen, und jeder weiß nur ein Stück. Bringen wir es in die richtige Reihenfolge. Was hat der Junge zuerst getan?',
    ],
    again: 'Hanna|Noch mal von vorn. Was hat er zuerst getan?',
    post: 'Hanna|Er hat ZUERST alle gewarnt und dann erst alles zerstört. Er wollte also niemanden verletzen. Seltsam.',
  },
  headline: {
    pre: [
      '|Zwischen den Zeitungen liegt ein zerrissenes Blatt. Darauf stehen Namen der vierzig Toten aus Stahls Fabrik.',
    ],
    again: '|Die Schnipsel liegen noch da.',
    post: '|Du klebst die Stücke zusammen. Jetzt kann man die Namen wieder lesen.',
  },
  graves: {
    pre: [
      '|Vierzig Holzkreuze für die vierzig Toten aus der Fabrik. Ruß hat die Namen verdeckt. Am Zaun hängt das Buch des Totengräbers.',
      '|Bei fünf Kreuzen steht darin nur, wer neben wem liegt. Daraus kannst du herausfinden, welcher Name wohin gehört.',
    ],
    again: '|Fünf Kreuze fehlen noch im Buch.',
    post: '|Du schreibst die Namen mit Kohle auf die Kreuze. Und du schreibst sie für dich ab.',
  },
  cipher: {
    pre: [
      '|Das Gewerkschaftshaus. Die Wache hat alles verwüstet, nur eine Eisenkassette ist noch zu.',
      '|Das Schloss braucht ein Wort aus vier Buchstaben. Auf der Rückseite klebt eine Notiz.',
    ],
    again: '|Die Eisenkassette mit den vier Buchstaben.',
    post: '|Das Wort ist GLUT. In der Kassette liegt ein Heft mit Namen der vierzig Toten.',
  },
  morse: {
    pre: [
      'Ida|Da bist du ja. Ich bin Ida, die Funkerin. Seit drei Nächten empfange ich ein Signal aus einer anderen Zeit. Es nennt deinen Namen!',
      'Ida|Erst kommt immer ein Wort aus vier Buchstaben, als Lichtzeichen. Lies die Lampe ab, dann können wir den Rest hören.',
    ],
    again: 'Ida|Das Signal läuft noch. Vier Buchstaben.',
    post: 'Ida|FUNK! Das ist mein eigenes Rufwort. Wer immer das ist, er kennt mich. Setz die Kopfhörer auf!',
  },
  memory: {
    pre: [
      'Robbi|PIEP. ICH HABE ETWAS WICHTIGES ÜBER DEN REAKTOR AUFGEZEICHNET. ABER MEINE SPEICHERRINGE SIND VERSTELLT.',
      'Robbi|BITTE DREH DIE RINGE RICHTIG. DANN KANN ICH MICH WIEDER ERINNERN.',
    ],
    again: 'Robbi|SPEICHER WEITER VERSTELLT. ICH WARTE. ICH WARTE GERN.',
    post: 'Robbi|SPEICHER LESBAR. JETZT WEISS ICH ES WIEDER.',
  },
};

/** Fundorte vor ihrem Auftrag (#130): Lio sieht sie, aber sie gehen ihn noch nichts an. */
export const WAITS = {
  stones: '|Neun Steine im Moos, im Quadrat. Du lässt sie, wie sie sind.',
  lair: '|Hohes Gras und Knochen. Hier wohnt ein Raubtier. Noch musst du da nicht hinein.',
  logjam: '|Ein eingestürzter Unterstand. Besser nichts anfassen.',
  compass: '|Eine alte Kiste mit einem Kompass-Schloss. Sie gehört dir nicht.',
  clam: '|Eine Riesenmuschel, fest geschlossen.',
  headline: '|Ein Stapel alter Zeitungen, vom Regen gewellt.',
  graves: '|Kreuze ohne Namen. Du nimmst die Mütze ab und gehst leise weiter.',
  cipher: '|Das Gewerkschaftshaus, von der Wache verwüstet. Hier ist niemand mehr.',
};

/** Rätsel stellen; danach (oder wenn es schon gelöst ist) geht es mit `done` weiter. */
export function riddle(id, done) {
  const f = game.S.flags,
    t = TALK[id];
  if (f['rz_' + id]) return done();
  const lines = f['rs_' + id] ? [t.again] : t.pre;
  f['rs_' + id] = 1;
  say(lines, () =>
    openRiddle(id, (tips) => {
      f['rz_' + id] = 1;
      if (!tips) {
        game.S.sparks = Math.min(9999, game.S.sparks + PRIZE);
        showBanner(`Ohne Tipp gelöst · ${PRIZE} Funken`, true);
      }
      store();
      say([t.post], done);
    }),
  );
}
