/**
 * Waffenübungsplatz: der Hof der Wärter als fester Ort zum Üben. Alle Werkzeuge liegen
 * bereit (geliehen, beim Gehen ist alles wieder weg, was Lio vorher nicht hatte), dazu
 * Stationen für jedes Werkzeug: Strohpuppen und Büsche (Schwert), Steinaugen (Bogen),
 * rissige Mauer und Felsbrocken (Bomben), Abgrund mit Pfosten (Haken), erloschene Fackeln
 * und Dornen (Laterne), schwere Steine (Kraftreif), Kristallschalter (Bumerang), Becken
 * (Flossen). Was zerstört ist, wächst nach kurzer Zeit nach.
 * Hinter dem Tor die Arena: nur Gegner, die Lio schon besiegt hat (`S.beat`, Bosse aus
 * `S.cleared`), in der Stärke ihres Gebiets. Keine Beute, keine Erfahrung, kein echter Tod.
 * Während Lio hier ist, wird nicht gespeichert (`store` in core/save.js).
 */
import { sfx } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { ITEM_NAMES, store } from '../core/save.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from '../entities/combat.js';
import { ED, mkEnemy } from '../entities/enemies.js';
import { buildLayer, setTile } from '../render/chunks.js';
import { cv, cx } from '../render/view.js';
import { ask, say } from '../ui/dialog.js';
import { DUN } from '../world/dungeons.js';
import { BO, BU, CR, CRY, DRY, DW, EY, FO, LM, PIT, POST, RK, TOU, WA } from '../world/tiles.js';
import { mkWorld } from '../world/world.js';
import { enterWorld, transition } from './flow.js';
import { AREA_LV, enemyHpMul } from './progress.js';
import { presentBoss } from './rooms.js';
import { drawYardLight } from './tutorial.js';

const W = 45,
  H = 11;
/** Arena: genau eine Raumzelle (Raum 2,0), damit Boss-Verhalten mit Raumgrenzen passt. */
const ARENA = { x0: 30, x1: 44, gate: [29, 5] };
const PAL = {
  f1: '#c9ad80',
  f2: '#c5a97b',
  w: '#3a2a1c',
  wt: '#86603a',
  ac: '#ffe2a0',
  dark: 0,
  name: 'Waffenübungsplatz',
};

/** Anzeigenamen der einfachen Gegner (Bosse tragen ihren Namen in `ED`). */
export const FOE_NAME = {
  slime: 'Schleim',
  bat: 'Fledermaus',
  knight: 'Ritter',
  archer: 'Bogenschütze',
  scorp: 'Skorpion',
  wisp: 'Irrlicht',
  warden: 'Rostritter',
  saber: 'Säbelzahn',
  boar: 'Keiler',
  crab: 'Krabbe',
  pirate: 'Pirat',
  rat: 'Ratte',
  bot: 'Blechknecht',
  spark: 'Funke',
  drone: 'Drohne',
};

/** Requisiten [Art, x, y, Breite, Höhe, fest]. */
const PROPS = [
  ['weapons', 2, 1, 3, 1, 1],
  ['armor', 5, 1, 1, 1, 1],
  ['banner', 8, 0, 1, 1, 0],
  ['banner', 22, 0, 1, 1, 0],
  ['banner', 34, 0, 1, 1, 0],
  ['banner', 40, 0, 1, 1, 0],
  ['torch', 1, 3, 1, 1, 1],
  ['torch', 28, 3, 1, 1, 1],
  ['torch', 31, 1, 1, 1, 1],
  ['torch', 43, 1, 1, 1, 1],
  ['barrel', 1, 9, 1, 1, 1],
  ['hay', 6, 9, 2, 1, 1],
  ['bench', 33, 9, 3, 1, 1],
  ['bench', 39, 9, 3, 1, 1],
];
const TORCHES = PROPS.filter((p) => p[0] === 'torch');

