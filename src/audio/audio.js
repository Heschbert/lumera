/** Klang: Soundeffekte und Musik, komplett mit der Web Audio API erzeugt (keine Audiodateien). */
import { game } from '../core/state.js';

let AC = null,
  curSong = null,
  songT = 0,
  songI = 0,
  master = null;
/** Getrennte Lautstärke für Musik und Effekte (siehe Einstellungen). */
const bus = { music: null, sfx: null };
const vol = { music: 0.8, sfx: 0.8 };

/** Setzt die Lautstärken (0–1). Wirkt sofort, auch vor dem ersten Ton. */
export function setVolumes(music, effects) {
  vol.music = music;
  vol.sfx = effects;
  if (bus.music) bus.music.gain.value = music;
  if (bus.sfx) bus.sfx.gain.value = effects;
}

export function audio() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      master = AC.createGain();
      master.gain.value = 1;
      master.connect(AC.destination);
      for (const k of ['music', 'sfx']) {
        bus[k] = AC.createGain();
        bus[k].gain.value = vol[k];
        bus[k].connect(master);
      }
    } catch {
      /* Kein Web Audio verfügbar: Spiel läuft stumm. */
    }
  }
  if (AC && AC.state === 'suspended') AC.resume();
}

export function tone(f, d, type = 'square', v = 0.05, slide = 0, at = 0, to = 'sfx') {
  if (!AC) return;
  const t = AC.currentTime + at,
    o = AC.createOscillator(),
    gn = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
  gn.gain.setValueAtTime(v, t);
  gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(gn);
  gn.connect(bus[to]);
  o.start(t);
  o.stop(t + d + 0.02);
}

/** Miras vier Töne (Story S1): das Lied, das überall auftaucht, wo es nicht sein dürfte. */
const HUM = [659, 784, 880, 587];
/** Summt `n` der vier Töne, ab Ton `from`. */
export function hum(n = 4, v = 0.05, from = 0) {
  for (let k = 0; k < n; k++) {
    const f = HUM[(from + k) % 4];
    tone(f, 0.75, 'sine', v, 0, k * 0.42);
    tone(f / 2, 0.75, 'triangle', v * 0.35, 0, k * 0.42);
  }
}

export function noise(d, v = 0.15, f = 800) {
  if (!AC) return;
  const b = AC.createBuffer(1, AC.sampleRate * d, AC.sampleRate),
    a = b.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length);
  const s = AC.createBufferSource(),
    fl = AC.createBiquadFilter(),
    gn = AC.createGain();
  fl.type = 'lowpass';
  fl.frequency.value = f;
  gn.gain.value = v;
  s.buffer = b;
  s.connect(fl);
  fl.connect(gn);
  gn.connect(bus.sfx);
  s.start();
}

const mtf = (m) => 440 * 2 ** ((m - 69) / 12);

