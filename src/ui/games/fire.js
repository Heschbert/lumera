/**
 * Feuer bohren (Steinzeit, #58): Brett, Zunder, Bohrstock und Hände. Schnelles Hin-und-her-
 * Wischen dreht den Stock; die Hitze steigt, Rauch und Glut wachsen, Nachlassen kühlt ab.
 * Kein Zeitlimit, kein Verlieren: bei voller Hitze schlägt die Flamme hoch.
 * Tastatur: Pfeil links/rechts abwechselnd.
 */
import { tone } from '../../audio/audio.js';
import { openScene } from './scene.js';

// Flamme beim Entzünden (gleiche Form wie das App-Logo, klein)
const FLAME = [
  '....a....',
  '....aa...',
  '...aaa...',
  '...cccc..',
  '.c.ccccc.',
  '.cccdcccc',
  'cccdddccc',
  'ccdddddcc',
  'eedddddee',
  'eeedddeee',
  '.eeeeeee.',
];
const FCOL = { a: '#ffc14d', c: '#ff9a2e', d: '#fff3d0', e: '#f0641e' };

export function fireGame(onWin) {
  let heat = 0,
    phase = 0,
    hand = 0,
    idle = 0,
    lit = 0,
    dir = 0,
    keyDir = 0;
  const smoke = [];
  const rub = (dx) => {
    if (lit) return;
    const d = Math.sign(dx);
    if (d && d !== dir) {
      dir = d;
      tone(160 + heat * 3, 0.05, 'sawtooth', 0.02);
    }
    heat = Math.min(100, heat + Math.abs(dx) * 20);
    phase += dx * 6;
    hand = Math.max(-1, Math.min(1, hand + dx * 5));
    idle = 0;
    if (heat >= 100) {
      lit = 0.001;
      sc.win('FEUER!');
    }
  };
  const sc = openScene({
    title: 'Feuer bohren',
    label: 'Feuer bohren: schnell hin und her wischen',
    onWin,
    move: (x, y, dx) => rub(dx / 160),
    key(e, down) {
      const d = e.code === 'ArrowLeft' ? -1 : e.code === 'ArrowRight' ? 1 : 0;
      if (!d) return false;
      if (down && d !== keyDir) rub(d * 0.22);
      if (down) keyDir = d;
      return true;
    },
    tick(dt) {
      if (!lit) heat = Math.max(0, heat - dt * 16);
      else lit += dt;
      idle += dt;
      hand *= 1 - Math.min(1, dt * 4);
      if (Math.random() < dt * (heat / 100) * 26 + (lit ? dt * 20 : 0))
        smoke.push({ x: 78 + Math.random() * 3, y: 66, t: 0, v: 6 + Math.random() * 6 });
      for (const p of smoke) {
        p.t += dt;
        p.y -= p.v * dt;
        p.x += Math.sin(p.t * 3 + p.v) * dt * 6;
      }
      while (smoke.length && smoke[0].t > 2.4) smoke.shift();
      sc.msg = !lit && idle > 0.6 ? '◀  schnell hin und her wischen  ▶' : '';
    },
    draw(sc) {
      const { px } = sc;
      sc.glow(80, 68, 20 + heat * 0.7, '255,140,40', 0.05 + heat / 260 + (lit ? 0.25 : 0));
      // Brett und Zunder
      px(44, 70, 72, 6, '#7a4a24');
      px(44, 70, 72, 1, '#9a6434');
      px(44, 75, 72, 1, '#4a2a14');
      px(71, 66, 18, 4, '#8a6a3a');
      px(74, 64, 12, 2, '#b89a5a');
      // Bohrstock mit wandernden Astknoten: so sieht man ihn drehen
      const sx = 78 + Math.round(hand * 1.5);
      px(sx, 16, 4, 51, '#c08a4a');
      px(sx + 3, 16, 1, 51, '#9a6a34');
      px(sx, 16, 4, 1, '#e0b070');
      for (let i = 0; i < 4; i++) {
        const k = (((phase * 0.6 + i * 0.37) % 1) + 1) % 1;
        px(sx + Math.floor(k * 4), 20 + i * 13, 1, 2, '#6a4422');
      }
      // Hände drücken von beiden Seiten
      const hx = Math.round(hand * 5);
      for (const [x0, flip] of [
        [70, 1],
        [82, -1],
      ]) {
        const x = x0 + hx;
        px(x - (flip > 0 ? 7 : -8), 37, 7, 9, '#6a4a2a');
        px(x - (flip > 0 ? 7 : -8), 37, 7, 1, '#8a6a3a');
        px(x, 35, 8, 12, '#e0a878');
        px(x, 45, 8, 2, '#b07850');
        px(flip > 0 ? x + 7 : x, 36, 1, 10, '#f0c098');
        for (const fy of [38, 41, 44]) px(flip > 0 ? x + 3 : x + 1, fy, 4, 1, '#c08860');
        px(flip > 0 ? x + 2 : x + 1, 33, 5, 3, '#e0a878');
        px(flip > 0 ? x + 2 : x + 1, 33, 5, 1, '#f0c098');
      }
      // Glut am Bohrloch
      if (heat > 12) {
        const c = heat > 85 ? '#ffe9a0' : heat > 55 ? '#ff9a2e' : '#c9431a';
        px(78, 66, 3 + (heat > 55 ? 1 : 0), 2, c);
        if (heat > 40 && Math.random() < 0.5)
          px(74 + Math.random() * 12, 63 - Math.random() * 4, 1, 1, '#ffc14d');
      }
      for (const p of smoke) {
        const a = Math.max(0, 0.5 - p.t / 5);
        px(p.x - 1, p.y - 1, 2 + p.t, 2 + p.t, `rgba(200,200,210,${a})`);
      }
      // Flamme wächst von unten
      if (lit) {
        const rows = Math.ceil(FLAME.length * Math.min(1, lit / 0.6));
        FLAME.slice(FLAME.length - rows).forEach((row, i) =>
          [...row].forEach((ch, x) => {
            if (ch !== '.')
              px(
                71 + x * 2,
                66 - rows * 2 + i * 2 + (Math.random() < 0.08 ? -1 : 0),
                2,
                2,
                FCOL[ch],
              );
          }),
        );
      }
      // Hitzeanzeige rechts
      px(128, 16, 7, 56, '#5a3a20');
      px(129, 17, 5, 54, '#140c08');
      const fh = Math.round((54 * heat) / 100);
      px(129, 71 - fh, 5, fh, heat > 85 ? '#ffd36b' : heat > 55 ? '#ff9a2e' : '#f0641e');
      px(127, 16, 9, 1, '#ffd77a');
    },
  });
}
