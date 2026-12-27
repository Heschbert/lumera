/**
 * Kraftprobe am Boxsack gegen Body (BEIZ, #58): Der Sack pendelt. Leuchtet er golden (er schwingt
 * gerade auf Lio zu), schnell wischen: Zeitpunkt und Wischtempo ergeben die Kilos. Der Schlag
 * sitzt schon beim Wischen, nicht erst beim Loslassen. Drei Schläge, Bodys Rekord muss fallen.
 * Antippen ist ein schwacher Schlag. Tastatur: Leertaste.
 */
import { noise, tone } from '../../audio/audio.js';
import { CYAN, FLOOR, GOLD, GREEN, clubScene } from './club.js';

const RECORD = 780,
  TOP = 1080;

export function punchGame(onWin, onLose) {
  let ph = 0,
    spd = 1.6,
    tries = 0,
    sum = 0,
    shown = 0,
    hit = 0,
    kick = 0,
    fist = 0,
    cheer = 0,
    pop = null;
  const status = () => (sc.info = `Schlag ${Math.min(3, tries + 1)} von 3 · ${sum} kg`);
  const reset = () => {
    tries = sum = shown = 0;
    spd = 1.6;
    status();
    sc.msg = 'Leuchtet der Sack golden: schnell wischen!';
  };
  // Golden ist der Sack, wenn er mittig hängt und auf Lio zu schwingt
  const swing = () => Math.sin(ph);
  const gold = () => Math.abs(swing()) < 0.22 && Math.cos(ph) < 0;
  const strike = (power) => {
    if (sc.locked || fist || tries >= 3) return;
    fist = 0.3;
    tries++;
    const timing = Math.max(0, 1 - Math.abs(swing()) / 0.6) * (Math.cos(ph) < 0 ? 1 : 0.5);
    const kg = Math.round(120 + 180 * timing + 60 * Math.min(1, power));
    sum += kg;
    hit = 0.4;
    kick = 0.6 + power;
    // der Sack fliegt von Lio weg
    if (Math.cos(ph) < 0) ph = Math.PI - ph;
    pop = { kg, t: 0 };
    noise(0.18, 0.1 + kg / 2400, 700, 120);
    tone(60 + kg / 5, 0.2, 'sine', 0.12, -40);
    sc.shake = kg > 300 ? 0.35 : 0.1;
    sc.burst(
      76,
      50,
      Math.round(kg / 20),
      kg > 300 ? [GOLD, '#fff', '#ff9a2e'] : ['#c8b8a0', '#8a7a6a'],
    );
    if (kg > 300) cheer = 0.9;
    sc.msg =
      kg > 330
        ? 'VOLLTREFFER!'
        : kg > 260
          ? 'BOOM! Der Sack fliegt.'
          : 'Der Sack wackelt. Ein bisschen.';
    status();
    spd += 0.35;
    if (tries < 3) return;
    sc.after(0.8, () => {
      if (sum > RECORD) {
        cheer = 3;
        sc.msg = `${sum} kg! Body: „Mit dir bau ich in Argentinien das erste Hochhaus!“`;
        return sc.win('Rekord!', 2.2);
      }
      sc.msg = `${sum} kg. Body: „Süß. Wie ein Minibagger.“`;
      sc.lose('Zu schwach!', reset, 2.2);
    });
  };
  const sc = clubScene({
    title: 'Boxsack',
    label: 'Boxsack: im goldenen Moment schnell wischen',
    onWin,
    onLose,
    // Wischtempo in Rasterpunkten je Sekunde: ab 400 voller Schlag
    flick: (dx, dy, speed) => strike(Math.min(1, speed / 400)),
    tap: () => strike(0.15),
    key(e, down) {
      if (e.code !== 'Space') return false;
      if (down) strike(0.7);
      return true;
    },
    wall(px) {
      // Bodys Poster: ein Turmdrehkran im Sonnenuntergang
      px(4, 28, 26, 30, '#d8c8a0');
      px(5, 29, 24, 28, '#5a2a4a');
      px(5, 40, 24, 10, '#a84a3a');
      px(5, 46, 24, 6, '#e08a3a');
      px(20, 42, 6, 6, '#ffd77a');
      px(5, 52, 24, 5, '#1a1220');
      px(12, 33, 2, 20, '#1a1220');
      px(8, 34, 18, 1, '#1a1220');
      px(8, 34, 3, 3, '#1a1220');
      px(23, 35, 1, 8, '#1a1220');
      // Matte und Balken
      px(-60, 24, 280, 2, '#2a2a36');
      px(34, FLOOR + 8, 92, 4, '#2a4a8a');
      px(34, FLOOR + 8, 92, 1, '#4a7ac8');
      // Hanteln
      px(98, FLOOR + 2, 12, 2, '#8a909c');
      for (const x of [97, 109]) px(x, FLOOR - 1, 3, 8, '#3a3a46');
    },
    tick(dt) {
      ph += dt * spd * (1 + kick);
      kick = Math.max(0, kick - dt * 1.5);
      hit = Math.max(0, hit - dt);
      fist = Math.max(0, fist - dt);
      cheer = Math.max(0, cheer - dt);
      shown += (sum - shown) * Math.min(1, dt * 6);
      if (pop) pop.t += dt;
    },
    draw(sc) {
      const { px } = sc;
      const g = gold() && !sc.locked && tries < 3;
      sc.who('body', 122, FLOOR + 10, {
        hop: cheer ? Math.abs(Math.sin(sc.t * 12)) * 6 : 0,
      });
      // Sack: schwingt um den Haken an der Decke
      const a = swing() * (0.45 + kick * 0.3),
        L = 14,
        bx = 80 + Math.sin(a) * (L + 10),
        by = 26 + Math.cos(a) * L;
      px(77, 24, 6, 3, '#5a5a66');
      for (let i = 0; i < L; i += 2) px(80 + ((bx - 80) * i) / L, 26 + i, 1, 1, '#c8c8d4');
      if (g) sc.glow(bx, by + 17, 26, '255,210,100', 0.65);
      const main = hit > 0.25 ? '#ff8a72' : '#a8322a';
      px(bx - 8, by, 16, 34, '#1a1224');
      px(bx - 7, by - 1, 14, 36, '#1a1224');
      px(bx - 7, by, 14, 34, main);
      px(bx + 3, by, 4, 34, '#7a1e1c');
      px(bx - 5, by + 2, 2, 28, '#d85a48');
      px(bx - 7, by, 14, 3, '#2a2030');
      px(bx - 7, by + 12, 14, 7, g ? GOLD : '#e8dcc0');
      px(bx - 7, by + 31, 14, 3, '#2a2030');
      sc.text('BODY', bx, by + 17.5, 5, g ? '#7a3a00' : '#7a1e1c');
      // Lio macht beim Schlag einen Satz nach vorn
      const lunge = fist ? Math.sin((fist / 0.3) * Math.PI) : 0;
      sc.lio(43 + lunge * 9, FLOOR + 10, { f: lunge ? 1 : 0 });
      const fy = FLOOR - 9,
        fx = 55 + lunge * 15 - (sc.held ? 5 : 0);
      px(fx - 1, fy - 1, 8, 8, '#1a1224');
      px(fx, fy, 6, 6, '#e05a52');
      px(fx + 1, fy + 1, 3, 1, '#ff9a8a');
      if (pop && pop.t < 1.2)
        sc.text(`${pop.kg} kg`, 80, 40 - pop.t * 8, 9, pop.kg > 300 ? GOLD : '#f4ead2');
      // Kraftturm: Säule mit Bodys Rekordmarke
      const tx = 146,
        ty = 27,
        th = 48;
      px(tx - 2, ty - 2, 12, th + 4, '#5a3aa0');
      px(tx, ty, 8, th, '#140c18');
      const f = Math.min(1, shown / TOP) * th;
      for (let y = 0; y < f; y += 3)
        px(tx + 1, ty + th - y - 2, 6, 2, sum > RECORD ? GREEN : y > 26 ? '#ff9a2e' : CYAN);
      const ry = ty + th - (RECORD / TOP) * th;
      px(tx - 4, ry, 16, 1, GOLD);
      sc.text('Rekord', tx - 5, ry - 1, 4, GOLD, 'right');
      sc.text(String(RECORD), tx - 5, ry + 4, 4, GOLD, 'right');
    },
  });
  reset();
}
