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
      '|Ein Schloss aus vier Messingringen, in jeden ist eine Kerbe gefeilt. Der letzte Wärter wollte wohl keinen Besuch.',
    ],
    again: '|Das Kompassschloss. Die Kerben stehen noch durcheinander.',
    post: '|Vier Kerben, eine Linie: Norden. Das Schloss klickt, und eine Steinplatte schwenkt auf.',
  },
  clam: {
    pre: [
      '|Eine Riesenmuschel, daneben drei Krüge. Auf Wachstuch: „Fünf Maß Meerwasser, genau. Meinen Bruder hat sie die Hand gekostet.“',
    ],
    again: '|Die Muschel wartet auf genau fünf Maß.',
    post: '|Du gießt fünf Maß hinein. Ganz langsam geht die Muschel auf. Du greifst schnell zu.',
  },
  night: {
    pre: [
      'Hanna|Drei Zeugen, und jeder weiß nur ein Stück. Lass uns die Nacht zusammensetzen. Was kam zuerst?',
    ],
    again: 'Hanna|Noch mal von vorn. Was kam zuerst?',
    post: 'Hanna|Er hat sie gewarnt. ZUERST hat er alle gewarnt. Wer tut so was und zündet danach die halbe Stadt an?',
  },
  headline: {
    pre: [
      '|Zwischen den Zeitungsstapeln liegt ein Extrablatt, in neun Stücke gerissen. Jemand wollte, dass es keiner mehr liest.',
    ],
    again: '|Die Schnipsel liegen noch da.',
    post: '|Du klebst die Stücke mit Kleister vom Plakat zusammen. Jetzt kann man es wieder lesen.',
  },
  graves: {
    pre: [
      '|Vierzig Holzkreuze, Reihe um Reihe. Der Ruß hat die Namen gefressen. Am Zaun hängt das Buch des Totengräbers.',
      '|Bei den letzten fünf hat er nicht aufgeschrieben, wer wo liegt. Nur, wer neben wem. Vielleicht reicht das.',
    ],
    again: '|Fünf Kreuze fehlen noch im Buch.',
    post: '|Du schreibst mit Kohle die Namen auf das Holz. Morgen hat der Ruß sie wieder. Aber du hast sie jetzt auch.',
  },
  cipher: {
    pre: [
      '|Das Gewerkschaftshaus, von der Wache verwüstet. Nur eine Eisenkassette haben sie nicht aufbekommen.',
      '|Vier Buchstabenräder. Auf der Rückseite klebt eine Notiz.',
    ],
    again: '|Die Eisenkassette mit den vier Buchstaben.',
    post: '|GLUT. Die Kassette springt auf. Drinnen liegt ein Heft, sorgfältig in Wachspapier gewickelt.',
  },
  morse: {
    pre: [
      'Ida|Da bist du. Ich bin Ida, die Funkerin. Seit drei Nächten kommt dasselbe Signal rein, immer vier Buchstaben.',
      'Ida|Meine Hände zittern zu sehr zum Mitschreiben. Lies du die Lampe. Das ist das Rufwort, dann lässt er uns mithören.',
    ],
    again: 'Ida|Das Signal läuft noch. Vier Buchstaben.',
    post: 'Ida|FUNK. Er benutzt MEIN Rufwort. Woher kennt er … Setz die Kopfhörer auf. Hör zu.',
  },
  memory: {
    pre: [
      'Robbi|PIEP. ICH HABE ETWAS AUFGEZEICHNET. MEINE SPEICHERRINGE SIND VERSTELLT. ICH KANN MICH NICHT ERINNERN.',
      'Robbi|BITTE NICHT GEGEN DEN KOPF SCHLAGEN. DAS HAT DER LETZTE TECHNIKER VERSUCHT.',
    ],
    again: 'Robbi|SPEICHER WEITER VERSTELLT. ICH WARTE. ICH WARTE GERN.',
    post: 'Robbi|SPEICHER LESBAR. OH. JETZT WEISS ICH ES WIEDER.',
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
