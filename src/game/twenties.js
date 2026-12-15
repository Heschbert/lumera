/**
 * Kapitel 5 „Funkenflug“ in Volthafen: Edda Volt lässt die Stadt zum ersten
 * Mal ganz elektrisch leuchten, doch jedes neue Licht frisst Erinnerungen.
 * Die Funkerin Ida hört Stimmen aus der Zukunft und kommt mit. Um Mitternacht
 * wartet im Umspannwerk Lios Schatten (Schatten-Mission, Teil 2). Danach
 * entscheidet Idas Signal über Edda. Nebenbei: Eddas verschwundener Bruder,
 * Friedas Klappenschrank und ein Elektromotor für Kessel.
 */
import { sfx } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { store } from '../core/save.js';
import { choose, consequence, price } from './choices.js';
import { game } from '../core/state.js';
import { setTile } from '../render/chunks.js';
import { ask, dlg, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { showBanner } from './flow.js';
import { ELEC_GATE, SUBSTATION } from '../world/elec.js';
import { CB } from '../world/tiles.js';
import { mkEnemy } from '../entities/enemies.js';
import { burst } from '../entities/combat.js';
import { pick } from './house.js';
import { heal, stat } from './progress.js';
import { joinCompanion } from './companions.js';
import { broHints } from './quests.js';
import { diaryPage } from './stoneage.js';

const LINES = {
  max: [
    'Max|Willkommen im Lichtspielhaus „Volt-Palast“! Heute: ein Film ganz ohne Ton. Wie jeden Tag.',
    'Max|Seit die neuen Lampen brennen, vergessen die Leute mitten im Film, worum es ging. Ich erzähle ihn dann eben nochmal.',
    'Max|Man sagt, bald sprechen die Filme. Dann brauche ich keinen Klavierspieler mehr. Der Klavierspieler ist dagegen.',
  ],
  lotte: [
    'Lotte|Ich tanze Charleston! Knie zusammen, Füße auseinander, und dann wackeln, wackeln, wackeln!',
    'Lotte|Ich habe gestern den Namen meines Tanzpartners vergessen. Mitten im Tanz. Er meinen auch. Wir haben einfach weitergetanzt.',
    'Lotte|Meine Ur-Ur-Oma hat ums Feuer getanzt. Ich tanze unter Glühbirnen. Die Füße sind dieselben.',
  ],
  emil: [
    'Emil|Straßenbahnfahrer Emil. Meine Bahn fährt mit Strom aus der Leitung da oben. Wenn welcher drin ist.',
    'Emil|Bimm-bimm! Ich fahre die Strecke seit zwanzig Jahren. Heute hab ich mich verfahren. Zweimal.',
    'Emil|Mein Großvater hat Dampfloks gefahren. Er sagt, Strom sei unheimlich. Man sieht ihn ja nicht.',
  ],
  kurt: [
    'Kurt|Ich bastle Radios! Mit einem Draht und einem Kristall hört man Musik aus der Luft. Zauberei? Nein, Physik!',
    'Kurt|Der Funkturm da drüben schickt Nachrichten bis ans Meer. Ida sagt, er empfängt auch welche. Von sehr weit her.',
    'Kurt|Die Funken, die hier herumschwirren, sind aus Eddas Netz entwischt. Fass sie lieber nicht an.',
  ],
  paula: [
    'Paula|Ich will Pilotin werden! Oder Erfinderin. Oder beides – eine fliegende Erfinderin!',
    'Paula|Im Kino gibt es einen Film über eine Reise zum Mond. Glaubst du, das geht wirklich?',
    'Paula|Mein Bruder sagt, Glühbirnen sind Flaschen voller Blitz. Er hat keine Ahnung.',
  ],
  brick: [
    'Brick|Endlich Musik mit Schwung! Wenn hier ein Club aufmacht, stehe ich vor der Tür. Versprochen.',
    'Brick|Die Leute tanzen hier Charleston. Ich habe es probiert. Mein Knie redet nicht mehr mit mir.',
    'Brick|Frieda vom Fernmeldeamt hat gefragt, ob mein Headset ein Telefon ist. Ich habe Ja gesagt. Jetzt will sie es zerlegen.',
    'Brick|Strom aus der Wand, Musik aus der Luft. Langsam wird es hier fast gemütlich modern.',
  ],
};

/** Gespräche in der Elektrizität. Liefert true, wenn hier geantwortet wurde. */
export function talkElec(n) {
  if (n.id === 'nora') return (talkEdda(), true);
  if (n.id === 'ida') return (talkIda(), true);
  if (n.id === 'theo') return (talkTheo(), true);
  if (n.id === 'frieda') return (talkFrieda(), true);
  if (n.id === 'hanne') return (talkHanne(), true);
  if (n.id === 'kurt') return (talkKurt(), true);
  if (n.id === 'max' && game.S.flags.el_arr && !game.S.flags.el_h2) return (hintMax(), true);
  if (LINES[n.id]) return (say([pick('el_' + n.id, LINES[n.id])]), true);
  return false;
}

/** Wie viele Schattenkerne hat Lio bisher zerschlagen? */
export const coresBroken = (S = game.S) =>
  ['kroh_dead', 'pyth_dead', 'varga_dead', 'stahl_dead'].filter((f) => S.flags[f]).length;

/** Ankunft: die große Eröffnungsfeier. Die ganze Stadt leuchtet zum ersten Mal. */
export function elecArrive() {
  const f = game.S.flags;
  if (f.el_arr) return;
  f.el_arr = 1;
  store();
  say([
    '|Musik. Eine Blaskapelle, Fähnchen, Hüte. Auf dem Platz drängen sich Hunderte Menschen.',
    'Edda Volt|Bürgerinnen und Bürger von Volthafen! Heute Nacht wird es zum ersten Mal in der Geschichte dieser Stadt nicht dunkel. Nie wieder!',
    '|Sie zieht an einem Hebel. Hunderte Glühbirnen flammen auf, auf einmal, in jeder Straße. Die Menge jubelt.',
    'Edda Volt|Als ich klein war, hat sich mein Bruder Theo in einer dunklen Nacht verlaufen. Man hat ihn nie gefunden. Kein Kind soll sich je wieder im Dunkeln verlieren.',
    '|Neben dir steht eine Frau unter einer Laterne und sieht sich suchend um.',
    'Frau|Wie hieß noch … mein Junge. Er war doch eben noch … wie hieß er denn?',
    '|Das Licht summt. Es ist ein hungriges Summen.',
    '|Ein Botenjunge drückt dir einen Zettel in die Hand: „Komm zum Funkturm im Osten. Ich höre Stimmen im Äther, die nach dir rufen. – Ida“',
  ]);
}

/** Ida am Funkturm: Signale aus der Zukunft. Danach kommt sie mit. */
function talkIda() {
  const f = game.S.flags;
  if (!f.el_arr) return say(['Ida|Psst. Ich höre gerade zu.']);
  say(
    [
      'Ida|Da bist du. Ich bin Ida, die Funkerin. Setz die Kopfhörer auf. Hör zu.',
      '|Rauschen. Dann Stimmen, viele, durcheinander. Eine Zahl: „Startfenster in vier Stunden.“ Ein Alarm.',
      '|Und dann, ganz klar, eine Kinderstimme: „Papa? Papa, bist du da? Es ist so dunkel hier.“',
      'Ida|Diese Stimme kommt aus einer Zeit, die es noch nicht gibt. Ich weiß nicht, wie. Ich weiß nur, dass sie jede Nacht ruft.',
      '|Das Rauschen wird lauter. Dann eine zweite Stimme. Deine eigene, nur kälter.',
      '|„Mitternacht. Umspannwerk. Komm allein, Lio.“',
      'Ida|Das warst du. Oder einer, der so klingt. Allein gehst du da aber nicht hin. Ich komme mit.',
      'Ida|Und noch etwas: Je heller die Stadt wird, desto mehr Leute vergessen Dinge. Erst Kleinigkeiten. Dann Namen. Das ist kein Zufall.',
    ],
    () => {
      f.el_ida = 1;
      joinCompanion('ida');
      store();
      say([
        '|Ida ist jetzt deine Begleiterin. Ihr Stromstoß betäubt Gegner, und sie ortet Signale und Verstecke.',
        '|Das Umspannwerk liegt zwischen den Strommasten im Osten. Die Turmuhr wird gleich zwölf schlagen.',
      ]);
    },
  );
}

function talkEdda() {
  const S = game.S,
    f = S.flags;
  if (!f.el_arr) return say(['Edda Volt|Gleich ist es so weit. Gleich wird es hell.']);
  if (f.edda_saved)
    return say([
      'Edda Volt|' +
        pick('edda_after', [
          'Ich baue neue Lampen. Langsamer. Ehrlicher. Sie fressen nichts mehr außer Strom.',
          f.el_bro
            ? 'Theo kommt jeden Sonntag zum Essen. Er erinnert sich an fast nichts. Aber er lacht wie damals.'
            : 'Ida sagt, es gibt einen Turm in der Zukunft, der bis zu den Sternen funkt. Vielleicht baue ich ihn.',
        ]),
    ]);
  if (!S.done.plant)
    return say([
      'Edda Volt|' +
        pick('edda_hi', [
          'Ist es nicht wunderbar? Kein Winkel dieser Stadt ist mehr dunkel. Kein einziger.',
          'Die Leute vergessen ein paar Dinge? Unsinn. Sie sind nur müde vom Feiern.',
          'Theo hatte Angst im Dunkeln. Ich habe ihm versprochen, eine Lampe zu bauen, die nie ausgeht. Ich war zu spät.',
        ]),
    ]);
  say(['Edda Volt|Die Lichter … sind aus. Bitte. Lass mich einen Moment allein.']);
}

/** Jedes Bild: Begegnung und Kampf im Umspannwerk. */
export function shadeTick() {
  const S = game.S;
  if (!game.world || game.world.id !== 'elec' || !S || !S.flags.el_ida || S.flags.el_shade) {
    if (game.shade) endFight();
    return;
  }
  const P = game.P;
  if (game.shade) {
    const e = game.shade.e;
    if (game.state === 'dead' || (e.hp > 0 && !game.ents.includes(e))) return endFight();
    if (e.hp <= 0 && !game.shade.won) {
      game.shade.won = 1;
      endFight();
      shadeChoice();
    }
    return;
  }
  if (dlg || game.state !== 'play') return;
  const d = Math.hypot(P.x / TS - SUBSTATION.x, P.y / TS - SUBSTATION.y);
  if (d < 2.4) shadeMeet();
}

function endFight() {
  if (game.boss && game.boss.t === 'shade') game.boss = null;
  game.shade = null;
}

/** Der dunkle Lio wartet. Drei Haltungen: angreifen, zuhören oder um Hilfe bitten. */
function shadeMeet() {
  const f = game.S.flags;
  if (f.el_shade_talk)
    return startFight(['Der dunkle Lio|Noch einmal? Gut. Ich habe Zeit. Mehr als du.']);
  game.shade = { e: null, wait: 1 };
  say(
    [
      '|Die Turmuhr schlägt zwölf. Zwischen den Masten knistert die Luft.',
      '|Jemand lehnt am Transformator. Deine Jacke. Deine Haare. Dein Gesicht. Nur die Augen sind schwarz, ganz und gar.',
      'Der dunkle Lio|Pünktlich. Das war ich auch mal.',
      'Der dunkle Lio|Gleich wirst du sagen: „Wer bist du?“ Und ich sage: „Du weißt es doch längst.“',
    ],
    () =>
      ask(
        '',
        'Er wartet. Ida hält deine Hand fest.',
        [
          { t: 'Sofort angreifen', tone: 'hart' },
          { t: 'Zuhören', tone: 'still' },
          { t: 'Ihn um Hilfe bitten', tone: 'mit' },
        ],
        (k) => {
          f.el_shade_talk = 1;
          choose('el_shade_talk', k, {
            t: 'Im Umspannwerk von Volthafen trafst du einen Lio mit schwarzen Augen.',
            k: [
              'Du hast sofort angegriffen.',
              'Du hast ihm zugehört.',
              'Du hast ihn um Hilfe gebeten.',
            ][k],
            tone: ['hart', 'still', 'mit'][k],
            shadow: k === 0 ? 1 : 0,
            light: k === 2 ? 1 : 0,
            npc: 'shade',
          });
          store();
          startFight(
            k === 0
              ? ['Der dunkle Lio|Natürlich. Genau so habe ich es auch gemacht.']
              : k === 1
                ? [
                    'Der dunkle Lio|Jeder Kern, den du zerschlägst, lässt einen Splitter in dir. Sie machen dich stark. Und irgendwann bist du ich.',
                    'Der dunkle Lio|Ich habe alle zerschlagen. Alle acht. Und dann bin ich selbst zur Leere geworden. Ich bin hier, um dich aufzuhalten, bevor du anfängst.',
                    'Der dunkle Lio|Aber du bist schon zu weit. Ich sehe es in deinen Augen.',
                  ]
                : [
                    'Der dunkle Lio|Hilfe? …',
                    'Der dunkle Lio|Das hat mich noch nie jemand gefragt. Auch ich mich selbst nicht.',
                    'Der dunkle Lio|Ich kann dir nicht helfen. Ich kann dich nur aufhalten. Verzeih.',
                  ],
          );
        },
      ),
  );
}

/** Der Schatten kämpft mit Lios Kraft: Leben und Schaden wachsen mit Lio. */
function startFight(lines) {
  const S = game.S;
  game.shade = { e: null, wait: 1 };
  say(lines, () => {
    const e = mkEnemy('shade', SUBSTATION.x * TS + 26, SUBSTATION.y * TS - 10);
    e.hp = e.max = Math.round(e.max * 2.4);
    e.dmg = 2 + Math.floor(S.lv / 10);
    e.st = 'walk';
    game.ents.push(e);
    game.boss = e;
    game.shade = { e, won: 0 };
    burst(e.x, e.y, '#7a3aa0', 24, 90);
    game.shake = 0.3;
    sfx.boss();
    showBanner('Der dunkle Lio');
  });
}

/** Der Schatten liegt am Boden. Vernichten, gehen lassen oder umarmen. */
function shadeChoice() {
  const S = game.S,
    f = S.flags;
  const hug = coresBroken(S) <= 2;
  const opts = [
    { t: 'Ihn vernichten und seine Kraft nehmen', tone: 'hart' },
    { t: 'Ihn gehen lassen', tone: 'still' },
  ];
  if (hug) opts.push({ t: 'Ihn umarmen', tone: 'mit' });
  say(
    [
      '|Der Schatten liegt zwischen den Masten. Er lacht leise.',
      'Der dunkle Lio|Na los. Mach es wie ich. Nimm, was ich habe. Es ist ja eigentlich schon deins.',
      ...(hug
        ? []
        : [
            '|Du spürst die Splitter der zerschlagenen Kerne in dir. Sie ziehen zu ihm hin wie Eisen zum Magneten.',
          ]),
    ],
    () =>
      ask('', 'Was tust du mit dir selbst?', opts, (k) => {
        f.el_shade = 1;
        choose('el_shade', k, {
          t: 'Der dunkle Lio war der Lio aus dem dunklen Ende. Er lag besiegt im Umspannwerk.',
          k: ['Du hast ihn vernichtet.', 'Du hast ihn gehen lassen.', 'Du hast ihn umarmt.'][k],
          tone: ['hart', 'still', 'mit'][k],
          shadow: k === 0 ? 4 : 0,
          light: k === 2 ? 4 : 0,
          npc: 'shade',
        });
        let lines;
        if (k === 0) {
          f.shade_dead = 1;
          S.pts += 5;
          consequence(
            'el_shade',
            'Seine Kraft ist jetzt deine (5 Attributpunkte). Die Waage neigt sich zum dunklen Ende.',
          );
          lines = [
            '|Du schlägst zu. Der Schatten zerfällt zu schwarzem Staub, und der Staub fließt in dich hinein.',
            '|Du fühlst dich stark. Stärker als je zuvor. Und sehr, sehr kalt.',
            '|Du hast 5 Attributpunkte bekommen.',
          ];
        } else if (k === 1) {
          f.shade_free = f.morrhan_weak = 1;
          consequence(
            'el_shade',
            'Er hat dir Morrhans Schwachstelle verraten. Im Finale hat Morrhan eine Kampfphase weniger.',
          );
          lines = [
            'Der dunkle Lio|Du lässt mich gehen? … Dann hör zu. Morrhan trägt das Licht seiner Tochter in einem Medaillon. Wenn es bricht, bricht er.',
            '|Der Schatten verschwindet zwischen den Funken. Nur ein Geruch nach verbranntem Kupfer bleibt.',
          ];
        } else {
          f.shade_hug = f.no_dark_end = 1;
          S.story.shadow = 0;
          consequence(
            'el_shade',
            'Der Schatten hat sich aufgelöst und alle Splitter mitgenommen. Das dunkle Ende ist ausgeschlossen.',
          );
          lines = [
            '|Du kniest dich hin und legst die Arme um ihn. Er ist eiskalt. Er zittert.',
            'Der dunkle Lio|… Niemand hat mich je … so …',
            '|Er wird leichter in deinen Armen, durchsichtig, und dann ist er fort. Mit ihm gehen die Splitter. Du spürst sie nicht mehr.',
            '|Die Schattenseite deiner Waage ist leer.',
          ];
        }
        for (const [x, y] of ELEC_GATE) setTile(game.over, x, y, CB);
        sfx.flame();
        store();
        say([
          ...lines,
          'Ida|… Lio. Alles gut? Ich habe die Steuerung der Schranke angezapft. Der Weg zum Kraftwerk ist offen.',
          'Ida|Dort sitzt das Herz von allem. Eddas Netz. Wenn wir es abschalten, hören die Menschen auf zu vergessen.',
        ]);
      }),
  );
}

/** Nach dem Dynamo: Edda Volt und ihr Kern. */
export function eddaScene(done) {
  const S = game.S,
    f = S.flags;
  const ida = !!S.comp.have.ida;
  const opts = [{ t: 'Den Kern zerschlagen', tone: 'hart' }];
  if (ida) opts.push({ t: 'Ida spielt ihr das Signal vor', tone: 'mit' });
  say(
    [
      '|Der Dynamo dreht aus. Funken regnen von der Decke. Am Schaltpult steht Edda Volt.',
      '|In ihrer Brust pocht ein schwarzer Kern im Takt der Turbinen.',
      'Edda Volt|Du verstehst das nicht. Jedes Licht, das brennt, ist ein Kind, das sich nicht verirrt.',
      'Edda Volt|Und wenn die Leute dafür ein paar Erinnerungen hergeben? Was ist eine Erinnerung gegen ein Kind?',
    ],
    () =>
      ask('', 'Der Kern summt wie eine Glühbirne kurz vor dem Durchbrennen.', opts, (k) => {
        f.el_edda = 1;
        choose('el_edda', k, {
          t: 'Edda Volt trug einen Schattenkern. Ihr Licht fraß Erinnerungen, damit sich kein Kind mehr im Dunkeln verirrt.',
          k:
            k === 0
              ? 'Du hast den Kern zerschlagen.'
              : 'Ida hat ihr das Signal aus der Zukunft vorgespielt.',
          tone: k === 0 ? 'hart' : 'mit',
          shadow: k === 0 ? 2 : 0,
          light: k === 1 ? 3 : 0,
          npc: 'nora',
        });
        if (k === 0) {
          f.edda_dead = 1;
          consequence(
            'el_edda',
            'Edda ist tot. Volthafen bleibt einen ganzen Winter lang dunkel.' +
              (f.el_bro ? ' Theo hat seine Schwester nie wiedergesehen.' : ''),
          );
        } else {
          f.edda_saved = 1;
          consequence(
            'el_edda',
            'Edda hat ihr Netz selbst abgeschaltet. In der Moderne baut sie den Funkturm, über den Lio im Finale Sola erreichen kann.',
          );
        }
        store();
        say(
          k === 0
            ? [
                '|Du schlägst zu. Der Kern zerspringt mit einem Knall wie ein Kurzschluss.',
                '|Edda sinkt gegen das Pult. Draußen geht ein Licht nach dem anderen aus.',
                'Edda Volt|… Theo … es ist so dunkel …',
              ]
            : [
                '|Ida dreht an ihrem Funkgerät. Rauschen. Dann die Kinderstimme: „Papa? Papa, bist du da? Es ist so dunkel hier.“',
                'Ida|Das ist ein Kind. In der Zukunft. Und es verirrt sich im Dunkeln, weil ein Mann wie du alles Licht verschlingen will.',
                'Ida|Du machst dasselbe, Edda. Nur in die andere Richtung.',
                '|Edda hört lange zu. Dann legt sie die Hand auf den Hauptschalter.',
                'Edda Volt|Theo hatte genau so eine Stimme.',
                '|Sie zieht den Schalter. Der Kern in ihrer Brust flackert und erlischt. Draußen werden die Lichter dunkel, aber die Menschen erinnern sich wieder.',
                ...(f.el_bro
                  ? [
                      '|„Edda“, sagst du. „Theo lebt. Im Armenviertel am Park.“ Sie sieht dich an, als hättest du die Sonne angezündet.',
                    ]
                  : []),
              ],
          () =>
            diaryPage(
              5,
              done,
              '|Im Schaltpult steckt ein gefaltetes Blatt. Die Schrift kennst du inzwischen.',
            ),
        );
      }),
  );
}

/** Zurück bei Kurt am Funkturm: Abschied von Volthafen. */
function elecFinale() {
  const S = game.S,
    f = S.flags;
  f.elec_end = 1;
  S.sparks = Math.min(9999, S.sparks + 140);
  S.shards += 1;
  sfx.secret();
  store();
  say([
    'Kurt|Da bist du ja. Die Stadt ist dunkel. Und weißt du was? Die Leute sitzen draußen und erzählen sich Geschichten.',
    ...(f.edda_saved
      ? [
          'Kurt|Edda war hier. Sie hat sich bei jedem Einzelnen entschuldigt. Dann hat sie sich mit einer neuen Zeichnung hingesetzt. Ein Turm, so hoch wie der Himmel.',
          ...(f.el_bro
            ? [
                'Kurt|Und ein alter Mann hat neben ihr gesessen und ihre Hand gehalten. Die ganze Zeit.',
              ]
            : []),
        ]
      : [
          'Kurt|Edda Volt ist tot. Sie sagen, das Herz hat versagt. Es wird ein langer, dunkler Winter.',
          ...(f.el_bro
            ? [
                'Kurt|Theo aus dem Armenviertel war bei der Beerdigung. Er hat geweint und wusste nicht, warum.',
              ]
            : []),
        ]),
    'Kurt|Hier, 140 Funken und ein Lichtsplitter. Er lag im Funkempfänger. Hat ganz von allein geleuchtet.',
    'Ida|Ich komme mit dir, Lio. Diese Stimme – „Papa?“ – ich will wissen, wem sie gehört.',
    '|Kapitel 5 ist abgeschlossen. Der Zeitstrudel führt dich weiter – in eine Stadt aus Glas und Neon.',
  ]);
}

/** Kurt: Radiobastler. Baut Kessel einen Elektromotor und verabschiedet Lio. */
function talkKurt() {
  const S = game.S,
    f = S.flags;
  if (S.done.plant && !f.elec_end) return elecFinale();
  if (f.el_arr && S.comp.have.kessel && !f.kessel_motor)
    return ask(
      'Kurt',
      `Ist das ein Dampfroboter? Herrlich altmodisch! Für ${price(60)} Funken baue ich ihm einen Elektromotor ein. Dann schlägt er härter zu und hält mehr aus.`,
      ['Einbauen!', 'Später'],
      (k) => {
        if (k) return say(['Kurt|Wie du willst. Der Motor läuft mir nicht weg.']);
        if (S.sparks < price(60))
          return say(['Kurt|Kupfer ist teuer, Junge. Komm mit mehr Funken wieder.']);
        S.sparks -= price(60);
        f.kessel_motor = 1;
        sfx.secret();
        store();
        say([
          '|Kurt schraubt, lötet und flucht. Kessel pfeift empört. Dann brummt etwas in seinem Bauch.',
          'Kurt|Fertig! Dampf und Strom in einem Kessel. Das hat die Welt noch nicht gesehen.',
          '|Kessel ist stärker geworden: mehr Schaden und mehr Leben.',
        ]);
      },
    );
  say([pick('el_kurt', LINES.kurt)]);
}

/** Eddas verschwundener Bruder: drei Hinweise führen ins Armenviertel. */
function hintDone(id, lines) {
  const S = game.S,
    f = S.flags;
  f[id] = 1;
  const n = broHints(S);
  if (n >= 3) {
    f.el_hints = 1;
    lines.push(
      '|Drei Spuren, ein Ort: Theo Volt lebt. Alt und vergessen, im Armenviertel am Westrand des Stadtparks.',
    );
  } else lines.push(`|Hinweise auf Eddas Bruder: ${n} von 3.`);
  store();
  say(lines);
}

function hintMax() {
  hintDone('el_h2', [
    'Max|Eddas Bruder? Da war was. In einer alten Wochenschau. Ein Junge, den Gaukler im Wald gefunden haben. Er wusste seinen Namen nicht mehr.',
    'Max|Die Gaukler sind dann hier in Volthafen geblieben. Im Armenviertel. Wo es nie Strom gab.',
  ]);
}

function talkTheo() {
  const S = game.S,
    f = S.flags;
  if (f.el_bro)
    return say([
      'Theo|' +
        pick('theo_hi', [
          'Edda. Ein schöner Name. Ich sage ihn jeden Abend vor dem Einschlafen.',
          'Ich hatte immer Angst im Dunkeln. Komisch. Heute nicht mehr so sehr.',
        ]),
    ]);
  f.el_bro = 1;
  S.sparks = Math.min(9999, S.sparks + 40);
  if (f.edda_dead) consequence('el_edda', 'Edda ist tot. Theo hat zu spät erfahren, wer er war.');
  store();
  say([
    '|Ein grauhaariger Mann sitzt vor einer Hütte und schleift Scheren. Er ist älter, als er sein dürfte.',
    'Theo|Ich weiß nicht, wie alt ich bin. Ich weiß nicht mal, wie ich richtig heiße. Theo, sagen sie. Das stand auf meinem Hemd.',
    '|„Theo Volt“, sagst du. „Deine Schwester heißt Edda. Sie sucht dich seit fünfzig Jahren.“',
    'Theo|Edda … Edda. Da war … eine Lampe. Sie hat mir eine Lampe versprochen.',
    ...(f.edda_dead
      ? [
          'Theo|Die Frau, die gestorben ist? Im Kraftwerk? … Dann bin ich wohl zu spät gekommen. Fünfzig Jahre zu spät.',
        ]
      : ['Theo|Wenn du sie siehst … sag ihr, dass ich mich nicht mehr fürchte.']),
    '|Theo drückt dir 40 Funken in die Hand. „Für den Weg“, sagt er.',
  ]);
}

function talkFrieda() {
  const S = game.S;
  if (!S.flags.el_arr)
    return say([
      'Frieda|Fernmeldeamt, guten Tag! Bitte warten … bitte warten … Entschuldigung, hier brennt gerade die Luft!',
    ]);
  if (S.flags.el_h1)
    return say([
      'Frieda|' +
        pick('frieda_end', [
          'Du warst großartig am Klappenschrank! Willst du nicht hier anfangen? Die Bezahlung ist schlecht, aber die Gespräche sind spannend.',
          'Der alte Mann ruft immer noch jeden Abend an. Ich stelle ihn jetzt einfach zu mir durch und wir reden ein bisschen.',
        ]),
    ]);
  ask(
    'Frieda',
    'Hilfe! Seit der Feier will die ganze Stadt telefonieren! Leuchtet eine Lampe, steck den Stöpsel in ihre Buchse. Zwölf Anrufe, dann hab ich wieder Luft.',
    ['Ich helfe!', 'Später'],
    (k) => {
      if (k === 0) openMinigame('switch', callDone);
      else say(['Frieda|Bitte warten … bitte warten … ach, du auch.']);
    },
  );
}

/** Alle Anrufe durchgestellt – und ein Gespräch belauscht. */
export function callDone() {
  const S = game.S;
  S.sparks = Math.min(9999, S.sparks + 30);
  sfx.secret();
  hintDone('el_h1', [
    'Frieda|Geschafft! Hier, 30 Funken. Und … darf ich dir was erzählen? Ich soll nicht lauschen. Aber manchmal hört man eben was.',
    'Frieda|Jeden Abend ruft aus dem Armenviertel ein alter Mann bei der Villa Volt an. Er sagt nichts. Er atmet nur. Dann legt er auf.',
  ]);
}

/** Hanne: Kiosk mit Limonade, Knallkörpern und Pfeilen. */
function talkHanne() {
  const S = game.S,
    opts = [],
    acts = [];
  const buy = (c, fn) => () => {
    if (S.sparks < price(c))
      return say(['Hanne|Das reicht nicht, Schätzchen. Komm wieder, wenn du flüssig bist.']);
    S.sparks -= price(c);
    fn();
    sfx.pick();
    store();
    say([
      pick('hanne_thx', [
        'Hanne|Danke schön! Die Zeitung gibt es gratis dazu. Ist von gestern.',
        'Hanne|Beehren Sie uns bald wieder! Das sage ich zu allen. Zu dir meine ich es ernst.',
      ]),
    ]);
  };
  opts.push('Limonade und Brezel (heilt viel) – 5');
  acts.push(buy(5, () => heal(0.35)));
  if (S.items.bombs) {
    opts.push('5 Knallkörper – 15');
    acts.push(buy(15, () => (S.bombs = Math.min(stat.maxBombs(), S.bombs + 5))));
  }
  if (S.items.bow) {
    opts.push('10 Pfeile – 15');
    acts.push(buy(15, () => (S.arrows = Math.min(stat.maxArrows(), S.arrows + 10))));
  }
  if (S.flags.el_arr && !S.flags.el_h3) {
    opts.push('Nach Eddas Bruder fragen');
    acts.push(() =>
      hintDone('el_h3', [
        'Hanne|Theo Volt? Ich hebe alle Zeitungen auf, Schätzchen. Alle. Warte …',
        'Hanne|Hier, vor zwanzig Jahren, eine Kleinanzeige: „Scherenschleifer Theo, Armenviertel. Weiß nicht, woher er kommt. Fragt nach einer Lampe.“',
      ]),
    );
  }
  opts.push('Nur die Schlagzeilen lesen');
  acts.push(() =>
    say([
      S.done.plant
        ? 'Hanne|„Volthafen wieder dunkel!“ – „Bürger erinnern sich an ihre Namen!“ – „Charleston gefährlich für Kniegelenke?“'
        : 'Hanne|„Edda Volt besiegt die Nacht!“ – „Vergesslichkeit in der Stadt: Ärzte ratlos“ – „Charleston gefährlich für Kniegelenke?“',
    ]),
  );
  ask(
    'Hanne',
    pick('hanne_hi', [
      `Kiosk am Platz! Du hast ${S.sparks} Funken. Was darf es sein?`,
      `Zeitungen, Limo, Knallkörper! ${S.sparks} Funken – such dir was aus.`,
    ]),
    opts,
    (k) => acts[k](),
  );
}
