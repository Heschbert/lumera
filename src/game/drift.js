/**
 * Boote außerhalb der Rätselräume: Das Sturmhorn treibt sie nach derselben Regel wie in der Nebelgrotte
 * (`KITS.horn`): alle zugleich, bis sie anstoßen. Benutzt vom Floß im Schiffsfriedhof (hier) und von der Flutkammer
 * (`tide.js`). Zustand: `game.boats` = { w, ox, oy, h, m, s, b, won }. Gezeichnet in `render/drift.js`.
 */
import { sfx, tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from '../entities/combat.js';
import { KITS, plain } from '../world/kits.js';
import { RAFT, RAFT_AT } from '../world/wrecks.js';

const K = KITS.horn;
/** So nah am Becken muss Lio stehen (Felder), damit der Stoß die Boote erreicht. */
const NEAR = 5;

/** Neue Boote: `o` = { ox, oy, h, m, won() }. `done`: liegen schon am Steg. */
export function setBoats(o, done = false) {
  const q = { ...o, w: game.world, done, s: done ? K.done(o.m) : K.init(o.m), b: [] };
  game.boats = q;
  q.b = q.s.b.map((v) => ({ ...spot(q, v) }));
  return q;
}
const spot = (q, v) => {
  const i = v < 0 ? -1 - v : v;
  return { x: (q.ox + (i % 13) + 0.5) * TS, y: (q.oy + Math.floor(i / 13) + 0.5) * TS };
};
const near = (q) => {
  const x = game.P.x / TS,
    y = game.P.y / TS;
  return x > q.ox - NEAR && x < q.ox + 13 + NEAR && y > q.oy - NEAR && y < q.oy + q.h + NEAR;
};

/** Steht Lio so nah, dass sein Horn die Boote erreicht? */
export const nearBoats = () => !!game.boats && game.boats.w === game.world && near(game.boats);

/** Ein Stoß ins Horn (aus `kits.js`), Richtung `d` wie `P.dir`. */
export function blowBoats(d) {
  const q = game.boats;
  if (!q || q.done || q.off || q.w !== game.world || !near(q)) return;
  const s = K.act(q.m, q.s, 0, d);
  if (!s) return;
  const old = q.s.b.filter((v) => v < 0).length;
  for (const j of s.sunk) {
    burst(q.b[j].x, q.b[j].y, '#6ac8ff', 20, 60);
    Object.assign(q.b[j], spot(q, s.b[j]));
    floatTxt(q.b[j].x, q.b[j].y - 14, 'Vom Strudel zurückgeworfen', '#a8d8e8');
  }
  q.s = plain(s);
  if (q.s.b.filter((v) => v < 0).length > old) tone(440, 0.3, 'sine', 0.05, 160, 0.3);
  if (K.won(q.m, q.s)) {
    q.done = true;
    q.won();
  }
}

/** Jedes Bild: Boote gleiten; am Schiffsfriedhof liegt das Floß. */
export function boatsTick(dt) {
  let q = game.boats;
  if (q && q.w !== game.world) q = game.boats = game.deep = null;
  if (!q && game.world?.id === 'sea') q = raft();
  if (!q) return;
  for (let j = 0; j < q.b.length; j++) {
    const to = spot(q, q.s.b[j]),
      b = q.b[j],
      dx = to.x - b.x,
      dy = to.y - b.y,
      k = Math.min(1, dt * 3.2);
    b.x += dx * k;
    b.y += dy * k;
    if (Math.abs(dx) + Math.abs(dy) > 6 && Math.random() < 0.5)
      burst(b.x, b.y + 5, 'rgba(225,245,250,.7)', 1, 14, 0.5, 1.6);
  }
}

/** Das Floß mit der Seekiste. Liegt es an, steht die Truhe `se:m2` bereit (`hidden: 'raft'`). */
function raft() {
  const S = game.S,
    done = !!(S.cleared['sea:raft'] || S.opened['se:m2']);
  if (done) S.cleared['sea:raft'] = 1;
  const { ox, oy, h, m } = RAFT;
  if (!done) game.deep = { world: game.world, x0: ox, y0: oy, x1: ox + 12, y1: oy + h - 1 };
  return setBoats({ ox, oy, h, m, raft: 1, won: landed }, done);
}

function landed() {
  game.S.cleared['sea:raft'] = 1;
  game.deep = null;
  sfx.secret();
  floatTxt((RAFT_AT.x + 0.5) * TS, (RAFT_AT.y - 1) * TS, 'Das Floß liegt an!', '#ffe680');
  store();
}
