/**
 * Moderne: Gespräche in Lumen City, Kemals Imbiss, Mias Selfie und das
 * Zugangsterminal am Bauzaun vor dem Fernsehturm.
 */
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { price } from './choices.js';
import { game } from '../core/state.js';
import { setTile } from '../render/chunks.js';
import { ask, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { CITY_GATE } from '../world/city.js';
import { CB } from '../world/tiles.js';
import { pick } from './house.js';
import { heal, stat } from './progress.js';

const LINES = {
  ben: [
    'Ben|Ben, Bauleiter. Der Bauzaun geht nur mit Code auf. Den Code hat das Computersystem. Das Computersystem spinnt.',
    'Ben|Wir sollten den Fernsehturm streichen. Jetzt streicht er uns – alle Termine.',
    'Ben|Mein Ur-Ur-Opa hat Pyramiden … nein, Steinkreise gebaut. Ich baue Türme. Die Familie wird immer höher.',
  ],
  tom: [
    'Tom|Taxi gefällig? Geht gerade nicht. Das Navi schickt mich dauernd in den Fluss. Wir haben gar keinen Fluss.',
    'Tom|Die Ampeln blinken heute alle gleichzeitig. Rot, Grün, Gelb, Pink. Pink gab es früher nicht.',
    'Tom|Früher fuhr man Kutsche, dann Straßenbahn, jetzt Auto. Bald fliegen wir, sagt meine Tochter.',
  ],
  erna: [
    'Erna|Ich bin Erna, 84 Jahre. Mein Enkel hat mir ein Telefon geschenkt, das alles kann. Außer still sein.',
    'Erna|Früher hatte die ganze Straße ein Telefon. Beim Fernmeldeamt. Da musste man noch nett sein zum Fräulein.',
    'Erna|Junger Mann, Sie sehen aus wie aus einem alten Märchenbuch. Das ist ein Kompliment.',
  ],
  jonas: [
    'Jonas|Ich bin Jonas! Ich programmiere ein Spiel. Mit einem Helden, der durch die Zeit reist. Total ausgedacht.',
    'Jonas|Die Drohnen im Park waren mal Lieferdrohnen. Jetzt liefern sie nur noch Ärger.',
    'Jonas|Wenn ich groß bin, baue ich einen Roboter, der meine Hausaufgaben macht. Lina sagt, das ist Schummeln.',
  ],
  brick: [
    'Brick|Endlich! Hochhäuser, Neonlicht, Handys! Ich bin fast zu Hause. Nur der Club fehlt noch.',
    'Brick|Mein Telefon hat hier sogar Empfang. Einen Balken. Den nehme ich.',
    'Brick|Der Imbiss hat bis drei Uhr nachts offen. Ich sage ja: fast wie zu Hause.',
    'Brick|Die Leute hier starren alle auf kleine Bildschirme. Ich trage Sonnenbrille, damit ich nicht auch anfange.',
  ],
};

/** Gespräche der Moderne. Liefert true, wenn hier geantwortet wurde. */
export function talkCity(n) {
  if (n.id === 'lina') return (talkLina(), true);
  if (n.id === 'kemal') return (talkKemal(), true);
  if (n.id === 'mia') return (talkMia(), true);
  if (LINES[n.id]) return (say([pick('ci_' + n.id, LINES[n.id])]), true);
  return false;
}

function talkLina() {
  const S = game.S,
    f = S.flags;
  if (!f.city_met) {
    f.city_met = 1;
    store();
    return say([
      'Lina|Warte – du bist aus dem Zeitstrudel gekommen? Mein Handy hat gerade „unbekanntes Gerät“ gemeldet. Das warst dann wohl du.',
      'Lina|Ich bin Lina, Programmiererin. Lumen City ist eine smarte Stadt: Ampeln, Bahnen, Licht – alles hängt am Netz.',
      'Lina|Aber im Fernsehturm hat sich ein Störgeist eingenistet. Glitch. Ein Programm, das sich selbstständig gemacht hat. Es hat die Neonflamme gestohlen, unser Notstromherz.',
      'Lina|Seitdem spielt alles verrückt. Und den Bauzaun zum Turm hat Glitch mit einem neuen Code verriegelt.',
      'Lina|Das Terminal steht am Bauzaun im Norden. Drei Ziffern, jede nur einmal. Mit etwas Logik knackst du das!',
    ]);
  }
  if (!f.city_code)
    return say([
      'Lina|' +
        pick('lina_code', [
          'Ein Punkt heißt: richtige Ziffer an der richtigen Stelle. Ein Kreis: richtige Ziffer, falsche Stelle.',
          'Tipp: Fang mit 1 2 3 an. Dann weißt du, wie viele davon im Code sind.',
          'Das Terminal steht rechts vom Weg nach Norden, beim Bauzaun.',
        ]),
    ]);
  if (!S.done.tv)
    return say([
      'Lina|Der Bauzaun ist offen! Der Fernsehturm steht im Norden.',
      'Lina|Glitch schwebt hin und her und schickt Drohnen. Hau die Drohnen weg und erwisch ihn, wenn er nah ist.',
    ]);
  if (!f.city_end) {
    f.city_end = 1;
    S.sparks = Math.min(9999, S.sparks + 160);
    S.shards += 1;
    sfx.secret();
    store();
    return say([
      'Lina|Die Neonflamme! Schau – die Ampeln schalten wieder richtig, die Videowand zeigt keine Fratze mehr!',
      'Lina|Ich habe Glitchs Programm in einen alten Taschenrechner gesperrt. Er rechnet jetzt Matheaufgaben für Jonas. Er hasst es.',
      'Lina|Hier, 160 Funken und ein Lichtsplitter. Er war im Turm und hat in allen Farben geschimmert.',
      'Lina|Weißt du, wovon ich träume? Von Städten auf dem Mond. Von Schiffen zwischen den Sternen. Irgendwann …',
      '|Du hast die Moderne gemeistert! Der Zeitstrudel kann dich weitertragen – jetzt ganz weit in die Zukunft, zu den Sternen.',
    ]);
  }
  say([
    'Lina|' +
      pick('lina_end', [
        'Alles läuft wieder. Die Stadt summt wie ein zufriedener Computer.',
        'Jonas hat dich in sein Spiel eingebaut. Du hast dort ein Schwert und eine Kapuze. Passt, oder?',
        'Wer weiß, was die Zukunft bringt. Raumstationen? Roboterfreunde? Ich bin gespannt.',
      ]),
  ]);
}

/** Lio benutzt das Terminal am Bauzaun. */
export function cityTerminal() {
  const f = game.S.flags;
  if (f.city_code)
    return say([
      '|Auf dem Bildschirm steht: „ZUGANG GEWÄHRT. Schönen Tag noch!“ Darunter ein Smiley.',
    ]);
  if (!f.city_met)
    return say([
      '|Ein Terminal mit Tastenfeld. Auf dem Bildschirm blinkt: „CODE EINGEBEN“. Vielleicht weiß jemand in der Stadt mehr.',
    ]);
  ask(
    'Terminal',
    'ZUGANGSCODE ERFORDERLICH. Drei Ziffern von 1 bis 6, jede nur einmal. Knacken?',
    ['Code knacken', 'Später'],
    (k) => {
      if (k === 0) openMinigame('code', codeDone);
    },
  );
}

/** Code geknackt: der Bauzaun fährt zur Seite. */
export function codeDone() {
  const S = game.S;
  S.flags.city_code = 1;
  for (const [x, y] of CITY_GATE) setTile(game.over, x, y, CB);
  sfx.flame();
  game.shake = 0.2;
  store();
  say([
    '|Piep! Das Terminal leuchtet grün. Mit einem Surren fährt der Bauzaun im Norden zur Seite.',
    'Ben|Na also! Ich wusste, dass das jemand kann. Ich selbst habe es mit 1 1 1 versucht. Vierzig Mal.',
  ]);
}

/** Kemal: Imbiss mit Pommes, Feuerwerk und Pfeilen. */
function talkKemal() {
  const S = game.S,
    opts = [],
    acts = [];
  const buy = (c, fn) => () => {
    if (S.sparks < price(c))
      return say(['Kemal|Tut mir leid, Kartenzahlung geht gerade nicht. Und bar reicht es nicht.']);
    S.sparks -= price(c);
    fn();
    sfx.pick();
    store();
    say([
      pick('kemal_thx', [
        'Kemal|Guten Appetit! Mit allem und scharf, wie immer.',
        'Kemal|Danke dir! Komm wieder, für Stammkunden gibt es Extra-Soße.',
      ]),
    ]);
  };
  opts.push('Pommes und Apfelschorle (heilt viel) – 5');
  acts.push(buy(5, () => heal(0.35)));
  if (S.items.bombs) {
    opts.push('5 Feuerwerkskörper – 15');
    acts.push(buy(15, () => (S.bombs = Math.min(stat.maxBombs(), S.bombs + 5))));
  }
  if (S.items.bow) {
    opts.push('10 Carbonpfeile – 15');
    acts.push(buy(15, () => (S.arrows = Math.min(stat.maxArrows(), S.arrows + 10))));
  }
  opts.push('Nur die Karte anschauen');
  acts.push(() =>
    say(['Kemal|Lies ruhig. Die Karte hat 48 Gerichte. Alle bestellen trotzdem Pommes.']),
  );
  ask(
    'Kemal',
    pick('kemal_hi', [
      `Kemals Imbiss, 24 Stunden offen! Du hast ${S.sparks} Funken. Was darf es sein?`,
      `Hunger? ${S.sparks} Funken – dafür gibt es hier richtig was.`,
    ]),
    opts,
    (k) => acts[k](),
  );
}

/** Mia: macht ein Selfie mit dem Helden – einmal gibt es Funken. */
function talkMia() {
  const S = game.S;
  if (!S.flags.city_selfie) {
    return ask(
      'Mia',
      'OMG, dein Outfit! Mittelalter-Look ist voll im Trend. Ein Selfie zusammen? Meine Follower drehen durch!',
      ['Na gut!', 'Lieber nicht'],
      (k) => {
        if (k) return say(['Mia|Schade! Dann poste ich halt wieder meinen Kaffee.']);
        S.flags.city_selfie = 1;
        S.sparks = Math.min(9999, S.sparks + 20);
        game.flash = 0.4;
        sfx.secret();
        store();
        say([
          'Mia|Lächeln! … Und noch eins mit Schwert! … Und eins, wo du nachdenklich in die Ferne schaust!',
          'Mia|Schon 2000 Herzen! Hier, 20 Funken – mein Sponsor zahlt, wenn ich etwas Spannendes poste.',
        ]);
      },
    );
  }
  say([
    'Mia|' +
      pick('mia', [
        'Unser Selfie hat 50.000 Herzen! Die Leute wollen wissen, wo man so ein Schwert kauft.',
        'Liana hat Karten gezeichnet, Lili Fotos gemacht. Ich mache Videos. Bilder machen liegt bei uns in der Familie.',
        'Ohne Netz kein Video, ohne Video keine Follower. Danke, dass du das Netz gerettet hast!',
      ]),
  ]);
}
