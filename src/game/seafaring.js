/**
 * Seefahrt: Gespräche in der Hafenstadt Lumenhafen, Sabias Gewürzstand,
 * Leonas Erfindungen und die Navigationsprüfung beim Hafenmeister.
 */
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { price } from './choices.js';
import { game } from '../core/state.js';
import { setTile } from '../render/chunks.js';
import { ask, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { SEA_GATE } from '../world/sea.js';
import { CB } from '../world/tiles.js';
import { pick } from './house.js';
import { heal, stat } from './progress.js';

const LINES = {
  brannelli: [
    'Brannelli|Ich gieße Glocken und Kanonen. Die Glocken klingen schöner. Die Kanonen lauter.',
    'Brannelli|Bronze ist was für Großväter. Ich arbeite mit Eisen – und manchmal mit Glück.',
    'Brannelli|Das Kontor zahlt gut. Die Kaufleute wollen alles in Kisten: Pfeffer, Seide, sogar Kartoffeln.',
  ],
  liana: [
    'Liana|Ich zeichne Seekarten. Wo noch keiner war, male ich ein Seeungeheuer hin. Das ist Tradition.',
    'Liana|Die Welt ist rund! Ich habe es ausgerechnet. Mit einer Orange und viel Geduld.',
    'Liana|Meine Vorfahrinnen haben auf Höhlenwände und Vasen gemalt. Ich male auf Pergament. Das passt in die Tasche.',
    'Liana|Siehst du den Fleck auf meiner Karte? Das ist kein Seeungeheuer. Das ist Kaffee. Glaube ich.',
  ],
  grumo: [
    'Grumo|Ahoi! Ich bin Grumo, Matrose. Ich kann jeden Knoten. Außer den in meinem Magen bei Sturm.',
    'Grumo|Zitronen essen! Sonst fallen dir auf See die Zähne aus. Sagt der Schiffsarzt.',
    'Grumo|Mein Ur-Ur-Opa hat Steine getragen, mein Opa Disken geworfen. Ich ziehe Taue. Die Familie wird immer stärker.',
  ],
  pimo: [
    'Pimo|Ich werde Schiffsjunge auf der „Morgenstern“! Wenn ich groß genug bin. Und schwimmen kann.',
    'Pimo|Leona hat mir ein Fernrohr gebaut! Damit sehe ich bis zum Leuchtturm. Der ist aber sowieso nah.',
    'Pimo|Die Piraten im Wald sind gar nicht so gefährlich. Nur ein bisschen. Und ziemlich laut.',
  ],
  brick: [
    'Brick|Endlich Menschen mit Hüten, die so tun, als wären sie wichtig. Ich fühle mich fast wie zu Hause.',
    'Brick|Ein Kontor ist wie ein Club: Wer rein will, muss jemanden kennen. Oder Pfeffer haben.',
    'Brick|Die Piraten wollten mich anheuern. Als Türsteher für ihr Schiff. Schiffe haben keine Türen, hab ich gesagt.',
    'Brick|Leona hat mein Telefon auseinandergenommen. Sie sagt, es sei „Zauberei ohne Zahnräder“.',
  ],
};

/** Gespräche der Seefahrt. Liefert true, wenn hier geantwortet wurde. */
export function talkSea(n) {
  if (n.id === 'marena') return (talkMarena(), true);
  if (n.id === 'ottavio') return (talkOttavio(), true);
  if (n.id === 'sabia') return (talkSabia(), true);
  if (n.id === 'leona') return (talkLeona(), true);
  if (LINES[n.id]) return (say([pick('se_' + n.id, LINES[n.id])]), true);
  return false;
}

function talkMarena() {
  const S = game.S,
    f = S.flags;
  if (!f.sea_met) {
    f.sea_met = 1;
    store();
    return say([
      'Marena|Ein Fremder in seltsamen Kleidern! Kommst du aus dem Wirbel? Dann bist du genau richtig.',
      'Marena|Ich bin Marena, Kapitänin der „Morgenstern“. Wir wollen hinaus, über den Rand der Karte hinaus.',
      'Marena|Aber das Leuchtturmfeuer ist erloschen. Die Tiefenkrake Ozra hat es in die Nebelgrotte im Norden gezogen. Ohne Licht laufen die Schiffe auf die Klippen.',
      'Marena|Der Hafenmeister lässt niemanden durch den Schlagbaum zur Nebelküste – nur wer das Seepatent hat.',
      'Marena|Geh zu Ottavio am Hafeneingang. Wer nach den Sternen steuern kann, bekommt das Patent.',
    ]);
  }
  if (!f.sea_nav)
    return say([
      'Marena|' +
        pick('marena_nav', [
          'Ottavio steht am Hafeneingang. Er ist streng, aber gerecht. Und er liebt Formulare.',
          'Die Sterne lügen nicht. Merk dir den Kurs, dann steuerst du ihn auch.',
          'Die „Morgenstern“ ist bereit. Nur das Licht fehlt uns noch.',
        ]),
    ]);
  if (!S.done.nebel)
    return say([
      'Marena|Du hast das Seepatent! Der Schlagbaum im Norden ist offen.',
      'Marena|In der Nebelgrotte lauert Ozra. Sie spuckt Tinte und schwimmt hin und her. Bleib in Bewegung!',
    ]);
  if (!f.sea_end) {
    f.sea_end = 1;
    S.sparks = Math.min(9999, S.sparks + 100);
    S.shards += 1;
    sfx.secret();
    store();
    return say([
      'Marena|Das Leuchtturmfeuer! Sieh nur – es strahlt bis zum Horizont!',
      'Marena|Heute Nacht laufen wir aus. Wer weiß, welche Länder hinter dem Meer warten.',
      'Marena|Nimm 100 Dukaten … äh, Funken, und einen Lichtsplitter aus unserer Schatztruhe. Den haben wir ehrlich gefunden. Fast.',
      'Marena|Und wenn dich der Wirbel weiterträgt: Grüß die Zukunft von mir. Sag ihr, wir haben es versucht.',
      '|Du hast die Seefahrt gemeistert! Der Zeitstrudel führt dich jetzt weiter – in die Zeit von Dampf und Maschinen.',
    ]);
  }
  say([
    'Marena|' +
      pick('marena_end', [
        'Das Licht leuchtet jede Nacht. Die Fischer singen schon Lieder über dich. Schiefe Lieder.',
        'Liana zeichnet eine neue Karte. Ganz oben steht: „Hier war der Fremde aus dem Wirbel“.',
        'Eines Tages segeln wir um die ganze Welt. Liana sagt, dann kommen wir von der anderen Seite zurück.',
      ]),
  ]);
}

function talkOttavio() {
  const S = game.S;
  if (!S.flags.sea_met)
    return say([
      'Ottavio|Hafenamt Lumenhafen. Ohne Anliegen kein Stempel, ohne Stempel kein Anliegen. Sprich erst mit einer Kapitänin.',
    ]);
  if (S.flags.sea_nav)
    return say([
      'Ottavio|' +
        pick('ottavio_end', [
          'Dein Seepatent ist gültig. Gestempelt, unterschrieben, gesiegelt. Dreifach.',
          'Ich habe dein Patent eingerahmt. Also die Abschrift. Das Original gehört dir.',
        ]),
    ]);
  ask(
    'Ottavio',
    'Navigationsprüfung! Die Sterne zeigen einen Kurs – Nord, Ost, Süd, West. Du steuerst ihn nach. Drei Runden. Bereit?',
    ['Prüfung starten', 'Später'],
    (k) => {
      if (k === 0) openMinigame('stars', navPassed);
      else say(['Ottavio|Wie du willst. Das Hafenamt hat Zeit. Das Hafenamt hat immer Zeit.']);
    },
  );
}

/** Prüfung bestanden: Seepatent, Schlagbaum öffnen. */
export function navPassed() {
  const S = game.S;
  S.flags.sea_nav = 1;
  for (const [x, y] of SEA_GATE) setTile(game.over, x, y, CB);
  sfx.flame();
  game.shake = 0.2;
  store();
  say([
    'Ottavio|Bestanden! Hiermit erhältst du das Seepatent von Lumenhafen. Stempel … Stempel … und noch ein Stempel.',
    'Ottavio|Der Schlagbaum im Norden ist offen. Viel Glück an der Nebelküste – und pass auf die Krake auf.',
  ]);
}

/** Sabia: Gewürzstand mit Zitronen, Pulverfässchen und Armbrustbolzen. */
function talkSabia() {
  const S = game.S,
    opts = [],
    acts = [];
  const buy = (c, fn) => () => {
    if (S.sparks < price(c))
      return say(['Sabia|Zu wenig, mein Lieber. Pfeffer ist teurer als Gold!']);
    S.sparks -= price(c);
    fn();
    sfx.pick();
    store();
    say([
      pick('sabia_thx', [
        'Sabia|Frisch aus fernen Ländern! Na gut, aus dem Lagerhaus.',
        'Sabia|Beehre uns bald wieder. Wir haben jeden Tag neue Kisten.',
      ]),
    ]);
  };
  opts.push('Zitronen und Schiffszwieback (heilt viel) – 5');
  acts.push(buy(5, () => heal(0.35)));
  if (S.items.bombs) {
    opts.push('5 Pulverfässchen – 15');
    acts.push(buy(15, () => (S.bombs = Math.min(stat.maxBombs(), S.bombs + 5))));
  }
  if (S.items.bow) {
    opts.push('10 Armbrustbolzen – 15');
    acts.push(buy(15, () => (S.arrows = Math.min(stat.maxArrows(), S.arrows + 10))));
  }
  opts.push('Nur schnuppern');
  acts.push(() => say(['Sabia|Riech ruhig. Zimt, Nelke, Muskat. Das Riechen ist umsonst.']));
  ask(
    'Sabia',
    pick('sabia_hi', [
      `Gewürze aus aller Welt! Du hast ${S.sparks} Funken. Was darf es sein?`,
      `Pfeffer, Zitronen, Pulver! ${S.sparks} Funken – das reicht für etwas Feines.`,
    ]),
    opts,
    (k) => acts[k](),
  );
}

/** Leona: Erfinderin. Erzählt von ihren Plänen (und verrät einen Tipp). */
function talkLeona() {
  const S = game.S;
  if (!S.flags.sea_leona) {
    S.flags.sea_leona = 1;
    store();
    return say([
      'Leona|Vorsicht, nicht auf die Zahnräder treten! Ich bin Leona, Erfinderin.',
      'Leona|Ich arbeite an einer Flugmaschine. Sie fliegt schon fast. Also … sie fällt sehr elegant.',
      'Leona|Ein Tipp für die Navigationsprüfung: Sag dir die Richtungen leise vor. „Nord, Nord, West …“ Das hilft dem Kopf.',
    ]);
  }
  say([
    'Leona|' +
      pick('leona', [
        'Wenn man Wasser genug erhitzt, entsteht Dampf. Und Dampf hat Kraft! Damit könnte man … ach, eines Tages.',
        'Mein Taucheranzug ist fast fertig. Er ist nur noch ein bisschen undicht. Und schwer. Und rostig.',
        'Ich habe eine Uhr gebaut, die auch auf See richtig geht. Damit weiß man, wo man ist! Ungefähr.',
        'Pimos Fernrohr war mein bisher bestes Werk. Er sieht jetzt Sterne, Schiffe – und meine Fehler.',
      ]),
  ]);
}
