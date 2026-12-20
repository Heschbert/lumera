/**
 * Übungshof (#41): kurzer, überspringbarer Übungsabschnitt im Prolog. Aldren lässt Lio nach
 * der Übergabe der Klinge im Hof hinter dem Leuchtturm üben – eine eigene, bewusst karge
 * Welt (`tut`, graublau wie Kreide auf Schiefer). Stationen: Laufen, Kombo, Rundumschlag,
 * Rolle, Heben/Werfen, Werkzeug (B) und Menü. Kraftreif und zwei Übungsbomben sind nur
 * geliehen; während der Übung wird nicht gespeichert (`store` in core/save.js).
 * Fortschritt: Flagge `tut_done` (beendet oder abgebrochen), `tut_skip` (abgelehnt/abgebrochen).
 */
import { sfx } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from '../entities/combat.js';
import { mkEnemy } from '../entities/enemies.js';
import { buildLayer } from '../render/chunks.js';
import { cv, cx } from '../render/view.js';
import { ask, dlg, say } from '../ui/dialog.js';
import { CR, DW, FO, RK } from '../world/tiles.js';
import { mkWorld } from '../world/world.js';
import { enterWorld, transition } from './flow.js';

const W = 24,
  H = 12;
/** Ziele im Hof (Kachelmitten). */
const SPOT = { mark: [7, 3], d1: [11, 5], d2: [12, 8], rock: [16, 3], crack: [19, 6] };

/** Kreide auf Schiefer: absichtlich anders als jede Gegend der Spielwelt. */
const PAL = {
  f1: '#4b5262',
  f2: '#474e5d',
  w: '#252931',
  wt: '#7a8294',
  ac: '#dfe8ff',
  dark: 0,
  name: 'Übungshof',
};

const at = ([x, y]) => [(x + 0.5) * TS, (y + 0.5) * TS];
const near = (p, r) => Math.hypot(game.P.x - at(p)[0], game.P.y - at(p)[1]) < r;
const dummies = () => game.ents.filter((e) => e.t === 'dummy');
const struck = () => dummies().some((e) => e.fl > 0);

/** Stationen: Aldrens kurze Ansage, ein Merksatz oben im Bild und wann sie geschafft ist. */
export const STEPS = [
  {
    id: 'move',
    say: ['Aldren|Erst die Beine. Lauf zum Kreidekreis.'],
    tip: 'Linker Daumen: laufen',
    ring: 'mark',
    done: () => near(SPOT.mark, 12),
  },
  {
    id: 'combo',
    say: ['Aldren|Die Strohpuppe. Drei schnelle Schläge hintereinander – eine Kombo.'],
    tip: 'A dreimal schnell: Kombo',
    ring: 'd1',
    done: () => game.P.combo === 2 && struck(),
  },
  {
    id: 'spin',
    say: ['Aldren|Wenn sie dich umringen: A halten, bis die Klinge glüht, dann loslassen.'],
    tip: 'A halten und loslassen: Rundumschlag',
    ring: 'd2',
    done: () => game.P.spin > 0,
  },
  {
    id: 'roll',
    say: ['Aldren|Und wenn etwas Großes kommt: nicht stehen bleiben. Roll dich weg.'],
    tip: '„Rolle“: ausweichen, kurz unverwundbar',
    done: () => game.P.roll > 0,
  },
  {
    id: 'lift',
    say: [
      'Aldren|Mein alter Kraftreif. Nur geliehen. Heb den Stein mit A – und wirf ihn mit A wieder.',
    ],
    tip: 'A vor dem Stein: heben · A: werfen',
    ring: 'rock',
    loan: (S) => (S.items.glove = true),
    done: () => game.tut.thrown,
  },
  {
    id: 'bomb',
    say: [
      'Aldren|Zwei Übungsbomben. Was du in der Hand hältst, liegt auf B. Leg eine an die rissige Wand und geh zurück.',
    ],
    tip: 'B: Werkzeug benutzen · ⇄: Werkzeug wechseln',
    ring: 'crack',
    loan: (S) => {
      S.items.bombs = true;
      S.bombs = 2;
      S.sel = 'bombs';
    },
    done: () => game.world.t[SPOT.crack[1] * W + SPOT.crack[0]] !== CR,
  },
  {
    id: 'menu',
    say: [
      'Aldren|Zuletzt: Oben rechts ist das Menü. Aufgaben, Karte, Tagebuch – und später deine Talente.',
      'Aldren|Wer Talente lernt, wirkt sie mit der blauen Lichtkugel. Öffne das Menü einmal und schließ es wieder.',
    ],
    tip: '„Menü“ oben rechts: öffnen und schließen',
    done: () => game.tut.menu && game.state === 'play',
  },
];

/** Welt des Übungshofs: ein Raum, eine Trennwand mit Riss, ein schwerer Stein. */
export function genTutorial() {
  const w = mkWorld('tut', W, H, FO);
  w.inside = 'tut';
  w.pal = { ...PAL };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1 || x === SPOT.crack[0])
        w.t[y * W + x] = DW;
  w.t[SPOT.crack[1] * W + SPOT.crack[0]] = CR;
  w.t[SPOT.rock[1] * W + SPOT.rock[0]] = RK;
  w.acts = {};
  // Aldren wie im Dorf (Farben, Name), nur an anderem Platz
  const src = game.over && game.over.npcs.find((n) => n.id === 'aldren');
  w.npcs = [
    { col: '#5a5aa0', hair: '#e8e8e8', ...src, x: 3.5, y: 4.5, name: 'Aldren', after: 0, until: 0 },
  ];
  w.start = { x: 3.5, y: 8.5 };
  w.ent = [];
  w.doors = [];
  return w;
}

