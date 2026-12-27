/**
 * Eigene Angriffe der Endgegner anderer Zeiten (Review 3, Block C). Die Grundmuster in `enemies.js` bleiben, dazu
 * kommt je Boss **ein** Zeichen seiner Zeit (`SIGN`), das mit Warnung beginnt und eine klare Antwort hat – meist die
 * Regel seines Dungeons. Morrhan hat als einziger einen ganz eigenen Kampf (`morrhanAI`).
 *
 * Bodengefahren sind `shots`: `warn` zählt die Vorwarnung, danach trifft `area` (Kreis) oder `rect` ([halbe Breite,
 * halbe Höhe]). `tick(s, dt)` steuert besondere Geschosse. Gezeichnet in `render/bossshots.js`.
 */
import { hum, sfx, tone } from '../audio/audio.js';
import { RH, RW, TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst, floatTxt, hurtPlayer } from './combat.js';
import { move } from './physics.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const room = () => ({ x: game.room.x * RW * TS, y: game.room.y * RH * TS });
const near = (x, y, r) => Math.hypot(game.P.x - x, game.P.y - y) < r;
const half = (e) => e.hp <= e.max / 2;

function ground(k, x, y, warn, o = {}) {
  const s = { k, x, y, vx: 0, vy: 0, warn, wmax: warn, life: 0.45, area: 10, dmg: 1, ...o };
  s.full = s.life;
  game.shots.push(s);
  return s;
}
function orb(x, y, a, sp, col, o = {}) {
  game.shots.push({
    x,
    y,
    vx: Math.cos(a) * sp,
    vy: Math.sin(a) * sp,
    k: 'orb',
    life: 3,
    dmg: 1,
    col,
    ...o,
  });
}

/** Feuerstellen im Raum des Schattenbären (Weltkoordinaten). */
function fires() {
  const m = game.room.def?.m || [],
    r = room(),
    out = [];
  m.forEach((row, y) =>
    [...row].forEach((c, x) => c === 'f' && out.push([r.x + (x + 1.5) * TS, r.y + (y + 1.5) * TS])),
  );
  return out;
}

/**
 * Je Boss: `cd` Sekunden dazwischen, `start(e)` beginnt, `tick(e, dt)` steuert den Boss ganz, solange es wahr liefert.
 * Ohne `tick` läuft das Grundmuster einfach weiter.
 */
