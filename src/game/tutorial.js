/**
 * Übungshof (#41): kurzer, überspringbarer Übungsabschnitt im Prolog. Aldren führt Lio nach
 * der Übergabe der Klinge durch den alten Hof der Wärter hinter dem Leuchtturm – Sand,
 * Palisade, Strohpuppen, Morgenlicht. Jede Station läuft geführt ab: Aldren geht hin,
 * erklärt, Lio übt (mit Zähler), Aldren lobt, kurze Pause. Danach freies Üben, bis Lio
 * Aldren anspricht. Kraftreif und Übungsbomben sind nur geliehen; während der Übung wird
 * nicht gespeichert (`store` in core/save.js).
 * Fortschritt: Flagge `tut_done` (beendet oder abgebrochen), `tut_skip` (abgelehnt/abgebrochen).
 */
import { sfx } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from '../entities/combat.js';
import { mkEnemy } from '../entities/enemies.js';
import { buildLayer, setTile } from '../render/chunks.js';
import { cv, cx } from '../render/view.js';
import { ask, dlg, say } from '../ui/dialog.js';
import { CR, DW, FO, LM, RK } from '../world/tiles.js';
import { mkWorld } from '../world/world.js';
import { enterWorld, transition } from './flow.js';

const W = 24,
  H = 12;
/** Ziele im Hof (Kachelmitten). */
const SPOT = { mark: [7, 3], d1: [11, 5], d2: [12, 8], rock: [16, 3], crack: [19, 6] };

/** Warmer Sand, dunkles Holz: ein Ort, an dem schon viele geübt haben. */
const PAL = {
  f1: '#c9ad80',
  f2: '#c5a97b',
  w: '#3a2a1c',
  wt: '#86603a',
  ac: '#ffe2a0',
  dark: 0,
  name: 'Übungshof',
};

/** Requisiten: [Art, x, y, Breite, Höhe, fest]. */
const PROPS = [
  ['weapons', 2, 1, 3, 1, 1],
  ['armor', 5, 1, 1, 1, 1],
  ['banner', 8, 0, 1, 1, 0],
  ['banner', 15, 0, 1, 1, 0],
  ['barrel', 12, 1, 1, 1, 1],
  ['barrel', 13, 1, 1, 1, 1],
  ['torch', 1, 3, 1, 1, 1],
  ['torch', 18, 2, 1, 1, 1],
  ['bench', 5, 10, 3, 1, 1],
  ['hay', 9, 10, 2, 1, 1],
  ['target', 14, 10, 1, 1, 1],
  ['target', 16, 10, 1, 1, 1],
  ['crates', 20, 1, 2, 1, 1],
  ['well', 22, 2, 1, 1, 1],
  ['hay', 20, 9, 3, 1, 1],
];
const TORCHES = PROPS.filter((p) => p[0] === 'torch');

const at = ([x, y]) => [(x + 0.5) * TS, (y + 0.5) * TS];
const near = (p, r) => Math.hypot(game.P.x - at(p)[0], game.P.y - at(p)[1]) < r;
const dummies = () => game.ents.filter((e) => e.t === 'dummy');
const struck = () => dummies().some((e) => e.fl > 0);
const aldren = () => game.world.npcs[0];

/**
 * Stationen: wo Aldren steht (`at`), seine Ansage, Merksatz, wie oft (`need`), wann ein
 * Versuch zählt (`hit`, steigende Flanke) und sein knappes Lob danach.
 */
