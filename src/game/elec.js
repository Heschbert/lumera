/**
 * Kapitel 5 „Funkenflug“ in Volthafen: Edda Volt lässt die Stadt zum ersten
 * Mal ganz elektrisch leuchten, doch jedes neue Licht frisst Erinnerungen.
 * Die Funkerin Ida hört Stimmen aus der Zukunft und kommt mit. Um Mitternacht
 * wartet im Umspannwerk Lios Schatten (Schatten-Mission, Teil 2). Danach
 * entscheidet Idas Signal über Edda. Nebenbei: Eddas verschwundener Bruder,
 * Friedas Klappenschrank und ein Elektromotor für Kessel.
 */
import { shop, small } from './shop.js';
import { playScene, sfx } from '../audio/audio.js';
import { beat, fadeActor, glide, sceneOn } from './beat.js';
import { TS } from '../core/config.js';
import { bossStage, askIf } from './stage.js';
import { store } from '../core/save.js';
import { bearers, choose, consequence, price } from './choices.js';
import { game } from '../core/state.js';
import { riddle } from './riddles.js';
import { setTile } from '../render/chunks.js';
import { ask, dlg, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { presentBoss } from './rooms.js';
import { ELEC_GATE, SUBSTATION } from '../world/elec.js';
import { IDA_AT, SHADE_AT, YARD } from '../world/substation.js';
import { CB, LM } from '../world/tiles.js';
import { mkEnemy } from '../entities/enemies.js';
import { burst } from '../entities/combat.js';
import { pick } from './house.js';
import { gossip, news } from './gossip.js';
import { addLife, heal, stat } from './progress.js';
import { ally, joinCompanion } from './companions.js';
import { broHints, theoKnown } from './quests.js';
import { diaryPage } from './diary.js';
import { payPrice, priceHint } from './memory.js';

const LINES = {
  lotte: [
    'Lotte|Ich tanze Charleston! Knie zusammen, Füße auseinander, und dann wackeln, wackeln, wackeln!',
    'Lotte|Ich habe gestern den Namen meines Tanzpartners vergessen. Mitten im Tanz. Er meinen auch. Wir haben einfach weitergetanzt.',
    'Lotte|Meine Schuhe haben mehr erlebt als ich. Der linke sogar mehr als der rechte.',
  ],
  kurt: [
    'Kurt|Ich bastle Radios! Mit einem Draht und einem Kristall hört man Musik aus der Luft. Zauberei? Nein, Physik!',
    'Kurt|Der Funkturm da drüben schickt Nachrichten bis ans Meer. Ida sagt, er empfängt auch welche. Von sehr weit her.',
    'Kurt|Die Funken, die hier herumschwirren, sind aus Eddas Netz entwischt. Fass sie lieber nicht an.',
  ],
  jupp: [
    'Jupp|Das nächste Lied heißt … Rosa? Wie heißt das nächste Lied?',
    'Jupp|Früher hab ich die Leute an der Haustür erkannt. Jetzt erkenn ich sie nur noch am Klatschen.',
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
  if (n.id === 'max' && theoKnown(game.S) && !game.S.flags.el_h2) return (hintMax(), true);
  if (LINES[n.id]) return gossip(n.id, LINES[n.id]);
  return false;
}

/** Wie viele Schattenkerne hat Lio bisher zerschlagen? */
const coresBroken = (S = game.S) => bearers(S).broken;

/** Ankunft: die große Eröffnungsfeier. Die ganze Stadt leuchtet zum ersten Mal. */
export function elecArrive() {
  const f = game.S.flags;
  if (f.el_arr) return;
  f.el_arr = 1;
  game.voltAt = game.tm + 0.9; // die Laternen gehen nacheinander an (render/voltnight.js)
  store();
  say([
    '|Musik in den Straßen. Irgendwo zieht Edda Volt an einem Hebel – und eine Laterne nach der anderen flammt auf.',
    'Edda Volt|Volthafen wird nie wieder dunkel! Mein Bruder Theo hat sich als Kind im Dunkeln verlaufen. Kein Kind soll das je wieder.',
    '|Neben dir sucht eine Frau unter einer Laterne. „Wie hieß noch … mein Junge?“ Das Licht summt. Hungrig.',
    '|Ein Botenjunge drückt dir einen Zettel in die Hand: „Komm zum Funkturm im Osten. – Ida“',
  ]);
}

/** Ida am Funkturm: Signale aus der Zukunft. Danach kommt sie mit. */
function talkIda() {
  const f = game.S.flags;
  if (!f.el_arr) return say(['Ida|Psst. Ich höre gerade zu.']);
  if (f.el_ida)
    return say([
      'Ida|Er steht da drin, am Mast. Er sieht aus wie du. Geh. Ich bin gleich hinter dir.',
    ]);
  riddle('morse', idaMessage);
}

/** Der Funkspruch des dunklen Lio. */
function idaMessage() {
  const f = game.S.flags;
  say(
    [
      '|Rauschen, ein Alarm. Dann ein Kind: „Papa? Es ist so dunkel hier.“ Und um sich Mut zu machen, summt es. ♪ ♪ ♪ ♪',
      '|Du kennst dieses Lied. Du kennst es seit Jahren.',
      '|Dann deine eigene Stimme, nur kälter: „Mitternacht. Umspannwerk. Komm allein, Lio.“',
      'Ida|Allein gehst du da nicht hin. Ich komme mit. Und merk dir: Je heller die Stadt, desto mehr Leute vergessen Namen.',
    ],
    () => {
      f.el_ida = 1;
      joinCompanion('ida');
      store();
      say([
        '|Das Umspannwerk liegt im Osten der Stadt, das Tor auf der Südseite. Es ist fast Mitternacht.',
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
  if (!S.done.plant && !f.el_asked) {
    f.el_asked = 1;
    store();
    return say([
      'Edda Volt|Weißt du, warum ich das alles baue? Mein kleiner Bruder. Theo. Er ging im Dunkeln verloren. Das ist fünfzig Jahre her.',
      'Edda Volt|Man hat ihn nie gefunden. Falls du etwas hörst … Frieda im Fernmeldeamt, Max am Kino, Hanne am Kiosk. Die wissen alles in dieser Stadt.',
    ]);
  }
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

/** Aussehen der beiden, die am Umspannwerk warten. */
const WAITING = {
  shade: { name: 'Der dunkle Lio', col: '#241c34', hair: '#120e1c', dir: 2, ...SHADE_AT },
  ida: { name: 'Ida', col: '#4a4a8a', hair: '#e8d8a0', ...IDA_AT },
};
const waiting = (id) => game.world.npcs.find((n) => n.guest && n.id === id);
const leave = (id) => (game.world.npcs = game.world.npcs.filter((n) => !n.guest || n.id !== id));
/** Stellt eine Gastfigur auf, falls sie fehlt. */
function arrive(id, o) {
  if (!waiting(id)) game.world.npcs.push({ id, guest: 1, ...WAITING[id], ...o });
  return waiting(id);
}

/** Das Tor steht im Duell unter Strom und wird mit dessen Ende wieder frei. */
function arcGate() {
  const w = game.world,
    shut = !!game.shade?.e;
  if (shut === !!w.arcs) return;
  w.arcs = shut;
  for (let x = YARD.gx0; x <= YARD.gx1; x++) w.t[YARD.y1 * w.w + x] = shut ? LM : CB;
  sfx.arc();
}

/** Jedes Bild: Begegnung und Kampf im Umspannwerk. */
export function shadeTick() {
  const S = game.S;
  if (game.world?.id === 'elec') arcGate();
  if (!game.world || game.world.id !== 'elec' || !S || !S.flags.el_ida || S.flags.el_shade) {
    if (game.shade) endFight();
    return;
  }
  const P = game.P;
  if (game.shade) {
    const e = game.shade.e;
    if (!e) return; // sie reden noch
    if (game.state === 'dead' || (e.hp > 0 && !game.ents.includes(e))) return endFight();
    if (e.hp <= 0 && !game.shade.won) {
      game.shade.won = 1;
      game.ents = game.ents.filter((n) => n !== e); // ab hier liegt er als Figur da
      const at = {
        x: Math.max(YARD.x0 + 4, Math.min(YARD.x1 - 3, e.x / TS)),
        y: Math.max(YARD.hy + 2.5, Math.min(YARD.y1 - 1.5, e.y / TS)),
      };
      endFight();
      shadeChoice(at);
    }
    return;
  }
  if (dlg || game.state !== 'play' || sceneOn()) return;
  arrive('shade');
  arrive('ida');
  const d = Math.hypot(P.x / TS - SUBSTATION.x, P.y / TS - SUBSTATION.y);
  if (d < 3.4) shadeMeet();
}

function endFight() {
  if (game.boss && game.boss.t === 'shade') game.boss = null;
  game.shade = null;
}

/** Zwölf Uhr: Die Uhr schlägt, dann erst löst sich jemand vom Mast. Drei Haltungen: angreifen, zuhören oder bitten. */
function shadeMeet() {
  const f = game.S.flags,
    { x, y } = SUBSTATION,
    shade = arrive('shade'),
    ida = arrive('ida');
  game.shade = { e: null, wait: 1 };
  if (f.el_shade_talk)
    return startFight(['Der dunkle Lio|Noch einmal? Gut. Ich habe Zeit. Mehr als du.']);
  glide(game.P, x - 0.9, y - 1.2);
  ida.x = YARD.cx;
  ida.y = YARD.y1 + 0.4;
  glide(ida, x - 2.1, y - 0.9);
  game.midnight = 1;
  // Schalthaus mit Uhr, Lio kommt unten ins Bild
  game.stageFocus = { x: x * TS, y: (YARD.hy - 0.4) * TS, low: (YARD.hy - 1) * TS, zoom: 0.86 };
  playScene('dread');
  for (const t of [0.9, 1.3, 1.3]) beat(t, sfx.toll);
  beat(1.1, () =>
    say(['|Mitternacht. Zwischen den Masten knistert die Luft.'], () => {
      game.stageFocus = null;
      sfx.arc();
      game.P.dir = 1;
      beat(0.8, () => shadeTalk(shade));
    }),
  );
}

function shadeTalk(shade) {
  const f = game.S.flags;
  game.camFocus = { x: shade.x * TS, y: shade.y * TS };
  say(
    [
      '|Jemand lehnt an einem der Masten. Deine Jacke. Deine Haare. Dein Gesicht. Nur die Augen sind schwarz, ganz und gar.',
    ],
    () => {
      game.camFocus = null;
      game.P.dir = 3;
      glide(shade, SUBSTATION.x + 1.4, SUBSTATION.y - 1.3);
      beat(1, () => shadeAsk(f));
    },
  );
}

function shadeAsk(f) {
  say(
    [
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
                    'Der dunkle Lio|Zuerst habe ich alle gerettet. Jeden. Bis Mira mich angesehen hat wie einen Fremden. Da habe ich angefangen zu zerschlagen.',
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
    // Ida weicht vor das Tor zurück, bevor es unter Strom steht
    const from = waiting('shade') || SHADE_AT,
      ida = arrive('ida');
    Object.assign(ida, IDA_AT);
    const e = mkEnemy('shade', from.x * TS, from.y * TS);
    leave('shade');
    game.midnight = 0;
    e.hp = e.max = Math.round(e.max * 2.4);
    e.dmg = 2 + Math.floor(S.lv / 10);
    e.st = 'walk';
    game.ents.push(e);
    game.boss = e;
    game.shade = { e, won: 0 };
    burst(e.x, e.y, '#7a3aa0', 24, 90);
    game.shake = 0.3;
    presentBoss(e);
  });
}

/** Der Schatten liegt am Boden, bei `at` (Felder). Vernichten, gehen lassen oder umarmen. */
function shadeChoice(at) {
  const S = game.S,
    f = S.flags;
  const shade = arrive('shade', { ...at, pose: 'lie' }),
    ida = arrive('ida'),
    P = game.P;
  playScene('grief');
  // Lio tritt an ihn heran, Ida kommt durchs offene Tor
  glide(P, at.x - 1.5, at.y + 0.1);
  ida.x = YARD.cx;
  ida.y = YARD.y1 + 0.4;
  glide(ida, at.x - 2.6, Math.min(at.y + 0.9, YARD.y1 - 0.6));
  beat(1.6, () => {
    P.dir = 3;
    words();
  });

  function words() {
    const hug = coresBroken(S) <= 2;
    const opts = [
      { t: 'Ihn vernichten und seine Kraft nehmen', tone: 'hart' },
      { t: 'Ihn gehen lassen', tone: 'still' },
    ];
    if (hug) opts.push({ t: 'Ihn umarmen', tone: 'mit' });
    say(
      [
        '|Der Schatten liegt zwischen den Masten. Er lacht leise.',
        'Der dunkle Lio|Frag sie nach dem Stern, Lio. Mira. Ich habe es nie getan. Ich hatte immer keine Zeit.',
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
            // Staub, der in Lio hineinzieht
            for (let i = 0; i < 5; i++)
              burst(
                shade.x * TS + (P.x - shade.x * TS) * (i / 5),
                shade.y * TS,
                '#2a1a3a',
                14,
                40,
                1.2,
                2.5,
              );
            fadeActor(shade, 0, 1.4);
            f.shade_dead = 1;
            addLife(25, S);
            consequence(
              'el_shade',
              'Seine Kraft ist jetzt deine (+25 Leben). Die Waage neigt sich zum dunklen Ende.',
            );
            lines = [
              '|Du schlägst zu. Der Schatten zerfällt zu schwarzem Staub, und der Staub fließt in dich hinein.',
              '|Du fühlst dich stark. Stärker als je zuvor. Und sehr, sehr kalt.',
              '|Dein Leben steigt dauerhaft um 25.',
            ];
          } else if (k === 1) {
            delete shade.pose;
            shade.dir = 2;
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
            shade.pose = 'kneel';
            shade.dir = 2;
            glide(P, shade.x - 0.6, shade.y);
            fadeActor(shade, 0.35, 4);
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
          const idaSpeaks = () => {
            if (waiting('shade') && k > 0) {
              burst(
                shade.x * TS,
                shade.y * TS,
                k === 1 ? '#8ab4ff' : '#e8dcff',
                26,
                60,
                1.2,
                2.5,
                -20,
              );
              fadeActor(shade, 0, 0.9);
            }
            beat(1, () => {
              leave('shade');
              ida.dir = 3;
              say(
                [
                  'Ida|… Lio. Alles gut? Ich habe die Steuerung der Schranke angezapft. Der Weg zum Kraftwerk ist offen.',
                  'Ida|Dort sitzt das Herz von allem. Eddas Netz. Wenn wir es abschalten, hören die Menschen auf zu vergessen.',
                ],
                () => {
                  playScene(null);
                  fadeActor(ida, 0, 0.8);
                },
              );
            });
          };
          say(lines, idaSpeaks);
        }),
    );
  }
}

/** Nach dem Dynamo: Edda Volt und ihr Kern. */
export function eddaScene(done) {
  const S = game.S,
    f = S.flags;
  const ida = ally('ida');
  const opts = [{ t: 'Den Kern zerschlagen', tone: 'hart' }];
  if (ida) opts.push({ t: 'Ida spielt ihr das Signal vor', tone: 'mit' });
  bossStage([{ id: 'nora', x: 1, core: 1 }, ...(ida ? [{ id: 'ida', x: -3 }] : [])], (act) => {
    say(
      [
        '|Der Dynamo dreht aus. Funken regnen von der Decke. Am Schaltpult steht Edda Volt.',
        '|In ihrer Brust pocht ein schwarzer Kern im Takt der Turbinen.',
        'Edda Volt|Du verstehst das nicht. Jedes Licht, das brennt, ist ein Kind, das sich nicht verirrt.',
        'Edda Volt|Und wenn die Leute dafür ein paar Erinnerungen hergeben? Was ist eine Erinnerung gegen ein Kind?',
      ],
      () =>
        askIf(
          'Der Kern summt wie eine Glühbirne kurz vor dem Durchbrennen.' +
            (ida ? priceHint('edda') : ''),
          opts,
          (k) => {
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
            act('nora', { core: 0, ...(k === 0 && { pose: 'lie', y: 0.2, alpha: 0.6 }) });
            say(
              k === 0
                ? [
                    '|Du schlägst zu. Der Kern zerspringt mit einem Knall wie ein Kurzschluss.',
                    '|Edda sinkt gegen das Pult. Draußen geht ein Licht nach dem anderen aus.',
                    'Edda Volt|… Theo … es ist so dunkel …',
                  ]
                : [
                    '|Ida dreht an ihrem Funkgerät. Rauschen. Dann die Kinderstimme: „Papa? Papa, bist du da? Es ist so dunkel hier.“',
                    'Ida|Das ist ein Kind. In der Zukunft. Und es verirrt sich im Dunkeln, weil ein Mann in Schwarz alles Licht verschlingt.',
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
              () => {
                const page = () =>
                  diaryPage(
                    5,
                    done,
                    '|Im Schaltpult steckt ein gefaltetes Blatt. Die Schrift kennst du inzwischen.',
                  );
                if (k === 0) page();
                else payPrice('edda', page);
              },
            );
          },
        ),
    );
  });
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
  if (f.el_arr && ally('kessel') && !f.kessel_motor)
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
  gossip('kurt', LINES.kurt);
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
  if (S.flags.el_h1 && news('frieda')) return;
  if (!theoKnown(S))
    return say([
      'Frieda|Bitte warten … bitte warten … Die ganze Stadt will telefonieren. Alle wollen Edda Volt gratulieren. Warst du schon bei ihr?',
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
function callDone() {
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
  const S = game.S;
  shop(
    'Hanne',
    pick('hanne_hi', [
      `Kiosk am Platz! Du hast ${S.sparks} Funken. Was darf es sein?`,
      `Zeitungen, Limo, Knallkörper! ${S.sparks} Funken – such dir was aus.`,
    ]),
    [
      { t: 'Limonade und Brezel (heilt viel)', c: 5, fn: () => heal(0.35), got: 'Geheilt' },
      S.items.bombs && {
        t: '5 Knallkörper',
        c: 15,
        full: () => S.bombs >= stat.maxBombs(),
        fn: () => (S.bombs = Math.min(stat.maxBombs(), S.bombs + 5)),
        got: '+5 Bomben',
      },
      S.items.bow && {
        t: '10 Pfeile',
        c: 15,
        full: () => S.arrows >= stat.maxArrows(),
        fn: () => (S.arrows = Math.min(stat.maxArrows(), S.arrows + 10)),
        got: '+10 Pfeile',
      },
      theoKnown(S) &&
        !S.flags.el_h3 && {
          t: 'Nach Eddas Bruder fragen',
          act: () =>
            hintDone('el_h3', [
              'Hanne|Theo Volt? Ich hebe alle Zeitungen auf, Schätzchen. Alle. Warte …',
              'Hanne|Hier, vor zwanzig Jahren, eine Kleinanzeige: „Scherenschleifer Theo, Armenviertel. Weiß nicht, woher er kommt. Fragt nach einer Lampe.“',
            ]),
        },
      small('hanne'),
      {
        t: 'Nur die Schlagzeilen lesen',
        act: () =>
          say([
            S.done.plant
              ? 'Hanne|„Volthafen wieder dunkel!“ – „Bürger erinnern sich an ihre Namen!“ – „Charleston gefährlich für Kniegelenke?“'
              : 'Hanne|„Edda Volt besiegt die Nacht!“ – „Vergesslichkeit in der Stadt: Ärzte ratlos“ – „Charleston gefährlich für Kniegelenke?“',
          ]),
      },
    ].filter(Boolean),
    { poor: 'Das reicht nicht, Schätzchen. Komm wieder, wenn du flüssig bist.' },
  );
}
