/**
 * Diskuswurf (Antike, #58): Mit dem Finger Kreise ziehen baut Schwung auf, Loslassen
 * wirft. Der goldene Bereich der Schwunganzeige gibt die weitesten Würfe; zu viel Schwung heißt
 * übertreten (0 m). Die Scheibe fliegt sichtbar über das Feld bis zur Fahne. Drei Würfe, der
 * beste muss Gruons Rekord schlagen. Tastatur: Leertaste halten, loslassen wirft.
 */
import { tone } from '../../audio/audio.js';
import { openScene } from './scene.js';

const RECORD = 66,
  SWEET = 0.85,
  HUB = [26, 56];
const mx = (m) => 34 + m * 1.45; // Meter → Rasterpunkt auf dem Feld

export function discGame(onWin) {
  let spin = 0,
    ang = 0,
    lastA = null,
    tries = 0,
    best = 0,
    fly = null,
    keyHold = false;
  const reset = () => {
    tries = 0;
    best = 0;
    spin = 0;
    sc.info = `Rekord von Gruon: ${RECORD} m · Wurf 1 von 3`;
  };
  const throwIt = () => {
    if (fly || spin < 0.08) return;
    tries++;
    const foul = spin > 1.05;
    const m = foul ? 0 : Math.round(28 + 46 * Math.max(0, 1 - Math.abs(spin - SWEET) / 0.5));
    fly = { m, t: 0, x: HUB[0], foul };
    spin = 0;
    lastA = null;
    tone(foul ? 140 : 300 + m * 6, 0.15, foul ? 'sawtooth' : 'triangle', 0.05);
  };
  const landed = () => {
    const { m, foul } = fly;
    fly = null;
    best = Math.max(best, m);
    if (best > RECORD) return sc.win('Rekord!');
    sc.msg = foul
      ? 'Übertreten! Der Wurf zählt nicht.'
      : m >= RECORD - 6
        ? `${m} m – fast!`
        : `${m} m`;
    if (tries >= 3) {
      sc.lose('Vorbei!', () => {
        reset();
        sc.msg = 'Drei neue Würfe.';
      });
      return;
    }
    sc.info = `Rekord von Gruon: ${RECORD} m · Bester: ${best} m · Wurf ${tries + 1} von 3`;
  };
  const sc = openScene({
    title: 'Diskuswurf',
    label: 'Diskuswurf: Kreise ziehen, loslassen wirft',
    onWin,
    // Kreisen überall auf dem Bildschirm: gezählt wird, wie weit sich die Wischrichtung dreht
    down() {
      lastA = null;
    },
    move(x, y, dx, dy) {
      if (fly || Math.hypot(dx, dy) < 0.6) return;
      const a = Math.atan2(dy, dx);
      if (lastA !== null) {
        let d = a - lastA;
        if (d > Math.PI) d -= 2 * Math.PI;
        if (d < -Math.PI) d += 2 * Math.PI;
        if (Math.abs(d) < 1.2) {
          spin = Math.min(1.25, spin + (Math.abs(d) / (2 * Math.PI)) * 0.3);
          ang += d * 1.5;
        }
      }
      lastA = a;
    },
    up: () => throwIt(),
    key(e, down) {
      if (e.code !== 'Space') return false;
      if (!fly) keyHold = down;
      if (!down) throwIt();
      return true;
    },
    tick(dt) {
      if (keyHold && !fly) {
        spin = Math.min(1.25, spin + dt * 0.5);
        ang += dt * 12 * spin;
      }
      if (!fly && !sc.held && !keyHold) spin = Math.max(0, spin - dt * 0.2);
      if (fly) {
        fly.t += dt;
        const goal = mx(fly.m);
        fly.x = HUB[0] + (goal - HUB[0]) * Math.min(1, fly.t / 1.1);
        if (fly.t > 1.4) landed();
      }
      if (!fly && !sc.locked && !sc.held && !keyHold && spin < 0.05 && tries === 0)
        sc.msg = 'Mit dem Finger Kreise ziehen – loslassen wirft!';
      else if (sc.held && !fly) sc.msg = spin > 1.05 ? 'Zu viel Schwung!' : '';
    },
    draw(sc) {
      const { px } = sc;
      // Himmel über dem Stadion, Sandbahn mit Metermarken
      px(0, 24, 160, 38, '#1a2238');
      for (let i = 0; i < 160; i += 8) px(i, 30 + ((i * 7) % 5), 5, 2, '#2a3450');
      px(0, 62, 160, 16, '#b08a50');
      px(0, 62, 160, 1, '#d0aa68');
      for (let m = 10; m <= 80; m += 10) {
        px(mx(m), 62, 1, 4, '#7a5a30');
        sc.text(String(m), mx(m), 72, 4, '#5a4020');
      }
      // Rekordfahne und bester Wurf
      px(mx(RECORD), 46, 1, 16, '#e8e0d0');
      px(mx(RECORD) + 1, 46, 7, 5, '#c0392b');
      if (best) px(mx(best), 54, 1, 8, '#ffd77a');
      // Werfer: Kreis am Boden, Körper, Arm im Schwung
      px(HUB[0] - 8, 61, 16, 2, '#8a6a40');
      px(HUB[0] - 2, 48, 4, 13, '#e0a878');
      px(HUB[0] - 2, 52, 4, 5, '#f4ead2');
      px(HUB[0] - 2, 45, 4, 4, '#e0a878');
      px(HUB[0] - 2, 44, 4, 2, '#3a2a1a');
      const a = ang,
        r = 9;
      if (!fly) {
        for (let i = 1; i <= r; i++)
          px(HUB[0] + Math.cos(a) * i, 50 + Math.sin(a) * i * 0.45, 1, 1, '#e0a878');
        px(HUB[0] + Math.cos(a) * r - 1, 49 + Math.sin(a) * r * 0.45, 3, 2, '#d8d0b0');
      } else {
        const k = Math.min(1, fly.t / 1.1),
          y = 50 - Math.sin(k * Math.PI) * 22 + k * 11;
        px(fly.x - 1, y, 3, 2, '#d8d0b0');
        if (k >= 1) px(fly.x - 2, 62, 5, 1, '#7a5a30');
      }
      // Schwunganzeige mit goldenem Bereich
      const bx = 44,
        bw = 72;
      px(bx - 1, 21, bw + 2, 5, '#5a4a30');
      px(bx, 22, bw, 3, '#140c08');
      px(bx + (bw * (SWEET - 0.12)) / 1.25, 22, (bw * 0.24) / 1.25, 3, '#8a6a20');
      px(bx + (bw * 1.05) / 1.25, 22, bw - (bw * 1.05) / 1.25, 3, '#5a1a10');
      px(bx, 22, (bw * Math.min(spin, 1.25)) / 1.25, 3, spin > 1.05 ? '#e05a52' : '#ffd77a');
    },
  });
  reset();
}
