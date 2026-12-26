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
import { setTile } from '../render/chunks.js';
import { ask, dlg, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { SPACE_GATE } from '../world/space.js';
import { MT } from '../world/tiles.js';
import { pick } from './house.js';
import { gossip } from './gossip.js';
import { heal, refreshStats, stat } from './progress.js';
import { joinCompanion } from './companions.js';
import { clampCam } from './camera.js';
import { enterWorld, transition, travel } from './flow.js';
import { presentBoss } from './rooms.js';
import { diaryPage } from './diary.js';
import { MEMORIES, isLost, lostCount } from './memory.js';
import { MORRHAN, stage } from './stage.js';
import { mkEnemy } from '../entities/enemies.js';
import { burst } from '../entities/combat.js';
import { RH, RW, TS } from '../core/config.js';
import { GREENHOUSE } from '../world/space.js';

const LINES = {
  ari: [
    'Ari|Ich bin Ari, Astronomin. Von hier oben sieht man die Erde aufgehen. Jeden Morgen. Ich werde es nie leid.',
    'Ari|Siehst du den blauen Punkt da oben? Da unten hast du angefangen. In einem Dorf mit einem Leuchtturm, richtig?',
    'Ari|Das Licht mancher Sterne ist älter als alle Epochen, die du besucht hast. Sterne sind die besten Zeitreisenden.',
  ],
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

/** Ankunft im Gewächshaus: Sola hält Lio für einen Eindringling. */
export function spaceArrive() {
  const f = game.S.flags;
  if (f.sp_arr) return;
  transition(() => {
    enterWorld(game.world, GREENHOUSE.x, GREENHOUSE.y, 0);
    beat(0.7, () =>
      say(
        [
          '|Metall unter den Füßen. Mitten auf dem Platz dreht sich ein blauer Planet aus Licht. Die Erde. Weit weg. Eine Sirene: „Eindringling in Kuppel B.“',
          'Sola|Keine Bewegung! Kommandantin Sola, Mondstation Lumen. Du bist entweder ein Saboteur oder der schlechteste Tourist des Jahrhunderts.',
          '|„Morgen startet euer Reaktor. Dann stirbt hier ein Kind, und daraus wird etwas, das alle Zeiten auffrisst.“',
          'Sola|Der Reaktorstart stimmt. Der Rest klingt nach Raumkoller. Beweise es mir – und lass die Finger von meinem Reaktor.',
        ],
        () => {
          f.sp_arr = f.space_met = 1;
          store();
          say([
            '|Die Wachen lassen dich stehen. Irgendwo hinter der Kuppel, im Atrium, singt jemand.',
          ]);
        },
      ),
    );
  }, 0.8);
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
    '|Ein Mädchen kniet auf dem Boden und legt Mondsteine in eine Reihe. Sieben Stück.',
    '|Sie summt. ♪ ♪ ♪ ♪',
  ];
  const turns = () => {
    game.novaKneel = 0;
    look();
    beat(0.9, () => say(['|Sie steht auf und dreht sich um. Es ist Mira.'], meets));
  };
  const meets = () => {
    if (n) n.face = Math.atan2(game.P.y - n.y * TS, game.P.x - n.x * TS);
    game.shake = 0.15;
    say(['Nova|Hallo. Ich bin Nova. … Warum weinst du?'], () => {
      // Stille: Der Spieler geht weiter, wenn er so weit ist
      setTimeout(() => sceneSong() === '' && playScene(null), 14000);
      choose('sp_nova', 0, {
        t: 'Auf dem Mond legte ein Mädchen Steine in eine Reihe und summte Miras Lied.',
        k: 'Nova hat Miras Gesicht. Mira ist Nova.',
      });
      consequence(
        'sp_nova',
        'Morrhan sucht seit Ewigkeiten nach ihr. In der Nacht am Leuchtturm stand sie vor ihm.',
      );
      store();
      next && next();
    });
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
          'Nova hat Geburtstag am Starttag. Ich habe ihr versprochen, dass sie den Knopf drücken darf.',
          'Der Reaktor ist ein gefangener Stern. Er ist sicher. Ich habe die Werte hundertmal geprüft. Fast hundertmal.',
          'Seltsam. Ich habe das Gefühl, ich kenne dich. Hast du je im Labor gearbeitet?',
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
    'Elias|Hallo! Du bist der Junge aus der Kuppel? Ich bin Elias. Elias Morr. Chefwissenschaftler.',
    '|Du kennst dieses Gesicht. Auf der Klippe von Lumera hat es dich angesehen. Älter. Grau. Morrhan ist ihr Vater.',
    'Elias|Alles in Ordnung? Du bist ganz blass. Nova, mein Stern, gib dem Jungen mal einen Schluck Wasser.',
    'Nova|Papa, der sieht aus wie der Junge aus meinen Träumen. Der mit dem Licht.',
  ]);
}

