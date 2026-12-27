/**
 * Denkrätsel (#129) als Wischszene: zeichnet und bedient alle Arten aus `world/riddles.js`. Nichts läuft ab, nichts
 * kostet Leben. „So geht’s“ erklärt die Regel (beim ersten Mal von selbst), „Von vorn“ stellt den Anfang wieder her. Nach
 * einer Weile (`diff().tip`) hilft „Tipp“ mit einem sicheren Schritt; wer aufhört, macht später dort weiter.
 */
import { tone } from '../../audio/audio.js';
import { diff } from '../../core/settings.js';
import { KINDS } from '../../world/riddles.js';
import { RIDDLES } from '../../world/riddlebook.js';
import { el } from '../dom.js';
import { openScene } from './scene.js';

const START_MSG = 'Zwei antippen tauscht sie, dann PRÜFEN.';
/** Angefangene Rätsel dieser Sitzung: Id → { s, tips }. */
const saved = new Map();

const tick = () => tone(210, 0.07, 'sine', 0.05),
  thud = () => tone(120, 0.12, 'sine', 0.06, -30),
  nope = () => tone(140, 0.25, 'sine', 0.05, -40);
const hit = (x, y, [a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h;
const button = (sc, [x, y, w, h], tx, on = true) => {
  sc.px(x, y, w, h, on ? '#5a4420' : '#2c2838');
  sc.px(x, y, w, 1, on ? '#e8b85a' : '#4a4458');
  sc.text(tx, x + w / 2, y + h - 3, 5, on ? '#fff0c8' : '#8a8498');
};
const sameCell = (v, x, y) => {
  const a = v.from;
  v.from = null;
  return a !== null && a === v.at(x, y) ? a : null;
};

/** Je Art: `draw(q)`, Gesten `down/move/up(q, x, y)`; `q` = { r, s, sc, set(neuerZustand), ui: {} }. */
const VIEW = {
  lights: {
    at: (x, y) => {
      const c = Math.floor((x - 44) / 24),
        r = Math.floor((y - 21) / 20);
      return c >= 0 && c < 3 && r >= 0 && r < 3 ? r * 3 + c : null;
    },
    down(q, x, y) {
      this.from = this.at(x, y);
    },
    up(q, x, y) {
      const i = sameCell(this, x, y);
      if (i !== null) (thud(), q.set(KINDS.lights.act(q.r, q.s, i)));
    },
    draw({ sc, s }) {
      const from = this.from ?? null,
        near = (i) =>
          Math.abs((i % 3) - (from % 3)) + Math.abs(Math.floor(i / 3) - Math.floor(from / 3)) < 2;
      sc.px(38, 20, 84, 62, '#1c2a1a');
      sc.glow(80, 50, 60, '255,190,90', 0.08 + 0.02 * s.filter(Boolean).length);
      s.forEach((on, i) => {
        const x = 56 + (i % 3) * 24,
          y = 38 + Math.floor(i / 3) * 20;
        if (from !== null && near(i)) sc.glow(x, y - 5, 16, '255,200,110', 0.75);
        sc.px(x - 9, y - 1, 18, 3, '#0e150d');
        if (on) {
          sc.px(x - 5, y - 15, 10, 15, '#8a8478');
          sc.px(x - 4, y - 16, 8, 1, '#a8a294');
          sc.px(x + 3, y - 14, 2, 14, '#5e5a52');
          sc.px(x - 2, y - 11, 3, 1, '#e8a24a');
          sc.px(x - 1, y - 9, 1, 5, '#e8a24a');
        } else {
          sc.px(x - 8, y - 5, 16, 5, '#5e5a52');
          sc.px(x - 8, y - 5, 16, 1, '#7a766c');
        }
      });
    },
  },
  logs: {
    at: ({ r, s }, x, y) => {
      const c = Math.floor((x - 50) / 10),
        l = Math.floor((y - 21) / 10);
      const i = r.logs.findIndex(([lx, ly, n, d], k) =>
        d === 'h' ? l === ly && c >= s[k] && c < s[k] + n : c === lx && l >= s[k] && l < s[k] + n,
      );
      return i < 0 ? null : i;
    },
    down(q, x, y) {
      q.ui = { i: this.at(q, x, y), x, y };
    },
    move(q, x, y) {
      const { i } = q.ui;
      if (i === null || i === undefined) return;
      const h = q.r.logs[i][3] === 'h';
      for (;;) {
        const d = h ? x - q.ui.x : y - q.ui.y;
        if (Math.abs(d) < 6) return;
        const t = KINDS.logs.act(q.r, q.s, i, Math.sign(d));
        if (!t) return h ? (q.ui.x = x) : (q.ui.y = y);
        q.ui[h ? 'x' : 'y'] += Math.sign(d) * 10;
        tick();
        q.set(t);
        if (KINDS.logs.won(q.r, t)) return (q.ui.i = null);
      }
    },
    up(q) {
      q.ui.i = null;
    },
    draw({ r, s, sc, ui }) {
      sc.px(47, 18, 66, 66, '#3a2c1c');
      sc.px(50, 21, 60, 60, '#1a130c');
      sc.px(110, 41, 14, 10, '#1a130c');
      sc.text('▶', 119, 48, 5, '#e8b85a');
      r.logs.forEach(([lx, ly, n, d], k) => {
        const h = d === 'h',
          x = 50 + (h ? s[k] : lx) * 10,
          y = 21 + (h ? ly : s[k]) * 10,
          w = h ? n * 10 : 10,
          g = h ? 10 : n * 10,
          c = k ? (h ? ['#6a4626', '#83592f'] : ['#5c3d22', '#76502c']) : ['#d8b070', '#f0d098'];
        sc.px(x + 1, y + 1, w - 2, g - 2, ui.i === k ? c[1] : c[0]);
        if (h) {
          sc.px(x + 1, y + 2, w - 2, 1, c[1]);
          sc.px(x + 1, y + 3, 1, 4, '#2c1c0e');
        } else {
          sc.px(x + 2, y + 1, 1, g - 2, c[1]);
          sc.px(x + 3, y + 1, 4, 1, '#2c1c0e');
        }
      });
    },
  },
  rings: {
    at: ({ r }, x, y) => {
      const i = Math.floor((Math.hypot(x - 80, y - 51) - 5) / (r.link.length > 4 ? 5.2 : 6.5));
      return i >= 0 && i < r.link.length ? i : null;
    },
    /** Ring antippen wählt ihn, die großen Pfeile daneben drehen ihn (Ringe sind für einen Finger schmal). */
    down(q, x, y) {
      const i = this.at(q, x, y);
      if (i !== null) return (tick(), (q.ui.i = i));
      if (y < 24 || Math.abs(x - 80) < 38) return;
      thud();
      q.set(KINDS.rings.act(q.r, q.s, q.ui.i || 0, x < 80 ? -1 : 1));
    },
    draw({ r, s, sc, ui }) {
      const w = r.link.length > 4 ? 5.2 : 6.5,
        g = sc.g,
        X = (x) => sc.ox + x * sc.s,
        Y = (y) => sc.oy + y * sc.s,
        data = r.look === 'data',
        col = data
          ? ['#16304a', '#1e4262', '#7fe0ff', '#3a7aa8']
          : ['#6a4a26', '#83602f', '#ffe08a', '#c8964a'];
      sc.glow(80, 51, 46, data ? '80,190,255' : '255,200,110', 0.12);
      for (let i = r.link.length - 1; i >= 0; i--) {
        const rad = 5 + (i + 0.5) * w;
        g.lineWidth = (w - 0.8) * sc.s;
        g.strokeStyle = (ui.i || 0) === i ? col[3] : col[i % 2];
        g.beginPath();
        g.arc(X(80), Y(51), rad * sc.s, 0, 7);
        g.stroke();
        for (let k = 0; k < r.n; k++) {
          const a = ((s[i] + k) / r.n) * 2 * Math.PI - Math.PI / 2,
            on = !k,
            z = on ? 3 : 1;
          sc.px(
            80 + Math.cos(a) * rad - z / 2,
            51 + Math.sin(a) * rad - z / 2,
            z,
            z,
            on ? (s[i] ? '#e05a42' : col[2]) : 'rgba(0,0,0,.4)',
          );
        }
      }
      sc.text('▼', 80, 21.5, 4, '#fff0c8');
      for (const [x, t] of [
        [26, '↺'],
        [134, '↻'],
      ]) {
        sc.px(x - 12, 40, 24, 24, '#e8b85a');
        sc.px(x - 11, 41, 22, 22, '#3a2c16');
        sc.text(t, x, 57, 14, '#ffe08a');
      }
      // was dieser Ring mitzieht, für eine Drehung nach rechts
      const me = ui.i || 0;
      sc.text(`Ring ${me + 1} zieht`, 134, 70, 4, '#d8ccb0');
      r.link[me].forEach((d, k) => {
        if (k === me || !d) return;
        const how = d < 0 ? 'zurück' : d > 1 ? 'doppelt' : 'mit';
        sc.text(`Ring ${k + 1} ${how}`, 134, 76, 4, '#ffe08a');
      });
      for (let i = 0; i < r.link.length; i++)
        sc.text(String(i + 1), 80 + 5 + (i + 0.5) * w, 53, 3, '#fff0c8');
    },
  },
  pour: {
    at: (x, y) =>
      y > 18 && y < 84 && x > 22 && x < 138 ? Math.min(2, Math.floor((x - 22) / 39)) : null,
    down(q, x, y) {
      this.from = this.at(x, y);
      this.drag = this.from;
    },
    up(q, x, y) {
      const a = this.from,
        b = this.at(x, y);
      this.from = null;
      if (a === null || b === null) return;
      const go = (f, t) => {
        q.ui.sel = null;
        const n = KINDS.pour.act(q.r, q.s, f, t);
        if (!n) return nope();
        tone(260, 0.3, 'sine', 0.04, -90);
        q.set(n);
      };
      if (a !== b) return go(a, b);
      if (q.ui.sel === null || q.ui.sel === undefined) q.s[a] ? (tick(), (q.ui.sel = a)) : nope();
      else if (q.ui.sel === a) q.ui.sel = null;
      else go(q.ui.sel, a);
    },
    draw({ r, s, sc, ui }) {
      sc.px(20, 79, 120, 3, '#2a4a5a');
      r.caps.forEach((c, i) => {
        const x = 30 + i * 39,
          h = c * 5,
          y = 78 - h;
        if (ui.sel === i) sc.glow(x + 11, 60, 26, '255,215,122', 0.4);
        sc.px(x - 2, y - 2, 26, h + 3, '#c8a888');
        sc.px(x, y - 2, 22, h + 1, '#1a2a38');
        sc.px(x, 78 - s[i] * 5, 22, s[i] * 5, s[i] === r.goal ? '#7fe0c0' : '#3a8ab8');
        if (s[i]) sc.px(x, 78 - s[i] * 5, 22, 1, '#a8e0f0');
        for (let k = 1; k < c; k++) sc.px(x, 78 - k * 5, 3, 0.5, 'rgba(255,255,255,.35)');
        sc.text(`${s[i]} / ${c}`, x + 11, y - 5, 5, '#f4ead2');
      });
    },
  },
  torn: {
    at: (x, y) => {
      const c = Math.floor((x - 50) / 20.5),
        r = Math.floor((y - 21) / 20.5);
      return c >= 0 && c < 3 && r >= 0 && r < 3 ? r * 3 + c : null;
    },
    down(q, x, y) {
      q.ui = { ...q.ui, i: this.at(x, y), x, y };
    },
    move(q, x, y) {
      q.ui.x = x;
      q.ui.y = y;
    },
    up(q, x, y) {
      const a = q.ui.i,
        b = this.at(x, y);
      q.ui.i = null;
      if (a === null || a === undefined || b === null) return;
      tone(320, 0.06, 'sine', 0.04);
      q.set(KINDS.torn.act(q.r, q.s, a, b));
    },
    /** Das heile Blatt, einmal je Bildgröße gezeichnet. */
    page(q) {
      const { sc, ui } = q;
      if (ui.page?.width === 60 * sc.s) return ui.page;
      const c = document.createElement('canvas');
      c.width = c.height = 60 * sc.s;
      const g = c.getContext('2d'),
        px = (x, y, w, h, f) => {
          g.fillStyle = f;
          g.fillRect(x * sc.s, y * sc.s, w * sc.s, h * sc.s);
        },
        tx = (t, y, z) => {
          g.fillStyle = '#2a2018';
          g.textAlign = 'center';
          g.font = `700 ${z * sc.s}px "Pixelify Sans",sans-serif`;
          g.fillText(t, 30 * sc.s, y * sc.s);
        };
      px(0, 0, 60, 60, '#d8c8a0');
      px(1, 1, 58, 58, '#e4d6b2');
      tx('EXTRABLATT', 9, 9);
      px(3, 11, 54, 1, '#2a2018');
      tx('KESSELUNGLÜCK', 19, 7);
      // geborstener Kessel mit Rauch
      px(8, 23, 44, 20, '#b8a880');
      px(18, 31, 24, 10, '#3a3028');
      px(20, 29, 20, 2, '#3a3028');
      px(29, 28, 4, 9, '#b8a880');
      px(33, 25, 6, 5, '#7a6c54');
      px(38, 23, 9, 4, '#8a7c62');
      px(11, 38, 4, 3, '#5a4c3a');
      tx('VIERZIG TOTE', 51, 8);
      px(4, 54, 24, 1, '#7a6c54');
      px(32, 54, 24, 1, '#7a6c54');
      px(4, 57, 18, 1, '#7a6c54');
      px(32, 57, 20, 1, '#7a6c54');
      return (ui.page = c);
    },
    draw(q) {
      const { s, sc, ui } = q,
        page = this.page(q),
        g = sc.g,
        z = 20 * sc.s;
      sc.px(46, 18, 69, 67, '#3a2a1c');
      const piece = (k, x, y) => {
        g.save();
        g.translate(sc.ox + x * sc.s, sc.oy + y * sc.s);
        g.rotate((s.rot[k] * Math.PI) / 2);
        const p = s.at[k];
        g.drawImage(page, (p % 3) * z, Math.floor(p / 3) * z, z, z, -z / 2, -z / 2, z, z);
        g.restore();
      };
      for (let k = 0; k < 9; k++)
        if (ui.i !== k) piece(k, 60 + (k % 3) * 20.5, 31 + Math.floor(k / 3) * 20.5);
      if (ui.i !== null && ui.i !== undefined) piece(ui.i, ui.x, ui.y);
    },
  },
  order: {
    btn: [62, 73, 36, 10],
    at: (x, y) => (y > 50 && y < 71 && x > 5 && x < 155 ? Math.floor((x - 5) / 30) : null),
    down(q, x, y) {
      this.from = this.at(x, y);
    },
    up(q, x, y) {
      const a = this.from,
        b = this.at(x, y),
        { ui } = q;
      this.from = null;
      if (hit(x, y, this.btn)) return q.check();
      if (a === null || b === null) return;
      const go = (i, j) => {
        ui.sel = null;
        tick();
        q.keep(KINDS.order.act(q.r, q.s, i, j));
      };
      if (a !== b) return go(a, b);
      if (ui.sel === null || ui.sel === undefined) (tick(), (ui.sel = a));
      else if (ui.sel === a) ui.sel = null;
      else go(ui.sel, a);
    },
    draw({ r, s, sc, ui }) {
      r.clues.forEach(([t], i) => sc.text(t, 80, 24.5 + i * 5.5, 4, '#d8ccb0'));
      s.forEach((k, i) => {
        const x = 6 + i * 30,
          on = ui.sel === i,
          [a, b] = r.items[k].split('|');
        sc.px(x, 53, 28, 16, on ? '#e8b85a' : '#7a5c34');
        sc.px(x + 1, 54, 26, 14, on ? '#5a4420' : '#2e2216');
        sc.text(a, x + 14, 60, 4, '#fff0c8');
        sc.text(b, x + 14, 65.5, 4, '#c8b48a');
      });
      sc.text(r.ends[0], 20, 77, 4, '#8a8498');
      sc.text(r.ends[1], 140, 77, 4, '#8a8498');
      button(sc, this.btn, 'PRÜFEN');
    },
  },
  word: {
    x: (i) => 20 + i * 17,
    down(q, x, y) {
      q.ui.d = [x, y];
    },
    up(q, x, y) {
      const i = q.r.wheels.findIndex((_, k) => x >= this.x(k) - 1 && x < this.x(k) + 16);
      if (i < 0 || y < 22 || y > 82 || !q.ui.d) return;
      const dy = y - q.ui.d[1],
        d = Math.abs(dy) > 6 ? (dy < 0 ? 1 : -1) : y < 51 ? -1 : 1;
      tick();
      q.set(KINDS.word.act(q.r, q.s, i, d));
    },
    /** Morse: Punkt 1, Strich 3, Pause im Zeichen 1, zwischen Zeichen 4, am Ende 9 Takte. */
    beat(q) {
      if (q.ui.code) return q.ui.code;
      const out = [];
      for (const ch of q.r.word) {
        for (const m of q.r.morse[ch]) out.push(...(m === '−' ? [2, 1, 1] : [3]), 0);
        out.push(0, 0, 0);
      }
      return (q.ui.code = [...out, 0, 0, 0, 0, 0]);
    },
    draw(q) {
      const { r, s, sc, ui } = q;
      sc.px(16, 27, 74, 48, '#2a2420');
      r.wheels.forEach((w, i) => {
        const x = this.x(i),
          n = w.length;
        sc.text('▲', x + 7, 26, 5, '#8a8498');
        sc.px(x, 31, 14, 40, '#15100c');
        sc.px(x, 44, 14, 14, '#4a3a22');
        sc.text(w[(s[i] + n - 1) % n], x + 7, 41, 6, '#7a6c54');
        sc.text(w[s[i]], x + 7, 55, 11, '#ffe08a');
        sc.text(w[(s[i] + 1) % n], x + 7, 67, 6, '#7a6c54');
        sc.text('▼', x + 7, 80, 5, '#8a8498');
      });
      if (r.note)
        r.note.forEach((t, i) =>
          i
            ? sc.text(t, 97, 42 + i * 6, 4, '#d8ccb0', 'left')
            : sc.text(t, 97, 38, 8, '#e8a24a', 'left'),
        );
      if (r.morse) {
        const code = this.beat(q),
          k = Math.floor(sc.t / 0.24) % code.length,
          v = code[k];
        if (k !== ui.k) {
          ui.k = k;
          if (v > 1) tone(330, v === 2 ? 0.66 : 0.2, 'sine', 0.035);
        }
        if (v) sc.glow(124, 34, 20, '255,220,130', 0.7);
        sc.px(119, 29, 10, 10, v ? '#fff0b0' : '#3a3428');
        sc.px(121, 39, 6, 3, '#6a5a3a');
        Object.entries(r.morse).forEach(([c, m], i) => {
          const x = 98 + (i % 2) * 28,
            y = 52 + Math.floor(i / 2) * 7.5;
          sc.text(c, x, y, 5, '#ffe08a', 'left');
          let mx = x + 7;
          for (const z of m) {
            const w = z === '−' ? 5 : 1.6;
            sc.px(mx, y - 3, w, 2, '#f4ead2');
            mx += w + 2;
          }
        });
      }
    },
  },
  scale: {
    btn: [116, 70, 38, 11],
    at: (x, y) => (y > 64 && y < 84 && x > 4 && x < 112 ? Math.floor((x - 4) / 12) : null),
    down(q, x, y) {
      this.from = this.at(x, y);
    },
    up(q, x, y) {
      const { r, s, ui, sc } = q,
        i = sameCell(this, x, y),
        last = s.hist.length >= r.tries;
      if (i !== null && i < 9) {
        tick();
        if (last) return (ui.sel = i);
        return q.keep(KINDS.scale.place(s, i));
      }
      if (!hit(x, y, this.btn)) return;
      if (last) {
        if (ui.sel === null || ui.sel === undefined) return nope();
        const t = KINDS.scale.take(s, ui.sel);
        const n = ui.sel + 1;
        ui.sel = null;
        if (t) return q.set(t);
        q.keep(KINDS.scale.init(r));
        return sc.lose(
          'Feucht!',
          () => (sc.msg = `${n} war nicht sicher. Neuer Versuch, andere Bündel.`),
        );
      }
      const t = KINDS.scale.act(r, s);
      if (!t) {
        sc.msg = 'Auf beide Seiten gleich viele legen.';
        return nope();
      }
      thud();
      ui.tilt = t.hist.at(-1).out;
      const left = r.tries - t.hist.length;
      sc.msg = left
        ? `Noch ${left}-mal wiegen.`
        : 'Jetzt das trockene Bündel antippen, dann NEHMEN.';
      q.keep(t);
    },
    draw({ r, s, sc, ui }) {
      const last = s.hist.length >= r.tries,
        on = (n) => s.side.flatMap((v, i) => (v === n ? [i] : [])),
        lean = s.side.some(Boolean) ? 0 : ui.tilt || 0,
        dy = lean === 1 ? -3 : lean === 2 ? 3 : 0;
      sc.px(56, 26, 3, 34, '#6a4a26');
      sc.px(46, 59, 23, 3, '#4a3420');
      for (let i = -26; i <= 26; i++) sc.px(57 + i, 28 - (i / 26) * dy, 1, 2, '#8a6234');
      const bundle = (i, x, y, hi) => {
        sc.px(x, y + 2, 9, 7, hi ? '#f0d070' : '#b89a4a');
        sc.px(x + 3, y, 3, 2, '#d8bc68');
        sc.px(x, y + 5, 9, 1, '#5a3a1c');
        sc.text(String(i + 1), x + 4.5, y + 15, 5, '#f4ead2');
      };
      for (const [n, cx, off] of [
        [1, 31, dy],
        [2, 83, -dy],
      ]) {
        sc.px(cx, 29 + off, 1, 22, '#8a8478');
        sc.px(cx - 20, 51 + off, 41, 2, '#8a6234');
        on(n).forEach((i, k) => {
          const x = cx - 18 + (k % 4) * 9.5,
            y = 43 + off - Math.floor(k / 4) * 8;
          sc.px(x, y, 8, 8, '#b89a4a');
          sc.text(String(i + 1), x + 4, y + 6, 5, '#2a1a0a');
        });
      }
      for (let i = 0; i < 9; i++)
        if (last || !s.side[i]) bundle(i, 5 + i * 12, 66, ui.sel === i);
        else sc.text(String(i + 1), 9.5 + i * 12, 81, 5, '#6a6478');
      s.hist.forEach((h, k) => {
        const f = (l) => l.map((i) => i + 1).join(' ');
        sc.text(f(h.l), 134, 28 + k * 21, 4, '#ffe08a');
        sc.text(
          ['gleich schwer wie', 'leichter als', 'schwerer als'][h.out],
          134,
          33.5 + k * 21,
          4,
          '#c8b48a',
        );
        sc.text(f(h.r), 134, 39 + k * 21, 4, '#ffe08a');
      });
      button(sc, this.btn, last ? 'NEHMEN' : 'WIEGEN', !last || ui.sel >= 0);
    },
  },
  lies: {
    btn: [62, 73, 36, 10],
    at: (x, y) =>
      y > 24 && y < 71 && x > 6 && x < 154 ? Math.min(2, Math.floor((x - 6) / 50)) : null,
    down(q, x, y) {
      this.from = this.at(x, y);
    },
    up(q, x, y) {
      const i = sameCell(this, x, y),
        { ui, sc, r, s } = q;
      if (i !== null) return (tick(), (ui.sel = i));
      if (!hit(x, y, this.btn)) return;
      if (ui.sel === null || ui.sel === undefined) return nope();
      const t = KINDS.lies.act(r, s, ui.sel);
      ui.sel = null;
      if (t.round > s.round) {
        sc.msg = t.round < 3 ? 'Richtig. Ein Siegel weniger.' : '';
        thud();
        return q.set(t);
      }
      q.keep(t);
      sc.lose('Leer!', () => (sc.msg = 'Kleon mischt neu. Von vorn.'));
    },
    draw({ r, s, sc, ui }) {
      const cur = r.rounds[s.ids[Math.min(2, s.round)]],
        [truth, ...c] = cur;
      sc.info = `Siegel ${Math.min(3, s.round + 1)} von 3 · Genau ${truth === 1 ? 'EINE Inschrift ist' : 'ZWEI Inschriften sind'} wahr.`;
      c.forEach(([t], i) => {
        const x = 8 + i * 49.5,
          col = [
            ['#8a5a2a', '#c88a42'],
            ['#8a4a34', '#b86a4a'],
            ['#4a3420', '#6a4c2c'],
          ][i];
        if (ui.sel === i) sc.glow(x + 22, 48, 34, '255,215,122', 0.45);
        sc.px(x + 6, 36, 33, 20, col[0]);
        sc.px(x + 4, 30, 37, 7, col[1]);
        sc.px(x + 20, 36, 5, 5, '#ffe08a');
        sc.text(['BRONZE', 'TON', 'HOLZ'][i], x + 22, 51, 5, '#fff0c8');
        sc.text(t, x + 22, 65, 4, '#f4ead2');
      });
      button(sc, this.btn, 'ÖFFNEN', ui.sel >= 0);
    },
  },
};

/**
 * Öffnet ein Rätsel aus dem Rätselbuch. `onWin(tips)` bekommt die Zahl der benutzten Tipps.
 * @param {string} id @param {(tips:number)=>void} onWin @param {{tipAfter?:number}} [opt]
 */
export function riddleGame(id, onWin, opt = {}) {
  const r = RIDDLES[id],
    K = KINDS[r.kind],
    V = VIEW[r.kind],
    old = saved.get(id);
  const fresh = JSON.stringify(K.init(r));
  const q = { r, s: old?.s || K.init(r), ui: {}, tips: old?.tips || 0 };
  const [slow, next] = diff().tip,
    first = Math.min(slow, r.tipAt ?? slow);
  let wait = opt.tipAfter ?? (old?.tips ? next : first);
  const tipBtn = el('button', { id: 'drillTip' }, 'Tipp'),
    newBtn = el('button', { id: 'drillNew' }, 'Von vorn'),
    ruleBtn = el('button', { id: 'drillRule' }, 'So geht’s'),
    card = el(
      'div',
      { id: 'ruleCard', class: 'hide' },
      el('b', {}, 'So geht’s'),
      ...r.rule.map((t) => el('p', {}, t)),
      el('i', {}, 'Tippen zum Schließen'),
    );
  const extra = [tipBtn, newBtn, ruleBtn, card];
  /** Zustand merken, ohne zu prüfen (Reihenfolge, Waage). */
  q.keep = (s) => {
    q.s = s;
    saved.set(id, { s, tips: q.tips });
  };
  q.set = (s) => {
    q.keep(s);
    if (!K.won(r, s)) return;
    tipBtn.disabled = true;
    sc.win('Gelöst!');
  };
  q.check = () => {
    const n = K.wrong(r, q.s);
    if (!n) return q.set(q.s);
    nope();
    sc.msg = n === 1 ? 'Ein Hinweis passt noch nicht.' : `${n} Hinweise passen noch nicht.`;
  };
  const sc = openScene({
    title: r.title,
    label: 'Rätsel: ' + r.title,
    onWin: () => {
      saved.delete(id);
      onWin?.(q.tips);
    },
    down: (x, y) => V.down?.(q, x, y),
    move: (x, y) => V.move?.(q, x, y),
    up: (x, y) => V.up?.(q, x, y),
    tick(dt) {
      wait = Math.max(0, wait - dt);
      const tx = wait > 0 ? `Tipp in ${Math.ceil(wait)}` : 'Tipp';
      if (tipBtn.textContent !== tx) tipBtn.textContent = tx;
      tipBtn.disabled = wait > 0 || sc.locked;
      newBtn.disabled = sc.locked || JSON.stringify(q.s) === fresh;
    },
    draw: () => V.draw(q),
    onEnd: () => extra.forEach((b) => b.remove()),
  });
  q.sc = sc;
  sc.info = r.info || '';
  sc.msg = r.msg || START_MSG;
  tipBtn.addEventListener('click', () => {
    if (wait > 0 || sc.locked) return;
    const t = K.tip(r, q.s);
    if (!t) return;
    q.tips++;
    wait = opt.tipAfter ?? next;
    q.ui.sel = null;
    tone(392, 0.25, 'sine', 0.04);
    q.set(t);
  });
  newBtn.addEventListener('click', () => {
    if (sc.locked) return;
    q.ui = {};
    q.keep(K.init(r));
    sc.msg = r.msg || START_MSG;
    thud();
  });
  const show = (on) => card.classList.toggle('hide', !on);
  ruleBtn.addEventListener('click', () => show(card.classList.contains('hide')));
  card.addEventListener('click', () => show(false));
  document.body.append(...extra);
  // Die Regel steht einmal von selbst da, danach auf Wunsch
  if (!old && !opt.quiet) show(true);
}