/** Übungsstationen als Kacheln [Art, x, y]. */
const STATIONS = [
  ...[2, 3, 4, 5].map((x) => [BU, x, 8]),
  [EY, 11, 1],
  [EY, 13, 1],
  [EY, 15, 1],
  [DW, 18, 1],
  [DW, 19, 1],
  [DW, 20, 1],
  [DW, 18, 2],
  [CR, 19, 2],
  [DW, 20, 2],
  [BO, 12, 8],
  [BO, 14, 8],
  ...[6, 7, 8].flatMap((y) => [16, 17].map((x) => [WA, x, y])),
  ...[4, 5, 6, 7, 8].flatMap((y) => [22, 23].map((x) => [PIT, x, y])),
  [POST, 25, 5],
  [POST, 20, 7],
  [TOU, 26, 1],
  [TOU, 27, 1],
  [DRY, 25, 9],
  [DRY, 26, 9],
  [DRY, 27, 9],
  [RK, 26, 3],
  [RK, 27, 4],
  [CRY, 27, 7],
];
const DUMMIES = [
  [7, 4],
  [9, 6],
  [5, 6],
];
/** Steinmauern (statt Palisade): Bombenwand und die Mauer zwischen Hof und Arena. */
const stone = (x, y) => (x >= 18 && x <= 20 && y <= 2) || x === 29 || x === 30;

/** Welt des Übungsplatzes, bei jedem Betreten frisch (nichts bleibt liegen). */
export function genArms() {
  const w = mkWorld('arms', W, H, FO);
  w.inside = 'arms';
  w.yard = { stone };
  w.pal = { ...PAL };
  const set = (x, y, t) => (w.t[y * W + x] = t);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1 || x === 29 || x === 30) set(x, y, DW);
  set(29, 5, FO);
  set(30, 5, FO);
  for (const [t, x, y] of STATIONS) set(x, y, t);
  for (const [k, x, y, pw, ph, solid] of PROPS) {
    if (solid) for (let b = y; b < y + ph; b++) for (let a = x; a < x + pw; a++) set(a, b, LM);
    w.lm.push({ k: 'in_' + k, x, y, pw, ph });
  }
  w.orig = w.t.slice();
  w.acts = {};
  const src = game.over && game.over.npcs.find((n) => n.id === 'aldren');
  w.npcs = [
    { col: '#5a5aa0', hair: '#e8e8e8', ...src, x: 3.5, y: 4.6, name: 'Aldren', after: 0, until: 0 },
  ];
  w.start = { x: 3.5, y: 6.5 };
  w.ent = [];
  w.doors = [];
  return w;
}

/** Bosse, deren Raum Lio schon geräumt hat, mit dem Gebiet, aus dem sie stammen. */
export function beatenBosses(S = game.S) {
  const out = [];
  for (const [id, d] of Object.entries(DUN)) {
    if (!d.boss || !ED[d.boss]) continue;
    const k = Object.keys(d.rooms).find((r) => d.rooms[r].boss);
    if (k && S.cleared[id + ':' + k]) out.push({ t: d.boss, lv: AREA_LV[id] || 1 });
  }
  return out;
}

/** Einfache Gegner, die Lio schon besiegt hat (`S.beat`: Art → höchste Gebietsstufe). */
export function beatenFoes(S = game.S) {
  return Object.entries(S.beat || {})
    .filter(([t]) => FOE_NAME[t] && ED[t] && !ED[t].boss)
    .map(([t, lv]) => ({ t, lv }));
}

/** Platz betreten: alles leihen, was Lio noch nicht hat. */
export function enterArms(back = { x: game.P.x / TS, y: game.P.y / TS }) {
  const S = game.S;
  game.arms = {
    keep: { items: { ...S.items }, bombs: S.bombs, arrows: S.arrows, sel: S.sel, hp: S.hp },
    back,
    fight: null,
    gone: {},
    clock: 0,
  };
  for (const it of ITEM_NAMES) S.items[it] = true;
  S.bombs = Math.max(S.bombs || 0, 20);
  S.arrows = Math.max(S.arrows || 0, 30);
  transition(() => {
    const w = genArms();
    buildLayer(w);
    enterWorld(w, w.start.x, w.start.y, 1);
    for (const [x, y] of DUMMIES) game.ents.push(mkEnemy('dummy', (x + 0.5) * TS, (y + 0.5) * TS));
    say([
      'Aldren|Der Hof der Wärter. Nimm, was da liegt – zurückgeben musst du es trotzdem.',
      'Aldren|Hinter dem Tor ist die Arena. Dort wartet nur, was du schon einmal bezwungen hast.',
    ]);
  });
}

