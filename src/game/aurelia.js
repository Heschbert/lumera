/**
 * Aurelia nach der Arena (Kapitel 2): Pythera in ihrem Heiligtum, Kleons Archiv im Tempel mit dem Bild des
 * Ordensgründers, und das Volk auf der Agora, das hören will, was mit dem Orakel geschehen ist.
 */
import { playScene, sfx } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { burst } from '../entities/combat.js';
import { setTile } from '../render/chunks.js';
import { ask, say } from '../ui/dialog.js';
import { ANTI_GATE } from '../world/anti.js';
import { ARCHIVE_DOOR, CROWD, ORACLE, SCROLLS, SHRINE } from '../world/aurelia.js';
import { MAR } from '../world/tiles.js';
import { beat, fadeActor, glide } from './beat.js';
import { choose, consequence } from './choices.js';
import { enterWorld, transition } from './flow.js';
import { pick } from './house.js';
import { BLESSINGS, chooseBlessing, reblessCost } from './progress.js';
import { riddle } from './riddles.js';
import { stage } from './stage.js';

// ---------- Heiligtum ----------
/** Erste Begegnung mit Pythera: Sie kennt Lio, Lumera und Mira. Was sie sieht, steht im Rauch (`game.vision`). */
export function talkPythera() {
  const f = game.S.flags;
  if (!f.an_council)
    return say([
      'Pythera|(Sie sieht durch dich hindurch.) Noch nicht. Erst muss der Sand sprechen.',
    ]);
  if (!f.an_oracle) return vision();
  if (Object.keys(game.S.bless).length) return oracleRebless('Pythera');
  say([
    pick('pyth_wait', [
      'Pythera|Das Archiv. Kleon. Geh.',
      'Pythera|Ich sehe dich im Archiv. Ich sehe dich nicht im Archiv. Beides ist wahr. Geh hin.',
    ]),
  ]);
}

