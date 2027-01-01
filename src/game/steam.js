/**
 * Kapitel 4 „Das Glutherz“ in Rußheim: Ein Wachmann erkennt Lio („Du schon
 * wieder!“), die Erfinderin Hanna versteckt ihn, Kessel kommt mit. Zeugen
 * erzählen von einem Jungen mit Lios Gesicht und schwarzen Augen. Über den
 * Kohlenzug geht es in die Fabrik; dort entscheidet die Liste der Vierzig über
 * Baron Stahl. Dazu Sabines Bäckerei und Lilis Fotoapparat.
 */
import { sfx } from '../audio/audio.js';
import { beat } from './beat.js';
import { bossStage, askIf } from './stage.js';
import { store } from '../core/save.js';
import { choose, consequence, price } from './choices.js';
import { game } from '../core/state.js';
import { riddle } from './riddles.js';
import { setTile } from '../render/chunks.js';
import { ask, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { ENGINEER, STEAM_GATE } from '../world/steam.js';
import { fortyFound } from './quests.js';
import { CB } from '../world/tiles.js';
import { pick } from './house.js';
import { gossip, gossipTurn, news } from './gossip.js';
import { heal, stat } from './progress.js';
import { joinCompanion } from './companions.js';
import { enterWorld, transition } from './flow.js';
import { diaryPage } from './diary.js';
import { payPrice, priceHint, showMemory } from './memory.js';

const LINES = {
  fritz: [
    'Fritz|Extrablatt, Extrablatt! Fremder aus dem Wirbel gefallen! … Ach, das bist ja du.',
    'Fritz|Ich verkaufe Zeitungen. Fünf am Tag. Meine Mama kauft drei davon.',
    'Fritz|In der Zeitung steht, bald fahren Kutschen ganz ohne Pferde! Glaub ich nicht. Wer zieht die dann?',
  ],
  wache: [
    'Wachmann|Ich hab dich im Auge, Bürschchen. Du hast das Stellwerk angezündet, ich weiß es genau.',
    'Wachmann|Die Hanna sagt, du warst es nicht. Aber ich vergesse kein Gesicht.',
    'Wachmann|Der Baron lässt jetzt Automaten für sich arbeiten. Die werden nie müde. Woher er so viele hat, sagt er nicht.',
  ],
  stahl: [
    'Baron Stahl|Ich bin Corvin Stahl. Mir gehört die Fabrik. Bald arbeitet dort kein einziger Mensch mehr, nur noch Maschinen.',
    'Baron Stahl|In meiner Fabrik sind vierzig Menschen gestorben. Maschinen sterben nicht. Deshalb ist es besser so.',
    'Baron Stahl|Du siehst aus wie der Junge, der neulich meinen Kohlenhof zerstört hat. Nein? Seltsam.',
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
  const f = game.S.flags;
  if (n.id === 'hedda') return (talkHanna(), true);
  if (n.id === 'emil') return (talkEmil(), true);
  if (f.steam_hid && WITNESS[n.id] && !f['steam_w_' + n.id]) return (witness(n.id), true);
  if (n.id === 'fritz' && f.steam_hid && gossipTurn('fritz')) return true;
  if (n.id === 'fritz' && f.steam_hid && fortyFound(game.S) < 3)
    return (
      say([
        'Fritz|Die Namen der vierzig Toten aus der Fabrik? Der Baron hat alle Zeitungen aufkaufen lassen, damit keiner mehr daran denkt.',
        'Fritz|Such in den Zeitungsstapeln am Weg zum Park, auf den Kreuzen im Park und in der Kassette im Gewerkschaftshaus, im Südosten.',
      ]),
      true
    );
  if (n.id === 'sabine') return (talkSabine(), true);
  if (n.id === 'lili') return (talkLili(), true);
  if (LINES[n.id]) return gossip(n.id, LINES[n.id]);
  return false;
}

/** Ankunft: „Du schon wieder!“ – Hanna versteckt Lio in ihrer Werkstatt. */
export function steamArrive() {
  const f = game.S.flags;
  if (f.steam_hid) return;
  say(
    [
      '|Du bist in der Zeit der Dampfmaschinen. Überall Schornsteine und Ruß. Das große Feuer dieser Zeit brennt im Hochofen der Fabrik.',
      'Wachmann|DU! Du hast das Stellwerk angezündet! ALARM!',
      '|Du warst noch nie hier. Da zieht dich jemand in eine Gasse.',
    ],
    () =>
      transition(() => {
        enterWorld(game.world, ENGINEER.x - 1.2, ENGINEER.y + 0.6, 0);
        beat(0.5, () =>
          say(
            [
              'Hanna|Psst! Ich bin Hanna. Ein Junge, der aussieht wie du, zündet hier alles an. Aber seine Augen sind ganz schwarz. Deine nicht. Du warst es nicht.',
              'Hanna|Baron Stahl macht in seiner Fabrik Arbeiter zu Maschinen! Mein Vater ist seit drei Wochen drin. Und das große Feuer im Hochofen brennt seitdem grau.',
            ],
            () => {
              f.steam_hid = f.steam_met = 1;
              joinCompanion('kessel');
              store();
              say([
                'Hanna|Solange dich die Wache sucht, kommst du nicht in die Fabrik. Finde heraus, wer der andere Junge ist. Frag Otto am Bahnhof, Marlene an der Tuchfabrik und Gruber am Kohlenhof.',
                'Hanna|Und such die Namen der vierzig Toten aus Stahls Fabrik. Seit dem Unglück ist der Baron so. Vielleicht hört er auf dich, wenn du ihre Namen kennst.',
              ]);
            },
          ),
        );
      }, 0.8),
  );
}

/** Drei Zeugen beschreiben einen Jungen mit Lios Gesicht und schwarzen Augen. */
const WITNESS = {
  otto: [
    'Otto|Ein Junge hat mein Stellwerk angezündet. Er sah aus wie du, aber seine Augen waren ganz schwarz.',
    'Otto|Dann war er plötzlich weg, von einer Sekunde auf die andere.',
  ],
  marlene: [
    'Marlene|Er hat in einer Nacht alle Webstühle zerschlagen. Er sah aus wie du.',
    'Marlene|Vorher hat er mich geweckt und gesagt, ich soll rausgehen. Warum macht einer so was?',
  ],
  gruber: [
    'Gruber|Er hat das Seil vom Förderkorb durchgeschnitten. Aber vorher hat er alle Arbeiter hinausgeschickt.',
    'Gruber|Am Seil hing ein Stück Stoff. Es ist von deiner Jacke. Aber deine Jacke ist ganz.',
  ],
};

function witness(id) {
  const S = game.S,
    f = S.flags;
  f['steam_w_' + id] = 1;
  const n = Object.keys(WITNESS).filter((k) => f['steam_w_' + k]).length;
  const lines = [...WITNESS[id]];
  lines.push(
    n < 3
      ? `|Zeugen befragt: ${n} von 3.`
      : '|Du hast alle drei Zeugen gefragt. Geh zurück zu Hanna.',
  );
  store();
  say(lines);
}

/** Mit Hanna die Nacht geordnet; Story S4: die Botschaft in Lios Handschrift. */
function nightSolved() {
  game.S.flags.steam_wit = 1;
  game.S.items.jet = true;
  game.S.sel = 'jet';
  store();
  showMemory('wall');
  say(
    [
      '|An der Mauer gegenüber steht etwas, mit Ruß geschrieben. Es ist deine Handschrift, aber du hast es nicht geschrieben.',
      '|Da steht: „Frag Mira nach dem Stern.“ Der andere Junge kennt Mira!',
      '|Es gibt also einen zweiten Lio, mit schwarzen Augen. Woher kommt er? Und was weiß er über Mira?',
    ],
    () => {
      game.memFx = null;
      talkHanna();
    },
  );
}

function talkHanna() {
  const S = game.S,
    f = S.flags;
  if (!f.steam_hid) return say(['Hanna|Psst. Nicht hier. Die Wache ist überall.']);
  if (!f.steam_wit && Object.keys(WITNESS).every((k) => f['steam_w_' + k]))
    return riddle('night', nightSolved);
  if (!f.steam_wit)
    return say([
      'Hanna|' +
        pick('hanna_wit', [
          'Frag Otto am Bahnhof, Marlene an der Tuchfabrik und Gruber am Kohlenhof nach dem Jungen, der aussieht wie du.',
          'Kessel pfeift jedes Mal, wenn jemand „Brandstifter“ sagt. Ich glaube, er verteidigt dich.',
        ]),
    ]);
  if (!f.steam_valve)
    return say([
      'Hanna|Der andere Junge zerstört alles, was die Fabrik braucht. Aber er will niemanden verletzen. Wir fragen ihn, wenn wir ihn finden. Erst musst du in die Fabrik.',
      'Hanna|Heiz die Lok am Bahnhof an, dann zieht sie das Eisentor zur Fabrik auf. Nimm meinen Dampfstoß mit: Er bläst Dinge weg und dreht Rohre, wenn du davorstehst.',
    ]);
  if (!S.done.mine)
    return say([
      'Hanna|Das Eisentor ist offen. Dreh auf dem Hof die Rohre richtig, dann fährt der Förderkorb hinunter zum Hochofen.',
      fortyFound(S) < 3
        ? `Hanna|Hast du die Namen der vierzig Toten? (${fortyFound(S)}/3 Blätter) Ohne sie wird der Baron nicht auf dich hören. Fritz weiß, wo du suchen kannst.`
        : 'Hanna|Du hast alle vierzig Namen. Lies sie dem Baron vor, wenn du vor ihm stehst.',
    ]);
  if (!f.steam_end) return steamFinale();
  say([
    'Hanna|' +
      pick('hanna_end', [
        'Ich baue Vater eine Werkbank. Er steht gern davor. Ich glaube, er erinnert sich an irgendwas.',
        'Kessel vermisst mich bestimmt nicht. Er hat ja dich. Pass auf ihn auf.',
        'Draht, Magnet, Kupfer … irgendwann spreche ich mit jemandem in einer anderen Stadt. Wetten?',
      ]),
  ]);
}

/** Hannas Vater ist einer der Automaten. */
function talkEmil() {
  const f = game.S.flags;
  say(
    f.steam_end
      ? [
          'Emil|… Han … na …',
          '|Das ist Hannas Vater. Er ist immer noch halb Maschine. Aber ihren Namen sagt er jeden Tag.',
        ]
      : [
          'Automat|… Schicht … beginnt …',
          '|Ein Mann aus Blech mit grauen Augen. Am Handgelenk hat er eine Tätowierung: ein Herz mit dem Namen „Hanna“. Das ist ihr Vater!',
        ],
  );
}

/** Nach dem Großen Automaten: Baron Stahl und sein Kern. */
export function stahlScene(done) {
  const S = game.S,
    f = S.flags;
  const list = fortyFound(S) >= 3;
  const opts = [{ t: 'Stein zerschlagen: Stahl stirbt, du wirst stärker', tone: 'hart' }];
  if (list) opts.push({ t: 'Ihm die Namen der vierzig Toten vorlesen', tone: 'mit' });
  bossStage([{ id: 'stahl', x: 1, core: 1 }], (act) => {
    say(
      [
        '|Der Große Automat ist besiegt. Darin saß Baron Stahl. Seine Hände sind aus Eisen, und in seiner Brust steckt ein schwarzer Stein von Morrhan.',
        'Baron Stahl|Vierzig Menschen sind in meiner Fabrik gestorben. Der Kessel ist geplatzt. Und ich hatte am Abend vorher gesagt: Er hält noch.',
        'Baron Stahl|Morrhan hat mir den Stein gegeben. Damit mache ich Menschen zu Maschinen. Maschinen sterben nicht.',
        'Baron Stahl|Ich rette sie doch! Verstehst du das nicht?',
        ...(list
          ? []
          : [
              '|Hättest du die Namen der vierzig Toten, könntest du mit ihm reden. So hört er dir nicht zu.',
            ]),
      ],
      () =>
        askIf(
          'Der Stein macht Stahl und seine Arbeiter zu Maschinen. Was tust du?' +
            (list ? priceHint('stahl') : ''),
          opts,
          (k) => {
            f.steam_stahl = 1;
            choose('steam_stahl', k, {
              t: 'In Baron Stahls Fabrik starben vierzig Menschen. Mit Morrhans schwarzem Stein machte er die Arbeiter zu Maschinen, damit nie wieder einer stirbt.',
              k:
                k === 0
                  ? 'Du hast den schwarzen Stein zerschlagen.'
                  : 'Du hast ihm die Namen der vierzig Toten vorgelesen.',
              tone: k === 0 ? 'hart' : 'mit',
              shadow: k === 0 ? 2 : 0,
              light: k === 1 ? 3 : 0,
              npc: 'stahl',
            });
            if (k === 0) {
              f.stahl_dead = 1;
              consequence(
                'steam_stahl',
                'Baron Stahl ist tot. Seine Arbeiter bleiben Maschinen, auch Hannas Vater.',
              );
            } else {
              f.stahl_freed = 1;
              consequence(
                'steam_stahl',
                'Stahl hat den schwarzen Stein herausgerissen. Die Arbeiter sind wieder Menschen. Nur Hannas Vater nicht, er war zu lange eine Maschine.',
              );
            }
            store();
            act('stahl', {
              core: 0,
              ...(k === 0 ? { pose: 'lie', y: 0.2, alpha: 0.6 } : { pose: 'kneel' }),
            });
            say(
              k === 0
                ? [
                    '|Du zerschlägst den Stein. Baron Stahl ist tot.',
                    '|Aber draußen arbeiten die Automaten einfach weiter. Mit dem Stein ist auch der Weg zurück zerbrochen. Sie bleiben Maschinen.',
                  ]
                : [
                    '|Du liest ihm die Namen vor. „August Brenner. Liesel Krause. Johann Weber …“',
                    '|Bei jedem Namen zuckt Stahl zusammen. Beim zehnten weint er.',
                    'Baron Stahl|Martha Kohl. Sie hatte Zwillinge … Ich wollte sie alle vergessen. Das war falsch.',
                    '|Nach dem letzten Namen reißt er sich den Stein aus der Brust. Er zerfällt zu Asche.',
                    '|In der ganzen Stadt fällt das Blech von den Arbeitern ab. Sie sind wieder Menschen.',
                  ],
              () => {
                const page = () =>
                  diaryPage(
                    4,
                    done,
                    '|Im Kontrollraum des Hochofens klebt ein Blatt am Glas. Noch eine Seite aus dem alten Tagebuch.',
                  );
                if (k === 0) page();
                else payPrice('stahl', page);
              },
            );
          },
        ),
    );
  });
}

/** Zurück bei Hanna: Abschied, Hannas Vater bleibt, wie er ist. */
function steamFinale() {
  const S = game.S,
    f = S.flags;
  f.steam_end = 1;
  S.sparks = Math.min(9999, S.sparks + 120);
  S.shards += 1;
  sfx.secret();
  store();
  say([
    'Hanna|Das große Feuer brennt wieder rot, und die Fabrik steht still. Du hast es geschafft!',
    ...(f.stahl_freed
      ? [
          'Hanna|Die Arbeiter sind wieder Menschen. Sie wissen ihre Namen wieder.',
          'Hanna|Nur mein Vater nicht. Er war zu lange eine Maschine. Er bleibt so.',
        ]
      : [
          'Hanna|Aber die Arbeiter sind immer noch Maschinen. Der Baron ist tot, und keiner weiß, wie man sie zurückverwandelt.',
          'Hanna|Auch mein Vater. Er steht jeden Abend vor meiner Tür. Er klopft nicht. Er steht nur da.',
        ]),
    'Hanna|Finde den Jungen mit den schwarzen Augen, Lio. Er kennt deine Schwester. Er weiß etwas.',
    'Hanna|Hier sind 120 Funken und ein Lichtsplitter. Und nimm Kessel mit. Er würde dir sowieso hinterherlaufen.',
    '|Kapitel 4 ist geschafft. Das nächste große Feuer wartet in der Zeit der ersten Glühbirnen. Geh durch den Wirbel.',
  ]);
}

/** Lio benutzt das Ventil an der Lok. */
export function steamValve() {
  const f = game.S.flags;
  if (f.steam_valve)
    return say([
      '|Die Lok steht unter Dampf.' + (game.S.done.mine ? ' Der Lokführer winkt dir zu.' : ''),
    ]);
  if (!f.steam_wit)
    return say([
      '|Eine Dampflok. Am Kessel ist ein großes Ventil mit einer Druckanzeige. Hanna weiß bestimmt, was man damit macht. Frag aber erst die Zeugen.',
    ]);
  ask(
    'Druckventil',
    'Die Lok braucht Druck. Pump, bis die Nadel im grünen Bereich steht, und halte sie dort. Los?',
    ['Anheizen', 'Lieber nicht'],
    (k) => {
      if (k === 0) openMinigame('valve', valveDone);
    },
  );
}

/** Lok unter Dampf: der Kohlenzug zieht das Eisentor auf. */
function valveDone() {
  const S = game.S;
  S.flags.steam_valve = 1;
  for (const [x, y] of STEAM_GATE) setTile(game.over, x, y, CB);
  sfx.flame();
  game.shake = 0.4;
  store();
  say([
    '|Die Lok fährt an und zieht an der Kette des Eisentors.',
    '|Das Tor im Norden ist offen. Dahinter liegt Stahls Fabrik.',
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
  opts.push('Plaudern');
  acts.push(() => gossip('sabine'));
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
  if (news('lili')) return;
  say([
    'Lili|' +
      pick('lili', [
        'Dein Bild hängt jetzt im Schaufenster. Die Leute fragen, warum du so ernst guckst.',
        'Gestern wollte einer sein Pferd fotografieren lassen. Das Pferd hat stillgehalten. Der Herr nicht.',
        'Ein Bild braucht eine halbe Minute. Deshalb lächelt niemand darauf. Lächle mal eine halbe Minute!',
      ]),
  ]);
}
