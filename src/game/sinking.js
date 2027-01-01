/**
 * „Zu spät“ (Story S5, #111): Morrhan löscht die Sturmlaterne, das Flaggschiff bricht. Lio rennt über das
 * Deck nach Osten zum Boot; von Westen steigt das Wasser. Drei Männer der Flotte liegen unter den Masten:
 * dreimal zuschlagen befreit sie. Wen das Wasser vorher erreicht, der ertrinkt (`sea_s_<id>` = gerettet).
 * Lio selbst kann hier nicht sterben. Nichts davon wiederholt sich: Das Ergebnis bleibt.
 */
import { playScene, sfx } from '../audio/audio.js';
import { beat, fadeActor, glide } from './beat.js';
import { TS } from '../core/config.js';
import { store } from '../core/save.js';
import { settings } from '../core/settings.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from '../entities/combat.js';
import { bark } from '../render/barks.js';
import { buildLayer, setTile } from '../render/chunks.js';
import { dlg, say } from '../ui/dialog.js';
import { BU, LM, PLK, WA } from '../world/tiles.js';
import { mkWorld } from '../world/world.js';
import { choose, consequence } from './choices.js';
import { clampCam } from './camera.js';
import { enterWorld, transition } from './flow.js';
import { collectBossLoot } from './rooms.js';
import { MORRHAN } from './stage.js';

const W = 48,
  H = 17,
  /** Deck: Zeilen y0–y1, Reling darüber und darunter. */
  Y0 = 4,
  Y1 = 12,
  END = 43.2;
/** Sekunden, bis das Wasser den Bug erreicht, je Schwierigkeit. */
export const SINK_T = { easy: 40, normal: 28, hard: 23 };

/** Die drei Männer unter den Masten (Feld x, y). Ihre Namen stehen vorher auf der Tafel am Kai. */
export const CREW = [
  {
    id: 'broder',
    name: 'Broder',
    x: 13.5,
    y: 11.4,
    col: '#4a5a7a',
    hair: '#c9c3b5',
    job: 'Steuermann',
  },
  { id: 'henk', name: 'Henk', x: 21.5, y: 5.6, col: '#7a4a3a', hair: '#7a6a5a', job: 'Matrose' },
  {
    id: 'tjark',
    name: 'Tjark',
    x: 30.5,
    y: 11.4,
    col: '#c8a04a',
    hair: '#e0b050',
    kid: 1,
    job: 'Schiffsjunge, 11',
  },
];
/** Gestürzte Masten: Spalte und Zeilen, die frei bleiben (`k`: Kiste, mit dem Schwert zu zerschlagen). */
const MASTS = [
  { x: 9, free: [5, 6, 7] },
  { x: 17, free: [9, 10, 11], k: [10] },
  { x: 26, free: [6, 7, 8], k: [7] },
  { x: 35, free: [9, 10], k: [9] },
];

/** Das Deck des Flaggschiffs, Bug im Osten. */
export function genDeck() {
  const w = mkWorld('deck', W, H, WA);
  w.inside = 'deck';
  w.pal = {
    f1: '#8a5a34',
    f2: '#84552f',
    w: '#3a2616',
    wt: '#6a4426',
    ac: '#c4c8d8',
    dark: 0.3,
    name: 'Flaggschiff',
  };
  const put = (x, y, t, g = PLK) => ((w.t[y * W + x] = t), (w.g[y * W + x] = g));
  for (let y = Y0; y <= Y1; y++) for (let x = 1; x < W - 2; x++) put(x, y, PLK);
  for (let x = 1; x < W - 2; x++) {
    put(x, Y0 - 1, LM);
    put(x, Y1 + 1, LM);
  }
  for (let y = Y0 - 1; y <= Y1 + 1; y++) {
    put(0, y, LM);
    put(W - 2, y, LM);
  }
  w.lm.push(
    { k: 'deckrail', x: 0, y: Y0 - 1, w: W - 1 },
    { k: 'deckrail', x: 0, y: Y1 + 1, w: W - 1 },
  );
  for (const m of MASTS)
    for (let y = Y0; y <= Y1; y++) {
      if (m.k?.includes(y)) put(m.x, y, BU);
      else if (!m.free.includes(y)) {
        put(m.x, y, LM);
        w.lm.push({ k: 'deckmast', x: m.x, y });
      }
    }
  for (const [x, y] of [
    [5, 11],
    [12, 5],
    [22, 11],
    [29, 5],
    [38, 11],
  ])
    put(x, y, BU);
  w.lm.push({ k: 'decklantern', x: W - 4, y: 8 });
  put(W - 4, 8, LM);
  w.start = { x: 3.5, y: 8.5 };
  w.ent = [];
  w.doors = [];
  w.acts = {};
  return w;
}