/**
 * Übung beginnen. `done` läuft nach der Rückkehr an den Leuchtturm.
 * Leihgaben werden gemerkt und beim Verlassen zurückgegeben.
 */
export function startTutorial(done) {
  const S = game.S;
  game.tut = {
    step: 0,
    told: -1,
    t: 0,
    menu: 0,
    thrown: 0,
    done,
    back: { x: game.P.x / TS, y: game.P.y / TS },
    keep: {
      bombs: S.bombs,
      ib: S.items.bombs,
      glove: S.items.glove,
      sel: S.sel,
      hp: S.hp,
    },
  };
  transition(() => {
    const w = genTutorial();
    buildLayer(w);
    enterWorld(w, w.start.x, w.start.y, 1);
    for (const k of ['d1', 'd2']) {
      const [x, y] = at(SPOT[k]);
      game.ents.push(mkEnemy('dummy', x, y));
    }
  });
}

/** Jedes Bild im Übungshof: Ansagen zeigen, Stationen prüfen. */
export function tutTick(dt) {
  const T = game.tut;
  if (!T || game.fadeDir || dlg) return;
  // Hof verlassen, ohne fertig zu werden (z. B. gefallen): Leihgaben trotzdem zurück
  if (game.world.id !== 'tut') {
    if (T.told >= 0) finishTutorial(true);
    return;
  }
  T.t += dt;
  if (game.P.carry) T.carried = 1;
  else if (T.carried) T.thrown = 1;
  const st = STEPS[T.step];
  if (!st) return finishTutorial(false);
  if (T.told !== T.step) {
    T.told = T.step;
    if (st.loan) st.loan(game.S);
    say(st.say);
    return;
  }
  if (st.done()) {
    sfx.secret();
    floatTxt(game.P.x, game.P.y - 20, 'Gut!', '#dfe8ff');
    burst(game.P.x, game.P.y, '#dfe8ff', 12, 50);
    T.step++;
  }
}

/** Gespräch mit Aldren im Hof: abbrechen ist jederzeit möglich. */
export function tutTalk() {
  ask('Aldren', 'Genug geübt?', ['Weiter üben', 'Übung beenden'], (k) => {
    if (k === 1) finishTutorial(true);
  });
}

/** Zurück an den Leuchtturm, Leihgaben zurück, Spielstand sichern. */
export function finishTutorial(skipped) {
  const T = game.tut;
  if (!T || T.leaving) return;
  T.leaving = 1;
  const S = game.S;
  const end = () => {
    S.bombs = T.keep.bombs;
    S.items.bombs = T.keep.ib;
    S.items.glove = T.keep.glove;
    S.sel = T.keep.sel;
    S.hp = Math.max(T.keep.hp, S.hp);
    delete S.tiles.tut;
    S.flags.tut_done = 1;
    if (skipped) S.flags.tut_skip = 1;
    game.P.carry = 0;
    game.tut = null;
    transition(() => {
      enterWorld(game.over, T.back.x, T.back.y, 1);
      store();
      setTimeout(() => T.done && T.done(), 700);
    });
  };
  if (skipped) return end();
  say(
    [
      'Aldren|Gut. Du hältst die Klinge fast richtig. Fast.',
      'Aldren|Den Reif und die Bomben behalte ich. Die musst du dir selbst verdienen.',
    ],
    end,
  );
}

/** Kreidekreis um das aktuelle Ziel (in Weltkoordinaten, nach der Welt gezeichnet). */
export function drawTutWorld() {
  const T = game.tut;
  if (!T || game.world.id !== 'tut') return;
  const st = STEPS[T.step];
  if (!st || !st.ring) return;
  const [x, y] = at(SPOT[st.ring]);
  const p = 0.5 + 0.5 * Math.sin(game.tm * 4);
  cx.save();
  cx.strokeStyle = `rgba(223,232,255,${0.45 + 0.35 * p})`;
  cx.lineWidth = 1.5;
  cx.setLineDash([3, 2]);
  cx.lineDashOffset = -game.tm * 8;
  cx.beginPath();
  cx.ellipse(x, y + 4, 11 + p * 2, 6 + p, 0, 0, 7);
  cx.stroke();
  cx.restore();
}

/** Merksatz der Station oben in der Mitte (Bildschirmkoordinaten). */
export function drawTutScreen() {
  const T = game.tut;
  if (!T || game.world.id !== 'tut' || dlg) return;
  const st = STEPS[T.step];
  if (!st) return;
  const u = cv.height / 400;
  cx.save();
  cx.font = `700 ${13 * u}px "Pixelify Sans"`;
  cx.textAlign = 'center';
  const tw = cx.measureText(st.tip).width + 28 * u;
  const x = cv.width / 2,
    y = 22 * u;
  cx.fillStyle = 'rgba(20,22,28,.75)';
  cx.beginPath();
  cx.roundRect(x - tw / 2, y - 4 * u, tw, 26 * u, 8 * u);
  cx.fill();
  cx.fillStyle = '#dfe8ff';
  cx.fillText(st.tip, x, y + 13 * u);
  cx.font = `400 ${9 * u}px "Pixelify Sans"`;
  cx.fillStyle = 'rgba(223,232,255,.6)';
  cx.fillText(`Übung ${T.step + 1} von ${STEPS.length} · Aldren: beenden`, x, y + 34 * u);
  cx.restore();
}
