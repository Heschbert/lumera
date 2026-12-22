/**
 * Klang: Soundeffekte und Musik, komplett mit der Web Audio API erzeugt (keine Audiodateien).
 *
 * Leitlinie (v3.12): dumpf, weich, leise. Alles läuft über einen Tiefpass je Bus, einen kurzen dunklen Hall
 * und einen Begrenzer; harte Wellen (square, sawtooth) werden durch weiche ersetzt.
 */
import { game } from '../core/state.js';
import { SONGS, stepOf } from './songs.js';

let AC = null,
  curSong = null,
  songT = 0,
  songI = 0,
  /** Eigener Regler je laufendem Stück, damit es beim Wechsel ausklingt statt abzureißen. */
  songBus = null,
  hiss = null;
/** Getrennte Lautstärke für Musik und Effekte (siehe Einstellungen). */
const bus = { music: null, sfx: null };
const vol = { music: 0.8, sfx: 0.8 };
/** Obergrenze der Höhen und Hallanteil je Bus. */
const CUT = { music: 1500, sfx: 1900 };
const WET = { music: 0.4, sfx: 0.16 };
const WAVES = {};

/** Setzt die Lautstärken (0–1). Wirkt sofort, auch vor dem ersten Ton. */
export function setVolumes(music, effects) {
  vol.music = music;
  vol.sfx = effects;
  if (bus.music) bus.music.gain.value = music;
  if (bus.sfx) bus.sfx.gain.value = effects;
}

/** Dunkler Raumklang: Rauschen, das ausklingt und dabei immer dumpfer wird. */
function hall(secs = 1.3) {
  const n = Math.floor(AC.sampleRate * secs),
    b = AC.createBuffer(1, n, AC.sampleRate);
  const a = b.getChannelData(0);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const k = i / n;
    lp += (Math.random() * 2 - 1 - lp) * (0.3 - 0.24 * k);
    a[i] = lp * (1 - k) ** 2.4;
  }
  const v = AC.createConvolver();
  v.buffer = b;
  return v;
}

function setup() {
  const limit = AC.createDynamicsCompressor();
  limit.threshold.value = -20;
  limit.ratio.value = 6;
  limit.knee.value = 12;
  limit.attack.value = 0.004;
  limit.release.value = 0.2;
  // Der Begrenzer hebt von sich aus an; das nehmen wir hier zurück
  const trim = AC.createGain();
  trim.gain.value = 0.32;
  limit.connect(trim);
  trim.connect(AC.destination);
  const room = hall();
  room.connect(limit);
  for (const k of ['music', 'sfx']) {
    const lp = AC.createBiquadFilter(),
      wet = AC.createGain();
    lp.type = 'lowpass';
    lp.frequency.value = CUT[k];
    lp.Q.value = 0.4;
    wet.gain.value = WET[k];
    bus[k] = AC.createGain();
    bus[k].gain.value = vol[k];
    bus[k].connect(lp);
    lp.connect(limit);
    lp.connect(wet);
    wet.connect(room);
  }
  // Weiche Ersatzwellen: Charakter bleibt, das Schnarren nicht
  const wave = (h) => AC.createPeriodicWave(new Float32Array(h.length), new Float32Array(h));
  WAVES.square = wave([0, 1, 0, 0.16, 0, 0.04]);
  WAVES.sawtooth = wave([0, 1, 0.3, 0.12, 0.05]);
  hiss = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
  const a = hiss.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
}

export function audio() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      setup();
    } catch {
      /* Kein Web Audio verfügbar: Spiel läuft stumm. */
    }
  }
  if (AC && AC.state === 'suspended') AC.resume();
}

/** Ein Ton: Welle, Hüllkurve (weicher Einsatz `att`, Ausklingen) und Ziel. */
function voice(f, d, { type = 'sine', v = 0.05, slide = 0, at = 0, att = 0.01, out = bus.sfx }) {
  const t = AC.currentTime + at,
    o = AC.createOscillator(),
    gn = AC.createGain();
  if (WAVES[type]) o.setPeriodicWave(WAVES[type]);
  else o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
  gn.gain.setValueAtTime(0.0001, t);
  gn.gain.linearRampToValueAtTime(v, t + Math.min(att, d * 0.6));
  gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(gn);
  gn.connect(out);
  o.start(t);
  o.stop(t + d + 0.02);
}

/** Einfacher Effektton. Hohe Töne werden leiser, weil das Ohr sie lauter hört. */
export function tone(f, d, type = 'square', v = 0.05, slide = 0, at = 0) {
  if (!AC) return;
  voice(f, d, { type, v: v * Math.min(1, Math.sqrt(500 / f)), slide, at });
}