/** Nach dem Kraken: hinauf an Deck, Morrhan an der Laterne, dann bricht das Schiff. `next`: danach weiter. */
export function tooLate(next) {
  const S = game.S,
    f = S.flags,
    alive = !!f.varga_alive;
  collectBossLoot(); // sonst ginge die Beute im Bossraum mit unter
  say(
    [
      '|Der Kraken ist besiegt! Aber über dir kracht Holz. Du rennst die Treppe hinauf an Deck, zur Sturmlaterne.',
    ],
    () =>
      transition(() => {
        const w = genDeck();
        buildLayer(w);
        enterWorld(w, W - 14, 8.6, 3);
        playScene('dread');
        // Lio läuft auf den Bug zu: er, Morrhan und Mutter und Sohn zusammen im Bild
        game.stageFocus = { x: (W - 7.6) * TS, y: 7.6 * TS, low: 8.8 * TS };
        glide(game.P, W - 9.2, 8.6, 1.5);
        w.npcs = [{ ...MORRHAN, x: W - 5.4, y: 8.4, guest: 1 }];
        if (alive)
          w.npcs.push(
            { id: 'vargaD', name: 'Varga', col: '#6a6a74', hair: '#d8d8d8', x: W - 6.6, y: 5.4 },
            { id: 'jonteD', name: 'Jonte', col: '#4a5a6a', hair: '#2a1a10', x: W - 5.4, y: 5 },
          );
        clampCam(true);
        beat(1.6, () => {
          say(
            [
              '|Vorn am Schiff steht Morrhan. Seine Hand liegt auf der Sturmlaterne.',
              'Morrhan|Zu spät, Junge. Der Kraken sollte dich nur aufhalten, bis ich hier bin.',
              '|Er schließt die Hand, und die Sturmlaterne geht aus. Für immer. Nur ein letzter Funke springt in dein Amulett.',
            ],
            () => {
              f.sea_lost = 1;
              game.shake = 0.7;
              sfx.boss();
              store();
              beat(1.4, () =>
                say(
                  [
                    alive
                      ? 'Morrhan|Die Admiralin hat ihren Sohn wieder. So werde ich auch meine Tochter wiederbekommen. … Pass gut auf den Funken auf, Junge.'
                      : 'Morrhan|Die Admiralin ist tot, und ihr Sohn stand die ganze Zeit am Steg. Ich werde meine Tochter besser suchen. … Pass gut auf den Funken auf, Junge.',
                  ],
                  () => {
                    const m = w.npcs.find((n) => n.id === 'morrhan');
                    if (m) fadeActor(m, 0, 0.9);
                    burst((W - 5.4) * TS, 8.4 * TS, '#6a6478', 40, 80, 1.2, 2.5);
                    beat(1.2, () => {
                      // der Ruck wirft Lio bis ans Heck: Von dort beginnt die Flucht
                      game.shake = 0.8;
                      sfx.bomb();
                      transition(() => {
                        enterWorld(w, w.start.x, w.start.y, 3);
                        game.stageFocus = null;
                        startSinking(w, next, alive);
                      }, 0.6);
                    });
                  },
                ),
              );
            },
          );
        });
      }, 1),
  );
}

function startSinking(w, next, alive) {
  game.stageFocus = null;
  playScene('escape');
  sfx.bomb();
  game.shake = 0.5;
  // Spiel mitten in der Flucht neu geladen: von vorn, für alle drei
  for (const c of CREW) delete game.S.flags['sea_s_' + c.id];
  w.npcs.push(...CREW.map((c) => ({ ...c, crew: 1, hits: 0 })));
  say(
    [
      alive
        ? '|Du wirst ans andere Ende des Schiffs geschleudert. Varga schreit: „Das Schiff bricht! Drei von uns liegen unter den Masten: Broder, Henk und der kleine Tjark!“'
        : '|Du wirst ans andere Ende des Schiffs geschleudert. Das Schiff bricht! Drei Männer liegen unter den Masten: Broder, Henk und der kleine Tjark.',
      '|Das Wasser steigt. Schlag das Holz über ihnen weg und lauf nach vorn zum Bug!',
    ],
    () => {
      game.sink = {
        w,
        front: 0,
        t: 0,
        col: 0,
        total: SINK_T[settings.diff] || SINK_T.normal,
        next,
        cry: 1,
        atk: 0,
      };
    },
  );
}