export const sfx = {
  sword: () => noise(0.12, 0.08, 3000),
  hit: () => {
    tone(220, 0.1, 'square', 0.06, -120);
    noise(0.06, 0.08, 2000);
  },
  hurt: () => tone(300, 0.25, 'sawtooth', 0.06, -200),
  pick: () => {
    tone(880, 0.06, 'square', 0.04);
    tone(1320, 0.08, 'square', 0.04, 0, 0.06);
  },
  heart: () => {
    tone(660, 0.08, 'triangle', 0.08);
    tone(990, 0.12, 'triangle', 0.08, 0, 0.08);
  },
  chest: () =>
    [0, 4, 7, 12, 16].forEach((n, i) => tone(mtf(72 + n), 0.18, 'triangle', 0.07, 0, i * 0.09)),
  secret: () =>
    [67, 66, 63, 57, 56, 64, 68, 72].forEach((n, i) =>
      tone(mtf(n + 5), 0.14, 'square', 0.035, 0, i * 0.1),
    ),
  door: () => {
    tone(120, 0.3, 'sawtooth', 0.06, -40);
    noise(0.3, 0.1, 400);
  },
  bomb: () => {
    noise(0.6, 0.35, 500);
    tone(80, 0.5, 'sine', 0.2, -50);
  },
  bow: () => tone(500, 0.12, 'triangle', 0.06, 400),
  enemyDie: () => {
    tone(400, 0.15, 'square', 0.05, -300);
    noise(0.1, 0.06, 1200);
  },
  talk: () => tone(520 + Math.random() * 80, 0.03, 'square', 0.02),
  // Lio fällt: tiefer, sinkender Klang, Rauschen, ein letzter hoher Ton (#95)
  die: () => {
    tone(220, 1.4, 'sawtooth', 0.07, -170);
    tone(110, 2, 'triangle', 0.09, -70, 0.1);
    noise(0.8, 0.12, 300);
    tone(1320, 0.9, 'sine', 0.025, -900, 0.6);
  },
  boss: () => {
    tone(110, 0.6, 'sawtooth', 0.08, -30);
    tone(116, 0.6, 'sawtooth', 0.06, -30);
  },
  flame: () =>
    [60, 64, 67, 72, 76, 79, 84].forEach((n, i) =>
      tone(mtf(n), 0.4, 'triangle', 0.06, 0, i * 0.12),
    ),
  place: () => tone(200, 0.08, 'square', 0.05),
  quest: () => {
    [67, 72, 76].forEach((n, i) => tone(mtf(n), 0.16, 'square', 0.04, 0, i * 0.11));
    tone(mtf(79), 0.6, 'triangle', 0.07, 0, 0.33);
    tone(mtf(84), 0.6, 'triangle', 0.04, 0, 0.33);
  },
  bark: () => {
    tone(420, 0.07, 'square', 0.05, -160);
    tone(380, 0.08, 'square', 0.045, -140, 0.12);
  },
  whine: () => tone(900, 0.25, 'triangle', 0.03, -300),
  pet: () => [76, 79, 84].forEach((n, i) => tone(mtf(n), 0.1, 'triangle', 0.035, 0, i * 0.07)),
  step: () => [72, 79].forEach((n, i) => tone(mtf(n), 0.14, 'triangle', 0.05, 0, i * 0.09)),
};

