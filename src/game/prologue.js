/**
 * Kapitel 0: Lumera. Lio lernt bei Meister Aldren, Mira folgt ihm überall hin.
 * Graue Flecken führen in den Moostempel; am selben Abend kommt die Nacht der Leere:
 * Morrhan greift den Leuchtturm an, Aldren stirbt, Mira wird grau, und das
 * Amulett der Glut reißt Lio an den Anfang der Zeit.
 *
 * Flaggen: amulet (Amulett erhalten), c0_stranger (Fremder am Leuchtturm),
 * c0_grey (Mira ist grau), c0_night (die Nacht ist vorbei, Lumera halb grau).
 */
import { giveGlutklinge } from './loot.js';
import { playScene, sfx } from '../audio/audio.js';
import { beat } from './beat.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { ask, dlg, say } from '../ui/dialog.js';
import { choose, consequence } from './choices.js';
import { diaryPage } from './diary.js';
import { MEMORIES, isLost } from './memory.js';
import { stage } from './stage.js';
import { clampCam } from './camera.js';
import { transition, travel } from './flow.js';
import { pick } from './house.js';
import { flamesSaved } from '../world/epochs.js';
import { stoneArrive } from './stone.js';
import { shellsFound } from './quests.js';
import { burst, floatTxt } from '../entities/combat.js';
import { TS } from '../core/config.js';
import { startTutorial } from './tutorial.js';
import { fleeTick, startFlee } from './nightrun.js';

/** Der Moostempel ist erkundet: Am selben Abend bricht die Nacht herein (Review 3). */
const shrineDone = (S) => S.done.moss;

function rest(lines) {
  const S = game.S;
  S.hp = S.max;
  store();
  sfx.heart();
  say([...lines, '|Dein Leben ist wieder voll. Dein Fortschritt wurde gespeichert.']);
}

/** Gespräche des Kapitels. Gibt true zurück, wenn die Figur hierher gehört. */
export function talkPrologue(n) {
  if (n.id === 'aldren') return (talkAldren(), true);
  if (n.id === 'mira') return (talkMira(), true);
  if (n.id === 'mirag') return (talkMiraGrey(), true);
  if (n.id === 'mirah')
    return (
      say([
        pick('mirah', [
          'Mira|Sieben Muscheln. Ich weiß nicht, wer sie mir geschenkt hat. Aber es muss jemand Nettes gewesen sein.',
          'Mira|Hältst du mir die Leiter? Irgendwie weiß ich, dass du das gut kannst.',
          'Mira|Manchmal träume ich vom Mond. Da wohnt ein Mädchen, das aussieht wie ich. Es geht ihr gut.',
        ]),
      ]),
      true
    );
  if (n.id === 'morrhan')
    return (say(['|Die Gestalt rührt sich nicht. Sie sieht nur aufs Licht.']), true);
  return false;
}

