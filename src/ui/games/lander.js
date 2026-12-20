/**
 * Mondlandung (Zukunft, #58): Der Lander sinkt auf die Plattform. Finger irgendwo halten zündet
 * den Schub (Flamme), Loslassen lässt ihn fallen. Treibstoff ist knapp; Aufsetzen mit höchstens
 * 4 m/s gewinnt. Zu schnell: Rumms. Zu viel Schub: davongeflogen. Tastatur: Leertaste/Pfeil hoch.
 */
import { tone } from '../../audio/audio.js';
import { openScene } from './scene.js';

const TOP = 100,
  G = 4.5,
  THRUST = 11,
  BURN = 18,
  SAFE = 4,
  GROUND = 72;

export function landerGame(onWin) {
  let h = TOP,
    v = 6,
    fuel = 100,
    key = false,
    boom = null,
    done = false,
    wait = 0,
    hum = 0;
  const stars = Array.from({ length: 50 }, (_, i) => [(i * 37) % 160, 20 + ((i * 23) % 44)]);
  const reset = () => {
    h = TOP;
    v = 6;
    fuel = 100;
    boom = null;
    done = false;
    wait = 1.6;
    sc.msg = 'Finger halten = Schub. Sanft aufsetzen!';
  };
  const thrust = () => (sc.held || key) && fuel > 0 && !done && !sc.locked && wait <= 0;
  const sc = openScene({
    title: 'Mondlandung',
    label: 'Mondlandung: Finger halten gibt Schub',
    onWin,
    key(e, down) {
      if (e.code !== 'Space' && e.code !== 'ArrowUp') return false;
      key = down;
      return true;
    },
    tick(dt) {
      if (boom) boom.t += dt;
      if (done) return;
      if (wait > 0) {
        wait -= dt;
        sc.info = wait > 1.05 ? '3' : wait > 0.5 ? '2' : '1';
        return;
      }
      let a = G;
      if (thrust()) {
        a -= THRUST;
        fuel -= BURN * dt;
        if ((hum -= dt) <= 0) ((hum = 0.09), tone(70, 0.08, 'sawtooth', 0.03));
      }
      v += a * dt;
      h -= v * dt;
      sc.info = `Höhe ${Math.max(0, h).toFixed(0)} m · Tempo ${v.toFixed(1)} m/s · Treibstoff ${Math.max(0, fuel).toFixed(0)} %`;
      if (h <= 0) {
        h = 0;
        done = true;
        if (v <= SAFE) {
          sc.msg = `Sanft aufgesetzt mit ${Math.max(0, v).toFixed(1)} m/s!`;
          return sc.win('Gelandet!', 2);
        }
        boom = { t: 0 };
        sc.shake = 0.7;
        tone(90, 0.6, 'sawtooth', 0.05, -60);
        sc.msg = `Mit ${v.toFixed(1)} m/s viel zu schnell.`;
        return sc.lose('Rumms!', reset, 2);
      }
      if (h > TOP + 20) {
        done = true;
        sc.msg = 'Zu viel Schub – der Lander fliegt davon!';
        return sc.lose('Weg!', reset, 2);
      }
    },
    draw(sc) {
      const { px } = sc;
      for (const [x, y] of stars) px(x, y, 1, 1, '#8a9ac8');
      // Erde am Himmel
      px(128, 24, 8, 8, '#3a6ab8');
      px(130, 25, 4, 3, '#5fcf86');
      // Mondoberfläche mit Plattform
      for (let x = 0; x < 160; x += 4) px(x, GROUND + 4 + ((x * 13) % 5), 4, 14, '#3a3a44');
      px(0, GROUND + 4, 160, 1, '#6a6a74');
      px(66, GROUND + 2, 28, 2, '#c0a060');
      px(66, GROUND + 2, 4, 1, '#ffd36b');
      px(90, GROUND + 2, 4, 1, '#ffd36b');
      // Lander
      const y = GROUND - 10 - (Math.max(0, Math.min(TOP + 20, h)) / TOP) * 46;
      if (!boom) {
        if (thrust()) {
          const fl = 4 + Math.random() * 4;
          sc.glow(80, y + 12, 10, '255,160,60', 0.5);
          px(78, y + 10, 4, fl, '#ff9a2e');
          px(79, y + 10, 2, fl * 0.7, '#fff3d0');
        }
        px(74, y, 12, 7, '#d8d8e0');
        px(76, y - 3, 8, 3, '#a8b8d8');
        px(78, y - 2, 4, 1, '#5fffa0');
        px(73, y + 7, 2, 4, '#8a8a94');
        px(85, y + 7, 2, 4, '#8a8a94');
        px(71, y + 10, 4, 1, '#8a8a94');
        px(85, y + 10, 4, 1, '#8a8a94');
      } else {
        for (let i = 0; i < 14; i++) {
          const a = i * 0.45,
            r = boom.t * 30;
          px(
            80 + Math.cos(a) * r,
            GROUND - 4 - Math.abs(Math.sin(a)) * r * 0.7,
            2,
            2,
            i % 2 ? '#ff9a2e' : '#d8d8e0',
          );
        }
      }
      // Tempoanzeige: grün bis 4 m/s
      px(146, 26, 6, 44, '#140c08');
      const vh = Math.min(44, Math.max(0, v) * 4);
      px(146, 26, 6, vh, v > SAFE ? '#e05a52' : '#5fcf86');
      px(144, 26 + SAFE * 4, 10, 1, '#ffd77a');
      // Treibstoff
      px(8, 26, 6, 44, '#140c08');
      px(8, 70 - (44 * Math.max(0, fuel)) / 100, 6, (44 * Math.max(0, fuel)) / 100, '#ffd36b');
    },
  });
  reset();
}
