/**
 * Fernmeldeamt (Zwanziger, #58): Klappenschrank mit sechs Buchsen. Leuchtet eine Lampe, zieht
 * Lio den Stöpsel am Kabel in die Buchse (oder tippt sie direkt an, Tasten 1–6). Zwölf Anrufe,
 * jeder etwas eiliger; drei verpasste und die Leitung bricht zusammen.
 */
import { tone } from '../../audio/audio.js';
import { openScene } from './scene.js';

const N = 6,
  CALLS = 12,
  MISS = 3,
  HOME = [80, 76];
const JACK = Array.from({ length: N }, (_, i) => [44 + (i % 3) * 36, 34 + Math.floor(i / 3) * 22]);

export function switchGame(onWin) {
  let cur = -1,
    hits = 0,
    miss = 0,
    left = 0,
    limit = 1,
    plug = [...HOME],
    drag = false,
    flash = { i: -1, t: 0, ok: true };
  const show = () => (sc.info = `Durchgestellt: ${hits}/${CALLS} · Verpasst: ${miss}/${MISS}`);
  const next = () => {
    if (sc.locked) return;
    let n;
    do n = Math.floor(Math.random() * N);
    while (n === cur);
    cur = n;
    limit = left = Math.max(1.3, 2.4 - hits * 0.09);
    tone(880, 0.08, 'square', 0.03);
    tone(880, 0.08, 'square', 0.03, 0, 0.12);
  };
  const reset = () => {
    hits = 0;
    miss = 0;
    cur = -1;
    show();
    sc.msg = 'Leuchtet eine Lampe: Stöpsel in die Buchse ziehen!';
    sc.after(0.8, next);
  };
  const answer = (i) => {
    if (cur < 0 || sc.locked) return;
    flash = { i: i < 0 ? cur : i, t: 0.4, ok: i === cur };
    if (i === cur) {
      hits++;
      tone(660, 0.06, 'triangle', 0.05);
      sc.msg = ['Verbunden!', 'Bitte sprechen!', 'Sie sind verbunden.'][hits % 3];
    } else {
      miss++;
      tone(140, 0.2, 'sawtooth', 0.04);
      sc.msg = i < 0 ? 'Aufgelegt! Zu langsam.' : 'Falsche Buchse!';
    }
    cur = -1;
    show();
    if (hits >= CALLS) return sc.win('Alle verbunden!');
    if (miss >= MISS) {
      sc.msg = 'Zu viele Anrufer haben aufgelegt.';
      return sc.lose('Leitung tot!', reset);
    }
    sc.after(0.35, next);
  };
  const jackAt = (x, y) =>
    JACK.findIndex(([jx, jy]) => Math.abs(x - jx) < 10 && Math.abs(y - jy) < 9);
  const sc = openScene({
    title: 'Fernmeldeamt',
    label: 'Fernmeldeamt: Stöpsel in die leuchtende Buchse ziehen',
    onWin,
    down(x, y) {
      drag = true;
      plug = [x, y];
    },
    move(x, y) {
      if (drag) plug = [x, y];
    },
    up(x, y) {
      drag = false;
      const j = jackAt(x, y);
      if (j >= 0) {
        plug = [...JACK[j]];
        answer(j);
      }
    },
    key(e, down) {
      const m = /^(?:Digit|Numpad)([1-6])$/.exec(e.code);
      if (!m) return false;
      if (down) {
        plug = [...JACK[+m[1] - 1]];
        answer(+m[1] - 1);
      }
      return true;
    },
    tick(dt) {
      flash.t = Math.max(0, flash.t - dt);
      if (!drag && !flash.t)
        plug = [plug[0] + (HOME[0] - plug[0]) * dt * 6, plug[1] + (HOME[1] - plug[1]) * dt * 6];
      if (cur >= 0 && !sc.locked && (left -= dt) <= 0) answer(-1);
    },
    draw(sc) {
      const { px } = sc;
      // Holzschrank
      px(22, 20, 116, 50, '#5a3a20');
      px(24, 22, 112, 46, '#7a4e2a');
      for (let y = 26; y < 68; y += 6) px(24, y, 112, 1, '#6a4422');
      JACK.forEach(([x, y], i) => {
        const on = i === cur,
          f = flash.i === i && flash.t > 0;
        if (on) sc.glow(x, y - 7, 9, '255,200,80', 0.6 + Math.sin(sc.t * 20) * 0.2);
        px(x - 3, y - 9, 6, 4, on ? '#ffd36b' : f ? (flash.ok ? '#5fcf86' : '#e05a52') : '#3a2a1a');
        px(x - 4, y - 2, 8, 8, '#2a1a10');
        px(x - 2, y, 4, 4, '#0a0606');
        sc.text(String(i + 1), x + 8, y + 4, 4, '#e8d0a0');
        // Restzeit des Anrufs als schrumpfender Strich
        if (on) px(x - 6, y + 7, (12 * left) / limit, 1, '#ffd36b');
      });
      // Kabel vom Pult zum Stöpsel
      const [bx, by] = [80, 88],
        [x, y] = plug;
      for (let i = 0; i <= 20; i++) {
        const k = i / 20,
          sag = Math.sin(k * Math.PI) * 6;
        px(bx + (x - bx) * k, by + (y - by) * k + sag, 1, 1, '#1a1a1a');
      }
      px(x - 2, y - 1, 4, 5, '#c0a060');
      px(x - 1, y - 3, 2, 2, '#e8d0a0');
    },
  });
  reset();
}
