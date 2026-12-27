/**
 * Hallen, die sich verändern (`world/halls.js`): stellt die Kacheln nach dem Zustand, kündigt jede Änderung an und
 * schiebt Lio heraus, wo der Boden verschwindet. Zustand: `game.hall` = { w, H, st, t, next, warn, solved }.
 * Verlässt Lio die Halle, beginnt sie von vorn; gelöst bleibt gelöst. Was nur eine Halle kann, steht in `EXTRA`.
 */
import { noise, sfx, tone } from '../audio/audio.js';
import { RH, RW, TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst, floatTxt, hurtPlayer } from '../entities/combat.js';
import { mkEnemy } from '../entities/enemies.js';
import { setTile } from '../render/chunks.js';
import { HALLS, HH, HW, WARN, at, findIn } from '../world/halls.js';
import { FO, KSO, PIT } from '../world/tiles.js';
import { showBanner } from './flow.js';
import { gateStep } from './gate.js';
import { solveRoom } from './tools.js';

const origin = (H) => {
  const [x, y] = H.k.split(',').map(Number);
  return [x * RW + 1, y * RH + 1];
};
/** Feld (0…251) einer Weltkachel, oder -1. */
export const hallCell = (H, x, y) => {
  const [ox, oy] = origin(H),
    a = x - ox,
    b = y - oy;
  return a < 0 || b < 0 || a >= HW || b >= HH ? -1 : b * HW + a;
};
/** Mitte eines Felds in Pixeln. */
export const hallMid = (H, i) => {
  const [ox, oy] = origin(H);
  return [(ox + (i % HW) + 0.5) * TS, (oy + Math.floor(i / HW) + 0.5) * TS];
};
const lioCell = (H) => hallCell(H, Math.floor(game.P.x / TS), Math.floor(game.P.y / TS));
/** So lange dauert die Fahrt einer Lichtinsel. */
export const RIDE = 0.5;
const TILE = { '.': FO, '#': KSO, '~': PIT };

/** Kacheln stellen. */
function lay(h) {
  const { H, st, w } = h,
    [ox, oy] = origin(H);
  for (let i = 0; i < HW * HH; i++) {
    const t = TILE[H.tile(at(H, i), st, i)],
      x = ox + (i % HW),
      y = oy + Math.floor(i / HW);
    if (w.t[y * w.w + x] !== t) setTile(w, x, y, t);
  }
}

/** Lio steht auf einem Feld, das es gleich nicht mehr gibt: ans nächste freie, mit einem Treffer. */
function shove(h) {
  const { H, st } = h,
    i = lioCell(H);
  if (i < 0 || H.tile(at(H, i), st, i) === '.') return;
  let best = -1,
    bd = 1e9;
  for (let j = 0; j < HW * HH; j++) {
    if (H.tile(at(H, j), st, j) !== '.') continue;
    const d = Math.hypot((j % HW) - (i % HW), Math.floor(j / HW) - Math.floor(i / HW));
    if (d < bd) ((bd = d), (best = j));
  }
  if (best < 0) return;
  hurtPlayer(1, game.P.x, game.P.y);
  [game.P.x, game.P.y] = hallMid(H, best);
  game.P.roll = game.P.kt = game.P.vx = game.P.vy = 0;
  burst(game.P.x, game.P.y, '#dfe8f4', 18, 70);
}

/** Welche Felder ändern sich zwischen zwei Zuständen? Liste [Feld, neue Art]. */
export function changes(H, a, b) {
  const out = [];
  for (let i = 0; i < HW * HH; i++) {
    const c = at(H, i),
      t = H.tile(c, b, i);
    if (H.tile(c, a, i) !== t) out.push([i, t]);
  }
  return out;
}

/** Neuen Zustand ankündigen; nach `WARN` Sekunden gilt er. */
function plan(h, st, quick) {
  const list = changes(h.H, h.st, st);
  if (!list.length) return settle(h, st);
  h.next = st;
  h.list = list;
  h.warn = h.wmax = quick ? 0.7 : WARN;
  noise(0.5, 0.05, 260);
}

function settle(h, st) {
  const { H } = h,
    i = lioCell(H),
    j = H.carry && i >= 0 && st.lit?.length === h.st.lit?.length ? H.carry(h.st, st, i) : i;
  // Lio fährt mit: erst rutscht er mit der Insel hinüber, dann darf er wieder laufen
  h.ride =
    j !== i
      ? { dx: ((j % HW) - (i % HW)) * TS, dy: (Math.floor(j / HW) - Math.floor(i / HW)) * TS, t: 0 }
      : null;
  h.was = h.st;
  h.st = st;
  h.next = h.list = null;
  lay(h);
  if (!h.ride) shove(h);
  h.at = game.tm;
  EXTRA[h.id]?.changed?.(h);
  if (!h.solved && h.H.won(st)) win(h);
}

