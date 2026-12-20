/**
 * Kapitel 7 „Die Sternenflamme“ auf der Mondstation Lumen, bevor der Unfall
 * passiert: Nova lebt, Elias Morr ist ein freundlicher Vater, und der alte
 * Morrhan ist schon da. Lio überzeugt Sola mit Elias' Tagebuchseiten, Robbi
 * kommt mit, Morrhan sabotiert den Start. Im Reaktor: erst Umbra, dann
 * Morrhan, dann eines der drei Enden und der Epilog in Lumera.
 */
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { PAGES, allPages, bearers, choose, consequence, endings, price } from './choices.js';
import { game } from '../core/state.js';
import { setTile } from '../render/chunks.js';
import { ask, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { SPACE_GATE } from '../world/space.js';
import { MT } from '../world/tiles.js';
import { pick } from './house.js';
import { heal, stat } from './progress.js';
import { COMPANIONS, joinCompanion, leaveCompanion } from './companions.js';
import { enterWorld, transition, travel } from './flow.js';
import { presentBoss } from './rooms.js';
import { diaryPage } from './stoneage.js';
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
  if (LINES[n.id]) return (say([pick('sp_' + n.id, LINES[n.id])]), true);
  return false;
}

/** Ankunft im Gewächshaus: Sola hält Lio für einen Eindringling. */
export function spaceArrive() {
  const f = game.S.flags;
  if (f.sp_arr) return;
  transition(() => {
    enterWorld(game.world, GREENHOUSE.x, GREENHOUSE.y, 0);
    say(
      [
        '|Erde unter den Füßen. Echte Erde. Über dir eine Glaskuppel, dahinter schwarzer Himmel und ein blauer Planet.',
        '|Eine Sirene. „Eindringling in Kuppel B. Eindringling in Kuppel B.“',
        'Sola|Keine Bewegung! Hände so, dass ich sie sehe.',
        'Sola|Kommandantin Sola, Mondstation Lumen. Und du bist entweder ein Saboteur oder der schlechteste Tourist des Jahrhunderts.',
        '|„Ich komme aus der Vergangenheit. Morgen startet euer Reaktor. Und dann stirbt hier ein Kind, und daraus wird etwas, das alle Zeiten auffrisst.“',
        'Sola|… Morgen startet der Reaktor, das stimmt. Das weiß jeder auf der Station. Der Rest klingt nach Raumkoller.',
        'Sola|Beweise es mir. Bis dahin bleibst du auf der Station. Und lass die Finger von meinem Reaktor.',
      ],
      () => {
        f.sp_arr = f.space_met = 1;
        store();
        say([
          '|Im Atrium spielt ein Mädchen mit einem Mondstein. Daneben steht ein Mann mit Laborkittel und müden, freundlichen Augen.',
        ]);
      },
    );
  });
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
  f.sp_elias = 1;
  store();
  say([
    'Elias|Hallo! Du bist der Junge aus der Kuppel? Die ganze Station redet über dich. Ich bin Elias. Elias Morr. Chefwissenschaftler.',
    '|Du kennst dieses Gesicht. Die Nase, die Stirn, die Art, wie er den Kopf schief legt.',
    '|In der Nacht der Leere, auf den Klippen von Lumera, hat dich dieses Gesicht angesehen. Älter. Grau. Mit violetten Augen.',
    '|Morrhan.',
    'Elias|Alles in Ordnung? Du bist ganz blass. Nova, gib dem Jungen mal einen Schluck Wasser.',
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
  const S = game.S,
    f = S.flags;
  if (!f.sp_arr) return say([pick('sp_robbi', LINES.robbi)]);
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
      `|Du legst Sola die Seiten aus Elias' Tagebuch auf den Tisch. ${n} Stück, aus ${n} verschiedenen Zeiten.`,
      'Sola|Das ist Dr. Morrs Handschrift. Auf Papier, das tausend Jahre alt ist. Und hier: „Ich habe die Messwerte geglättet.“',
      ...(f.sp_robbi && f.sven_saved
        ? [
            'Robbi|PIEP. ICH HABE DIE ORIGINALWERTE WIEDERHERGESTELLT. DER REAKTOR IST INSTABIL. 94 PROZENT.',
          ]
        : ['Robbi|PIEP. BESTÄTIGT. DIE MESSWERTE WURDEN VERÄNDERT.']),
      'Sola|… Gut. Ich glaube dir. Der Start wird abgesagt. Ich spreche sofort mit Elias.',
      '|In diesem Moment geht ein Ruck durch die Station. Die Lampen flackern violett.',
      'Durchsage|Reaktorstart eingeleitet. Reaktorstart eingeleitet. Countdown: zehn Minuten.',
      'Sola|Was? Wer hat das …',
      '|Auf dem Monitor: ein Mann in schwarzem Mantel an der Luftschleuse. Grau, gebeugt, mit violetten Augen. Er sieht direkt in die Kamera.',
      'Morrhan|Es muss geschehen, Junge. Sonst gibt es mich nicht. Und wenn es mich nicht gibt, finde ich sie nie wieder.',
      'Sola|Ich öffne dir die Schleuse. Geh. Halt ihn auf.',
    ],
    () => {
      f.sp_sola = 1;
      for (const [x, y] of SPACE_GATE) setTile(game.over, x, y, MT);
      sfx.flame();
      game.shake = 0.5;
      store();
      say(['|Im Norden zischt die Luftschleuse und gleitet auf. Dahinter: der Sternenreaktor.']);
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
    { t: 'Ihm sagen, dass Nova noch lebt', tone: 'ehrlich' },
  ];
  if (pages)
    opts.push({ t: '„Tag 1. Nova hat heute zum ersten Mal den Reaktor gesehen …“', tone: 'mit' });
  say(
    [
      '|Umbra zerfällt zu Sternenstaub. Hinter ihm, am Hauptschalter: Morrhan.',
      'Morrhan|Du hast meinen Schatten besiegt. Gut. Dann tue ich es selbst. Der Reaktor muss kippen. Nova muss sterben. Sonst gibt es mich nicht.',
      'Morrhan|Und ohne mich gibt es niemanden, der nach ihr sucht.',
    ],
    () =>
      ask('', 'Morrhans Hand liegt auf dem Hebel.', opts, (k) => {
        choose('sp_morrhan_talk', k, {
          t: 'Im Sternenreaktor stand Lio vor Morrhan, dem alten Elias Morr.',
          k: [
            'Du hast gekämpft.',
            'Du hast ihm gesagt, dass Nova lebt.',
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
                  'Morrhan|Ich weiß, dass sie lebt. Heute. Morgen nicht mehr. Ich habe es tausendmal gesehen.',
                  'Morrhan|Geh mir aus dem Weg, Junge.',
                ]
              : [
                  '|Du liest. Tag 1. Tag 40. Tag 112. Jede Seite, aus jeder Zeit. Bis Tag 199: „Was soll schon schiefgehen.“',
                  'Morrhan|… Hör auf.',
                  'Morrhan|Ich habe sie verloren. Ich weiß nicht mehr, wie ihre Stimme klingt. Nur noch, wie sie „Papa“ ruft. Im Dunkeln.',
                  'Morrhan|Ich kann nicht aufhören. Ich weiß nicht, wie.',
                ];
        say(lines, () => startMorrhan(done));
      }),
  );
}

/** Kampf gegen Morrhan: zwei Phasen, mit seiner Schwachstelle nur eine. */
function startMorrhan(done) {
  const S = game.S;
  const rx = game.room.x * RW * TS,
    ry = game.room.y * RH * TS;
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
  endingChoice(m.done);
}

/** Die drei Enden. Angeboten wird, was Lios Reise möglich gemacht hat. */
function endingChoice(done) {
  const S = game.S;
  const e = endings(S);
  const opts = [],
    keys = [];
  if (e.best) (opts.push({ t: 'Ihm Nova zeigen', tone: 'mit' }), keys.push('best'));
  opts.push({ t: 'Umbra für immer versiegeln', tone: 'ehrlich' });
  keys.push('normal');
  if (e.dark) (opts.push({ t: 'Seinen Platz einnehmen', tone: 'hart' }), keys.push('dark'));
  say(
    [
      '|Morrhan liegt am Boden. Das Medaillon ist gesprungen. Über euch dröhnt der Countdown: noch zwei Minuten.',
      '|Im Herzen des Reaktors klafft ein Riss. Dahinter: die Leere. Sie wartet.',
      ...(e.best
        ? [
            '|Und dann hörst du Pytheras Stimme, wie damals im Tempelberg: „Der Junge mit dem Licht zeigt dem Vater das Kind. Und der Vater wählt das Licht.“',
          ]
        : []),
    ],
    () =>
      ask('', 'Wie endet es?', opts, (k) => {
        const end = keys[k];
        S.flags.sp_final = 1;
        S.flags['end_' + end] = 1;
        choose('sp_end', k, {
          t: 'Im Sternenreaktor entschied Lio, wie die Geschichte der Leere endet.',
          k: {
            best: 'Du hast Morrhan seine Tochter gezeigt.',
            normal: 'Du hast Umbra versiegelt.',
            dark: 'Du hast Morrhans Platz eingenommen.',
          }[end],
          tone: { best: 'mit', normal: 'ehrlich', dark: 'hart' }[end],
          light: end === 'best' ? 5 : 0,
          shadow: end === 'dark' ? 10 : 0,
        });
        ({ best: endBest, normal: endNormal, dark: endDark })[end](done);
      }),
  );
}

/** „Was nie geschehen durfte“ (bestes Ende). */
function endBest(done) {
  const f = game.S.flags;
  consequence(
    'sp_end',
    'Der Unfall ist nie geschehen. Die Leere wurde nie geboren. Der Zeitstrudel hat sich geschlossen.',
  );
  f.void_gone = 1;
  store();
  say(
    [
      '|Schritte. Robbi rollt herein, und auf seinem Rücken sitzt ein Mädchen im Nachthemd. Nova.',
      'Nova|Papa? … Nein. Du bist nicht Papa. Du siehst nur so aus. Nur ganz traurig.',
      '|Morrhan starrt sie an. Lange. Dann streckt er die Hand aus und berührt ihre Wange.',
      'Morrhan|Deine Stimme. Ich hatte vergessen, wie sie klingt, wenn sie nicht ruft.',
      '|Er steht auf. Am Pult, auf der anderen Seite des Raums, rennt der junge Elias herein und greift nach dem Starthebel.',
      'Morrhan|Elias. Lass los.',
      '|Der junge Elias erstarrt. Er sieht sich selbst in die Augen. Alt. Zerbrochen.',
      'Morrhan|Du hast die Werte geglättet. Ich weiß es. Ich war du. Nimm deine Tochter und geh nach Hause.',
      '|Dann tritt Morrhan in den Riss. Das letzte, was du von ihm siehst, ist ein Lächeln.',
      '|Der Riss schließt sich. Der Countdown verstummt. Die Leere hat es nie gegeben.',
    ],
    done,
  );
}

/** „Das Opfer“ (normales Ende): ein lebendes Herz versiegelt Umbra. */
function endNormal(done) {
  const S = game.S,
    f = S.flags;
  const h = S.comp.heart && S.comp.have[S.comp.heart] ? S.comp.heart : '';
  const name = h ? COMPANIONS[h].name : 'Mira';
  if (h) {
    f['sacrifice_' + h] = 1;
    leaveCompanion(h);
  } else f.mira_gone = 1;
  f.morrhan_dead = 1;
  consequence(
    'sp_end',
    `Umbra ist versiegelt. ${name} ist in den Reaktor getreten und nicht zurückgekehrt. Morrhan ist tot, Nova lebt ohne Vater.`,
  );
  store();
  say(
    [
      '|Der Riss wächst. Ein Siegel braucht ein lebendes Herz, flüstert die Leere. Eines, das freiwillig hineingeht.',
      ...(h
        ? [
            '|Doggo stellt sich vor dich. Er knurrt die Leere an, wie er jeden Feind angeknurrt hat, seit der Falle in der Steinzeit.',
            '|Dann dreht er sich um, leckt dir einmal über die Hand und wedelt. Nur kurz.',
            `|Bevor du ihn packen kannst, springt ${name} in den Riss. Licht flammt auf, so hell, dass du die Augen schließen musst.`,
          ]
        : [
            '|Ein graues Mädchen steht plötzlich neben dir. Staub rieselt von ihren Haaren. Mira. Sie ist dir gefolgt, durch alle Zeiten.',
            'Mira|Ich weiß nicht mehr, wie ich heiße. Aber ich weiß, dass du mein Bruder bist. Das reicht.',
            ...(f.mira_chain
              ? [
                  '|Sie fasst an die Muschelkette an ihrem Hals.',
                  'Mira|Ich hab meine Kette. Sieben Muscheln, sieben Zeiten. Daran finde ich zurück. Versprochen.',
                ]
              : []),
            '|Bevor du sie festhalten kannst, geht sie in den Riss.',
          ]),
      '|Als du sie wieder öffnest, ist der Riss geschlossen. Morrhan liegt still am Boden. Das gesprungene Medaillon in seiner Hand.',
      '|Draußen auf dem Gang weint ein Kind. Nova. Sie weiß nicht, warum.',
    ],
    done,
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
      '|Morrhan zerfällt zu Staub. Der Staub fließt in dich hinein.',
      '|Der Riss schließt sich nicht. Er wartet. Auf dich.',
      '|Deine Augen werden schwarz. Ganz und gar.',
    ],
    done,
  );
}

/** Zurück bei Sola: Epilog in Lumera, je nach Ende. */
function epilogue() {
  const S = game.S,
    f = S.flags;
  f.space_end = 1;
  S.sparks = Math.min(9999, S.sparks + 180);
  S.shards += 1;
  sfx.secret();
  game.flash = 0.6;
  store();
  // Miras sieben Muscheln: Wer in den Riss ging, findet an der Kette entlang zurück
  if (f.mira_gone && f.mira_chain) f.mira_back = 1;
  store();
  const b = bearers(S);
  const lines = [
    f.end_dark
      ? 'Sola|Du bist zurück. Deine Augen … Nein. Ich will es nicht wissen. Geh einfach.'
      : 'Sola|Du lebst. Die Station lebt. Ich weiß nicht, wie ich dir danken soll.',
    '|Der Zeitstrudel trägt dich ein letztes Mal nach Hause. Nach Lumera.',
    '|— Epilog —',
  ];
  if (f.end_best)
    lines.push(
      '|Lumera ist bunt. Kein grauer Fleck mehr, nirgends. Der Leuchtturm brennt, als hätte er nie aufgehört.',
      f.mira_chain
        ? '|Mira sitzt am Strand, die Muschelkette um den Hals. Sie dreht sich um und ruft deinen Namen. Und dann ihren eigenen, nur um ihn zu hören.'
        : '|Mira sitzt am Strand. Die Farbe ist zurück in ihrem Gesicht. Sie lächelt dich an, freundlich, wie man eine Fremde anlächelt. Ihren Namen weiß sie nicht mehr. Deinen auch nicht.',
      '|Meister Aldren fehlt. Brick fehlt. Das bleibt.',
      game.S.comp.have.doggo
        ? '|Deine Gefährten sind in ihre Zeiten zurückgekehrt. Nur Doggo nicht. Er liegt auf deinen Füßen und schnarcht. Manchmal glaubst du, Kessel pfeifen zu hören.'
        : '|Deine Gefährten sind in ihre Zeiten zurückgekehrt. Manchmal glaubst du, Kessel pfeifen zu hören.',
    );
  else if (f.end_dark)
    lines.push(
      '|Lumera ist grau. Niemand erkennt dich mehr. Die Kinder laufen weg, wenn du kommst.',
      '|In einer Nacht, viele Jahre früher, steht ein Fremder mit Kapuze auf den Klippen von Lumera und sieht zum Leuchtturm hinüber.',
      '|Er weiß, was jetzt geschehen wird. Er war dabei.',
    );
  else
    lines.push(
      '|Lumera bekommt seine Farben langsam zurück. Straße um Straße. Ein paar graue Flecken bleiben.',
      f.mira_back
        ? '|Eines Morgens glimmen sieben Muscheln im Zeitstrudel. Und dann stolpert Mira heraus, grau und zitternd. Sie hat den Weg an ihrer Kette entlang gefunden. Sie sagt deinen Namen. Ihren eigenen noch nicht.'
        : f.mira_gone
          ? '|Am Strand liegt eine halbe Muschelkette. Niemand traut sich, sie wegzuräumen.'
          : f.mira_chain
            ? '|Mira sitzt am Strand und dreht die Muscheln ihrer Kette zwischen den Fingern. Sie ist grau und still. Manchmal flüstert sie deinen Namen.'
            : '|Mira sitzt am Strand. Sie ist grau und still, aber sie lächelt, wenn du kommst.',
      '|Der Zeitstrudel bleibt offen. Irgendwo darin ist ein Platz leer, der einmal neben dir war.',
    );
  lines.push(
    `|${b.saved} Schattenträger hast du gerettet, ${b.broken} Kerne zerschlagen. Dein Tagebuch erzählt den Rest.`,
    '|Ende. Danke fürs Spielen. Du kannst weiterspielen und alle Zeiten besuchen.',
  );
  say(lines, () => travel('over'));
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
export function landDone() {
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
