/** Gemeinsamer, veränderlicher Spielzustand. Einzige Stelle für geteilte Laufzeitdaten. */
export const game = {
  /** Aktiver Speicherplatz (1–3). */
  slot: 1,
  S: undefined,
  /** Im Menü angetippte Aufgabe: der Zielpfeil zeigt zu ihrem Schritt (#44). */
  pin: null,
  music: true,
  hs: 0,
  flash: 0,
  night: 0, // Nacht der Leere (Kapitel 0): erzwungene Dunkelheit
  goalCalm: false, // Zielanzeige und Pfeil sind blass (ui/goal.js)
  talkTo: null, // wen Lio angesprochen hat, solange das Gespräch läuft (game/camera.js)
  camFocus: null, // Blickziel der Kamera während eines Dialogs ({x, y} in Pixeln), endet mit dem Dialog
  aldrenDown: 0, // Aldren liegt am Boden (Zwischensequenz)
  clouds: null,
  state: 'title',
  world: null,
  over: null, // Oberwelt der aktuellen Epoche
  home: null, // Lumera (Mittelalter), die Ursprungswelt
  epw: {}, // bereits erzeugte Oberwelten anderer Epochen
  P: null,
  ents: [],
  comp: null, // aktiver Begleiter in der Welt (entities/companion.js)
  shots: [],
  parts: [],
  pick: [],
  bombsA: [],
  floats: [],
  cam: { x: 0, y: 0 },
  room: null,
  roomCam: null,
  shake: 0,
  tipsy: 0, // Sekunden Schwanken nach einem Krug in der BEIZ
  fade: 0,
  fadeDir: 0,
  fadeCb: null,
  fadeSlow: 0, // langsame Blende einer Szene (game/beat.js)
  fadeHold: 0,
  beats: [], // Atempausen {t, fn}
  glides: [], // laufende Wege und Blenden von Figuren
  banner: null,
  tm: 0,
  shutTiles: null,
  shutPend: false,
  boss: null,
  lastDun: null,
  miniC: null,
};
