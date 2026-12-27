/**
 * Das Wächtertor vor jedem Endgegner (#141): überall dieselbe Form, damit man es auf den ersten Blick erkennt – dunkles
 * Portal mit Hörnern und glimmenden Augen, in der Mitte eine runde Mulde für das Wächteramulett. In Dungeons mit
 * mehreren Haupträumen (`def.main`) bringt jeder gelöste Raum ein Stück; ist es ganz, geht das Tor auf und das Amulett
 * leuchtet über dem Durchgang. Reines Bild: Wann ein Tor aufgeht, steht in `game/tools.js` und `game/gate.js`.
 */
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { mainDone } from '../game/gate.js';
import { FO, SEAL } from '../world/tiles.js';
import { glowAt, line, oval, poly } from './halls.js';
import { VH, VW, cx } from './view.js';

const cache = new WeakMap();
/** Tür zum Endgegner: { d, x, y (Mitte in Pixeln), a (Drehung; 0 = Lio steht unten davor) } oder null. */
export function bossGate(w) {
  if (!w?.def?.boss) return null;
  if (cache.has(w)) return cache.get(w);
  const boss = Object.keys(w.def.rooms).find((k) => w.def.rooms[k].boss),
    d = w.doors.find((q) => q.a === boss || q.b === boss);
  let g = null;
  if (d && d.ty !== 's') {
    const [bx, by] = boss.split(',').map(Number),
      [ox, oy] = (d.a === boss ? d.b : d.a).split(',').map(Number),
      n = d.tiles.length;
    g = {
      d,
      x: (d.tiles.reduce((s, t) => s + t[0], 0) / n + 0.5) * TS,
      y: (d.tiles.reduce((s, t) => s + t[1], 0) / n + 0.5) * TS,
      a: by < oy ? 0 : by > oy ? Math.PI : bx > ox ? Math.PI / 2 : -Math.PI / 2,
    };
  }
  cache.set(w, g);
  return g;
}

/** Wie viel vom Amulett schon da ist: [Stücke, von]. */
export function amuletParts(w, open) {
  const main = w.def.main;
  if (main) return [mainDone(w), main.length];
  return [open || game.S.bkeys[w.id] ? 1 : 0, 1];
}

/** Das Amulett in seiner Mulde, `n` von `all` Stücken. */
function amulet(x, y, r, n, all, ac, glow) {
  oval(cx, '#120c12', x, y, r + 2.4);
  oval(cx, '#8a6a2c', x, y, r + 1.6);
  oval(cx, '#d8a83e', x, y - 0.5, r + 1.1);
  oval(cx, '#2a0f16', x, y, r - 0.4);
  if (glow) glowAt(x, y, r * 3.2, '255,205,110', 0.32 + 0.12 * Math.sin(game.tm * 3));
  for (let k = 0; k < all; k++) {
    const a0 = -Math.PI / 2 + (k / all) * Math.PI * 2,
      a1 = a0 + (Math.PI * 2) / all;
    if (k < n) {
      cx.fillStyle = '#ffd257';
      cx.beginPath();
      cx.moveTo(x, y);
      cx.arc(x, y, r - 1, a0, a1);
      cx.fill();
      cx.fillStyle = 'rgba(255,250,210,.6)';
      cx.beginPath();
      cx.moveTo(x, y);
      cx.arc(x, y, r - 1, a0, a0 + (a1 - a0) * 0.35);
      cx.fill();
    }
    if (all > 1) line(cx, '#4a2a18', 0.9, [x, y], [x + Math.cos(a0) * r, y + Math.sin(a0) * r]);
  }
  // Stein in der Mitte: glüht erst, wenn alles da ist
  oval(cx, '#3a1a20', x, y, r * 0.44);
  oval(cx, n >= all ? ac : '#6a2432', x, y, r * 0.32);
  if (n >= all) oval(cx, '#fff', x - r * 0.1, y - r * 0.12, r * 0.1);
}