function talkAldren() {
  const S = game.S;
  if (!S.items.sword) {
    say(
      [
        'Aldren|Da bist du ja. Fünfzehn Jahre – als ich dich aus dem Boot gezogen habe, warst du kleiner als die Laterne hier.',
        'Aldren|Ein Wärter muss das Licht auch verteidigen können. Die Klinge hat Hadra geschmiedet. Und das hier … trägst du ab heute immer.',
      ],
      () => {
        S.items.sword = true;
        S.flags.amulet = 1;
        giveGlutklinge(S);
        game.P.hold = { it: 'sword', t: 1.4 };
        sfx.chest();
        const mission = [
          'Aldren|Graue Flecken im Meer, verblassende Bäume im Moosforst. Sieh im alten Moostempel nach, am Ende des Waldpfads im Nordwesten.',
          'Aldren|Und Lio – wenn du verletzt bist, komm zurück. Hier am Leuchtturm kannst du dich ausruhen.',
        ];
        say(
          [
            '|Du erhältst die Glutklinge und das Amulett der Glut. Es ist warm, als hätte es eben noch in einer Hand gelegen.',
          ],
          () => {
            store();
            // Übungshof (#41): kurz, freiwillig, nur bei neuen Spielständen
            ask(
              'Aldren',
              'Bevor du gehst: Zeig mir im Hof, ob du sie halten kannst. Es dauert nicht lang.',
              ['Üben', 'Ich weiß, wie es geht'],
              (k) => {
                if (k === 0) return startTutorial(() => say(mission, () => store()));
                // Wer nicht üben will, bekommt auch keine Steuerungshilfe mehr (#54)
                S.flags.tut_skip = 1;
                say(mission, () => store());
              },
            );
          },
        );
      },
    );
    return;
  }
  if (shrineDone(S)) {
    const stay = () =>
      ask(
        'Aldren',
        'Grauer Staub im Tempel, graue Flecken im Meer. Das ist kein Zufall. Bleib heute Nacht hier am Leuchtturm, ja?',
        ['Ich bleibe', 'Später'],
        (k) => {
          if (k === 0) ladderEvening();
          else say(['Aldren|Gut. Aber sei vor Einbruch der Nacht zurück.']);
        },
      );
    // #94: nach der Begegnung am Waldpfad einmal davon erzählen
    if (!S.flags.c0_meet || S.flags.c0_told) return stay();
    S.flags.c0_told = 1;
    return say(
      [
        'Aldren|Ein Mann aus Staub? Der das Amulett gesehen hat?',
        'Aldren|… Trag es unter dem Hemd. Und sag es niemandem, nicht einmal Mira.',
      ],
      stay,
    );
  }
  rest([
    'Aldren|Der Moostempel liegt am Ende des Waldpfads im Nordwesten. Pass auf dich auf.',
    aldrenLine(),
  ]);
}

const aldrenLine = () =>
  pick('aldren', [
    'Aldren|Mira hat heute wieder Muscheln gezählt. Laut. Es sind immer noch keine ganzen dabei.',
    'Aldren|Im vorletzten Winter lag sie am Strand. Kein Boot, kein Sturm. Und keine Erinnerung. Nur dieses Lied.',
    'Aldren|Das Feuer da oben brennt seit vierzig Jahren. Es wird nicht ausgehen, solange ich atme.',
    'Aldren|Du hältst die Klinge schon besser. Nur nicht so, als wolltest du jemanden damit umarmen.',
    'Aldren|Wenn die Leute nach dem Amulett fragen: Es ist ein altes Familienstück. Mehr müssen sie nicht wissen.',
  ]);

function talkMira() {
  const S = game.S;
  const lines = !S.items.sword
    ? [
        'Mira|Endlich! Aldren hat was für dich. Ich darf nicht sagen, was. Es ist ein Schwert.',
        'Mira|… Ups.',
      ]
    : [
        pick('mira', [
          'Mira|Ich sammle Muscheln für eine Kette. Sieben brauche ich. Aber hier am Strand gibt es nur kaputte.',
          'Mira|Wenn ich groß bin, hüte ich das Leuchtfeuer. Du darfst mir die Leiter halten.',
          'Mira|Bringst du mir was mit? Egal was. Nur keine Schnecke. Doch, eine Schnecke.',
          'Mira|Aldren sagt, ich soll nicht auf die Klippen. Ich war nur ein bisschen auf den Klippen.',
          'Mira|Das Meer hat heute so komische graue Stellen. Wie Löcher in einem Bild.',
        ]),
      ];
  say(lines);
}

