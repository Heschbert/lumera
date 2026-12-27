/**
 * Kulissen der acht Endgegner in Lumera (#147): Der Raum erzählt, wer hier haust. Gleiche Regeln und Maße wie in `lairs.js`
 * (240 × 176 je Raum, Wände 16): Hohes steht an der Nordwand, am Boden liegt alles flach; Fackeln und Säulen bleiben frei.
 * `paint(g, r)` einmal vorgezeichnet, `live(st, light)` je Bild; `st.after`: Der Endgegner ist besiegt.
 */
import { game } from '../core/state.js';
import { box, glow, line, oval, poly, ring } from './ink.js';
import { cx } from './view.js';

const W = 240,
  MID = 120;

/** Nische in der Nordwand mit Schlagschatten. */
const niche = (g, c, x, w, h = 32) => {
  box(g, 'rgba(0,0,0,.3)', x - 2, 0, w + 4, h + 2);
  box(g, c, x, 0, w, h);
};
const rubble = (g, r, c, hi, x, y, n, sx, sy) => {
  for (let k = 0; k < n; k++) {
    const u = x + (r() - 0.5) * sx,
      v = y + (r() - 0.5) * sy,
      a = 1.4 + r() * 3;
    oval(g, 'rgba(0,0,0,.28)', u, v + a * 0.6, a * 1.15, a * 0.7);
    oval(g, c, u, v, a, a * 0.78);
    oval(g, hi, u - a * 0.3, v - a * 0.3, a * 0.45, a * 0.3);
  }
};
/** Schwebende Teilchen: steigen (`up` > 0) oder fallen, treiben seitlich. */
const motes = (c, n, up, x0, x1, y0, y1, size = 1.4) => {
  for (let k = 0; k < n; k++) {
    const p = (game.tm * Math.abs(up) + k * 0.618) % 1,
      y = up > 0 ? y1 - p * (y1 - y0) : y0 + p * (y1 - y0),
      x = x0 + ((k * 47.3) % (x1 - x0)) + Math.sin(game.tm + k * 2) * 4;
    cx.globalAlpha = Math.sin(p * Math.PI) * 0.7;
    box(cx, c, x, y, size, size);
  }
  cx.globalAlpha = 1;
};

