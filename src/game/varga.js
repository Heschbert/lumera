/**
 * Admiralin Varga (Kapitel 3): Sie empfängt Lio am Steg und holt ihn auf ihr Deck. Dort wird gekämpft (`entities/
 * varga.js`), und erst wenn sie am Boden kniet, entscheidet Lio: die Wahrheit über Jonte oder der letzte Hieb.
 * Fällt Lio, steht sie wieder am Steg. Zustand: `game.duel` = { w, e }.
 */
import { playScene, sfx } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { burst } from '../entities/combat.js';
import { mkEnemy } from '../entities/enemies.js';
import { bark } from '../render/barks.js';
import { buildLayer } from '../render/chunks.js';
import { ask, say } from '../ui/dialog.js';
import { seaAt } from '../world/sea.js';
import { BU, LM, PLK, WA } from '../world/tiles.js';
import { mkWorld } from '../world/world.js';
import { beat, glide } from './beat.js';
import { choose, consequence } from './choices.js';
import { enterWorld, transition } from './flow.js';
import { payPrice, priceHint } from './memory.js';
import { presentBoss } from './rooms.js';

const W = 28,
  H = 13,
  /** Kampffläche in Feldern. */
  DECK = { x0: 2, y0: 3.4, x1: 25, y1: 10.6 };
/** Am Steg vor der Grotte: Hier steht Lio nach dem Duell. */
const PIER = seaAt(30.5, 11.4);

/** Vargas Deck, solange die Sturmlaterne noch brennt: Masten als Deckung, Kisten zum Zerschlagen. */
export function genDuelDeck() {
  const w = mkWorld('deck', W, H, WA);
  w.inside = 'deck';
  w.pal = {
    f1: '#6a6a74',
    f2: '#64646e',
    w: '#26262e',
    wt: '#4e515d',
    ac: '#c4c8d8',
    dark: 0.22,
    name: 'Vargas Schiff',
  };
  const put = (x, y, t) => ((w.t[y * W + x] = t), (w.g[y * W + x] = PLK));
  for (let y = 2; y <= 11; y++)
    for (let x = 0; x < W; x++) put(x, y, y > 2 && y < 11 && x > 0 && x < W - 1 ? PLK : LM);
  w.lm.push({ k: 'deckrail', x: 0, y: 2, w: W }, { k: 'deckrail', x: 0, y: 11, w: W });
  for (const [x, y] of [
    [8, 5],
    [8, 9],
    [18, 5],
    [18, 9],
  ]) {
    put(x, y, LM);
    w.lm.push({ k: 'deckpost', x, y });
  }
  for (const [x, y] of [
    [2, 3],
    [3, 3],
    [2, 10],
    [24, 10],
    [13, 3],
  ])
    put(x, y, BU);
  put(25, 6, LM);
  w.lm.push({ k: 'decklantern', x: 25, y: 6 });
  w.start = { x: 5, y: 7.4 };
  w.back = { x: PIER[0], y: PIER[1] };
  w.ent = [];
  w.doors = [];
  w.acts = {};
  return w;
}

/** Gespräch am Steg; danach geht es an Deck. */
export function talkVarga() {
  const f = game.S.flags;
  const board = () =>
    transition(() => {
      const w = genDuelDeck();
      buildLayer(w);
      enterWorld(w, w.start.x, w.start.y, 3);
      w.npcs = [{ id: 'vargaD', name: 'Varga', col: '#6a6a74', hair: '#d8d8d8', x: 15, y: 7.4 }];
      playScene('dread');
      game.stageFocus = { x: 10 * TS, y: 7 * TS, low: 8 * TS };
      beat(1.2, () => (f.sea_duel ? fight(w) : taunt(w)));
    }, 1);
  if (f.sea_duel) return say(['Varga|Du stehst wieder. Dann komm.'], board);
  say(
    [
      '|Das ist Admiralin Varga. In ihrer Brust steckt ein schwarzer Stein, ein Schattenkern. Morrhan hat ihn ihr gegeben.',
      'Varga|Mein Sohn ist ins Meer gefallen. Morrhan sagt: Gebe ich dem Meer das Licht der Laterne, gibt es mir meinen Sohn zurück. Du wirst mich nicht aufhalten!',
    ],
    board,
  );
}

function taunt(w) {
  say(
    [
      'Varga|Jonas war zwölf, als ihn die Welle holte.',
      '|Jonas! So heißt Jonte in Wirklichkeit. Ihr Sohn lebt! Aber sie zieht schon den Säbel.',
    ],
    () => {
      game.S.flags.sea_duel = 1;
      store();
      fight(w);
    },
  );
}

function fight(w) {
  const n = w.npcs[0];
  w.npcs = [];
  game.stageFocus = null;
  const e = mkEnemy('varga', n.x * TS, n.y * TS);
  e.hp = e.max = Math.round(e.max * 3.4);
  e.st = 'walk';
  e.cool = 1.2;
  e.deck = DECK;
  e.firm = 1;
  game.ents.push(e);
  game.boss = e;
  game.duel = { w, e, said: 0 };
  presentBoss(e);
}

