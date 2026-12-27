/**
 * Erinnerungsbilder (Story S1, #107): kleine gemalte Szenen in einem Lichtkreis über dem Dialog. Beim Preis
 * einer Rettung leuchten sie auf und verlieren am Ende Farbe und Form (`game.memFx`).
 */
import { game } from '../core/state.js';
import { cv, cx } from './view.js';

const R = (c, x, y, w, h) => {
  cx.fillStyle = c;
  cx.fillRect(x, y, w, h);
};
const O = (c, x, y, r) => {
  cx.fillStyle = c;
  cx.beginPath();
  cx.arc(x, y, r, 0, 7);
  cx.fill();
};
/** Kleine Figur: Haar, Gesicht, Kleid. */
function kid(x, y, hair, dress, s = 1) {
  R(dress, x - 3 * s, y, 6 * s, 8 * s);
  O('#f2c8a4', x, y - 3 * s, 4 * s);
  R(hair, x - 4 * s, y - 7.5 * s, 8 * s, 4 * s);
  R('#2a1a20', x - 2 * s, y - 3 * s, 1 * s, 1.4 * s);
  R('#2a1a20', x + 1.2 * s, y - 3 * s, 1 * s, 1.4 * s);
}
const mira = (x, y, s) => kid(x, y, '#8a4a22', '#c8566a', s);
const lio = (x, y, s) => kid(x, y, '#6b3d1c', '#2a9a8a', s);
const sky = (a, b) => {
  const g = cx.createLinearGradient(0, -40, 0, 40);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  cx.fillStyle = g;
  cx.fillRect(-60, -60, 120, 120);
};

// Höhlenmalerei: Fels, Ocker und Holzkohle, gemeinsam für alle Bilder von Li
const OCHRE = '#a8402a',
  CHAR = '#1e1614';
function rock() {
  R('#a8866a', -60, -60, 120, 120);
  O('rgba(214,178,140,.35)', -6, -10, 34);
  for (let k = 0; k < 14; k++)
    R('rgba(70,40,24,.18)', -40 + ((k * 37) % 80), -40 + ((k * 23) % 80), 14, 1.4);
}
/** Gefüllte Form und Strich aus Punkten [x, y, x, y, …], weich verbunden. */
const S = (c, p) => {
  cx.fillStyle = c;
  cx.beginPath();
  for (let k = 0; k < p.length; k += 2) cx.lineTo(p[k], p[k + 1]);
  cx.fill();
  cx.strokeStyle = c;
  cx.lineWidth = 2;
  cx.lineJoin = 'round';
  cx.closePath();
  cx.stroke();
};
const L = (c, w, p) => {
  cx.strokeStyle = c;
  cx.lineWidth = w;
  cx.lineCap = cx.lineJoin = 'round';
  cx.beginPath();
  for (let k = 0; k < p.length; k += 2) cx.lineTo(p[k], p[k + 1]);
  cx.stroke();
};
/** Der Mann in Schwarz: auf jedem Bild dieselbe Gestalt, Kapuze, zerfetzter Umhang, eine Hand ausgestreckt. */
function dark(x, y, s = 1) {
  cx.save();
  cx.translate(x, y);
  cx.scale(s, s);
  // Umhang mit gezacktem Saum
  S(
    CHAR,
    [
      -4, -17, 4, -17, 8, -9, 9, 4, 12, 19, 8, 15, 5, 20, 1, 16, -3, 21, -6, 16, -11, 20, -9, 4, -8,
      -9,
    ],
  );
  // Kapuze, leicht nach vorn geneigt
  S(CHAR, [-5, -15, -6, -23, -1, -29, 6, -26, 8, -20, 4, -15]);
  // Arm und lange Finger
  L(CHAR, 3.4, [5, -11, 14, -9, 21, -11]);
  for (const k of [-5, -1, 3]) L(CHAR, 1.4, [21, -11, 27, -11 + k]);
  // Im Gesicht ist der Fels stehen geblieben: zwei helle Kratzer
  L('#d8c8b0', 1.3, [1, -22, 2.4, -21.4]);
  L('#d8c8b0', 1.3, [4.4, -21.6, 5.8, -22.2]);
  cx.restore();
}
function hand(x, y) {
  O('#e8d2b0', x, y, 4.5);
  for (let k = 0; k < 5; k++) {
    const a = -2.5 + k * 0.45;
    L('#e8d2b0', 2, [x, y, x + Math.cos(a) * 9, y + Math.sin(a) * 9]);
  }
}

