/**
 * Ausrüstung und Beute im Stil von Diablo: zehn Ausrüstungsplätze, Gegenstände
 * in fünf Seltenheiten mit zufälligen Eigenschaften, deren Stärke mit der
 * Gegenstandsstufe wächst. Die Namen folgen der Epoche, aus der ein Stück stammt.
 *
 * Ein Gegenstand ist ein schlichtes Objekt (wird so gespeichert):
 * { u: Nummer, s: Art, b: Grundname, n: Name, lv: Stufe, r: Seltenheit, m: { Eigenschaft: Wert } }
 */
import { game } from '../core/state.js';

/** Ausrüstungsplätze in Anzeige-Reihenfolge: [Platz, Bezeichnung, Gegenstandsart]. */
export const SLOTS = [
  ['head', 'Kopf', 'head'],
  ['amulet', 'Amulett', 'amulet'],
  ['weapon', 'Waffe', 'weapon'],
  ['body', 'Rüstung', 'body'],
  ['off', 'Nebenhand', 'off'],
  ['hands', 'Hände', 'hands'],
  ['belt', 'Gürtel', 'belt'],
  ['feet', 'Füße', 'feet'],
  ['ring1', 'Ring', 'ring'],
  ['ring2', 'Ring', 'ring'],
];
export const KINDS = ['head', 'amulet', 'weapon', 'body', 'off', 'hands', 'belt', 'feet', 'ring'];
export const KIND_NAME = {
  head: 'Kopfschutz',
  amulet: 'Amulett',
  weapon: 'Waffe',
  body: 'Rüstung',
  off: 'Nebenhand',
  hands: 'Handschuhe',
  belt: 'Gürtel',
  feet: 'Schuhe',
  ring: 'Ring',
};

export const RARITY = [
  { name: 'Normal', col: '#e8e8e8' },
  { name: 'Magisch', col: '#7aa4ff' },
  { name: 'Selten', col: '#ffd84a' },
  { name: 'Set', col: '#5ae06a' },
  { name: 'Einzigartig', col: '#e8a040' },
];

export const BAG_SIZE = 40;

/** Plätze für Heiltränke: mit Gürtel doppelt so viele. */
export const potMax = (S = game.S) => (S.eq.belt ? 8 : 4);

/**
 * Eigenschaften: Anzeige, Grundwert und ob sie mit der Stufe wachsen.
 * `cap` begrenzt die Summe aller angelegten Teile.
 */
export const MODS = {
  dmg: { txt: (v) => `+${v} % Schwertschaden`, base: 6, scale: 1, suf: 'der Schärfe' },
  rng: { txt: (v) => `+${v} % Pfeil- und Wurfschaden`, base: 6, scale: 1, suf: 'des Schützen' },
  tool: { txt: (v) => `+${v} % Werkzeugschaden`, base: 6, scale: 1, suf: 'des Tüftlers' },
  def: { txt: (v) => `+${v} Abwehr`, base: 3, scale: 1, suf: 'des Schutzes' },
  life: { txt: (v) => `+${v} Leben`, base: 5, scale: 1, suf: 'des Lebens' },
  str: { txt: (v) => `+${v} Stärke`, base: 1.5, scale: 1, suf: 'der Stärke' },
  dex: { txt: (v) => `+${v} Geschick`, base: 1.5, scale: 1, suf: 'der Gewandtheit' },
  vit: { txt: (v) => `+${v} Ausdauer`, base: 1.5, scale: 1, suf: 'der Ausdauer' },
  spi: { txt: (v) => `+${v} Geist`, base: 1.5, scale: 1, suf: 'des Geistes' },
  crit: {
    txt: (v) => `+${v} % kritische Treffer`,
    base: 3,
    scale: 0,
    cap: 30,
    suf: 'der Präzision',
  },
  ls: { txt: (v) => `${v} % Lebensraub`, base: 2, scale: 0, cap: 12, suf: 'des Durstes' },
  spd: { txt: (v) => `+${v} % Lauftempo`, base: 4, scale: 0, cap: 25, suf: 'des Windes' },
  luck: { txt: (v) => `+${v} % bessere Beute`, base: 8, scale: 0, cap: 150, suf: 'des Glücks' },
  regen: { txt: (v) => `+${v} Leben alle 5 Sekunden`, base: 1, scale: 1, suf: 'der Erholung' },
};