/** Miras vier Töne (Story S1): das Lied, das überall auftaucht, wo es nicht sein dürfte. */
const HUM = [659, 784, 880, 587];
/** Summt `n` der vier Töne, ab Ton `from`. */
export function hum(n = 4, v = 0.05, from = 0) {
  if (!AC) return;
  for (let k = 0; k < n; k++) {
    const f = HUM[(from + k) % 4],
      at = k * 0.42;
    voice(f, 0.95, { v: v * 0.8, at, att: 0.09 });
    voice(f / 2, 0.95, { type: 'triangle', v: v * 0.35, at, att: 0.09 });
  }
}

/** Dumpfes Rauschen; `to` lässt es über die Dauer dunkler oder heller werden (Schwung, Wind). */
export function noise(d, v = 0.15, f = 800, to = f * 0.5, at = 0, out = bus.sfx) {
  if (!AC) return;
  const t = AC.currentTime + at,
    s = AC.createBufferSource(),
    fl = AC.createBiquadFilter(),
    gn = AC.createGain();
  s.buffer = hiss;
  s.loop = true;
  fl.type = 'lowpass';
  fl.frequency.setValueAtTime(Math.min(f, 2400), t);
  fl.frequency.exponentialRampToValueAtTime(Math.max(60, Math.min(to, 2400)), t + d);
  gn.gain.setValueAtTime(0.0001, t);
  gn.gain.linearRampToValueAtTime(v, t + Math.min(0.012, d * 0.3));
  gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(fl);
  fl.connect(gn);
  gn.connect(out);
  s.start(t, Math.random() * 1.5);
  s.stop(t + d + 0.02);
}

const mtf = (m) => 440 * 2 ** ((m - 69) / 12);
/** Kleine Abweichung, damit häufige Klänge nicht jedes Mal gleich sind. */
const vary = (f, k = 0.07) => f * (1 + (Math.random() * 2 - 1) * k);
/** Gezupfte Töne nacheinander (MIDI). */
const run = (notes, gap, d, v) =>
  notes.forEach((n, i) => tone(mtf(n), d, 'triangle', v, 0, i * gap));

const SFX = {
  sword: () => noise(0.16, 0.13, vary(1500, 0.2), 350),
  hit: () => {
    tone(vary(150), 0.13, 'sine', 0.13, -80);
    tone(vary(330), 0.1, 'triangle', 0.06, -190);
    noise(0.08, 0.11, 1200);
  },
  hurt: () => {
    tone(170, 0.28, 'sawtooth', 0.09, -90);
    noise(0.12, 0.07, 500);
  },
  pick: () => {
    tone(mtf(69), 0.12, 'triangle', 0.045);
    tone(mtf(74), 0.2, 'triangle', 0.045, 0, 0.07);
  },
  heart: () => {
    tone(mtf(62), 0.18, 'triangle', 0.07);
    tone(mtf(69), 0.3, 'triangle', 0.06, 0, 0.1);
  },
  chest: () => run([57, 62, 65, 69], 0.12, 0.5, 0.065),
  secret: () => run([62, 65, 64, 69], 0.16, 0.6, 0.055),
  door: () => {
    tone(85, 0.35, 'sine', 0.12, -35);
    tone(210, 0.18, 'triangle', 0.045, -90);
    noise(0.35, 0.14, 650, 200);
  },
  bomb: () => {
    noise(0.8, 0.42, 900, 90);
    tone(75, 0.6, 'sine', 0.22, -42);
  },
  bow: () => {
    tone(260, 0.1, 'triangle', 0.06, -90);
    noise(0.14, 0.08, 1600, 500);
  },
  enemyDie: () => {
    tone(vary(210), 0.24, 'triangle', 0.08, -140);
    tone(vary(380), 0.12, 'triangle', 0.04, -190);
    noise(0.2, 0.09, 900, 150);
  },
  // Murmeln statt Tippen: tief, leise, mit Lücken
  talk: () => tone(vary(230, 0.16), 0.07, 'triangle', 0.034, -25),
  // Lio fällt: tiefer, sinkender Klang, Rauschen, ein letzter hoher Ton (#95)
  die: () => {
    tone(165, 1.6, 'sawtooth', 0.08, -115);
    tone(82, 2.2, 'triangle', 0.12, -45, 0.1);
    noise(1, 0.1, 260);
    tone(660, 1.1, 'sine', 0.025, -400, 0.6);
  },
  boss: () => {
    tone(82, 1.1, 'sawtooth', 0.12, -22);
    tone(87, 1.1, 'sawtooth', 0.08, -22);
    tone(330, 0.9, 'sawtooth', 0.03, -90);
    noise(0.9, 0.1, 400);
  },
  flame: () => run([50, 57, 62, 65, 69, 74], 0.17, 1, 0.055),
  place: () => tone(130, 0.1, 'sine', 0.09, -40),
  quest: () => {
    run([57, 62, 65], 0.14, 0.45, 0.05);
    tone(mtf(69), 0.9, 'triangle', 0.05, 0, 0.42);
  },
  bark: () => {
    tone(vary(250), 0.08, 'sawtooth', 0.07, -110);
    tone(vary(225), 0.1, 'sawtooth', 0.06, -100, 0.14);
  },
  whine: () => tone(480, 0.3, 'triangle', 0.03, -150),
  pet: () => run([62, 65, 69], 0.09, 0.22, 0.035),
  step: () => run([57, 64], 0.11, 0.25, 0.045),
};

