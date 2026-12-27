/**
 * Dance-Battle mit Mark Travolta (BEIZ, #58): 16 Pfeile fallen im Takt (100 → 140 BPM) auf die
 * Trefferlinie. Im Takt in Pfeilrichtung wischen oder den Pfeil antippen (Pfeiltasten gehen auch).
 * Der Wisch zählt sofort, nicht erst beim Loslassen. 12 Treffer gewinnen, beim ersten Sieg schenkt
 * Mark 40 Funken. Den Takt spielt die Szene selbst, die Clubmusik schweigt so lange.
 */
import { noise, playScene, sceneSong, tone } from '../../audio/audio.js';
import { game } from '../../core/state.js';
import { CYAN, FLOOR, GOLD, GREEN, PINK, RED, clubScene } from './club.js';

const BEATS = 16,
  NEED = 12,
  DIRS = ['L', 'U', 'D', 'R'],
  LANE = { L: 53, U: 71, D: 89, R: 107 },
  COL = { L: PINK, U: CYAN, D: GREEN, R: GOLD },
  LINE = 62,
  FALL = 46, // Rasterpunkte je Sekunde
  BASS = [110, 110, 131, 98];

// Pfeil je Richtung (7×7)
const UP = ['...x...', '..xxx..', '.xxxxx.', 'xxxxxxx', '..xxx..', '..xxx..', '..xxx..'];
const turn = (a) => a[0].split('').map((_, i) => a.map((r) => r[i]).join(''));
const ARROW = { U: UP, D: [...UP].reverse(), L: turn(UP) };
ARROW.R = ARROW.L.map((r) => [...r].reverse().join(''));