/** Nova: eine Seite aus Papas Notizbuch. */
function novaPage() {
  say(
    [
      'Nova|Psst. Papa schreibt jeden Abend in ein Buch. Gestern ist eine Seite rausgefallen. Ich hab sie aufgehoben.',
      'Nova|Du darfst sie lesen. Aber nicht verraten, dass ich das Bild gemalt hab. Es ist eine Überraschung.',
    ],
    () => diaryPage(7, () => {}, '|Nova drückt dir ein zerknittertes Blatt in die Hand.'),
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
          'Robbi|PIEP. HALLO, LIO.',
          '|Du hast ihm deinen Namen nicht gesagt.',
          'Robbi|IN MEINEM KERN LÄUFT EIN ALTES PROGRAMM. ES HIESS EINMAL GLITCH. ES SUCHT VERMISSTE. ES HAT DICH GESUCHT. 1000 JAHRE LANG.',
          'Robbi|ES SAGT: DANKE, DASS DU ES NICHT GELÖSCHT HAST. ICH WEISS NICHT, WAS DAS BEDEUTET. ABER ES FÜHLT SICH WARM AN. ERROR: WARM.',
          'Robbi|ICH KOMME MIT DIR. ICH KANN SCHILDE BAUEN UND DINGE REPARIEREN. AUCH HERZEN? … NEIN. NUR MASCHINEN.',
        ]
      : [
          'Robbi|PIEP. ICH HABE DEIN GESPRÄCH MIT DER KOMMANDANTIN AUFGEZEICHNET.',
          'Robbi|WAHRSCHEINLICHKEIT, DASS DU LÜGST: 3 PROZENT. WAHRSCHEINLICHKEIT, DASS DER REAKTOR MORGEN VERSAGT: … DATEI GESPERRT. INTERESSANT.',
          'Robbi|JEMAND HAT DIE MESSWERTE GEGLÄTTET. ICH KOMME MIT DIR. ICH KANN SCHILDE BAUEN UND DINGE REPARIEREN.',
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
            'Beweise, Junge. Keine Geschichten. Sprich mit Dr. Morr, wenn du dich traust. Der Reaktor ist sein Kind. Neben Nova.',
            'Robbi hat übrigens dein Verhör aufgezeichnet. Er benimmt sich seitdem seltsam. Weißt du was darüber?',
          ]),
      ]);
    return convinceSola();
  }
  if (!S.done.reactor)
    return say([
      'Sola|Die Luftschleuse zum Reaktor ist offen. Er ist im Norden. Bring Morrhan zur Strecke, bevor er alles noch einmal geschehen lässt.',
      'Sola|Umbra versteckt sich als Schatten am Boden. Wenn der Ring aufleuchtet, stürzt er herab. Danach ist er verwundbar.',
    ]);
  if (!f.space_end) return epilogue();
  say([
    'Sola|' +
      pick('sola_end', [
        'Die Station läuft wieder rund. Danke, Zeitreisender.',
        'Von hier oben sieht man, dass alle Zeiten zusammengehören. Wie Perlen an einer Kette aus Licht.',
        f.end_best
          ? 'Nova hat heute Geburtstag. Elias hat ihr ein Teleskop geschenkt statt eines Reaktorknopfs. Gute Wahl.'
          : 'Wir haben eine Gedenktafel am Reaktor angebracht. Ohne Namen. Jeder weiß, für wen sie ist.',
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
      `|Du legst Sola ${n} Seiten aus Elias' Tagebuch hin, aus ${n} verschiedenen Zeiten. Seine Handschrift: „Ich habe die Messwerte geglättet.“`,
      ...(f.sp_robbi && f.sven_saved
        ? ['Robbi|PIEP. ORIGINALWERTE WIEDERHERGESTELLT. DER REAKTOR IST INSTABIL. 94 PROZENT.']
        : ['Robbi|PIEP. BESTÄTIGT. DIE MESSWERTE WURDEN VERÄNDERT.']),
      'Sola|… Ich glaube dir. Der Start wird abgesagt.',
      '|Ein Ruck geht durch die Station. Die Lampen flackern violett. „Reaktorstart eingeleitet. Countdown: zehn Minuten.“',
    ],
    () => {
      game.shake = 0.5;
      sfx.boss();
      say(
        [
          '|Auf dem Monitor: ein grauer Mann in schwarzem Mantel an der Luftschleuse. Violette Augen. Er sieht direkt in die Kamera.',
          'Morrhan|Es muss geschehen, Junge. Sonst gibt es mich nicht. Und dann finde ich sie nie wieder.',
          'Sola|Ich öffne dir die Schleuse. Geh. Halt ihn auf.',
        ],
        () => {
          f.sp_sola = 1;
          for (const [x, y] of SPACE_GATE) setTile(game.over, x, y, MT);
          sfx.flame();
          game.shake = 0.5;
          store();
          say([
            '|Im Norden zischt die Luftschleuse und gleitet auf. Dahinter: der Sternenreaktor.',
          ]);
        },
      );
    },
  );
}

// ---------- Finale im Reaktor ----------

/** Nach Umbra: Morrhan selbst. Danach die Wahl des Endes. */
export function morrhanFight(done) {
  const S = game.S;
  const pages = allPages(S);
  const opts = [
    { t: 'Kämpfen', tone: 'hart' },
    { t: '„Hör auf! Du wirfst sie selbst hinein!“', tone: 'ehrlich' },
  ];
  if (pages)
    opts.push({ t: '„Tag 1. Nova hat heute zum ersten Mal den Reaktor gesehen …“', tone: 'mit' });
  transition(() => {
    castFinale('morrhan');
    playScene('dread');
    clampCam(true);
    beat(0.8, () =>
      say(
        [
          '|Umbra zerfällt zu Sternenstaub. Hinter ihm, am Hauptschalter: Morrhan. Er lächelt dich an wie einen alten Freund.',
          'Morrhan|Vom ersten Feuer bis zum letzten Stern. Ich konnte die Flammen nie tragen. Das kann nur das Amulett.',
          '|Er hebt die Hand. Das Amulett reißt sich von deinem Hals los und fliegt zu ihm.',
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
        '|Alle Flammen, die du gerettet hast, lodern in seiner Faust. Im Herzen des Reaktors reißt die Luft auf wie Stoff.',
        'Morrhan|Da ist er. Der Augenblick, in dem ich sie verloren habe. Jetzt greife ich hinein und hole sie heraus.',
        '|Und du begreifst es. Dieser Griff hat sie damals durch die Zeit geworfen. Er rettet sie nicht. Er ist der Unfall.',
      ],
      () =>
        ask('', 'Morrhans Hand liegt auf dem Hebel.', opts, (k) => {
          choose('sp_morrhan_talk', k, {
            t: 'Im Sternenreaktor stand Lio vor Morrhan, dem alten Elias Morr.',
            k: [
              'Du hast gekämpft.',
              'Du hast ihm gesagt, dass er selbst der Unfall ist.',
              'Du hast ihm sein eigenes Tagebuch vorgelesen.',
            ][k],
            tone: ['hart', 'ehrlich', 'mit'][k],
            light: k === 2 ? 2 : 0,
            npc: 'morrhan',
          });
          const lines =
            k === 0
              ? ['Morrhan|So endet es also. Wie jedes Mal.']
              : k === 1
                ? [
                    'Morrhan|Ich habe jede Zeit nach ihr durchsucht. Jede. Glaubst du, ich höre jetzt auf ein Kind?',
                    'Morrhan|Geh mir aus dem Weg, Junge.',
                  ]
                : [
                    '|Du liest. Tag 1. Tag 40. Tag 112. Jede Seite, aus jeder Zeit. Bis Tag 199: „Was soll schon schiefgehen.“',
                    'Morrhan|… Hör auf.',
                    'Morrhan|Ich habe sie verloren. Ich weiß nicht mehr, wie ihre Stimme klingt. Nur noch, wie sie „Papa“ ruft. Im Dunkeln.',
                    'Morrhan|Ich kann nicht aufhören. Ich weiß nicht, wie.',
                  ];
          say(
            [
              ...lines,
              '|Deine Klinge glimmt noch. Sie hat nie dem Amulett gehört. Aldren hat sie dir gegeben.',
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
      'Morrhan|Nein. NEIN. Nicht noch einmal!',
      '|Er reißt ein Medaillon von seinem Hals. Licht strömt heraus, Novas Licht, und hüllt ihn ein.',
      ...(f.shade_free ? [] : ['|Hätte dir nur jemand verraten, wo seine Schwachstelle liegt …']),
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
  game.stageFocus = { x: cx * TS, y: cy * TS, low: (cy + 0.4) * TS };
  if (who === 'riss') game.rift = { x: cx * TS, y: (cy - 2.4) * TS, t: game.tm };
  if (who === 'morrhan') {
    w.npcs.push({ ...MORRHAN, x: cx - 1.8, y: cy - 0.6, guest: 1, pose });
    game.P.x = (cx + 0.4) * TS;
    game.P.y = (cy + 0.4) * TS;
    game.P.dir = 1;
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
        x: cx - 3,
        y: cy - 0.6,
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
        x: cx + 1.8,
        y: cy,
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
    (opts.push({ t: '„Sie war am Strand. Sie hat Muscheln gesammelt.“', tone: 'mit' }),
      keys.push('best'));
  opts.push({ t: 'Umbra für immer versiegeln', tone: 'ehrlich' });
  keys.push('normal');
  if (e.dark) (opts.push({ t: 'Seinen Platz einnehmen', tone: 'hart' }), keys.push('dark'));
  say(
    [
      '|Morrhan liegt am Boden. Das Medaillon ist gesprungen. Über euch dröhnt der Countdown: noch zwei Minuten.',
      '|Im Herzen des Reaktors klafft der Riss. Dahinter: die Leere. Sie wartet. Dein Schwert hilft dir hier nicht mehr. Nur noch die Wahrheit.',
      ...(e.best
        ? [
            '|Und dann hörst du Pytheras Stimme, wie damals im Tempelberg: „… oder nehmen, was nie geschehen durfte.“',
          ]
        : [
            allPages(S)
              ? '|Du willst ihm sagen, wer Mira ist. Aber er hört nur die Leere. Zu viele Kerne hast du zerschlagen.'
              : '|Du willst ihm sagen, wer Mira ist. Aber beweisen kannst du es nicht. In seinem Tagebuch fehlen dir Seiten.',
          ]),
    ],
    () => {
      const pick = (k) => {
        const end = keys[k];
        S.flags.sp_final = 1;
        S.flags['end_' + end] = 1;
        choose('sp_end', k, {
          t: 'Im Sternenreaktor entschied Lio, wie die Geschichte der Leere endet.',
          k: {
            best: 'Du hast Morrhan gesagt, wo seine Tochter war.',
            normal: 'Du hast Umbra versiegelt.',
            dark: 'Du hast Morrhans Platz eingenommen.',
          }[end],
          tone: { best: 'mit', normal: 'ehrlich', dark: 'hart' }[end],
          light: end === 'best' ? 5 : 0,
          shadow: end === 'dark' ? 10 : 0,
        });
        ({ best: endBest, normal: endNormal, dark: endDark })[end](done);
      };
      // Bleibt nur ein Weg, geht Lio ihn: keine Frage mit einem einzigen Knopf
      if (opts.length > 1) ask('', 'Wie endet es?', opts, pick);
      else say(['|Es bleibt nur eins: Der Riss muss zu. Für immer.'], () => pick(0));
    },
  );
}

/** „Was nie geschehen durfte“ (bestes Ende). */
function endBest(done) {
  const f = game.S.flags;
  consequence(
    'sp_end',
    'Der Unfall ist nie geschehen. Nova wird auf dem Mond groß, bei ihrem Vater. Von Mira bleibt, was die Muscheln halten.',
  );
  f.void_gone = 1;
  store();
  say(
    [
      '|Morrhan sagt lange nichts.',
      'Morrhan|… Das Mädchen am Leuchtturm.',
      'Morrhan|Sie hat mich gefragt, wie sie heißt. Und ich habe ihr das Licht genommen. Zuerst ihr.',
    ],
    () => {
      playScene('home');
      castFinale('mira');
      beat(1.5, () =>
        say(
          [
            '|Schritte. Mira steht im Reaktor, grau von Kopf bis Fuß. Sie ist dir gefolgt, durch alle Zeiten. Sie summt. ♪ ♪ – –',
          ],
          () => {
            finaleAct('morrhan', { pose: 'kneel' });
            beat(0.8, () =>
              say(
                [
                  '|Morrhan hebt den Kopf. Er summt die letzten beiden Töne. – – ♪ ♪',
                  'Mira|… Papa?',
                  'Morrhan|Ich habe alle Lichter der Welt gelöscht, um dich zu finden. Dabei hast du die ganze Zeit geleuchtet, mein Stern.',
                ],
                () => {
                  game.flash = 0.6;
                  finaleAct('morrhan', { pose: '' });
                  castFinale('elias');
                  const step = () => finaleAct('morrhan', null);
                  beat(1.5, () =>
                    say(
                      [
                        '|Am Pult greift der junge Elias nach dem Starthebel. Morrhan legt seine Hand auf die eigene, jüngere.',
                        'Morrhan|Lass los. Geh nach Hause. Sie hat dir ein Bild gemalt.',
                      ],
                      () => {
                        step();
                        beat(1.4, () =>
                          say(
                            [
                              '|Dann tritt er in den Riss. Das Letzte, was du von ihm siehst, ist ein Lächeln. Der Riss schließt sich. Der Unfall geschieht nie.',
                            ],
                            () => {
                              game.rift = null;
                              finaleAct('miraF', { alpha: 0.4 });
                              beat(1.6, () =>
                                say(
                                  [
                                    '|Mira hält deine Hand. Sie wird leicht, wie Sand. „Wenn ich nie weg war … war ich dann nie bei dir?“',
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
    'Umbra ist versiegelt. Mira ist in den Riss getreten. Morrhan hat sie erkannt, einen Herzschlag zu spät.',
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
    ? 'Mira|Ich kenne dich nicht. Aber du weinst um mich. Das reicht.'
    : lost
      ? 'Mira|Ich weiß nicht mehr alles. Aber dass du mein Bruder bist, das hab ich mir gemerkt. Ganz fest.'
      : 'Mira|Ich hab nichts vergessen, Lio. Kein bisschen. Darum kann ich gehen.';
  playScene('grief');
  castFinale('mira');
  beat(1.5, () =>
    say(
      [
        '|Der Riss wächst. Ein Siegel braucht ein lebendes Herz, flüstert die Leere. Eines, das freiwillig hineingeht.',
        '|Da steht Mira neben dir, grau, Staub in den Haaren. Sie ist dir gefolgt, durch alle Zeiten.',
        ...(dog
          ? [
              '|Doggo stellt sich vor dich und knurrt den Riss an. Sie legt ihm die Hand auf den Kopf. „Du bleibst bei ihm. Hörst du?“',
            ]
          : []),
        'Mira|Ich bin hier reingefallen. Damals. Ich weiß, wie man die Tür zumacht.',
      ],
      () =>
        say(
          [
            bye,
            f.mira_chain
              ? '|„Sieben Muscheln, sieben Zeiten. Daran finde ich zurück. Versprochen.“ Dann geht sie hinein.'
              : '|Sie summt. ♪ ♪ ♪ ♪ Dann geht sie hinein, bevor du sie festhalten kannst.',
          ],
          () => {
            finaleAct('miraF', null);
            finaleAct('morrhan', { pose: 'kneel' });
            game.flash = 0.6;
            beat(1.6, () =>
              say(
                ['|Im letzten Licht sieht Morrhan ihr Gesicht. Er streckt die Hand aus. „… Nova?“'],
                () => {
                  game.rift = null;
                  beat(1.2, () =>
                    say(
                      [
                        '|Der Riss schließt sich. Morrhan kniet vor einer leeren Wand, das Medaillon ist dunkel. Dann ist auch er still.',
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
  consequence('sp_end', 'Lio hat Morrhans Platz eingenommen. Die Leere hat einen neuen Boten.');
  f.morrhan_dead = 1;
  store();
  say(
    [
      '|Du greifst nach Morrhans gesprungenem Medaillon. Die Splitter der zerschlagenen Kerne in dir singen.',
      'Morrhan|… Ja. So war es bei mir auch. Es tut nicht weh. Nicht mehr.',
      '|Du wirst sie finden. Du musst nur lange genug suchen. Morrhan zerfällt zu Staub, und der Staub fließt in dich hinein.',
    ],
    () => {
      finaleAct('morrhan', null);
      playScene('dread');
      beat(1.5, () =>
        say(
          [
            '|Der Riss schließt sich nicht. Er wartet. Auf dich.',
            '|Deine Augen werden schwarz. Ganz und gar.',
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
      '|Weit draußen, viele Zeiten entfernt, brennt wieder ein Licht auf dem Meer. Der Nebel ist fort.',
    );
  say(
    [
      ...lines,
      `|${b.saved} Schattenträger hast du gerettet, ${b.broken} Kerne zerschlagen. Dein Tagebuch erzählt den Rest.`,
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
        '|Lumera ist bunt. Kein grauer Fleck mehr, nirgends. Das Meer rauscht, als wäre nie etwas gewesen.',
        f.mira_chain
          ? '|Am Strand sitzt ein Mädchen mit sieben Muscheln um den Hals. Sie sieht auf.'
          : '|Der Strand ist leer. Du fragst nach Mira. Niemand kennt den Namen.',
        f.mira_chain
          ? 'Mira|Ich bin Mira. Ich glaube, ich hab auf dich gewartet.'
          : '|Nur du weißt noch vier Töne. ♪ ♪ ♪ ♪',
      ],
      () =>
        closing(end, [
          '|Meister Aldren fehlt. Brick fehlt. Das bleibt.',
          game.S.comp.have.doggo
            ? '|Deine Gefährten sind in ihre Zeiten zurückgekehrt. Nur Doggo nicht. Er liegt auf deinen Füßen und schnarcht.'
            : '|Deine Gefährten sind in ihre Zeiten zurückgekehrt. Manchmal glaubst du, Kessel pfeifen zu hören.',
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
      '|Lumera bekommt seine Farben langsam zurück. Straße um Straße. Ein paar graue Flecken bleiben.';
    if (!back)
      return say(
        [open, '|Am Strand liegt eine halbe Muschelkette. Niemand traut sich, sie wegzuräumen.'],
        () =>
          closing(end, [
            '|Der Zeitstrudel bleibt offen. Irgendwo darin ist ein Platz leer, der einmal neben dir war.',
          ]),
      );
    say(
      [
        open,
        '|Eines Morgens glimmen sieben Muscheln im Zeitstrudel. Und dann stolpert jemand heraus.',
      ],
      () => {
        const n = { id: 'miraE', ...GREY, x: 29.8, y: 68.2, guest: 1 };
        game.world.npcs.push(n);
        burst(n.x * TS, n.y * TS, '#e0c8ff', 40, 70, 1.1, 2.5);
        sfx.secret();
        beat(1.4, () =>
          say(
            [
              '|Mira. Grau und zitternd. Sie hat den Weg an ihrer Kette entlang gefunden.',
              'Mira|… Lio.',
            ],
            () =>
              closing(
                (next) => {
                  game.world.npcs = game.world.npcs.filter((m) => m !== n);
                  end(next);
                },
                ['|Deinen Namen weiß sie wieder. Ihren eigenen noch nicht.'],
              ),
          ),
        );
      },
    );
  });
}

function darkEpilogue() {
  stage({ ...SHORE, night: 0.15, song: 'dread' }, (end) =>
    say(
      ['|Lumera ist grau. Niemand erkennt dich mehr. Die Kinder laufen weg, wenn du kommst.'],
      () =>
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
                '|In einer Nacht, viele Jahre früher, steht ein Fremder mit Kapuze auf der Klippe von Lumera und sieht aufs Meer.',
                '|Er sucht jemanden. Er weiß nicht mehr, wen. Am Strand sammelt ein Mädchen Muscheln.',
                '|Er hebt die Hand.',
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