export const STEPS = [
  {
    id: 'move',
    name: 'Laufen',
    at: [5, 4.6],
    say: ['Aldren|Erst die Beine. Lauf zum Kreidekreis.'],
    tip: 'Linker Daumen: laufen',
    ring: 'mark',
    hit: () => near(SPOT.mark, 12),
    praise: 'So.',
  },
  {
    id: 'combo',
    name: 'Kombo',
    at: [9.2, 4.4],
    say: [
      'Aldren|Die Strohpuppe. Drei schnelle Schläge hintereinander – eine Kombo.',
      'Aldren|Zweimal. Einmal kann jeder.',
    ],
    tip: 'A dreimal schnell: Kombo',
    ring: 'd1',
    need: 2,
    hit: () => game.P.combo === 2 && struck(),
    praise: 'Sauber.',
  },
  {
    id: 'spin',
    name: 'Rundumschlag',
    at: [10, 9.4],
    say: ['Aldren|Wenn sie dich umringen: A halten, bis die Klinge glüht, dann loslassen.'],
    tip: 'A halten und loslassen: Rundumschlag',
    ring: 'd2',
    hit: () => game.P.spin > 0,
    praise: 'Das hält sie auf Abstand.',
  },
  {
    id: 'roll',
    name: 'Rolle',
    at: [7, 7.2],
    say: [
      'Aldren|Und wenn etwas Großes kommt: nicht stehen bleiben. Roll dich weg.',
      'Aldren|Zweimal. Wer nur einmal ausweicht, stirbt beim zweiten Schlag.',
    ],
    tip: '„Rolle“: ausweichen, kurz unverwundbar',
    need: 2,
    hit: () => game.P.roll > 0,
    praise: 'Gut. Bleib in Bewegung.',
  },
  {
    id: 'lift',
    name: 'Heben',
    at: [14.4, 5],
    say: [
      'Aldren|Mein alter Kraftreif. Nur geliehen. Heb den Stein mit A – und wirf ihn mit A wieder.',
    ],
    tip: 'A vor dem Stein: heben · A: werfen',
    ring: 'rock',
    loan: (S) => (S.items.glove = true),
    hit: () => game.tut.thrown,
    praise: 'Kräftig. Für dein Alter.',
  },
  {
    id: 'bomb',
    name: 'Werkzeug',
    at: [17, 8.6],
    say: [
      'Aldren|Zwei Übungsbomben. Was du in der Hand hältst, liegt auf B.',
      'Aldren|Leg eine an die rissige Mauer und geh zurück. Weit zurück.',
    ],
    tip: 'B: Werkzeug benutzen · ⇄: Werkzeug wechseln',
    ring: 'crack',
    loan: (S) => {
      S.items.bombs = true;
      S.bombs = 2;
      S.sel = 'bombs';
    },
    hit: () => game.world.t[SPOT.crack[1] * W + SPOT.crack[0]] !== CR,
    praise: 'Die Mauer stand vierzig Jahre. Na ja.',
  },
  {
    id: 'menu',
    name: 'Menü',
    at: [12.5, 6.6],
    say: [
      'Aldren|Zuletzt: Oben rechts ist das Menü. Aufgaben, Karte, Tagebuch – und später deine Talente.',
      'Aldren|Wer Talente lernt, wirkt sie mit der blauen Lichtkugel. Öffne das Menü einmal und schließ es wieder.',
    ],
    tip: '„Menü“ oben rechts: öffnen und schließen',
    hit: () => game.tut.menu && game.state === 'play',
    praise: 'Gut.',
  },
];

/** Wo Aldren im freien Üben wartet. */
const REST = [3.5, 4.6];