/** Mira nach der Nacht: grau, stumm, mit jeder geretteten Flamme ein Stück mehr da. */
function talkMiraGrey() {
  const S = game.S,
    f = S.flags,
    n = flamesSaved(S);
  const L = [
    [
      '|Mira steht am Fuß des Leuchtturms und schaut aufs Meer. Sie bemerkt dich nicht.',
      'Mira|… Wer bist du? Du riechst nach Rauch.',
    ],
    ['Mira|Ich habe von einem Feuer geträumt. In einer Höhle. Es war warm.'],
    ['Mira|Da war ein Junge, der mir Muscheln gebracht hat. Ich weiß nicht mehr, wie er aussah.'],
    ['Mira|Das Meer … ich mag das Meer. Glaube ich. Mochte ich das Meer?'],
    [
      'Mira|Du kommst immer wieder. Warum kommst du immer wieder?',
      '|Sie summt, während sie wartet. ♪ ♪ ♪ ♪',
    ],
    [
      'Mira|Leuchtturm. Laterne. Leiter. Ich übe Wörter. Und nachts übt jemand mit mir. Er sagt: Schlaf, mein Stern.',
    ],
    ['Mira|L … Li … Ich hatte einen Bruder. Er hat mir die Leiter gehalten.'],
    [
      'Mira|Lio. Du bist Lio.',
      '|Sie sieht dich an, und für einen Atemzug ist ihr Blick wieder ganz da.',
    ],
  ];
  // Story S1: Verlorenes geht vor. Erst fragt sie nach dem, was fehlt, dann redet sie vom Fremden darin.
  const lost = MEMORIES.filter((m) => isLost(m, S)),
    fresh = lost.find((m) => !f['mq_' + m.id]),
    healed = MEMORIES.find((m) => f['mq_' + m.id] === 1 && !isLost(m, S));
  let base = L[Math.min(n, L.length - 1)];
  if (healed) {
    f['mq_' + healed.id] = 2;
    base = [
      healed.back,
      'Mira|Es war weg. Und jetzt ist es wieder da. Wegen der Muschel, glaube ich.',
    ];
  } else if (fresh) {
    f['mq_' + fresh.id] = 1;
    base = [fresh.gone, fresh.alien];
  } else if (lost.length)
    base = [
      pick(
        'mira_alien',
        lost.map((m) => m.alien),
      ),
    ];
  // Ein Leuchtfeuer in der Nähe brennt wieder: Sie merkt es vor allen anderen
  const fire = [
    [
      'dune',
      'Mira|Heute war der Sand warm. Ich hab die Füße reingesteckt. Ich glaube, das hab ich früher oft gemacht.',
    ],
    [
      'tide',
      'Mira|Das Meer hat wieder eine Farbe. Ich weiß nicht, wie sie heißt. Sagst du sie mir?',
    ],
  ].find(([d]) => S.done[d] && !f['mq_' + d]);
  if (fire) {
    f['mq_' + fire[0]] = 1;
    base = [fire[1]];
  }
  const lines = [...base, ...giveShells(S)];
  // Seite 8: Mira hat sie am Leuchtturmweg gefunden, wo der Fremde stand
  if (n >= 1 && !f.page_8)
    return say(lines, () =>
      diaryPage(
        8,
        () =>
          say([
            f.mira_shells
              ? 'Mira|Wenn du noch mehr Muscheln findest … bringst du sie mir?'
              : 'Mira|Da waren auch Muscheln. Früher. Ich wollte sieben. Für eine Kette.',
          ]),
        'Mira|Das hier lag oben am Leuchtturmweg. Da, wo der Mann stand. Es riecht nach nichts. Willst du es haben?',
      ),
    );
  say(lines);
}

/** Was Mira zu jeder neuen Muschel sagt (Nebenaufgabe „Miras Muschelkette“). */
const SHELL_TALK = [
  'Mira|Eine Muschel. … Ich hatte mal eine Kette. Oder wollte eine.',
  'Mira|Zwei. Sie klingen, wenn sie aneinanderstoßen. Das Geräusch kenne ich.',
  'Mira|Die hier ist warm. Als hätte sie in der Sonne gelegen. Vor tausend Jahren.',
  'Mira|Ich fädle sie auf. Meine Finger wissen noch, wie das geht. Mein Kopf nicht.',
  'Mira|Die riecht nach Rauch und Öl. Wo warst du nur?',
  'Mira|Noch eine. Dann ist die Kette voll. Dann … dann weiß ich es wieder. Glaube ich.',
];

