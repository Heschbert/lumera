/**
 * Kapitel 2 „Die Stimme des Orakels“ in der Polis Aurelia: Lio wird als Spion
 * verhaftet, kämpft in der Arena an Talias Seite, trifft das Orakel Pythera,
 * findet im Archiv das Bild des Ordensgründers und steigt in den versiegelten
 * Tempelberg. Dazu Maras Markt, Sophrons Rätsel und der Diskuswurf.
 */
import { shop, small } from './shop.js';
import { playScene, sfx } from '../audio/audio.js';
import { beat, glide } from './beat.js';
import { store } from '../core/save.js';
import { choose, consequence } from './choices.js';
import { game } from '../core/state.js';
import { riddle } from './riddles.js';
import { setTile } from '../render/chunks.js';
import { ask, dlg, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { ANTI_GATE } from '../world/anti.js';
import { ARENA, DOORS, inArena } from '../world/arena.js';
import { LM, MAR, SA } from '../world/tiles.js';
import { pick } from './house.js';
import { gossip, gossipTurn, news } from './gossip.js';
import { BLESSINGS, chooseBlessing, heal, reblessCost, stat } from './progress.js';
import { TS } from '../core/config.js';
import { mkEnemy } from '../entities/enemies.js';
import { burst, hitEnemy } from '../entities/combat.js';
import { joinCompanion } from './companions.js';
import { enterWorld, showBanner, transition } from './flow.js';
import { payPrice, priceHint } from './memory.js';
import { MORRHAN, stage, bossStage } from './stage.js';
import { bark } from '../render/barks.js';
import { diaryPage } from './diary.js';

const LINES = {
  gruon: [
    'Gruon|Ich bin Gruon! 66 Meter mit dem Diskus! Merk dir das Gesicht. Es kommt bald auf eine Münze. Hoffe ich.',
    'Gruon|Training, Training, Training. Und Oliven. Viele Oliven.',
    'Gruon|Der Trick beim Diskus? Nicht zu früh loslassen. Und nicht zu spät. Genau dazwischen.',
    {
      if: '!ant_games',
      p: ['Gruon|Wenn du meinen Rekord brichst, trainiere ich eben doppelt so viel. Ehrenwort.'],
    },
    {
      if: 'ant_games',
      p: ['Gruon|Ich trainiere jetzt mit zwei Disken. Gleichzeitig. Das wird bestimmt gut.'],
    },
  ],
  brick: [
    'Brick|Toga? Nein danke. Ich bleib beim Anzug. Den kann man wenigstens bügeln.',
    'Brick|Hier gibt es schon Theater mit Eintrittskarten. Endlich etwas, das ich kontrollieren kann.',
    'Brick|Die diskutieren stundenlang auf dem Marktplatz. Wie in der BEIZ um drei Uhr morgens.',
    'Brick|Ich wollte die Spiele bewachen. Man sagte mir, Läufer brauchen keinen Türsteher.',
    'Brick|Wieder kein Netz. Aber immerhin fließendes Wasser. Fortschritt.',
  ],
  kassos: [
    'Kassos|Ich behalte dich im Auge, Fremder. Spione erkenne ich am Gang.',
    'Kassos|Der Rat hat dich freigesprochen. Ich nicht.',
    'Kassos|Seit das Orakel nur noch Untergang sieht, schlafen meine Männer in Rüstung.',
  ],
};

const WAVES = [
  ['knight', 'knight'],
  ['boar', 'knight', 'archer'],
  ['knight', 'knight', 'archer'],
];
/** Gespräche der Antike. Liefert true, wenn hier geantwortet wurde. */
export function talkAnti(n) {
  const S = game.S,
    f = S.flags;
  if (n.id === 'thea') return (talkThea(), true);
  if (n.id === 'mara') return (talkMara(), true);
  if (n.id === 'sophron') return (talkSophron(), true);
  if (n.id === 'judge') return (talkJudge(), true);
  if (n.id === 'talia0') return (talkTalia(), true);
  if (n.id === 'pythera') return (talkPythera(), true);
  if (n.id === 'kleon') return (talkKleon(), true);
  // Nach Pytheras Weggang spielt Pimon Orakel – und kann tatsächlich einen Segen umkehren
  if (n.id === 'pimon' && f.an_sealed && Object.keys(S.bless).length)
    return (oracleRebless('Pimon'), true);
  if (n.id === 'brick' && f.an_sealed && !f.an_brick) {
    f.an_brick = 1;
    store();
    return (
      say([
        '|Du siehst Brick lange an. Die dunkle Brille. Genau wie auf dem Bild im Archiv.',
        'Brick|Was? Hab ich was im Gesicht? – Das Bild? Ach, die Brille. Modeerscheinung. Hat sich nur nicht durchgesetzt.',
        'Brick|Und jetzt geh. Der Berg wartet nicht. Und ich hab Pause.',
      ]),
      true
    );
  }
  if (LINES[n.id]) return gossip(n.id, LINES[n.id]);
  return false;
}

/** Ankunft: Die Stadtwache hält Lio für einen Spion und bringt ihn in die Arena. */
export function antArrive() {
  const f = game.S.flags,
    w = game.world,
    P = game.P;
  if (f.an_spy) return;
  glide(P, P.x / TS, P.y / TS - 2.8);
  const x = P.x / TS,
    y = P.y / TS - 2.8; // Lio tritt erst aus dem Strudel auf die Straße
  // Kassos und zwei Wachen laufen herbei und kreisen Lio ein
  const guard = { name: '', col: '#8a2a1a', hair: '#b08a3a', arm: 'spear', guest: 1 };
  const men = [
    { ...guard, id: 'x_kassos', name: 'Kassos', hair: '#3a2a1a', x: x + 0.4, y: y - 6 },
    { ...guard, id: 'x_w1', x: x - 7, y: y - 1.4 },
    { ...guard, id: 'x_w2', x: x + 7, y: y - 1.4 },
  ];
  const at = [
    [x, y - 1.9],
    [x - 2.1, y - 0.7],
    [x + 2.1, y - 0.7],
  ];
  say(
    [
      '|Salz in der Luft, Marmor in der Sonne. Eine Stadt, größer als alles, was du je gesehen hast.',
    ],
    () => {
      w.npcs.push(...men);
      men.forEach((n, i) => glide(n, ...at[i], 1.1 + i * 0.15));
      bark(men[1], 'Da! Der aus dem Wirbel!', 1.8);
      P.dir = 1;
      sfx.door();
      beat(1.7, () => {
        game.shake = 0.15;
        say(
          [
            '|Drei Speerspitzen. Keine zittert.',
            'Kassos|Keine Bewegung! Fremde Kleider, ein Amulett, das leuchtet. Ein Spion.',
            'Kassos|Für Spione gibt es in Aurelia nur ein Gericht: die Arena.',
          ],
          () => {
            f.an_spy = 1;
            store();
            transition(() => {
              w.npcs = w.npcs.filter((n) => !men.includes(n));
              arenaEntry();
            }, 1);
          },
        );
      });
    },
  );
}

/** Lio wird durchs Tor gestoßen, das Gitter fällt; die Kamera zeigt die Ränge, dann kommt Talia heran. */
function arenaEntry() {
  const { x, y } = ARENA;
  enterWorld(game.world, x, y + 5, 1);
  const talia = game.world.npcs.find((n) => n.id === 'talia0'),
    home = [talia.x, talia.y];
  glide(game.P, x, y + 1);
  cheer(1);
  beat(1.8, () => {
    game.camFocus = { x: x * TS, y: (y - 4) * TS };
    say(
      [
        '|Hinter dir kracht das Gitter herunter. Ringsum Stein, Reihe über Reihe, und in jeder Reihe Gesichter.',
        '|Sie sind nicht gekommen, um dich gewinnen zu sehen.',
      ],
      () => {
        game.camFocus = null;
        game.P.dir = 2;
        glide(talia, x - 1.7, y + 0.8);
        beat(1.4, () =>
          say(
            [
              '|Eine Frau mit Rundschild geht einmal um dich herum und mustert dich, als wärst du ein Problem.',
              'Talia|Der hält keine drei Atemzüge durch. Komm zu mir, wenn du vier willst.',
            ],
            () => glide(talia, ...home),
          ),
        );
      },
    );
  });
}

/** Talia in der Arena, bevor sie frei ist. */
function talkTalia() {
  const f = game.S.flags;
  if (!f.an_arena) {
    f.an_tmet = 1;
    store();
    return say([
      'Talia|Talia. Gladiatorin. Noch zwölf Kämpfe, dann bin ich frei. Das hat man mir vor vierzig Kämpfen auch gesagt.',
      'Talia|Du bist der Spion? Du hältst dein Schwert wie einen Besen.',
      'Talia|Bleib hinter meinem Schild, wenn es eng wird. Und sprich mit Nikandros, wenn du bereit bist. Er gibt das Zeichen.',
    ]);
  }
  if (gossipTurn('talia0')) return;
  say([
    pick('talia_wait', [
      'Talia|Du hast gekämpft wie jemand, der etwas zu verlieren hat. Das gefällt mir.',
      'Talia|Der Rat wartet auf dich. Und ich warte hier. Wie immer.',
      'Talia|Frei. Ein komisches Wort. Ich weiß nicht mal mehr, wie es sich anfühlt.',
    ]),
  ]);
}

function talkJudge() {
  const S = game.S,
    f = S.flags;
  if (!f.an_arena) {
    if (game.arena) return say(['Nikandros|Kämpfe! Die Menge will Sand fliegen sehen!']);
    return ask(
      'Nikandros',
      'Spion! Drei Runden gegen die Gladiatoren der Arena. Überlebst du, urteilt der Rat. Bereit?',
      ['Kämpfen!', 'Noch nicht'],
      (k) => {
        if (k === 0) startArena();
        else say(['Nikandros|Lange warten die Leute nicht. Und ich auch nicht.']);
      },
    );
  }
  if (news('judge')) return;
  if (f.ant_games)
    return say([
      'Nikandros|' +
        pick('judge_end', [
          'Der Sieger der Spiele! Dein Name wird in Marmor gemeißelt. Zurzeit ist er mit Kreide vorgezeichnet.',
          'Gruon trainiert seit deinem Wurf jeden Tag. Er hat sogar aufgehört, Oliven zu essen. Fast.',
        ]),
    ]);
  ask(
    'Nikandros',
    'Du lebst ja noch! Lust auf die friedlichen Spiele? Drei Würfe mit dem Diskus. Wer Gruons 66 Meter übertrifft, gewinnt einen Preis.',
    ['Werfen!', 'Noch nicht'],
    (k) => {
      if (k === 0) openMinigame('disc', gamesWon);
      else say(['Nikandros|Dann wärm dich auf. Dehnen nicht vergessen!']);
    },
  );
}

/** Die Arena: drei Runden gegen Gladiatoren. */
function startArena() {
  game.arena = { wave: -1, ents: [], left: 0, rest: 0 };
  cheer(1);
  playScene('boss');
  game.shake = 0.3;
  sfx.door();
  nextWave();
}

function nextWave() {
  const a = game.arena;
  a.wave++;
  if (a.wave >= WAVES.length) return arenaWon();
  a.ents = WAVES[a.wave].map((t, i) => {
    const [x, y] = DOORS[i % DOORS.length];
    const e = mkEnemy(t, x * TS, y * TS);
    e.arena = 1;
    burst(e.x, e.y, '#e8d8a8', 10, 60);
    return e;
  });
  game.ents.push(...a.ents);
  a.left = a.ents.length;
  showBanner('Runde ' + (a.wave + 1) + ' von ' + WAVES.length);
  if (a.wave === WAVES.length - 1) a.help = 2.2;
}

/** Das Publikum tobt (`v` 0–1); render/arena.js lässt die Ränge aufspringen. */
function cheer(v) {
  game.crowd = Math.max(game.crowd || 0, v);
  sfx.crowd(v);
}

/** Fallgitter: zu während des Kampfs und solange Lio als Gefangener drinnen steht. Draußen bleibt er nie ausgesperrt. */
function gateTick(dt) {
  const w = game.world,
    f = game.S.flags,
    { gx0, gx1, bars } = ARENA,
    inside = game.P.y < (bars - 1) * TS && inArena(game.P.x / TS, game.P.y / TS),
    shut = inside && (!!game.arena || (!!f.an_spy && !f.an_arena));
  if (shut !== !!w.bars) {
    w.bars = shut;
    for (let x = gx0; x < gx1; x++) w.t[bars * w.w + x] = shut ? LM : SA;
    if (shut) game.shake = 0.2;
    sfx.door();
  }
  w.barsY = Math.max(0, Math.min(1, (w.barsY || 0) + (shut ? dt * 5 : -dt * 1.2)));
  game.crowd = Math.max(0, (game.crowd || 0) - dt * 0.45);
}

/** Jedes Bild: Ist die Welle besiegt? Bricht ab, wenn Lio fällt oder die Welt wechselt. */
export function arenaTick(dt = 1 / 60) {
  if (game.world?.id === 'anti') gateTick(dt);
  const a = game.arena;
  if (!a) return;
  if (a.help > 0 && !dlg) hoodHelps(a, dt);
  if (game.state === 'dead' || !game.world || game.world.id !== 'anti') return (game.arena = null);
  if (a.ents.some((e) => e.hp > 0 && !game.ents.includes(e))) return (game.arena = null);
  const left = a.ents.filter((e) => e.hp > 0).length;
  if (left < a.left) {
    a.left = left;
    cheer(left ? 0.6 : 1);
    // Atempause, bevor sich die Türen wieder öffnen
    if (!left) a.rest = a.wave < WAVES.length - 1 ? 1.4 : 0.1;
  }
  if (!left && (a.rest -= dt) <= 0) nextWave();
}

/** Letzte Runde: Ein Junge mit Kapuze (der dunkle Lio) fällt einen Gladiator und ist wieder fort (Story S4). */
function hoodHelps(a, dt) {
  a.help -= dt;
  const e = a.ents.find((x) => x.hp > 0);
  if (a.help > 0 || !e || game.state !== 'play') return;
  const n = {
    id: 'hood',
    name: 'Unbekannter',
    col: '#241c34',
    hair: '#120e1c',
    x: e.x / TS + 1,
    y: e.y / TS,
    guest: 1,
  };
  game.world.npcs.push(n);
  burst(n.x * TS, n.y * TS, '#7a3aa0', 20, 70);
  bark(n, 'Links!', 1.6);
  hitEnemy(e, 999, n.x * TS, n.y * TS, 'sword');
  game.S.flags.an_hood = 1;
  setTimeout(() => {
    burst(n.x * TS, n.y * TS, '#7a3aa0', 24, 80);
    game.over.npcs = game.over.npcs.filter((m) => m !== n);
  }, 1900);
}

function arenaWon() {
  const S = game.S,
    f = S.flags;
  game.arena = null;
  S.flags.an_arena = 1;
  sfx.flame();
  store();
  const { x, y } = ARENA;
  // Blumen von den Rängen
  for (let k = 0; k < 10; k++)
    burst((x - 6 + k * 1.3) * TS, (y - 3.4) * TS, k % 2 ? '#d8485a' : '#f2e6c8', 5, 40, 2, 2, 30);
  const fallen = { name: '', col: '#7a5a3a', hair: '#2a1c12', pose: 'lie' };
  // kurz stehen lassen, dann stehen Lio, Talia und der Richter gemeinsam im Bild
  beat(0.9, () =>
    stage(
      {
        x: x - 0.7,
        y,
        dir: 3,
        stay: 1,
        keep: ['judge', 'talia0'],
        move: { talia0: [x + 0.9, y - 0.1], judge: [x + 0.1, y - 2] },
        cast: [
          { ...fallen, id: 'x_g1', x: x - 3.4, y: y - 1 },
          { ...fallen, id: 'x_g2', x: x + 3.6, y: y - 0.7 },
        ],
      },
      (end) =>
        say(
          [
            '|Der letzte Gladiator sinkt in den Sand. Einen Atemzug lang ist es still. Dann brüllt die ganze Arena.',
            '|Talia lehnt sich auf ihren zerbeulten Schild. Sie blutet an der Schulter und tut, als wäre nichts.',
            f.an_hood
              ? 'Talia|Wer war der mit der Kapuze? Er hat gekämpft wie du. Genau wie du.'
              : 'Talia|Nicht schlecht für einen Besen.',
            'Nikandros|Ruhe! Der Spion lebt. Nach dem Gesetz urteilt jetzt der Rat.',
            'Nikandros|Geh zur Agora, Junge. Archontin Thea erwartet dich vor dem Tempel. Und lächle nicht. Das mag sie nicht.',
          ],
          () => end(),
        ),
    ),
  );
}

function talkThea() {
  const S = game.S,
    f = S.flags;
  if (!f.an_arena)
    return say([
      'Thea|Du bist der Fremde aus dem Wirbel. Der Rat darf erst urteilen, wenn die Arena gesprochen hat. So ist das Gesetz.',
    ]);
  if (!f.an_council) {
    f.an_council = 1;
    store();
    return say(
      [
        'Thea|Ich bin Thea, Archontin des Rates. Du hast die Arena überlebt – du bist frei. Aber nicht aus Mitleid.',
        'Thea|Unser Orakel Pythera sagt seit Wochen nur Untergang voraus. Gestern hat sie einen Namen geflüstert. Deinen.',
        '|„Darf ich um etwas bitten? Die Gladiatorin Talia hat mir in der Arena das Leben gerettet. Gebt ihr die Freiheit.“',
        'Thea|Kaum einen Tag hier und feilschst schon mit dem Rat. Gut. Talia ist frei.',
      ],
      () => {
        joinCompanion('talia');
        f.an_talia = 1;
        store();
        say(
          [
            'Talia|Frei. Und das erste, was ich mit meiner Freiheit mache, ist, einem Besen hinterherzulaufen. Großartig.',
            'Talia|Ich komme mit. Irgendwer muss dich ja am Leben halten.',
            'Thea|Pythera wartet an der Prachtstraße im Norden, vor dem Weg zum Tempelberg. Geh zu ihr.',
          ],
          morrhanArena,
        );
      },
    );
  }
  if (!S.done.labyr)
    return say([
      'Thea|' +
        pick('thea_wait', [
          'Pythera wartet im Norden, am Fuß des Tempelbergs.',
          'Seit die Orakelflamme grau brennt, streiten die Leute auf der Agora, ob sie fliehen sollen.',
          'Ich habe Angst, Lio. Eine Archontin darf das nicht sagen. Darum sage ich es nur dir.',
        ]),
    ]);
  if (!f.ant_end) return truthChoice();
  say([
    'Thea|' +
      pick('thea_end', [
        f.an_truth
          ? 'Die Agora ist ruhiger geworden. Die Leute fragen jetzt selbst, statt ein Orakel zu fragen.'
          : 'Die Stadt schläft wieder. Manchmal frage ich mich, ob das gut ist.',
        'Pimon will jetzt Orakel werden. Er sagt mir jeden Morgen das Wetter voraus. Er liegt meistens falsch.',
        'Erzähl mir von deiner Zeit! Gibt es dort einen Rat? Und ist er auch so langsam?',
      ]),
  ]);
}

/** Morrhan in der leeren Arena (Story S2): Er sagt Lio, was das Amulett nimmt. */
function morrhanArena() {
  const f = game.S.flags;
  if (f.an_mor) return;
  const [ax, ay] = [ARENA.x, ARENA.y + 1];
  stage(
    { x: ax, y: ay, night: 1, song: 'dread', cast: [{ ...MORRHAN, x: ax, y: ay - 1.9 }] },
    (end) => {
      say(
        [
          '|In der Nacht weckt dich ein Lied. Es kommt aus der leeren Arena.',
          '|Morrhan sitzt im Sand und summt vor sich hin. ♪ ♪ ♪ ♪',
          '|Miras Töne. Er hört auf, als er dich sieht.',
          'Morrhan|Setz dich ruhig. Heute tue ich dir nichts. Du machst das gut, Junge.',
        ],
        () =>
          say(
            [
              'Morrhan|Hast du dich nie gefragt, woher das Amulett sein Licht nimmt, wenn du jemanden rettest?',
              'Morrhan|Es nimmt das hellste, das du hast. Deine Schwester. Ein Mensch gerettet, eine Erinnerung weniger.',
              'Morrhan|Frag das Orakel. Ich lüge dich nicht an. Das habe ich nur einmal getan. Bei meiner Tochter.',
            ],
            () =>
              ask(
                'Morrhan',
                'Du würdest für sie auch alles auslöschen. Sag nicht, dass es anders ist.',
                [
                  { t: '„Ich bin nicht wie du.“', tone: 'hart' },
                  { t: '„Wie hieß sie?“', tone: 'mit' },
                ],
                (k) => {
                  f.an_mor = f.mem_known = 1;
                  choose('an_mor', k, {
                    t: 'In der leeren Arena von Aurelia saß Morrhan. Er erklärte dir, was das Retten kostet.',
                    k:
                      k === 0
                        ? 'Du hast gesagt, du bist nicht wie er.'
                        : 'Du hast nach seiner Tochter gefragt.',
                    tone: k === 0 ? 'hart' : 'mit',
                    npc: 'morrhan',
                  });
                  consequence(
                    'an_mor',
                    'Jede Rettung nimmt Mira eine Erinnerung. Die Muscheln können sie festhalten.',
                  );
                  store();
                  say(
                    [
                      k === 0
                        ? 'Morrhan|Das habe ich auch gesagt. Am Anfang.'
                        : 'Morrhan|… Nova. Das hat mich lange keiner mehr gefragt. Sie hat Steine gesammelt. Sterne, hat sie gesagt.',
                      '|Er steht auf und klopft sich den Sand vom Mantel. Dann ist er fort.',
                      '|Muscheln vergessen das Meer nie, sagt Mira immer. Vielleicht vergessen sie auch sonst nichts.',
                    ],
                    () => end(),
                  );
                },
              ),
          ),
      );
    },
  );
}

/** Erste Begegnung mit Pythera: Sie kennt Lio, Lumera und Mira. */
function talkPythera() {
  const f = game.S.flags;
  if (!f.an_council)
    return say([
      'Pythera|(Sie sieht durch dich hindurch.) Noch nicht. Erst muss der Sand sprechen.',
    ]);
  if (!f.an_oracle) {
    f.an_oracle = 1;
    store();
    return say([
      '|Eine Frau in weißem Gewand. Ihre Augen glimmen violett, wie Morrhans Augen in der Nacht der Leere.',
      'Pythera|Lio. Ich sehe ein Mädchen mit Muscheln in der Hand. Mira. Ich sehe sie zweimal. Unter zwei Himmeln.',
      'Pythera|Ich sehe jede Zukunft, gleichzeitig. Es ist so laut. Am Ende musst du geben, was du am meisten liebst – oder …',
      '|Sie bricht ab, die Hände an den Schläfen. „Geh ins Archiv bei der Agora. Frag Kleon nach dem Orden der Glut.“',
    ]);
  }
  if (Object.keys(game.S.bless).length) return oracleRebless('Pythera');
  say([
    pick('pyth_wait', [
      'Pythera|Das Archiv. Kleon. Geh.',
      'Pythera|Ich sehe dich im Archiv. Ich sehe dich nicht im Archiv. Beides ist wahr. Geh hin.',
    ]),
  ]);
}

/**
 * Das Orakel kehrt einen Flammensegen um (#100): statt des gewählten gilt der andere. Zur Wahl
 * stehen die drei zuletzt gewählten; „Nein“ steht vorn, damit schnelles Tippen nichts ändert (#46).
 */
function oracleRebless(who) {
  const S = game.S,
    c = reblessCost();
  const mine = BLESSINGS.filter((b) => S.bless[b.at] !== undefined).slice(-3);
  const tx =
    who === 'Pimon'
      ? `Ich bin jetzt das Orakel! Ich kann einen Segen umdrehen. Kostet ${c} Funken. Für Honigkuchen.`
      : `Ich sehe den Weg, den du nicht gewählt hast. Einen Segen kann ich umkehren, für ${c} Funken.`;
  ask(
    who,
    tx,
    ['Nein', ...mine.map((b) => `${b.opts[S.bless[b.at]].n} → ${b.opts[1 - S.bless[b.at]].n}`)],
    (k) => {
      if (!k) return say([`${who}|Dann bleibt es, wie es ist.`]);
      if (S.sparks < c) return say([`${who}|Dafür brauchst du ${c} Funken.`]);
      const b = mine[k - 1];
      S.sparks -= c;
      chooseBlessing(b.at, 1 - S.bless[b.at]);
      store();
      sfx.secret();
      burst(game.P.x, game.P.y, '#cfe8ff', 24, 90);
      say([
        who === 'Pimon'
          ? 'Pimon|Uuuund … umgedreht! Hat geklappt? Hat geklappt! Ich sag es keinem, wie.'
          : 'Pythera|Es ist getan. Was du hattest, ist fort. Das andere gehört jetzt dir.',
        `|Neuer Segen: ${b.opts[S.bless[b.at]].n}.`,
      ]);
    },
  );
}

/** Kleon im Tempelarchiv: das Bild des Ordensgründers, dann versiegelt Pythera den Tempel. */
function talkKleon() {
  const S = game.S,
    f = S.flags;
  if (!f.an_oracle)
    return say([
      pick('kleon_early', [
        'Kleon|Das Archiv der Stadt. Schriftrollen, Tafeln, Staub. Vor allem Staub.',
        'Kleon|Ich hüte das Wissen von dreihundert Jahren. Gelesen hat es niemand.',
      ]),
    ]);
  if (f.an_sealed)
    return say([
      pick('kleon_after', [
        'Kleon|Der Orden der Glut. Gegründet hier, in Aurelia. Und dann verschwunden. Seltsame Leute.',
        'Kleon|Das Bild? Es hängt seit Gründung des Archivs da. Niemand weiß, wer es gemalt hat.',
      ]),
    ]);
  riddle('caskets', orderScroll);
}

/** Die Rolle des Ordens: Bricius, das Beben und die graue Flamme. */
function orderScroll() {
  say(
    [
      'Kleon|Hier. Bricius, sein Gründer. Er schwor, die Flammen zu hüten, durch alle Zeiten.',
      '|Der Mann auf dem Bild trägt einen schwarzen Mantel. Und eine dunkle Brille, die es in dieser Zeit nicht geben kann. Du kennst diese Brille.',
    ],
    () => {
      // der Blick geht wirklich auf den Berg (#106)
      const at = game.over.lm.find((l) => l.k === 'labyrinth');
      game.stageFocus = { x: (at.x + 4.5) * 16, y: at.y * 16, low: (at.y + 2) * 16 };
      // Kamera fährt hin, dann das Beben, dann erst wird gesprochen
      beat(1.3, () => {
        game.oracleGrey = 1;
        game.shake = 0.6;
        sfx.bomb();
        beat(1.1, () =>
          say(['|Da bebt der Boden. Vom Berg her ein Donnern, dann Stille.'], () => {
            game.stageFocus = null; // zurück zu Kleon
            say(
              ['Kleon|Die Orakelflamme … Hast du das gesehen? Oben auf dem Berg. Sie ist grau!'],
              sealTemple,
            );
          }),
        );
      });
    },
  );
}

function sealTemple() {
  const S = game.S,
    f = S.flags;
  f.an_sealed = 1;
  for (const [x, y] of ANTI_GATE) setTile(game.over, x, y, MAR);
  game.shake = 0.5;
  sfx.flame();
  store();
  const lines = [
    '|Pythera hat den Tempel versiegelt. Das Bronzetor zum Tempelberg steht offen – niemand bewacht es mehr.',
  ];
  if (f.kroh_saved && !f.an_path) {
    f.an_path = 1;
    S.shards += 1;
    S.sparks = Math.min(9999, S.sparks + 40);
    store();
    lines.push(
      '|Am Tor entdeckst du Zeichen im Fels: Bärenpfoten, tief eingeritzt. Krohs Zeichen – seine Nachfahren haben sie hinterlassen.',
      '|Sie führen zu einer Nische hinter dem Tor. Darin: ein Lichtsplitter und 40 Funken. Und eine geritzte Flamme.',
    );
  }
  say(lines);
}

/** Nach dem Bronzekoloss: Pythera und ihr Schattenkern. */
export function pytheraScene(done) {
  const S = game.S;
  bossStage([{ id: 'pythera', x: 1, pose: 'kneel', core: 1 }], (act) => {
    say(
      [
        '|Der Bronzekoloss zerspringt in tausend Scherben. Dahinter kniet Pythera vor der grauen Flamme.',
        '|In ihrer Brust pocht ein schwarzer Kern. Ihre Augen flackern, als sähe sie hundert Dinge auf einmal.',
        'Pythera|Ich wollte den Krieg verhindern. Ich habe ihn nicht kommen sehen. Tausende … und ich habe nichts gesehen.',
        'Pythera|Dann kam der Mann in Schwarz. Er hat mir alle Zukünfte geschenkt. Alle. Ich kann sie nicht mehr abstellen.',
        S.flags.mem_known
          ? 'Pythera|Er hat dir gesagt, was ich koste. Es stimmt. Hör mir zu … oder lass mich, für sie. Ich wäre dir nicht böse.'
          : 'Pythera|Die Prophezeiung … sie ist noch nicht fertig. Hör mir zu. Oder mach, dass es aufhört.',
      ],
      () =>
        ask(
          '',
          'Der Kern pocht. Du kannst ihn zerschlagen und ihre Qual beenden – oder ihr zuhören, bis sie fertig ist.' +
            priceHint('pyth'),
          [
            { t: 'Den Kern zerschlagen', tone: 'hart' },
            { t: 'Ihr zuhören, bis sie fertig ist', tone: 'still' },
          ],
          (k) => {
            S.flags.an_pyth = 1;
            choose('an_pyth', k, {
              t: 'Pythera, das Orakel, trug einen Schattenkern. Sie sah alle Zukünfte auf einmal.',
              k:
                k === 0
                  ? 'Du hast den Kern zerschlagen.'
                  : 'Du hast ihr zugehört, bis sie fertig war.',
              tone: k === 0 ? 'hart' : 'still',
              shadow: k === 0 ? 2 : 0,
              light: k === 1 ? 2 : 0,
              npc: 'pythera',
            });
            if (k === 0) {
              S.flags.pyth_dead = 1;
              consequence(
                'an_pyth',
                'Pythera ist tot. Ihre Prophezeiung ist unvollständig geblieben: „Am Ende musst du geben, was du am meisten liebst …“',
              );
            } else {
              S.flags.pyth_saved = S.flags.an_proph = 1;
              consequence(
                'an_pyth',
                'Pythera lebt. Du kennst die ganze Prophezeiung: „Am Ende musst du geben, was du am meisten liebst – oder nehmen, was nie geschehen durfte.“',
              );
            }
            store();
            act('pythera', k === 0 ? { core: 0, pose: 'lie', y: 0.2, alpha: 0.6 } : { core: 0 });
            say(
              k === 0
                ? [
                    '|Du schlägst zu. Der Kern zerspringt. Pythera sinkt zur Seite, und zum ersten Mal sieht sie ruhig aus.',
                    'Pythera|Still … endlich …',
                    '|Sie atmet nicht mehr. Was sie noch sagen wollte, nimmt sie mit.',
                  ]
                : [
                    '|Du setzt dich zu ihr auf den kalten Boden. Der Kern zischt, Schatten kriechen über deine Hände. Du bleibst.',
                    'Pythera|Am Ende musst du geben, was du am meisten liebst …',
                    'Pythera|… oder nehmen, was nie geschehen durfte.',
                    '|Der Kern zerfällt zu Asche. Pythera weint. Dann schläft sie ein, mitten in der grauen Flamme, die langsam wieder golden wird.',
                  ],
              () => {
                const page = () =>
                  diaryPage(
                    2,
                    done,
                    '|Zwischen den Scherben des Kolosses liegt ein Blatt Papier, glatt und weiß. In dieser Zeit schreibt man auf Wachs und Pergament.',
                  );
                if (k === 0) page();
                else payPrice('pyth', page);
              },
            );
          },
        ),
    );
  });
}

/** Zurück bei Thea: Sagt Lio dem Volk die Wahrheit über das Orakel? */
function truthChoice() {
  const S = game.S,
    f = S.flags;
  say(
    [
      'Thea|Die Orakelflamme brennt wieder. Das Volk jubelt. Aber sie wollen wissen, was mit Pythera geschehen ist.',
      'Thea|Wenn sie erfahren, dass ihr Orakel einem Fremden in Schwarz gedient hat … dann glaubt niemand mehr an irgendetwas.',
      'Thea|Du hast es gesehen, Lio. Du entscheidest, was sie hören.',
    ],
    () =>
      ask(
        'Thea',
        'Was sagst du dem Volk auf der Agora?',
        [
          { t: 'Die Wahrheit über das Orakel', tone: 'ehrlich' },
          { t: 'Schweigen und Frieden lassen', tone: 'still' },
        ],
        (k) => {
          choose('an_truth', k, {
            t: 'Das Volk von Aurelia wollte wissen, was mit dem Orakel geschehen war.',
            k: k === 0 ? 'Du hast ihnen die Wahrheit gesagt.' : 'Du hast geschwiegen.',
            tone: k === 0 ? 'ehrlich' : 'still',
            light: k === 0 ? 1 : 0,
            npc: 'thea',
          });
          if (k === 0) {
            f.an_truth = f.talia_hurt = 1;
            consequence(
              'an_truth',
              'Aufruhr auf der Agora. Talia hat dich mit ihrem Schild gedeckt und wurde schwer verletzt. Sie wird nie mehr ganz so stark sein.',
            );
          } else {
            f.an_silent = 1;
            consequence(
              'an_truth',
              f.pyth_saved
                ? 'Frieden in Aurelia. Pythera wurde in aller Stille verbannt. Niemand hat erfahren, warum.'
                : 'Frieden in Aurelia. Niemand hat erfahren, was das Orakel wirklich war.',
            );
          }
          finish(k);
        },
      ),
  );
}

function finish(k) {
  const S = game.S,
    f = S.flags;
  f.ant_end = 1;
  S.sparks = Math.min(9999, S.sparks + 80);
  S.shards += 1;
  sfx.secret();
  store();
  const story =
    k === 0
      ? [
          '|Du stehst auf den Stufen des Tempels und erzählst alles. Vom Mann in Schwarz, vom Kern, von Pythera.',
          '|Erst Stille. Dann Geschrei. Jemand wirft einen Stein, dann noch einer. Die Menge drängt die Stufen hinauf.',
          '|Talia reißt den Schild hoch und stellt sich vor dich. Ein Speer trifft sie an der Schulter.',
          'Talia|Geht … schon. Ist nur eine Schulter. Ich hab noch eine.',
          '|Als die Wache die Agora räumt, lehnt Talia blass an einer Säule. Die Wunde wird heilen. Ganz verschwinden wird sie nie.',
        ]
      : [
          '|Du sagst dem Volk, das Orakel sei erschöpft und ruhe sich aus. Die Menge jubelt und zieht weiter.',
          f.pyth_saved
            ? '|In der Nacht bringt die Wache Pythera aus der Stadt. Ein Karren, kein Abschied. Sie sieht sich nicht um.'
            : '|Niemand fragt nach. Ein neues Orakel wird gewählt. Es sagt gutes Wetter voraus.',
          'Talia|Lügen ist manchmal klüger als ehrlich sein. Mir gefällt es trotzdem nicht.',
        ];
  say([
    ...story,
    'Thea|Nimm diese 80 Funken und einen Lichtsplitter aus dem Tempelschatz. Mehr kann Aurelia dir nicht geben.',
    'Thea|Der Strudel ruft dich weiter. Möge die Zeit freundlicher zu dir sein als zu uns.',
    '|Kapitel 2 ist abgeschlossen. Der Zeitstrudel führt dich jetzt weiter zur Seefahrt.',
  ]);
}

/** Mara: Markt mit Oliven, Tonbomben und Bronzepfeilen. */
function talkMara() {
  const S = game.S;
  shop(
    'Mara',
    pick('mara_hi', [
      `Frisch vom Markt! Du hast ${S.sparks} Funken. Was darf es sein?`,
      `Oliven, Ton, Bronze – alles da! ${S.sparks} Funken in der Tasche?`,
    ]),
    [
      { t: 'Oliven und Brot (heilt viel)', c: 5, fn: () => heal(0.35), got: 'Geheilt' },
      S.items.bombs && {
        t: '5 Tonbomben',
        c: 15,
        full: () => S.bombs >= stat.maxBombs(),
        fn: () => (S.bombs = Math.min(stat.maxBombs(), S.bombs + 5)),
        got: '+5 Bomben',
      },
      S.items.bow && {
        t: '10 Bronzepfeile',
        c: 15,
        full: () => S.arrows >= stat.maxArrows(),
        fn: () => (S.arrows = Math.min(stat.maxArrows(), S.arrows + 10)),
        got: '+10 Pfeile',
      },
      small('mara'),
      {
        t: 'Nur schauen',
        act: () =>
          say([
            'Mara|Schauen kostet nichts. Noch nicht. Der Rat denkt über eine Schausteuer nach.',
          ]),
      },
    ].filter(Boolean),
    { poor: 'Das reicht nicht, mein Freund. Auf der Agora wird nicht angeschrieben.' },
  );
}

/** Sophron stellt drei Rätsel. Wer alle löst, bekommt einmalig 30 Funken. */
const RIDDLES = [
  {
    q: 'Was wird nass, während es trocknet?',
    a: ['Die Sonne', 'Ein Handtuch', 'Der Wind'],
    ok: 1,
  },
  {
    q: 'Morgens geht es auf vier Beinen, mittags auf zwei, abends auf drei. Was ist es?',
    a: ['Der Mensch', 'Ein Hund', 'Ein Tisch'],
    ok: 0,
  },
  {
    q: 'Je mehr du davon wegnimmst, desto größer wird es. Was ist es?',
    a: ['Ein Berg', 'Ein Kuchen', 'Ein Loch'],
    ok: 2,
  },
];

function talkSophron() {
  const S = game.S;
  if (S.flags.ant_quiz && gossipTurn('sophron')) return;
  if (S.flags.ant_quiz)
    return say([
      'Sophron|' +
        pick('sophron_end', [
          'Ich weiß, dass ich nichts weiß. Aber du weißt erstaunlich viel.',
          'Denken ist wie Laufen: Wer es übt, kommt weiter. Wer es nicht übt, kommt zu Mara.',
          'Wenn ein Baum im Olivenhain umfällt und keiner hört es – ist Pimon dann trotzdem schuld?',
        ]),
    ]);
  const step = (i) => {
    if (i >= RIDDLES.length) {
      S.flags.ant_quiz = 1;
      S.sparks = Math.min(9999, S.sparks + 30);
      sfx.secret();
      store();
      return say([
        'Sophron|Alle drei gelöst! Du denkst wie ein Philosoph. Und läufst wie ein Athlet. Beunruhigend.',
        '|Du erhältst 30 Funken.',
      ]);
    }
    const r = RIDDLES[i];
    ask('Sophron', `Rätsel ${i + 1}: ${r.q}`, r.a, (k) => {
      if (k === r.ok) {
        sfx.pick();
        step(i + 1);
      } else
        say(['Sophron|Hm. Eine mutige Antwort. Leider falsch. Denk in Ruhe nach und komm wieder.']);
    });
  };
  say(
    [
      'Sophron|Ah, ein Fremder mit Fragen im Gesicht. Ich bin Sophron. Ich stelle lieber Fragen, als sie zu beantworten.',
      'Sophron|Löse meine drei Rätsel, und ich gebe dir etwas für deinen Beutel.',
    ],
    () => step(0),
  );
}

/** Die Spiele sind gewonnen: Lorbeer und Funken für Lio. */
function gamesWon() {
  const S = game.S;
  S.flags.ant_games = 1;
  S.sparks = Math.min(9999, S.sparks + 40);
  sfx.flame();
  store();
  say([
    'Nikandros|Neuer Rekord! Der Sieger der Spiele heißt … äh … der Spion! Der ehemalige Spion.',
    'Gruon|Nicht schlecht! Aber nächstes Mal werfe ich mit links. Ich bin nämlich Linkshänder. Glaube ich.',
    '|Du erhältst einen Lorbeerkranz und 40 Funken.',
  ]);
}