export const SIGN = {
  /** Moosgolem: stampft. Grauer Staub bricht dreimal unter Lio auf und bleibt kurz liegen – wie später bei Morrhan. */
  golem: {
    cd: 7,
    start(e) {
      e.sg = { t: 0, n: 0 };
      floatTxt(e.x, e.y - e.r - 12, 'Der Boden wird grau', '#c8c4d4');
      tone(80, 0.5, 'sawtooth', 0.05, 30);
    },
    tick(e, dt) {
      const g = e.sg;
      g.t += dt;
      if (g.n < (half(e) ? 4 : 3) && g.t > 0.5 + g.n * 0.55) {
        g.n++;
        ground('dust', game.P.x, game.P.y + 4, 0.85, { area: 14, life: 2.6 });
        burst(e.x, e.y + 12, '#8a8a96', 10, 60);
        game.shake = Math.max(game.shake || 0, 0.12);
        sfx.door();
      }
      if (g.t < 2.6) return true;
      e.sg = null;
      e.st = 'walk';
      e.tt = 0.6;
      return false;
    },
  },

  /** Schattenbär: verschwindet im Dunkel, nur die Augen bleiben. Am Feuer traut er sich nicht heran. */
  mammoth: {
    cd: 9,
    start(e) {
      e.sg = { t: 0, a: Math.atan2(e.y - game.P.y, e.x - game.P.x), dark: 1 };
      floatTxt(game.P.x, game.P.y - 24, 'Zum Feuer!', '#ffb24a');
      sfx.boss();
    },
    tick(e, dt) {
      const g = e.sg,
        P = game.P;
      g.t += dt;
      if (!g.leap) {
        e.hide = true;
        g.a += dt * 1.7;
        const tx = P.x + Math.cos(g.a) * 62,
          ty = P.y + Math.sin(g.a) * 46;
        move(e, (tx - e.x) * Math.min(1, dt * 5), 0);
        move(e, 0, (ty - e.y) * Math.min(1, dt * 5));
        g.eyes = g.t > 2;
        if (g.t < 2.6) return true;
        g.leap = 0.55;
        g.dir = Math.atan2(P.y - e.y, P.x - e.x);
        if (fires().some(([x, y]) => near(x, y, 38))) {
          // Das Feuer blendet ihn: Schwachstelle offen
          e.sg = null;
          e.st = 'stun';
          e.tt = 2.6;
          e.open = 2.6;
          floatTxt(e.x, e.y - e.r - 14, 'Das Feuer blendet ihn!', '#ffd76a');
          burst(e.x, e.y, '#ffb24a', 30, 120);
          sfx.secret();
          return false;
        }
        sfx.door();
      }
      g.leap -= dt;
      move(e, Math.cos(g.dir) * 235 * dt, 0);
      move(e, 0, Math.sin(g.dir) * 235 * dt);
      burst(e.x, e.y, '#2a2238', 2, 40, 0.5, 3);
      if (g.leap > 0) return true;
      e.sg = null;
      e.st = 'rest';
      e.tt = 1.2;
      return false;
    },
  },

  /** Bronzekoloss: wirft einen Diskus, der zurückkommt. Beide Male ausweichen. */
  taurox: {
    cd: 7,
    start(e) {
      const a0 = Math.atan2(game.P.y - e.y, game.P.x - e.x);
      sfx.bow();
      for (const da of half(e) ? [-0.4, 0.4] : [0]) {
        const a = a0 + da;
        ground('disc', e.x + Math.cos(a) * 18, e.y + Math.sin(a) * 18, 0.5, {
          life: 3.2,
          t: 0,
          tick(s, dt) {
            s.t += dt;
            // hinaus, kurz in der Luft stehen, zurück in seine Hand
            const back = s.t > 1,
              b = Math.atan2(e.y - s.y, e.x - s.x),
              v = back ? Math.min(190, (s.t - 1) * 260) : 165 * Math.max(0, 1 - s.t * 0.9);
            s.x += Math.cos(back ? b : a) * v * dt;
            s.y += Math.sin(back ? b : a) * v * dt;
            const r = room();
            s.x = Math.max(r.x + 1.6 * TS, Math.min(r.x + (RW - 1.6) * TS, s.x));
            s.y = Math.max(r.y + 1.6 * TS, Math.min(r.y + (RH - 1.6) * TS, s.y));
            if (near(s.x, s.y, 12)) hurtPlayer(s.dmg, s.x, s.y);
            if (back && Math.hypot(e.x - s.x, e.y - s.y) < 12) s.life = 0;
          },
        });
      }
    },
  },

  /** Schattenkrake: Fangarme brechen in Reihen aus dem Wasser. Das Sturmhorn fegt sie weg, bevor sie zuschlagen. */
  kraken: {
    cd: 8,
    start(e) {
      const r = room(),
        n = half(e) ? 5 : 3;
      tone(90, 0.6, 'sawtooth', 0.05, 40);
      for (let i = 0; i < n; i++) {
        const x = i === 0 ? game.P.x : r.x + rnd(2, RW - 2) * TS;
        ground('tentacle', x, r.y + 6.6 * TS, 1.1 + i * 0.4, {
          rect: [11, 3.4 * TS],
          area: 1,
          life: 0.7,
        });
      }
    },
  },

  /** Großer Automat: lässt Dampf ab. Vier Strahlen drehen sich, dazwischen ist Platz zum Mitlaufen. */
  automaton: {
    cd: 9,
    start(e) {
      e.sg = { t: 0, a: Math.random() * 1.5, dir: Math.random() < 0.5 ? 1 : -1, arms: 4, len: 0 };
      floatTxt(e.x, e.y - e.r - 12, 'Zisch …', '#e8e8f0');
      tone(700, 0.8, 'triangle', 0.03, 500);
    },
    tick(e, dt) {
      const g = e.sg;
      g.t += dt;
      if (g.t < 0.9) return true;
      g.len = Math.min(96, g.len + dt * 220);
      g.a += dt * (half(e) ? 1.15 : 0.85) * g.dir;
      const dx = game.P.x - e.x,
        dy = game.P.y - e.y,
        d = Math.hypot(dx, dy);
      for (let i = 0; i < g.arms; i++) {
        const a = g.a + (i / g.arms) * Math.PI * 2,
          along = dx * Math.cos(a) + dy * Math.sin(a),
          side = Math.abs(dx * Math.sin(a) - dy * Math.cos(a));
        if (along > 0 && d < g.len && side < 7) hurtPlayer(1, e.x, e.y);
        if (Math.random() < 0.4)
          burst(
            e.x + Math.cos(a) * rnd(e.r, g.len),
            e.y + Math.sin(a) * rnd(e.r, g.len),
            '#e8e8f0',
            1,
            16,
            0.4,
            2.5,
            -20,
          );
      }
      if (g.t < 4) return true;
      e.sg = null;
      e.st = 'stun';
      e.tt = 1.8;
      floatTxt(e.x, e.y - e.r - 12, 'Kein Druck mehr', '#b8c4d8');
      return false;
    },
  },

  /** Dynamo: Strom schießt durch den Boden, erst in Bahnen, dann quer. Die Lücken wandern. */
  dynamo: {
    cd: 8,
    start(e) {
      const r = room(),
        off = Math.floor(rnd(0, 3)),
        off2 = Math.floor(rnd(0, 3));
      tone(330, 0.5, 'square', 0.03, 200);
      for (let x = 1 + off; x < RW - 1; x += 3)
        ground('arc', r.x + (x + 0.5) * TS, r.y + (RH / 2) * TS, 1.2, {
          rect: [8, 4.4 * TS],
          area: 1,
        });
      for (let y = 1 + off2; y < RH - 1; y += 3)
        ground('arc', r.x + (RW / 2) * TS, r.y + (y + 0.5) * TS, half(e) ? 2 : 2.4, {
          rect: [6.4 * TS, 8],
          area: 1,
        });
    },
  },

  /** Umbra: ein schwarzes Loch zieht alles an. Weglaufen, rollen oder mit dem Schwebegurt hinaus. */
  umbra: {
    cd: 9,
    start(e) {
      const r = room();
      let x = 0,
        y = 0;
      for (let i = 0; i < 12; i++) {
        x = r.x + rnd(4, RW - 4) * TS;
        y = r.y + rnd(3.5, RH - 3.5) * TS;
        if (!near(x, y, 50)) break;
      }
      const pull = half(e) ? 62 : 48;
      tone(70, 1.2, 'sine', 0.07, -20);
      ground('hole', x, y, 1, {
        life: 3.4,
        tick(s, dt) {
          const P = game.P,
            a = Math.atan2(s.y - P.y, s.x - P.x),
            d = Math.hypot(s.x - P.x, s.y - P.y);
          if (P.roll <= 0 && !game.floatTo && d > 3) {
            const v = pull * Math.min(1, 1.25 - d / 220) * dt;
            move(P, Math.cos(a) * v, 0);
            move(P, 0, Math.sin(a) * v);
          }
          if (d < 11) hurtPlayer(s.dmg, s.x, s.y);
        },
      });
    },
  },
};