const SONGS = {
  over: {
    bpm: 112,
    mel: [
      [74, 2],
      [78, 1],
      [81, 1],
      [83, 2],
      [81, 1],
      [78, 1],
      [76, 2],
      [78, 1],
      [74, 1],
      [73, 4],
      [71, 2],
      [74, 1],
      [78, 1],
      [79, 2],
      [78, 1],
      [76, 1],
      [74, 3],
      [76, 1],
      [78, 4],
      [74, 2],
      [78, 1],
      [81, 1],
      [86, 2],
      [85, 1],
      [83, 1],
      [81, 2],
      [83, 1],
      [79, 1],
      [78, 4],
      [76, 2],
      [79, 1],
      [83, 1],
      [81, 2],
      [78, 1],
      [76, 1],
      [74, 6],
      [0, 2],
    ],
    bass: [50, 50, 47, 47, 43, 43, 45, 45],
    w: 'triangle',
  },
  dun: {
    bpm: 84,
    mel: [
      [69, 2],
      [72, 2],
      [76, 3],
      [75, 1],
      [74, 2],
      [72, 2],
      [71, 4],
      [69, 2],
      [71, 2],
      [72, 3],
      [74, 1],
      [71, 4],
      [0, 4],
    ],
    bass: [45, 45, 41, 41, 43, 43, 40, 40],
    w: 'square',
  },
  boss: {
    bpm: 150,
    mel: [
      [64, 1],
      [67, 1],
      [70, 1],
      [67, 1],
      [64, 1],
      [67, 1],
      [71, 2],
      [63, 1],
      [66, 1],
      [69, 1],
      [66, 1],
      [63, 1],
      [66, 1],
      [70, 2],
    ],
    bass: [40, 40, 40, 40, 39, 39, 39, 39],
    w: 'square',
  },
  vil: {
    bpm: 96,
    mel: [
      [79, 2],
      [76, 1],
      [74, 1],
      [76, 2],
      [79, 2],
      [81, 2],
      [79, 1],
      [76, 1],
      [74, 4],
      [72, 2],
      [74, 1],
      [76, 1],
      [79, 2],
      [76, 2],
      [74, 2],
      [72, 1],
      [74, 1],
      [72, 4],
    ],
    bass: [48, 48, 45, 45, 41, 41, 43, 43],
    w: 'triangle',
  },
  // Steinzeit: Trommeln und einfache Melodie
  stone: {
    bpm: 96,
    kick: true,
    mel: [
      [62, 2],
      [65, 1],
      [67, 1],
      [69, 2],
      [67, 2],
      [65, 1],
      [62, 1],
      [60, 2],
      [62, 4],
      [69, 2],
      [72, 1],
      [69, 1],
      [67, 2],
      [65, 2],
      [67, 1],
      [65, 1],
      [62, 2],
      [62, 4],
    ],
    bass: [38, 38, 36, 38],
    w: 'triangle',
  },
  // Antike: Leier-Melodie in Moll
  anti: {
    bpm: 104,
    mel: [
      [69, 2],
      [71, 1],
      [72, 1],
      [76, 2],
      [74, 1],
      [72, 1],
      [71, 2],
      [69, 2],
      [64, 4],
      [65, 2],
      [68, 1],
      [69, 1],
      [71, 2],
      [72, 1],
      [71, 1],
      [68, 2],
      [69, 6],
    ],
    bass: [45, 45, 41, 40],
    w: 'triangle',
  },
  // Seefahrt: Seemannslied im Dreiertakt
  sea: {
    bpm: 132,
    mel: [
      [67, 2],
      [72, 1],
      [72, 2],
      [74, 1],
      [76, 2],
      [74, 1],
      [72, 3],
      [69, 2],
      [71, 1],
      [72, 2],
      [71, 1],
      [67, 3],
      [67, 2],
      [72, 1],
      [72, 2],
      [74, 1],
      [76, 2],
      [79, 1],
      [77, 3],
      [76, 2],
      [74, 1],
      [72, 6],
    ],
    bass: [48, 43, 45, 43],
    w: 'square',
  },
  // Zukunft: schwebende Arpeggien zwischen den Sternen
  space: {
    bpm: 96,
    mel: [
      [64, 1],
      [67, 1],
      [71, 1],
      [74, 1],
      [76, 2],
      [74, 1],
      [71, 1],
      [72, 1],
      [76, 1],
      [79, 2],
      [78, 2],
      [0, 1],
      [71, 1],
      [74, 1],
      [78, 1],
      [81, 2],
      [79, 1],
      [76, 1],
      [74, 2],
      [71, 4],
    ],
    bass: [40, 36, 43, 38],
    w: 'triangle',
  },
  // Moderne: Synthpop mit treibender Bassdrum
  city: {
    bpm: 120,
    kick: true,
    mel: [
      [69, 1],
      [72, 1],
      [76, 2],
      [74, 1],
      [72, 1],
      [69, 2],
      [67, 1],
      [69, 1],
      [72, 2],
      [71, 2],
      [0, 2],
      [69, 1],
      [72, 1],
      [76, 2],
      [79, 2],
      [77, 1],
      [76, 1],
      [74, 2],
      [72, 4],
    ],
    bass: [45, 41, 36, 43],
    w: 'sawtooth',
  },
  // Zwanziger: swingender Ragtime
  elec: {
    bpm: 144,
    kick: true,
    mel: [
      [72, 1],
      [76, 1],
      [79, 1],
      [76, 1],
      [81, 2],
      [79, 1],
      [0, 1],
      [77, 1],
      [74, 1],
      [71, 1],
      [74, 1],
      [72, 2],
      [0, 2],
      [72, 1],
      [74, 1],
      [75, 1],
      [76, 1],
      [79, 1],
      [76, 1],
      [74, 1],
      [72, 1],
      [67, 2],
      [69, 1],
      [71, 1],
      [72, 4],
    ],
    bass: [48, 45, 41, 43],
    w: 'triangle',
  },
  // Industrie: stampfender Maschinentakt
  steam: {
    bpm: 112,
    kick: true,
    mel: [
      [62, 1],
      [65, 1],
      [69, 1],
      [65, 1],
      [67, 2],
      [65, 1],
      [64, 1],
      [62, 2],
      [0, 1],
      [69, 1],
      [70, 1],
      [69, 1],
      [67, 1],
      [65, 1],
      [64, 2],
      [62, 1],
      [61, 1],
      [62, 4],
    ],
    bass: [38, 38, 34, 33],
    w: 'square',
  },
  // BEIZ: Club-Musik mit Bassdrum auf jedem Schlag
  club: {
    bpm: 124,
    kick: true,
    mel: [
      [69, 1],
      [0, 1],
      [72, 1],
      [69, 1],
      [0, 1],
      [76, 1],
      [74, 1],
      [72, 1],
      [69, 1],
      [0, 1],
      [72, 1],
      [74, 1],
      [0, 1],
      [72, 1],
      [69, 2],
    ],
    bass: [45, 45, 48, 43],
    w: 'square',
  },
  club2: {
    bpm: 118,
    kick: true,
    mel: [
      [57, 2],
      [0, 2],
      [57, 1],
      [60, 1],
      [0, 2],
      [55, 2],
      [0, 2],
      [55, 1],
      [53, 1],
      [0, 2],
    ],
    bass: [33, 33, 31, 29],
    w: 'sawtooth',
  },
  // Preise aus der BEIZ-Vitrine (#119): „Sperrstunde“ und „Dale, Mark“
  club3: {
    bpm: 132,
    kick: true,
    mel: [
      [62, 1],
      [65, 1],
      [69, 1],
      [74, 1],
      [72, 1],
      [69, 1],
      [65, 2],
      [60, 1],
      [64, 1],
      [67, 1],
      [72, 1],
      [70, 1],
      [67, 1],
      [64, 2],
    ],
    bass: [38, 38, 36, 34],
    w: 'sawtooth',
  },
  club4: {
    bpm: 96,
    kick: true,
    mel: [
      [71, 1],
      [0, 1],
      [71, 1],
      [74, 1],
      [0, 1],
      [76, 1],
      [74, 1],
      [71, 1],
      [69, 1],
      [0, 1],
      [69, 1],
      [71, 1],
      [0, 1],
      [67, 1],
      [64, 2],
    ],
    bass: [40, 40, 45, 43],
    w: 'square',
  },
};

