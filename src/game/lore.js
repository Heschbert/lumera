/**
 * Kapitel 4: Lorenfahrt durch den brennenden Stollen (`world/lore.js`). Die Lore rollt von selbst. Hoch und runter wechselt
 * das Gleis, die Rolle duckt sich unter Balken, der Dampfstoß löscht Feuer. Drei Kumpel sind eingeschlossen: Nur wer
 * auf ihrem Gleis fährt, nimmt sie mit. In der Mitte bricht die Brücke.
 */
import { noise, playScene, sfx, tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { burst, floatTxt } from '../entities/combat.js';
import { bark } from '../render/barks.js';
import { say } from '../ui/dialog.js';
import { BRIDGE, LANES, LORE_END, SEG, STOPS, TRACK, genLore } from '../world/lore.js';
import { enterWorld } from './flow.js';
import { fieldDone } from './kits.js';
import { genDungeonFull } from './rooms.js';
import { endRun, failRun } from './run.js';

const V = 112,
  V_BRIDGE = 128,
  /** Gleiswechsel in Sekunden. */
  HOP = 0.26,
  DUCK = 0.85,
  JET = 0.35,
  REACH = 118;
export const HULL = 4;
const px = (seg) => (seg + 0.5) * SEG * TS;

export const lore = {
  flag: 'steam_lore',
  dir: 3,
  gen: genLore,
  gate(S, w, x, y) {
    if (w.id !== 'steam' || !S.flags.steam_valve || S.flags.steam_lore || S.done.mine) return false;
    const e = w.ent.find((n) => n.d === 'mine');
    return fieldDone('rohre') && Math.hypot(e.x + 0.5 - x, e.y + 0.6 - y) < 1.1;
  },
  init: () => ({
    dark: 0.5,
    light: 84,
    look: 78,
    lane: 1,
    from: 1,
    hop: 0,
    duck: 0,
    cool: 0,
    hull: HULL,
    men: 0,
    things: TRACK.map(([s, row]) => ({ x: px(s), s, row: [...row], hit: 0 })),
  }),
  begin() {
    game.S.items.jet = true;
    game.S.sel = 'jet';
    say([
      '|Der Aufzug fährt in einen alten Stollen, und hier brennt es! Du sitzt in einer Lore, und sie rollt schon.',
      '|Hoch und runter: Gleis wechseln. Rolle: ducken. B: Dampf gegen das Feuer.',
    ]);
  },
  drive(r, dt, ix, iy, inp) {
    const P = game.P,
      seg = P.x / TS / SEG,
      v = seg > BRIDGE[0] - 1 ? V_BRIDGE : V;
    r.v = (r.v ?? 0) + (v - (r.v ?? 0)) * Math.min(1, dt * 1.6);
    P.x += r.v * dt;
    P.dir = 3;
    P.moving = false;
    P.vx = P.vy = 0;
    // Gleiswechsel: ein Ausschlag des Sticks, ein Gleis
    if (r.hop > 0) r.hop -= dt;
    const want = Math.abs(iy) > 0.5 ? Math.sign(iy) : 0;
    if (want && want !== r.held && r.hop <= 0) {
      const to = Math.max(0, Math.min(2, r.lane + want));
      if (to !== r.lane) {
        r.from = r.lane;
        r.lane = to;
        r.hop = HOP;
        tone(420, 0.08, 'square', 0.025, 160);
        burst(P.x, P.y + 12, '#ffd88a', 8, 70, 0.3, 1.6);
      }
    }
    r.held = want;
    const k = 1 - Math.max(0, r.hop) / HOP,
      s = k * k * (3 - 2 * k);
    P.y = (LANES[r.from] + (LANES[r.lane] - LANES[r.from]) * s) * TS - Math.sin(k * Math.PI) * 5;
    r.duck = Math.max(0, r.duck - dt);
    r.cool = Math.max(0, r.cool - dt);
    r.jet = Math.max(0, (r.jet || 0) - dt);
    r.shield = Math.max(0, (r.shield || 0) - dt);
    if (inp.rp && r.duck <= 0) {
      r.duck = DUCK;
      tone(200, 0.12, 'sine', 0.03, -80);
    }
    if ((inp.bp || inp.ap) && r.cool <= 0) steam(r);
  },
  tick(r, dt) {
    const P = game.P,
      seg = P.x / TS / SEG;
    // Räder schlagen auf die Stöße
    if (Math.floor(seg * 2) !== r.clack) {
      r.clack = Math.floor(seg * 2);
      noise(0.05, 0.035, seg > BRIDGE[0] && seg < BRIDGE[1] ? 900 : 380);
    }
    for (const n of STOPS) if (seg > n && n * SEG > r.at.x + 1) r.at = { x: n * SEG, y: LANES[1] };
    if (!r.bridge && seg > BRIDGE[0] - 5) {
      r.bridge = 1;
      game.shake = 0.7;
      noise(1.4, 0.13, 180);
      playScene('escape');
      floatTxt(P.x + 40, P.y - 34, 'Die Brücke bricht!', '#ffb070');
    }
    for (const t of r.things) {
      if (t.hit || P.x < t.x - 7) {
        // Rufe von vorn, bevor man sie sieht
        const m = t.row.indexOf('m');
        if (!t.hit && m >= 0 && !t.called && t.x - P.x < 250) {
          t.called = 1;
          bark({ px: t.x, py: LANES[m] * TS - 8 }, 'Hierher! Nehmt mich mit!', 2);
        }
        continue;
      }
      t.hit = 1;
      const c = t.row[r.lane];
      if (c === 'm') {
        t.row[r.lane] = '.';
        r.men++;
        sfx.pick();
        burst(P.x, P.y - 6, '#ffe28a', 20, 70);
        floatTxt(P.x, P.y - 28, `Festgehalten! ${r.men} von 3`, '#9fe8a0');
      } else if (c === '=' ? r.duck <= 0 : c !== '.') crash(r, c);
    }
    if (seg > LORE_END) endRun();
  },
  reset(r) {
    Object.assign(r, { lane: 1, from: 1, hop: 0, duck: 0, hull: HULL, v: 0, shield: 1.4 });
    // was hinter dem Halt liegt, ist vorbei; was davor liegt, steht wieder da (Gerettete bleiben gerettet)
    for (const t of r.things) t.hit = t.x < r.at.x * TS + 40 ? 1 : 0;
    const wasThere = Object.fromEntries(TRACK.map(([s, row]) => [s, row]));
    for (const t of r.things)
      if (!t.hit) t.row = t.row.map((c, i) => (wasThere[t.s][i] === 'f' ? 'f' : c));
  },
  land(r) {
    const men = r.men;
    for (let i = 0; i < men; i++) game.S.flags['steam_m_' + i] = 1;
    const w = genDungeonFull('mine');
    enterWorld(w, w.start.x, w.start.y, 1);
    say([
      '|Die Lore springt aus dem Gleis und kippt um. Du bist jetzt tief unter der Fabrik.',
      men === 3
        ? '|Drei Bergleute steigen aus. Alle sind gerettet! „Der Baron hat den Stollen zumauern lassen“, sagen sie. „Mit uns drin.“'
        : men
          ? `|${men === 1 ? 'Ein Bergmann steigt' : 'Zwei Bergleute steigen'} aus und ${men === 1 ? 'ist' : 'sind'} gerettet. Aber unten waren drei. Der Stollen hinter euch ist eingestürzt.`
          : '|Hinter dir stürzt der Stollen ein. Dort unten haben drei Bergleute gerufen. Du hast keinen von ihnen mitgenommen.',
    ]);
  },
};

/** Dampfstoß nach vorn: löscht das nächste Feuer auf Lios Gleis. */
function steam(r) {
  const P = game.P;
  r.cool = 0.5;
  r.jet = JET;
  noise(0.35, 0.09, 1800);
  for (const t of r.things) {
    if (t.hit || t.row[r.lane] !== 'f' || t.x - P.x > REACH) continue;
    t.row[r.lane] = '.';
    burst(t.x, LANES[r.lane] * TS, '#eef2f6', 30, 90, 0.8, 4, -30);
    floatTxt(t.x, LANES[r.lane] * TS - 22, 'Gelöscht!', '#cfe8ff');
    break;
  }
}

function crash(r, c) {
  if (r.shield > 0) return;
  const P = game.P;
  r.hull--;
  r.shield = 1.1;
  r.v *= 0.45;
  game.shake = 0.5;
  game.hurtFx = 0.5;
  noise(0.4, 0.14, c === 'f' ? 900 : 220);
  burst(P.x + 10, P.y, c === 'f' ? '#ff8a3a' : '#c8b090', 26, 120, 0.7, 3, 40);
  if (c === '_') {
    // Rad ins Leere: Die Lore springt auf das Gleis, das noch da ist
    const t = r.things.find((q) => Math.abs(q.x - P.x) < 40),
      to = t.row.findIndex((q) => q === '.' || q === 'f');
    if (to >= 0) Object.assign(r, { from: r.lane, lane: to, hop: HOP });
  }
  if (r.hull <= 0) failRun('Die Lore liegt quer. Du stemmst sie zurück aufs Gleis.', 0.6);
}
