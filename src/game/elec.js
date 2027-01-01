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
import { bark } from '../render/barks.js';
import { pick } from './house.js';
import { gossip, news } from './gossip.js';
import { addLife, heal, stat } from './progress.js';
import { ally, joinCompanion } from './companions.js';
import { broHints, theoKnown } from './quests.js';
import { diaryPage } from './diary.js';
import { GUEST_LINES, SLUM_LINES } from './volthafen.js';
import { payPrice, priceHint } from './memory.js';

const LINES = {
  lotte: [
    'Lotte|Ich tanze Charleston! Knie zusammen, Füße auseinander, und dann wackeln, wackeln, wackeln!',
    'Lotte|Ich habe gestern beim Tanzen den Namen meines Partners vergessen. Er meinen auch. Seit die neuen Lampen brennen, passiert das allen.',
    'Lotte|Meine Schuhe haben mehr erlebt als ich. Der linke sogar mehr als der rechte.',
  ],
  kurt: [
    'Kurt|Ich bastle Radios! Mit einem Draht und einem Kristall hört man Musik aus der Luft. Zauberei? Nein, Physik!',
    'Kurt|Der Funkturm da drüben schickt Nachrichten bis ans Meer. Ida sagt, er empfängt auch welche. Von sehr weit her.',
    'Kurt|Aus Eddas Leitungen fliegen Funken. Fass sie lieber nicht an.',
  ],
  jupp: [
    'Jupp|Das nächste Lied heißt … Rosa? Wie heißt das nächste Lied? Ich vergesse in letzter Zeit alles.',
    'Jupp|Früher habe ich jeden hier mit Namen gekannt. Jetzt kenne ich keinen mehr.',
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
  if (n.id.startsWith('gast')) return (bark(n, pick('gast', GUEST_LINES), 2.6), true);
  if (n.id.startsWith('slum')) return (bark(n, pick('slum', SLUM_LINES), 3), true);
  if (LINES[n.id]) return gossip(n.id, LINES[n.id]);
  return false;
}

/** Wie viele Schattenkerne hat Lio bisher zerschlagen? */
const coresBroken = (S = game.S) => bearers(S).broken;

/** Ida am Funkturm: Signale aus der Zukunft. Danach kommt sie mit. */
function talkIda() {
  const f = game.S.flags;
  if (!f.el_arr) return say(['Ida|Psst. Ich höre gerade zu.']);
  if (f.el_ida)
    return say([
      !game.S.cleared['elec:netz:pz']
        ? 'Ida|Der Schaltkreis liegt am Südrand des Armenviertels. Stell dich vor ein Kabelstück und dreh es mit B. Die rote Sicherung darf keinen Strom bekommen.'
        : 'Ida|Der Junge, der aussieht wie du, wartet im Umspannwerk. Geh zu ihm. Ich bin gleich hinter dir.',
    ]);
  riddle('morse', idaMessage);
}

/** Der Funkspruch des dunklen Lio. */
function idaMessage() {
  const f = game.S.flags;
  say(
    [
      '|Erst ruft ein Kind: „Papa? Es ist so dunkel hier.“ Dann summt es ein Lied. ♪ ♪ ♪ ♪',
      '|Das ist Miras Lied! Die Stimme kommt aus der Zukunft.',
      '|Dann hörst du deine eigene Stimme, nur kälter: „Komm um Mitternacht ins Umspannwerk, Lio. Ich weiß, wer Mira ist.“',
      'Ida|Das ist der Junge, der aussieht wie du! Ich komme mit. Und noch etwas: Die neuen Lampen machen krank. Wer lange darunter steht, vergisst erst Namen und dann alles.',
    ],
    () => {
      f.el_ida = 1;
      game.S.items.magnet = true;
      game.S.sel = 'magnet';
      joinCompanion('ida');
      store();
      say([
        'Ida|Im Umspannwerk ist kein Strom, das Tor geht nicht auf. Nimm meinen Magneten und repariere die Leitung im Armenviertel.',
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
          'Ich baue jetzt neue Lampen. Sie brauchen nur Strom und nehmen keinem mehr die Erinnerung.',
          f.el_bro
            ? 'Theo kommt jeden Sonntag zum Essen. Er erinnert sich an fast nichts. Aber er lacht wie damals.'
            : 'Ich will einen Turm bauen, der bis zu den Sternen funkt. Dann findet jeder nach Hause.',
        ]),
    ]);
  if (!S.done.plant && !f.el_asked) {
    f.el_asked = 1;
    store();
    return say([
      'Edda Volt|Weißt du, warum ich die Lampen baue? Mein kleiner Bruder Theo hat sich vor fünfzig Jahren im Dunkeln verlaufen. Er kam nie zurück.',
      'Edda Volt|Vielleicht lebt er noch. Frag doch Frieda im Fernmeldeamt, Max am Kino und Hanne am Kiosk. Die hören alles in dieser Stadt.',
    ]);
  }
  if (!S.done.plant)
    return say([
      'Edda Volt|' +
        pick('edda_hi', [
          'Kein Winkel dieser Stadt ist mehr dunkel. Kein Kind kann sich mehr verlaufen. Ist das nicht wunderbar?',
          'Die Leute vergessen ein paar Namen? Unsinn. Sie sind nur müde vom Feiern.',
          'Theo hatte Angst im Dunkeln. Ich hatte ihm eine Lampe versprochen, die nie ausgeht. Ich war zu spät.',
        ]),
    ]);
  say(['Edda Volt|Die Lichter sind aus. Bitte lass mich einen Moment allein.']);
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
  if (
    !game.world ||
    game.world.id !== 'elec' ||
    !S ||
    !S.flags.el_ida ||
    S.flags.el_shade ||
    !S.cleared['elec:netz:pz']
  ) {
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
  if (f.el_shade_talk) return startFight(['Der dunkle Lio|Noch einmal? Gut. Ich habe Zeit.']);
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
    say(['|Mitternacht im Umspannwerk. Jemand wartet auf dich.'], () => {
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
    ['|Er hat deine Jacke, deine Haare, dein Gesicht. Nur seine Augen sind ganz schwarz.'],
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
      'Der dunkle Lio|Ich bin du. Ich komme aus einer Zukunft, in der alles schiefgegangen ist.',
      'Der dunkle Lio|Ich habe die Fabriken zerstört, um dich aufzuhalten. Wenn du so weitermachst, wirst du wie ich. Das lasse ich nicht zu.',
    ],
    () =>
      ask(
        '',
        'Der dunkle Lio will mit dir kämpfen. Was tust du?',
        [
          { t: 'Sofort angreifen', tone: 'hart' },
          { t: 'Ihn fragen, was passiert ist', tone: 'still' },
          { t: 'Ihn um Hilfe bitten', tone: 'mit' },
        ],
        (k) => {
          f.el_shade_talk = 1;
          choose('el_shade_talk', k, {
            t: 'Im Umspannwerk von Volthafen trafst du dich selbst: einen Lio mit schwarzen Augen, aus einer schlimmen Zukunft.',
            k: [
              'Du hast sofort angegriffen.',
              'Du hast ihn gefragt, was ihm passiert ist.',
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
              ? ['Der dunkle Lio|Natürlich. Genau das habe ich damals auch getan.']
              : k === 1
                ? [
                    'Der dunkle Lio|Jeder schwarze Stein, den du zerschlägst, lässt einen Splitter in dir. Die Splitter machen dich stark. Aber auch kalt. Ich habe alle Steine zerschlagen.',
                    'Der dunkle Lio|Am Ende hatte ich Morrhan besiegt. Aber ich wollte nur noch stärker werden. Da habe ich Morrhans Platz eingenommen und selbst die Feuer gelöscht.',
                    'Der dunkle Lio|Das passiert auch dir. Außer ich halte dich hier auf.',
                  ]
                : [
                    'Der dunkle Lio|Hilfe? … Darum hat mich noch nie jemand gebeten.',
                    'Der dunkle Lio|Ich habe jeden schwarzen Stein zerschlagen. Davon bin ich stark geworden, und kalt. Am Ende habe ich selbst die Feuer gelöscht.',
                    'Der dunkle Lio|Ich kann dir nur helfen, indem ich dich aufhalte. Verzeih mir.',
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
      { t: 'Ihn töten: Du wirst viel stärker, aber auch dunkler', tone: 'hart' },
      { t: 'Ihn gehen lassen: Er verrät dir etwas über Morrhan', tone: 'still' },
    ];
    if (hug) opts.push({ t: 'Ihn umarmen: Die Splitter der Steine verlassen dich', tone: 'mit' });
    say(
      [
        '|Der dunkle Lio liegt besiegt am Boden.',
        'Der dunkle Lio|Frag Mira nach dem Stern, von dem sie träumt. Ich habe sie nie gefragt. Erst am Ende habe ich verstanden, wer sie ist. Da war es zu spät.',
        'Der dunkle Lio|Und jetzt töte mich und nimm meine Kraft. Ich hätte es auch getan.',
        ...(hug
          ? []
          : [
              '|Du hast schon schwarze Steine zerschlagen. Ihre Splitter stecken in dir. Du spürst, wie sie zu ihm wollen.',
            ]),
      ],
      () =>
        ask('', 'Was machst du mit dem dunklen Lio?', opts, (k) => {
          f.el_shade = 1;
          choose('el_shade', k, {
            t: 'Der dunkle Lio war du selbst, aus einer schlimmen Zukunft. Er lag besiegt im Umspannwerk.',
            k: ['Du hast ihn getötet.', 'Du hast ihn gehen lassen.', 'Du hast ihn umarmt.'][k],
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
              'Seine Kraft ist jetzt deine (+25 Leben). Du bist dem dunklen Lio ähnlicher geworden.',
            );
            lines = [
              '|Du schlägst zu. Er zerfällt zu schwarzem Staub, und der Staub fließt in dich hinein.',
              '|Du fühlst dich stärker als je zuvor. Und dir ist sehr kalt.',
              '|Dein Leben steigt dauerhaft um 25.',
            ];
          } else if (k === 1) {
            delete shade.pose;
            shade.dir = 2;
            f.shade_free = f.morrhan_weak = 1;
            consequence(
              'el_shade',
              'Er hat dir Morrhans Schwachstelle verraten: sein Medaillon. Der letzte Kampf gegen Morrhan wird dadurch kürzer.',
            );
            lines = [
              'Der dunkle Lio|Du lässt mich gehen? … Dann hör zu. Morrhan trägt ein Medaillon mit dem Licht seiner Tochter. Das ist seine Schwachstelle. Triff es, wenn du gegen ihn kämpfst.',
              '|Der dunkle Lio verschwindet zwischen den Funken.',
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
              'Der dunkle Lio hat sich aufgelöst und alle Splitter der schwarzen Steine mitgenommen. So wie er kannst du nicht mehr werden.',
            );
            lines = [
              '|Du kniest dich hin und umarmst ihn. Er ist eiskalt und zittert.',
              'Der dunkle Lio|… Das hat noch nie jemand getan.',
              '|Er löst sich in deinen Armen auf. Mit ihm verschwinden alle Splitter der schwarzen Steine aus dir.',
              '|So wie er kannst du jetzt nicht mehr werden.',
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
                  'Ida|Lio, alles gut? Ich habe die Schranke im Norden geöffnet. Dahinter steht das Kraftwerk.',
                  'Ida|Dort brennt das große Feuer dieser Zeit. Edda betreibt damit ihre Lampen, und die nehmen den Leuten die Erinnerung. Wir müssen sie abschalten.',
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
  const opts = [{ t: 'Stein zerschlagen: Edda stirbt, du wirst stärker', tone: 'hart' }];
  if (ida) opts.push({ t: 'Edda das Kind aus dem Funk hören lassen', tone: 'mit' });
  bossStage([{ id: 'nora', x: 1, core: 1 }, ...(ida ? [{ id: 'ida', x: -3 }] : [])], (act) => {
    say(
      [
        '|Der Dynamo steht still. Am Schaltpult steht Edda Volt.',
        '|In ihrer Brust steckt ein schwarzer Stein von Morrhan. Er saugt durch ihre Lampen die Erinnerungen der Stadt ein.',
        'Edda Volt|Mein Bruder Theo ging im Dunkeln verloren. Morrhan hat mir Lampen versprochen, die nie ausgehen. So geht kein Kind mehr verloren!',
        'Edda Volt|Die Leute vergessen dafür ein paar Dinge. Na und? Das ist es wert.',
      ],
      () =>
        askIf(
          'Der schwarze Stein lässt Eddas Lampen die Erinnerungen fressen. Was tust du?' +
            (ida ? priceHint('edda') : ''),
          opts,
          (k) => {
            f.el_edda = 1;
            choose('el_edda', k, {
              t: 'Edda Volts Bruder ging im Dunkeln verloren. Mit Morrhans schwarzem Stein baute sie Lampen, die nie ausgehen, aber den Menschen die Erinnerung nehmen.',
              k:
                k === 0
                  ? 'Du hast den schwarzen Stein zerschlagen.'
                  : 'Du hast sie das Kind aus dem Funk hören lassen.',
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
                'Edda hat ihre Lampen selbst abgeschaltet. Später baut sie einen Funkturm.',
              );
            }
            store();
            act('nora', { core: 0, ...(k === 0 && { pose: 'lie', y: 0.2, alpha: 0.6 }) });
            say(
              k === 0
                ? [
                    '|Du zerschlägst den Stein. Edda sinkt gegen das Pult. Sie stirbt.',
                    '|Draußen geht ein Licht nach dem anderen aus.',
                    'Edda Volt|Theo … es ist so dunkel …',
                  ]
                : [
                    '|Ida schaltet ihr Funkgerät ein. Ein Kind ruft: „Papa, bist du da? Es ist so dunkel hier.“',
                    'Ida|Das ist ein Kind aus der Zukunft. Es ist verloren, weil Morrhan überall die Feuer löscht. Und du hilfst ihm dabei, Edda.',
                    'Ida|Deine Lampen machen es hell. Aber wer alles vergisst, findet auch im Hellen nicht nach Hause.',
                    '|Edda hört lange zu. Dann legt sie die Hand auf den Hauptschalter.',
                    'Edda Volt|Theo hatte genau so eine Stimme. … Du hast recht.',
                    '|Sie schaltet die Lampen aus, und der Stein zerfällt. Draußen wird es dunkel. Aber die Menschen erinnern sich wieder.',
                    ...(f.el_bro
                      ? [
                          '|„Edda“, sagst du, „dein Bruder lebt. Er wohnt im Armenviertel am Park.“ Edda fängt an zu weinen.',
                        ]
                      : []),
                  ],
              () => {
                const page = () =>
                  diaryPage(
                    5,
                    done,
                    '|Im Schaltpult steckt ein gefaltetes Blatt. Noch eine Seite aus dem alten Tagebuch.',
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
    'Kurt|Die Lampen sind aus, und alle erinnern sich wieder! Die Leute sitzen draußen und erzählen sich Geschichten.',
    ...(f.edda_saved
      ? [
          'Kurt|Edda hat sich bei allen entschuldigt. Jetzt zeichnet sie einen Turm, so hoch wie der Himmel.',
          ...(f.el_bro ? ['Kurt|Und ihr Bruder Theo sitzt neben ihr und hält ihre Hand.'] : []),
        ]
      : [
          'Kurt|Aber Edda Volt ist tot. Ohne sie gibt es keinen Strom. Es wird ein langer, dunkler Winter.',
          ...(f.el_bro
            ? [
                'Kurt|Ihr Bruder Theo war bei der Beerdigung. Er hat sie nach fünfzig Jahren gefunden. Zu spät.',
              ]
            : []),
        ]),
    'Kurt|Hier sind 140 Funken und ein Lichtsplitter für dich.',
    'Ida|Ich komme mit dir, Lio. Ich will wissen, wer das Kind ist, das da nach seinem Papa ruft.',
    '|Kapitel 5 ist geschafft. Das nächste große Feuer wartet in einer modernen Großstadt. Geh durch den Wirbel.',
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
      '|Alle drei sagen dasselbe: Eddas Bruder Theo lebt! Er wohnt im Armenviertel am Westrand des Stadtparks.',
    );
  } else lines.push(`|Hinweise auf Eddas Bruder: ${n} von 3.`);
  store();
  say(lines);
}

function hintMax() {
  hintDone('el_h2', [
    'Max|Eddas Bruder? In einem alten Film habe ich einen Jungen gesehen, den Gaukler im Wald gefunden haben. Er wusste seinen Namen nicht mehr.',
    'Max|Die Gaukler wohnen heute hier im Armenviertel.',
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
  if (f.edda_dead)
    consequence(
      'el_edda',
      'Edda ist tot. Theo hat zu spät erfahren, dass sie seine Schwester war.',
    );
  store();
  say([
    '|Ein grauhaariger Mann sitzt vor einer Hütte und schleift Scheren.',
    'Theo|Ich weiß nicht, woher ich komme. Gaukler haben mich als Kind im Wald gefunden. Auf meinem Hemd stand „Theo“.',
    '|„Du bist Theo Volt“, sagst du. „Deine Schwester heißt Edda. Sie sucht dich seit fünfzig Jahren.“',
    'Theo|Edda … Ja! Sie hat mir eine Lampe versprochen, weil ich Angst im Dunkeln hatte.',
    ...(f.edda_dead
      ? ['Theo|Ist das die Frau, die im Kraftwerk gestorben ist? … Dann komme ich zu spät.']
      : ['Theo|Sag ihr, dass ich keine Angst mehr im Dunkeln habe. Und dass ich sie sehen will.']),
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
    'Frieda|Geschafft! Hier, 30 Funken. Und ich verrate dir etwas. Eigentlich darf ich nicht mithören.',
    'Frieda|Jeden Abend ruft ein alter Mann aus dem Armenviertel bei Edda Volt an. Er sagt nichts und legt wieder auf. Ich glaube, er kennt sie.',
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
              'Hanne|Theo Volt? Ich hebe alle Zeitungen auf, Schätzchen. Warte …',
              'Hanne|Hier, eine alte Anzeige: „Scherenschleifer Theo, Armenviertel. Weiß nicht, woher er kommt. Sucht jemanden, der ihm eine Lampe versprochen hat.“',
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
