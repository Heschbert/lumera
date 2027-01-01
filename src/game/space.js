/**
 * Kapitel 7 „Die Sternenflamme“ auf der Mondstation Lumen, bevor der Unfall
 * passiert: Nova lebt, Elias Morr ist ein freundlicher Vater, und der alte
 * Morrhan ist schon da. Lio überzeugt Sola mit Elias' Tagebuchseiten, Robbi
 * kommt mit, Morrhan sabotiert den Start. Im Reaktor: erst Umbra, dann
 * Morrhan, dann eines der drei Enden und der Epilog in Lumera.
 */
import { playScene, sceneSong, sfx } from '../audio/audio.js';
import { beat, fadeActor, glide } from './beat.js';
import { store } from '../core/save.js';
import { PAGES, allPages, bearers, choose, consequence, endings, price } from './choices.js';
import { game } from '../core/state.js';
import { riddle } from './riddles.js';
import { ask, dlg, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { pick } from './house.js';
import { bridgeScene, crewTalk } from './lumen.js';
import { gossip } from './gossip.js';
import { heal, refreshStats, stat } from './progress.js';
import { joinCompanion } from './companions.js';
import { clampCam } from './camera.js';
import { transition, travel } from './flow.js';
import { presentBoss } from './rooms.js';
import { diaryPage } from './diary.js';
import { MEMORIES, isLost, lostCount } from './memory.js';
import { MORRHAN, stage } from './stage.js';
import { mkEnemy } from '../entities/enemies.js';
import { burst } from '../entities/combat.js';
import { RH, RW, TS } from '../core/config.js';

const LINES = {
  robbi: [
    'Robbi|PIEP. ICH BIN ROBBI, SERVICEROBOTER. MEINE AUFGABE: STAUB WISCHEN. AUF DEM MOND. PIEP. ES IST VIEL STAUB.',
    'Robbi|ANALYSE: DEIN SCHWERT IST NICHT DIGITAL. FASZINIEREND. DARF ICH ES SCANNEN? … DANKE. ES IST SPITZ.',
    'Robbi|SEIT DER SCHATTENSTERN DA IST, FLACKERN MEINE LAMPEN. ICH NENNE ES: ANGST.EXE.',
  ],
  flora: [
    'Flora|Willkommen im Gewächshaus! Bäume auf dem Mond – wer hätte das gedacht. Sie machen unsere Luft.',
    'Flora|Die Samen hier stammen aus allen Zeiten. Eine Eiche aus dem Mittelalter, Gräser aus der Steinzeit. Alles hat überlebt.',
    'Flora|Pflanzen wachsen hier krumm, weil die Schwerkraft so klein ist. Ich finde, sie tanzen.',
  ],
  nova: [
    'Nova|Ich bin Nova! Ich bin auf dem Mond geboren. Ich kann zwei Meter hoch springen! Du nur einen, oder?',
    'Nova|Auf der Erde soll es Regen geben. Wasser, das einfach vom Himmel fällt! Das glaube ich erst, wenn ich es sehe.',
    'Nova|Wenn ich groß bin, fliege ich zu den Sternen. Bis ganz ans Ende. Und dann schreibe ich eine Postkarte.',
  ],
  brick: [
    'Brick|Ich … stehe auf dem Mond. Mit Sonnenbrille. Das ist das Coolste, was je ein Mensch getan hat.',
    'Brick|Hier gibt es kein Handynetz. Nur Sternennetz. Ich habe trotzdem fünf Balken. Sternbalken.',
    'Brick|Weißt du was? Ich glaube, ich bleibe noch ein bisschen. Zu Hause ist es nett, aber hier ist es … weit.',
    'Brick|Acht Zeiten, ein Held, null Pausen. Wir zwei sind ein gutes Team, Kleiner.',
  ],
};

/** Gespräche der Zukunft. Liefert true, wenn hier geantwortet wurde. */
export function talkSpace(n) {
  if (n.id.startsWith('lum')) return crewTalk(n);
  if (n.id === 'sola') return (talkSola(), true);
  if (n.id === 'elias') return (talkElias(), true);
  if (n.id === 'robbi' && !game.S.flags.sp_robbi) return (talkRobbi(), true);
  if (n.id === 'nova' && game.S.flags.sp_elias && !game.S.flags.page_7) return (novaPage(), true);
  if (n.id === 'juri') return (talkJuri(), true);
  if (n.id === 'zed') return (talkZed(), true);
  if (n.id === 'nova' && !game.S.flags.space_star) return (talkNova(), true);
  if (LINES[n.id]) return gossip(n.id, LINES[n.id]);
  return false;
}

/** Lio nähert sich dem Atrium: Das singende Mädchen hat Miras Gesicht (Story S3). */
export function novaTick() {
  const S = game.S,
    w = game.world;
  if (!w || w.id !== 'space' || dlg || game.state !== 'play' || game.fadeDir) return;
  if (!S.flags.sp_arr || S.flags.sp_nova || S.flags.sp_elias) return;
  const n = w.npcs.find((m) => m.id === 'nova');
  if (n && Math.hypot(n.x * TS - game.P.x, n.y * TS - game.P.y) < 4.2 * TS) novaMeet(n);
}

function novaMeet(n, next) {
  const S = game.S;
  S.flags.sp_nova = 1;
  store();
  playScene('');
  const look = () => n && (game.camFocus = { x: n.x * TS, y: n.y * TS });
  look();
  game.novaKneel = 1;
  const kneels = [
    '|Ein Mädchen kniet auf dem Boden und legt Mondsteine in eine Reihe. Sieben Stück, wie Miras Muscheln.',
    '|Sie summt Miras Lied. ♪ ♪ ♪ ♪',
  ];
  const turns = () => {
    game.novaKneel = 0;
    look();
    beat(0.9, () => say(['|Sie dreht sich um. Es ist Mira! Aber sie erkennt dich nicht.'], meets));
  };
  const meets = () => {
    if (n) n.face = Math.atan2(game.P.y - n.y * TS, game.P.x - n.x * TS);
    game.shake = 0.15;
    say(
      [
        'Nova|Hallo, ich bin Nova. Ich wohne hier mit meinem Papa. … Warum weinst du?',
        '|Nova! So heißt Morrhans Tochter. Mira ist Nova! Aldren hat sie vor zwei Jahren am Strand gefunden, und sie wusste nichts mehr. Jetzt weißt du, woher sie kam.',
      ],
      () => {
        // Stille: Der Spieler geht weiter, wenn er so weit ist
        setTimeout(() => sceneSong() === '' && playScene(null), 14000);
        choose('sp_nova', 0, {
          t: 'Auf dem Mond trafst du ein Mädchen, das aussieht wie Mira und ihr Lied summt: Nova.',
          k: 'Mira ist Nova, Morrhans Tochter.',
        });
        consequence(
          'sp_nova',
          'Morrhan sucht seine Tochter in allen Zeiten. In der Nacht am Leuchtturm stand sie vor ihm, und er hat sie nicht erkannt.',
        );
        store();
        next && next();
      },
    );
  };
  say(kneels, turns);
}

/** Elias Morr: Morrhans Gesicht, nur jünger und ohne Schatten. */
function talkElias() {
  const S = game.S,
    f = S.flags;
  if (!f.sp_arr)
    return say(['Elias|Entschuldigung, ich habe gerade keine Zeit. Der Start ist morgen.']);
  if (f.sp_elias)
    return say([
      'Elias|' +
        pick('elias_hi', [
          'Nova hat morgen Geburtstag. Ich habe ihr versprochen, dass sie den Reaktor anschalten darf.',
          'Der Reaktor ist sicher. Ich habe die Werte hundertmal geprüft. Na ja, fast.',
          'Seltsam. Ich habe das Gefühl, ich kenne dich. Hast du mal bei mir im Labor gearbeitet?',
        ]),
    ]);
  if (!f.sp_nova)
    return novaMeet(
      game.world.npcs.find((m) => m.id === 'nova'),
      talkElias,
    );
  f.sp_elias = 1;
  store();
  say([
    'Elias|Hallo! Ich bin Elias Morr, Novas Vater. Ich habe den Reaktor gebaut. Morgen schalten wir ihn an.',
    '|Du kennst dieses Gesicht. Das ist Morrhan! Nur viel jünger und freundlich. Der Unfall ist noch nicht passiert.',
    'Elias|Alles in Ordnung? Du bist ganz blass. Nova, mein Stern, gib dem Jungen mal einen Schluck Wasser.',
    '|„Mein Stern“, so nennt er sie. Das hat der dunkle Lio gemeint. Und morgen wird der Reaktor Nova durch die Zeit schleudern. Du musst den Start verhindern!',
  ]);
}

/** Nova: eine Seite aus Papas Notizbuch. */
function novaPage() {
  say(
    [
      'Nova|Psst. Papa schreibt jeden Abend in sein Tagebuch. Gestern ist eine Seite rausgefallen. Ich hab sie aufgehoben.',
      'Nova|Du darfst sie lesen. Aber sag Papa nichts!',
    ],
    () =>
      diaryPage(
        7,
        () => {},
        '|Nova gibt dir ein zerknittertes Blatt. Es ist dieselbe Schrift wie auf den alten Seiten, die du gefunden hast.',
      ),
  );
}

/** Robbi wird Lios Verbündeter – mit Glitchs Persönlichkeit, wenn Sven lebt. */
function talkRobbi() {
  const f = game.S.flags;
  if (!f.sp_arr) return gossip('robbi', LINES.robbi);
  riddle('memory', robbiJoins);
}

/** Robbi erinnert sich und kommt mit. */
function robbiJoins() {
  const f = game.S.flags;
  const glitch = !!f.sven_saved;
  say(
    glitch
      ? [
          'Robbi|PIEP. HALLO, LIO. ICH KENNE DICH.',
          '|Du hast ihm deinen Namen nicht gesagt.',
          'Robbi|IN MIR LÄUFT EIN ALTES PROGRAMM. ES HIESS EINMAL GLITCH. DU HAST ES NICHT GELÖSCHT. ES SAGT DANKE.',
          'Robbi|ES HAT DIE MESSWERTE DES REAKTORS GEPRÜFT: JEMAND HAT SIE GEFÄLSCHT. DER REAKTOR WIRD MORGEN EXPLODIEREN.',
          'Robbi|ICH KOMME MIT DIR. WIR MÜSSEN ES KOMMANDANTIN SOLA SAGEN.',
        ]
      : [
          'Robbi|PIEP. ICH HABE DEIN GESPRÄCH MIT DER KOMMANDANTIN AUFGEZEICHNET. SIE GLAUBT DIR NICHT. ICH SCHON.',
          'Robbi|ICH HABE DIE MESSWERTE DES REAKTORS GEPRÜFT: JEMAND HAT SIE GEFÄLSCHT. DER REAKTOR WIRD MORGEN EXPLODIEREN.',
          'Robbi|ICH KOMME MIT DIR. WIR MÜSSEN ES DER KOMMANDANTIN SAGEN.',
        ],
    () => {
      f.sp_robbi = 1;
      joinCompanion('robbi');
      store();
    },
  );
}

/** Wie viele Tagebuchseiten hat Lio? */
const pageCount = (S) => PAGES.filter((_, i) => S.flags['page_' + (i + 1)]).length;

function talkSola() {
  const S = game.S,
    f = S.flags;
  if (!f.sp_arr) return say(['Sola|Ruhe auf der Station, bitte. Morgen ist ein großer Tag.']);
  if (!f.sp_sola) {
    if (!f.sp_elias || !f.sp_robbi)
      return say([
        'Sola|' +
          pick('sola_wait', [
            'Ich glaube dir erst, wenn ich einen Beweis sehe. Sprich mit Dr. Morr, er hat den Reaktor gebaut.',
            'Robbi hat dein Verhör aufgezeichnet. Seitdem benimmt er sich seltsam. Rede mal mit ihm.',
          ]),
      ]);
    return convinceSola();
  }
  if (!S.done.reactor)
    return say([
      'Sola|Die Schleuse zum Reaktor im Norden ist offen. Halt Morrhan auf, bevor der Reaktor startet!',
      'Sola|Vor ihm wartet Umbra, ein Wesen aus der Leere. Es versteckt sich als Schatten am Boden. Wenn der Ring aufleuchtet, stürzt es herab. Dann kannst du es treffen.',
    ]);
  if (!f.space_end) return epilogue();
  say([
    'Sola|' +
      pick('sola_end', [
        'Die Station ist wieder sicher. Danke, Lio.',
        'Von hier oben sieht man erst, wie klein die Erde ist. Und dass alle Zeiten zusammengehören.',
        f.end_best
          ? 'Nova hat heute Geburtstag. Elias hat ihr ein Teleskop geschenkt. Der Reaktor bleibt aus.'
          : 'Am Reaktor hängt jetzt eine Gedenktafel für deine Schwester.',
      ]),
  ]);
}

/** Lio zeigt Sola die Tagebuchseiten. Dann sabotiert Morrhan den Start. */
function convinceSola() {
  const S = game.S,
    f = S.flags;
  const n = pageCount(S);
  say(
    [
      `|Du gibst Sola ${n === 1 ? 'eine Seite aus Elias’ Tagebuch' : `${n} Seiten aus Elias’ Tagebuch`}. Dort steht in seiner Schrift: „Ich habe die Messwerte geglättet.“`,
      ...(f.sp_robbi && f.sven_saved
        ? ['Robbi|PIEP. ECHTE MESSWERTE: DER REAKTOR EXPLODIERT MIT 94 PROZENT WAHRSCHEINLICHKEIT.']
        : ['Robbi|PIEP. BESTÄTIGT. DIE MESSWERTE WURDEN GEFÄLSCHT.']),
      'Sola|Du hattest recht. Ich sage den Start ab!',
      '|Plötzlich flackern alle Lampen violett. „Reaktorstart eingeleitet. Noch zehn Minuten.“ Jemand hat den Reaktor gestartet!',
      'Sola|Auf die Brücke. Sofort!',
    ],
    () => {
      game.shake = 0.5;
      sfx.boss();
      bridgeScene();
    },
  );
}

// ---------- Finale im Reaktor ----------

/** Nach Umbra: Morrhan selbst. Danach die Wahl des Endes. */
export function morrhanFight(done) {
  const S = game.S;
  const pages = allPages(S);
  const opts = [
    { t: 'Gegen ihn kämpfen', tone: 'hart' },
    { t: '„Hör auf! Du selbst machst den Unfall!“', tone: 'ehrlich' },
  ];
  if (pages) opts.push({ t: 'Ihm aus seinem Tagebuch über Nova vorlesen', tone: 'mit' });
  transition(() => {
    castFinale('morrhan');
    playScene('dread');
    clampCam(true);
    beat(0.8, () =>
      say(
        [
          '|Umbra ist besiegt. Am Hauptschalter steht Morrhan. Er lächelt.',
          'Morrhan|Mit der Kraft der großen Feuer kann ich ein Loch in die Zeit reißen und Nova zurückholen. Aber nur dein Amulett kann die Feuer tragen. Deshalb habe ich dich alle sammeln lassen.',
          '|Er hebt die Hand. Dein Amulett reißt ab und fliegt zu ihm.',
          game.S.flags.sea_lost
            ? 'Morrhan|Danke, Junge. Du hast mir alles gebracht. Sogar den letzten Funken der Sturmlaterne.'
            : 'Morrhan|Danke, Junge. Du hast mir alles gebracht.',
        ],
        () => trapSprung(done, opts),
      ),
    );
  }, 1);
}

/** Die Flammenfalle schnappt zu (Story S3): Mit allen Flammen reißt Morrhan den Augenblick des Unfalls auf. */
function trapSprung(done, opts) {
  const S = game.S;
  game.flash = 1;
  game.shake = 0.8;
  sfx.boss();
  S.flags.amu_taken = 1;
  castFinale('riss');
  beat(1.3, () =>
    say(
      [
        '|Die Kraft aller Feuer brennt in Morrhans Hand. Mitten im Reaktor reißt ein Loch in der Zeit auf.',
        'Morrhan|Da ist er, der Moment, in dem ich Nova verloren habe. Jetzt greife ich hinein und hole sie heraus!',
        '|Jetzt verstehst du es. Genau dieser Griff schleudert Nova durch die Zeit. Morrhan rettet sie nicht. Er macht den Unfall selbst!',
      ],
      () =>
        ask('', 'Morrhan greift nach dem Hebel. Was tust du?', opts, (k) => {
          choose('sp_morrhan_talk', k, {
            t: 'Im Reaktor stand Lio vor Morrhan. Morrhan ist Elias Morr, viele Jahre später.',
            k: [
              'Du hast gekämpft.',
              'Du hast ihm gesagt, dass er den Unfall selbst macht.',
              'Du hast ihm sein eigenes Tagebuch vorgelesen.',
            ][k],
            tone: ['hart', 'ehrlich', 'mit'][k],
            light: k === 2 ? 2 : 0,
            npc: 'morrhan',
          });
          const lines =
            k === 0
              ? ['Morrhan|Du hältst mich nicht auf, Junge.']
              : k === 1
                ? [
                    'Morrhan|Du lügst! Ich habe alle Zeiten nach ihr durchsucht. Ich höre jetzt nicht auf.',
                    'Morrhan|Geh mir aus dem Weg, Junge.',
                  ]
                : [
                    '|Du liest ihm alle Seiten vor. Wie Nova unter dem Pult schläft. Wie sie ihm ein Bild malt. Wie er die Messwerte fälscht.',
                    'Morrhan|Hör auf!',
                    'Morrhan|Ich weiß nicht mehr, wie Novas Stimme klingt. Ich höre nur noch, wie sie im Dunkeln „Papa“ ruft.',
                    'Morrhan|Ich kann nicht aufhören. Ich muss sie finden.',
                  ];
          say(
            [
              ...lines,
              '|Das Amulett ist weg. Aber deine Klinge leuchtet noch. Die hat dir Aldren gegeben.',
            ],
            () => {
              // Er geht an seinen Platz, dann beginnt der Kampf
              const n = game.world?.npcs?.find((m) => m.guest && m.id === 'morrhan');
              if (n) glide(n, game.room.x * RW + 7.5, game.room.y * RH + 3.5, 0.9);
              beat(1, () => startMorrhan(done));
            },
          );
        }),
    ),
  );
}

/** Kampf gegen Morrhan: zwei Phasen, mit seiner Schwachstelle nur eine. */
function startMorrhan(done) {
  const S = game.S;
  const rx = game.room.x * RW * TS,
    ry = game.room.y * RH * TS;
  const rift = game.rift;
  clearFinale();
  game.rift = rift; // der Riss bleibt während des Kampfs offen
  const e = mkEnemy('morrhan', rx + 7.5 * TS, ry + 3.5 * TS);
  e.hp = e.max = Math.round(e.max * 3);
  e.dmg = 2 + Math.floor(S.lv / 12);
  e.st = 'walk';
  game.ents = [e];
  game.shots = [];
  game.boss = e;
  game.mor = { e, phase: S.flags.morrhan_weak ? 2 : 1, done };
  burst(e.x, e.y, '#8a4ac8', 30, 120);
  game.shake = 0.5;
  presentBoss(e);
}

/** Jedes Bild: Phasen und Sieg im Kampf gegen Morrhan. */
export function morrhanTick() {
  const m = game.mor;
  if (!m) return;
  if (game.state === 'dead' || !game.world || game.world.id !== 'reactor') {
    game.mor = null;
    game.rift = null;
    game.S.flags.amu_taken = 0;
    if (game.boss && game.boss.t === 'morrhan') game.boss = null;
    return;
  }
  const e = m.e;
  if (e.hp > 0) return;
  if (m.phase === 1) {
    m.phase = 2;
    const f = game.S.flags;
    const n = mkEnemy('morrhan', e.x, e.y);
    n.hp = n.max = Math.round(e.max * 0.8);
    n.dmg = e.dmg + 1;
    n.sp = e.sp * 1.2;
    n.st = 'walk';
    game.ents = [n];
    game.boss = n;
    m.e = n;
    burst(n.x, n.y, '#2a1a3a', 40, 160);
    game.shake = 0.6;
    say([
      'Morrhan|Nein! Ich verliere sie nicht noch einmal!',
      '|Er öffnet das Medaillon an seinem Hals. Darin ist Novas Licht. Es hüllt ihn ein und macht ihn stark.',
      ...(f.shade_free ? [] : ['|Das Medaillon schützt ihn. Du musst ihn noch einmal besiegen.']),
    ]);
    return;
  }
  game.mor = null;
  game.boss = null;
  game.ents = [];
  game.shots = [];
  playScene('grief');
  // Der Kampf klingt aus, dann erst die Szene
  beat(0.9, () =>
    transition(() => {
      castFinale('riss');
      castFinale('morrhan', 'lie');
      clampCam(true);
      beat(0.8, () =>
        endingChoice(() => {
          clearFinale();
          m.done();
        }),
      );
    }, 1),
  );
}

/** Figuren und Riss im Finale sichtbar machen (Story S3): Morrhan am Boden, später Mira neben Lio. */
function castFinale(who, pose) {
  const w = game.world,
    r = game.room;
  if (!r || !w) return;
  const cx = r.x * RW + RW / 2,
    cy = r.y * RH + RH / 2;
  w.npcs ||= [];
  // Reaktorherz und Hauptschalter (render/lairs.js) bleiben im Bild
  game.stageFocus = {
    x: cx * TS,
    y: cy * TS,
    low: (cy - 0.7) * TS,
    head: (r.y * RH - 1.05) * TS,
    zoom: 1,
  };
  if (who === 'riss') game.rift = { x: cx * TS, y: (cy - 2.4) * TS, t: game.tm };
  if (who === 'morrhan') {
    w.npcs.push({ ...MORRHAN, x: cx - 1.8, y: cy - 1.2, guest: 1, pose });
    game.P.x = (cx + 1.5) * TS;
    game.P.y = (cy - 0.8) * TS;
    game.P.dir = 2;
  }
  // Wer dazukommt, tritt sichtbar auf: aus dem Dunkel, ein paar Schritte
  const enter = (n, from) => {
    w.npcs.push({ ...n, x: from, alpha: 0.01 });
    const m = w.npcs.at(-1);
    fadeActor(m, 1, 0.8);
    glide(m, n.x, n.y, 1.3);
  };
  if (who === 'elias')
    enter(
      {
        id: 'elias',
        name: 'Elias',
        col: '#e8ecf4',
        hair: '#6a5a4a',
        x: cx - 3.4,
        y: cy - 1.1,
        guest: 1,
      },
      cx - 5,
    );
  if (who === 'mira')
    enter(
      {
        id: 'miraF',
        name: 'Mira',
        col: '#8c8c92',
        hair: '#b4b4b8',
        kid: 1,
        x: cx + 2.7,
        y: cy - 0.9,
        guest: 1,
      },
      cx + 4.6,
    );
}

/** Figur des Finales ändern (`o`) oder verschwinden lassen (`null`). */
function finaleAct(id, o) {
  const n = game.world?.npcs?.find((m) => m.guest && m.id === id);
  if (!n) return;
  if (o) {
    const { alpha, ...rest } = o;
    Object.assign(n, rest);
    if (alpha !== undefined) fadeActor(n, alpha, 1.4);
    return;
  }
  burst(n.x * TS, n.y * TS, '#e0c8ff', 36, 70, 1.1, 2.5, -20);
  fadeActor(n, 0, 1.2);
}

/** Bühne des Finales abräumen. */
function clearFinale() {
  game.stageFocus = null;
  game.rift = null;
  if (game.world?.npcs) game.world.npcs = game.world.npcs.filter((n) => !n.guest);
}

/** Die drei Enden. Angeboten wird, was Lios Reise möglich gemacht hat. */
function endingChoice(done) {
  const S = game.S;
  const e = endings(S);
  const opts = [],
    keys = [];
  if (e.best)
    (opts.push({ t: 'Ihm sagen: Mira ist deine Tochter Nova', tone: 'mit' }), keys.push('best'));
  opts.push({ t: 'Das Loch für immer verschließen', tone: 'ehrlich' });
  keys.push('normal');
  if (e.dark)
    (opts.push({ t: 'Morrhans Platz einnehmen und selbst nach Mira suchen', tone: 'hart' }),
      keys.push('dark'));
  say(
    [
      '|Morrhan ist besiegt. Aber der Reaktor läuft noch. In zwei Minuten passiert der Unfall.',
      '|Mitten im Reaktor klafft das Loch in der Zeit. Dahinter ist die Leere, das Nichts, das alles verschluckt. Es muss zu.',
      ...(e.best
        ? [
            '|Du denkst an die Worte des Orakels: „Sorg dafür, dass Morrhans Tochter nie stirbt.“ Morrhan weiß immer noch nicht, wo sie ist. Du weißt es.',
          ]
        : [
            allPages(S)
              ? '|Du willst ihm sagen, dass Mira seine Tochter ist. Aber er glaubt dir nicht. Du hast zu viele Menschen mit den schwarzen Steinen getötet.'
              : '|Du willst ihm sagen, dass Mira seine Tochter ist. Aber er glaubt dir nicht. Dir fehlen Seiten aus seinem Tagebuch, um es zu beweisen.',
          ]),
    ],
    () => {
      const pick = (k) => {
        const end = keys[k];
        S.flags.sp_final = 1;
        S.flags['end_' + end] = 1;
        choose('sp_end', k, {
          t: 'Im Reaktor entschied Lio, wie die Geschichte endet.',
          k: {
            best: 'Du hast Morrhan gesagt, dass Mira seine Tochter ist.',
            normal: 'Du hast das Loch in der Zeit verschlossen.',
            dark: 'Du hast Morrhans Platz eingenommen.',
          }[end],
          tone: { best: 'mit', normal: 'ehrlich', dark: 'hart' }[end],
          light: end === 'best' ? 5 : 0,
          shadow: end === 'dark' ? 10 : 0,
        });
        ({ best: endBest, normal: endNormal, dark: endDark })[end](done);
      };
      // Bleibt nur ein Weg, geht Lio ihn: keine Frage mit einem einzigen Knopf
      if (opts.length > 1) ask('', 'Der Unfall passiert gleich. Was tust du?', opts, pick);
      else say(['|Es gibt nur noch einen Weg: Das Loch muss zu. Für immer.'], () => pick(0));
    },
  );
}

/** „Was nie geschehen durfte“ (bestes Ende). */
function endBest(done) {
  const f = game.S.flags;
  consequence(
    'sp_end',
    'Der Unfall ist nie geschehen. Nova wird auf dem Mond groß, bei ihrem Vater. Aber dann kam sie auch nie als Mira nach Lumera.',
  );
  f.void_gone = 1;
  store();
  say(
    [
      '|„Deine Tochter lebt“, sagst du. „Wir haben sie am Strand von Lumera gefunden. Wir nennen sie Mira.“',
      'Morrhan|Das Mädchen am Leuchtturm …',
      'Morrhan|Sie stand vor mir. Und ich habe ihr die Erinnerung genommen. Meiner eigenen Tochter.',
    ],
    () => {
      playScene('home');
      castFinale('mira');
      beat(1.5, () =>
        say(
          [
            '|Schritte. Mira kommt in den Reaktor, ganz grau. Sie ist dir durch den Wirbel gefolgt. Sie summt den Anfang ihres Liedes. ♪ ♪',
          ],
          () => {
            finaleAct('morrhan', { pose: 'kneel' });
            beat(0.8, () =>
              say(
                [
                  '|Morrhan hebt den Kopf. Er summt das Lied zu Ende. ♪ ♪ Er hat es ihr früher jeden Abend vorgesungen.',
                  'Mira|… Papa?',
                  'Morrhan|Nova! Ich habe alle Feuer gelöscht, um dich zu finden. Und du warst die ganze Zeit da, mein Stern.',
                ],
                () => {
                  game.flash = 0.6;
                  finaleAct('morrhan', { pose: '' });
                  castFinale('elias');
                  const step = () => finaleAct('morrhan', null);
                  beat(1.5, () =>
                    say(
                      [
                        '|Durch das Loch sieht man den Tag des Unfalls. Der junge Elias greift nach dem Starthebel. Morrhan hält seine Hand fest.',
                        'Morrhan|Lass los. Schalt ihn nicht ein. Geh nach Hause zu Nova, sie hat dir ein Bild gemalt.',
                      ],
                      () => {
                        step();
                        beat(1.4, () =>
                          say(
                            [
                              '|Der junge Elias lässt los. Der Unfall passiert nie. Morrhan lächelt, dann verschwindet er mit dem Loch in der Zeit.',
                            ],
                            () => {
                              game.rift = null;
                              finaleAct('miraF', { alpha: 0.4 });
                              beat(1.6, () =>
                                say(
                                  [
                                    '|Mira hält deine Hand. Sie wird durchsichtig. „Ohne den Unfall bin ich nie nach Lumera gekommen“, sagt sie. „War ich dann nie deine Schwester?“',
                                  ],
                                  done,
                                ),
                              );
                            },
                          ),
                        );
                      },
                    ),
                  );
                },
              ),
            );
          },
        ),
      );
    },
  );
}

/** „Das Opfer“ (normales Ende): ein lebendes Herz versiegelt Umbra. */
function endNormal(done) {
  const S = game.S,
    f = S.flags;
  // Doggo stirbt nie: das Opfer bringt immer Mira (Nutzerentscheidung)
  const dog = S.comp.have.doggo;
  f.mira_gone = 1;
  f.morrhan_dead = 1;
  consequence(
    'sp_end',
    'Das Loch in der Zeit ist zu. Mira hat es von innen geschlossen. Morrhan hat seine Tochter erst erkannt, als es zu spät war.',
  );
  store();
  const lost = lostCount(S);
  // weiß sie nicht mehr, dass sie einen Bruder hat, geht sie für einen Fremden
  const stranger =
    lost >= 5 ||
    isLost(
      MEMORIES.find((m) => m.id === 'edda'),
      S,
    );
  const bye = stranger
    ? 'Mira|Ich kenne dich nicht mehr. Aber du weinst um mich. Dann warst du bestimmt jemand Gutes.'
    : lost
      ? 'Mira|Ich weiß nicht mehr alles. Aber dass du mein Bruder bist, das weiß ich.'
      : 'Mira|Ich weiß wieder alles, Lio. Jeden Tag mit dir. Darum kann ich das jetzt.';
  playScene('grief');
  castFinale('mira');
  beat(1.5, () =>
    say(
      [
        '|Das Loch wächst. Es geht nur von innen zu. Jemand muss freiwillig hineingehen.',
        '|Da steht Mira neben dir, grau, Staub in den Haaren. Sie ist dir durch den Wirbel gefolgt.',
        ...(dog
          ? [
              '|Doggo stellt sich vor das Loch und knurrt. Mira streichelt ihm über den Kopf. „Du bleibst bei Lio. Hörst du?“',
            ]
          : []),
        'Mira|Ich bin da schon mal reingefallen, als ich klein war. Ich mache es zu. Dann seid ihr alle sicher.',
      ],
      () =>
        say(
          [
            bye,
            f.mira_chain
              ? '|„Ich habe meine sieben Muscheln. Damit finde ich zurück. Versprochen.“ Dann geht sie hinein.'
              : '|Sie summt ihr Lied. ♪ ♪ ♪ ♪ Dann geht sie hinein, bevor du sie festhalten kannst.',
          ],
          () => {
            finaleAct('miraF', null);
            finaleAct('morrhan', { pose: 'kneel' });
            game.flash = 0.6;
            beat(1.6, () =>
              say(
                [
                  '|Im letzten Moment sieht Morrhan ihr Gesicht. Er streckt die Hand aus. „… Nova?“',
                ],
                () => {
                  game.rift = null;
                  beat(1.2, () =>
                    say(
                      [
                        '|Das Loch schließt sich. Morrhan hat seine Tochter gefunden und gleich wieder verloren. Er zerfällt zu Staub.',
                      ],
                      done,
                    ),
                  );
                },
              ),
            );
          },
        ),
    ),
  );
}

/** „Der neue Bote“ (dunkles Ende). */
function endDark(done) {
  const f = game.S.flags;
  consequence('sp_end', 'Lio hat Morrhans Platz eingenommen. Jetzt löscht er die Feuer.');
  f.morrhan_dead = 1;
  store();
  say(
    [
      '|Du nimmst Morrhans Medaillon. Mit seiner Kraft willst du Mira heilen, egal was es kostet.',
      'Morrhan|Ja. So hat es bei mir auch angefangen.',
      '|Morrhan zerfällt zu Staub, und der Staub fließt in dich hinein. Alle Splitter der schwarzen Steine in dir werden wach.',
    ],
    () => {
      finaleAct('morrhan', null);
      playScene('dread');
      beat(1.5, () =>
        say(
          [
            '|Das Loch in der Zeit bleibt offen. Es wartet auf dich.',
            '|Deine Augen werden ganz schwarz. Du bist jetzt der dunkle Lio.',
          ],
          done,
        ),
      );
    },
  );
}

/**
 * Epilog (Review 3): Gleich nach der Entscheidung trägt der Strudel Lio nach Lumera, und jede Zeile zeigt, wovon sie
 * spricht: Strand, Mira, Klippe. Alte Spielstände, die noch zu Sola müssen, kommen über sie hierher.
 */
export function epilogue() {
  const S = game.S,
    f = S.flags;
  f.space_end = 1;
  f.vortexSeen = 1;
  S.sparks = Math.min(9999, S.sparks + 180);
  S.shards += 1;
  // Miras sieben Muscheln: Wer in den Riss ging, findet an der Kette entlang zurück
  if (f.mira_gone && f.mira_chain) f.mira_back = 1;
  refreshStats(S);
  S.hp = S.max;
  game.epilog = 1;
  clearFinale();
  store();
  // ohne Umweg: Der Strudel öffnet sich gleich am Strand
  travel('over', f.end_dark ? darkEpilogue : f.end_best ? bestEpilogue : normalEpilogue);
}

const MIRA = { name: 'Mira', col: '#c8566a', hair: '#8a4a22', kid: 1 };
const GREY = { ...MIRA, col: '#8c8c92', hair: '#b4b4b8' };
/** Platz am Strand: Lio und, wer dort auf ihn wartet. */
const SHORE = { x: 32, y: 68.2, dir: 2, stay: 1 };

/** Letzte Seiten für alle Enden. */
function closing(end, lines = []) {
  const S = game.S,
    b = bearers(S);
  if (S.flags.sea_lost && !S.flags.end_dark)
    lines.push(
      '|In der Zeit der Seefahrt brennt auch die Sturmlaterne wieder. Der graue Nebel ist fort.',
    );
  say(
    [
      ...lines,
      `|${b.saved} von denen, die Morrhan einen schwarzen Stein gab, hast du gerettet. ${b.broken} Steine hast du zerschlagen. Im Tagebuch steht, was daraus wurde.`,
      '|Ende. Danke fürs Spielen. Du kannst weiterspielen und alle Zeiten besuchen.',
    ],
    () =>
      end(() => {
        game.epilog = 0;
        game.heroHide = 0;
        store();
      }),
  );
}

function bestEpilogue() {
  const f = game.S.flags;
  const cast = f.mira_chain ? [{ id: 'miraE', ...MIRA, x: 29.8, y: 68.2, pose: 'kneel' }] : [];
  stage({ ...SHORE, song: 'home', cast }, (end) =>
    say(
      [
        '|Du bist wieder zu Hause. Lumera ist bunt, und alle erinnern sich wieder.',
        f.mira_chain
          ? '|Am Strand sitzt ein Mädchen mit sieben Muscheln um den Hals. Die Kette hat sie festgehalten. Es ist Mira!'
          : '|Aber der Strand ist leer. Du fragst nach Mira. Niemand kennt den Namen. Für alle anderen hat es sie hier nie gegeben.',
        f.mira_chain
          ? 'Mira|Ich bin Mira. Und du bist Lio. Ich hab auf dich gewartet.'
          : '|Nur du erinnerst dich an sie. Und an ihr Lied. ♪ ♪ ♪ ♪',
      ],
      () =>
        closing(end, [
          '|Meister Aldren und Brick sind tot. Das bleibt so.',
          game.S.comp.have.doggo
            ? '|Deine Freunde sind in ihre Zeiten zurückgekehrt. Nur Doggo ist geblieben. Er liegt auf deinen Füßen und schnarcht.'
            : '|Deine Freunde sind in ihre Zeiten zurückgekehrt.',
        ]),
    ),
  );
}

function normalEpilogue() {
  const f = game.S.flags;
  const back = !!f.mira_back;
  // Ohne volle Kette liegt am Strand nur, was von ihr übrig ist
  const cast = f.mira_gone && !back ? [{ id: 'chain', prop: 'chain', x: 30, y: 68.2 }] : [];
  stage({ ...SHORE, dusk: 1, night: 0.2, song: 'grief', cast }, (end) => {
    const open =
      '|Du bist wieder zu Hause. Lumera wird wieder bunt, und die Menschen erinnern sich. Aber Mira ist nicht da.';
    if (!back)
      return say(
        [open, '|Am Strand liegt eine halbe Muschelkette. Niemand traut sich, sie wegzuräumen.'],
        () =>
          closing(end, [
            '|Der Wirbel am Strand bleibt offen. Jeden Abend gehst du hin und wartest auf sie.',
          ]),
      );
    say(
      [open, '|Eines Morgens leuchten sieben Muscheln im Wirbel. Und dann stolpert jemand heraus.'],
      () => {
        const n = { id: 'miraE', ...GREY, x: 29.8, y: 68.2, guest: 1 };
        game.world.npcs.push(n);
        burst(n.x * TS, n.y * TS, '#e0c8ff', 40, 70, 1.1, 2.5);
        sfx.secret();
        beat(1.4, () =>
          say(
            [
              '|Es ist Mira! Grau und zitternd. Ihre Muschelkette hat ihr den Weg zurück gezeigt.',
              'Mira|… Lio.',
            ],
            () =>
              closing(
                (next) => {
                  game.world.npcs = game.world.npcs.filter((m) => m !== n);
                  end(next);
                },
                ['|Deinen Namen weiß sie wieder. Der Rest kommt auch noch.'],
              ),
          ),
        );
      },
    );
  });
}

function darkEpilogue() {
  stage({ ...SHORE, night: 0.15, song: 'dread' }, (end) =>
    say(['|Lumera ist grau. Niemand erkennt dich. Die Kinder laufen weg, wenn du kommst.'], () =>
      end(() => {
        // Die Klippe in einer früheren Nacht: Der Fremde mit Kapuze ist jetzt Lio
        game.heroHide = 1;
        const cast = [
          { ...MORRHAN, name: '', x: 30.5, y: 60.5 },
          { id: 'miraE', ...MIRA, x: 32.5, y: 63.2, pose: 'kneel' },
        ];
        stage({ x: 32.5, y: 63.2, night: 0.6, song: 'dread', cast }, (end2) =>
          say(
            [
              '|Viele Jahre früher, in einer Nacht: Ein Fremder mit Kapuze steht auf der Klippe von Lumera. Das bist du.',
              '|Du suchst jemanden, aber du weißt nicht mehr, wen. Am Strand sammelt ein Mädchen Muscheln.',
              '|Du hebst die Hand, um das Feuer im Leuchtturm zu löschen.',
            ],
            () => closing(end2),
          ),
        );
      }, true),
    ),
  );
}

/** Juri: übergibt die Fernsteuerung des Landers. */
function talkJuri() {
  const f = game.S.flags;
  if (f.space_land)
    return say([
      'Juri|' +
        pick('juri_end', [
          'Butterweiche Landung! Ich erzähle allen, dass ich es war. Nur Spaß.',
          'Der Lander ist vollgetankt. Falls du je zum Mars willst – sag Bescheid.',
          'Mein Uropa hat Dampfloks gefahren. Ich fliege Raumschiffe. Geschwindigkeit liegt bei uns in der Familie.',
        ]),
    ]);
  if (!f.sp_arr) return say(['Juri|Hey! Pilot Juri. Ich warte auf den Versorgungslander.']);
  f.sp_juri = 1;
  ask(
    'Juri',
    'Der Lander kommt runter, aber der Autopilot ist tot! Ich habe hier die Fernsteuerung. Halt den Schub, um zu bremsen – und lande sanft. Übernimmst du?',
    ['Steuer übernehmen', 'Später'],
    (k) => {
      if (k === 0) openMinigame('lander', landDone);
    },
  );
}

/** Lander sicher gelandet: die Luftschleuse zum Reaktor öffnet sich. */
function landDone() {
  const S = game.S;
  S.flags.space_land = 1;
  S.sparks = Math.min(9999, S.sparks + 60);
  sfx.flame();
  game.shake = 0.2;
  store();
  say([
    '|Der Lander setzt auf. Juri reißt die Arme hoch. In der Ladung: Vorräte für einen ganzen Monat. Und 60 Funken Finderlohn für dich.',
    'Juri|Wahnsinn! Du hast Hände wie ein Weltraumprofi. Wo hast du fliegen gelernt? … Auf einem Drachen? Na klar.',
  ]);
}

/** Zed: Versorgungsladen der Station. */
function talkZed() {
  const S = game.S,
    opts = [],
    acts = [];
  const buy = (c, fn) => () => {
    if (S.sparks < price(c))
      return say(['Zed|Nicht genug Funken. Auf dem Mond gibt es leider keinen Kredit.']);
    S.sparks -= price(c);
    fn();
    sfx.pick();
    store();
    say([
      pick('zed_thx', [
        'Zed|Danke! Vakuumverpackt und frisch – naja, frisch für Mondverhältnisse.',
        'Zed|Gute Wahl. Komm gut durch die Schleuse!',
      ]),
    ]);
  };
  opts.push('Astronautennahrung (heilt viel) – 5');
  acts.push(buy(5, () => heal(0.35)));
  if (S.items.bombs) {
    opts.push('5 Plasmaladungen – 15');
    acts.push(buy(15, () => (S.bombs = Math.min(stat.maxBombs(), S.bombs + 5))));
  }
  if (S.items.bow) {
    opts.push('10 Lichtpfeile – 15');
    acts.push(buy(15, () => (S.arrows = Math.min(stat.maxArrows(), S.arrows + 10))));
  }
  opts.push('Plaudern');
  acts.push(() => gossip('zed'));
  opts.push('Nur umschauen');
  acts.push(() =>
    say([
      'Zed|Schau ruhig. Das Eis am Stiel ist gefriergetrocknet. Schmeckt wie Pappe mit Erdbeer.',
    ]),
  );
  ask(
    'Zed',
    pick('zed_hi', [
      `Versorgungsdepot Lumen! Du hast ${S.sparks} Funken. Was brauchst du?`,
      `Hallo, Reisender! ${S.sparks} Funken – damit kommst du hier oben weit.`,
    ]),
    opts,
    (k) => acts[k](),
  );
}

/** Nova: schenkt einmal ihre Sternschnuppen-Sammlung (Funken). */
function talkNova() {
  const S = game.S;
  ask(
    'Nova',
    'Du bist der aus den Geschichten! Willst du meinen Mondstein sehen? Der funkelt, wenn man ihn schüttelt!',
    ['Zeig mal!', 'Später'],
    (k) => {
      if (k) return say(['Nova|Okay … aber nicht vergessen! Der funkelt wirklich!']);
      S.flags.space_star = 1;
      S.sparks = Math.min(9999, S.sparks + 20);
      game.flash = 0.4;
      sfx.secret();
      store();
      say([
        'Nova|Schau! Schüttel, schüttel … Glitzer! Huch, da sind ein paar Funken rausgefallen.',
        'Nova|Behalt sie! 20 Funken. Ich habe noch einen ganzen Krater voller Mondsteine.',
      ]);
    },
  );
}
