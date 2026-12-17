/**
 * Einstellungen (unabhängig vom Spielstand, gelten für alle Speicherplätze).
 * Wie der Spielstand werden sie beim Laden geprüft.
 */
export const SETTINGS_KEY = 'lumera-settings';

export const DIFFICULTIES = {
  easy: { name: 'Entspannt', dmg: 0.5 },
  normal: { name: 'Normal', dmg: 1 },
  hard: { name: 'Heldenhaft', dmg: 1.5 },
};
export const BUTTON_SIZES = { s: 'Klein', m: 'Mittel', l: 'Groß' };

export const defaultSettings = () => ({
  music: 0.8,
  sfx: 0.8,
  btn: 'm',
  diff: 'normal',
  hints: true,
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