/** Lio gibt Mira alle Muscheln, die er seit dem letzten Besuch gefunden hat. */
function giveShells(S) {
  const f = S.flags,
    have = shellsFound(S),
    had = f.mira_shells || 0;
  if (have <= had) return [];
  f.mira_shells = have;
  const out = [
    have - had > 1
      ? `|Du gibst Mira ${have - had} Muscheln. Sie fädelt sie auf eine Schnur.`
      : '|Du gibst Mira eine Muschel. Sie fädelt sie auf eine Schnur.',
  ];
  if (have < 7) out.push(SHELL_TALK[have - 1], `|Muscheln an Miras Kette: ${have}/7`);
  else {
    f.mira_chain = 1;
    sfx.secret();
    out.push(
      'Mira|Sieben.',
      '|Mira knotet die Kette zu und legt sie sich um den Hals. Für einen Atemzug ist ein Hauch Farbe in ihrem Gesicht.',
      'Mira|Da ist ein Name. Ganz vorne in meinem Kopf. Ich komme nur nicht dran. Noch nicht.',
    );
  }
  store();
  return out;
}

/**
 * Der Abend an der Leiter (Story S1): Mira zählt auf, was sie nie vergessen will. Genau diese sechs Dinge
 * stehen später auf dem Spiel (`MEMORIES` in game/memory.js).
 */
export function ladderEvening() {
  const f = game.S.flags;
  if (f.c0_ladder) return nightOfVoid();
  stage(
    {
      x: 28.3,
      y: 60.4,
      dir: 2,
      dusk: 1,
      night: 0.25,
      song: 'home',
      keep: ['mira'],
      move: { mira: [26.4, 60.4] },
    },
    (end) =>
      say(
        [
          '|Abends am Leuchtturm. Mira sitzt oben an der Leiter und lässt die Beine über die Klippe baumeln.',
          'Mira|Dich hat Aldren aus dem Boot gezogen, mich vom Strand. Wir sind beide Strandgut. Gutes Strandgut.',
          'Mira|Wenn ich alt bin, vergesse ich bestimmt alles. Also merk ich mir jetzt schon das Wichtigste.',
          'Mira|Die Leiter. Aldrens Stimme. Das Meer. Die Muscheln. Dass ich einen Bruder hab. Und dein doofes Gesicht.',
        ],
        () =>
          ask(
            'Mira',
            'Hab ich was vergessen?',
            [
              { t: '„Deinen Namen.“', tone: 'ehrlich' },
              { t: '„Mein Gesicht ist nicht doof.“', tone: 'mit' },
            ],
            (k) => {
              f.c0_ladder = 1;
              choose('c0_ladder', k, {
                t: 'Am letzten Abend zählte Mira an der Leiter auf, was sie nie vergessen will.',
                k:
                  k === 0
                    ? 'Du hast sie an ihren Namen erinnert.'
                    : 'Du hast dein Gesicht verteidigt.',
                tone: k === 0 ? 'ehrlich' : 'mit',
                light: 1,
                npc: 'mira',
              });
              store();
              say(
                [
                  k === 0
                    ? 'Mira|Den vergisst man doch nicht! … Ist ja auch nur geliehen. Aldren hat ihn mir gegeben.'
                    : 'Mira|Doch. Aber es ist das beste doofe Gesicht, das ich kenne.',
                  '|Sie schaut aufs Meer und summt vor sich hin. ♪ ♪ ♪ ♪',
                  'Mira|Das? Weiß nicht. Das war schon in meinem Kopf, als ich hier angekommen bin.',
                ],
                () => end(nightOfVoid, true),
              );
            },
          ),
      ),
  );
}

/** Die Nacht der Leere: Zwischensequenz mit einer Entscheidung, danach in die Steinzeit. */
export function nightOfVoid() {
  const S = game.S;
  transition(() => {
    game.night = 1;
    S.flags.c0_stranger = 1;
    // Lio steht von Anfang an dort, wo er gleich handeln muss: kein Sprung mitten in der Szene
    [game.P.x, game.P.y] = [LIO_NIGHT[0] * TS, LIO_NIGHT[1] * TS];
    game.P.dir = 1;
    npc('morrhan').x = NIGHT_AT.stranger[0];
    playScene('dread');
    clampCam(true);
    beat(1, nightTalk);
  }, 1);
}

function nightTalk() {
  // Erst das Feuer oben im Turm (#138), dann der Fremde (#97): Man sieht, wovon die Rede ist
  game.stageFocus = { ...LAMP };
  say(
    ['|Die Nacht ist still. Zu still. Oben im Leuchtturm knistert das Feuer, sonst nichts.'],
    () => {
      game.stageFocus = { ...NIGHT_VIEW };
      beat(1.1, nightCall);
    },
  );
}

