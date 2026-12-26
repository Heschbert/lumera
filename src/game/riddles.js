/**
 * Denkrätsel vor den Toren (#129): Worte, Belohnung und Anschluss an Fundorte und Gespräche.
 * Aufgaben stehen in `world/riddlebook.js`, das Bild macht `ui/games/riddle.js`.
 * `S.flags['rz_' + id]` merkt sich ein gelöstes Rätsel.
 */
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { say } from '../ui/dialog.js';
import { openRiddle } from '../ui/minigames.js';

/** Funken für ein Rätsel ohne Tipp. */
const PRIZE = 25;

/** Worte davor (beim ersten Mal lang, dann kurz) und danach. */
const TALK = {
  stones: {
    pre: [
      '|Neun Steine im Moos, im Quadrat. Einige stehen, einige liegen. In der Mitte blitzt etwas in einem Spalt.',
      '|Du kippst einen an. Unter der Erde knirscht es, und die Steine daneben bewegen sich mit.',
    ],
    again: '|Der Steinkreis. Der Spalt ist noch zu.',
    post: '|Alle neun stehen. Der Boden seufzt, und der Spalt öffnet sich. Wer das gebaut hat, ist lange tot.',
  },
  bundles: {
    pre: [
      '|Neun Bündel Gras und Baumschwamm, hier hat jemand für den Winter gesammelt. Dann kam der Regen.',
      '|Nur ein Bündel ist innen trocken geblieben. Von außen sehen alle gleich aus. Daneben liegt eine Astgabel wie eine Waage.',
    ],
    again: '|Neun Bündel, eine Waage. Eins ist trocken.',
    post: '|Du brichst das Bündel auf. Staubtrocken. Es riecht nach einem Sommer, den hier keiner mehr kennt.',
  },
  logjam: {
    pre: [
      '|Ein eingestürzter Unterstand. Die Stämme haben sich ineinander verkeilt. Ganz unten liegt ein heller, trockener.',
      '|Reißt du am falschen, kommt alles herunter.',
    ],
    again: '|Der helle Stamm steckt noch fest.',
    post: '|Der Stamm rutscht heraus, trocken bis ins Mark. Darunter liegt ein kleiner Fellschuh. Du lässt ihn, wo er ist.',
  },
  caskets: {
    pre: [
      'Kleon|Der Orden der Glut? Niemand fragt nach dem Orden. Seine Rolle liegt hinter drei Siegeln.',
      'Kleon|Drei Schatullen, drei Inschriften. Der Orden hat gern gelogen. Ich sage dir nur, wie viele davon wahr sind.',
    ],
    again: 'Kleon|Noch einmal? Die Schatullen haben Zeit. Du vielleicht nicht.',
    post: 'Kleon|Drei Siegel. Du bist der Erste seit … ich glaube, du bist der Erste.',
  },
  compass: {
    pre: [
      '|Am Fuß des Leuchtturms sitzt ein Schloss aus vier Messingringen im Stein. In jeden ist eine Kerbe gefeilt.',
      '|Drehst du einen Ring, ziehen die Zahnräder andere mit. Der letzte Wärter wollte wohl keinen Besuch.',
    ],
    again: '|Das Kompassschloss. Die Kerben stehen noch durcheinander.',
    post: '|Vier Kerben, eine Linie: Norden. Das Schloss klickt, und eine Steinplatte schwenkt auf.',
  },
  ropes: {
    pre: [
      '|Zwischen den Wracks hängt eine Seekiste im Tauwerk, wie eine Fliege im Netz.',
      '|Durchschneiden geht nicht, dann stürzt sie ins Wasser. Du musst die Taue entwirren.',
    ],
    again: '|Die Seekiste hängt noch im Tauwerk.',
    post: '|Das letzte Tau gleitet frei, die Kiste sinkt dir vor die Füße. Um den Griff ist ein Halstuch geknotet.',
  },
  clam: {
    pre: [
      '|Eine Riesenmuschel, fest geschlossen. Daneben drei Krüge der Perlentaucher und ein Zettel aus Wachstuch:',
      '|„Fünf Maß Meerwasser, nicht mehr und nicht weniger. Sie zählt mit. Meinen Bruder hat sie die Hand gekostet.“',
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
  bundles: '|Neun Bündel Gras. Jemand hat für den Winter gesammelt.',
  logjam: '|Ein eingestürzter Unterstand. Besser nichts anfassen.',
  compass: '|Eine alte Kiste mit einem Kompass-Schloss. Sie gehört dir nicht.',
  ropes: '|Altes Tauwerk, hoffnungslos verknotet.',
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
      const out = [t.post];
      if (!tips) {
        game.S.sparks = Math.min(9999, game.S.sparks + PRIZE);
        out.push(`|Ohne einen einzigen Tipp gelöst: ${PRIZE} Funken.`);
      }
      store();
      say(out, done);
    }),
  );
}