/** Glitch: Kopien seiner selbst (`fake`). `make` baut einen Gegner (aus enemies.js, sonst Kreisimport). */
export function glitchCopies(e, make) {
  const n = half(e) ? 3 : 2;
  floatTxt(e.x, e.y - e.r - 12, 'KOPIE_1 … KOPIE_' + n, '#ff40c0');
  for (let i = 1; i <= n; i++) {
    const c = make('glitch', e.x, e.y);
    Object.assign(c, {
      boss: 0,
      fake: 9,
      hp: 0.1,
      max: 0.1,
      hm: 1,
      base: 0,
      anim: e.anim + (i / (n + 1)) * 10.47,
      cool: 1.5 + i * 0.5,
    });
    game.ents.push(c);
  }
  burst(e.x, e.y, '#40e0ff', 30, 130);
  tone(600, 0.2, 'square', 0.03, -350);
}

/** Zustände, in denen ein Boss sein Zeichen beginnen darf. */
const CALM = ['walk', 'idle', 'rest', 'up'];

/** Jedes Bild vor dem Grundmuster. Liefert wahr, solange das Zeichen den Boss steuert. */
export function signTick(e, dt, make) {
  if (e.sg) return SIGN[e.t].tick(e, dt);
  if (e.t !== 'glitch' && !SIGN[e.t]) return false;
  e.sgCd = (e.sgCd ?? 5) - dt;
  if (e.sgCd > 0 || !CALM.includes(e.st) || !game.room) return false;
  if (e.t === 'glitch') {
    e.sgCd = 12;
    if (!game.ents.some((o) => o.fake)) glitchCopies(e, make);
    return false;
  }
  e.sgCd = SIGN[e.t].cd;
  SIGN[e.t].start(e);
  return !!e.sg;
}

// ---------- Morrhan ----------

/** Farben der sieben gestohlenen Flammen, von der Steinzeit bis zur Zukunft. */
export const FLAMES = ['#ff8a3a', '#ffe680', '#7fd0ff', '#ff5a3a', '#fff070', '#ff40c0', '#b9a4ff'];
const MOVES = [
  ['fan', 'flames', 'blink', 'pause'],
  ['fan', 'blink', 'void', 'blink', 'flames', 'pause'],
];

/**
 * Morrhan: Er schlägt nicht, er löscht. Staubfächer (wie am Waldpfad), die gestohlenen Flammen, ein Schritt durch den
 * Staub hinter Lio, erloschener Boden. Nach jeder Runde sieht er auf das Medaillon und steht still.
 */