function nightCall() {
  // #81: kurze Blöcke, dazwischen Bild und Ton; die Wahl ist eine Handlung (nightAct)
  say(
    [
      'Mira|Lio … Lio, wach auf. Da oben auf der Klippe steht jemand.',
      'Aldren|Bleibt hinter mir, ihr beiden. – Wer bist du? Was willst du an meinem Leuchtturm?',
    ],
    () => {
      burst(30.5 * 16, 60.5 * 16, '#6a6478', 24, 50, 1.2, 2.5);
      say(
        [
          'Fremder|Dein Feuer. Ihr klammert euch an eure kleinen Flammen, als könnten sie die Nacht aufhalten.',
          // #94: Wer ihm am Waldpfad begegnet ist, wird wiedererkannt
          ...(game.S.flags.c0_meet
            ? ['Fremder|Da ist es ja wieder, das kleine Licht. Hell genug inzwischen.']
            : [
                'Fremder|… Dieses Amulett. Der Orden der Glut. Ich dachte, ihr wärt längst ausgestorben.',
              ]),
          '|Er hebt die Hand. Grauer Staub kriecht über den Boden – direkt auf Mira zu.',
        ],
        () => {
          game.stageFocus = null;
          startNightAct();
        },
      );
    },
  );
}

/** Wo der Fremde, Mira und Aldren in der Nacht stehen (Kacheln). */
const LIO_NIGHT = [34.6, 63.7];
/** Blick hinauf zur Lampe und auf alle vier: Fremder, Aldren, Mira, Lio (#139). */
const LAMP = { x: 32.5 * TS, y: 55 * TS, low: 57 * TS, head: 50.4 * TS, zoom: 1 };
const NIGHT_VIEW = { x: 33.2 * TS, y: 62 * TS, low: 63.9 * TS, head: 58.2 * TS, zoom: 1 };
const MIRA_HOME = { x: 35.8, y: 62.6, walk: 0 };
const NIGHT_AT = { stranger: [30.5, 60.5], mira: [35.8, 62.6], aldren: [33.5, 62.5] };
/** Sekunden, bis der Staub Mira erreicht (dann hat Lio gezögert und nach Aldren gerufen). */
export const NIGHT_DUST_T = 6.5;

/**
 * Spielbarer Augenblick (#81): Der Staub kriecht sichtbar auf Mira zu. Lio rennt zu ihr (Wahl 0),
 * schlägt nach dem Fremden (1) oder erstarrt, bis der Staub da ist (2).
 */
function startNightAct() {
  const [x, y] = NIGHT_AT.stranger;
  game.nightAct = { t: 0, x: x * TS, y: y * TS, cry: 0.6 };
  // kein Hinweisfenster (es läge über Mira und dem Fremden): Der Zuruf steht unten im Bild, render/hud.js
}

/** Gang zum sterbenden Aldren (#81): erst wenn Lio bei ihm ist, spricht er. */
function startAldrenWalk() {
  // Die Kälte wirft Lio um. Als er wieder sieht, liegt er vor dem Leuchtturm, und es ist still
  sfx.bomb();
  game.shake = 0.5;
  burst(game.P.x, game.P.y, '#c8d4e8', 24, 90, 0.9, 2.5);
  game.stageFocus = null;
  transition(() => {
    [game.P.x, game.P.y] = [37.5 * TS, 66.5 * TS];
    Object.assign(npc('mirag'), MIRA_HOME);
    Object.assign(npc('mira'), MIRA_HOME);
    npc('morrhan').x = -20;
    clampCam(true);
    playScene('grief');
    beat(1, () =>
      say(
        [
          '|Als die Kälte nachlässt, bist du zurückgelaufen. Der Fremde ist fort. Mira ist dir gefolgt und weiß nicht, warum.',
        ],
        () => (game.nightAldren = { t: 0, call: 0.4 }),
      ),
    );
  }, 1);
}

