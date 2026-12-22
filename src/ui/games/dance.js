/**
 * Dance-Battle mit Mark Travolta (BEIZ, #58): 16 Pfeile fallen im Takt (100 → 140 BPM) auf die
 * Trefferlinie. Im Takt in Pfeilrichtung wischen (Pfeiltasten gehen auch). Perfekt in Folge gibt
 * Combo; 12 Treffer gewinnen, beim ersten Sieg schenkt Mark 40 Funken.
 */
import { tone } from '../../audio/audio.js';
import { game } from '../../core/state.js';
import { openScene } from './scene.js';

const BEATS = 16,
  DIRS = ['L', 'U', 'D', 'R'],
  LANE = { L: 50, U: 70, D: 90, R: 110 },
  LINE = 56,
  FALL = 46; // Rasterpunkte je Sekunde

// Pfeil als kleine Pixelform je Richtung (5×5)
const ARROW = {
  U: ['..x..', '.xxx.', 'xxxxx', '.xxx.', '.xxx.'],
  D: ['.xxx.', '.xxx.', 'xxxxx', '.xxx.', '..x..'],
  L: ['..x..', '.xxxx', 'xxxxx', '.xxxx', '..x..'],
  R: ['..x..', 'xxxx.', 'xxxxx', 'xxxx.', '..x..'],
};

export function danceGame(onWin, onLose) {
  const S = game.S;
  let times = [],
    dirs = [],
    t = -1.2,
    hits = 0,
    combo = 0,
    best = 0,
    done = new Set(),
    heard = new Set(),
    fx = { tx: '', t: 0, ok: true },
    over = false;
  const build = () => {
    times = [];
    for (let i = 0, x = 0; i <= BEATS; i++) {
      times.push(x);
      x += 60 / (100 + i * 2.7);
    }
    dirs = times.map(() => DIRS[Math.floor(Math.random() * 4)]);
    t = -1.2;
    hits = combo = best = 0;
    done = new Set();
    heard = new Set();
    over = false;
    sc.msg = 'Wische im Takt in Pfeilrichtung, wenn er die Linie trifft!';
    sc.info = 'Treffer: 0 · Combo: 0';
  };
  const nearest = () => {
    let bi = 0,
      bd = 9;
    for (let i = 1; i <= BEATS; i++) {
      const d = Math.abs(t - times[i]);
      if (d < bd) ((bd = d), (bi = i));
    }
    return [bi, bd];
  };
  const step = (d) => {
    if (over || sc.locked) return;
    const [i, off] = nearest();
    if (i < 1 || off > 0.3 || done.has(i)) return;
    done.add(i);
    if (off < 0.14 && d === dirs[i]) {
      hits++;
      combo++;
      best = Math.max(best, combo);
      tone(off < 0.06 ? 1040 : 880, 0.06, 'triangle', 0.05);
      fx = { tx: off < 0.06 ? 'PERFEKT!' : 'Gut!', t: 0.5, ok: true };
    } else {
      combo = 0;
      fx = {
        tx: d !== dirs[i] ? 'Falsch rum!' : t < times[i] ? 'Zu früh!' : 'Zu spät!',
        t: 0.5,
        ok: false,
      };
    }
    sc.info = `Treffer: ${hits} · Combo: ${combo}`;
  };
  const finish = () => {
    over = true;
    const won = hits >= 12;
    if (won && !S.flags.danceWon) {
      S.flags.danceWon = 1;
      S.sparks += 40;
      sc.msg = `${hits}/${BEATS}, Combo ${best}! Mark schenkt dir 40 Funken. Und spuckt Wasser.`;
    } else
      sc.msg = won
        ? `${hits}/${BEATS} Treffer, beste Combo ${best}! Die Tanzfläche tobt.`
        : `${hits}/${BEATS}. Mark: „PFFFF! Nicht schlecht … für einen Schwertschwinger.“`;
    if (won) sc.win('Gewonnen!', 2.6);
    else sc.lose('Vorbei!', build, 2.6);
  };
  const sc = openScene({
    title: 'Dance-Battle mit Mark Travolta',
    label: 'Dance-Battle: im Takt in Pfeilrichtung wischen',
    onWin,
    onLose,
    swipe(dx, dy) {
      step(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U');
    },
    key(e, down) {
      const d = { ArrowLeft: 'L', ArrowUp: 'U', ArrowDown: 'D', ArrowRight: 'R' }[e.code];
      if (!d) return false;
      if (down) step(d);
      return true;
    },
    tick(dt) {
      fx.t = Math.max(0, fx.t - dt);
      if (over || sc.locked) return;
      t += dt;
      for (let i = 1; i <= BEATS; i++)
        if (!heard.has(i) && t >= times[i]) {
          heard.add(i);
          tone(i % 4 === 1 ? 110 : 90, 0.08, 'sine', 0.08, -50);
        }
      if (t > times[BEATS] + 0.5) finish();
    },
    draw(sc) {
      const { px } = sc;
      // Tanzfläche: Kacheln blinken im Takt
      const beat = times.findIndex((x) => x > t),
        b = beat < 0 ? BEATS : beat;
      for (let y = 0; y < 3; y++)
        for (let x = 0; x < 10; x++) {
          const on = (x + y + b) % 3 === 0;
          px(
            30 + x * 10,
            68 + y * 4,
            9,
            3,
            on ? ['#ff4ad0', '#4ae0ff', '#ffd77a'][(x + b) % 3] : '#2a1a40',
          );
        }
      sc.glow(80, 40, 50, '255,74,208', 0.06 + (b % 2) * 0.04);
      // Trefferlinie mit Zielpfeilen
      px(40, LINE + 2, 80, 1, '#ffd77a');
      for (const d of DIRS) sc.sprite(ARROW[d], { x: '#4a3a6a' }, LANE[d] - 5, LINE - 3, 2);
      // fallende Pfeile
      for (let i = 1; i <= BEATS; i++) {
        if (done.has(i) && fx.t <= 0) continue;
        const y = LINE - 3 - (times[i] - t) * FALL;
        if (y < 20 || y > LINE + 8 || done.has(i)) continue;
        const d = dirs[i];
        sc.sprite(
          ARROW[d],
          { x: ['#ff4ad0', '#4ae0ff', '#5fcf86', '#ffd77a'][DIRS.indexOf(d)] },
          LANE[d] - 5,
          y,
          2,
        );
      }
      if (fx.t > 0) sc.text(fx.tx, 80, 30, 8, fx.ok ? '#ffd77a' : '#e05a52');
    },
  });
  build();
}