/** Mindestabstand in Sekunden, bevor derselbe Klang wieder kommt: nichts stapelt oder rattert. */
const GAP = { talk: 0.13, pick: 0.09, hit: 0.06, sword: 0.08, enemyDie: 0.08, bark: 0.4 };
const last = {};
export const sfx = Object.fromEntries(
  Object.entries(SFX).map(([k, play]) => [
    k,
    () => {
      if (!AC) return;
      const t = AC.currentTime;
      if (t - (last[k] ?? -9) < (GAP[k] ?? 0.05)) return;
      last[k] = t;
      play();
    },
  ]),
);

/** Blendet das laufende Stück aus und löst es vom Bus. */
function fadeSong(secs) {
  if (!songBus) return;
  const g = songBus;
  songBus = null;
  g.gain.setTargetAtTime(0, AC.currentTime, secs / 3);
  setTimeout(() => g.disconnect(), secs * 2000);
}

export function playSong(k) {
  if (curSong === k) return;
  curSong = k;
  songI = 0;
  songT = 0;
  if (AC) fadeSong(k === 'boss' ? 0.6 : 1.4);
}

/** Klangfarben der Melodie: [Welle, Lautstärke, Einsatz, Nachklang in Achteln, Oberton]. */
const VOICES = {
  harp: ['triangle', 0.05, 0.012, 3, 0.1],
  bell: ['sine', 0.05, 0.02, 5, 0.12],
  flute: ['sine', 0.045, 0.12, 0.8, 0.08],
  horn: ['sawtooth', 0.036, 0.1, 0.8, 0],
  keys: ['square', 0.036, 0.015, 1.5, 0.06],
};

function playStep(s, st, at, beat) {
  const out = songBus;
  if (st.pad) {
    const d = st.bar * beat;
    // Grundton mit Oktave darüber: Handylautsprecher geben die Tiefe allein nicht wieder
    voice(mtf(st.pad[0]), d * 1.15, { type: 'triangle', v: 0.06, at, att: 0.08, out });
    voice(mtf(st.pad[0] + 12), d * 1.1, { v: 0.03, at, att: 0.2, out });
    for (const n of st.pad.slice(1))
      voice(mtf(n), d * 1.5, { type: 'triangle', v: 0.02, at, att: d * 0.45, out });
  }
  if (st.note) {
    const [type, v, att, ring, over] = VOICES[s.voice],
      [n, d, k = 1] = st.note,
      f = mtf(n),
      secs = (d + ring) * beat;
    voice(f, secs, { type, v: v * k, at, att, out });
    if (over) voice(f * 2, secs * 0.5, { v: v * k * over, at, att, out });
  }
  if (st.bass) voice(mtf(st.bass), beat * 1.6, { type: 'sawtooth', v: 0.06, at, att: 0.015, out });
  if (st.hit === 'X') voice(110, 0.26, { v: 0.13, slide: -65, at, att: 0.006, out });
  else if (st.hit === 'x') voice(95, 0.2, { v: 0.06, slide: -45, at, att: 0.008, out });
  else if (st.hit === 'h') noise(0.12, 0.012, 2000, 900, at, out);
}

export function musicTick() {
  if (!AC) return;
  if (!game.music || !curSong) return fadeSong(0.6);
  const s = SONGS[curSong],
    beat = 60 / s.bpm / 2,
    now = AC.currentTime;
  if (!songBus) {
    songBus = AC.createGain();
    songBus.gain.value = 0.7 * (s.vol || 1);
    songBus.connect(bus.music);
  }
  // Nach einer Pause (App im Hintergrund, Musik aus) hier weitermachen, nichts nachholen
  if (songT < now) songT = now + 0.08;
  while (songT < now + 0.3) {
    playStep(s, stepOf(curSong, songI), songT - now, beat);
    songT += beat;
    songI++;
  }
}
