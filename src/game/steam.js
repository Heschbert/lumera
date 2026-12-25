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
import { gossip, gossipTurn } from './gossip.js';
import { heal, stat } from './progress.js';
import { joinCompanion } from './companions.js';
import { enterWorld, transition } from './flow.js';
import { diaryPage } from './diary.js';
import { payPrice, priceHint, showMemory } from './memory.js';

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
    'Gruber|Ich wasche mich jeden Samstag. Sonntags erkennt mich dann keiner.',
  ],
  fritz: [
    'Fritz|Extrablatt, Extrablatt! Fremder aus dem Wirbel gesichtet! … Ach, das bist ja du.',
    'Fritz|Ich verkaufe Zeitungen. Fünf am Tag. Meine Mama kauft drei davon.',
    'Fritz|In der Zeitung steht, bald fahren Kutschen ganz ohne Pferde! Glaub ich nicht. Wer zieht die dann?',
  ],
  wache: [
    'Wachmann|Ich hab dich im Auge, Bürschchen. Diesmal entkommst du mir nicht.',
    'Wachmann|Die Hanna kann dich verstecken, so viel sie will. Ich vergesse kein Gesicht.',
    'Wachmann|Seit der Baron die Automaten hat, braucht man uns Wachleute kaum noch. Die schlafen ja nie.',
  ],
  auto1: [
    'Automat|… Schicht … beginnt … Schicht … endet … nie …',
    '|Graue Augen. Unter dem Blech sieht man noch eine Schiebermütze. Er hat einmal einen Namen gehabt.',
  ],
  arbeiter: [
    'Arbeiter|Ich hab geträumt, ich wäre aus Eisen. Monatelang. Und dann hat jemand meinen Namen gerufen.',
    'Arbeiter|Danke, Junge. Ich weiß nicht mal, wie du heißt. Aber du wusstest, wie ich heiße.',
  ],
  stahl: [
    'Baron Stahl|Corvin Stahl. Mir gehört die Fabrik. Und bald gehört ihr niemand mehr – sie gehört den Maschinen.',
    'Baron Stahl|Maschinen werden nicht müde. Sie verbrennen nicht. Sie sterben nicht. Ist das nicht wunderbar?',
    'Baron Stahl|Du siehst aus wie der Junge, der neulich meinen Kohlenhof angezündet hat. Nein? Seltsam.',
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
        'Fritz|Die Liste der Vierzig? Die Namen von dem Unglück? Die hat keiner mehr. Der Baron hat alle Zeitungen aufkaufen lassen.',
        'Fritz|Aber in den Zeitungsstapeln am Weg zum Park liegt noch ein altes Blatt. Zerrissen, aber alles da. Auf dem Armenfriedhof im Park stehen Kreuze. Und die Gewerkschaft hatte eine Liste, im Haus im Südosten. In einer Kassette, die keiner aufkriegt.',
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
      '|Ruß in der Luft, Ruß auf den Dächern, Ruß in deinem Mund. Schornsteine, so weit du sehen kannst.',
      'Wachmann|DU! Der Brandstifter ist zurück! ALARM! – Da packt dich eine Hand am Kragen und zieht dich in eine Gasse.',
    ],
    () =>
      transition(() => {
        enterWorld(game.world, ENGINEER.x - 1.2, ENGINEER.y + 0.6, 0);
        beat(0.5, () =>
          say(
            [
              'Hanna|Psst! Ich bin Hanna. Du siehst aus wie der Junge, der die Stellwerke anzündet – aber deine Augen sind nicht schwarz. Das zischende Ding da ist Kessel. Er mag dich.',
              'Hanna|Arbeiter gehen in Baron Stahls Fabrik und kommen als Automaten zurück, mit grauen Augen. Mein Vater ist vor drei Wochen hineingegangen.',
            ],
            () => {
              f.steam_hid = f.steam_met = 1;
              joinCompanion('kessel');
              store();
              say([
                'Hanna|Finde den echten Brandstifter: Frag Otto am Bahnhof, Marlene an der Tuchfabrik, Gruber am Kohlenhof. Und such die Liste der Vierzig – die Toten des großen Unglücks.',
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
    'Otto|Du? Nein … warte. Der Junge, der mein Stellwerk angezündet hat, hatte schwarze Augen. Ganz schwarz, ohne Weiß.',
    'Otto|Er hat gelacht, als die Weichen brannten. Und dann war er einfach weg. Wie ausgeschnitten.',
  ],
  marlene: [
    'Marlene|Die Webstühle. Alle zerschlagen, in einer Nacht. Ich habe ihn gesehen. Er sah aus wie du.',
    'Marlene|Aber er hat sich nicht bewegt wie ein Mensch. Eher wie ein Schatten an der Wand, der vergessen hat, wem er gehört.',
  ],
  gruber: [
    'Gruber|Der Förderkorb ist abgestürzt. Seil durchgeschnitten. Aber vorher hat ein Junge alle hinausgeschickt. Alle.',
    'Gruber|Am Seil hing ein Fetzen Stoff. Genau wie deine Jacke. Und im Staub war ein Abdruck. Deine Stiefelgröße, würde ich sagen.',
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
      : '|Drei Aussagen, und jede passt nur halb zu den anderen. Hanna kann dir helfen, die Nacht zu ordnen.',
  );
  store();
  say(lines);
}

/** Mit Hanna die Nacht geordnet; Story S4: die Botschaft in Lios Handschrift. */
function nightSolved() {
  game.S.flags.steam_wit = 1;
  store();
  showMemory('wall');
  say(
    [
      '|An der Mauer gegenüber steht etwas, mit Ruß geschrieben. Es ist deine Handschrift.',
      '|„Frag sie nach dem Stern.“ Du hast das nie geschrieben. Noch nicht.',
      '|Irgendwo läuft ein zweiter Lio herum, mit schwarzen Augen.',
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
  if (!f.steam_hid) return say(['Hanna|Psst. Nicht hier. Nicht jetzt. Die Wache ist überall.']);
  if (!f.steam_wit && Object.keys(WITNESS).every((k) => f['steam_w_' + k]))
    return riddle('night', nightSolved);
  if (!f.steam_wit)
    return say([
      'Hanna|' +
        pick('hanna_wit', [
          'Otto am Bahnhof, Marlene an der Tuchfabrik, Gruber am Kohlenhof. Frag sie nach dem Jungen.',
          'Kessel pfeift jedes Mal, wenn jemand „Brandstifter“ sagt. Ich glaube, er verteidigt dich.',
        ]),
    ]);
  if (!f.steam_valve)
    return say([
      'Hanna|Ein Junge mit deinem Gesicht und schwarzen Augen. Das ist kein Zufall. Das ist jemand, der will, dass man dich hasst.',
      'Hanna|Wir kommen über den Kohlenzug in die Fabrik. Bring die Lok am Bahnhof auf Druck. Dann zieht sie das Eisentor auf, und du springst auf.',
    ]);
  if (!S.done.mine)
    return say([
      'Hanna|Das Eisentor ist offen. Durch die Zeche kommst du unter die Fabrik. Drei Öfen müssen brennen, dann öffnet der Druck das letzte Tor.',
      fortyFound(S) < 3
        ? `Hanna|Hast du die Liste der Vierzig? (${fortyFound(S)}/3 Blätter) Ohne sie wirst du den Baron nicht erreichen. Glaub mir.`
        : 'Hanna|Du hast die Liste. Lies sie ihm vor, wenn es so weit ist. Jeden Namen.',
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
      ? ['Emil|… Han … na …', '|Das ist alles, was er sagt. Aber er sagt es jeden Tag.']
      : [
          'Automat|… Schicht … beginnt …',
          '|Graue Augen. Am Handgelenk unter dem Blech: eine Tätowierung, ein Herz mit dem Namen „Hanna“.',
        ],
  );
}

/** Nach dem Großen Automaten: Baron Stahl und sein Kern. */
export function stahlScene(done) {
  const S = game.S,
    f = S.flags;
  const list = fortyFound(S) >= 3;
  const opts = [{ t: 'Den Kern zerschlagen', tone: 'hart' }];
  if (list) opts.push({ t: 'Ihm die Namen der Vierzig vorlesen', tone: 'mit' });
  bossStage([{ id: 'stahl', x: 1, core: 1 }], (act) => {
    say(
      [
        '|Der Große Automat bricht zusammen. Dazwischen steht Baron Corvin Stahl. Seine Hände sind aus Eisen, in seiner Brust pocht ein schwarzer Kern.',
        'Baron Stahl|Vierzig. Vierzig Männer und Frauen, in einer Nacht. Der Kessel ist geplatzt, und ich habe am Abend vorher gesagt: Er hält noch.',
        'Baron Stahl|Nie wieder. Nie wieder soll ein Mensch in diesem Feuer stehen. Maschinen werden nicht müde. Maschinen sterben nicht.',
        'Baron Stahl|Ich rette sie. Verstehst du nicht? Ich rette sie alle.',
        ...(list
          ? []
          : [
              '|Wenn du nur wüsstest, wer die Vierzig waren. Wenn du ihm ihre Namen sagen könntest …',
            ]),
      ],
      () =>
        askIf(
          'Der Kern pocht im Takt der Maschinen.' + (list ? priceHint('stahl') : ''),
          opts,
          (k) => {
            f.steam_stahl = 1;
            choose('steam_stahl', k, {
              t: 'Baron Corvin Stahl trug einen Schattenkern. Er machte Menschen zu Maschinen, damit nie wieder einer stirbt.',
              k:
                k === 0
                  ? 'Du hast den Kern zerschlagen.'
                  : 'Du hast ihm die Namen der Vierzig vorgelesen.',
              tone: k === 0 ? 'hart' : 'mit',
              shadow: k === 0 ? 2 : 0,
              light: k === 1 ? 3 : 0,
              npc: 'stahl',
            });
            if (k === 0) {
              f.stahl_dead = 1;
              consequence(
                'steam_stahl',
                'Baron Stahl ist tot. Die Automaten von Rußheim bleiben Maschinen. Auch Hannas Vater.',
              );
            } else {
              f.stahl_freed = 1;
              consequence(
                'steam_stahl',
                'Stahl hat den Kern abgegeben. Die Automaten wurden wieder Menschen – alle bis auf Hannas Vater, der zu lange darin war.',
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
                    '|Du schlägst zu. Der Kern zerspringt. Stahls eiserne Hände werden still.',
                    '|Draußen in der Stadt bleiben die Automaten stehen, mitten im Schritt. Und dann gehen sie weiter. Schicht beginnt. Schicht endet nie.',
                  ]
                : [
                    '|Du faltest die drei Blätter auseinander und liest. „August Brenner. Liesel Krause. Johann Weber …“',
                    '|Bei jedem Namen zuckt Stahl zusammen. Beim zehnten weint er. Beim zwanzigsten kniet er.',
                    'Baron Stahl|… Martha Kohl. Sie hatte Zwillinge. Ich habe ihnen Geld geschickt. Als wäre das genug.',
                    '|Beim vierzigsten Namen greift er sich an die Brust und reißt den Kern heraus. Er zerfällt zu Asche.',
                    '|In der ganzen Stadt fällt Blech von Schultern. Menschen blinzeln in die Sonne.',
                  ],
              () => {
                const page = () =>
                  diaryPage(
                    4,
                    done,
                    '|Im Kontrollraum des Hochofens klebt ein Blatt am Glas, als hätte es jemand dort für dich hingelegt.',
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
    'Hanna|Das Glutherz brennt wieder im Hochofen. Und die Fabrik … ist still. Zum ersten Mal seit Jahren.',
    ...(f.stahl_freed
      ? [
          'Hanna|Die Automaten sind aufgewacht. Einer nach dem anderen. Sie wissen ihre Namen wieder.',
          'Hanna|Nur Vater nicht. Er war zu lange drin, sagen sie. Das Blech ist … gewachsen. Er bleibt so.',
        ]
      : [
          'Hanna|Die Automaten arbeiten weiter. Niemand weiß, wie man sie abstellt. Niemand traut sich.',
          'Hanna|Vater steht jeden Abend vor meiner Tür. Er klopft nicht. Er steht nur da.',
        ]),
    'Hanna|Ich komme damit klar. Irgendwann. Geh, Lio. Und finde den Jungen mit den schwarzen Augen, bevor er noch mehr kaputt macht.',
    'Hanna|Hier: 120 Funken und ein Lichtsplitter. Und nimm Kessel mit. Er würde mir sowieso hinterherlaufen, wenn du gehst.',
    '|Kapitel 4 ist abgeschlossen. Der Zeitstrudel führt dich jetzt weiter – in die Zeit von Strom und Glühbirnen.',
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
  if (!f.steam_wit)
    return say([
      '|Eine Dampflok. Am Kessel ist ein großes Ventil mit einer Druckanzeige. Hanna weiß bestimmt, was man damit macht – aber erst, wenn du die Zeugen gefragt hast.',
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
function valveDone() {
  const S = game.S;
  S.flags.steam_valve = 1;
  for (const [x, y] of STEAM_GATE) setTile(game.over, x, y, CB);
  sfx.flame();
  game.shake = 0.4;
  store();
  say([
    '|Tschuff … tschuff … tschuff-tschuff! Die Lok ruckt an und zieht die schwere Kette am Eisentor.',
    '|Mit lautem Rasseln öffnet sich das Tor im Norden. Durch die Zeche geht es unter die Fabrik, bis zum Hochofen.',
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
  if (gossipTurn('lili')) return;
  say([
    'Lili|' +
      pick('lili', [
        'Dein Bild hängt jetzt im Schaufenster. Die Leute fragen, warum du so ernst guckst.',
        'Gestern wollte einer sein Pferd fotografieren lassen. Das Pferd hat stillgehalten. Der Herr nicht.',
        'Ein Bild braucht eine halbe Minute. Deshalb lächelt niemand darauf. Lächle mal eine halbe Minute!',
      ]),
  ]);
}