/** Welche Eigenschaften auf welcher Art vorkommen können. */
const POOL = {
  weapon: ['dmg', 'str', 'dex', 'crit', 'ls', 'life', 'luck'],
  off: ['def', 'life', 'spi', 'tool', 'rng', 'vit'],
  head: ['def', 'life', 'spi', 'vit', 'luck', 'regen'],
  body: ['def', 'life', 'vit', 'str', 'regen'],
  hands: ['def', 'str', 'dex', 'crit', 'rng', 'tool'],
  belt: ['def', 'life', 'vit', 'regen', 'str'],
  feet: ['def', 'spd', 'dex', 'vit', 'life'],
  amulet: ['str', 'dex', 'vit', 'spi', 'life', 'luck', 'crit', 'ls', 'tool', 'rng'],
  ring: ['str', 'dex', 'vit', 'spi', 'life', 'luck', 'crit', 'ls', 'regen'],
};

/** Grundnamen je Art und Epoche (Lumera, Steinzeit … Zukunft). */
const BASES = {
  weapon: [
    'Kurzschwert',
    'Feuersteinaxt',
    'Gladius',
    'Entermesser',
    'Dampfhammer',
    'Elektrostab',
    'Baseballschläger',
    'Plasmaklinge',
  ],
  off: [
    'Holzschild',
    'Fellschild',
    'Rundschild',
    'Sturmlaterne',
    'Stahlschild',
    'Taschenlampe',
    'Schutzschild',
    'Energieschild',
  ],
  head: [
    'Lederkappe',
    'Fellmütze',
    'Bronzehelm',
    'Dreispitz',
    'Schiebermütze',
    'Melone',
    'Basecap',
    'Visierhelm',
  ],
  body: [
    'Lederwams',
    'Fellumhang',
    'Bronzepanzer',
    'Seemannsjacke',
    'Arbeiterjacke',
    'Ledermantel',
    'Kapuzenpulli',
    'Raumanzug',
  ],
  hands: [
    'Handschuhe',
    'Fellhandschuhe',
    'Lederriemen',
    'Segelhandschuhe',
    'Arbeitshandschuhe',
    'Fahrerhandschuhe',
    'Fingerlose Handschuhe',
    'Servohandschuhe',
  ],
  belt: [
    'Ledergürtel',
    'Seilgürtel',
    'Bronzegürtel',
    'Schärpe',
    'Werkzeuggürtel',
    'Hosenträger',
    'Gürteltasche',
    'Energiegürtel',
  ],
  feet: [
    'Stiefel',
    'Fellschuhe',
    'Sandalen',
    'Seestiefel',
    'Arbeitsstiefel',
    'Lackschuhe',
    'Turnschuhe',
    'Magnetstiefel',
  ],
  amulet: [
    'Amulett',
    'Zahnkette',
    'Medaillon',
    'Muschelkette',
    'Taschenuhr',
    'Anstecknadel',
    'Halskette',
    'Datenkristall',
  ],
  ring: [
    'Ring',
    'Knochenring',
    'Siegelring',
    'Seemannsring',
    'Eisenring',
    'Silberring',
    'Smartring',
    'Quantenring',
  ],
};

/** Epoche eines Gegenstands aus seiner Stufe (passend zu den Gebietsstufen). */
const eraOf = (lv) => [9, 12, 15, 18, 21, 24, 27].filter((s) => lv >= s).length;

const RARE_A = [
  'Glut',
  'Sturm',
  'Schatten',
  'Stern',
  'Aschen',
  'Licht',
  'Eisen',
  'Nebel',
  'Funken',
  'Mond',
];
const RARE_B = [
  'biss',
  'zahn',
  'herz',
  'wacht',
  'sang',
  'klinge',
  'hüter',
  'ruf',
  'kralle',
  'schwur',
];

