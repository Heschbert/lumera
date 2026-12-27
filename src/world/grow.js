/**
 * Epochen wachsen lassen (#137): Die sieben Zeiten sind als Grundriss von 60 × 46 Feldern beschrieben.
 * `enlarge` zieht diesen Grundriss an gewählten Stellen auseinander, spiegelt ihn auf Wunsch und lässt
 * `paint` das neue Land gestalten (world/lands.js). So hat jede Zeit mehr Platz und einen eigenen Schnitt.
 *
 *   cols/north  [Spalte, n]: nach dieser Spalte kommen n neue dazu; `north` gilt bis Zeile `seam`, `cols` darunter.
 *               Beide Listen ergeben dieselbe Breite. So liegt der Pass im Norden nicht über dem Strudel.
 *   rows        [Zeile, n]
 *   flip        Ost und West vertauschen
 *   road        Boden des Weges zwischen Pass und Stadt
 *
 * Bauwerke bleiben ganz (`fw` × `fh`), Figuren und Truhen daneben behalten ihren Abstand dazu. `at(x, y)`
 * rechnet eine Stelle des Grundrisses in die fertige Welt um (Ziele, Kamerafahrten, Szenen).
 */
import { rng } from '../core/rng.js';
import { KITS } from './kits.js';
import {
  BO,
  BU,
  CV,
  DG,
  EN,
  FL,
  G,
  KSO,
  LM,
  MN,
  PIT,
  PALI,
  RO,
  SA,
  SG,
  SOLID,
  TR,
  VOR,
} from './tiles.js';
import { mkWorld } from './world.js';

const NATURE = new Set([G, FL, DG, SA, MN, TR]);
const sum = (cuts) => cuts.reduce((n, c) => n + c[1], 0);
/** Neue Stelle einer alten Spalte oder Zeile. */
const shift = (cuts, v) => v + cuts.reduce((n, [c, k]) => (c < v ? n + k : n), 0);
/** Für jede neue Spalte die alte und ob sie eine Kopie ist. */
function sources(cuts, size) {
  const out = [];
  for (let v = 0; v < size; v++) {
    out.push([v, false]);
    const cut = cuts.find((c) => c[0] === v);
    for (let k = 0; cut && k < cut[1]; k++) out.push([v, true]);
  }
  return out;
}

/** Abstand eines Punktes zu einem Rechteck. */
const away = (x, y, l) =>
  Math.hypot(Math.max(l.x - x, 0, x - l.x - l.fw), Math.max(l.y - y, 0, y - l.y - l.fh));

/** Nächstes freies Feld (Ringe um die Stelle), damit niemand in einer Wand steht. */
function settle(w, x, y) {
  const free = (a, b) =>
    a > 1 && b > 1 && a < w.w - 2 && b < w.h - 2 && !SOLID.has(w.t[b * w.w + a]);
  const fx = Math.floor(x),
    fy = Math.floor(y);
  if (free(fx, fy)) return [x, y];
  for (let r = 1; r < 6; r++)
    for (let b = -r; b <= r; b++)
      for (let a = -r; a <= r; a++)
        if (Math.max(Math.abs(a), Math.abs(b)) === r && free(fx + a, fy + b))
          return [fx + a + 0.5, fy + b + 0.5];
  return [x, y];
}