/** Bilder im Koordinatenraum −40…40. */
const PICS = {
  kroh(t) {
    sky('#ffb27a', '#ffe0a0');
    R('#2a7fae', -60, 14, 120, 40);
    R('#7a6654', -40, -6, 34, 60);
    R('#4fae46', -40, -9, 34, 4);
    for (let k = 0; k < 8; k++) R('#c89858', -14, -4 + k * 6, 9, 1.8);
    R('#8a5a30', -15, -8, 2, 60);
    R('#8a5a30', -6, -8, 2, 60);
    mira(-22, -18);
    R('#c8566a', -24 + Math.sin(t * 4), -9, 2, 6);
    R('#c8566a', -20 - Math.sin(t * 4), -9, 2, 6);
    lio(6, 26);
  },
  pyth(t) {
    sky('#1c2748', '#3c4a78');
    O(`rgba(255,214,120,${0.3 + Math.sin(t * 3) * 0.08})`, 9, 6, 24);
    R('#2f4a6e', -14, -2, 14, 30);
    O('#f2c8a4', -7, -8, 6);
    R('#e8e8e8', -12, -9, 10, 9);
    R('#e8e8e8', -13, -14, 12, 4);
    R('#3a3442', 6, 2, 7, 10);
    R('#ffd878', 7.5, 4, 4, 6);
    mira(22, 16);
  },
  varga(t) {
    sky('#9ad8ff', '#e8f8ff');
    O('#fff2b0', 18, -20, 8);
    for (let k = 0; k < 5; k++) {
      R(['#5ac0e8', '#3aa8d8', '#2a90c4', '#2280b2', '#1a70a0'][k], -60, -4 + k * 9, 120, 10);
      R('rgba(255,255,255,.75)', -50 + ((t * 9 + k * 23) % 70), -2 + k * 9, 16, 1.2);
    }
    mira(-6, 6);
    for (let k = 0; k < 6; k++)
      O('#ffffff', -14 + k * 4, 12 - Math.abs(Math.sin(t * 6 + k)) * 7, 1.2);
  },
  stahl() {
    sky('#7a9ac0', '#3f6488');
    cx.fillStyle = '#f2c8a4';
    cx.beginPath();
    cx.ellipse(0, 14, 24, 13, 0, 0, 7);
    cx.fill();
    for (let k = 0; k < 4; k++) R('#f2c8a4', -20 + k * 10, -6, 8, 18);
    [
      [-12, 10, '#ffe3dc'],
      [0, 6, '#fff6ea'],
      [11, 11, '#f3c9d4'],
      [-3, 17, '#e8f0ff'],
    ].forEach(([x, y, c]) => {
      cx.fillStyle = c;
      cx.beginPath();
      cx.arc(x, y + 4, 6, Math.PI, 0);
      cx.fill();
      for (let k = -1; k < 2; k++) R('rgba(150,90,90,.5)', x + k * 3, y, 0.8, 4);
    });
  },
  edda(t) {
    sky('#141a30', '#26304e');
    for (let k = 0; k < 9; k++)
      R('rgba(150,180,220,.5)', -36 + k * 9 + ((t * 20) % 9), -38 + ((k * 13 + t * 60) % 40), 1, 6);
    O('rgba(255,200,110,.25)', 0, 14, 30);
    cx.fillStyle = '#a8483a';
    cx.beginPath();
    cx.ellipse(0, 26, 30, 18, 0, Math.PI, 0);
    cx.fill();
    lio(-8, 8, 1.1);
    mira(9, 11);
    R('#c86a50', -28, 18, 56, 3);
  },
  sven(t) {
    sky('#7ac8c0', '#c8f0e0');
    O('#f2c8a4', 0, 6, 22);
    R('#6b3d1c', -23, -20, 46, 16);
    R('#6b3d1c', -24, -12, 7, 14);
    R('#6b3d1c', 17, -12, 7, 14);
    const b = Math.sin(t * 1.5) > 0.96 ? 1 : 5;
    R('#2a1a20', -10, 2, 4, b);
    R('#2a1a20', 7, 2, 4, b);
    cx.strokeStyle = '#a04a40';
    cx.lineWidth = 2;
    cx.beginPath();
    cx.arc(1, 12, 7, 0.3, 2.6);
    cx.stroke();
  },
  /** Lis Bild an der Felswand: der Mann in Schwarz und ein Kind mit einem Stern. */
  star(t) {
    rock();
    dark(-15, 3, 0.95);
    R(OCHRE, 11, 6, 7, 14);
    O(OCHRE, 14.5, 1, 5);
    R(OCHRE, 14, -8, 2, 12);
    const p = 5 + Math.sin(t * 3);
    cx.fillStyle = '#f0c040';
    cx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI) / 5 - Math.PI / 2,
        r = k % 2 ? p * 0.45 : p * 1.5;
      cx.lineTo(15 + Math.cos(a) * r, -15 + Math.sin(a) * r);
    }
    cx.fill();
  },
  /** Lis Zeichen (Bilderrätsel): eine Flamme, davor ihre Hand. */
  fire(t) {
    rock();
    const f = Math.sin(t * 5) * 1.2;
    S('#8e2f1c', [
      -20,
      22,
      -17,
      0,
      -9,
      7,
      -5,
      -14 - f,
      1,
      -28 + f,
      7,
      -9,
      12,
      -2 + f,
      17,
      7,
      19,
      22,
    ]);
    S('#d0592a', [-12, 22, -9, 9, -4, 11, 0, -10 + f, 6, 6, 11, 10, 12, 22]);
    S('#f0b040', [-5, 22, -3, 13, 0, 4 - f, 4, 13, 6, 22]);
    for (const k of [-1, 1]) L(CHAR, 4, [-19 * k, 30, 19 * k, 21]);
    // Hand: Abdruck am Rand, wie auf echten Höhlenwänden
    hand(26, -14);
  },
  /** Lis Zeichen: ein großes Tier mit Hörnern, Jäger mit Speeren im Kreis. */
  hunt(t) {
    rock();
    S(
      '#6e2c1c',
      [-19, -2, -17, -12, -8, -17, 2, -13, 12, -12, 17, -5, 16, 5, 10, 6, -8, 6, -15, 5],
    );
    for (const x of [-13, -8, 7, 12]) L('#6e2c1c', 3, [x, 3, x + 1, 14]);
    O('#6e2c1c', -20, -3, 6);
    L(CHAR, 2, [-22, -8, -29, -12, -30, -19]);
    L(CHAR, 2, [-18, -9, -21, -16, -18, -21]);
    L('#6e2c1c', 1.6, [16, -6, 21, 2]);
    const w = Math.sin(t * 4) * 1.5;
    for (const [x, y, d] of [
      [-31, 18, 1],
      [-15, 25, 1],
      [4, 27, -1],
      [21, 22, -1],
      [30, 6, -1],
    ]) {
      O(OCHRE, x, y - 7, 2.6);
      L(OCHRE, 2.2, [x, y - 5, x, y + 1]);
      L(OCHRE, 1.8, [x - 3, y + 7, x, y + 1, x + 3, y + 7]);
      L(CHAR, 1.3, [x - 4 * d, y - w * 0.4, x + 8 * d, y - 13 - w]);
    }
  },
  /** Lis Zeichen: der Mann in Schwarz, ringsum ist der Fels grau abgekratzt. */
  black() {
    rock();
    cx.save();
    cx.globalAlpha *= 0.9;
    for (let k = 0; k < 64; k++) {
      const a = k * 2.4,
        r = 15 + ((k * 7) % 17);
      const x = Math.cos(a) * r,
        y = Math.sin(a) * r * 1.25;
      L(k % 3 ? '#8f8c88' : '#b4b0aa', 1.6, [x - 5, y + 4, x + 5, y - 4]);
    }
    cx.restore();
    dark(-3, 4, 1.2);
  },
  /** Rußschrift an der Mauer in Rußheim. */
  wall() {
    for (let r = 0; r < 14; r++)
      for (let k = 0; k < 9; k++)
        R((r + k) % 3 ? '#7e3f30' : '#8a4a38', -48 + k * 12 + (r % 2) * 6, -44 + r * 7, 11, 6);
    cx.fillStyle = '#120c0c';
    cx.font = 'bold 13px "Pixelify Sans"';
    cx.textAlign = 'center';
    ['FRAG SIE', 'NACH DEM', 'STERN'].forEach((s, k) => cx.fillText(s, 0, -8 + k * 15));
  },
};