/** Welt des Übungshofs: Sandplatz, Palisade, alte Mauer mit Riss, ein schwerer Stein. */
export function genTutorial() {
  const w = mkWorld('tut', W, H, FO);
  w.inside = 'tut';
  w.yard = { stone: (x) => x === SPOT.crack[0] };
  w.pal = { ...PAL };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1 || x === SPOT.crack[0])
        w.t[y * W + x] = DW;
  w.t[SPOT.crack[1] * W + SPOT.crack[0]] = CR;
  w.t[SPOT.rock[1] * W + SPOT.rock[0]] = RK;
  for (const [k, x, y, pw, ph, solid] of PROPS) {
    if (solid)
      for (let b = y; b < y + ph; b++) for (let a = x; a < x + pw; a++) w.t[b * W + a] = LM;
    w.lm.push({ k: 'in_' + k, x, y, pw, ph });
  }
  w.acts = {};
  // Aldren wie im Dorf (Farben, Name), nur an anderem Platz
  const src = game.over && game.over.npcs.find((n) => n.id === 'aldren');
  w.npcs = [
    { col: '#5a5aa0', hair: '#e8e8e8', ...src, x: 3.5, y: 4.6, name: 'Aldren', after: 0, until: 0 },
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
    ph: 'hello',
    told: -1,
    t: 0,
    pt: 0,
    cnt: 0,
    prev: 0,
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

/** Aldren geht gemächlich zu (tx, ty); true, sobald er da ist. */
function walkTo(dt, [tx, ty]) {
  const n = aldren();
  const dx = tx - n.x,
    dy = ty - n.y,
    d = Math.hypot(dx, dy);
  if (d < 0.05) {
    n.x = tx;
    n.y = ty;
    n.walk = 0;
    return true;
  }
  const s = Math.min(d, 3.2 * dt);
  n.x += (dx / d) * s;
  n.y += (dy / d) * s;
  n.walk = 1;
  return false;
}

/** Stein und Bomben kommen nach, damit man frei weiterüben kann. */
function restock(T, dt) {
  const [rx, ry] = SPOT.rock,
    w = game.world;
  if (w.t[ry * W + rx] !== RK && !game.P.carry && !near(SPOT.rock, 14)) {
    T.rk = (T.rk || 0) + dt;
    if (T.rk > 2) {
      T.rk = 0;
      setTile(w, rx, ry, RK, true);
      burst(...at(SPOT.rock), '#c9ad80', 8, 30);
    }
  }
  if (T.ph === 'free' && game.S.items.bombs && game.S.bombs === 0) game.S.bombs = 2;
}

/** Jedes Bild im Übungshof: Aldren führen, Versuche zählen, loben, Pause, weiter. */
export function tutTick(dt) {
  const T = game.tut;
  if (!T || game.fadeDir) return;
  // Hof verlassen, ohne fertig zu werden (z. B. gefallen): Leihgaben trotzdem zurück
  if (game.world.id !== 'tut') {
    if (T.told >= 0 || T.ph !== 'hello') finishTutorial(true);
    return;
  }
  if (dlg) return;
  T.t += dt;
  T.pt += dt;
  if (game.P.carry) T.carried = 1;
  else if (T.carried) ((T.carried = 0), (T.thrown = 1));
  restock(T, dt);
  const st = STEPS[T.step];
  const go = (ph) => ((T.ph = ph), (T.pt = 0));
  switch (T.ph) {
    case 'hello':
      if (T.pt < 0.6) return;
      go('walk');
      return say([
        'Aldren|Hier haben die Wärter geübt, als es noch viele von uns gab.',
        'Aldren|Eins nach dem anderen. Ich zeige es dir, dann machst du es nach.',
      ]);
    case 'walk':
      if (!st) return go('end');
      if (walkTo(dt, st.at) || T.pt > 4) {
        aldren().walk = 0;
        T.told = T.step;
        if (st.loan) st.loan(game.S);
        T.cnt = 0;
        T.prev = 1; // was vor der Ansage schon galt, zählt nicht
        T.thrown = 0;
        T.menu = 0;
        go('task');
        say(st.say);
      }
      return;
    case 'task': {
      const v = !!st.hit();
      if (v && !T.prev) {
        T.cnt++;
        T.thrown = 0;
        const need = st.need || 1;
        if (T.cnt >= need) {
          sfx.secret();
          floatTxt(game.P.x, game.P.y - 20, 'Gut!', '#ffe2a0');
          burst(game.P.x, game.P.y, '#ffe2a0', 16, 60);
          const n = aldren();
          floatTxt(n.x * TS, n.y * TS - 22, st.praise, '#fff4d8');
          go('praise');
        } else {
          sfx.pick();
          floatTxt(game.P.x, game.P.y - 18, `${T.cnt} / ${need}`, '#fff4d8');
        }
      }
      T.prev = v;
      return;
    }
    case 'praise':
      if (T.pt < 1.8) return;
      T.step++;
      return go(STEPS[T.step] ? 'walk' : 'end');
    case 'end':
      if (!walkTo(dt, REST) && T.pt < 4) return;
      aldren().walk = 0;
      go('free');
      return say([
        'Aldren|Das war alles, was ich dir in einem Morgen zeigen kann.',
        'Aldren|Üb, so lange du willst. Die Puppen halten was aus, der Stein kommt wieder.',
        'Aldren|Wenn du gehen willst, sprich mich an.',
      ]);
  }
}

/** Gespräch mit Aldren im Hof: abbrechen ist jederzeit möglich, im freien Üben heißt es gehen. */
export function tutTalk() {
  const free = game.tut && game.tut.ph === 'free';
  if (free)
    return ask('Aldren', 'Genug geübt?', ['Weiter üben', 'Zurück zum Leuchtturm'], (k) => {
      if (k === 1) finishTutorial(false);
    });
  ask('Aldren', 'Genug geübt?', ['Weiter üben', 'Übung abbrechen'], (k) => {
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

/** Morgenlicht, Staub, Fackelschein und der Kreidekreis ums Ziel (Weltkoordinaten). */
/** Morgenlicht, Fackelschein und Staub über einem Sandhof der Größe w×h (auch Waffenplatz). */
export function drawYardLight(W, H, TORCHES) {
  const tm = game.tm;
  cx.save();
  // schräge Lichtbahnen durch die Palisade
  cx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const x0 = (i * 7 + 2) * TS + Math.sin(tm * 0.3 + i) * 6;
    const g = cx.createLinearGradient(x0, 0, x0 + 40, H * TS);
    g.addColorStop(0, 'rgba(255,214,150,.13)');
    g.addColorStop(1, 'rgba(255,214,150,0)');
    cx.fillStyle = g;
    cx.beginPath();
    cx.moveTo(x0, 0);
    cx.lineTo(x0 + 22, 0);
    cx.lineTo(x0 + 22 + 70, H * TS);
    cx.lineTo(x0 + 70, H * TS);
    cx.fill();
  }
  // Fackelschein, flackernd
  for (const [, x, y] of TORCHES) {
    const f = 0.8 + 0.2 * Math.sin(tm * 9 + x) * Math.sin(tm * 5.3 + y);
    const px = (x + 0.5) * TS,
      py = y * TS - 2;
    const g = cx.createRadialGradient(px, py, 1, px, py, 30 * f);
    g.addColorStop(0, 'rgba(255,150,60,.35)');
    g.addColorStop(1, 'rgba(255,150,60,0)');
    cx.fillStyle = g;
    cx.fillRect(px - 32, py - 32, 64, 64);
  }
  // Staub im Licht
  cx.fillStyle = 'rgba(255,240,200,.55)';
  for (let i = 0; i < 26; i++) {
    const a = (i * 97.3) % (W * TS),
      b = (i * 53.7) % (H * TS);
    const x = (a + tm * (4 + (i % 5))) % (W * TS),
      y = (b + Math.sin(tm * 0.7 + i) * 6 + tm * 2) % (H * TS);
    cx.globalAlpha = 0.3 + 0.3 * Math.sin(tm * 1.3 + i);
    cx.fillRect(x, y, 1, 1);
  }
  cx.restore();
}

export function drawTutWorld() {
  const T = game.tut;
  if (!T || game.world.id !== 'tut') return;
  const tm = game.tm;
  drawYardLight(W, H, TORCHES);
  const st = STEPS[T.step];
  if (!st || !st.ring || T.ph !== 'task') return;
  const [x, y] = at(SPOT[st.ring]);
  const p = 0.5 + 0.5 * Math.sin(tm * 4);
  cx.save();
  cx.strokeStyle = `rgba(255,246,220,${0.55 + 0.35 * p})`;
  cx.lineWidth = 1.5;
  cx.setLineDash([3, 2]);
  cx.lineDashOffset = -tm * 8;
  cx.beginPath();
  cx.ellipse(x, y + 4, 11 + p * 2, 6 + p, 0, 0, 7);
  cx.stroke();
  // Pfeil darüber
  cx.setLineDash([]);
  cx.fillStyle = '#fff4d8';
  const ay = y - 16 - Math.abs(Math.sin(tm * 4)) * 3;
  cx.beginPath();
  cx.moveTo(x - 3, ay);
  cx.lineTo(x + 3, ay);
  cx.lineTo(x, ay + 4);
  cx.fill();
  cx.restore();
}

/** Übungskarte oben: Fortschritt als Punkte, Station, Merksatz und Zähler (Bildschirm). */
export function drawTutScreen() {
  const T = game.tut;
  if (!T || game.world.id !== 'tut' || dlg) return;
  const st = STEPS[T.step];
  const free = T.ph === 'free';
  if (!free && (!st || (T.ph !== 'task' && T.ph !== 'praise'))) return;
  const u = cv.height / 400;
  const title = free ? 'Freies Üben' : `${st.name}`;
  const tip = free ? 'Üb, was du willst · Aldren ansprechen: gehen' : st.tip;
  const need = (st && st.need) || 1;
  cx.save();
  cx.textAlign = 'center';
  cx.font = `700 ${13 * u}px "Pixelify Sans"`;
  const tw = Math.max(cx.measureText(tip).width + 36 * u, 190 * u);
  const x = cv.width / 2,
    y = 10 * u,
    h = 52 * u;
  // Pergament mit Holzrand
  cx.fillStyle = 'rgba(40,26,14,.85)';
  cx.beginPath();
  cx.roundRect(x - tw / 2 - 3 * u, y - 3 * u, tw + 6 * u, h + 6 * u, 9 * u);
  cx.fill();
  const g = cx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#f4e6c4');
  g.addColorStop(1, '#e2cc9c');
  cx.fillStyle = g;
  cx.beginPath();
  cx.roundRect(x - tw / 2, y, tw, h, 7 * u);
  cx.fill();
  // Fortschrittspunkte
  const n = STEPS.length,
    gap = 11 * u;
  for (let i = 0; i < n; i++) {
    const px = x + (i - (n - 1) / 2) * gap,
      py = y + 9 * u;
    const doneDot = free || i < T.step || (i === T.step && T.ph === 'praise');
    const cur = !free && i === T.step && T.ph === 'task';
    cx.fillStyle = doneDot ? '#c0402a' : cur ? '#6b4424' : 'rgba(107,68,36,.3)';
    const r = (cur ? 3.2 + Math.sin(game.tm * 5) * 0.6 : 2.6) * u;
    cx.beginPath();
    cx.moveTo(px, py - r);
    cx.lineTo(px + r, py);
    cx.lineTo(px, py + r);
    cx.lineTo(px - r, py);
    cx.fill();
  }
  cx.font = `700 ${11 * u}px "Pixelify Sans"`;
  cx.fillStyle = '#6b4424';
  const done = T.ph === 'praise';
  cx.fillText(
    free
      ? title
      : `${title}${need > 1 ? `  ${Math.min(T.cnt, need)} / ${need}` : ''}${done ? '  ✓' : ''}`,
    x,
    y + 27 * u,
  );
  cx.font = `700 ${13 * u}px "Pixelify Sans"`;
  cx.fillStyle = '#3a2414';
  cx.fillText(tip, x, y + 44 * u);
  cx.restore();
}
