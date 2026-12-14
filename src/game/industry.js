/**
 * Industrie: Gespräche in der Fabrikstadt Lumenstadt, Sabines Bäckerei,
 * Lilis Fotoapparat und das Druckventil an der Dampflok.
 */
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { price } from './choices.js';
import { game } from '../core/state.js';
import { setTile } from '../render/chunks.js';
import { ask, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { STEAM_GATE } from '../world/steam.js';
import { CB } from '../world/tiles.js';
import { pick } from './house.js';
import { heal, stat } from './progress.js';

const LINES = {
  otto: [
    'Otto|Bahnhofsvorsteher Otto, sehr erfreut. Der Fahrplan ist heilig. Leider fährt gerade nichts.',
    'Otto|Früher hat man Wochen gebraucht bis ans Meer. Mit der Bahn: einen Nachmittag! Wenn sie fährt.',
    'Otto|Ich habe meine Taschenuhr nach dem Uhrturm gestellt. Und den Uhrturm nach meiner Taschenuhr. Hm.',
  ],
  marlene: [
    'Marlene|Marlene, mir gehört die Tuchfabrik. Ohne Kesselfeuer stehen alle Webstühle still.',
    'Marlene|Meine Arbeiterinnen bekommen bei mir sonntags frei. Und Suppe. Andere Fabrikanten lachen darüber. Ich nicht.',
    'Marlene|Eine Maschine webt so viel wie zwanzig Hände. Aber sie lacht nicht und singt nicht. Das muss man bedenken.',
  ],
  gruber: [
    'Gruber|Glück auf! Ich bin Gruber, Hauer in der Zeche. Also: war. Bis der Koloss kam.',
    'Gruber|Der Dampfkoloss war mal unsere beste Fördermaschine. Dann hat er das Kesselfeuer gefressen und dreht durch.',
    'Gruber|Mein Ur-Ur-Opa hat Steine geschleppt, mein Opa Taue gezogen. Ich schaufle Kohle. Die Familie wird immer dreckiger.',
  ],
  fritz: [
    'Fritz|Extrablatt, Extrablatt! Fremder aus dem Wirbel gesichtet! … Ach, das bist ja du.',
    'Fritz|Ich verkaufe Zeitungen. Fünf am Tag. Meine Mama kauft drei davon.',
    'Fritz|In der Zeitung steht, bald fahren Kutschen ganz ohne Pferde! Glaub ich nicht. Wer zieht die dann?',
  ],
  brick: [
    'Brick|Endlich Fabriken. Laut, dreckig, voller Menschen. Fast wie ein Club um vier Uhr früh.',
    'Brick|Der Bahnhofsvorsteher hat meine Sonnenbrille bewundert. Er hält sie für eine Schweißerbrille.',
    'Brick|Hier hat jeder eine Taschenuhr. Ich habe ein Telefon. Funktioniert genauso wenig, sieht aber besser aus.',
    'Brick|Hedda will mein Headset nachbauen. Sie sagt, mit genug Draht und Kupfer kann man bald über weite Strecken sprechen.',
  ],
};

/** Gespräche der Industrie. Liefert true, wenn hier geantwortet wurde. */
export function talkSteam(n) {
  if (n.id === 'hedda') return (talkHedda(), true);
  if (n.id === 'sabine') return (talkSabine(), true);
  if (n.id === 'lili') return (talkLili(), true);
  if (LINES[n.id]) return (say([pick('sm_' + n.id, LINES[n.id])]), true);
  return false;
}

function talkHedda() {
  const S = game.S,
    f = S.flags;
  if (!f.steam_met) {
    f.steam_met = 1;
    store();
    return say([
      'Hedda|Vorsicht, heißes Blech! Du bist … aus dem Wirbel gekommen? Faszinierend. Darüber reden wir später.',
      'Hedda|Ich bin Hedda, Ingenieurin. Lumenstadt hat ein Problem: Das Kesselfeuer der Zeche ist weg.',
      'Hedda|Der Dampfkoloss Ferrox – unsere große Fördermaschine – hat es verschluckt und ist durchgedreht. Jetzt stehen Fabrik, Pumpen und Bahn still.',
      'Hedda|Das Eisentor zur Zeche lässt sich nur mit dem Kohlenzug aufziehen. Die Lok hat noch einen Rest Kohle im Tender.',
      'Hedda|Bring sie vorsichtig auf Druck. Das Ventil sitzt an der Lok am Bahnhof. Aber nicht zu viel – sonst pfeift das Sicherheitsventil!',
    ]);
  }
  if (!f.steam_valve)
    return say([
      'Hedda|' +
        pick('hedda_valve', [
          'Die Lok steht am Bahnhof, gleich hinter mir. Halt die Nadel im grünen Bereich.',
          'Gleichmäßig pumpen! Ein Kessel ist wie ein Kuchen: Zu wenig Hitze, nichts passiert. Zu viel – peng.',
          'Druck ist Kraft. Kraft ist Bewegung. Bewegung ist … ein offenes Tor. Hoffentlich.',
        ]),
    ]);
  if (!S.done.mine)
    return say([
      'Hedda|Das Eisentor ist offen! Die Zeche liegt im Norden.',
      'Hedda|Ferrox rollt los, wenn er zischt. Lass ihn gegen die Wand krachen – dann ist er kurz außer Puste.',
    ]);
  if (!f.steam_end) {
    f.steam_end = 1;
    S.sparks = Math.min(9999, S.sparks + 120);
    S.shards += 1;
    sfx.secret();
    store();
    return say([
      'Hedda|Das Kesselfeuer! Hörst du das? Die Fabrik atmet wieder. Die Pumpen laufen. Und die Bahn …',
      'Hedda|Otto weint vor Freude. Er versucht es zu verbergen. Es gelingt ihm nicht.',
      'Hedda|Hier, 120 Funken und ein Lichtsplitter. Den habe ich in einem alten Kessel gefunden. Er hat geleuchtet, also war er nicht von uns.',
      'Hedda|Ich baue jetzt etwas mit Draht und Blitzen. Elektrizität nennen sie es. Wenn du wiederkommst, leuchtet die ganze Stadt.',
      '|Du hast die Industrie gemeistert! Der Zeitstrudel kann dich weitertragen – jetzt in die Zeit von Strom und Glühbirnen.',
    ]);
  }
  say([
    'Hedda|' +
      pick('hedda_end', [
        'Die Lok fährt jetzt jeden Tag bis ans Meer. Pünktlich! Also fast.',
        'Ich habe Ferrox repariert. Er ist jetzt ganz lieb und trägt Kohlen. Manchmal summt er.',
        'Draht, Magnet, Kupfer … irgendwann spreche ich mit jemandem in einer anderen Stadt. Wetten?',
      ]),
  ]);
}

/** Lio benutzt das Ventil an der Lok. */
export function steamValve() {
  const f = game.S.flags;
  if (f.steam_valve)
    return say([
      '|Die Lok zischt zufrieden. Aus dem Schlot steigt weißer Dampf.' +
        (game.S.done.mine ? ' Der Lokführer winkt dir zu.' : ''),
    ]);
  if (!f.steam_met)
    return say([
      '|Eine Dampflok. Am Kessel ist ein großes Ventil mit einer Druckanzeige. Vielleicht weiß jemand am Bahnsteig, was man damit macht.',
    ]);
  ask(
    'Druckventil',
    'Der Kessel ist lauwarm. Pumpen, bis die Nadel im grünen Bereich steht – und dort halten?',
    ['Anheizen', 'Lieber nicht'],
    (k) => {
      if (k === 0) openMinigame('valve', valveDone);
    },
  );
}

/** Lok unter Dampf: der Kohlenzug zieht das Eisentor auf. */
export function valveDone() {
  const S = game.S;
  S.flags.steam_valve = 1;
  for (const [x, y] of STEAM_GATE) setTile(game.over, x, y, CB);
  sfx.flame();
  game.shake = 0.4;
  store();
  say([
    '|Tschuff … tschuff … tschuff-tschuff! Die Lok ruckt an und zieht die schwere Kette am Eisentor.',
    '|Mit lautem Rasseln öffnet sich das Tor im Norden. Der Weg zur Zeche ist frei!',
  ]);
}

/** Sabine: Bäckerei mit Brot, Sprengpatronen und Stahlpfeilen. */
function talkSabine() {
  const S = game.S,
    opts = [],
    acts = [];
  const buy = (c, fn) => () => {
    if (S.sparks < price(c))
      return say(['Sabine|Anschreiben geht leider nicht. Das hat mein Vater abgeschafft.']);
    S.sparks -= price(c);
    fn();
    sfx.pick();
    store();
    say([
      pick('sabine_thx', [
        'Sabine|Danke schön! Das Brot ist von heute früh, fünf Uhr. Ich bin sehr müde.',
        'Sabine|Komm bald wieder. Morgen gibt es Kartoffelsuppe. Übermorgen auch.',
      ]),
    ]);
  };
  opts.push('Brot und heiße Suppe (heilt viel) – 5');
  acts.push(buy(5, () => heal(0.35)));
  if (S.items.bombs) {
    opts.push('5 Sprengpatronen – 15');
    acts.push(buy(15, () => (S.bombs = Math.min(stat.maxBombs(), S.bombs + 5))));
  }
  if (S.items.bow) {
    opts.push('10 Stahlpfeile – 15');
    acts.push(buy(15, () => (S.arrows = Math.min(stat.maxArrows(), S.arrows + 10))));
  }
  opts.push('Nur gucken');
  acts.push(() => say(['Sabine|Gucken ist frei. Riechen auch. Hmm, frisches Brot.']));
  ask(
    'Sabine',
    pick('sabine_hi', [
      `Bäckerei und Krämerladen! Du hast ${S.sparks} Funken. Was brauchst du?`,
      `Frisches Brot, Patronen, Pfeile – ${S.sparks} Funken, da lässt sich was machen.`,
    ]),
    opts,
    (k) => acts[k](),
  );
}

/** Lili: Fotografin. Einmal stillhalten – dafür gibt es ein paar Funken. */
function talkLili() {
  const S = game.S;
  if (!S.flags.steam_photo) {
    return ask(
      'Lili',
      'Ich bin Lili, Fotografin! Mit diesem Kasten halte ich Bilder fest, für immer. Darf ich dich fotografieren? Du musst nur stillhalten.',
      ['Gern!', 'Nein danke'],
      (k) => {
        if (k) return say(['Lili|Schade. Du hättest ein großartiges Gesicht für die Zeitung.']);
        S.flags.steam_photo = 1;
        S.sparks = Math.min(9999, S.sparks + 20);
        game.flash = 0.6;
        sfx.secret();
        store();
        say([
          'Lili|Nicht bewegen … nicht blinzeln … nicht atmen … BLITZ!',
          'Lili|Perfekt! Das Bild kommt morgen in die Zeitung. Hier, 20 Funken Honorar für das Modell.',
        ]);
      },
    );
  }
  say([
    'Lili|' +
      pick('lili', [
        'Dein Bild hängt jetzt im Schaufenster. Die Leute fragen, warum du so ernst guckst.',
        'Meine Ur-Ur-Oma hat auf Höhlenwände gemalt. Ich male mit Licht. Die Familie bleibt beim Bildermachen.',
        'Ein Bild braucht eine halbe Minute. Deshalb lächelt niemand darauf. Lächle mal eine halbe Minute!',
      ]),
  ]);
}
