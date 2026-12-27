/**
 * Vorspann eines neuen Spiels: kein Text auf Schwarz, sondern sechs kurze Einstellungen in der echten Welt von Lumera.
 * Die letzte endet genau dort, wo das Spiel beginnt: Die Kamera gleitet vom Leuchtturm zu Lio, die Kinobalken gehen
 * auf, Mira ruft – und der Spieler hat die Steuerung.
 *
 * `game.opening` hält den Stand (`i` Einstellung, `t` Sekunden darin), `game.state` ist so lange 'cine'. Gezeichnet in
 * `render/opening.js`, Tippen und „Überspringen“ in `ui/opening.js`.
 */
import { hum, noise, playScene, playSong, sfx, tone } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { game } from '../core/state.js';
import { isPortrait } from '../input/input.js';
import { VH, VW } from '../render/view.js';
import { clampCam } from './camera.js';

const ALDREN = { id: 'aldren', col: '#2f4a6e', hair: '#e6e6e6' };
const MIRA = { id: 'miraO', col: '#c8566a', hair: '#8a4a22', kid: 1 };
const LIO = { id: 'lioO', col: '#2a9a8a', hair: '#7a4a22', kid: 1 };

/** Hier liegt Mira im Schnee (Felder), ab Sekunde `at`: Eben war dort nur Schnee. Keine Spur führt hin, die Flocken steigen über ihr auf. */
export const SNOW_GIRL = { x: 33, y: 66.6, at: 5.4 };

/**
 * dur: Sekunden · song: Musik (audio/songs.js) · cam: Blickmitte von → nach (Felder) · night, dusk: Licht · weather: rain | snow
 * text: [ab Sekunde, Satz] · cast: Figuren mit `path` [ab, bis, x0, y0, x1, y1] · at: [Sekunde, Ereignis]
 */
export const SHOTS = [
  {
    id: 'boat',
    dur: 12.5,
    song: 'storm',
    cam: [15, 63.5, 24, 67.5],
    night: 1.15,
    weather: 'rain',
    text: [
      [0.8, 'Vor fünfzehn Jahren gab der Sturm ein Boot her, das in keinem Hafen fehlte.'],
      [6.8, 'Darin schlief ein Junge, als wäre es still.'],
    ],
    cast: [{ ...ALDREN, path: [5.5, 11.2, 37, 67.6, 30.4, 68.4] }],
    at: [
      [2.2, () => bolt()],
      [2.8, () => noise(1.8, 0.14, 160)],
      // der letzte Blitz: Sein Weiß wird zum Schnee der nächsten Einstellung
      [12.1, () => noise(2.4, 0.16, 140)],
    ],
  },
  {
    id: 'winter',
    dur: 11.5,
    song: 'snow',
    // beginnt am selben Fleck wie der Sturm endet; das Boot liegt noch da, eingeschneit
    cam: [24, 67.5, 33, 67.4],
    night: 0.95,
    weather: 'snow',
    text: [
      [1.2, 'Dreizehn Winter gab das Meer nichts mehr her.'],
      [5.8, 'Dann lag sie da, mitten im unberührten Schnee, und summte.'],
    ],
    cast: [
      { ...MIRA, x: -20, y: SNOW_GIRL.y, pose: 'lie' },
      { ...ALDREN, path: [5.9, 10.6, 42, 65.4, 36.8, 65.9] },
      { ...LIO, path: [5.7, 9.4, 41, 66.8, 34.7, 66.7] },
    ],
    at: [
      [4.4, () => tone(880, 1.4, 'sine', 0.03, 440)],
      [SNOW_GIRL.at, () => (game.world.npcs.find((n) => n.id === 'miraO').x = SNOW_GIRL.x)],
      [5.8, () => hum(4.6, 0.05)],
      [9.5, () => (game.world.npcs.find((n) => n.id === 'lioO').pose = 'kneel')],
    ],
  },
  {
    id: 'light',
    dur: 11.5,
    song: 'home',
    cam: [31.5, 52.5, 31.5, 62],
    night: 0.62,
    dusk: 1,
    text: [
      [1.2, 'Meister Aldren fragte nicht. Er gab ihnen Namen: Lio und Mira.'],
      [6, '„Solange hier oben Feuer brennt“, sagte er, „findet euch das Dunkel nicht.“'],
    ],
    cast: [
      { ...ALDREN, x: 34, y: 61 },
      { ...LIO, x: 32.7, y: 61.1 },
      { ...MIRA, x: 30.4, y: 61.1 },
    ],
    at: [[0.4, () => sfx.flame()]],
  },
  {
    id: 'grey',
    dur: 11,
    song: 'dread',
    cam: [25, 64.5, 18, 66.5],
    night: 0.2,
    text: [
      [1.2, 'Seit einer Woche treibt Grau auf dem Meer.'],
      [5, 'Wer hindurchfährt, kommt heim und weiß nicht mehr, zu wem.'],
    ],
    cast: [],
    at: [
      [0.3, () => tone(70, 3, 'sine', 0.05, -12)],
      [4, () => tone(62, 4, 'sine', 0.06, -14)],
      [8.6, () => (bolt(), noise(0.5, 0.1, 300), tone(48, 1.8, 'sawtooth', 0.05, -10))],
    ],
  },
  {
    id: 'title',
    dur: 5,
    cam: [18, 66.5, 18, 66.5],
    night: 1.3,
    text: [],
    cast: [],
    at: [
      [
        0.5,
        () => (
          sfx.flame(),
          tone(220, 1.6, 'triangle', 0.05, 0),
          tone(330, 1.6, 'triangle', 0.04, 0, 0.12)
        ),
      ],
    ],
  },
  { id: 'morning', dur: 5, cam: [31.5, 53, 0, 0], night: 0, text: [], live: 1, at: [] },
];