/** Einzigartige Stücke: feste Eigenschaften (Faktor auf einen normalen Wurf). */
export const UNIQUES = [
  { s: 'weapon', n: 'Aldrens Klinge', m: { dmg: 1.8, life: 1.2, regen: 1.5 } },
  { s: 'amulet', n: 'Miras Muschel', m: { luck: 2, spi: 2, life: 1.2 } },
  { s: 'feet', n: 'Bricks Tanzschuhe', m: { def: 1, spd: 1.5, dex: 2 } },
  { s: 'head', n: 'Krohs Bärenhaupt', m: { def: 1.6, str: 2, life: 1.2 } },
  { s: 'ring', n: 'Pytheras Auge', m: { crit: 1.6, spi: 2 } },
  { s: 'body', n: 'Vargas Sturmmantel', m: { def: 1.6, vit: 2, rng: 1.5 } },
  { s: 'hands', n: 'Hannas Zangen', m: { def: 1, tool: 2, str: 1.5 } },
  { s: 'belt', n: 'Eddas Spule', m: { def: 1, regen: 2, spi: 1.5 } },
];

/** Grundeigenschaft je Art: Waffen machen Schaden, Rüstteile schützen. */
const IMPLICIT = {
  weapon: ['dmg', 1.4],
  off: ['def', 1],
  head: ['def', 0.8],
  body: ['def', 1.6],
  hands: ['def', 0.5],
  belt: ['def', 0.5],
  feet: ['def', 0.5],
};

/** Wert einer Eigenschaft auf Stufe lv (Faktor k um den Mittelwert). */
export function modValue(key, lv, k = 1) {
  const d = MODS[key];
  const v = d.base * (d.scale ? 1 + lv * 0.15 : 1) * k;
  return Math.max(1, Math.round(v));
}

const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length)];

/** Seltenheit würfeln. `boost` (0…1) schiebt in Richtung selten. */
export function rollRarity(rnd = Math.random, boost = 0, min = 0) {
  const r = rnd() * (1 - Math.min(0.6, boost));
  const out = r < 0.02 ? 4 : r < 0.12 ? 2 : r < 0.45 ? 1 : 0;
  return Math.max(min, out);
}

let uid = 0;
export const nextUid = () => {
  const used = new Set();
  const S = game.S;
  if (S) {
    for (const it of S.inv || []) used.add(it.u);
    for (const it of Object.values(S.eq || {})) if (it) used.add(it.u);
    for (const c of Object.values(S.comp?.have || {}))
      for (const it of Object.values(c.eq || {})) if (it) used.add(it.u);
  }
  do uid = (uid + 1) % 1e9;
  while (used.has(uid));
  return uid;
};

/**
 * Einen Gegenstand erzeugen.
 * @param {number} lv Gegenstandsstufe (meist die Gebietsstufe)
 * @param {{rnd?:()=>number, boost?:number, min?:number, kind?:string, r?:number}} o
 */
export function rollItem(lv, o = {}) {
  const rnd = o.rnd || Math.random;
  const r = o.r ?? rollRarity(rnd, o.boost || 0, o.min || 0);
  if (r === 4) {
    const u = pick(UNIQUES, rnd);
    const m = {};
    for (const [k, f] of Object.entries(u.m)) m[k] = modValue(k, lv, f * (0.9 + rnd() * 0.2));
    return { u: nextUid(), s: u.s, b: BASES[u.s][eraOf(lv)], n: u.n, lv, r, m };
  }
  const s = o.kind || pick(KINDS, rnd);
  const b = BASES[s][eraOf(lv)];
  const m = {};
  if (IMPLICIT[s])
    m[IMPLICIT[s][0]] = modValue(IMPLICIT[s][0], lv, IMPLICIT[s][1] * (0.85 + rnd() * 0.3));
  const count = r === 0 ? 0 : r === 1 ? 1 + Math.floor(rnd() * 2) : 3 + Math.floor(rnd() * 2);
  const pool = POOL[s].slice();
  const rolled = [];
  for (let i = 0; i < count && pool.length; i++) {
    const k = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
    m[k] = (m[k] || 0) + modValue(k, lv, 0.6 + rnd() * 0.7);
    rolled.push(k);
  }
  let n = b;
  if (r === 1) n = `${b} ${MODS[rolled[0]].suf}`;
  if (r === 2) n = pick(RARE_A, rnd) + pick(RARE_B, rnd);
  return { u: nextUid(), s, b, n, lv, r, m };
}