/** Zeichnet das laufende Erinnerungsbild (Bildschirmkoordinaten, nach allem anderen). */
export function drawMemory() {
  if (game.dusk) {
    // Abendlicht der Leiter-Szene
    cx.save();
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.globalCompositeOperation = 'multiply';
    const g = cx.createLinearGradient(0, 0, cv.width, cv.height * 0.4);
    g.addColorStop(0, '#ff9a5a');
    g.addColorStop(1, '#ffc890');
    cx.fillStyle = g;
    cx.fillRect(0, 0, cv.width, cv.height);
    cx.restore();
  }
  const m = game.memFx;
  if (!m) return;
  m.t += Math.max(0, Math.min(0.1, game.tm - (m.last ?? game.tm)));
  m.last = game.tm;
  // Steht darunter eine Frage mit hohem Kasten, passt sich das Bild in den Platz darüber ein
  const top = m.fit && document.getElementById('dlg').offsetTop / innerHeight,
    size = top ? Math.min(0.23, (top - 0.03) / 2) : 0.23,
    u = (cv.height * size) / 46,
    r = 40,
    a = Math.min(1, m.t / 0.6),
    // Verblassen: beginnt, wenn die Szene weitergeht (Zeit), und lässt nur Grau zurück
    gone = m.fade ? Math.max(0, Math.min(1, (m.t - 2.4) / 3.2)) : 0;
  cx.save();
  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.fillStyle = `rgba(6,6,14,${0.55 * a})`;
  cx.fillRect(0, 0, cv.width, cv.height);
  cx.translate(cv.width * 0.42, cv.height * (top ? top / 2 : 0.29));
  cx.scale(u * 1.15, u * 1.15);
  const g = cx.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 1.5);
  g.addColorStop(0, `rgba(255,232,170,${0.6 * a * (1 - gone)})`);
  g.addColorStop(1, 'rgba(255,232,170,0)');
  cx.fillStyle = g;
  cx.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 3.2);
  cx.globalAlpha = a * (1 - gone * 0.92);
  cx.save();
  cx.beginPath();
  cx.arc(0, 0, r, 0, 7);
  cx.clip();
  PICS[m.k]?.(m.t);
  if (gone) {
    cx.globalCompositeOperation = 'saturation';
    cx.globalAlpha = gone;
    R('#808080', -r, -r, r * 2, r * 2);
  }
  cx.restore();
  // Asche: Teile lösen sich und steigen auf
  if (gone > 0 && gone < 1)
    for (let k = 0; k < 40; k++) {
      const p = (gone * 1.6 + k / 40) % 1;
      cx.globalAlpha = (1 - p) * 0.8;
      R(
        '#b8b8c4',
        Math.sin(k * 5.1) * r * (0.9 + p * 0.4),
        Math.cos(k * 3.3) * r * 0.8 - p * 26,
        1.8,
        1.8,
      );
    }
  cx.restore();
}

