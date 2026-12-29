/**
 * Miras Preis (Story S1, #107): Um einen Schattenkern herauszuziehen, nimmt das Amulett Licht, und zwar aus
 * Miras Erinnerungen an Lumera. Je geretteter Schattenträger verliert sie eine. Die Muschel derselben Zeit
 * hält sie fest: vorher gefunden, geht nichts verloren; später gefunden, kehrt sie zurück.
 * Flagge `mem_<id>`: der Preis wurde ohne Muschel bezahlt (alte Spielstände haben sie nicht, dort gilt alles
 * als gehalten). Wo eine Erinnerung fehlt, kommt eine fremde zum Vorschein (`alien`).
 */
import { hum, sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { moment } from '../render/fx.js';
import { say } from '../ui/dialog.js';
import { hideHint } from '../ui/toast.js';

/** saved: Flagge der Rettung · shell: Truhe der Muschel · see: was Lio aufleuchten sieht. */
export const MEMORIES = [
  {
    id: 'kroh',
    saved: 'kroh_saved',
    shell: 'st:shell',
    name: 'Die Leiter',
    see: 'Eine Leiter an einer Klippe. Ein Mädchen lässt die Beine baumeln und lacht.',
    gone: 'Mira|Warum steht da eine Leiter? Hat die jemand vergessen?',
    alien: 'Mira|Ich hab von einem Stern geträumt. Er war eingesperrt. Er hat gesungen.',
    back: 'Mira|Die Leiter! Du hast sie immer gehalten. Ganz fest.',
  },
  {
    id: 'pyth',
    saved: 'pyth_saved',
    shell: 'an:shell',
    name: 'Aldrens Stimme',
    see: 'Ein alter Mann mit einer Laterne. Er brummt etwas, und ein Mädchen brummt es ihm nach.',
    gone: 'Mira|Ysolde sagt, hier hat ein alter Mann gewohnt. Wenn ich an ihn denke, ist es ganz still.',
    alien:
      'Mira|Früher hab ich unter einem Tisch geschlafen. Da haben Lichter geblinkt. Das war schön.',
    back: 'Mira|Aldren hat gebrummt beim Reden. Wie ein Bär. Ich hör ihn wieder.',
  },
  {
    id: 'varga',
    saved: 'varga_alive',
    shell: 'se:shell',
    name: 'Das Meer',
    see: 'Das Meer am Morgen. Jemand rennt hinein, mit Schuhen, und schreit vor Freude.',
    gone: 'Mira|Was ist das große Graue da vorne? Es hört gar nicht auf.',
    alien:
      'Mira|Da, wo ich herkomme, ist kein Wasser. Da ist nur Staub. Man kann darin ganz hoch springen.',
    back: 'Mira|Das Meer. Natürlich, das Meer! Wie konnte ich das denn vergessen?',
  },
  {
    id: 'stahl',
    saved: 'stahl_freed',
    shell: 'sm:shell',
    name: 'Die Muscheln',
    see: 'Eine Kinderhand voller Muscheln. „Die hier ist fast ganz! Schau!“',
    gone: 'Mira|In meiner Tasche sind lauter kaputte Schalen. Wer steckt denn so was ein?',
    alien:
      'Mira|Ich hab mal Steine gesammelt. Die haben gefunkelt, wenn man sie schüttelt. Sieben, in einer Reihe.',
    back: 'Mira|Sieben brauche ich. Für die Kette. Du hast es nicht vergessen, oder?',
  },
  {
    id: 'edda',
    saved: 'edda_saved',
    shell: 'el:shell',
    name: 'Dass sie einen Bruder hat',
    see: 'Zwei Kinder unter einer Decke, draußen Sturm. „Du bist ja da“, sagt das kleinere.',
    gone: 'Mira|Du kommst oft her. Hast du keine Familie?',
    alien: 'Mira|Ich hab einen Papa. Glaube ich. Er hat ganz müde Augen. Kennst du ihn?',
    back: 'Mira|Ich hab einen Bruder. Und der steht hier und guckt komisch.',
  },
  {
    id: 'sven',
    saved: 'sven_saved',
    shell: 'ci:shell',
    name: 'Lios Gesicht',
    see: 'Dein eigenes Gesicht. So, wie sie es gesehen hat: ein bisschen doof und sehr groß.',
    gone: '|Sie sieht dich an, freundlich und leer, wie man einen Fremden ansieht.',
    alien: 'Mira|Morgen hab ich Geburtstag. Papa hat gesagt, ich darf den Knopf drücken.',
    back: 'Mira|Da ist es ja wieder, dein doofes Gesicht.',
  },
];
const byId = (id) => MEMORIES.find((m) => m.id === id);

/** Hat Mira diese Erinnerung gerade verloren? */
export const isLost = (m, S = game.S) => !!S.flags['mem_' + m.id] && !S.opened[m.shell];
/** Wie viele Erinnerungen fehlen Mira? */
export const lostCount = (S = game.S) => MEMORIES.filter((m) => isLost(m, S)).length;

/** Zusatz zur Frage am Kern: Was kostet das Retten? Erst, wenn Lio den Preis kennt (`mem_known`). */
export function priceHint(id, S = game.S) {
  if (!S.flags.mem_known) return '';
  const m = byId(id);
  return S.opened[m.shell]
    ? ' Die Muschel aus dieser Zeit schützt Miras Erinnerung.'
    : ` Wenn du rettest, vergisst Mira: „${m.name}“.`;
}

/** Bild einer Erinnerung zeigen (render/memory.js). `fade`: verblasst am Ende, `fit`: über einer Frage. */
export function showMemory(k, fade = false, fit = false) {
  hideHint();
  game.memFx = { k, t: 0, fade, fit };
}

/** Der Preis einer Rettung: Das Bild leuchtet auf und verlischt, oder die Muschel hält es. */
export function payPrice(id, next) {
  const S = game.S,
    m = byId(id),
    held = !!S.opened[m.shell],
    known = S.flags.mem_known;
  if (!held) S.flags['mem_' + id] = 1;
  store();
  const first = S.flags.mem_known
    ? '|Das Amulett glüht. Es nimmt dafür eine Erinnerung von Mira.'
    : '|Plötzlich siehst du ein Bild. Es ist nicht deine Erinnerung.';
  say([first], () => {
    showMemory(id, !held);
    moment('light');
    sfx.heart();
    say(['|' + m.see], () => {
      if (!held) hum(4, 0.02);
      say(
        [
          held
            ? '|Das Bild wird blass. Da leuchtet die Muschel in deiner Tasche, und es bleibt. Mira hat nichts vergessen.'
            : known
              ? '|Das Bild ist weg. Mira hat es vergessen.'
              : '|Dann ist es weg. War das eine Erinnerung von Mira?',
        ],
        () => {
          game.memFx = null;
          next();
        },
      );
    });
  });
}

/** Hat Mira Neues zu sagen (für den Hinweis am Zeitstrudel)? */
export function miraNews(S = game.S) {
  const f = S.flags;
  if (!f.st_end || f.space_end) return false;
  return !f.page_8 || MEMORIES.some((m) => isLost(m, S) && !f['mq_' + m.id]);
}