function vision() {
  const x = SHRINE.cx,
    see = (k) => (game.vision = { k, t: game.tm });
  game.stageFocus = { x: x * TS, y: 23 * TS, low: 25.4 * TS, head: 19.4 * TS, zoom: 1 };
  playScene('dread');
  glide(game.P, x - 1.6, ORACLE.y + 0.9, 0.9);
  beat(1.5, () => {
    game.P.dir = 1;
    say(
      [
        '|Rauch steigt aus einem Spalt im Fels. Davor eine Frau in weißem Gewand. Ihre Augen glimmen violett, wie Morrhans Augen in der Nacht der Leere.',
      ],
      () => {
        see('mira');
        beat(1.6, () =>
          say(
            [
              'Pythera|Lio. Ich sehe ein Mädchen mit Muscheln in der Hand. Mira. Ich sehe sie zweimal. Unter zwei Himmeln.',
            ],
            () => {
              see('many');
              beat(1.4, () =>
                say(
                  [
                    'Pythera|Ich sehe jede Zukunft, gleichzeitig. Es ist so laut. Am Ende musst du geben, was du am meisten liebst – oder …',
                  ],
                  () => {
                    game.vision = null;
                    game.shake = 0.25;
                    beat(0.9, () =>
                      say(
                        [
                          '|Sie bricht ab, die Hände an den Schläfen. „Geh ins Archiv, im Tempel an der Agora. Frag Kleon nach dem Orden der Glut.“',
                        ],
                        () => {
                          game.S.flags.an_oracle = 1;
                          store();
                          game.stageFocus = null;
                          playScene(null);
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
  });
}

/**
 * Das Orakel kehrt einen Flammensegen um (#100): statt des gewählten gilt der andere. Zur Wahl
 * stehen die drei zuletzt gewählten; „Nein“ steht vorn, damit schnelles Tippen nichts ändert (#46).
 */
export function oracleRebless(who) {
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

// ---------- Tempelarchiv ----------
/** Kleon: das Bild des Ordensgründers, dann versiegelt Pythera den Tempel. */
export function scrollsTalk() {
  const f = game.S.flags;
  if (!f.an_oracle)
    return say([
      pick('kleon_early', [
        'Kleon|Das Archiv der Stadt. Schriftrollen, Tafeln, Staub. Vor allem Staub.',
        'Kleon|Ich hüte das Wissen von dreihundert Jahren. Gelesen hat es niemand.',
        'Kleon|Pssst. Die Rollen schlafen.',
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

/** Etwas im Archiv ansehen (`scrolls:<was>`). */
export function scrollsLook(k) {
  const f = game.S.flags;
  if (k === 'caskets' && f.an_oracle && !f.an_sealed) return scrollsTalk();
  say([
    {
      rolls:
        '|Hunderte Rollen, jede mit einem Wachssiegel. „Ernte“, „Kriege“, „Ernte“, „Kriege“. Dazwischen einmal „Honigkuchen“.',
      painting: f.an_sealed
        ? '|Bricius, Gründer des Ordens der Glut. Schwarzer Mantel, dunkle Brille. Die Farbe ist älter als die Stadt.'
        : '|Ein großes Bild, mit einem Tuch verhängt. Kleon räuspert sich, sobald du die Hand hebst.',
      names:
        '|Tafeln mit den Namen der Gefallenen. Die letzte Reihe ist noch leer. Jemand hat sie schon glatt geschliffen.',
      caskets:
        '|Drei Schatullen: Bronze, Holz und Ton. Auf jeder steht ein Satz, und nicht jeder Satz ist wahr.',
      fire:
        f.an_sealed && !game.S.done.labyr
          ? '|Das Feuer brennt grau. Es wärmt nicht mehr.'
          : '|Ein ruhiges, goldenes Feuer. „Entzündet an der Orakelflamme“, steht am Rand der Schale.',
      desk: '|Kleons Pult. Unter der Lupe liegt eine Rolle mit einem Honigfleck, genau auf dem Wort „ewig“.',
    }[k],
  ]);
}

/** Die Rolle des Ordens: Das Tuch fällt, dann das Beben und die graue Flamme. */
function orderScroll() {
  const w = game.world,
    x = SCROLLS.x * TS,
    kleon = w.npcs.find((n) => n.id === 'kleon');
  game.stageFocus = { x, y: 4 * TS, low: 3 * TS, head: -0.9 * TS, zoom: 1.2 };
  glide(kleon, SCROLLS.x + 2, 4.7, 1);
  glide(game.P, SCROLLS.x, 4.9, 1.2);
  beat(1.5, () => {
    game.P.dir = 1;
    say(
      ['Kleon|Hier. Bricius, sein Gründer. Er schwor, die Flammen zu hüten, durch alle Zeiten.'],
      () => {
        game.unveil = game.tm;
        sfx.door();
        beat(1.7, () =>
          say(
            [
              '|Der Mann auf dem Bild trägt einen schwarzen Mantel. Und eine dunkle Brille, die es in dieser Zeit nicht geben kann. Du kennst diese Brille.',
            ],
            greyFire,
          ),
        );
      },
    );
  });
}

/** Das Feuer im Archiv stammt von der Orakelflamme: Es wird grau, und draußen auf dem Berg auch. */
function greyFire() {
  const at = [SCROLLS.x * TS, (SCROLLS.fy + 0.2) * TS];
  game.stageFocus = { x: at[0], y: at[1], low: at[1], zoom: 1.2 };
  game.P.dir = 0;
  beat(1, () => {
    game.oracleGrey = 1;
    game.shake = 0.6;
    sfx.bomb();
    burst(at[0], at[1] - 8, '#9a94a4', 26, 50, 1.2, 2, -14);
    beat(1.2, () =>
      say(
        [
          '|Der Boden bebt, Staub rieselt aus den Regalen. Das Feuer in der Schale brennt plötzlich grau.',
          'Kleon|Diese Flamme wurde an der Orakelflamme entzündet. Wenn sie grau ist … Lio! Der Berg!',
        ],
        () =>
          transition(() => {
            enterWorld(game.over, ARCHIVE_DOOR.x, ARCHIVE_DOOR.y + 0.4, 1);
            store();
            const lb = game.over.lm.find((l) => l.k === 'labyrinth');
            game.stageFocus = { x: (lb.x + 4.5) * TS, y: lb.y * TS, low: (lb.y + 2) * TS };
            beat(1.6, () =>
              say(
                ['|Über dem Tempelberg donnert es, dann Stille. Auch die Orakelflamme ist grau.'],
                sealTemple,
              ),
            );
          }, 1),
      ),
    );
  });
}

/** Das Bronzetor fährt auf: Man sieht es, bevor davon die Rede ist. */
function sealTemple() {
  const S = game.S,
    f = S.flags,
    [gx, gy] = ANTI_GATE[1];
  game.stageFocus = { x: (gx + 0.5) * TS, y: (gy + 1) * TS, low: (gy + 1.5) * TS };
  const lines = [
    '|Pythera hat den Tempel versiegelt. Das Bronzetor zum Tempelberg steht offen – niemand bewacht es mehr.',
  ];
  if (f.kroh_saved && !f.an_path) {
    f.an_path = 1;
    S.shards += 1;
    S.sparks = Math.min(9999, S.sparks + 40);
    lines.push(
      '|Am Tor entdeckst du Zeichen im Fels: Bärenpfoten, tief eingeritzt. Krohs Zeichen – seine Nachfahren haben sie hinterlassen.',
      '|Sie führen zu einer Nische hinter dem Tor. Darin: ein Lichtsplitter und 40 Funken. Und eine geritzte Flamme.',
    );
  }
  f.an_sealed = 1;
  store();
  game.gateT = Infinity;
  beat(1.3, () => {
    for (const [x, y] of ANTI_GATE) setTile(game.over, x, y, MAR);
    game.gateT = game.tm;
    game.shake = 0.5;
    sfx.flame();
    beat(1.8, () => say(lines, () => (game.stageFocus = null)));
  });
}

// ---------- Agora ----------
const mob = () => game.world.npcs.filter((n) => n.id.startsWith('volk'));
/** Etwas fliegt in hohem Bogen von a nach b (Felder); gezeichnet in render/aurelia.js. */
function hurl(k, a, b, d) {
  (game.thrown ||= []).push({ k, a, b, d, t: game.tm });
}

/** Zurück bei Thea: Auf den Stufen des Tempels entscheidet Lio, was das wartende Volk hört. */
export function truthChoice() {
  const x = ARCHIVE_DOOR.x,
    y = ARCHIVE_DOOR.y;
  stage(
    {
      x,
      y,
      dir: 0,
      keep: ['thea', ...CROWD.map((n) => n.id)],
      move: { thea: [x - 1.7, y + 0.1] },
      cast: [
        { id: 'talia0', name: 'Talia', col: '#a83a2a', hair: '#2a1c12', x: x + 2, y: y + 0.2 },
      ],
    },
    (end) => {
      // Lio oben auf den Stufen, davor die Menge
      game.stageFocus = { x: x * TS, y: (y + 2) * TS, low: (y + 3.1) * TS, zoom: 0.9 };
      say(
        [
          'Thea|Die Orakelflamme brennt wieder golden. Und jetzt sind sie alle gekommen. Sie wollen wissen, was mit Pythera geschehen ist.',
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
            (k) => decide(k, end),
          ),
      );
    },
  );
}

function decide(k, end) {
  const S = game.S,
    f = S.flags;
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
  // Erst sichern, dann die Szene: Die Menge bleibt trotzdem bis zum Schluss stehen
  const crowd = mob();
  crowd.forEach((n) => delete n.until);
  f.ant_end = 1;
  S.sparks = Math.min(9999, S.sparks + 80);
  S.shards += 1;
  store();
  const close = () => {
    crowd.forEach((n) => (n.until = 'ant_end'));
    say([
      'Thea|Nimm diese 80 Funken und einen Lichtsplitter aus dem Tempelschatz. Mehr kann Aurelia dir nicht geben.',
      'Thea|Der Strudel ruft dich weiter. Möge die Zeit freundlicher zu dir sein als zu uns.',
      '|Kapitel 2 ist abgeschlossen. Der Zeitstrudel führt dich jetzt weiter zur Seefahrt.',
    ]);
    sfx.secret();
  };
  if (k === 0) riot(crowd, () => end(close));
  else silence(crowd, end, close);
}

/** Alle gehen zur Seite ab und verschwinden. */
function disperse(crowd) {
  crowd.forEach((n, i) => {
    delete n.hop;
    n.dir = 0;
    glide(n, n.x + (n.x < ARCHIVE_DOOR.x ? -2.6 : 2.6), n.y + 2 + (i % 3) * 0.5, 1.8);
    fadeActor(n, 0.01, 1.6);
  });
}

/** Die Wahrheit: Stille, Steine, ein Speer – und Talias Schild. */
function riot(crowd, next) {
  const x = ARCHIVE_DOOR.x,
    y = ARCHIVE_DOOR.y,
    talia = game.world.npcs.find((n) => n.guest && n.id === 'talia0');
  const stone = (i) =>
    hurl('stone', [crowd[i].x, crowd[i].y - 0.8], [x + (i % 3) * 0.7 - 0.7, y - 0.2], 0.75);
  say(
    [
      '|Du stehst auf den Stufen des Tempels und erzählst alles. Vom Mann in Schwarz, vom Kern, von Pythera.',
    ],
    () =>
      beat(1.6, () => {
        playScene('dread');
        crowd.forEach((n) => (n.hop = 0.7));
        sfx.crowd(1.6);
        say(['|Erst Stille. Dann Geschrei.'], () => {
          crowd.forEach((n) => glide(n, n.x + (x - n.x) * 0.08, n.y - 0.75, 1.4));
          [2, 11, 5].forEach((i, n) => beat(n ? 0.35 : 0.1, () => stone(i)));
          beat(0.6, () => {
            sfx.place();
            glide(talia, x + 0.1, y + 0.75, 0.55);
            talia.shield = 1;
            say(
              [
                '|Steine fliegen. Die Menge drängt die Stufen hinauf. Talia reißt den Schild hoch und stellt sich vor dich.',
              ],
              () => {
                [8, 1].forEach((i, n) => beat(n ? 0.3 : 0.1, () => stone(i)));
                beat(0.4, () => {
                  hurl('spear', [x + 6.4, y + 3], [talia.x + 0.3, talia.y - 0.3], 0.5);
                  beat(0.5, () => {
                    game.shake = 0.35;
                    sfx.hit({ kb: 2 });
                    burst(talia.x * TS, talia.y * TS - 5, '#a01c24', 14, 50, 0.7);
                    Object.assign(talia, { hurt: 1, shield: 0, pose: 'kneel' });
                    crowd.forEach((n) => delete n.hop);
                    beat(1.3, () => {
                      playScene('grief');
                      say(
                        [
                          '|Ein Speer trifft sie an der Schulter. Auf einmal ist es ganz still.',
                          'Talia|Geht … schon. Ist nur eine Schulter. Ich hab noch eine.',
                        ],
                        () => {
                          disperse(crowd);
                          hurl('sandal', [x + 1.7, y + 2.1], [x + 1.7, y + 2.1], 0.01);
                          beat(2, () =>
                            say(
                              [
                                '|Die Agora ist leer. Zwischen den Steinen liegt eine Sandale. Die Wunde wird heilen. Ganz verschwinden wird sie nie.',
                              ],
                              next,
                            ),
                          );
                        },
                      );
                    });
                  });
                });
              },
            );
          });
        });
      }),
  );
}

/** Schweigen: Jubel am Tag, und in der Nacht ein Karren. */
function silence(crowd, end, close) {
  const f = game.S.flags,
    x = ARCHIVE_DOOR.x,
    y = ARCHIVE_DOOR.y;
  say(['|Du sagst dem Volk, das Orakel sei erschöpft und ruhe sich aus.'], () => {
    crowd.forEach((n) => (n.hop = 1));
    sfx.crowd(1.4);
    for (let i = 0; i < 4; i++)
      burst(
        (x - 4 + i * 2.6) * TS,
        (y + 1.6) * TS,
        i % 2 ? '#e0b040' : '#7ac050',
        12,
        46,
        1.6,
        2,
        18,
      );
    beat(1.8, () =>
      say(['|Die Menge jubelt. Dann geht sie nach Hause.'], () => {
        disperse(crowd);
        beat(2, () => {
          if (f.pyth_saved) return end(() => cartNight(close), true);
          say(
            [
              '|Niemand fragt nach. Ein neues Orakel wird gewählt. Es sagt gutes Wetter voraus.',
              'Talia|Lügen ist manchmal klüger als ehrlich sein. Mir gefällt es trotzdem nicht.',
            ],
            () => end(close),
          );
        });
      }),
    );
  });
}

/** In der Nacht bringt die Wache Pythera aus der Stadt. */
function cartNight(close) {
  const x = ARCHIVE_DOOR.x,
    y = ARCHIVE_DOOR.y,
    row = y + 2.5,
    guard = { name: '', col: '#8a2a1a', hair: '#b08a3a', arm: 'spear' };
  stage(
    {
      x: x - 0.6,
      y,
      dir: 0,
      night: 1,
      song: 'grief',
      cast: [
        { id: 'talia0', name: 'Talia', col: '#a83a2a', hair: '#2a1c12', x: x + 0.9, y: y + 0.1 },
        { ...guard, id: 'x_w1', x: x - 6.4, y: row },
        {
          id: 'pythera',
          name: 'Pythera',
          col: '#f4f0ff',
          hair: '#2a2236',
          x: x - 8.6,
          y: row - 0.45,
          pose: 'kneel',
        },
        { id: 'x_cart', prop: 'cart', x: x - 8.6, y: row },
        { ...guard, id: 'x_w2', x: x - 11, y: row },
      ],
    },
    (end) => {
      game.stageFocus = { x: x * TS, y: (y + 1.6) * TS, low: (y + 2.8) * TS, zoom: 1 };
      const row4 = game.world.npcs.filter((n) => n.guest && n.id !== 'talia0');
      const roll = (d, secs) => row4.forEach((n) => glide(n, n.x + d, n.y, secs));
      roll(7.6, 3.2);
      beat(3.3, () =>
        say(
          ['|In der Nacht bringt die Wache Pythera aus der Stadt. Ein Karren, kein Abschied.'],
          () => {
            roll(14, 4.6);
            beat(3.4, () =>
              say(
                [
                  '|Sie sieht sich nicht um.',
                  'Talia|Lügen ist manchmal klüger als ehrlich sein. Mir gefällt es trotzdem nicht.',
                ],
                () => end(close),
              ),
            );
          },
        ),
      );
    },
  );
}