/** Summe der Eigenschaften aller angelegten Teile (mit Obergrenzen). */
export function gear(S = game.S) {
  const g = {};
  for (const k of Object.keys(MODS)) g[k] = 0;
  if (!S || !S.eq) return g;
  for (const it of Object.values(S.eq)) {
    if (!it) continue;
    for (const [k, v] of Object.entries(it.m)) g[k] += v;
  }
  for (const [k, d] of Object.entries(MODS)) if (d.cap) g[k] = Math.min(d.cap, g[k]);
  return g;
}

/** Platz, auf den ein Gegenstand beim Anlegen kommt. */
export function slotFor(it, S = game.S) {
  if (it.s !== 'ring') return it.s;
  if (!S.eq.ring1) return 'ring1';
  if (!S.eq.ring2) return 'ring2';
  return 'ring1';
}

/** Gegenstand aus dem Rucksack anlegen; das bisherige Teil wandert in den Rucksack. */
export function equip(u, S = game.S) {
  const i = S.inv.findIndex((x) => x.u === u);
  if (i < 0) return false;
  const it = S.inv[i];
  const slot = slotFor(it, S);
  const old = S.eq[slot];
  S.inv.splice(i, 1);
  if (old) S.inv.splice(i, 0, old);
  S.eq[slot] = it;
  return true;
}

/** Angelegtes Teil ablegen (nur wenn im Rucksack Platz ist). */
export function unequip(slot, S = game.S) {
  const it = S.eq[slot];
  if (!it || S.inv.length >= BAG_SIZE) return false;
  S.eq[slot] = null;
  S.inv.push(it);
  return true;
}

/** Was das Zerlegen einbringt: Funken, ab „selten“ auch Gluterz. */
export const salvageValue = (it) => ({
  sparks: Math.round((2 + it.lv) * [1, 2, 4, 6, 8][it.r]),
  ore: it.r >= 2 ? 1 : 0,
});

/** Gegenstand aus dem Rucksack zerlegen. */
export function salvage(u, S = game.S) {
  const i = S.inv.findIndex((x) => x.u === u);
  if (i < 0) return null;
  const v = salvageValue(S.inv[i]);
  S.inv.splice(i, 1);
  S.sparks = Math.min(9999, S.sparks + v.sparks);
  S.ore = Math.min(99, S.ore + v.ore);
  return v;
}

/** In den Rucksack legen. @returns {boolean} ob Platz war */
export function addToBag(it, S = game.S) {
  if (S.inv.length >= BAG_SIZE) return false;
  S.inv.push(it);
  return true;
}

/** Unterschied zweier Teile je Eigenschaft (für den Vergleich). */
export function compare(a, b) {
  const keys = new Set([...Object.keys(a?.m || {}), ...Object.keys(b?.m || {})]);
  const out = [];
  for (const k of keys) {
    const d = (a?.m[k] || 0) - (b?.m[k] || 0);
    if (d) out.push([k, d]);
  }
  return out;
}

// ---------- Prüfung beim Laden ----------

const okStr = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max;

/** Gegenstand aus einem (unsicheren) Spielstand prüfen, oder null. */
export function sanitizeItem(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  if (!KINDS.includes(x.s) || !okStr(x.b, 40) || !okStr(x.n, 40)) return null;
  if (!Number.isInteger(x.r) || x.r < 0 || x.r > 4) return null;
  if (!Number.isInteger(x.lv) || x.lv < 1 || x.lv > 60) return null;
  if (!Number.isInteger(x.u) || x.u < 0 || x.u > 1e9) return null;
  if (!x.m || typeof x.m !== 'object' || Array.isArray(x.m)) return null;
  const m = {};
  for (const k of Object.keys(x.m)) {
    if (!Object.hasOwn(MODS, k)) continue;
    const v = x.m[k];
    if (Number.isInteger(v) && v > 0 && v <= 2000) m[k] = v;
  }
  return { u: x.u, s: x.s, b: x.b, n: x.n, lv: x.lv, r: x.r, m };
}