/** Der Riss im Reaktor (`game.rift`, Weltkoordinaten): ein schwarzer Spalt mit violettem Rand. */
export function drawRift() {
  const r = game.rift;
  if (!r) return;
  const T = game.tm,
    k = Math.min(1, (T - r.t) / 1.2),
    edge = (s, c) => {
      cx.fillStyle = c;
      cx.beginPath();
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2,
          j = 1 + Math.sin(i * 7.3 + T * 5) * 0.2;
        cx.lineTo(r.x + Math.cos(a) * 9 * s * j * k, r.y + Math.sin(a) * 24 * s * j * k);
      }
      cx.fill();
    };
  const g = cx.createRadialGradient(r.x, r.y, 4, r.x, r.y, 60);
  g.addColorStop(0, `rgba(150,80,230,${0.5 * k})`);
  g.addColorStop(1, 'rgba(150,80,230,0)');
  cx.fillStyle = g;
  cx.fillRect(r.x - 60, r.y - 60, 120, 120);
  edge(1.3, '#8a4ac8');
  edge(1.08, '#e0c8ff');
  edge(0.92, '#05030a');
  for (let i = 0; i < 10; i++) {
    const p = (T * 0.5 + i / 10) % 1,
      a = i * 2.4;
    R(
      `rgba(200,170,255,${p})`,
      r.x + Math.cos(a) * 50 * (1 - p),
      r.y + Math.sin(a) * 40 * (1 - p),
      1.6,
      1.6,
    );
  }
}

/** Die Leere im Fernsehturm (`game.voidFx`): schwarze Front mit ausgefranstem, violettem Rand. */
export function drawVoid() {
  const v = game.voidFx;
  if (!v) return;
  for (const [off, c] of [
    [5, 'rgba(120,70,190,.35)'],
    [2, '#3a2a5a'],
    [0, '#05030a'],
  ]) {
    cx.fillStyle = c;
    cx.beginPath();
    cx.moveTo(v.x1, v.y0);
    for (let y = v.y0; y <= v.y1; y += 6)
      cx.lineTo(
        Math.min(v.x1, v.x - off + Math.sin(y * 0.35 + game.tm * 5) * 3 + Math.sin(y * 0.9) * 3),
        y,
      );
    cx.lineTo(v.x1, v.y1);
    cx.fill();
  }
}
