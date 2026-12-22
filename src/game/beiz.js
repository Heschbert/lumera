/**
 * Die BEIZ als Kontrastprogramm zum düsteren Spiel (siehe CLAUDE.md): derber Ton, Rausch,
 * Glücksspiel. Figuren: DJ Ambiente aka Dr. Munti (Quiz), Don Gebo (Wettrauchen, Ware),
 * Mark Travolta (Dance-Battle, rennt herum), Body (Boxsack, Kräne, Argentinien) und die
 * Bar, an der man sich besaufen kann. `clubTick` bewegt Mark und lässt Don Gebo qualmen.
 */
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { endTrip, startTrip, tripKind } from '../render/fx.js';
import { ask, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { pick } from './house.js';
import { addMarks } from './prizes.js';
import { heal } from './progress.js';

const GEBO = [
  'Legsch mir noch ne Kleene hin? … Die Kippe, Bürschle. Was denn sonst.',
  'Haja gut, dann paff ich halt auch noch eine. Irgendwo ist immer Feierabend.',
  'Meine Lunge hat schon Schlimmeres gesehen. Zum Beispiel deinen Tanzstil.',
  'Ich verkauf nix. Ich verteil Glück in Tütchen. Das ist was ganz anderes.',
  'Der Arzt hat gesagt, ich soll aufhören. Hab ich gemacht. Mit dem Arzt.',
  'Steuern zahl ich auch. In Rauch. Direkt an den Himmel.',
  'Weißt du, wer hier nicht raucht? Die Toten. Und guck, wie die aussehen.',
  'Striiiiickiiiii! … Nee, der Mark. Immer wenn ich den seh, muss ich das rufen.',
  'Äjä. Hochachtungsvoll. Du ich, jetzt! … Was wollt ich eigentlich sagen?',
  'Social Media Star bin ich, Bürschle. Zweihundert Follower. Alle Hunde.',
];

const MARK = [
  'EYYY! REGGAETON, BABY! Wer nicht tanzt, ist tot! Oder Bodo!',
  'Siehst du das Tattoo? NICKY JAM! Auf dem Oberarm! Der hat mir mal fast zurückgewunken!',
  'Ich komm gleich wieder! … Wie, ich bin noch da? EGAL, ICH KOMM GLEICH WIEDER!',
  'Treffen morgen um acht? KLAR! … Welches Morgen? Welche Acht?',
  'DALE! DALE! Drei Nächte nicht geschlafen, aber acht Nächte getanzt!',
  'PFFFFFFFF! … Sorry, Wasser im falschen Hals. Wieder.',
  '*lacht* … *heult* … *liegt auf dem Boden* … Alles gut! ICH LIEB EUCH ALLE!',
  'Ich hab dir Funken geliehen? Nee, du mir! Oder … egal, Musik ist lauter als Schulden!',
];

const BODY = [
  'Weißt du, was das Schönste auf der Welt ist? Ein Turmdrehkran. Achtzig Meter, oranges Licht bei Nacht. Gänsehaut.',
  'Nächstes Jahr bin ich weg. Argentinien. Hübsche Chicas, Sonne, und ich mach da ein Baugeschäft auf. „Body Construcciones“.',
  'Kran-Fakt: Ein guter Kran hebt mehr, als er selber wiegt. Wie ich. Fast.',
  'In Buenos Aires wird so viel gebaut, die warten nur auf mich. Und auf meine Oberarme.',
  'Hast du mal einen Kran im Sonnenuntergang gesehen? Nein? Dann hast du nicht gelebt.',
  'Äjä, die mach ich platt! … Ich meine die Hantel. Die Chicas kommen später.',
  'Immer mehrere Mädels am Start, Alter. Zeitmanagement ist alles. Und Proteinshakes.',
  'Raupenkran, Mobilkran, Turmdrehkran. Wenn du nur einen Namen behältst: Turmdrehkran.',
];

/** Allgemeinwissen für Dr. Muntis Quiz: [Frage, richtige Antwort, drei falsche]. */
const QUIZ = [
  ['Hauptstadt von Australien?', 'Canberra', 'Sydney', 'Melbourne', 'Perth'],
  ['Wie viele Beine hat eine Spinne?', '8', '6', '10', '12'],
  ['Wer malte die Mona Lisa?', 'Leonardo da Vinci', 'Michelangelo', 'Raffael', 'Rembrandt'],
  ['Größter Ozean der Erde?', 'Pazifik', 'Atlantik', 'Indischer Ozean', 'Nordpolarmeer'],
  ['Chemisches Zeichen für Gold?', 'Au', 'Ag', 'Go', 'Gd'],
  ['In welchem Jahr fiel die Berliner Mauer?', '1989', '1990', '1987', '1991'],
  ['Wie viele Minuten hat ein Tag?', '1440', '1240', '1640', '1340'],
  ['Höchster Berg der Erde?', 'Mount Everest', 'K2', 'Kilimandscharo', 'Mont Blanc'],
  ['Welcher Planet ist der Sonne am nächsten?', 'Merkur', 'Venus', 'Mars', 'Erde'],
  ['Wer schrieb „Faust“?', 'Goethe', 'Schiller', 'Kafka', 'Brecht'],
  ['Längster Fluss Europas?', 'Wolga', 'Donau', 'Rhein', 'Elbe'],
  ['Wie viele Spieler hat ein Fußballteam auf dem Platz?', '11', '10', '12', '9'],
  ['Blau und Gelb gemischt ergibt …?', 'Grün', 'Lila', 'Orange', 'Braun'],
  ['Wie viele Knochen hat ein erwachsener Mensch etwa?', '206', '106', '306', '256'],
  ['Hauptstadt von Kanada?', 'Ottawa', 'Toronto', 'Vancouver', 'Montreal'],
  ['Was misst man in Hertz?', 'Frequenz', 'Stromstärke', 'Druck', 'Temperatur'],
  ['Größtes Tier der Welt?', 'Blauwal', 'Elefant', 'Giraffe', 'Weißer Hai'],
  ['Wie viele Stunden hat eine Woche?', '168', '144', '172', '160'],
  ['Hauptstadt von Argentinien?', 'Buenos Aires', 'Córdoba', 'Santiago', 'Lima'],
  [
    'Welches Gas brauchen Pflanzen für die Fotosynthese?',
    'Kohlendioxid',
    'Sauerstoff',
    'Stickstoff',
    'Helium',
  ],
  ['Wie viele Kontinente zählt man meistens?', '7', '5', '6', '8'],
  ['Wie heißt die Hauptstadt von Japan?', 'Tokio', 'Kyoto', 'Osaka', 'Seoul'],
];

/** Muntis Spezialgebiet: der Karlsruher SC. Zwei davon landen in jeder Quizrunde. */
const KSC = [
  [
    'Wie heißt das Stadion des Karlsruher SC?',
    'Wildparkstadion',
    'Südtribüne',
    'Waldstadion',
    'Fächerarena',
  ],
  ['Welche Vereinsfarben hat der KSC?', 'Blau-Weiß', 'Rot-Weiß', 'Schwarz-Gelb', 'Grün-Weiß'],
  ['In welcher Stadt spielt der KSC?', 'Karlsruhe', 'Mannheim', 'Stuttgart', 'Freiburg'],
  [
    'Welcher spätere Welttorhüter stand früher im Tor des KSC?',
    'Oliver Kahn',
    'Jens Lehmann',
    'Manuel Neuer',
    'Sepp Maier',
  ],
  [
    'Gegen wen gelang dem KSC 1994 im UEFA-Cup ein 7:0?',
    'FC Valencia',
    'FC Barcelona',
    'Real Madrid',
    'AC Mailand',
  ],
  [
    'Wie weit kam der KSC 1993/94 im UEFA-Cup?',
    'Halbfinale',
    'Finale',
    'Achtelfinale',
    'Viertelfinale',
  ],
];

/**
 * Fragen zur eigenen Reise (#120): [Bedingung, Frage, richtig, drei falsche]. Gefragt wird nur, was Lio
 * erlebt hat.
 */
const REISE = [
  [() => 1, 'Wer hat dich als Kind aus einem Boot gezogen?', 'Aldren', 'Hadra', 'Oswin', 'Brann'],
  [() => 1, 'Wer schärft im Dorf deine Klinge?', 'Hadra', 'Wenna', 'Greta', 'Ulf'],
  [
    (S) => S.flames >= 3,
    'Was lag in allen drei Heiligtümern?',
    'Grauer Staub',
    'Schwarzes Wasser',
    'Rote Asche',
    'Meine Platten',
  ],
  [
    (S) => S.comp.have.doggo,
    'Aus welcher Zeit kommt dein Hund?',
    'Steinzeit',
    'Antike',
    'Industriezeit',
    'Aus dem Tierheim',
  ],
  [
    (S) => S.flags.st_end,
    'Was braucht ein Urfeuer?',
    'Feuerstein, Zunder, Holz',
    'Öl, Docht, Glas',
    'Kohle und Dampf',
    'Ein Feuerzeug',
  ],
  [
    (S) => S.flags.st_kroh,
    'Wer trug in der Steinzeit den Schattenkern?',
    'Kroh',
    'Bruk',
    'Ula',
    'Fenn',
  ],
  [
    (S) => S.flags.an_pyth,
    'Wer sprach in der Antike für das Orakel?',
    'Pythera',
    'Thea',
    'Pimon',
    'Kassos',
  ],
  [(S) => S.flags.sea_varga, 'Wie heißt Vargas Sohn?', 'Jonte', 'Broder', 'Grumo', 'Tjark'],
  [
    (S) => S.flags.sea_lost,
    'Wie hieß der Schiffsjunge auf dem Flaggschiff?',
    'Tjark',
    'Jonte',
    'Henk',
    'Broder',
  ],
  [
    (S) => S.flags.steam_stahl,
    'In welcher Stadt glüht das Glutherz?',
    'Rußheim',
    'Volthafen',
    'Lumen City',
    'Kap Weißwind',
  ],
  [
    (S) => S.flags.el_edda,
    'Wessen Netz hing über Volthafen?',
    'Eddas',
    'Idas',
    'Kurts',
    'Marlenes',
  ],
  [
    (S) => S.flags.brick_dead,
    'Wer stand hier zuerst an der Tür?',
    'Brick',
    'Bodo',
    'Tarik',
    'Rocco',
  ],
  [
    (S) => S.flags.space_end,
    'Wie hieß Morrhan, als er noch ein Vater war?',
    'Elias',
    'Sven',
    'Kurt',
    'Bricius',
  ],
];

/** Fragen, deren Antwort im Spielstand steht: Zahl `n` und drei Nachbarn. */
function countQuestions(S) {
  const near = (n, d) => {
    const a = [...new Set([n + d, n + 2 * d, n - d, n + 3 * d])].filter((x) => x >= 0 && x !== n);
    return [n, ...a.slice(0, 3)].map(String);
  };
  return [
    ['Wie oft bist du auf deiner Reise gefallen?', ...near(S.deaths || 0, 1)],
    ['Welche Stufe hast du gerade?', ...near(S.lv, 2)],
    ['Wie viele Bierdeckel hast du gerade in der Tasche?', ...near(S.marks || 0, 1)],
  ];
}

/** Fünf Fragen: zwei zum KSC, zwei zur eigenen Reise, eine aus dem Allgemeinwissen. */
export function quizRound(S = game.S) {
  const own = [
    ...REISE.filter(([when]) => when(S)).map((q) => q.slice(1)),
    shuffle(countQuestions(S))[0],
  ];
  return shuffle([...shuffle(KSC).slice(0, 2), ...shuffle(own).slice(0, 2), shuffle(QUIZ)[0]]);
}

function shuffle(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** Funken zahlen, sonst Absage. @returns {boolean} */
function pay(who, cost) {
  if (game.S.sparks < cost) {
    say([`${who}|Ohne Funken läuft hier gar nix. Komm wieder, wenn du flüssig bist.`]);
    return false;
  }
  game.S.sparks -= cost;
  return true;
}

const marksLine = (n) =>
  `|Dazu ${n === 1 ? 'ein Bierdeckel' : n + ' Bierdeckel'} für die Vitrine. (${game.S.marks})`;

/**
 * Spiel um Einsatz (#119): zahlen, spielen; Sieg bringt Funken und Bierdeckel, nach einer Niederlage
 * fragt `who`, ob Lio noch einmal setzt.
 */
function bet(who, id, cost, win, marks, lost) {
  if (!pay(who, cost)) return;
  store();
  openMinigame(
    id,
    () => {
      game.S.sparks += win;
      addMarks(marks);
      store();
      say([`|${win} Funken.`, marksLine(marks)]);
    },
    () =>
      ask(who, lost, [`Nochmal! (${cost} Funken)`, 'Reicht'], (k) => {
        if (k === 0) bet(who, id, cost, win, marks, lost);
      }),
  );
}

/** DJ Ambiente aka Dr. Munti: Musik oder Allgemeinwissen-Quiz (5 Fragen). */
function talkMunti(nextTrack) {
  ask(
    'Dr. Munti',
    pick('munti', [
      'DJ Ambiente, auch bekannt als Dr. Munti. Ambiente ist kein Musikstil, das ist eine Lebenseinstellung.',
      'Doktor in Allgemeinwissen und Bassfrequenzen. Lust auf ein Quiz? Fünf Fragen, zwei davon KSC, zwei über dich. Zehn Funken Einsatz.',
      'Mark ist mein Cousin. Ich bin sooo stolz auf ihn. Wirklich. *hust* Frag mich was über den KSC!',
      'Der KSC, Bürschle. Wildpark. 7:0 gegen Valencia. Ich weiß alles. Auch das Ergebnis vom letzten Spiel. Leider.',
      'Wer mein Quiz schafft, kriegt Funken. Wer versagt, kriegt einen Track von mir. Beides tut weh.',
    ]),
    ['Quiz! (10 Funken)', 'Nächster Track', 'Nix'],
    (k) => {
      if (k === 1) return nextTrack();
      if (k !== 0 || !pay('Dr. Munti', 10)) return;
      const qs = quizRound();
      let right = 0;
      const step = (i) => {
        if (i >= qs.length) {
          const win = right * 8 + (right === 5 ? 30 : 0);
          const marks = right === 5 ? 3 : right >= 3 ? 1 : 0;
          game.S.sparks += win;
          addMarks(marks);
          store();
          if (right === 5) sfx.secret();
          return say([
            `Dr. Munti|${right} von 5. ` +
              (right === 5
                ? `Perfekt! ${win} Funken. Du darfst mich ab jetzt Kollege nennen.`
                : right >= 3
                  ? `Solide. ${win} Funken für dich.`
                  : right
                    ? `Hm. ${win} Funken. Lies mal was. Ein Buch. Oder ein Schild.`
                    : 'Null. Respekt, das muss man erst mal schaffen.'),
            ...(marks ? [marksLine(marks)] : []),
          ]);
        }
        const [q, a, ...wrong] = qs[i];
        const opts = shuffle([a, ...wrong]);
        ask('Dr. Munti', `Frage ${i + 1}: ${q}`, opts, (j) => {
          const ok = opts[j] === a;
          if (ok) right++;
          (ok ? sfx.pick : sfx.hurt)();
          say([`Dr. Munti|${ok ? 'Richtig!' : `Falsch. Es ist ${a}.`}`], () => step(i + 1));
        });
      };
      step(0);
    },
  );
}

/** Rausch-Ware: [Schlüssel, Preis, Text, Dauer in Sekunden]. Trips halten rund eine Minute. */
const WARE = [
  [
    'blow',
    30,
    '|Du ziehst. Auf einmal ist alles … sehr … SCHNELL. Die Leute tanzen wie aufgezogen.',
    75,
  ],
  ['wiese', 20, '|Du ziehst. Die Musik wird zu Honig. Alles bewegt sich wie unter Wasser.', 90],
  ['molly', 25, '|Ein Pillchen mit Smiley. Nach einer Minute atmen die Wände. In Farbe.', 90],
];
const GEGENMITTEL = 50;

/** Gegenmittel: beendet jeden Rausch, auch den dauerhaften aus dem Zeitstrudel. */
function gegenmittel() {
  if (!pay('Don Gebo', GEGENMITTEL)) return;
  const f = game.S.flags;
  for (const k of ['blow', 'wiese', 'molly', 'mix']) delete f['trip_' + k];
  endTrip();
  game.tipsy = 0;
  store();
  sfx.secret();
  say([
    '|Bitter wie Pfefferminz und Kellerluft. Das Flimmern verschwindet. Alles ist wieder … scharf. Leider.',
    'Don Gebo|Haja gut. Nüchtern bist du auch nicht schöner.',
  ]);
}

/** Don Gebo: Sprüche, Wettrauchen, Ware mit Wirkung und das Gegenmittel. */
function talkGebo() {
  const stuck = ['blow', 'wiese', 'molly', 'mix'].some((k) => game.S.flags['trip_' + k]);
  const opts = ['Wettrauchen! (10 Funken)', 'Was hast du da?'];
  if (stuck || tripKind())
    opts.push(
      stuck ? 'Gegenmittel – ' + GEGENMITTEL + ' (dauerhaft!)' : 'Gegenmittel – ' + GEGENMITTEL,
    );
  opts.push('Nix');
  ask(
    'Don Gebo',
    stuck
      ? 'Du siehst aus, als hättest du die Zeit geraucht, Bürschle. Das bleibt jetzt. Außer du kaufst bei mir.'
      : pick('gebo', GEBO),
    opts,
    (k) => {
      if (k === 0)
        return bet('Don Gebo', 'smoke', 10, 20, 2, 'Deine zehn Funken rauch ich jetzt. Nochmal?');
      if (opts[k].startsWith('Gegenmittel')) return gegenmittel();
      if (k !== 1) return say(['Don Gebo|Dann halt nicht. Mehr für mich.']);
      ask(
        'Don Gebo',
        'Ich hab Blow, Wiese und Mollys. Alles bio. Fast. Wirkt länger als früher. Und wer damit durch den Zeitstrudel springt … na ja. Nur so als Tipp.',
        ['Blow – 30', 'Wiese – 20', 'Mollys – 25', 'Nee danke'],
        (j) => {
          const item = WARE[j];
          if (!item) return say(['Don Gebo|Vernünftig. Langweilig, aber vernünftig.']);
          if (!pay('Don Gebo', item[1])) return;
          store();
          startTrip(item[0], item[3]);
          say([item[2], 'Don Gebo|Und? Haja gut, dann paff ich halt auch noch eine.']);
        },
      );
    },
  );
}

/** Mark Travolta: laut, aufgedreht, Reggaeton, Dance-Battle. */
function talkMark() {
  ask('Mark Travolta', pick('mark', MARK), ['Dance-Battle! (10 Funken)', 'Später'], (k) => {
    if (k)
      return say(['Mark Travolta|SPÄTER IST AUCH JETZT! … Okay, später. Ich bin eh gleich weg.']);
    bet('Mark Travolta', 'dance', 10, 20, 2, 'KNAPP! Oder? Ich hab nicht hingeschaut! NOCHMAL?');
  });
}

/** Body: Kräne, Argentinien, Boxsack. */
function talkBody() {
  ask(
    'Body',
    pick('body', BODY),
    ['Kraftprobe! (10 Funken)', 'Erzähl von Kränen', 'Später'],
    (k) => {
      if (k === 0) return punchNow();
      if (k === 1)
        return say([
          'Body|' + pick('body2', BODY),
          'Body|Und wenn ich in Argentinien bin, steht da mein eigener Kran. Mit meinem Namen drauf. In Neon.',
        ]);
    },
  );
}

/** Boxsack: Kraftprobe gegen Body. */
function punchNow() {
  bet('Body', 'punch', 10, 20, 2, 'Der Sack lebt noch. Dein Geld nicht. Nochmal?');
}

/** Am Sack selbst wird erst gefragt, sonst wäre der Einsatz schon beim Antippen weg. */
export function punchBag() {
  ask(
    'Body',
    'Zehn Funken, drei Schläge. Schlägst du meinen Rekord, kriegst du das Doppelte.',
    ['Los (10 Funken)', 'Später'],
    (k) => {
      if (k === 0) punchNow();
    },
  );
}

/** Rocco an der Bar: wer genug trinkt, bekommt den Mix (schnell, langsam, bunt – im Wechsel). */
export function barDrink(cost, amt, secs, line) {
  const S = game.S;
  if (S.sparks < cost) return say(['Rocco|Anschreiben gibt’s nicht. Erst Funken, dann Glas.']);
  S.sparks -= cost;
  heal(amt / 10);
  game.tipsy = Math.max(game.tipsy || 0, secs);
  game.beizDrinks = (game.beizDrinks || 0) + 1;
  sfx.pick();
  store();
  const lines = [line];
  if (game.beizDrinks >= 3) {
    startTrip('mix', 40 + game.beizDrinks * 8);
    lines.push(
      pick('drunk', [
        '|Die Welt kann sich nicht entscheiden: mal rast sie, mal kriecht sie, mal ist sie lila.',
        '|Du siehst Rocco doppelt. Beide schütteln den Kopf.',
        'Rocco|Einer geht noch? Nee. Bei dir geht keiner mehr. Aber ich verkauf ihn dir trotzdem.',
      ]),
    );
  }
  say(lines);
}

/** Gespräche der BEIZ-Figuren. Liefert true, wenn hier geantwortet wurde. */
export function talkBeiz(n, nextTrack) {
  if (n.id === 'djflux') return (talkMunti(nextTrack), true);
  if (n.id === 'gebo') return (talkGebo(), true);
  if (n.id === 'mark') return (talkMark(), true);
  if (n.id === 'body') return (talkBody(), true);
  return false;
}

/** Pro Bild in der BEIZ: Mark rennt über die Tanzfläche, Don Gebo qualmt. */
export function clubTick(dt) {
  const w = game.world;
  if (!w || !w.club || !w.npcs) return;
  for (const n of w.npcs) {
    if (n.run) {
      // aufgedreht im Kreis um die Tanzfläche, mit Haken
      n.ph = (n.ph || 0) + dt * (1.1 + Math.sin(game.tm * 0.7) * 0.4);
      n.x = 8 + Math.cos(n.ph) * 2.6 + Math.sin(n.ph * 3) * 0.4;
      n.y = 5.8 + Math.sin(n.ph) * 1.4;
    }
    if (n.smoke && Math.random() < dt * 5) {
      game.parts.push({
        x: n.x * 16 + 4 + Math.random() * 2,
        y: n.y * 16 - 12,
        vx: 4 + Math.random() * 6,
        vy: -10 - Math.random() * 6,
        life: 1.6,
        ml: 1.6,
        col: 'rgba(200,200,210,.55)',
        sz: 3,
        glow: 1,
      });
    }
  }
}