export const openingOn = () => game.state === 'cine' && !!game.opening;

function bolt() {
  game.flash = Math.max(game.flash || 0, 0.45);
  game.opening.bolt = 0.5;
}

/** Vorspann starten; `done` läuft, sobald der Spieler steuert. */
export function startOpening(done) {
  const w = game.world;
  game.opening = { i: 0, t: 0, done, npcs: w.npcs, p: { x: game.P.x, y: game.P.y }, bolt: 0 };
  game.state = 'cine';
  playScene(null);
  enter(0);
}

function enter(i) {
  const o = game.opening,
    s = SHOTS[i],
    w = game.world;
  Object.assign(o, { i, t: 0, id: s.id, fired: 0, bolt: 0 });
  game.night = s.night;
  game.dusk = s.dusk || 0;
  game.P.x = o.p.x;
  game.P.y = o.p.y;
  if (s.live) {
    // Der Morgen, an dem das Spiel beginnt: echte Bewohner, echter Lio
    w.npcs = o.npcs;
    game.heroHide = 0;
    game.flash = 0.35;
    game.P.dir = 0;
    clampCam(true);
    o.to = { x: game.cam.x, y: game.cam.y };
    o.mira = w.npcs.find((n) => n.id === 'mira');
    o.home = o.mira && { x: o.mira.x, y: o.mira.y };
    playSong('vil');
  } else {
    w.npcs = s.cast.map((c) => ({
      ...c,
      x: c.path ? c.path[2] : c.x,
      y: c.path ? c.path[3] : c.y,
    }));
    game.heroHide = 1;
    playSong(s.song || null);
  }
  place(0);
}

const ease = (k) => k * k * (3 - 2 * k);

/** Kamera und Figuren an die Zeit der Einstellung setzen. */
function place(dt) {
  const o = game.opening,
    s = SHOTS[o.i],
    k = ease(Math.min(1, o.t / s.dur)),
    W = game.world.w * TS,
    H = game.world.h * TS;
  const [x0, y0, x1, y1] = s.cam;
  const ax = x0 * TS - VW / 2,
    ay = y0 * TS - VH / 2,
    bx = s.live ? o.to.x : x1 * TS - VW / 2,
    by = s.live ? o.to.y : y1 * TS - VH / 2;
  game.cam.x = Math.max(0, Math.min(W - VW, ax + (bx - ax) * k));
  game.cam.y = Math.max(0, Math.min(H - VH, ay + (by - ay) * k));
  if (s.live) {
    // Mira kommt angerannt
    const m = o.mira;
    if (!m) return;
    const q = Math.min(1, Math.max(0, (o.t - 1.4) / 2.2));
    m.x = 41 + (o.home.x - 41) * q;
    m.y = 65.4 + (o.home.y - 65.4) * q;
    m.walk = q > 0 && q < 1 ? 1 : 0;
    return;
  }
  for (const n of game.world.npcs) {
    if (!n.path) continue;
    const [a, b, px, py, qx, qy] = n.path,
      q = Math.min(1, Math.max(0, (o.t - a) / (b - a)));
    n.x = px + (qx - px) * q;
    n.y = py + (qy - py) * q;
    n.walk = q > 0 && q < 1 ? 1 : 0;
  }
  // Im Sturm liegt Lios Licht im Boot (die Laterne am Bug), sonst weit weg
  const b = o.id === 'boat' ? boatAt(o.t) : null;
  game.P.x = b ? b.x : -400;
  game.P.y = b ? b.y : -400;
  void dt;
}

/** Wo das Boot in der Sturmnacht gerade treibt (Weltkoordinaten). */
export function boatAt(t) {
  const k = ease(Math.min(1, t / 11.8));
  return {
    x: (9 + 18.4 * k) * TS,
    y: (63.5 + 4.9 * k) * TS + Math.sin(t * 2.4) * 3,
    a: Math.sin(t * 2.1) * 0.12,
  };
}

/** Jedes Bild (aus main.js, statt `update`). */
export function openingTick(dt) {
  const o = game.opening;
  if (isPortrait()) return; // hochkant liegt der Drehhinweis darüber
  game.tm += dt;
  o.t += dt;
  if (o.bolt > 0) o.bolt -= dt;
  const s = SHOTS[o.i];
  while (o.fired < s.at.length && o.t >= s.at[o.fired][0]) s.at[o.fired++][1]();
  if (o.t >= s.dur) return nextShot();
  place(dt);
}

/** Nächste Einstellung (Zeit um oder angetippt). */
export function nextShot() {
  const o = game.opening;
  if (!o) return;
  if (o.i + 1 < SHOTS.length) enter(o.i + 1);
  else endOpening();
}

/** Vorspann beenden, auch mittendrin: alles zurück an seinen Platz, der Spieler übernimmt. */
export function endOpening() {
  const o = game.opening;
  if (!o) return;
  game.world.npcs = o.npcs;
  const m = o.npcs.find((n) => n.id === 'mira');
  if (m && o.home) Object.assign(m, o.home, { walk: 0 });
  const live = SHOTS[o.i].live;
  Object.assign(game.P, { x: o.p.x, y: o.p.y, dir: 0 });
  game.opening = null;
  game.night = game.dusk = 0;
  game.heroHide = 0;
  game.state = 'play';
  if (!live) {
    game.flash = 0.6;
    clampCam(true);
    playSong('vil');
  }
  o.done && o.done();
}
