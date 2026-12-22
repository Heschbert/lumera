/**
 * Kraftprobe am Boxsack gegen Body (BEIZ, #58): Der Sack pendelt. Leuchtet er golden (er schwingt
 * gerade auf Lio zu), schnell zum Sack wischen: Zeitpunkt und Wischtempo ergeben die Kilos.
 * Drei Schläge, Bodys Rekord muss fallen. Antippen ist ein schwacher Schlag. Tastatur: Leertaste.
 */
import { tone } from '../../audio/audio.js';
import { openScene } from './scene.js';

const RECORD = 780;

export function punchGame(onWin, onLose) {
  let ph = 0,
    spd = 1.6,
    tries = 0,
    sum = 0,
    hit = 0,
    kick = 0,
    fist = 0,
    pop = null;
  const reset = () => {
    tries = 0;
    sum = 0;
    spd = 1.6;
    sc.info = `Bodys Rekord: ${RECORD} kg · Schlag 1 von 3`;
    sc.msg = 'Leuchtet der Sack golden: schnell zum Sack wischen!';
  };
  // Golden ist der Sack, wenn er mittig hängt und auf Lio zu schwingt
  const swing = () => Math.sin(ph);
  const gold = () => Math.abs(swing()) < 0.22 && Math.cos(ph) < 0;
  const strike = (power) => {
    if (sc.locked || fist) return;
    fist = 0.25;
    tries++;
    const timing = Math.max(0, 1 - Math.abs(swing()) / 0.6) * (Math.cos(ph) < 0 ? 1 : 0.5);
    const kg = Math.round(120 + 180 * timing + 60 * Math.min(1, power));
    sum += kg;
    hit = 0.4;
    kick = 0.6 + power;
    pop = { kg, t: 0 };
    tone(120 + kg / 3, 0.15, 'square', 0.05, -40);
    sc.shake = kg > 300 ? 0.35 : 0.1;
    sc.msg =
      kg > 330
        ? 'VOLLTREFFER!'
        : kg > 260
          ? 'BOOM! Der Sack fliegt.'
          : 'Der Sack wackelt. Ein bisschen.';
    sc.info = `Bodys Rekord: ${RECORD} kg · gesamt ${sum} kg · Schlag ${Math.min(3, tries + 1)} von 3`;
    spd += 0.35;
    if (tries < 3) return;
    if (sum > RECORD) {
      sc.msg = `${sum} kg! Body: „Mit dir bau ich in Argentinien das erste Hochhaus!“`;
      return sc.win('Rekord!', 2.2);
    }
    sc.msg = `${sum} kg. Body: „Süß. Wie ein Minibagger.“`;
    sc.lose('Zu schwach!', reset, 2.2);
  };
  const sc = openScene({
    title: 'Boxsack',
    label: 'Boxsack: im goldenen Moment schnell zum Sack wischen',
    onWin,
    onLose,
    swipe(dx, dy, dt) {
      // Tempo der Wischbewegung: 60 Rasterpunkte in 0,15 s sind voller Schlag
      strike(Math.min(1, Math.hypot(dx, dy) / Math.max(0.05, dt) / 400));
    },
    tap: () => strike(0.15),
    key(e, down) {
      if (e.code !== 'Space') return false;
      if (down) strike(0.7);
      return true;
    },
    tick(dt) {
      ph += dt * spd * (1 + kick);
      kick = Math.max(0, kick - dt * 1.5);
      hit = Math.max(0, hit - dt);
      fist = Math.max(0, fist - dt);
      if (pop) pop.t += dt;
    },
    draw(sc) {
      const { px } = sc;
      // Decke, Kette, Sack schwingt um den Aufhängepunkt
      px(40, 20, 80, 3, '#3a3a44');
      const a = swing() * (0.45 + kick * 0.3),
        L = 20,
        bx = 80 + Math.sin(a) * L,
        by = 23 + Math.cos(a) * L;
      for (let i = 0; i < L; i += 2)
        px(80 + Math.sin(a) * i, 23 + Math.cos(a) * i, 1, 1, '#8a8a94');
      const g = gold() && !sc.locked;
      if (g) sc.glow(bx, by + 14, 20, '255,210,100', 0.55);
      px(bx - 8, by, 16, 30, hit ? '#e05a52' : '#9a2a22');
      px(bx - 8, by, 16, 2, '#c04a3a');
      px(bx - 8, by + 12, 16, 2, g ? '#ffd77a' : '#5a1a14');
      px(bx - 6, by + 2, 2, 26, '#b03a2e');
      // Faust fliegt beim Schlag herein
      if (fist) {
        const k = 1 - fist / 0.25;
        px(16 + k * (bx - 30), by + 10, 10, 8, '#e0a878');
        px(6 + k * (bx - 30), by + 11, 10, 6, '#3a5a8a');
      }
      if (pop) {
        const y = by - 4 - pop.t * 12;
        if (pop.t < 1.2)
          sc.text(`${pop.kg} kg`, bx + 18, y, 7, pop.kg > 300 ? '#ffd77a' : '#f4ead2');
      }
      // Kraftanzeige: drei Schläge gegen den Rekord
      px(20, 78, 120, 4, '#140c08');
      px(20, 78, Math.min(120, (120 * sum) / 1080), 4, sum > RECORD ? '#5fcf86' : '#ff9a2e');
      px(20 + (120 * RECORD) / 1080, 76, 1, 8, '#ffd77a');
    },
  });
  reset();
}