export const LUMERA_LAIRS = {
  // ---------- Moostempel: die Mauer, aus der der Golem gebrochen ist ----------
  moss: {
    paint(g, r) {
      // Loch in seiner Gestalt, daneben zwei Wächter, die nie erwacht sind
      niche(g, '#16221a', 98, 44, 30);
      oval(g, '#0b120d', MID, 9, 8, 7);
      box(g, '#0b120d', 105, 13, 30, 17);
      for (const s of [-1, 1]) oval(g, '#0b120d', MID + s * 16, 20, 5, 8);
      for (const x of [74, 166]) {
        box(g, 'rgba(0,0,0,.3)', x - 13, 28, 27, 6);
        box(g, '#46544a', x - 11, 12, 22, 18);
        box(g, '#5a6a5c', x - 9, 13, 18, 6);
        box(g, '#4e5c50', x - 7, 1, 14, 12);
        box(g, '#657665', x - 7, 1, 14, 3);
        box(g, '#1c261e', x - 4.6, 6, 3, 1.6);
        box(g, '#1c261e', x + 1.6, 6, 3, 1.6);
        for (const s of [-1, 1]) box(g, '#46544a', x + s * 13 - 3, 15, 6, 14);
        for (let k = 0; k < 9; k++)
          oval(
            g,
            k % 2 ? '#4f8a3e' : '#6fae50',
            x - 11 + r() * 22,
            1 + r() * 26,
            2 + r() * 2.4,
            1.5,
          );
      }
      rubble(g, r, '#54645a', '#7c8e7e', MID, 38, 16, 58, 12);
      // Schleifspur seiner Füße bis in die Raummitte
      for (let k = 0; k < 6; k++)
        for (const s of [-1, 1]) oval(g, 'rgba(8,24,12,.2)', MID + s * 9, 52 + k * 12, 5, 4);
      // Wurzeln und Moos aus den Ecken
      for (const s of [-1, 1])
        for (let k = 0; k < 5; k++) {
          const x = s < 0 ? 17 : W - 17,
            y = 60 + k * 17;
          line(
            g,
            '#4a3c28',
            1.8,
            [x, y],
            [x + s * -9, y + 4],
            [x + s * -(15 + r() * 9), y + r() * 9],
          );
          oval(g, 'rgba(110,170,80,.4)', x + s * -6, y + 5, 6, 3);
        }
      // Kreis aus Zeichen im Boden, halb überwachsen
      ring(g, 'rgba(12,30,16,.35)', 1.6, MID, 96, 44, 32);
      ring(g, 'rgba(12,30,16,.25)', 1, MID, 96, 37, 26);
      for (let k = 0; k < 10; k++) {
        const a = k * 0.628;
        box(
          g,
          'rgba(150,200,120,.28)',
          MID - 1.5 + Math.cos(a) * 40.5,
          94.5 + Math.sin(a) * 29,
          3,
          3,
        );
      }
    },
    live(st, light) {
      const p = 0.5 + 0.5 * Math.sin(game.tm * 1.6);
      if (st.after) {
        // Das Moos kehrt zurück: Blüten auf dem Kreis
        for (let k = 0; k < 10; k++) {
          const a = k * 0.628,
            q = Math.min(1, Math.max(0, st.since('b') * 0.6 - k * 0.12));
          oval(cx, '#7cc25a', MID + Math.cos(a) * 40.5, 96 + Math.sin(a) * 29, 3.4 * q, 2.2 * q);
          oval(cx, '#ffe9a0', MID + Math.cos(a) * 40.5, 95 + Math.sin(a) * 29, 1.3 * q);
        }
        return;
      }
      for (const x of [74, 166]) {
        cx.globalAlpha = 0.25 + p * 0.45;
        box(cx, '#ffcf5a', x - 4.4, 6.2, 2.4, 1.2);
        box(cx, '#ffcf5a', x + 1.8, 6.2, 2.4, 1.2);
      }
      cx.globalAlpha = 1;
      light(MID, 14, 26);
      motes('#c4c2cc', 8, 0.1, 96, 146, 26, 60);
    },
  },

  // ---------- Dünengewölbe: das Gerippe und die Gänge des Sandwurms ----------
  dune: {
    paint(g, r) {
      // Rippenbogen eines noch größeren Wurms an der Nordwand
      for (let k = 0; k < 9; k++) {
        const x = 52 + k * 17,
          h = 25 - Math.abs(k - 4) * 2.4;
        line(g, 'rgba(0,0,0,.28)', 3, [x + 2, 33], [x + 5, 33 - h * 0.6], [x + 2, 33 - h]);
        line(g, '#cdbd92', 2.8, [x, 32], [x + 4, 32 - h * 0.6], [x, 32 - h]);
        line(g, '#efe4c0', 0.9, [x - 0.4, 31], [x + 3.2, 32 - h * 0.6], [x - 0.4, 33 - h]);
      }
      line(g, '#b8a678', 3.4, [44, 13], [84, 7], [MID, 5], [158, 7], [196, 13]);
      // Verwehungen in den Ecken
      for (const [x, y, a] of [
        [30, 26, 24],
        [212, 28, 22],
        [28, 152, 26],
        [212, 150, 28],
      ]) {
        oval(g, 'rgba(120,80,40,.3)', x, y + 3, a, 9);
        oval(g, '#d8b06c', x, y, a, 8);
        oval(g, '#ecca88', x - 4, y - 2, a * 0.7, 4.6);
      }
      // eingesunkene Gänge
      for (const [x, y] of [
        [62, 64],
        [184, 74],
        [92, 134],
      ]) {
        oval(g, 'rgba(236,202,136,.55)', x, y, 17, 10);
        ring(g, 'rgba(110,72,34,.45)', 1.4, x, y, 13, 7.4);
        ring(g, 'rgba(110,72,34,.4)', 1.2, x, y, 8.4, 4.6);
        oval(g, 'rgba(110,72,34,.3)', x, y + 0.6, 4, 2);
      }
      for (let k = 0; k < 16; k++) {
        const y = 48 + r() * 100,
          x = 26 + r() * 170;
        line(g, 'rgba(255,232,180,.2)', 1, [x, y], [x + 9, y - 2], [x + 20, y]);
      }
    },
    live(st) {
      // Sand rieselt aus der Decke; solange der Wurm lebt, bebt er
      for (const x of [78, 160]) {
        const s = st.after ? 0 : Math.sin(game.tm * 23) * 0.5;
        cx.globalAlpha = st.after ? 0.25 : 0.6;
        box(cx, '#f0d498', x + s, 0, 1.4, 34);
        oval(cx, '#e4c282', x, 35, 6, 2.2);
      }
      cx.globalAlpha = 1;
      motes('#f4dca8', 7, -0.16, 40, 200, 10, 60, 1.2);
    },
  },

  // ---------- Gezeitenschrein: der Schoß der Hydra ----------
  tide: {
    paint(g, r) {
      niche(g, '#0c2a3c', 84, 72, 30);
      // Riesenmuschel als Schrein
      oval(g, 'rgba(0,0,0,.3)', MID, 33, 33, 6);
      for (let k = -4; k < 5; k++) {
        const a = k * 0.33;
        poly(
          g,
          k % 2 ? '#c89aa8' : '#e2bcc4',
          [MID, 32],
          [MID + Math.sin(a - 0.17) * 29, 32 - Math.cos(a - 0.17) * 27],
          [MID + Math.sin(a + 0.17) * 29, 32 - Math.cos(a + 0.17) * 27],
        );
      }
      oval(g, '#8a5a70', MID, 32, 13, 4);
      // Korallen und Tang
      for (const s of [-1, 1])
        for (let k = 0; k < 6; k++) {
          const x = MID + s * (46 + k * 9),
            h = 10 + r() * 14;
          line(g, k % 2 ? '#a8506c' : '#c87a50', 2.4, [x, 33], [x + r() * 3, 33 - h]);
          line(
            g,
            k % 2 ? '#c87a90' : '#e2a274',
            1.6,
            [x, 33 - h * 0.5],
            [x + s * 4, 33 - h * 0.85],
          );
        }
      // Gelege der Hydra: drei Schalen, eine davon leer
      for (const [x, y, open] of [
        [38, 46, 1],
        [52, 40, 0],
        [202, 44, 0],
      ]) {
        oval(g, 'rgba(0,0,0,.3)', x, y + 6, 9, 3);
        oval(g, '#4c8a84', x, y, 7, 8);
        oval(g, '#7ab8a8', x - 2, y - 2.6, 3, 3.4);
        if (open)
          poly(
            g,
            '#0c2a30',
            [x - 6, y - 2],
            [x - 3, y + 1],
            [x, y - 3],
            [x + 3, y + 1],
            [x + 6, y - 2],
            [x + 4, y - 8],
            [x - 4, y - 8],
          );
      }
      // Wasserringe im Stein, nasse Schleifspuren der drei Hälse
      for (let k = 0; k < 3; k++)
        ring(g, 'rgba(160,226,244,.2)', 1.2, MID, 98, 20 + k * 15, 13 + k * 10);
      for (const x of [86, MID, 154])
        line(g, 'rgba(8,50,74,.24)', 5, [MID, 44], [x, 66], [x + (x - MID) * 0.5, 92]);
      for (let k = 0; k < 9; k++) {
        const x = 24 + r() * 192,
          y = 142 + r() * 14;
        oval(g, '#c8b4a4', x, y, 2, 1.5);
        line(g, '#8a7468', 0.5, [x, y + 1], [x, y - 1.2]);
      }
    },
    live(st, light) {
      light(MID, 20, 34);
      cx.globalAlpha = 0.5 + 0.3 * Math.sin(game.tm * 2);
      oval(cx, st.after ? '#fff2c0' : '#9af0ff', MID, 27, 3.6);
      cx.globalAlpha = 1;
      motes('#c4f4ff', 12, 0.2, 90, 152, 2, 34, 1.5);
      for (const s of [-1, 1])
        for (let k = 0; k < 3; k++) {
          const x = MID + s * (78 + k * 9),
            b = Math.sin(game.tm * 1.3 + k + s) * 3;
          line(
            cx,
            k % 2 ? '#2f8068' : '#46a084',
            2,
            [x, 33],
            [x + b * 0.5, 22],
            [x + b, 10 + k * 2],
          );
        }
    },
  },

  // ---------- Aschekrater: der Altar der ausgelöschten Lichter ----------
  ash: {
    paint(g, r) {
      niche(g, '#120b10', 80, 80, 28);
      // Altar mit Kerzenreihen
      for (let k = 0; k < 3; k++)
        box(g, ['#382a30', '#46363c', '#54424a'][k], 84 + k * 7, 26 - k * 7, 72 - k * 14, 9);
      for (let k = 0; k < 9; k++) {
        const x = 88 + k * 8,
          h = 4 + r() * 5;
        box(g, '#b8aca0', x, 26 - h, 2.6, h);
        box(g, '#2a2024', x + 0.9, 24.6 - h, 0.8, 1.6);
      }
      // gestürzte Laternen: jedes Licht, das er geholt hat
      for (const [x, y] of [
        [52, 24],
        [64, 28],
        [178, 26],
        [190, 23],
      ]) {
        oval(g, 'rgba(0,0,0,.35)', x, y + 5, 6, 2);
        box(g, '#2c2428', x - 3.4, y - 4, 7, 8);
        box(g, '#5a4c50', x - 2.2, y - 2.6, 4.6, 5);
        line(g, '#2c2428', 1, [x - 2, y - 4], [x, y - 7], [x + 2, y - 4]);
      }
      // verbrannter Kreis und Aschefächer
      oval(g, 'rgba(10,5,8,.3)', MID, 92, 52, 36);
      oval(g, 'rgba(10,5,8,.25)', MID, 92, 34, 23);
      for (let k = 0; k < 14; k++) {
        const a = k * 0.449 + r() * 0.2;
        line(
          g,
          'rgba(14,8,10,.32)',
          1.4,
          [MID + Math.cos(a) * 38, 92 + Math.sin(a) * 26],
          [MID + Math.cos(a) * (62 + r() * 16), 92 + Math.sin(a) * (40 + r() * 8)],
        );
      }
      for (let k = 0; k < 9; k++) {
        const x = k % 2 ? 22 + r() * 22 : 196 + r() * 22;
        oval(g, 'rgba(158,148,154,.32)', x, 58 + r() * 70, 9 + r() * 6, 4);
      }
    },
    live(st, light) {
      // Eine Kerze nach der anderen geht aus. Ist er besiegt, brennen sie alle.
      for (let k = 0; k < 9; k++) {
        const c = (game.tm * 0.35 + k * 0.37) % 3,
          on = st.after
            ? Math.min(1, Math.max(0, st.since('k') - k * 0.25))
            : Math.max(0, 1 - c * 1.4);
        const x = 89.3 + k * 8;
        if (on > 0) {
          cx.globalAlpha = on;
          oval(cx, '#ffb050', x, 16.4, 1.5, 2.8 + Math.sin(game.tm * 11 + k) * 0.5);
          oval(cx, '#fff0b8', x, 17.2, 0.8, 1.4);
        } else {
          cx.globalAlpha = 0.3;
          line(cx, '#a8a0a8', 0.8, [x, 16], [x + Math.sin(game.tm * 2 + k) * 2, 8], [x, 1]);
        }
      }
      cx.globalAlpha = 1;
      if (st.after) {
        glow('rgba(255,180,90,.25)', MID, 20, 60);
        light(MID, 18, 60);
      } else light(MID, 18, 22);
      motes('#b0a4ac', 9, -0.08, 30, 210, 10, 150, 1.3);
    },
  },

  // ---------- Frosthöhle: der Thron des Kolosses, davor, wer ihn suchte ----------
  frost: {
    paint(g, r) {
      niche(g, '#1c3448', 92, 56, 32);
      // Thron aus Eisblöcken
      poly(
        g,
        '#6fa8c8',
        [98, 33],
        [98, 9],
        [106, 14],
        [112, 1],
        [MID, 10],
        [128, 1],
        [134, 14],
        [142, 9],
        [142, 33],
      );
      poly(g, '#a8d8ee', [103, 33], [103, 16], [112, 8], [MID, 15], [128, 8], [137, 16], [137, 33]);
      box(g, '#dff4fd', 107, 24, 26, 3);
      box(g, '#7fb4d0', 107, 27, 26, 7);
      // Eingefrorene Wanderer
      for (const [x, y, s] of [
        [64, 20, 1],
        [176, 20, -1],
        [200, 24, 1],
      ]) {
        oval(g, 'rgba(0,0,0,.28)', x, y + 14, 11, 3);
        box(g, '#24384a', x - 3, y - 4, 6, 6);
        box(g, '#2c4458', x - 4, y + 2, 8, 9);
        line(g, '#2c4458', 2, [x + s * 3, y + 3], [x + s * 7, y - 3]);
        poly(
          g,
          'rgba(160,214,240,.6)',
          [x - 9, y + 14],
          [x - 8, y - 6],
          [x - 2, y - 12],
          [x + 6, y - 10],
          [x + 10, y - 2],
          [x + 9, y + 14],
        );
        line(g, 'rgba(255,255,255,.8)', 1, [x - 6, y + 9], [x - 5, y - 4], [x - 1, y - 9]);
      }
      for (let k = 0; k < 22; k++) {
        const x = 18 + k * 9.4,
          l = 4 + r() * 8;
        if (x > 86 && x < 152) continue;
        poly(g, 'rgba(214,240,252,.9)', [x, 0], [x + 4, 0], [x + 2, l]);
      }
      // Reif und Trittrisse
      for (const [x, y] of [
        [86, 74],
        [150, 90],
        [100, 122],
      ])
        for (let k = 0; k < 7; k++) {
          const a = k * 0.9 + r() * 0.4,
            l = 9 + r() * 9;
          line(
            g,
            'rgba(236,250,255,.38)',
            0.9,
            [x, y],
            [x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.4 + 1],
            [x + Math.cos(a) * l, y + Math.sin(a) * l * 0.7],
          );
        }
      for (const [x, y] of [
        [28, 152],
        [212, 152],
        [26, 62],
        [216, 68],
      ]) {
        oval(g, 'rgba(210,230,244,.7)', x, y, 17, 7);
        oval(g, 'rgba(255,255,255,.75)', x - 3, y - 2, 11, 3.6);
      }
    },
    live(st, light) {
      light(MID, 20, 30);
      if (!st.after)
        glow(`rgba(120,210,255,${0.12 + 0.08 * Math.sin(game.tm * 1.4)})`, MID, 18, 44);
      motes('#ffffff', 14, -0.12, 24, 216, 4, 150, 1.5);
    },
  },

  // ---------- Moorgrund: das Nest unter dem toten Baum ----------
  bog: {
    paint(g, r) {
      // Stamm und Wurzeln
      poly(g, '#2a2418', [92, 0], [148, 0], [142, 16], [152, 34], [88, 34], [98, 16]);
      poly(g, '#3e3622', [98, 0], [136, 0], [132, 18], [138, 32], [100, 32], [104, 16]);
      oval(g, '#0e0c08', MID, 22, 11, 9);
      for (const s of [-1, 1])
        for (let k = 0; k < 4; k++) {
          const x = MID + s * (26 + k * 3);
          line(
            g,
            '#3e3622',
            4 - k * 0.7,
            [x, 6 + k * 5],
            [x + s * 22, 16 + k * 5],
            [x + s * (40 + k * 9), 30 + k * 2],
            [x + s * (52 + k * 8), 26 + k * 7],
          );
        }
      // Pfähle mit Schädeln: Warnung der Moorleute
      for (const x of [52, 190]) {
        line(g, '#5a4a30', 2.2, [x, 40], [x + 1, 15]);
        oval(g, '#d4cca8', x + 1, 12, 4.4, 4);
        box(g, '#d4cca8', x - 1.4, 14, 4.8, 3);
        oval(g, '#1c180e', x - 0.8, 12, 1.1);
        oval(g, '#1c180e', x + 2.8, 12, 1.1);
        line(g, '#8a3a34', 1, [x - 3, 19], [x + 5, 21]);
      }
      // Kriechspuren, Schilf am Rand
      for (let k = 0; k < 3; k++) {
        const y = 66 + k * 30;
        line(
          g,
          'rgba(18,22,8,.26)',
          7,
          [44 + k * 8, y],
          [90, y + 12],
          [140, y - 4],
          [194 - k * 6, y + 10],
        );
      }
      for (let k = 0; k < 26; k++) {
        const e = k % 2,
          x = e ? 19 + r() * 9 : 212 + r() * 9,
          y = 56 + r() * 98;
        line(g, k % 3 ? '#5c6830' : '#86924a', 1.1, [x, y], [x + r() * 3 - 1, y - 9 - r() * 5]);
        if (k % 4 === 0) box(g, '#6a4a2c', x - 0.8, y - 13, 2, 4);
      }
      rubble(g, r, '#c0ba94', '#e0dab8', MID, 38, 9, 34, 6);
    },
    live(st, light) {
      const blink = Math.sin(game.tm * 0.9) > -0.9;
      if (!st.after && blink)
        for (const [x, y] of [
          [116, 20],
          [123, 20],
          [113, 25],
          [126, 25],
        ])
          oval(cx, '#c8f060', x, y, 1.1, 0.9);
      motes('#c8e88a', 10, 0.07, 30, 210, 20, 150, 1.7);
      light(MID, 22, 20);
    },
  },

  // ---------- Königsruine: der Thronsaal ----------
  ruin: {
    paint(g, r) {
      // Teppich, von Stiefeln durchgewetzt
      box(g, 'rgba(96,30,36,.5)', 104, 30, 32, 130);
      for (const x of [106, 132]) box(g, 'rgba(190,150,80,.4)', x, 30, 1.6, 130);
      for (let k = 0; k < 12; k++)
        oval(g, 'rgba(70,64,56,.5)', 106 + r() * 28, 46 + r() * 106, 3 + r() * 5, 2 + r() * 3);
      // Podest und Thron
      box(g, 'rgba(0,0,0,.3)', 84, 34, 72, 5);
      box(g, '#6e675c', 84, 27, 72, 8);
      box(g, '#8a8274', 84, 27, 72, 2);
      box(g, '#4a2c24', 106, 0, 28, 30);
      box(g, '#7a4a30', 109, 2, 22, 20);
      box(g, '#8a2e38', 111, 5, 18, 15);
      box(g, '#a0683a', 105, 18, 5, 12);
      box(g, '#a0683a', 130, 18, 5, 12);
      for (const x of [107, 131]) oval(g, '#c89a4c', x + 1, 1, 2.4);
      ring(g, '#d8b050', 1.4, MID, 9, 4, 3);
      // Banner und Rüstungen der Leibwache
      for (const x of [68, 162]) {
        box(g, '#2a2220', x - 1, 1, 14, 1.6);
        poly(
          g,
          '#7a3038',
          [x, 2.6],
          [x + 12, 2.6],
          [x + 12, 22],
          [x + 8, 17],
          [x + 5, 24],
          [x + 2, 18],
          [x, 21],
        );
        ring(g, '#c8a050', 1, x + 6, 9, 2.8);
      }
      for (const [x, y] of [
        [38, 24],
        [206, 24],
        [196, 146],
      ]) {
        oval(g, 'rgba(0,0,0,.3)', x, y + 7, 11, 3.4);
        oval(g, '#7a5a48', x, y + 3, 8, 5);
        oval(g, '#a07a5c', x - 2, y + 1, 4.4, 2.4);
        oval(g, '#8a6a54', x + 3, y - 4, 4, 4);
        box(g, '#1c1614', x + 0.6, y - 4.6, 4.6, 1.2);
      }
      // Schwerter, die im Boden stecken geblieben sind
      for (const [x, y] of [
        [34, 74],
        [208, 96],
        [36, 134],
      ]) {
        oval(g, 'rgba(0,0,0,.3)', x + 1, y + 1, 4, 1.4);
        line(g, '#a08c7c', 1.8, [x, y], [x + 2, y - 11]);
        line(g, '#6a4030', 1.5, [x - 1, y - 11.4], [x + 5, y - 10.4]);
        line(g, '#6a4030', 1.5, [x + 2, y - 11], [x + 2.6, y - 15]);
      }
    },
    live(st, light) {
      light(MID, 14, 30);
      // Staub im Lichtstreif, der auf den leeren Thron fällt
      cx.globalAlpha = st.after ? 0.16 : 0.09;
      poly(cx, '#ffe8b0', [112, 0], [128, 0], [150, 90], [90, 90]);
      cx.globalAlpha = 1;
      motes('#ffe8c0', 9, -0.07, 96, 144, 4, 88, 1.2);
    },
  },

  // ---------- Himmelsturm: der Horst über den Wolken ----------
  sky: {
    paint(g, r) {
      // drei offene Bögen
      for (const x of [58, 98, 138]) {
        box(g, '#c8cce4', x - 3, 0, 50, 33);
        box(g, '#e8ebf8', x - 3, 0, 50, 2.4);
        const s = g.createLinearGradient(0, 0, 0, 32);
        s.addColorStop(0, '#2c3668');
        s.addColorStop(1, '#8a9ad0');
        g.fillStyle = s;
        g.fillRect(x + 2, 4, 40, 28);
      }
      for (const x of [55, 95, 135, 178]) {
        box(g, '#a4aac8', x, 2, 8, 33);
        box(g, '#dde1f2', x, 2, 2.4, 33);
        box(g, '#c0c5de', x - 2, 30, 12, 5);
      }
      // Horst aus Ästen, Federn und Blitzruten
      oval(g, 'rgba(40,44,80,.25)', MID, 46, 34, 9);
      for (let k = 0; k < 40; k++) {
        const a = r() * 6.28,
          x = MID + Math.cos(a) * 27,
          y = 43 + Math.sin(a) * 6;
        line(
          g,
          k % 3 ? '#7a6a5c' : '#a8947c',
          1.3,
          [x - 6, y + r() * 4 - 2],
          [x + 6, y + r() * 4 - 2],
        );
      }
      oval(g, 'rgba(236,240,252,.7)', MID, 43, 15, 3.4);
      // Einschläge im Stein (nur Risse: ein dunkler Fleck sähe aus wie der Warnschatten des Wurms)
      for (const [x, y] of [
        [70, 88],
        [172, 82],
        [118, 126],
      ]) {
        for (let k = 0; k < 6; k++) {
          const a = k * 1.05 + r() * 0.4;
          line(
            g,
            'rgba(34,36,66,.34)',
            1,
            [x + Math.cos(a) * 7, y + Math.sin(a) * 4],
            [x + Math.cos(a + 0.2) * 13, y + Math.sin(a + 0.2) * 9],
            [x + Math.cos(a) * 19, y + Math.sin(a) * 12],
          );
        }
      }
      for (let k = 0; k < 12; k++) {
        const x = 22 + r() * 194,
          y = 50 + r() * 102;
        g.save();
        g.translate(x, y);
        g.rotate(r() * 3);
        oval(g, 'rgba(120,128,176,.35)', 0.6, 1.2, 6, 2);
        oval(g, '#f6f8ff', 0, 0, 6, 1.9);
        line(g, '#8c94c4', 0.7, [-8, 0], [5, 0]);
        g.restore();
      }
    },
    live(st, light) {
      light(MID, 18, 46);
      // Wolken ziehen durch die Bögen, fern zuckt es
      const far = st.after ? 0 : Math.max(0, Math.sin(game.tm * 0.7) - 0.94) * 12;
      for (const x of [60, 100, 140]) {
        cx.save();
        cx.beginPath();
        cx.rect(x, 4, 37, 27);
        cx.clip();
        if (st.after) box(cx, 'rgba(255,214,150,.35)', x, 4, 40, 28);
        if (far > 0) box(cx, `rgba(226,232,255,${Math.min(0.5, far)})`, x, 4, 40, 28);
        for (let k = 0; k < 3; k++) {
          const u = ((game.tm * (4 + k * 2) + k * 60) % 180) + 40;
          oval(cx, 'rgba(236,240,255,.4)', u, 14 + k * 7, 17, 4);
        }
        cx.restore();
      }
      motes('#f0f4ff', 6, 0.1, 40, 200, 40, 150, 1.4);
    },
  },
};
