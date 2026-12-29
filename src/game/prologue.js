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
import { eveningTick, startEvening } from './evening.js';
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
        'Aldren|Guten Morgen, Lio. Ab heute wirst du Wärter, so wie ich.',
        'Aldren|Wärter passen auf die alten Feuer auf. Dafür brauchst du ein Schwert. Und dieses Amulett: Es schützt dich vor dem Grau.',
      ],
      () => {
        S.items.sword = true;
        S.flags.amulet = 1;
        giveGlutklinge(S);
        game.P.hold = { it: 'sword', t: 1.4 };
        sfx.chest();
        const mission = [
          'Aldren|Im Moostempel brennt eins der alten Feuer. Ich glaube, es ist ausgegangen: Der Wald ringsum wird grau.',
          'Aldren|Geh hin und zünde es wieder an. Folge dem Waldpfad nach Nordwesten. Wenn du verletzt bist, komm zu mir zurück.',
        ];
        say(['|Du erhältst die Glutklinge und das Amulett der Glut.'], () => {
          store();
          // Übungshof (#41): kurz, freiwillig, nur bei neuen Spielständen
          ask(
            'Aldren',
            'Willst du vorher im Hof üben? Es dauert nicht lang.',
            ['Üben', 'Ich weiß, wie es geht'],
            (k) => {
              if (k === 0) return startTutorial(() => say(mission, () => store()));
              // Wer nicht üben will, bekommt auch keine Steuerungshilfe mehr (#54)
              S.flags.tut_skip = 1;
              say(mission, () => store());
            },
          );
        });
      },
    );
    return;
  }
  if (shrineDone(S)) {
    const stay = () =>
      ask(
        'Aldren',
        'Es wird Abend. Geh noch ein bisschen mit Mira an den Strand.',
        ['Mach ich', 'Später'],
        (k) => {
          if (k === 0) ladderEvening();
          else say(['Aldren|Gut. Aber komm zurück, bevor es dunkel ist.']);
        },
      );
    // #94: nach der Begegnung am Waldpfad einmal davon erzählen
    if (!S.flags.c0_meet || S.flags.c0_told) return stay();
    S.flags.c0_told = 1;
    return say(
      [
        'Aldren|Morrhan will unser Feuer löschen? Dann halte ich heute Nacht Wache. Sag Mira nichts, sie soll keine Angst haben.',
      ],
      stay,
    );
  }
  rest([
    'Aldren|Der Moostempel liegt am Ende des Waldpfads im Nordwesten. Zünde dort das Feuer wieder an.',
    aldrenLine(),
  ]);
}