/** Pinsel für `paint`: alles in Feldern der fertigen Welt. */
function brushes(w, at, R) {
  const W = w.w,
    ok = (x, y) => x >= 0 && y >= 0 && x < W && y < w.h;
  const k = {
    w,
    R,
    W,
    H: w.h,
    /** Feld (ganzzahlig) zu einer Stelle des Grundrisses. */
    at: (x, y) => at(x + 0.5, y + 0.5).map(Math.floor),
    tile: (x, y) => (ok(x, y) ? w.t[y * W + x] : RO),
    set: (x, y, t) => ok(x, y) && (w.t[y * W + x] = t),
    gnd: (x, y, g) => ok(x, y) && (w.g[y * W + x] = w.t[y * W + x] = g),
    rect(x0, y0, x1, y1, f) {
      const fn = typeof f === 'function' ? f : (x, y) => k.gnd(x, y, f);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (ok(x, y)) fn(x, y);
    },
    ell(cx, cy, rx, ry, f) {
      const fn = typeof f === 'function' ? f : (x, y) => k.gnd(x, y, f);
      k.rect(
        Math.floor(cx - rx),
        Math.floor(cy - ry),
        Math.ceil(cx + rx),
        Math.ceil(cy + ry),
        (x, y) => {
          const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
          if (d <= 1) fn(x, y, d);
        },
      );
    },
    /** Weg über Eckpunkte, `n` Felder breit; Wasser und Bauwerke bleiben. */
    road(pts, g, n = 1) {
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1],
          [bx, by] = pts[i];
        k.rect(
          Math.min(ax, bx),
          Math.min(ay, by),
          Math.max(ax, bx) + (ax === bx ? n - 1 : 0),
          Math.max(ay, by) + (ay === by ? n - 1 : 0),
          (x, y) => ![LM, EN, PALI, VOR].includes(k.tile(x, y)) && k.gnd(x, y, g),
        );
      }
    },
    lm(name, x, y, fw = 1, fh = 1, more) {
      k.rect(x, y, x + fw - 1, y + fh - 1, (a, b) => k.set(a, b, LM));
      w.lm.push({ k: name, x, y, fw, fh, ...more });
    },
    /**
     * Rätselfeld eines Zeitwerkzeugs (`game/kits.js`): 13 × 9 Zeichen ab Feld (x, y), `g` = Boden. `more`: k, id, glut …
     * Beim Spiegeln der Karte wird es mitgedreht (`turn`).
     */
    field(x, y, m, g, more) {
      m.forEach((row, b) =>
        [...row].forEach((c, a) => {
          k.gnd(x + a, y + b, g);
          if (c === '#') k.set(x + a, y + b, RO);
          else if (KITS[more.id].chars[c] === 'pit') k.set(x + a, y + b, PIT);
          else if (KITS[more.id].chars[c] === 'solid') k.set(x + a, y + b, KSO);
        }),
      );
      (w.fields ||= []).push({ ox: x, oy: y, m, ...more });
    },
    /** Deko, über die man läuft. */
    decor: (name, x, y) => w.lm.push({ k: name, x, y }),
    sign(x, y, txt) {
      k.set(x, y, SG);
      w.signs.push({ x, y, txt });
    },
    /** Truhe verlegen; `g` ist der Boden darunter. */
    chest(id, x, y, g) {
      const c = w.chests.find((n) => n.id === id);
      c.x = x + 0.5;
      c.y = y + 0.5;
      if (g !== undefined) k.gnd(x, y, g);
    },
    npc(id, x, y) {
      const n = w.npcs.find((m) => m.id === id);
      n.x = x;
      n.y = y;
    },
    /** Felskammer mit einem Felsbrocken als Tür; (x, y) ist die Mitte, `side` 1 = unten, -1 = oben. */
    vault(x, y, g, side = 1) {
      k.rect(x - 2, y - 2, x + 2, y + 2, (a, b) => k.set(a, b, RO));
      k.rect(x - 1, y - 1, x + 1, y + 1, g);
      k.gnd(x, y + 2 * side, g);
      k.set(x, y + 2 * side, BO);
      k.rect(x - 1, y + 3 * side, x + 1, y + 3 * side, g);
    },
    vortex(x, y, g) {
      const v = w.vortex,
        under = w.g[v.y * W + v.x];
      k.gnd(v.x, v.y, under);
      k.gnd(x, y, VOR);
      w.g[y * W + x] = g ?? under;
      w.vortex = { x, y };
      w.start = { x: x + 0.5, y: y + 0.5 };
      w.home = { x: x + 0.5, y: y - 2.5 };
    },
    foe: (kind, x, y) => w.spawns.push([kind, x, y]),
  };
  return k;
}

/**
 * @param {() => any} build erzeugt den Grundriss
 * @param {{cols:number[][], north:number[][], rows:number[][], seam?:number, flip?:boolean, road:number,
 *   paint:(k:ReturnType<typeof brushes>)=>void, seed?:number}} cfg
 */