/** Zurück ins Dorf: Leihgaben weg, Leben wie vorher (oder besser). */
export function leaveArms() {
  const A = game.arms;
  if (!A || A.leaving) return;
  A.leaving = 1;
  const S = game.S;
  endFight();
  transition(() => {
    S.items = { ...A.keep.items };
    S.bombs = A.keep.bombs;
    S.arrows = A.keep.arrows;
    S.sel = A.keep.sel;
    S.hp = Math.max(A.keep.hp, Math.min(S.hp, S.max));
    delete S.tiles.arms;
    game.P.carry = 0;
    game.arms = null;
    enterWorld(game.over, A.back.x, A.back.y, 1);
    store();
  });
}

/** Aldren auf dem Platz: Gegner wählen oder gehen. */
export function armsTalk() {
  const A = game.arms;
  if (!A) return;
  if (A.fight) return say(['Aldren|Erst zu Ende kämpfen. Oder sterben. Beides lehrreich.']);
  ask(
    'Aldren',
    'Was willst du?',
    ['Gegner in der Arena', 'Endgegner in der Arena', 'Zurück ins Dorf', 'Weiter üben'],
    (k) => {
      if (k === 0) pickFoe(beatenFoes(), 0, false);
      else if (k === 1) pickFoe(beatenBosses(), 0, true);
      else if (k === 2) leaveArms();
    },
  );
}

/** Auswahlliste in Seiten zu drei Einträgen. */
function pickFoe(list, page, boss) {
  if (!list.length)
    return say([
      boss
        ? 'Aldren|Du hast noch keinen Herrn eines Tempels bezwungen. Erst draußen, dann hier.'
        : 'Aldren|Gegen wen? Du hast ja noch keinen besiegt. Geh erst raus.',
    ]);
  const per = 3,
    part = list.slice(page * per, page * per + per);
  const more = list.length > (page + 1) * per;
  const opts = part.map((f) => ED[f.t].name || FOE_NAME[f.t]);
  if (more) opts.push('Weitere …');
  opts.push('Doch nicht');
  ask('Aldren', boss ? 'Wen willst du noch einmal sehen?' : 'Gegen wen?', opts, (k) => {
    if (k < part.length) return startFight(part[k], boss);
    if (more && k === part.length) return pickFoe(list, page + 1, boss);
  });
}

/** Gegner in Gebietsstärke erzeugen. */
function spawnAt(f, x, y) {
  const e = mkEnemy(f.t, x, y);
  const hp = Math.max(1, Math.round((e.max / e.hm) * enemyHpMul(f.lv)));
  Object.assign(e, { hp, max: hp, lv: f.lv, hm: enemyHpMul(f.lv), arena: 1 });
  return e;
}

/** Kampf beginnen: Lio ins Tor, Tor zu, Gegner rein. */
function startFight(f, boss) {
  const A = game.arms;
  const w = game.world;
  transition(() => {
    game.P.x = (ARENA.x0 + 1.5) * TS;
    game.P.y = 5.5 * TS;
    for (const x of [29, 30]) setTile(w, x, 5, DW, false);
    game.room = { x: 2, y: 0, k: 'arena', def: {} };
    game.roomCam = { x: (ARENA.x0 + 7.5) * TS, y: 5.5 * TS };
    const cxp = ((ARENA.x0 + ARENA.x1) / 2 + 0.5) * TS;
    const list = boss
      ? [spawnAt(f, cxp, 4 * TS)]
      : [0, 1, 2].map((i) => spawnAt(f, cxp + (i - 1) * 2.5 * TS, (3 + i) * TS));
    game.ents = game.ents.filter((e) => e.t === 'dummy').concat(list);
    A.fight = { foes: list, boss, hp: game.S.hp };
    if (boss) {
      game.boss = list[0];
      presentBoss(list[0]);
    } else sfx.door();
  });
}

