/**
 * Wettrauchen gegen Don Gebo (BEIZ, #58): Finger halten zieht, die Glut glüht, die Lunge füllt
 * sich. Loslassen im grünen Band bläst eine dicke Wolke (sie wandert nach jedem Zug); wer zu
 * lange zieht, hustet. Drei Züge, die größere Wolke gewinnt. Tastatur: Leertaste halten.
 */
import { tone } from '../../audio/audio.js';
import { openScene } from './scene.js';

export function smokeGame(onWin, onLose) {
  let gebo = 0,
    c = 0.82,
    v = 0,
    tries = 0,
    sum = 0,
    drawing = false,
    key = false,
    clouds = [];
  const newRound = () => {
    gebo = [0, 1, 2].map(() => 70 + Math.round(Math.random() * 18)).reduce((a, b) => a + b, 0);
    tries = 0;
    sum = 0;
    c = 0.82;
    sc.msg = `Don Gebo legt vor: ${gebo}. Finger halten zieht – im grünen Band loslassen!`;
    sc.info = `Du: 0 · Don Gebo: ${gebo} · Zug 1 von 3`;
  };
  const release = () => {
    if (!drawing) return;
    drawing = false;
    tries++;
    let pts = 0;
    if (v >= 1) {
      sc.msg = 'Hust! Hust! Don Gebo: „Des isch nix für Anfänger.“';
      sc.shake = 0.6;
      tone(160, 0.3, 'sawtooth', 0.05, -60);
    } else {
      pts =
        Math.round(100 * Math.max(0, 1 - Math.abs(v - c) / 0.35)) +
        (Math.abs(v - c) < 0.03 ? 20 : 0);
      sc.msg =
        pts > 100
          ? `PERFEKTER RING! ${pts}`
          : pts > 80
            ? `Dicke Wolke! ${pts}`
            : `Nur ein Wölkchen. ${pts}`;
      clouds.push({ r: 2 + pts / 12, t: 0, ring: pts > 100 });
      tone(220 + pts * 3, 0.2, 'sine', 0.04);
    }
    sum += pts;
    v = 0;
    sc.info = `Du: ${sum} · Don Gebo: ${gebo} · Zug ${Math.min(3, tries + 1)} von 3`;
    if (tries < 3) return (c = 0.55 + Math.random() * 0.33);
    if (sum > gebo) {
      sc.msg = `${sum} zu ${gebo}! Don Gebo: „Haja gut … dann paff ich halt noch eine.“`;
      return sc.win('Gewonnen!', 2.2);
    }
    sc.msg = `${sum} zu ${gebo}. Don Gebo: „Legsch mir noch ne Kleene, Bürschle.“`;
    sc.lose('Verloren!', newRound, 2.2);
  };
  const sc = openScene({
    title: 'Wettrauchen',
    label: 'Wettrauchen: Finger halten zieht, im grünen Band loslassen',
    onWin,
    onLose,
    down() {
      drawing = true;
      v = 0;
    },
    up: release,
    key(e, down) {
      if (e.code !== 'Space') return false;
      if (down && !key) {
        drawing = true;
        v = 0;
      }
      if (!down) release();
      key = down;
      return true;
    },
    tick(dt) {
      if (drawing) {
        v += dt * (0.55 + tries * 0.12);
        if (Math.random() < dt * 6) tone(90 + v * 80, 0.05, 'sine', 0.015);
        if (v >= 1.15) release();
      }
      clouds = clouds.filter((k) => (k.t += dt) < 2.5);
    },
    draw(sc) {
      const { px } = sc;
      // Pfeife: Mundstück links, Kopf rechts mit Glut
      px(30, 54, 62, 3, '#4a2a14');
      px(30, 54, 62, 1, '#6a4422');
      px(88, 40, 14, 17, '#5a3418');
      px(90, 40, 10, 3, '#2a1408');
      const glow = drawing ? Math.min(1, v) : 0.15;
      sc.glow(95, 41, 6 + glow * 12, '255,120,40', 0.2 + glow * 0.6);
      px(91, 40, 8, 2, glow > 0.6 ? '#ffd36b' : glow > 0.3 ? '#ff7a2a' : '#8a2a14');
      // Wolken steigen auf
      for (const k of clouds) {
        const r = k.r + k.t * 6,
          a = Math.max(0, 0.7 - k.t / 3.2),
          cx = 60 + k.t * 10,
          cy = 44 - k.t * 10;
        for (let i = 0; i < 10; i++) {
          const w = (i / 10) * Math.PI * 2;
          px(
            cx + Math.cos(w) * r,
            cy + Math.sin(w) * r * 0.6,
            k.ring ? 2 : 3,
            k.ring ? 2 : 3,
            `rgba(220,220,230,${a})`,
          );
        }
        if (!k.ring) px(cx - r / 2, cy - r / 4, r, r / 2, `rgba(220,220,230,${a * 0.6})`);
      }
      // Lunge: Füllstand mit grünem Band
      const bx = 120,
        by = 26,
        bh = 48;
      px(bx - 1, by - 1, 10, bh + 2, '#5a4a30');
      px(bx, by, 8, bh, '#140c08');
      px(bx, by + bh * (1 - (c + 0.09)), 8, bh * 0.18, '#1f6a46');
      px(bx, by + bh * (1 - c), 8, 1, '#5fffa0');
      const f = Math.min(1, v);
      px(bx + 2, by + bh * (1 - f), 4, bh * f, v >= 1 ? '#e05a52' : '#d8d8e0');
      sc.text('Lunge', bx + 4, by + bh + 7, 4, '#c8c0b0');
    },
  });
  newRound();
}