/** Unter den Figuren gezeichnet, über Boden und Wänden. */
export function drawBossGate(lights) {
  const w = game.world,
    g = bossGate(w);
  if (!g) return;
  const { cam } = game;
  if (g.x < cam.x - 60 || g.x > cam.x + VW + 60 || g.y < cam.y - 60 || g.y > cam.y + VH + 60)
    return;
  const [tx, ty] = g.d.tiles[0],
    tile = w.t[ty * w.w + tx],
    open = tile === FO,
    ac = w.pal?.ac || '#ffb040',
    T = game.tm,
    [n, all] = amuletParts(w, open);
  if (tile === SEAL) return;
  cx.save();
  cx.translate(g.x, g.y);
  cx.rotate(g.a);
  if (!open) {
    // zwei Flügel aus dunklem Metall mit goldenen Nägeln
    poly(cx, '#231a22', [-9, -16], [9, -16], [9, 16], [-9, 16]);
    for (const s of [-1, 1]) {
      poly(cx, '#3d2c36', [s * 0.6, -15], [s * 8.4, -15], [s * 8.4, 15.4], [s * 0.6, 15.4]);
      poly(cx, '#54404a', [s * 1.4, -14], [s * 7.6, -14], [s * 7.6, -12.6], [s * 1.4, -12.6]);
      for (const y of [-10, 11.5]) for (const x of [2.6, 6.6]) oval(cx, '#d8a83e', s * x, y, 0.8);
    }
  } else {
    const q = cx.createLinearGradient(0, -16, 0, 16);
    q.addColorStop(0, 'rgba(0,0,0,.62)');
    q.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = q;
    cx.fillRect(-8, -16, 16, 32);
  }
  // Alles Wichtige liegt in der vorderen Kachel (y 0 … 16) und ragt etwas in den Raum: Darüber endet das Bild
  const done = game.S.done[w.id];
  for (const s of [-1, 1]) {
    poly(cx, 'rgba(0,0,0,.35)', [s * 8, 20], [s * 21, 20], [s * 23, 26], [s * 8, 26]);
    // Hörner
    poly(
      cx,
      '#15101a',
      [s * 16, 9],
      [s * 24, 6],
      [s * 26.6, -3],
      [s * 30, 9],
      [s * 25, 16],
      [s * 17, 17],
    );
    poly(
      cx,
      '#d8c49a',
      [s * 17.4, 10],
      [s * 24.6, 7.4],
      [s * 26.6, 0.6],
      [s * 28.4, 9],
      [s * 24.2, 14.4],
      [s * 17.4, 15.2],
    );
    poly(
      cx,
      '#a08a62',
      [s * 17.4, 13],
      [s * 24.6, 11.4],
      [s * 28, 7],
      [s * 28.4, 9],
      [s * 24.2, 14.4],
      [s * 17.4, 15.2],
    );
    // Pfeiler mit Goldkante und Sockel
    poly(cx, '#15101a', [s * 8, -16], [s * 18.6, -16], [s * 19.6, 23], [s * 8, 23]);
    poly(cx, '#4a3d52', [s * 9.4, -15], [s * 17.2, -15], [s * 17.8, 20], [s * 9.4, 20]);
    poly(cx, '#6b5a74', [s * 9.4, -15], [s * 11.6, -15], [s * 11.6, 20], [s * 9.4, 20]);
    line(cx, '#d8a83e', 1.2, [s * 8.8, -15], [s * 8.8, 20]);
    poly(cx, '#6b5a74', [s * 8, 18], [s * 19.6, 18], [s * 20.6, 23.4], [s * 8, 23.4]);
    line(cx, '#d8a83e', 0.9, [s * 8.6, 18.4], [s * 19.4, 18.4]);
  }
  // Sturz: eine Stirn mit glimmenden Augen
  poly(cx, '#15101a', [-20, -1], [20, -1], [20.4, 8], [9, 12.4], [-9, 12.4], [-20.4, 8]);
  poly(cx, '#574762', [-18.8, 0], [18.8, 0], [19, 7], [8.6, 11], [-8.6, 11], [-19, 7]);
  poly(cx, '#7a6886', [-18.8, 0], [18.8, 0], [18.8, 1.6], [-18.8, 1.6]);
  for (const s of [-1, 1]) {
    const e = 0.55 + 0.45 * Math.sin(T * 1.7);
    if (!done) glowAt(s * 13.6, 5.4, 8, '255,70,50', 0.5 * e);
    poly(cx, '#120c12', [s * 9.6, 4.4], [s * 17.6, 2], [s * 16.8, 7.4], [s * 11, 8.4]);
    poly(
      cx,
      done ? '#4a3d52' : `rgb(255,${90 + Math.round(70 * e)},70)`,
      [s * 10.8, 5],
      [s * 16.6, 3.2],
      [s * 15.8, 6.8],
      [s * 12, 7.4],
    );
  }
  // Mulde: im geschlossenen Tor, danach leuchtet das Amulett auf der Stirn über dem Durchgang
  if (open) amulet(0, 5.6, 5, all, all, ac, true);
  else {
    amulet(0, 10, 7.4, w.def.main ? n : 0, all, ac, n > 0);
    // Lio trägt es: Es schwebt zur Mulde und will hinein
    if (!w.def.main && n >= all && Math.hypot(game.P.x - g.x, game.P.y - g.y) < 76)
      amulet(0, 25 - Math.abs(Math.sin(T * 2.2)) * 14, 5, 1, 1, ac, true);
  }
  cx.restore();
  const c = Math.cos(g.a),
    s = Math.sin(g.a),
    at = (y) => [g.x - s * y, g.y + c * y];
  lights.push([...at(10), 40 + (n / all) * 12]);
}
