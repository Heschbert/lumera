/**
 * Einstellungen (unabhängig vom Spielstand, gelten für alle Speicherplätze).
 * Wie der Spielstand werden sie beim Laden geprüft.
 */
const SETTINGS_KEY = 'lumera-settings';

/**
 * Schwierigkeitsgrade. dmg: Schaden an Lio · hp: Lebenskraft aller Gegner · sp: Tempo der Gegner ·
 * heart: Herzen als Beute · revive: Leben nach dem Fallen · xp: Erfahrung.
 */
export const DIFFICULTIES = {
  easy: {
    name: 'Entspannt',
    dmg: 0.5,
    hp: 0.7,
    sp: 0.85,
    heart: 1.6,
    revive: 1,
    xp: 1,
    desc: 'Für die Geschichte: Gegner sind schwächer und langsamer, es gibt mehr Herzen, nach dem Fallen stehst du mit vollem Leben auf.',
  },
  normal: {
    name: 'Normal',
    dmg: 1,
    hp: 1,
    sp: 1,
    heart: 1,
    revive: 0.5,
    xp: 1,
    desc: 'Wie gedacht: Kämpfe fordern dich, Herzen und Tränke reichen, wenn du aufpasst.',
  },
  hard: {
    name: 'Heldenhaft',
    dmg: 1.7,
    hp: 1.4,
    sp: 1.15,
    heart: 0.5,
    revive: 0.25,
    xp: 1.25,
    desc: 'Für Mutige: Gegner treffen härter, halten mehr aus und sind schneller. Kaum Herzen, nach dem Fallen nur ein Viertel Leben – dafür mehr Erfahrung.',
  },
};

/** Werte der eingestellten Schwierigkeit. */
export const diff = () => DIFFICULTIES[settings.diff] || DIFFICULTIES.normal;
export const BUTTON_SIZES = { s: 'Klein', m: 'Mittel', l: 'Groß' };

const defaultSettings = () => ({
  music: 0.8,
  sfx: 0.8,
  btn: 'm',
  diff: 'normal',
  hints: true,
  /** Wahl unter Zeitdruck (#86): ein schrumpfender Balken in Gefahrenmomenten. */
  timed: true,
  goal: true,
  arrow: true, // Zielpfeil; aus = „Frei erkunden“
  dev: false,
});

/** Aktuelle Einstellungen. */
export const settings = defaultSettings();

const vol = (v, d) => (typeof v === 'number' && v >= 0 && v <= 1 ? Math.round(v * 10) / 10 : d);

export function sanitizeSettings(raw) {
  const d = defaultSettings();
  if (!raw || typeof raw !== 'object') return d;
  return {
    music: vol(raw.music, d.music),
    sfx: vol(raw.sfx, d.sfx),
    btn: Object.hasOwn(BUTTON_SIZES, raw.btn) ? raw.btn : d.btn,
    diff: Object.hasOwn(DIFFICULTIES, raw.diff) ? raw.diff : d.diff,
    hints: typeof raw.hints === 'boolean' ? raw.hints : d.hints,
    timed: typeof raw.timed === 'boolean' ? raw.timed : d.timed,
    goal: typeof raw.goal === 'boolean' ? raw.goal : d.goal,
    arrow: typeof raw.arrow === 'boolean' ? raw.arrow : d.arrow,
    dev: raw.dev === true,
  };
}

export function loadSettings() {
  try {
    Object.assign(settings, sanitizeSettings(JSON.parse(localStorage.getItem(SETTINGS_KEY))));
  } catch {
    /* Standardwerte behalten */
  }
  return settings;
}

export function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* ohne Speichern weiter */
  }
}
