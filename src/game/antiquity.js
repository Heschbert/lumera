/**
 * Antike: Gespräche in der Polis Lumeria, Maras Markt, Sophrons Rätsel und
 * die Spiele im Stadion. Die Menschen sind die Nachfahren des Ur-Dorfs und
 * die Vorfahren der Leute aus Lumera.
 */
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { price } from './choices.js';
import { game } from '../core/state.js';
import { setTile } from '../render/chunks.js';
import { ask, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { ANTI_GATE } from '../world/antike.js';
import { MAR } from '../world/tiles.js';
import { pick } from './house.js';
import { heal, stat } from './progress.js';

const LINES = {
  brannos: [
    'Brannos|Bronze! Kupfer und Zinn, zusammen geschmolzen. Härter als jeder Faustkeil.',
    'Brannos|Dein Schwert ist aus … Eisen? Unsinn. So etwas kann noch niemand schmieden.',
    'Brannos|Ich schmiede Helme für die Spiele. Und Pfannen. Vor allem Pfannen.',
    'Brannos|Mein Ur-ur-ur-Großvater hat Steine aneinandergeschlagen. Ich schlage Metall. Familientradition.',
  ],
  lia: [
    'Lia|Ich male Vasen. Schwarze Figuren auf rotem Ton. Oder rote auf schwarzem – je nach Laune.',
    'Lia|Diese Amphore zeigt Gruon beim Diskuswurf. Er hat darauf bestanden, dass ich ihn größer male.',
    'Lia|Meine Vorfahren haben an Höhlenwände gemalt. Ich male auf Vasen. Die kann man wenigstens mitnehmen.',
    'Lia|Wenn du die Spiele gewinnst, male ich dich! Mit Lorbeerkranz. Und mehr Muskeln.',
  ],
  pimon: [
    'Pimon|Ich lerne schreiben! Alpha, Beta, Gamma … danach wird es schwer.',
    'Pimon|Wenn ich groß bin, werde ich Olympionike. Oder Philosoph. Die müssen nicht rennen.',
    'Pimon|Sophron sagt, man soll alles hinterfragen. Ich hab gefragt, warum ich ins Bett muss. Hat nicht geklappt.',
    'Pimon|Der Mann in Schwarz nennt seine Toga „Anzug“. Komischer Typ.',
  ],
  gruon: [
    'Gruon|Ich bin Gruon! 66 Meter mit dem Diskus! Mein Ur-Ur-Opa hat nur Steine getragen.',
    'Gruon|Training, Training, Training. Und Oliven. Viele Oliven.',
    'Gruon|Der Trick beim Diskus? Nicht zu früh loslassen. Und nicht zu spät. Genau dazwischen.',
    'Gruon|Wenn du meinen Rekord brichst, trainiere ich eben doppelt so viel. Ehrenwort.',
  ],
  brick: [
    'Brick|Toga? Nein danke. Ich bleib beim Anzug. Den kann man wenigstens bügeln.',
    'Brick|Hier gibt es schon Theater mit Eintrittskarten. Endlich etwas, das ich kontrollieren kann.',
    'Brick|Die diskutieren stundenlang auf dem Marktplatz. Wie in der BEIZ um drei Uhr morgens.',
    'Brick|Ich wollte die Spiele bewachen. Man sagte mir, Läufer brauchen keinen Türsteher.',
    'Brick|Wieder kein Netz. Aber immerhin fließendes Wasser. Fortschritt.',
  ],
};

/** Gespräche der Antike. Liefert true, wenn hier geantwortet wurde. */
export function talkAnti(n) {
  const S = game.S;
  if (n.id === 'thea') return (talkThea(), true);
  if (n.id === 'mara') return (talkMara(), true);
  if (n.id === 'sophron') return (talkSophron(), true);
  if (n.id === 'judge') return (talkJudge(), true);
  if (n.id === 'gruon' && S.flags.ant_games)
    return (
      say([
        pick('gruon_lost', [
          'Gruon|Du hast mich geschlagen! Respekt, Fremder. Nächstes Jahr bin ich wieder dran.',
          'Gruon|Ich trainiere jetzt mit zwei Disken. Gleichzeitig. Das wird bestimmt gut.',
        ]),
      ]),
      true
    );
  if (n.id === 'lia' && S.done.labyr)
    return (
      say([
        pick('lia_done', [
          'Lia|Ich male dich gerade auf eine Amphore – gegen den Stierkoloss! Er ist klein, du bist groß.',
          'Lia|Die Vase mit dir ist schon verkauft. Drei Mal. Ich male schnell nach.',
        ]),
      ]),
      true
    );
  if (LINES[n.id]) return (say([pick('an_' + n.id, LINES[n.id])]), true);
  return false;
}

function talkThea() {
  const S = game.S,
    f = S.flags;
  if (!f.ant_met) {
    f.ant_met = 1;
    store();
    return say([
      'Thea|Ein Reisender aus dem Wirbel! Willkommen in Lumeria. Ich bin Thea, Archontin des Rates.',
      'Thea|Du kommst zur rechten Zeit. Die Ewige Flamme in unserem Tempel ist erloschen.',
      'Thea|Taurox, der Stierkoloss, hat sie ins Labyrinth im Norden geschleppt. Seitdem ist es dunkel in den Herzen.',
      'Thea|Das Bronzetor zum Labyrinth öffnet der Rat nur dem Sieger der Spiele. So ist das Gesetz – auch wenn es gerade unpraktisch ist.',
      'Thea|Geh ins Stadion im Osten. Kampfrichter Nikandros erwartet dich. Schlag Gruons Rekord im Diskuswurf!',
    ]);
  }
  if (!f.ant_games)
    return say([
      'Thea|' +
        pick('thea_games', [
          'Das Stadion liegt im Osten, vorbei an den Marktständen. Pass auf die Wildschweine auf.',
          'Gruon hält den Rekord: 66 Meter. Ein guter Wurf braucht das richtige Gefühl für den Augenblick.',
          'Ohne Sieg kein Labyrinth. Ich habe versucht, das Gesetz zu ändern. Der Rat diskutiert noch. Seit drei Tagen.',
        ]),
    ]);
  if (!S.done.labyr)
    return say([
      'Thea|Der Sieger der Spiele! Das Bronzetor im Norden steht dir offen.',
      'Thea|Im Labyrinth verirrt man sich leicht. Halte dich an die Mitte – dort führen die Gänge weiter.',
      'Thea|Taurox schnaubt, bevor er losstürmt. Dann weich zur Seite aus und schlag zu, wenn er gegen die Wand gekracht ist.',
    ]);
  if (!f.ant_end) {
    f.ant_end = 1;
    S.sparks = Math.min(9999, S.sparks + 80);
    S.shards += 1;
    sfx.secret();
    store();
    return say([
      'Thea|Die Ewige Flamme! Sieh nur, wie sie im Tempel leuchtet. Ganz Lumeria feiert dich.',
      'Thea|Der Rat hat beschlossen – ausnahmsweise einstimmig –, dir eine Statue zu errichten. Vorerst ist es eine Zeichnung.',
      'Thea|Nimm diese 80 Drachmen … äh, Funken, und einen Lichtsplitter aus dem Tempelschatz.',
      'Thea|Der Strudel ruft dich weiter. Die Zeit läuft vorwärts, Reisender. Und du mit ihr.',
      '|Du hast die Antike gemeistert! Der Zeitstrudel führt dich jetzt weiter – zur Seefahrt nach Lumenhafen.',
    ]);
  }
  say([
    'Thea|' +
      pick('thea_end', [
        'Seit die Flamme wieder brennt, diskutiert der Rat viel friedlicher. Nur noch zwei Stunden pro Frage.',
        'Pimon will jetzt auch ins Labyrinth. Ich habe ihm ein Labyrinth aus Kissen gebaut.',
        'Erzähl mir von deiner Zeit! Gibt es dort einen Rat? Und ist er auch so langsam?',
      ]),
  ]);
}

/** Mara: Markt mit Oliven, Tonbomben und Bronzepfeilen. */
function talkMara() {
  const S = game.S,
    opts = [],
    acts = [];
  const buy = (c, fn) => () => {
    if (S.sparks < price(c))
      return say(['Mara|Das reicht nicht, mein Freund. Auf der Agora wird nicht angeschrieben.']);
    S.sparks -= price(c);
    fn();
    sfx.pick();
    store();
    say([
      pick('mara_thx', [
        'Mara|Ein gutes Geschäft für uns beide! Vor allem für mich.',
        'Mara|Möge es dir Glück bringen. Und mir Kundschaft.',
      ]),
    ]);
  };
  opts.push('Oliven und Brot (heilt viel) – 5');
  acts.push(buy(5, () => heal(0.35)));
  if (S.items.bombs) {
    opts.push('5 Tonbomben – 15');
    acts.push(buy(15, () => (S.bombs = Math.min(stat.maxBombs(), S.bombs + 5))));
  }
  if (S.items.bow) {
    opts.push('10 Bronzepfeile – 15');
    acts.push(buy(15, () => (S.arrows = Math.min(stat.maxArrows(), S.arrows + 10))));
  }
  opts.push('Nur schauen');
  acts.push(() =>
    say(['Mara|Schauen kostet nichts. Noch nicht. Der Rat denkt über eine Schausteuer nach.']),
  );
  ask(
    'Mara',
    pick('mara_hi', [
      `Frisch vom Markt! Du hast ${S.sparks} Funken. Was darf es sein?`,
      `Oliven, Ton, Bronze – alles da! ${S.sparks} Funken in der Tasche?`,
    ]),
    opts,
    (k) => acts[k](),
  );
}

/** Sophron stellt drei Rätsel. Wer alle löst, bekommt einmalig 30 Funken. */
const RIDDLES = [
  {
    q: 'Was wird nass, während es trocknet?',
    a: ['Die Sonne', 'Ein Handtuch', 'Der Wind'],
    ok: 1,
  },
  {
    q: 'Morgens geht es auf vier Beinen, mittags auf zwei, abends auf drei. Was ist es?',
    a: ['Der Mensch', 'Ein Hund', 'Ein Tisch'],
    ok: 0,
  },
  {
    q: 'Je mehr du davon wegnimmst, desto größer wird es. Was ist es?',
    a: ['Ein Berg', 'Ein Kuchen', 'Ein Loch'],
    ok: 2,
  },
];

function talkSophron() {
  const S = game.S;
  if (S.flags.ant_quiz)
    return say([
      'Sophron|' +
        pick('sophron_end', [
          'Ich weiß, dass ich nichts weiß. Aber du weißt erstaunlich viel.',
          'Denken ist wie Laufen: Wer es übt, kommt weiter. Wer es nicht übt, kommt zu Mara.',
          'Wenn ein Baum im Olivenhain umfällt und keiner hört es – ist Pimon dann trotzdem schuld?',
        ]),
    ]);
  const step = (i) => {
    if (i >= RIDDLES.length) {
      S.flags.ant_quiz = 1;
      S.sparks = Math.min(9999, S.sparks + 30);
      sfx.secret();
      store();
      return say([
        'Sophron|Alle drei gelöst! Du denkst wie ein Philosoph. Und läufst wie ein Athlet. Beunruhigend.',
        '|Du erhältst 30 Funken.',
      ]);
    }
    const r = RIDDLES[i];
    ask('Sophron', `Rätsel ${i + 1}: ${r.q}`, r.a, (k) => {
      if (k === r.ok) {
        sfx.pick();
        step(i + 1);
      } else
        say(['Sophron|Hm. Eine mutige Antwort. Leider falsch. Denk in Ruhe nach und komm wieder.']);
    });
  };
  say(
    [
      'Sophron|Ah, ein Fremder mit Fragen im Gesicht. Ich bin Sophron. Ich stelle lieber Fragen, als sie zu beantworten.',
      'Sophron|Löse meine drei Rätsel, und ich gebe dir etwas für deinen Beutel.',
    ],
    () => step(0),
  );
}

function talkJudge() {
  const S = game.S;
  if (!S.flags.ant_met)
    return say([
      'Nikandros|Halt! Nur angemeldete Teilnehmer! Lass dich zuerst beim Rat auf der Agora eintragen.',
    ]);
  if (S.flags.ant_games)
    return say([
      'Nikandros|' +
        pick('judge_end', [
          'Der Sieger der Spiele! Dein Name wird in Marmor gemeißelt. Zurzeit ist er mit Kreide vorgezeichnet.',
          'Gruon trainiert seit deinem Wurf jeden Tag. Er hat sogar aufgehört, Oliven zu essen. Fast.',
        ]),
    ]);
  ask(
    'Nikandros',
    'Willkommen im Stadion! Drei Würfe mit dem Diskus. Wer Gruons 66 Meter übertrifft, gewinnt die Spiele. Bereit?',
    ['Werfen!', 'Noch nicht'],
    (k) => {
      if (k === 0) openMinigame('disc', gamesWon);
      else say(['Nikandros|Dann wärm dich auf. Dehnen nicht vergessen!']);
    },
  );
}

/** Die Spiele sind gewonnen: Bronzetor öffnen, Lorbeer für Lio. */
export function gamesWon() {
  const S = game.S;
  S.flags.ant_games = 1;
  for (const [x, y] of ANTI_GATE) setTile(game.over, x, y, MAR);
  sfx.flame();
  game.shake = 0.3;
  store();
  say([
    'Nikandros|Neuer Rekord! Der Sieger der Spiele heißt … äh … der Fremde aus dem Wirbel!',
    'Gruon|Nicht schlecht! Aber nächstes Mal werfe ich mit links. Ich bin nämlich Linkshänder. Glaube ich.',
    'Nikandros|Nach dem Gesetz öffnet der Rat dir das Bronzetor im Norden. Das Labyrinth erwartet dich!',
  ]);
}