/** Zurufe, während gekämpft wird: nach einem Viertel, der Hälfte und drei Vierteln ihres Lebens. */
const CRIES = [
  [0.78, 'Zehn Jahre suche ich ihn!'],
  [0.52, 'Morrhan hat es mir versprochen!'],
  [0.26, 'Jonas … wartet auf mich …'],
];

/** Jedes Bild. */
export function duelTick() {
  const q = game.duel;
  if (!q) return;
  const e = q.e;
  if (game.world !== q.w || game.state === 'dead') return end();
  const c = CRIES[q.said];
  if (c && e.hp > 0 && e.hp < e.max * c[0]) {
    q.said++;
    bark({ px: e.x, py: e.y }, c[1], 2.6);
  }
  if (e.hp > 0) return;
  end();
  game.ents = game.ents.filter((m) => m !== e);
  game.shots = [];
  kneel(q.w, {
    x: Math.max(DECK.x0 + 3, Math.min(DECK.x1 - 3, e.x / TS)),
    y: Math.max(DECK.y0 + 1.4, Math.min(DECK.y1 - 1, e.y / TS)),
  });
}

function end() {
  if (game.boss === game.duel.e) game.boss = null;
  game.duel = null;
}

/** Sie kniet. Jetzt entscheidet Lio. */
function kneel(w, at) {
  const S = game.S,
    f = S.flags,
    n = { id: 'vargaD', name: 'Varga', col: '#6a6a74', hair: '#d8d8d8', pose: 'kneel', ...at };
  w.npcs = [n];
  game.barks = [];
  playScene('grief');
  glide(game.P, at.x - 1.6, at.y + 0.1);
  beat(1.4, () => {
    game.P.dir = 3;
    say(
      [
        '|Der Säbel fällt ihr aus der Hand. Varga kniet vor dir. Der schwarze Stein in ihrer Brust pocht.',
        'Varga|Na los, töte mich. Dann bin ich bei meinem Sohn.',
      ],
      () =>
        ask(
          '',
          'Varga weiß nicht, dass ihr Sohn Jonas lebt. Was tust du?' + priceHint('varga'),
          [
            {
              t: f.an_truth
                ? 'Die Wahrheit sagen, auch wenn sie wehtut: Ihr Sohn lebt'
                : 'Ihr sagen, dass ihr Sohn lebt',
              tone: 'ehrlich',
            },
            { t: 'Stein zerschlagen: Varga stirbt, du wirst stärker', tone: 'hart' },
          ],
          (k) => decide(k, n),
        ),
    );
  });
}

function decide(k, n) {
  const f = game.S.flags;
  f.sea_varga = 1;
  choose('sea_varga', k, {
    t: 'Admiralin Varga suchte ihren Sohn. Morrhan hatte ihr versprochen, das Meer gebe ihn zurück, und ihr den schwarzen Stein gegeben.',
    k:
      k === 0
        ? 'Du hast ihr gesagt, dass ihr Sohn als Jonte auf Marens Schiff lebt.'
        : 'Du hast geschwiegen und den schwarzen Stein zerschlagen.',
    tone: k === 0 ? 'ehrlich' : 'hart',
    light: k === 0 ? (f.an_truth ? 3 : 2) : 0,
    shadow: k === 1 ? 2 : 0,
    npc: 'varga',
  });
  if (k === 0) {
    f.varga_alive = 1;
    consequence(
      'sea_varga',
      'Varga hat den schwarzen Stein selbst weggeworfen. Jonte hat seine Mutter wieder.',
    );
  } else {
    f.varga_dead = 1;
    consequence(
      'sea_varga',
      'Varga ist tot. Als Jonte erfuhr, dass du die Wahrheit kanntest, hat er Marens Schiff verlassen.',
    );
    n.pose = 'lie';
    game.shake = 0.25;
    sfx.hurt();
  }
  store();
  burst(n.x * TS, n.y * TS, '#5a3a7a', 34, 80, 1, 3);
  say(
    k === 0
      ? [
          '|„Dein Sohn lebt“, sagst du. „Er heißt jetzt Jonte und fährt auf Marens Schiff. Er trägt noch deinen Kompass.“',
          'Varga|Der Kompass … Jonas lebt? Dann hat Morrhan mich belogen!',
          '|Sie reißt sich den schwarzen Stein aus der Brust und wirft ihn ins Meer.',
          'Varga|Unter meinem Schiff lebt ein Kraken. Jetzt hat er den Stein und wird noch wilder. Besieg ihn, dann kommst du an die Laterne.',
        ]
      : [
          'Varga|Jonas … ich hab dich überall gesucht …',
          '|Varga ist tot. Der schwarze Stein rollt ins Meer. Unter dem Schiff wartet ein Kraken. Du musst an ihm vorbei zur Laterne.',
        ],
    () =>
      transition(() => {
        enterWorld(game.over, PIER[0], PIER[1], 1);
        if (k === 0) beat(0.3, () => payPrice('varga', () => {}));
      }, 1),
  );
}