/** Jedes Bild (aus update.js): die spielbaren Teile der Nacht. */
export function nightTick(dt) {
  if (game.state !== 'play' || dlg) return;
  if (game.flee) return fleeTick(dt);
  const P = game.P,
    near = ([x, y], r) => Math.hypot(P.x - x * TS, P.y - y * TS) < r;
  const a = game.nightAct;
  if (a) {
    a.t += dt;
    const [mx, my] = NIGHT_AT.mira,
      k = Math.min(1, dt / Math.max(0.05, NIGHT_DUST_T - a.t + dt));
    a.x += (mx * TS - a.x) * k;
    a.y += (my * TS - a.y) * k;
    // dichte, kriechende Staubwolke: gut sichtbar, auch im Dunkeln
    if (Math.random() < dt * 40) burst(a.x, a.y, '#a4a4b2', 5, 34, 1.3, 3.2);
    a.cry -= dt;
    if (a.cry <= 0) {
      a.cry = 1.6;
      floatTxt(mx * TS, my * TS - 18, 'Lio!', '#ffd0d8');
    }
    const pick = near(NIGHT_AT.mira, 20)
      ? 0
      : P.atk > 0 && near(NIGHT_AT.stranger, 30)
        ? 1
        : a.t >= NIGHT_DUST_T
          ? 2
          : -1;
    if (pick >= 0) {
      game.nightAct = null;
      nightChoice(pick);
    }
    return;
  }
  const w = game.nightAldren;
  if (w) {
    w.t += dt;
    w.call -= dt;
    const [ax, ay] = NIGHT_AT.aldren;
    if (w.call <= 0) {
      w.call = 2.2;
      floatTxt(ax * TS, ay * TS - 12, 'Lio …', '#d8d8e0');
    }
    if (near(NIGHT_AT.aldren, 22) || w.t > 25) {
      game.nightAldren = null;
      aldrenLast();
    }
  }
}

const NIGHT_PICK = [
  {
    k: 'Du hast versucht, Mira wegzuziehen.',
    line: '|Du packst Miras Hand und ziehst. Für einen Herzschlag glaubst du, du hättest es geschafft.',
    light: 1,
  },
  {
    k: 'Du bist auf den Fremden losgegangen.',
    line: '|Du rennst los, die Klinge erhoben. Der Fremde sieht dich nicht einmal an. Eine Welle aus Kälte wirft dich zu Boden.',
    shadow: 1,
  },
  {
    k: 'Du bist erstarrt und hast nur nach Aldren gerufen.',
    line: '|„ALDREN!“ Er ist schon da, bevor du seinen Namen zu Ende gerufen hast.',
  },
];

function nightChoice(k) {
  const p = NIGHT_PICK[k];
  choose('c0_night', k, {
    t: 'In der Nacht der Leere stand ein Fremder am Leuchtturm. Der Staub kroch auf Mira zu.',
    k: p.k,
    tone: ['mit', 'hart', 'ehrlich'][k],
    light: p.light || 0,
    shadow: p.shadow || 0,
  });
  // Alle vier zusammen im Bild, bis die Kälte Lio fortschleudert
  game.stageFocus = { ...NIGHT_VIEW };
  say([p.line, 'Aldren|Weg von den Kindern!'], () => {
    game.flash = 0.6;
    game.shake = 0.6;
    sfx.flame();
    burst(30.5 * 16, 60.5 * 16, '#6a6478', 30, 70, 1.2, 2.5);
    // Erst sehen, dann lesen
    beat(0.9, () =>
      say(
        [
          '|Aldren reißt die Laterne hoch. Ihr Licht schneidet durch den Staub wie ein Messer.',
          'Aldren|Lio! Nimm Mira an die Hand. Lauft!',
        ],
        () => {
          game.stageFocus = null;
          startFlee(npc('mira'), fleeEnd);
        },
      ),
    );
  });
}

const npc = (id) => game.over.npcs.find((n) => n.id === id);