function win(h) {
  h.solved = true;
  solveRoom(h.H.done);
  const gate = gateStep(h.H.done);
  if (gate) floatTxt(game.P.x, game.P.y - 34, gate, '#ffe680');
  tone(294, 0.5, 'sine', 0.05);
  tone(440, 0.6, 'sine', 0.05, 0, 0.18);
  showBanner(EXTRA[h.id]?.end || 'Der Weg ist frei.', true);
}

/** Lio benutzt etwas vor sich (A, oder ein Zeitwerkzeug mit Namen `tool`). Wahr, wenn hier etwas war. */
export function hallUse(fx, fy, tool) {
  const h = game.hall;
  if (!h || h.w !== game.world || h.solved) return false;
  const i = hallCell(h.H, Math.floor(fx / TS), Math.floor(fy / TS));
  if (i < 0) return false;
  const st = h.H.use?.(at(h.H, i), h.st, i);
  if (!st) return !!EXTRA[h.id]?.deny?.(h, at(h.H, i), i);
  if (h.next) return true; // es ändert sich gerade schon etwas
  if (h.H.tool && !tool && h.H.tool !== 'any') {
    floatTxt(game.P.x, game.P.y - 18, EXTRA[h.id]?.need || 'Womit?', '#d8d0c0');
    return true;
  }
  EXTRA[h.id]?.used?.(h, i, st);
  plan(h, st, true);
  return true;
}

/** Werkzeug, das am eigenen Platz wirkt (Hologramm). Wahr, wenn die Halle es kennt. */
export function hallSelf(tool) {
  const h = game.hall;
  if (!h || h.w !== game.world || h.solved || !h.H.self || h.H.tool !== tool) return false;
  const i = lioCell(h.H),
    st = i >= 0 && h.H.self(h.st, i);
  if (!st) return false;
  const soon = h.next && h.H.self(h.next, i, h.st.ch);
  EXTRA[h.id]?.used?.(h, i, st);
  settle(h, st);
  // der angekündigte Wechsel kommt trotzdem, nur ohne das, was das Abbild jetzt hält
  if (soon) ((h.next = soon), (h.list = changes(h.H, st, soon)));
  return true;
}

/** Jedes Bild. */
export function hallTick(dt) {
  const w = game.world,
    H = HALLS[w?.id];
  if (!H || game.room?.k !== H.k) {
    const h = game.hall;
    if (h && h.w === w && !h.solved) ((h.st = h.H.init()), lay(h));
    if (h) game.hall = null;
    return;
  }
  let h = game.hall;
  if (!h || h.w !== w) {
    const solved = !!game.S.cleared[w.id + ':' + H.done + ':pz'];
    h = game.hall = { id: w.id, w, H, st: solved ? H.end() : H.init(), t: 0, solved, tm: 0 };
    lay(h);
    // Herzkammer ohne Zeile oben: Sie läge auf dem Wächtertor, unten steht schon die Aufgabe
    if (!solved && EXTRA[w.id]?.start) showBanner(EXTRA[w.id].start, true);
  }
  h.t += dt;
  if (h.ride) {
    const q = h.ride,
      s = Math.min(1, q.t + dt / RIDE) - q.t;
    q.t += s;
    game.P.x += q.dx * s;
    game.P.y += q.dy * s;
    game.P.hold = { t: 0.05 };
    if (q.t < 1) return;
    h.ride = null;
  }
  if (h.next) {
    if ((h.warn -= dt) <= 0) settle(h, h.next);
  } else if (H.beat && !h.solved && !EXTRA[h.id]?.hold?.(h)) {
    h.tm += dt;
    if (h.tm >= H.beat) {
      h.tm = 0;
      plan(h, H.next(h.st));
    }
  }
  const i = lioCell(H);
  if (i >= 0 && i !== h.i) {
    h.i = i;
    const st = H.step?.(at(H, i), h.st, i);
    if (st && st !== h.st && !h.solved) {
      sfx.pick();
      EXTRA[h.id]?.stepped?.(h, i);
      const soon = h.next && H.step(at(H, i), h.next, i);
      settle(h, st);
      if (soon && !h.solved) ((h.next = soon), (h.list = changes(H, st, soon)));
    }
  }
  EXTRA[h.id]?.tick?.(h, dt);
}

const wake = (h, cs, t) => {
  for (const i of findIn(h.H, cs)) {
    const [x, y] = hallMid(h.H, i),
      e = mkEnemy(t, x, y);
    game.ents.push(e);
    burst(x, y, '#dff4ff', 26, 90, 0.8, 3);
  }
};

