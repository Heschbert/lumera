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
  /** Musik einer Szene: geht vor, bis sie endet. `null` keine, '' Stille. */
  scene = null,
  playing = null,
  songT = 0,
  songI = 0,
  /** Eigener Regler je laufendem Stück, damit es beim Wechsel ausklingt statt abzureißen. */
  songBus = null,
  hiss = null;
/** Getrennte Lautstärke für Musik und Effekte (siehe Einstellungen). */
const bus = { music: null, sfx: null, fight: null };
const vol = { music: 0.8, sfx: 0.8 };
/** Der Kampf hat einen eigenen, helleren und trockeneren Weg, damit Treffer über der Bossmusik stehen. */
const FIGHT = 1.5;
const lps = {};
let ducker = null;
/** Obergrenze der Höhen und Hallanteil je Bus. */
const CUT = { music: 1500, sfx: 1900, fight: 3400 };
const WET = { music: 0.4, sfx: 0.16, fight: 0.07 };
const WAVES = {};

/** Setzt die Lautstärken (0–1). Wirkt sofort, auch vor dem ersten Ton. */
export function setVolumes(music, effects) {
  vol.music = music;
  vol.sfx = effects;
  if (bus.music) bus.music.gain.value = music;
  if (bus.sfx) {
    bus.sfx.gain.value = effects;
    bus.fight.gain.value = effects * FIGHT;
  }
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
  for (const k of ['music', 'sfx', 'fight']) {
    const lp = AC.createBiquadFilter(),
      wet = AC.createGain();
    lp.type = 'lowpass';
    lp.frequency.value = CUT[k];
    lp.Q.value = 0.4;
    wet.gain.value = WET[k];
    bus[k] = AC.createGain();
    bus[k].gain.value = vol[k] ?? vol.sfx * FIGHT;
    lps[k] = lp;
    if (k === 'music') {
      ducker = AC.createGain();
      bus[k].connect(ducker);
      ducker.connect(lp);
    } else bus[k].connect(lp);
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

/** Musik kurz zurücknehmen, damit ein großer Moment wirkt. */
function duck(depth, secs) {
  const t = AC.currentTime,
    g = ducker.gain;
  g.cancelScheduledValues(t);
  g.setTargetAtTime(depth, t, 0.03);
  g.setTargetAtTime(1, t + secs, 0.35);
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
export function noise(d, v = 0.15, f = 800, to = f * 0.5, at = 0, out = bus.sfx, att = 0.012) {
  if (!AC) return;
  const t = AC.currentTime + at,
    s = AC.createBufferSource(),
    fl = AC.createBiquadFilter(),
    gn = AC.createGain();
  s.buffer = hiss;
  s.loop = true;
  fl.type = 'lowpass';
  fl.frequency.setValueAtTime(Math.min(f, 4000), t);
  fl.frequency.exponentialRampToValueAtTime(Math.max(60, Math.min(to, 4000)), t + d);
  gn.gain.setValueAtTime(0.0001, t);
  gn.gain.linearRampToValueAtTime(v, t + Math.min(att, d * 0.6));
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
  // Drei Schläge, drei Klänge: hin, zurück, und der dritte holt weit aus
  sword: (c = 0) => {
    const out = bus.fight;
    if (c === 2) {
      noise(0.26, 0.15, 900, vary(2600, 0.1), 0, out, 0.09);
      voice(150, 0.24, { type: 'triangle', v: 0.06, slide: 70, att: 0.08, out });
    } else noise(0.15, 0.12, vary(c ? 2300 : 1800, 0.12), c ? 700 : 450, 0, out, 0.03);
  },
  /**
   * Treffer: Anschlag (hell, sehr kurz) + Körper (Druck) + Nachklang, je nach Wucht.
   * kb > 1: dritter Schlag oder Rundumschlag · crit: ein klarer Ton obendrauf · boss: tiefer Körper · armor: prallt ab
   */
  hit: ({ kb = 1, crit, boss, armor } = {}) => {
    const out = bus.fight,
      big = kb > 1;
    if (armor) {
      // Metall: zwei unreine Töne, trocken
      voice(vary(410), 0.16, { type: 'square', v: 0.05, att: 0.002, out });
      voice(vary(587), 0.1, { type: 'triangle', v: 0.045, att: 0.002, out });
      return noise(0.04, 0.09, 3200, 1500, 0, out, 0.002);
    }
    noise(0.035, big ? 0.2 : 0.15, 3600, 1400, 0, out, 0.002);
    noise(big ? 0.16 : 0.09, big ? 0.16 : 0.11, big ? 1100 : 1400, 260, 0.004, out, 0.004);
    voice(vary(boss ? 150 : 190), big ? 0.24 : 0.13, {
      v: big ? 0.24 : 0.17,
      slide: boss ? -95 : -110,
      att: 0.003,
      out,
    });
    voice(vary(boss ? 260 : 340), 0.09, {
      type: 'triangle',
      v: 0.075,
      slide: -170,
      att: 0.003,
      out,
    });
    if (big) voice(72, 0.3, { v: 0.16, slide: -30, at: 0.02, att: 0.01, out });
    if (crit) {
      voice(vary(784, 0.02), 0.34, { type: 'triangle', v: 0.05, at: 0.015, att: 0.004, out });
      voice(vary(1175, 0.02), 0.22, { v: 0.022, at: 0.02, att: 0.004, out });
    }
  },
  /** Lio wird getroffen; `p`: Anteil des Schadens am Leben (0–1). */
  hurt: (p = 0.1) => {
    const out = bus.fight,
      k = Math.min(0.8, 0.45 + p * 2);
    noise(0.05, 0.13 * k, 2400, 700, 0, out, 0.002);
    voice(165, 0.3, { type: 'sawtooth', v: 0.12 * k, slide: -95, att: 0.004, out });
    voice(88, 0.34, { v: 0.2 * k, slide: -40, att: 0.006, out });
    if (p > 0.15) duck(0.45, 0.25);
  },
  /** Ein Gegner holt aus: leise, ansteigend, rechtzeitig vor dem Schlag. */
  wind: (boss) => {
    const out = bus.fight;
    voice(boss ? 110 : 190, boss ? 0.42 : 0.26, {
      type: 'sawtooth',
      v: boss ? 0.08 : 0.035,
      slide: boss ? 90 : 110,
      att: boss ? 0.26 : 0.16,
      out,
    });
    noise(boss ? 0.4 : 0.24, boss ? 0.05 : 0.02, 400, 1500, 0, out, boss ? 0.28 : 0.16);
  },
  /** Rolle: Stoff und Luft. */
  roll: () => {
    noise(0.22, 0.1, 500, 1500, 0, bus.fight, 0.07);
    voice(130, 0.16, { v: 0.06, slide: -45, at: 0.12, out: bus.fight });
  },
  /** Rundumschlag. */
  spin: () => {
    for (const at of [0, 0.11, 0.22]) noise(0.17, 0.12, 900, 2400, at, bus.fight, 0.07);
    voice(140, 0.4, { type: 'triangle', v: 0.07, slide: 110, att: 0.12, out: bus.fight });
  },
  /** Schwachstelle offen, Panzer gebrochen. */
  crack: () => {
    noise(0.05, 0.18, 3800, 1800, 0, bus.fight, 0.002);
    noise(0.3, 0.12, 1800, 300, 0.03, bus.fight);
    run([62, 69, 74], 0.07, 0.5, 0.06);
  },
  /** Der Boss gerät in Zorn. */
  rage: () => {
    duck(0.25, 0.9);
    voice(70, 1.5, { type: 'sawtooth', v: 0.2, slide: 55, att: 0.5, out: bus.fight });
    voice(74.5, 1.5, { type: 'sawtooth', v: 0.14, slide: 58, att: 0.5, out: bus.fight });
    noise(1.4, 0.14, 250, 1600, 0, bus.fight, 0.8);
  },
  /** Der letzte Treffer an einem Boss: Einschlag, Fall, Stille. */
  bossDown: () => {
    duck(0.05, 1.6);
    noise(0.06, 0.24, 3600, 1200, 0, bus.fight, 0.002);
    noise(1.8, 0.2, 900, 90, 0.02, bus.fight);
    voice(98, 2, { type: 'sawtooth', v: 0.18, slide: -62, att: 0.01, out: bus.fight });
    voice(55, 2.2, { v: 0.26, slide: -20, att: 0.02, out: bus.fight });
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
    voice(vary(230), 0.28, { type: 'triangle', v: 0.1, slide: -160, att: 0.004, out: bus.fight });
    noise(0.3, 0.1, 1500, 180, 0.02, bus.fight);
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
    duck(0.4, 0.7);
  },
  flame: () => run([50, 57, 62, 65, 69, 74], 0.17, 1, 0.055),
  // Publikum: dumpfes Raunen, das anschwillt (v 0–1)
  crowd: (v = 1) => {
    noise(1.2 + v, 0.07 * v, 420, 260, 0, bus.sfx, 0.5);
    noise(0.9 + v, 0.04 * v, 900, 500, 0.12, bus.sfx, 0.4);
  },
  // Turmuhr: tiefer, weicher Glockenschlag
  toll: () => {
    tone(98, 2.6, 'sine', 0.11, -3);
    tone(196, 1.8, 'triangle', 0.03, -4);
    tone(262, 1.1, 'sine', 0.015, -4);
  },
  // Lichtbogen: dumpfes Prasseln statt Zischen
  arc: () => {
    noise(0.7, 0.09, 900, 260, 0, bus.sfx, 0.05);
    tone(100, 0.8, 'sawtooth', 0.025, -8);
  },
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
const GAP = {
  talk: 0.13,
  pick: 0.09,
  hit: 0.05,
  sword: 0.06,
  wind: 0.28,
  enemyDie: 0.08,
  bark: 0.4,
  crowd: 0.8,
};
const last = {};
export const sfx = Object.fromEntries(
  Object.entries(SFX).map(([k, play]) => [
    k,
    (...a) => {
      if (!AC) return;
      const t = AC.currentTime;
      if (t - (last[k] ?? -9) < (GAP[k] ?? 0.05)) return;
      last[k] = t;
      play(...a);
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

/** Musik des Ortes. Läuft gerade eine Szene, erklingt sie erst danach. */
export function playSong(k) {
  curSong = k;
}

/** Musik einer Szene (oder '' für Stille); `null` gibt den Ort wieder frei. */
export function playScene(k) {
  scene = k;
}
export const sceneSong = () => scene;

/** Bossmusik nach Bedeutung des Gegners (1–3). Sie endet von selbst mit dem Kampf. */
export const bossSong = (tier) => ['boss', 'boss', 'boss2', 'boss3'][tier] || 'boss';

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
  if (st.bass)
    voice(mtf(st.bass), Math.max(0.2, beat * 1.6), {
      type: 'sawtooth',
      v: 0.06,
      at,
      att: 0.012,
      out,
    });
  if (st.stab)
    for (const n of st.stab)
      voice(mtf(n), 0.26, { type: 'sawtooth', v: 0.028, at, att: 0.02, out });
  if (st.amb) {
    const d = st.bar * beat;
    if (st.amb === 'sea') noise(d * 1.1, 0.075, 260, 900, at, out, d * 0.6);
    else noise(d * 1.3, 0.03, 380, 650, at, out, d * 0.6);
  }
  if (st.hit === 'X') voice(110, 0.26, { v: 0.13, slide: -65, at, att: 0.006, out });
  else if (st.hit === 'x') voice(95, 0.2, { v: 0.06, slide: -45, at, att: 0.008, out });
  else if (st.hit === 's') {
    voice(175, 0.16, { type: 'triangle', v: 0.07, slide: -60, at, att: 0.004, out });
    noise(0.14, 0.06, 1900, 700, at, out, 0.004);
  } else if (st.hit === 'h') noise(0.12, 0.012, 2000, 900, at, out);
}

export function musicTick() {
  if (!AC) return;
  // Kampfmusik gehört zum Kampf: vorbei, sobald keiner mehr läuft
  if (scene?.startsWith('boss') && !game.boss && !game.arena) scene = null;
  const want = scene ?? curSong;
  if (want !== playing) {
    fadeSong(want?.startsWith('boss') ? 0.6 : 1.8);
    playing = want;
    songI = 0;
    songT = 0;
  }
  if (!game.music || !want) return fadeSong(0.8);
  const hot = !!(SONGS[want].hot && game.boss?.p2),
    s = hot ? { ...SONGS[want], ...SONGS[want].hot } : SONGS[want],
    beat = 60 / s.bpm / 2,
    now = AC.currentTime;
  if (!songBus) {
    songBus = AC.createGain();
    songBus.gain.value = 0.7 * (s.vol || 1);
    songBus.connect(bus.music);
  }
  lps.music.frequency.setTargetAtTime((s.open || CUT.music) * (hot ? 1.3 : 1), now, 0.4);
  // Nach einer Pause (App im Hintergrund, Musik aus) hier weitermachen, nichts nachholen
  if (songT < now) songT = now + 0.08;
  while (songT < now + 0.3) {
    playStep(s, stepOf(want, songI, hot), songT - now, beat);
    songT += beat;
    songI++;
  }
}