/** Jedes Bild: Wasser steigt, Befreien, Ertrinken, Ziel. */
export function sinkTick(dt) {
  const s = game.sink;
  if (!s) return;
  if (game.world !== s.w) return (game.sink = null);
  if (dlg || game.state !== 'play') return;
  const P = game.P;
  s.t += dt;
  s.front = (s.t / s.total) * (END + 2);
  while (s.col < Math.min(W - 2, Math.floor(s.front))) {
    for (let y = Y0; y <= Y1; y++) setTile(s.w, s.col, y, WA, false);
    s.col++;
  }
  if (Math.random() < dt * 2) game.shake = Math.max(game.shake, 0.12);
  // ein Schlag zählt einmal, wenn Lio nah genug steht
  const hit = P.atk > 0 && !s.atk;
  s.atk = P.atk > 0;
  s.cry -= dt;
  for (const n of [...s.w.npcs]) {
    if (!n.crew) continue;
    const d = Math.hypot(n.x * TS - P.x, n.y * TS - P.y);
    if (n.free) {
      n.x += dt * 5.4;
      n.y += (8 - n.y) * dt * 1.5;
      if (n.x > END + 1) n.crew = 0;
      continue;
    }
    if (hit && d < 30) {
      n.hits++;
      burst(n.x * TS, n.y * TS, '#8a5a34', 12, 80, 0.6, 2);
      sfx.door();
      if (n.hits >= 3) {
        n.free = n.walk = 1;
        game.S.flags['sea_s_' + n.id] = 1;
        floatTxt(n.x * TS, n.y * TS - 16, n.name + ' ist frei!', '#9fe8a0');
        sfx.secret();
        continue;
      }
    }
    if (s.front > n.x + 0.6) {
      // zu spät
      s.w.npcs = s.w.npcs.filter((m) => m !== n);
      burst(n.x * TS, n.y * TS, '#dff4ff', 26, 60, 1.2, 2.4);
      floatTxt(n.x * TS, n.y * TS - 10, n.name + ' …', '#aab4c8');
      sfx.hurt();
      continue;
    }
    if (s.cry <= 0 && d < 200)
      bark(n, n.id === 'tjark' ? 'Bitte! Ich will hier nicht …' : 'Hierher! Schnell!', 1.8);
  }
  if (s.cry <= 0) s.cry = 3.2;
  if (P.x > END * TS || s.t >= s.total) endSinking(P.x > END * TS);
}

function endSinking(dry) {
  const s = game.sink,
    S = game.S,
    f = S.flags;
  game.sink = null;
  if (!dry) S.hp = Math.max(1, Math.round(S.hp * 0.6)); // vom Wasser mitgerissen
  const lost = CREW.filter((c) => !f['sea_s_' + c.id]),
    n = CREW.length - lost.length,
    names = lost.map((c) => c.name).join(' und ');
  choose('sea_lost', 0, {
    t: 'Morrhan löschte die Sturmlaterne, und Vargas Schiff sank. Drei Männer lagen unter den Masten.',
    k:
      n === 3
        ? 'Du hast alle drei herausgeholt.'
        : n
          ? `Du hast ${n} von drei gerettet.`
          : 'Du hast keinen von ihnen erreicht.',
    light: n,
  });
  consequence(
    'sea_lost',
    n === 3
      ? 'Die Flamme ist verloren. Aber Broder, Henk und Tjark leben.'
      : `Die Flamme ist verloren. ${names} ${lost.length > 1 ? 'kamen' : 'kam'} nicht zurück.`,
  );
  store();
  sfx.boss();
  playScene('grief');
  transition(() => {
    game.night = 0;
    beat(0.4, () =>
      say(
        [
          dry
            ? '|Jemand zieht dich in ein Boot. Hinter dir geht Vargas Schiff unter.'
            : '|Das Wasser reißt dich von den Füßen. Jemand zieht dich in ein Boot. Hinter dir geht Vargas Schiff unter.',
          n === 3
            ? '|Neben dir sitzen Broder, Henk und Tjark, nass, aber am Leben. Du hast alle drei gerettet.'
            : n
              ? `|Du zählst die Leute im Boot. ${names} ${lost.length > 1 ? 'fehlen' : 'fehlt'}.`
              : '|Broder, Henk und Tjark sind nicht im Boot. Du hast keinen von ihnen erreicht.',
        ],
        s.next,
      ),
    );
  }, 1);
}