export function enlarge(build, cfg) {
  const { cols, north, rows, seam = 18, flip, road } = cfg;
  const plan = build(),
    W0 = plan.w,
    H0 = plan.h,
    W = W0 + sum(cols),
    H = H0 + sum(rows);
  if (sum(north) !== sum(cols)) throw new Error(plan.id + ': Norden und Süden ungleich breit');
  const cutsAt = (y) => (y <= seam ? north : cols);

  /** Feste Umrechnung einer Stelle, ohne Bauwerke. */
  const plain = (x, y) => {
    const fx = Math.floor(x),
      fy = Math.floor(y);
    return [shift(cutsAt(fy), fx) + x - fx, shift(rows, fy) + y - fy];
  };
  /** Wie `plain`, aber was an einem Bauwerk steht, bleibt daran. */
  const rigid = (x, y) => {
    let best = null,
      low = 1.7;
    for (const l of plan.lm) {
      if (!l.fw) continue;
      const d = away(x, y, l);
      if (d < low) ((low = d), (best = l));
    }
    if (!best) return plain(x, y);
    const [ax, ay] = plain(best.x, best.y);
    return [ax + x - best.x, ay + y - best.y];
  };
  const mirror = ([x, y]) => (flip ? [W - x, y] : [x, y]);

  function grow() {
    const p = build(),
      w = Object.assign(mkWorld(p.id, W, H, G), { ow: true, song: p.song }),
      R = rng(cfg.seed || W * 131 + H);
    const src = (x, y) => (x < 0 || y < 0 || x >= W0 || y >= H0 ? RO : p.t[y * W0 + x]);
    // Wand oder Hecke, die in Dehnrichtung wirklich durchläuft (sonst ist es ein einzelner Brocken)
    const wall = (x, y, t, cx, cy) =>
      (cx && src(x - 1, y) === t && src(x + 1, y) === t && (x > W0 - 5 || src(x + 2, y) === t)) ||
      (cy && src(x, y - 1) === t && src(x, y + 1) === t);
    const X = { n: sources(north, W0), s: sources(cols, W0) },
      Y = sources(rows, H0);
    for (let y = 0; y < H; y++) {
      const [oy, cy] = Y[y];
      for (let x = 0; x < W; x++) {
        const [ox, cx] = X[oy <= seam ? 'n' : 's'][x],
          i = y * W + x;
        let t = src(ox, oy),
          g = p.g[oy * W0 + ox];
        const rim = ox < 2 || oy < 2 || ox >= W0 - 2 || oy >= H0 - 2;
        if ((cx || cy) && !rim) {
          // Neues Land: Natur locker aus der Umgebung, Wände und Wege gehen durch, Einzelstücke bleiben einzeln
          if (NATURE.has(t) || ((t === RO || t === BU) && !wall(ox, oy, t, cx, cy))) {
            const a = ox + Math.floor(R() * 5) - 2,
              b = oy + Math.floor(R() * 3) - 1,
              inside = a > 1 && b > 1 && a < W0 - 2 && b < H0 - 2;
            t = inside && NATURE.has(src(a, b)) && src(a, b) !== TR ? src(a, b) : g;
            if (NATURE.has(t)) g = t;
            if (inside && src(a, b) === TR && NATURE.has(g)) t = TR;
          } else if ([BO, EN, VOR, SG, CV].includes(t)) t = g;
        }
        if (t === LM || t === SG || t === VOR || t === EN) t = g;
        w.t[i] = t;
        w.g[i] = g;
      }
    }
    const put = (x, y, t) => (w.t[y * W + x] = t);
    // Bauwerke als Ganzes setzen
    for (const l of p.lm) {
      if (!l.fw) {
        const [x, y] = plain(l.x, l.y);
        w.lm.push({ ...l, x, y });
        continue;
      }
      const [x, y] = plain(l.x, l.y);
      for (let b = 0; b < l.fh; b++)
        for (let a = 0; a < l.fw; a++) if (src(l.x + a, l.y + b) === LM) put(x + a, y + b, LM);
      w.lm.push({ ...l, x, y });
    }
    const cell = (x, y) => rigid(x + 0.5, y + 0.5).map(Math.floor);
    w.ent = p.ent.map((e) => {
      const [x, y] = cell(e.x, e.y);
      put(x, y, EN);
      return { ...e, x, y };
    });
    w.signs = p.signs.map((s) => {
      const [x, y] = cell(s.x, s.y);
      return { ...s, x, y };
    });
    w.acts = Object.fromEntries(
      Object.entries(p.acts || {}).map(([key, v]) => [
        cell(...key.split(',').map(Number)).join(),
        v,
      ]),
    );
    const spot = (o) => {
      const [x, y] = rigid(o.x, o.y);
      return { ...o, x, y };
    };
    w.npcs = p.npcs.map(spot);
    w.chests = p.chests.map(spot);
    w.spawns = p.spawns.map(([k, x, y]) => [k, ...plain(x, y)]);
    // Bereiche: Ecken umrechnen
    const box = (b) => {
      const o = { ...b };
      const y0 = b.y0 ?? seam + 1;
      if (b.x0 !== undefined) o.x0 = plain(b.x0, y0)[0];
      if (b.x1 !== undefined) o.x1 = plain(b.x1, y0)[0];
      if (b.y0 !== undefined) o.y0 = plain(0, b.y0)[1];
      if (b.y1 !== undefined) o.y1 = plain(0, b.y1)[1];
      if (flip && o.x0 !== undefined) [o.x0, o.x1] = [W - o.x1, W - o.x0];
      return o;
    };
    w.safe = box(p.safe);
    if (p.grey) w.grey = box(p.grey);
    if (p.fog) w.fog = p.fog.map(box);
    if (p.sea) w.sea = { x0: plain(p.sea.x0, seam + 1)[0], y0: 0, x1: W - 1, y1: H - 1 };
    const [vx, vy] = plain(p.vortex.x, p.vortex.y);
    w.vortex = { x: vx, y: vy };
    if (p.crossAt) {
      const [x, y] = plain(p.crossAt.x, p.crossAt.y);
      w.crossAt = { x, y };
    }
    if (flip) turn(w);
    // Pass und Stadt verbinden
    const [nx] = mirror(plain(30.5, seam)).map(Math.floor),
      [sx] = mirror(plain(30.5, seam + 1)).map(Math.floor),
      y0 = shift(rows, seam) + 1,
      y1 = shift(rows, seam + 1);
    for (let y = y0; y <= y1; y++)
      for (let x = Math.min(nx, sx) - 1; x <= Math.max(nx, sx) + 1; x++) {
        // erst hinunter bis zur Mitte des Streifens, dann hinüber
        const mid = Math.floor((y0 + y1) / 2),
          on = Math.abs(y - mid) <= 1 || Math.abs(x - (y < mid ? nx : sx)) <= 1;
        if (on) w.g[y * W + x] = put(x, y, road);
        else if ([RO, TR].includes(w.t[y * W + x])) w.g[y * W + x] = put(x, y, G);
      }
    put(w.vortex.x, w.vortex.y, VOR);
    w.start = { x: w.vortex.x + 0.5, y: w.vortex.y + 0.5 };
    w.home = { x: w.vortex.x + 0.5, y: w.vortex.y - 2.5 };
    for (const s of w.signs) {
      s.y = Math.max(s.y, 0);
      put(s.x, s.y, SG);
    }
    const mine = (x, y) => mirror(rigid(x, y));
    cfg.paint(brushes(w, mine, R));
    for (const o of [...w.npcs, ...w.chests]) [o.x, o.y] = settle(w, o.x, o.y);
    for (const s of w.spawns) [s[1], s[2]] = settle(w, s[1], s[2]).map(Math.floor);
    return w;
  }

  /** Ost und West vertauschen. */
  function turn(w) {
    for (const a of [w.t, w.g]) for (let y = 0; y < H; y++) a.subarray(y * W, y * W + W).reverse();
    for (const l of w.lm) l.x = W - l.x - (l.fw || 1);
    for (const o of [...w.npcs, ...w.chests]) o.x = W - o.x;
    for (const o of [...w.ent, ...w.signs]) o.x = W - 1 - o.x;
    for (const s of w.signs) s.txt = s.txt.replace(/→/g, '←');
    for (const s of w.spawns) s[1] = W - 1 - s[1];
    w.vortex.x = W - 1 - w.vortex.x;
    if (w.crossAt) w.crossAt.x = W - 1 - w.crossAt.x;
    const other = { '/': '\\', '\\': '/', '<': '>', '>': '<' };
    w.fields = w.fields?.map((f) => ({
      ...f,
      ox: W - f.ox - 13,
      m: f.m.map((r) =>
        [...r]
          .reverse()
          .map((c) => other[c] || c)
          .join(''),
      ),
    }));
    w.acts = Object.fromEntries(
      Object.entries(w.acts).map(([key, v]) => {
        const [x, y] = key.split(',').map(Number);
        return [W - 1 - x + ',' + y, v];
      }),
    );
  }

  const done = grow();
  /** Stelle des Grundrisses in der fertigen Welt: bei Figuren und Truhen deren neuer Platz. */
  const at = (x, y) => {
    let best = null,
      low = 1.3;
    for (const [list, now] of [
      [plan.npcs, done.npcs],
      [plan.chests, done.chests],
    ])
      list.forEach((o, i) => {
        const d = Math.hypot(o.x - x, o.y - y);
        if (d < low) ((low = d), (best = [now[i], o]));
      });
    if (!best) return mirror(rigid(x, y));
    return [best[0].x + (x - best[1].x) * (flip ? -1 : 1), best[0].y + y - best[1].y];
  };
  return {
    gen: grow,
    at,
    /** Wie `at`, für Punkte { x, y }. */
    pt: (o) => {
      const [x, y] = at(o.x, o.y);
      return { ...o, x, y };
    },
    /** Tore: alle Felder [x, y]. */
    gate: (list) =>
      list.map(([x, y]) => {
        const [a, b] = mirror(plain(x + 0.5, y));
        return [Math.floor(a), b];
      }),
    chests: (test) => done.chests.filter(test).map((c) => ({ ...c })),
  };
}