export function morrhanAI(e, dt, { dist, ang }) {
  const p2 = game.mor?.phase === 2,
    P = game.P;
  if (e.st === 'gone') {
    e.hide = true;
    if (e.tt > 0) return;
    // hinter Lio, mit deutlicher Ankündigung
    const back = [
        [0, -1],
        [0, 1],
        [1, 0],
        [-1, 0],
      ][P.dir] || [0, -1],
      r = room();
    e.x = Math.max(r.x + 2 * TS, Math.min(r.x + (RW - 2) * TS, P.x + back[0] * 24));
    e.y = Math.max(r.y + 2 * TS, Math.min(r.y + (RH - 2) * TS, P.y + back[1] * 24));
    burst(e.x, e.y, '#6a6478', 24, 60, 0.8, 2.5);
    ground('claim', e.x, e.y, p2 ? 0.5 : 0.65, { area: 32, life: 0.2 });
    e.st = 'slash';
    e.tt = p2 ? 1.1 : 1.4;
    return;
  }
  // Einmal, kurz vor dem Ende, summt er
  if (p2 && !e.hummed && e.hp < e.max * 0.4) {
    e.hummed = 1;
    e.st = 'pause';
    e.tt = 3.4;
    hum(2, 0.05);
    floatTxt(e.x, e.y - 26, '♪ ♪', '#e8dcff');
    return;
  }
  if (e.st === 'slash' || e.st === 'pause' || e.st === 'after') {
    if (e.tt > 0) return;
    e.st = 'walk';
    e.tt = p2 ? 0.8 : 1.2;
  }
  if (e.st === 'cast') {
    if (e.tt > 0) return;
    cast(e, ang, p2);
    return;
  }
  // gleitet, hält Abstand, umkreist
  e.st = 'walk';
  const want = dist > 84 ? ang : dist < 56 ? ang + Math.PI : ang + Math.PI / 2;
  move(e, Math.cos(want) * e.sp * dt, 0);
  move(e, 0, Math.sin(want) * e.sp * dt);
  if (Math.random() < dt * 14) burst(e.x, e.y + 8, '#6a6478', 1, 16, 0.8, 1.8);
  if (e.tt > 0) return;
  const list = MOVES[p2 ? 1 : 0];
  e.pi = ((e.pi ?? -1) + 1) % list.length;
  e.mv = list[e.pi];
  e.vol = 0;
  if (e.mv === 'pause') {
    e.st = 'pause';
    e.tt = p2 ? 2 : 2.6;
    floatTxt(e.x, e.y - 26, 'Er sieht auf das Medaillon', '#e8dcff');
    return;
  }
  e.st = 'cast';
  e.tt = 0.6;
  tone(160, 0.4, 'sine', 0.04, 60);
}

function cast(e, ang, p2) {
  const P = game.P;
  if (e.mv === 'fan') {
    const n = p2 ? 3 : 2;
    for (let i = -n; i <= n; i++) orb(e.x, e.y, ang + i * 0.3, p2 ? 95 : 80, '#a4a4b4');
    burst(e.x, e.y, '#6a6478', 12, 50);
    sfx.bow();
    if (++e.vol < 3) return void (e.tt = 0.5);
  } else if (e.mv === 'flames') {
    const col = FLAMES[(e.fl7 = ((e.fl7 ?? -1) + 1) % 7)];
    const a = rnd(0, 6.28),
      d = e.vol % 2 ? rnd(18, 44) : 0;
    ground('flame', P.x + Math.cos(a) * d, P.y + Math.sin(a) * d, 0.9, {
      sx: e.x,
      sy: e.y - 10,
      col,
      area: 11,
      life: 2.6,
    });
    tone(300 + e.vol * 60, 0.15, 'triangle', 0.04, 100);
    if (++e.vol < (p2 ? 7 : 5)) return void (e.tt = 0.28);
  } else if (e.mv === 'void') {
    const r = room();
    for (let i = 0; i < 4; i++)
      ground(
        'void',
        i ? r.x + rnd(2.5, RW - 2.5) * TS : P.x,
        i ? r.y + rnd(2.5, RH - 2.5) * TS : P.y,
        1.1,
        {
          rect: [20, 18],
          area: 1,
          life: 4.5,
        },
      );
    tone(80, 0.8, 'sawtooth', 0.04, -30);
  } else {
    burst(e.x, e.y, '#8a8a96', 34, 70, 0.9, 2.5);
    sfx.door();
    e.st = 'gone';
    e.tt = 0.6;
    return;
  }
  e.st = 'after';
  e.tt = 0.5;
}
