/**
 * Sternennavigation (Seefahrt, #58): Nachthimmel mit Kompassrose über dem Bug. Die Sterne
 * zeigen eine Folge von Himmelsrichtungen; Lio steuert sie per Wischen in die Richtung nach
 * (oder Tippen auf den Arm, Pfeiltasten). Drei Runden, jede länger. Falscher Kurs: Sandbank,
 * die Runde beginnt neu.
 */
import { tone } from '../../audio/audio.js';
import { openScene } from './scene.js';

const DIRS = ['N', 'O', 'S', 'W'],
  NAMES = { N: 'Nord', O: 'Ost', S: 'Süd', W: 'West' },
  PITCH = { N: 660, O: 550, S: 440, W: 495 },
  VEC = { N: [0, -1], O: [1, 0], S: [0, 1], W: [-1, 0] },
  LENS = [3, 4, 5],
  C = [80, 46];

export function starsGame(onWin) {
  let seq = [],
    pos = 0,
    round = 0,
    show = false,
    tilt = 0;
  const lit = {};
  // fester Sternenhimmel
  const sky = Array.from({ length: 70 }, (_, i) => [(i * 53) % 160, 22 + ((i * 29) % 40), i % 7]);
  const flash = (d, secs = 0.38) => {
    lit[d] = secs;
    tone(PITCH[d], secs, 'triangle', 0.05);
  };
  const rnd = () => DIRS[Math.floor(Math.random() * 4)];
  const play = () => {
    show = true;
    pos = 0;
    sc.info = `Runde ${round + 1} von ${LENS.length}`;
    sc.msg = 'Beobachte die Sterne …';
    seq.forEach((d, i) => sc.after(0.6 + i * 0.62, () => flash(d)));
    sc.after(0.6 + seq.length * 0.62, () => {
      show = false;
      sc.msg = 'Jetzt du! Wische den Kurs nach.';
    });
  };
  const start = () => {
    round = 0;
    seq = Array.from({ length: LENS[0] }, rnd);
    play();
  };
  const steer = (d) => {
    if (show || sc.locked) return;
    flash(d, 0.22);
    tilt = VEC[d][0] * 0.4;
    if (d !== seq[pos]) {
      sc.msg = `Falscher Kurs! Richtig wäre ${NAMES[seq[pos]]} gewesen.`;
      sc.shake = 0.5;
      return sc.lose('Sandbank!', start);
    }
    pos++;
    if (pos < seq.length) return;
    round++;
    if (round >= LENS.length) return sc.win('Kurs gehalten!');
    sc.msg = 'Gut gesteuert! Der Kurs wird länger …';
    while (seq.length < LENS[round]) seq.push(rnd());
    show = true;
    sc.after(0.7, play);
  };
  const sc = openScene({
    title: 'Sternennavigation',
    label: 'Sternennavigation: den Kurs der Sterne nachwischen',
    onWin,
    swipe(dx, dy) {
      steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'O' : 'W') : dy > 0 ? 'S' : 'N');
    },
    tap(x, y) {
      const dx = x - C[0],
        dy = y - C[1];
      if (Math.hypot(dx, dy) > 8)
        steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'O' : 'W') : dy > 0 ? 'S' : 'N');
    },
    key(e, down) {
      const d = { ArrowUp: 'N', ArrowRight: 'O', ArrowDown: 'S', ArrowLeft: 'W' }[e.code];
      if (!d) return false;
      if (down) steer(d);
      return true;
    },
    tick(dt) {
      for (const d of DIRS) lit[d] = Math.max(0, (lit[d] || 0) - dt);
      tilt *= 1 - Math.min(1, dt * 3);
    },
    draw(sc) {
      const { px } = sc;
      // Bug des Schiffs, kippt beim Steuern
      const t = tilt;
      for (let i = 0; i < 12; i++)
        px(62 + i * 3, 80 - Math.abs(i - 6) * 0.6 + t * (i - 6), 3, 10, '#5a3a20');
      px(78, 66, 4, 12, '#7a5a30');
      px(56, 86, 48, 4, '#1a2a48');
      for (const [x, y, k] of sky)
        px(x, y, 1, 1, k === 0 ? '#ffe9a8' : k < 3 ? '#8a9ac8' : '#4a5a88');
      // Kompassrose: Arme leuchten in Richtung der Sterne
      for (const d of DIRS) {
        const [vx, vy] = VEC[d],
          on = lit[d] > 0;
        if (on) sc.glow(C[0] + vx * 24, C[1] + vy * 15, 12, '255,230,150', 0.7);
        for (let i = 5; i < 20; i++) {
          const w = Math.max(1, 4 - Math.floor(i / 5));
          px(
            C[0] + vx * i - (vy ? w / 2 : 0),
            C[1] + vy * i * 0.62 - (vx ? w / 2 : 0),
            vy ? w : 1,
            vx ? w : 1,
            on ? '#ffe9a8' : '#6a7aa8',
          );
        }
        // Leitstern am Ende des Arms
        const sx = C[0] + vx * 26,
          sy = C[1] + vy * 17;
        px(sx - 1, sy, 3, 1, on ? '#fff6d8' : '#8a9ac8');
        px(sx, sy - 1, 1, 3, on ? '#fff6d8' : '#8a9ac8');
        sc.text(d, sx + vx * 6, sy + vy * 5 + 2, 5, on ? '#ffd77a' : '#8a9ac8');
      }
      px(C[0] - 2, C[1] - 2, 5, 5, '#ffd77a');
    },
  });
  start();
}