/** Tor wieder auf, Arena leer. */
function endFight() {
  const A = game.arms;
  if (!A || !A.fight) return;
  const w = game.world;
  if (w.id === 'arms') for (const x of [29, 30]) setTile(w, x, 5, FO, false);
  game.ents = game.ents.filter((e) => !e.arena);
  game.boss = null;
  game.room = null;
  A.fight = null;
}

/** Ein Arenagegner fällt (aus `killEnemy`): kein Lohn, nur Ruhm. */
export function arenaKill(e) {
  const A = game.arms;
  e.dead = 0.3;
  burst(e.x, e.y, '#ffe2a0', e.boss ? 40 : 14, e.boss ? 140 : 80);
  sfx.enemyDie();
  if (!A || !A.fight) return;
  if (A.fight.foes.every((f) => f.hp <= 0)) {
    sfx.secret();
    floatTxt(game.P.x, game.P.y - 24, A.fight.boss ? 'Bezwungen!' : 'Sieg!', '#ffe2a0');
    game.boss = null;
    setTimeout(endFight, 1400);
  }
}

/** Lio fällt auf dem Platz (aus `hurtPlayer`): Aldren zieht ihn raus, kein echter Tod. */
export function armsDefeat() {
  const A = game.arms;
  if (!A || game.world.id !== 'arms') return false;
  const S = game.S;
  S.hp = Math.max(1, Math.ceil(S.max * 0.5));
  game.P.inv = 2;
  transition(() => {
    endFight();
    game.P.x = 4.5 * TS;
    game.P.y = 5.5 * TS;
    say([
      'Aldren|Liegen bleiben ist hier erlaubt. Draußen nicht.',
      'Aldren|Steh auf. Noch mal, wenn du willst.',
    ]);
  });
  return true;
}

/** Jedes Bild: Zerstörtes wächst nach, Vorräte auffüllen. */
export function armsTick(dt) {
  const A = game.arms;
  const w = game.world;
  if (!A || A.leaving) return;
  if (w.id !== 'arms') {
    if (!game.fadeDir) leaveArms();
    return;
  }
  const S = game.S;
  if (S.bombs < 5) S.bombs = 20;
  if ((S.arrows || 0) < 5) S.arrows = 30;
  A.clock += dt;
  if (A.clock < 1) return;
  A.clock = 0;
  const now = game.tm;
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < 29; x++) {
      const i = y * W + x,
        t0 = w.orig[i];
      if (w.t[i] === t0) {
        delete A.gone[i];
        continue;
      }
      A.gone[i] ??= now;
      const far = Math.hypot(game.P.x / TS - x - 0.5, game.P.y / TS - y - 0.5) > 3;
      if (far && now - A.gone[i] > 6 && !(game.P.carry && t0 === RK)) {
        setTile(w, x, y, t0, false);
        burst((x + 0.5) * TS, (y + 0.5) * TS, '#e8d4a8', 8, 30);
        delete A.gone[i];
      }
    }
}

/** Morgenlicht und Fackeln (Welt). */
export function drawArmsWorld() {
  if (!game.arms || game.world.id !== 'arms') return;
  drawYardLight(W, H, TORCHES);
}

/** Kurzer Hinweis oben, solange nicht gekämpft wird (Bildschirm). */
export function drawArmsScreen() {
  const A = game.arms;
  if (!A || game.world.id !== 'arms' || A.fight) return;
  const u = cv.height / 400;
  const tip = 'Alle Werkzeuge geliehen · Aldren: Arena oder gehen';
  cx.save();
  cx.font = `700 ${10 * u}px "Pixelify Sans"`;
  cx.textAlign = 'center';
  const tw = cx.measureText(tip).width + 24 * u;
  cx.fillStyle = 'rgba(40,26,14,.72)';
  cx.beginPath();
  cx.roundRect(cv.width / 2 - tw / 2, 10 * u, tw, 20 * u, 7 * u);
  cx.fill();
  cx.fillStyle = '#f4e6c4';
  cx.fillText(tip, cv.width / 2, 24 * u);
  cx.restore();
}