/** Was Lio in der Herzkammer trägt: [was es bewirkt, was als Nächstes zu tun ist]. */
const CARRY = {
  none: ['Das graue Herz braucht Grün: Gelb und Blau.', 'Stell dich vor eine Blüte: A'],
  y: ['Du trägst Gelb. Gelbe Wurzeln weichen dir.', 'Hol dir Blau dazu, das ergibt Grün'],
  b: ['Du trägst Blau. Blaue Wurzeln weichen dir.', 'Hol dir Gelb dazu, das ergibt Grün'],
  by: [
    'Du trägst Grün. Nur grüne Wurzeln weichen dir.',
    'Der helle Quell wäscht die Farbe wieder ab: A',
  ],
  heart: ['Du trägst Grün!', 'Stell dich vor das graue Herz: A'],
};
const HUE = { y: '#ffd84a', b: '#5ab4ff', by: '#7be06a' };
const EXTRA = {
  moss: {
    end: 'Das Herz schlägt. Grün läuft durch die Wurzeln.',
    /** Unten im Bild steht immer, was Lio trägt, was es bewirkt und was als Nächstes fehlt. */
    tick(h, dt) {
      const i = lioCell(h.H),
        x = i % HW,
        c = h.st.c,
        key = h.solved
          ? ''
          : c === 'by' && i >= 0 && x > 9 && x < 18 && i < 4 * HW
            ? 'heart'
            : c || 'none',
        say = CARRY[key];
      if (h.told !== key)
        ((h.told = key), (h.call = say && { tx: say[0], sub: say[1], t: 0, life: 1e9 }));
      if (h.call) h.call.t += dt;
    },
    /** A ohne Wirkung: sagen, woran es liegt. */
    deny(h, c, i) {
      const tx =
        c === 'H'
          ? 'Es braucht Grün: Gelb und Blau'
          : c === 'w'
            ? 'Hier wäschst du Farbe ab'
            : 'yb'.includes(c)
              ? 'Diese Farbe trägst du schon'
              : h.H.tile(c, h.st, i) === '#' &&
                { Y: 'Weicht nur Gelb', B: 'Weicht nur Blau', G: 'Weicht nur Grün' }[c];
      if (!tx) return false;
      floatTxt(game.P.x, game.P.y - 34, tx, '#ffe9a8');
      tone(160, 0.12, 'sine', 0.04, -40);
      return true;
    },
    used(h, i, st) {
      const [x, y] = hallMid(h.H, i);
      if (st.done) {
        burst(x, y - 6, '#7be06a', 60, 120, 1.4, 3.4, -20);
        tone(196, 1.2, 'sine', 0.07, 100);
        game.shake = Math.max(game.shake, 0.25);
        return;
      }
      burst(x, y - 6, HUE[st.c] || '#c8c8d2', 26, 70, 0.8, 2.6, -20);
      tone({ y: 392, b: 494, by: 587 }[st.c] || 220, 0.4, 'sine', 0.05, st.c ? 40 : -80);
      floatTxt(
        x,
        y - 24,
        { y: 'Gelb', b: 'Blau', by: 'Gelb und Blau: Grün!' }[st.c] || 'Abgewaschen',
        HUE[st.c] || '#d8d8e4',
      );
    },
  },
  mammoth: {
    start: 'Vier kalte Schalen. Im Eis steht etwas und sieht dich an.',
    end: 'Das Eis vor der Bärenhöhle bricht.',
    need: 'Dafür brauchst du die Glutfackel',
    used(h, i, st) {
      const [x, y] = hallMid(h.H, i),
        on = st.lit.length > h.st.lit.length;
      burst(x, y - 4, on ? '#ffb24a' : '#e8f4ff', 26, 70, 0.8, 2.6, on ? -50 : 30);
      if (on) sfx.flame();
      else noise(0.4, 0.06, 2400);
      // beim dritten Feuer tauen die Wölfe auf, die im Eis standen
      if (on && st.lit.length === 3 && !h.woke) {
        h.woke = 1;
        wake(h, 'W', 'wolf');
      }
    },
  },
  labyr: {
    start: 'Der Schatten wandert, und mit ihm die Wände.',
    end: 'Mittag. Nichts wirft mehr einen Schatten.',
    need: 'Fang das Sonnenlicht mit dem Bronzespiegel (B)',
    used(h, i) {
      const [x, y] = hallMid(h.H, i);
      burst(x, y - 8, '#ffe28a', 24, 70, 0.8, 2.4, -20);
      tone(330, 0.5, 'triangle', 0.05, 110);
      noise(1.1, 0.07, 190);
      game.shake = Math.max(game.shake, 0.18);
    },
    stepped(h, i) {
      const [x, y] = hallMid(h.H, i),
        n = h.st.lit.length + 1;
      burst(x, y, '#ffe9a0', 30, 90, 0.9, 3, -30);
      tone([392, 494, 587][n - 1] || 587, 0.5, 'sine', 0.05);
      floatTxt(x, y - 20, `Siegel ${n} von 3`, '#ffe680');
    },
  },
  reactor: {
    start: 'Der Reaktor sucht sein Unten. Du fällst mit.',
    end: 'Beide Kerne sitzen. Unten bleibt unten.',
    need: 'Das bewegt nur der Schwebegurt (B)',
    used(h, i) {
      const [x, y] = hallMid(h.H, i);
      burst(x, y - 6, '#b9a4ff', 26, 90, 0.8, 2.6);
      tone(160, 0.7, 'sine', 0.06, 130);
      noise(0.6, 0.06, 160);
    },
    changed(h) {
      game.shake = Math.max(game.shake, 0.22);
      tone(64, 0.35, 'sine', 0.08, -20);
      const n = h.st.k.filter((i) => at(h.H, i) === 'D').length;
      if (n > (h.sat || 0) && !h.solved) {
        floatTxt(game.P.x, game.P.y - 26, `Kern ${n} von 2 sitzt`, '#ffe680');
        tone(440, 0.5, 'sine', 0.05, 120);
      }
      h.sat = n;
    },
  },
  tv: {
    start: 'Der Sendesaal. Das Bild springt, und die Wände springen mit.',
    end: 'Das Bild steht. Zum ersten Mal seit Jahren.',
    used(h, i, st) {
      const [x, y] = hallMid(h.H, i),
        on = st.h >= 0;
      burst(x, y - 4, '#7af0ff', 20, 70, 0.5, 2.2);
      tone(on ? 700 : 400, 0.15, 'square', 0.03, on ? 300 : -200);
      floatTxt(x, y - 24, on ? 'Das Bild hält hier' : 'Abbild zurück', '#a8f4ff');
    },
    changed(h) {
      if (h.solved) return;
      noise(0.18, 0.03, 3000);
      tone(h.st.ch ? 620 : 470, 0.08, 'square', 0.015);
    },
    stepped(h, i) {
      const [x, y] = hallMid(h.H, i),
        n = h.st.lit.length + 1;
      burst(x, y, '#a8f4ff', 26, 80, 0.8, 2.6);
      tone([392, 494, 587][n - 1] || 587, 0.4, 'square', 0.025);
      floatTxt(x, y - 20, `Sender ${n} von 3`, '#ffe680');
    },
  },
  plant: {
    start: 'Die Generatorhalle. Wo das Licht steht, trägt der Boden.',
    end: 'Alle Sicherungen sind gezogen. Das Licht steht still.',
    need: 'Das bewegt nur der Magnet (B)',
    used(h, i, st) {
      const [x, y] = hallMid(h.H, i),
        k = 'ST'.indexOf(at(h.H, i));
      burst(x, y - 6, '#9fe8ff', 24, 80, 0.7, 2.4);
      if (k >= 0) {
        floatTxt(
          x,
          y - 22,
          st.on[k] ? 'Insel fährt' : 'Insel hält',
          st.on[k] ? '#cfe8ff' : '#ffe680',
        );
        tone(st.on[k] ? 330 : 180, 0.25, 'square', 0.03, st.on[k] ? 90 : -60);
      } else {
        floatTxt(x, y - 22, `Sicherung ${st.lit.length} von 3`, '#ffe680');
        tone([294, 370, 440][st.lit.length - 1], 0.5, 'sine', 0.05);
      }
    },
    changed(h) {
      if (!h.solved) tone(196, 0.3, 'sine', 0.03, 40);
    },
  },
  mine: {
    start: 'Das Presswerk. Jede Presse hat ihr Rad, und die Räder gehorchen dem Dampf.',
    end: 'Alle Pressen stehen still.',
    need: 'Das bewegt nur der Dampfstoß (B)',
    used(h, i, st) {
      const [x, y] = hallMid(h.H, i),
        k = 'PQR'.indexOf(at(h.H, i));
      burst(x, y - 6, '#eef2f6', 24, 80, 0.8, 3.4, -20);
      if (k >= 0) {
        const on = st.lk[k] !== '';
        floatTxt(x, y - 22, on ? 'Verriegelt' : 'Gelöst', on ? '#ffe680' : '#cfe8ff');
        tone(on ? 180 : 260, 0.25, 'square', 0.035, on ? -60 : 60);
      } else {
        floatTxt(x, y - 22, `Ventil ${st.lit.length} von 3`, '#ffe680');
        tone([294, 370, 440][st.lit.length - 1], 0.5, 'sine', 0.05);
      }
    },
    changed(h) {
      if (h.solved) return;
      game.shake = Math.max(game.shake, 0.14);
      tone(58, 0.3, 'sine', 0.08, -16);
      noise(0.25, 0.05, 240);
    },
  },
};