export function danceGame(onWin, onLose) {
  const S = game.S,
    before = sceneSong();
  let times = [],
    dirs = [],
    t = -1.6,
    hits = 0,
    combo = 0,
    best = 0,
    pose = 0,
    fail = 0,
    touch = 0,
    done = new Set(),
    heard = new Set(),
    fx = { tx: '', t: 0, ok: true },
    over = false;
  const status = () =>
    (sc.info = `Treffer ${hits} von ${NEED}` + (combo > 1 ? ` · Combo ${combo}` : ''));
  const build = () => {
    times = [];
    for (let i = 0, x = 0; i <= BEATS; i++) {
      times.push(x);
      x += 60 / (100 + i * 2.7);
    }
    dirs = times.map(() => DIRS[Math.floor(Math.random() * 4)]);
    t = -1.6;
    hits = combo = best = 0;
    done = new Set();
    heard = new Set();
    over = false;
    sc.msg = 'Wisch in Pfeilrichtung oder tipp den Pfeil an, wenn er unten ankommt!';
    status();
  };
  const nearest = (at) => {
    let bi = 0,
      bd = 9;
    for (let i = 1; i <= BEATS; i++) {
      const d = Math.abs(at - times[i]);
      if (d < bd) ((bd = d), (bi = i));
    }
    return [bi, bd];
  };
  const step = (d, at = t) => {
    if (over || sc.locked) return;
    const [i, off] = nearest(at);
    if (i < 1 || off > 0.3 || done.has(i)) return;
    done.add(i);
    if (off < 0.14 && d === dirs[i]) {
      hits++;
      combo++;
      best = Math.max(best, combo);
      pose = 0.3;
      tone(off < 0.06 ? 1040 : 880, 0.06, 'triangle', 0.05);
      sc.burst(LANE[d], LINE, off < 0.06 ? 14 : 7, [COL[d], '#fff'], 50);
      fx = { tx: off < 0.06 ? 'PERFEKT!' : 'Gut!', t: 0.5, ok: true };
    } else {
      combo = 0;
      fail = 0.35;
      fx = {
        tx: d !== dirs[i] ? 'Falsch rum!' : at < times[i] ? 'Zu früh!' : 'Zu spät!',
        t: 0.5,
        ok: false,
      };
    }
    status();
  };
  const finish = () => {
    over = true;
    const won = hits >= NEED;
    if (won && !S.flags.danceWon) {
      S.flags.danceWon = 1;
      S.sparks += 40;
      sc.msg = `${hits}/${BEATS}, Combo ${best}! Mark schenkt dir 40 Funken. Und spuckt Wasser.`;
    } else
      sc.msg = won
        ? `${hits}/${BEATS} Treffer, beste Combo ${best}! Die Tanzfläche tobt.`
        : `${hits}/${BEATS}. Mark: „PFFFF! Nicht schlecht … für einen Schwertschwinger.“`;
    if (won) {
      sc.burst(80, 40, 40, [PINK, CYAN, GOLD, GREEN], 90);
      sc.win('Gewonnen!', 2.6);
    } else sc.lose('Vorbei!', build, 2.6);
  };
  /** Ein Schlag Musik: Bassdrum und Basslauf, dazu der hinkende Snare-Schlag des Reggaeton. */
  const beatSound = (i) => {
    const len = (times[i + 1] ?? times[i] + 0.43) - times[i];
    tone(i % 4 === 1 ? 110 : 90, 0.1, 'sine', 0.1, -50);
    tone(BASS[(i >> 1) % 4], len * 0.7, 'triangle', 0.07);
    noise(0.07, 0.05, 2600, 1200, len * (i % 2 ? 0.75 : 0.5));
    if (combo >= 4) tone(BASS[(i >> 1) % 4] * 4, 0.09, 'square', 0.02, 0, len / 2);
  };
  const sc = clubScene({
    title: 'Dance-Battle mit Mark Travolta',
    label: 'Dance-Battle: im Takt in Pfeilrichtung wischen',
    onWin,
    onLose,
    onEnd: () => playScene(before),
    down: () => (touch = t),
    flick(dx, dy) {
      step(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U');
    },
    tap(x) {
      const d = DIRS.find((k) => Math.abs(x - LANE[k]) < 9);
      if (d) step(d, touch);
    },
    key(e, down) {
      const d = { ArrowLeft: 'L', ArrowUp: 'U', ArrowDown: 'D', ArrowRight: 'R' }[e.code];
      if (!d) return false;
      if (down && !e.repeat) step(d);
      return true;
    },
    wall(px) {
      // Boxentürme
      for (const x of [-6, 150]) {
        px(x, 28, 16, 38, '#0e0a1c');
        px(x + 1, 29, 14, 17, '#1a1430');
        px(x + 1, 48, 14, 17, '#1a1430');
      }
    },
    tick(dt) {
      fx.t = Math.max(0, fx.t - dt);
      pose = Math.max(0, pose - dt);
      fail = Math.max(0, fail - dt);
      if (over || sc.locked) return;
      t += dt;
      for (let i = 0; i <= BEATS; i++) {
        if (!heard.has(i) && t >= times[i]) {
          heard.add(i);
          beatSound(i);
        }
        // verpasst: die Combo reißt
        if (i && !done.has(i) && t > times[i] + 0.3) {
          done.add(i);
          combo = 0;
          fx = { tx: 'Verpasst!', t: 0.4, ok: false };
          status();
        }
      }
      if (t > times[BEATS] + 0.5) finish();
    },
    draw(sc) {
      const { px } = sc;
      const next = times.findIndex((x) => x > t),
        b = next < 0 ? BEATS : next,
        len = 60 / (100 + b * 2.7),
        frac = next < 0 ? (sc.t * 2) % 1 : Math.min(1, Math.max(0, 1 - (times[b] - t) / len)),
        thump = (1 - frac) ** 2;
      // Lautsprecher pumpen
      for (const x of [2, 158])
        for (const y of [37, 56]) {
          const r = 5 + thump * 1.5;
          px(x - r, y - r, 2 * r, 2 * r, '#3a2a6a');
          px(x - r + 2, y - r + 2, 2 * r - 4, 2 * r - 4, '#0e0a1c');
          px(x - 1, y - 1, 2, 2, PINK);
        }
      // Scheinwerfer
      sc.glow(30, 60, 34, '255,74,208', 0.16 + thump * 0.18);
      sc.glow(130, 60, 34, '74,224,255', 0.16 + thump * 0.18);
      // Leuchtboden
      for (let y = 0; y < 3; y++)
        for (let x = 0; x < 14; x++) {
          const on = (x * 3 + y * 5 + b) % 4 === 0;
          px(
            -4 + x * 12,
            FLOOR + y * 5,
            11,
            4,
            on ? [PINK, CYAN, GOLD, GREEN][(x + b) % 4] : '#2a1a40',
          );
        }
      // Tänzer: jeder Treffer hebt Lio vom Boden, Mark tanzt immer
      const side = b % 2 === 0;
      sc.lio(27 + (side ? 1 : -1), FLOOR + 11, {
        hop: pose ? Math.sin((pose / 0.3) * Math.PI) * 9 : (1 - thump) * 1.5,
        flip: side && !fail,
        view: pose ? 'down' : 'side',
        f: side ? 1 : 2,
        squash: fail ? 0.15 : thump * 0.05,
      });
      sc.who('mark', 133 + (side ? -2 : 2), FLOOR + 11, {
        flip: side,
        hop: Math.sin(frac * Math.PI) * 5,
        squash: thump * 0.06,
      });
      // Bahnen
      for (const d of DIRS) px(LANE[d] - 8, 24, 16, LINE - 15, 'rgba(10,6,24,.72)');
      px(44, LINE - 9, 72, 18, 'rgba(10,6,24,.85)');
      px(44, LINE - 9, 72, 1, GOLD);
      px(44, LINE + 8, 72, 1, GOLD);
      for (const d of DIRS)
        sc.sprite(ARROW[d], { x: thump > 0.5 ? '#7a6aa8' : '#4a3a6a' }, LANE[d] - 7, LINE - 7, 2);
      for (let i = 1; i <= BEATS; i++) {
        const y = LINE - (times[i] - t) * FALL;
        if (done.has(i) || y < 28 || y > LINE + 14) continue;
        const d = dirs[i];
        if (Math.abs(y - LINE) < 6) sc.glow(LANE[d], y, 13, '255,255,255', 0.4);
        sc.sprite(ARROW[d], { x: COL[d] }, LANE[d] - 7, y - 7, 2);
      }
      // Trefferpunkte bis zum Sieg
      for (let i = 0; i < NEED; i++) px(45 + i * 6, 73.5, 4, 2, i < hits ? GOLD : '#3a2a5a');
      if (fx.t > 0) sc.text(fx.tx, 80, 38, 9, fx.ok ? GOLD : RED);
      if (combo >= 4) sc.text(`${combo}×`, 27, 32, 9, GOLD);
    },
  });
  playScene('');
  build();
}