const aldrenLine = () =>
  pick('aldren', [
    'Aldren|Mira hat heute wieder Muscheln gezählt. Laut. Es sind immer noch keine ganzen dabei.',
    'Aldren|Vor zwei Wintern haben wir Mira am Strand gefunden. Sie wusste nichts mehr. Nur ihr Lied kannte sie noch.',
    'Aldren|Das Feuer da oben brennt seit vierzig Jahren. Es wird nicht ausgehen, solange ich atme.',
    'Aldren|Du hältst das Schwert schon besser als gestern.',
    'Aldren|Es gibt acht große Feuer. Eins davon brennt hier im Leuchtturm. Geht eins aus, vergessen die Menschen.',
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
          'Mira|Das Meer hat graue Flecken. Aldren sagt, ich darf sie nicht anfassen. Sonst vergesse ich wieder alles.',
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
 * Der letzte Abend (Story S1): Mira zählt auf, was sie nie vergessen will. Genau diese sechs Dinge stehen später auf
 * dem Spiel (`MEMORIES` in game/memory.js). Drei zeigt sie Lio unterwegs an der Hand (game/evening.js).
 */
export function ladderEvening() {
  if (game.S.flags.c0_ladder) return nightOfVoid();
  stage(
    {
      x: 28.3,
      y: 60.4,
      dir: 2,
      dusk: 1,
      night: 0.25,
      song: 'home',
      keep: ['mira'],
      move: { mira: [26.9, 60.4] },
    },
    (end) =>
      say(
        [
          'Mira|Früher hatte ich alles vergessen. Das passiert mir nie wieder! Ich merke mir jetzt die wichtigsten Dinge. Komm mit!',
        ],
        () => {
          game.stageFocus = null;
          startEvening(npc('mira'), () => eveningEnd(end));
        },
      ),
  );
}

/** Am Wasser: der Rest ihrer Liste, die Frage und das Lied. */
function eveningEnd(end) {
  const f = game.S.flags,
    m = npc('mira'),
    y = Math.max(m.y * TS, game.P.y);
  game.stageFocus = { x: (m.x * TS + game.P.x) / 2, y, low: y, zoom: 1.14 };
  ask(
    'Mira',
    'Und Aldrens Stimme. Und dass ich einen Bruder habe, mit einem doofen Gesicht. Hab ich was vergessen?',
    [
      { t: '„Deinen Namen.“', tone: 'ehrlich' },
      { t: '„Mein Gesicht ist nicht doof.“', tone: 'mit' },
    ],
    (k) => {
      f.c0_ladder = 1;
      choose('c0_ladder', k, {
        t: 'Am letzten Abend zeigte dir Mira am Strand, was sie nie vergessen will.',
        k: k === 0 ? 'Du hast sie an ihren Namen erinnert.' : 'Du hast dein Gesicht verteidigt.',
        tone: k === 0 ? 'ehrlich' : 'mit',
        light: 1,
        npc: 'mira',
      });
      store();
      say(
        [
          k === 0
            ? 'Mira|Den vergesse ich doch nicht! Mira. Ganz einfach.'
            : 'Mira|Doch. Aber es ist das beste doofe Gesicht, das ich kenne.',
          '|Sie summt ihr Lied. ♪ ♪ ♪ ♪ Das konnte sie schon, als ihr sie gefunden habt.',
        ],
        () => end(nightOfVoid, true),
      );
    },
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
  beat(1.8, () => {
    game.stageFocus = { ...NIGHT_VIEW };
    beat(1.1, nightCall);
  });
}

function nightCall() {
  // #81: kurze Blöcke, dazwischen Bild und Ton; die Wahl ist eine Handlung (nightAct)
  say(
    [
      'Mira|Lio, wach auf! Da steht ein Mann am Leuchtturm!',
      'Aldren|Das muss Morrhan sein. Bleibt hinter mir!',
    ],
    () => {
      burst(30.5 * 16, 60.5 * 16, '#6a6478', 24, 50, 1.2, 2.5);
      say(['Morrhan|Ich will nur euer Feuer. Geh zur Seite, alter Mann.'], () => {
        game.stageFocus = null;
        startNightAct();
      });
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
        ['|Morrhan ist fort. Mira steht neben dir und erkennt dich nicht. Aldren ruft nach dir.'],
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
  if (game.evening) return eveningTick(dt);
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
    line: '|Du packst Miras Hand und ziehst sie weg.',
    light: 1,
  },
  {
    k: 'Du bist auf Morrhan losgegangen.',
    line: '|Du schlägst nach Morrhan. Er wirft dich um, ohne dich zu berühren.',
    shadow: 1,
  },
  {
    k: 'Du bist erstarrt und hast nur nach Aldren gerufen.',
    line: '|Du rufst nach Aldren. Er ist sofort da.',
  },
];

function nightChoice(k) {
  const p = NIGHT_PICK[k];
  choose('c0_night', k, {
    t: 'Morrhan kam in der Nacht zum Leuchtturm. Sein grauer Staub kroch auf Mira zu.',
    k: p.k,
    tone: ['mit', 'hart', 'ehrlich'][k],
    light: p.light || 0,
    shadow: p.shadow || 0,
  });
  // Alle vier zusammen im Bild, bis die Kälte Lio fortschleudert
  game.stageFocus = { ...NIGHT_VIEW };
  say([p.line], () => {
    game.flash = 0.6;
    game.shake = 0.6;
    sfx.flame();
    burst(30.5 * 16, 60.5 * 16, '#6a6478', 30, 70, 1.2, 2.5);
    // Erst sehen, dann lesen
    beat(0.9, () =>
      say(
        ['Aldren|Der Staub nimmt euch die Erinnerung! Lio, nimm Mira an die Hand. Lauft!'],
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
        ? '|Felsen! Hier geht es nicht weiter. Der Staub holt euch ein. Dein Amulett schützt dich. Mira hat keins.'
        : '|Der Staub holt euch ein. Dein Amulett schützt dich. Mira hat keins.',
    ],
    () => {
      // zurück zum Leuchtturm schauen, wo die Laterne ausgeht
      game.stageFocus = { ...NIGHT_VIEW };
      beat(1, () =>
        say(['Morrhan|Zu spät. Euer Feuer geht aus.'], () => {
          game.aldrenDown = 1;
          burst(33.5 * 16, 62.5 * 16, '#9a9aa4', 40, 40, 1.4, 2.5, -20);
          sfx.boss();
          beat(1.2, () =>
            say(['|Im Leuchtturm wird es dunkel. Aldren bricht zusammen.'], () => {
              game.stageFocus = null;
              beat(0.8, miraGrey);
            }),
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
      ['|Miras Hand wird kalt. Sie ist ganz grau.', 'Mira|Wer bist du? Und … wie heiße ich?'],
      startAldrenWalk,
    ),
  );
}

function aldrenLast() {
  say(
    [
      'Aldren|Hör zu, Lio. Es gibt noch sieben große Feuer, jedes in einer anderen Zeit. Morrhan löscht sie alle. Dann vergessen alle Menschen alles.',
      'Aldren|Zünde sie wieder an. Dann kann sich auch Mira wieder erinnern.',
      ...(game.S.flags.c0_far
        ? ['Aldren|Du hast ihre Hand nicht losgelassen. Ich bin stolz auf dich.']
        : []),
      'Aldren|Das Amulett bringt dich durch die Zeit, zum allerersten Feuer. Geh!',
      '|Aldren stirbt. Das Amulett leuchtet auf, und vor dir öffnet sich ein Wirbel.',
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
    'Aldren ist tot. Mira ist grau und hat alles vergessen. Wenn du die sieben Feuer wieder anzündest, kann sie sich erinnern.',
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
      'Ysolde|Lio, du lebst! Ich bin Ysolde. Früher war ich hier Wärterin, zusammen mit Aldren.',
      'Ysolde|Wir haben Aldren an der Klippe begraben. Von dort sieht man das Meer. Das wollte er so.',
      'Ysolde|Ich passe auf Mira auf, während du die Feuer anzündest. Mit jedem erinnert sie sich an ein bisschen mehr.',
      'Ysolde|Der Wirbel bringt dich immer wieder her. Komm zu mir, wenn du dich ausruhen willst.',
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
