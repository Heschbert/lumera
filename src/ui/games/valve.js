/**
 * Druckventil (Industrie, #58): Kessel mit großem Manometer und Pumpenhebel. Nach unten wischen
 * drückt den Hebel und pumpt Dampf; die Nadel fällt ständig, der Kessel zischt und springt.
 * Lange genug im grünen Bereich: die Lok fährt an. Über 95 % pfeift das Sicherheitsventil,
 * nach 25 s ist der Kessel kalt – dann von vorn. Tastatur: Pfeil runter oder Leertaste pumpt.
 */
import { tone } from '../../audio/audio.js';
import { openScene } from './scene.js';

const LO = 45,
  HI = 70,
  BURST = 95,
  NEED = 8,
  LIMIT = 25,
  G = [62, 50]; // Mitte des Manometers

export function valveGame(onWin) {
  let p = 20,
    ok = 0,
    t = 0,
    gust = 2,
    lever = 0,
    steam = [],
    wheel = 0,
    go = 0;
  const reset = () => {
    p = 20;
    ok = 0;
    t = 0;
    gust = 2;
    sc.msg = 'Am Hebel nach unten wischen pumpt Dampf. Grün halten!';
  };
  const pump = (amt) => {
    if (sc.locked || go) return;
    p += amt;
    tone(180 + p * 4, 0.06, 'square', 0.03);
  };
  const puff = (n, x = 40, y = 30) => {
    for (let i = 0; i < n; i++)
      steam.push({ x: x + Math.random() * 6, y, t: 0, v: 8 + Math.random() * 10 });
  };
  const sc = openScene({
    title: 'Druckventil',
    label: 'Druckventil: nach unten wischen pumpt Dampf',
    onWin,
    move(x, y, dx, dy) {
      // Hebel folgt dem Finger; nur der Weg nach unten pumpt
      lever = Math.max(0, Math.min(1, lever + dy / 22));
      if (dy > 0) pump(dy * 0.55);
    },
    up() {
      lever = 0;
    },
    key(e, down) {
      if (e.code !== 'ArrowDown' && e.code !== 'Space') return false;
      if (down) {
        pump(9);
        lever = 1;
      } else lever = 0;
      return true;
    },
    tick(dt) {
      steam = steam.filter((s) => (s.t += dt) < 1.6);
      for (const s of steam) s.y -= s.v * dt;
      if (go) {
        go += dt;
        wheel += dt * 8;
        if (go > 0.2 && Math.random() < dt * 10) puff(1, 128, 30);
        return;
      }
      if (sc.locked) return;
      if (!sc.held) lever = Math.max(0, lever - dt * 3);
      t += dt;
      p = Math.max(0, p - 14 * dt);
      if ((gust -= dt) <= 0) {
        const up = Math.random() < 0.5;
        p = Math.max(0, p + (up ? 9 : -12));
        sc.msg = up ? 'Pfffft! Der Druck springt nach oben!' : 'Zisch! Ein Leck – der Druck fällt!';
        if (!up) puff(4, 26, 52);
        gust = 1.6 + Math.random() * 1.6;
      }
      if (p >= LO && p <= HI) ok += dt;
      sc.info = `Zeit ${Math.max(0, LIMIT - t).toFixed(0)} s`;
      if (p >= BURST) {
        puff(14);
        sc.shake = 0.6;
        tone(1400, 0.5, 'sawtooth', 0.04);
        sc.msg = 'Überdruck! Das Sicherheitsventil lässt alles ab.';
        return sc.lose('Überdruck!', reset);
      }
      if (ok >= NEED) {
        go = 0.001;
        sc.msg = 'Tschuff, tschuff! Die Lok fährt an!';
        return sc.win('Tschuff!', 2);
      }
      if (t >= LIMIT) {
        sc.msg = 'Zu langsam – der Kessel ist wieder kalt.';
        return sc.lose('Kalt!', reset);
      }
    },
    draw(sc) {
      const { px } = sc;
      // Kessel
      px(14, 34, 72, 36, '#3a3a44');
      px(14, 34, 72, 2, '#5a5a66');
      for (let x = 20; x < 86; x += 10) px(x, 36, 1, 34, '#2a2a32');
      px(10, 70, 80, 3, '#2a1a10');
      px(36, 26, 8, 8, '#4a4a54'); // Sicherheitsventil
      // Manometer
      sc.glow(G[0], G[1], 16, '255,220,150', 0.08);
      for (let a = 0; a < 64; a++) {
        const w = (a / 64) * Math.PI * 2;
        px(G[0] + Math.cos(w) * 13, G[1] + Math.sin(w) * 13, 1, 1, '#c0a060');
      }
      for (let r = 0; r < 12; r++)
        px(G[0] - Math.sqrt(144 - r * r), G[1] - r, Math.sqrt(144 - r * r) * 2, 1, '#e8e0c8');
      for (let r = 0; r < 12; r++)
        px(G[0] - Math.sqrt(144 - r * r), G[1] + r, Math.sqrt(144 - r * r) * 2, 1, '#e8e0c8');
      // Skala von 135° bis 405°: grün und rot markiert
      const ang = (v) => ((135 + (v / 100) * 270) * Math.PI) / 180;
      for (let v = 0; v <= 100; v += 2) {
        const w = ang(v),
          c = v >= LO && v <= HI ? '#2f8a4e' : v >= BURST ? '#c0392b' : '#8a8070';
        px(G[0] + Math.cos(w) * 10, G[1] + Math.sin(w) * 10, 2, 2, c);
      }
      const w = ang(Math.min(100, p));
      for (let i = 0; i < 9; i++)
        px(G[0] + Math.cos(w) * i, G[1] + Math.sin(w) * i, 1, 1, '#1a1a22');
      px(G[0] - 1, G[1] - 1, 3, 3, '#1a1a22');
      // Fortschritt bis zur Abfahrt
      px(40, 76, 52, 3, '#140c08');
      px(40, 76, (52 * Math.min(ok, NEED)) / NEED, 3, '#5fcf86');
      sc.text('Abfahrt', 37, 79, 4, '#a8d8b0', 'right');
      // Pumpe mit Hebel
      px(96, 40, 8, 32, '#5a4a3a');
      const ly = 26 + lever * 20;
      px(92, ly, 28, 4, '#8a6a40');
      px(116, ly - 2, 6, 8, '#c08a4a');
      px(99, ly + 4, 2, 40 - ly + 26, '#3a3a44');
      // Lok-Räder drehen bei Abfahrt
      for (const x of [128, 142]) {
        for (let a = 0; a < 16; a++) {
          const r = (a / 16) * Math.PI * 2;
          px(x + Math.cos(r) * 5, 66 + Math.sin(r) * 5, 1, 1, '#8a6a40');
        }
        px(x + Math.cos(wheel) * 4, 66 + Math.sin(wheel) * 4, 1, 1, '#ffd77a');
      }
      px(124, 50, 24, 10, '#2a2a32');
      px(126, 40, 5, 10, '#2a2a32');
      for (const s of steam) {
        const a = Math.max(0, 0.6 - s.t / 2.6);
        px(s.x - 1, s.y - 1, 2 + s.t * 3, 2 + s.t * 3, `rgba(230,230,240,${a})`);
      }
    },
  });
  reset();
}
