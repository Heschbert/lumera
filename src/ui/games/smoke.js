/**
 * Wettrauchen gegen Don Gebo (BEIZ, #58): Finger halten zieht, die Glut glüht, die Lunge füllt
 * sich. Loslassen im grünen Band bläst eine dicke Wolke (das Band wandert nach jedem Zug); wer zu
 * lange zieht, hustet. Nach jedem Zug antwortet Don Gebo. Drei Züge, die größere Wolke gewinnt.
 * Tastatur: Leertaste halten.
 */
import { noise, tone } from '../../audio/audio.js';
import { FLOOR, GOLD, GREEN, RED, clubScene } from './club.js';

const LX = 34,
  GX = 126;

export function smokeGame(onWin, onLose) {
  let gebo = [0, 0, 0],
    his = 0,
    c = 0.82,
    v = 0,
    tries = 0,
    sum = 0,
    drawing = false,
    key = false,
    wait = false,
    geboPull = 0,
    cough = 0,
    clouds = [];
  const status = () => (sc.info = `Zug ${Math.min(3, tries + 1)} von 3`);
  const newRound = () => {
    gebo = gebo.map(() => 70 + Math.round(Math.random() * 18));
    his = tries = sum = 0;
    c = 0.82;
    wait = false;
    sc.msg = 'Finger halten zieht. Im grünen Band loslassen!';
    status();
  };
  const puff = (x, dir, pts) => {
    clouds.push({ x, dir, r: 2 + pts / 11, t: 0, ring: pts > 100, pts });
    noise(0.5, 0.05 + pts / 2500, 900, 250);
  };
  const pull = () => {
    if (wait || sc.locked) return;
    drawing = true;
    v = 0;
  };
  const finish = () => {
    if (sum > his) {
      sc.msg = `${sum} zu ${his}! Don Gebo: „Haja gut … dann paff ich halt noch eine.“`;
      return sc.win('Gewonnen!', 2.2);
    }
    sc.msg = `${sum} zu ${his}. Don Gebo: „Legsch mir noch ne Kleene, Bürschle.“`;
    sc.lose('Verloren!', newRound, 2.2);
  };
  const release = () => {
    if (!drawing) return;
    drawing = false;
    wait = true;
    const i = tries++;
    let pts = 0;
    if (v >= 1) {
      sc.msg = 'Hust! Hust! Don Gebo: „Des isch nix für Anfänger.“';
      sc.shake = 0.6;
      cough = 1;
      tone(160, 0.3, 'sawtooth', 0.05, -60);
    } else {
      pts =
        Math.round(100 * Math.max(0, 1 - Math.abs(v - c) / 0.35)) +
        (Math.abs(v - c) < 0.03 ? 20 : 0);
      sc.msg =
        pts > 100 ? 'PERFEKTER RING!' : pts > 80 ? 'Dicke Wolke!' : v < c ? 'Zu kurz.' : 'Zu lang.';
      puff(LX + 10, 1, pts);
      if (pts > 100) tone(880, 0.25, 'triangle', 0.05);
    }
    sum += pts;
    v = 0;
    // Jetzt ist Don Gebo dran
    sc.after(0.7, () => (geboPull = 0.7));
    sc.after(1.4, () => {
      his += gebo[i];
      puff(GX - 10, -1, gebo[i]);
      if (i === 2) return sc.after(0.9, finish);
      c = 0.55 + Math.random() * 0.33;
      wait = false;
      sc.msg =
        sum > his ? 'Du führst. Das Band ist gewandert!' : 'Gebo führt. Das Band ist gewandert!';
      status();
    });
  };
  const sc = clubScene({
    title: 'Wettrauchen',
    label: 'Wettrauchen: Finger halten zieht, im grünen Band loslassen',
    onWin,
    onLose,
    down: pull,
    up: release,
    key(e, down) {
      if (e.code !== 'Space') return false;
      if (down && !key) pull();
      if (!down) release();
      key = down;
      return true;
    },
    wall(px) {
      // Sofaecke
      for (const x of [LX, GX]) {
        px(x - 26, 44, 52, 22, '#5a1e4e');
        px(x - 24, 46, 48, 10, '#7a2a6a');
        px(x - 24, 46, 48, 1, '#a03a8a');
        px(x - 30, 50, 7, 18, '#6a2460');
        px(x + 23, 50, 7, 18, '#6a2460');
      }
      // Tischchen mit Aschenbecher
      px(56, 70, 48, 3, '#6a4422');
      px(56, 73, 48, 1, '#3a2010');
      px(60, 74, 3, 8, '#3a2010');
      px(97, 74, 3, 8, '#3a2010');
      px(92, 67, 8, 3, '#8a909c');
      px(93, 67, 6, 1, '#2a2a30');
    },
    tick(dt) {
      if (drawing) {
        v += dt * (0.55 + tries * 0.12);
        if (Math.random() < dt * 6) tone(90 + v * 80, 0.05, 'sine', 0.015);
        if (v >= 1.15) release();
      }
      geboPull = Math.max(0, geboPull - dt);
      cough = Math.max(0, cough - dt);
      clouds = clouds.filter((k) => (k.t += dt) < 2.6);
    },
    draw(sc) {
      const { px } = sc;
      const jit = cough ? Math.sin(sc.t * 50) * 1.5 : 0;
      sc.lio(LX + jit, FLOOR + 10, { squash: drawing ? -0.04 * v : cough ? 0.06 : 0 });
      sc.who('gebo', GX, FLOOR + 10, { flip: true, squash: geboPull ? -0.04 : 0 });
      // Kippen mit Glut
      const stick = (x, dir, heat) => {
        const tip = x + dir * 8;
        px(Math.min(x, tip), 53, 8, 2, '#f4ead2');
        px(dir > 0 ? tip : tip - 2, 53, 2, 2, heat > 0.5 ? '#ffd36b' : '#ff7a2a');
        sc.glow(tip, 54, 4 + heat * 12, '255,120,40', 0.25 + heat * 0.6);
      };
      stick(LX + 10 + jit, 1, drawing ? Math.min(1, v) : 0.1);
      stick(GX - 9, -1, geboPull ? 0.9 : 0.1);
      // Wolken: dichte Ballen, perfekte Züge als Ring
      for (const k of clouds) {
        const r = k.r + k.t * 5,
          a = Math.max(0, 0.75 - k.t / 3.4),
          x = k.x + k.dir * (4 + k.t * 13),
          y = 50 - k.t * 9;
        const n = k.ring ? 16 : 9;
        for (let i = 0; i < n; i++) {
          const w = (i / n) * Math.PI * 2 + k.t * 0.4,
            d = k.ring ? r : r * 0.55,
            b = k.ring ? 3 : r * (0.5 + (i % 3) * 0.12);
          px(
            x + Math.cos(w) * d - b / 2,
            y + Math.sin(w) * d * 0.6 - b / 2,
            b,
            b,
            k.ring ? `rgba(240,240,250,${a})` : `rgba(205,205,220,${a * 0.5})`,
          );
        }
        if (k.t < 1.3)
          sc.text('+' + k.pts, k.x + k.dir * 14, 66 - k.t * 6, 7, k.ring ? GOLD : '#fff');
      }
      // Lunge: Füllstand mit grünem Band
      const bx = 73,
        by = 27,
        bh = 40,
        bw = 14;
      px(bx - 2, by - 2, bw + 4, bh + 4, wait ? '#4a3a6a' : GOLD);
      px(bx, by, bw, bh, '#140c18');
      px(bx, by, bw, bh * 0.03, RED);
      px(bx, by + bh * (1 - (c + 0.09)), bw, bh * 0.18, '#1f6a46');
      px(bx, by + bh * (1 - c), bw, 1, '#5fffa0');
      const f = Math.min(1, v),
        inBand = Math.abs(v - c) < 0.09;
      px(bx + 3, by + bh * (1 - f), bw - 6, bh * f, v >= 1 ? RED : inBand ? GREEN : '#d8d8e8');
      if (drawing && inBand) sc.glow(80, by + bh * (1 - f), 16, '95,255,160', 0.5);
      // Spielstand über den Köpfen
      sc.text(`Du: ${sum}`, LX, 30, 7, sum >= his ? GOLD : '#f4ead2');
      sc.text(`Don Gebo: ${his}`, GX, 30, 7, his > sum ? GOLD : '#f4ead2');
    },
  });
  newRound();
}