export function playSong(k) {
  if (curSong === k) return;
  curSong = k;
  songI = 0;
  songT = AC ? AC.currentTime + 0.1 : 0;
}

export function musicTick() {
  if (!AC || !game.music || !curSong) return;
  const s = SONGS[curSong],
    beat = 60 / s.bpm / 2;
  while (songT < AC.currentTime + 0.3) {
    const n = s.mel[songI % s.mel.length];
    if (n[0])
      tone(
        mtf(n[0]),
        n[1] * beat * 0.9,
        s.w,
        curSong === 'boss' ? 0.03 : 0.035,
        0,
        songT - AC.currentTime,
        'music',
      );
    const tot = s.mel.reduce((a, b) => a + b[1], 0);
    let pos = 0;
    for (let i = 0; i < songI % s.mel.length; i++) pos += s.mel[i][1];
    if (s.kick && pos % 2 === 0)
      tone(120, 0.14, 'sine', 0.09, -80, songT - AC.currentTime, 'music');
    if (pos % 4 === 0) {
      const bi = Math.floor((pos + Math.floor(songI / s.mel.length) * tot) / 4) % s.bass.length;
      tone(mtf(s.bass[bi]), beat * 3.6, 'triangle', 0.05, 0, songT - AC.currentTime, 'music');
    }
    songT += n[1] * beat;
    songI++;
  }
}