/** Die Flucht ist zu Ende; `far`: Lio und Mira haben es bis zu den Felsen geschafft. */
function fleeEnd(far) {
  const S = game.S,
    m = npc('mira'),
    g = npc('mirag');
  if (far) S.flags.c0_far = 1;
  Object.assign(g, { x: m.x, y: m.y });
  playScene('dread');
  say(
    [
      far
        ? '|Felsbrocken, höher als du. Hier geht es nicht weiter. Mira hält deine Hand, so fest sie kann.'
        : '|Der Staub ist da. Er geht durch dich hindurch wie kalter Atem. Mira lässt er nicht los.',
    ],
    () => {
      // zurück zum Leuchtturm schauen, wo die Laterne ausgeht
      game.stageFocus = { ...NIGHT_VIEW };
      beat(1, () =>
        say(['Fremder|Mutig. Aber Licht ist genau das, wovon sie sich nährt.'], () => {
          game.aldrenDown = 1;
          burst(33.5 * 16, 62.5 * 16, '#9a9aa4', 40, 40, 1.4, 2.5, -20);
          sfx.boss();
          beat(1.2, () =>
            say(
              ['|Der Staub schließt sich um Aldren. Die Laterne flackert … und erlischt.'],
              () => {
                game.stageFocus = null;
                beat(0.8, miraGrey);
              },
            ),
          );
        }),
      );
    },
  );
}

function miraGrey() {
  const g = npc('mirag');
  game.S.flags.c0_grey = 1;
  burst(g.x * 16, g.y * 16, '#9a9aa4', 40, 40, 1.4, 2.5, -20);
  sfx.boss();
  beat(1.5, () =>
    say(
      [
        '|Ihre Hand wird kalt. Ihre Haare, ihr Kleid, ihre Augen – alles wird grau. Dann lässt sie dich los.',
        'Mira|Lio …? Ich … wie … wie heiße ich?',
      ],
      startAldrenWalk,
    ),
  );
}

function aldrenLast() {
  say(
    [
      'Aldren|Lio. Hör zu. Das Amulett … es ist älter als dieses Dorf. Er wird zu den anderen Feuern gehen. Bis zum allerersten.',
      ...(game.S.flags.c0_far
        ? ['Aldren|Du hast ihre Hand gehalten. Bis zum Schluss. Das war richtig.']
        : []),
      'Aldren|Halt es fest. Und lauf nicht weg … vor dem, was kommt.',
      '|Aldrens Hand wird schwer in deiner. Das Amulett an deinem Hals wird glühend heiß.',
      '|Die Luft reißt auf wie Stoff. Ein Strudel aus Licht und Schwärze öffnet sich – und zieht dich hinein.',
    ],
    endNight,
  );
}

function endNight() {
  const S = game.S;
  S.flags.c0_night = 1;
  delete S.flags.c0_stranger;
  consequence(
    'c0_night',
    'Aldren ist tot. Mira ist grau geworden und hat ihren Namen vergessen. Das Amulett hat dich an den Anfang der Zeit geworfen.',
  );
  game.night = 0;
  game.aldrenDown = 0;
  game.flash = 1;
  store();
  travel('stone', () => beat(1.2, stoneArrive));
}

/** Lumera nach der Nacht: Ysolde hält die Wache am Leuchtturm. */
export function talkYsolde(hint) {
  const S = game.S;
  if (!S.flags.ys_met) {
    S.flags.ys_met = 1;
    return rest([
      'Ysolde|Lio. Du lebst. Ich bin Ysolde. Aldren und ich haben vor vierzig Jahren zusammen hier oben das Feuer gehütet.',
      'Ysolde|Wir haben ihn am Kliff begraben. Mit Blick aufs Meer, so wie er es wollte.',
      'Ysolde|Ich bleibe bei Mira. Und ich halte die Laterne an, bis das Leuchtfeuer wieder brennt.',
      'Ysolde|Was immer dich fortgerissen hat – es bringt dich auch zurück. Komm her, wenn du Ruhe brauchst.',
    ]);
  }
  rest([
    'Ysolde|' +
      (hint ||
        pick('ysolde_after', [
          'Mira hat heute aufs Meer gezeigt. Einfach so. Das hat sie lange nicht getan.',
          'Die Leute im Dorf vergessen Dinge. Kleine Dinge. Erst den Namen ihres Hundes, dann den der Nachbarn.',
          'Jede Flamme, die du rettest, bringt ein bisschen Farbe zurück. Ich sehe es an den Blumen.',
        ])),
  ]);
}
