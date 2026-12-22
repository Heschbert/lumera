/**
 * Ausrüstung und Beute: vier Ausrüstungsplätze mit je einem Ersatz, Andenken-Regal, Gegenstände
 * in fünf Seltenheiten mit zufälligen Eigenschaften, deren Stärke mit der
 * Gegenstandsstufe wächst. Die Namen folgen der Epoche, aus der ein Stück stammt.
 *
 * Ein Gegenstand ist ein schlichtes Objekt (wird so gespeichert):
 * { u: Nummer, s: Art, b: Grundname, n: Name, lv: Stufe, r: Seltenheit, m: { Eigenschaft: Wert } }
 */
import { game } from '../core/state.js';

/** Ausrüstungsplätze in Anzeige-Reihenfolge: [Platz, Bezeichnung, Gegenstandsart]. */
/** Die vier Ausrüstungsplätze (#100): [Platz, Name, Art]. */
export const SLOTS = [
  ['weapon', 'Waffe', 'weapon'],
  ['body', 'Rüstung', 'body'],
  ['amulet', 'Amulett', 'amulet'],
  ['ring', 'Ring', 'ring'],
];
export const KINDS = ['weapon', 'body', 'amulet', 'ring'];
/** Arten, die es bis Spielstand-Version 10 gab (beim Laden zu Funken). */
export const OLD_KINDS = ['head', 'off', 'hands', 'belt', 'feet'];
export const KIND_NAME = { weapon: 'Waffe', body: 'Rüstung', amulet: 'Amulett', ring: 'Ring' };

export const RARITY = [
  { name: 'Normal', col: '#e8e8e8' },
  { name: 'Magisch', col: '#7aa4ff' },
  { name: 'Selten', col: '#ffd84a' },
  { name: 'Set', col: '#5ae06a' },
  { name: 'Einzigartig', col: '#e8a040' },
];

/** Plätze für Heiltränke. */
export const potMax = () => 6;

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
  weapon: ['dmg', 'crit', 'ls', 'luck'],
  body: ['def', 'life', 'regen', 'spd'],
  amulet: ['tool', 'rng', 'life', 'luck', 'regen', 'ls'],
  ring: ['crit', 'spd', 'rng', 'dmg', 'def', 'luck'],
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

/**
 * Einzigartige Stücke: feste Eigenschaften (Faktor auf einen normalen Wurf). `f`: Flagge, ab der Lio die
 * Figur und ihre Geschichte kennt; vorher fällt das Stück nicht (#114).
 */
export const UNIQUES = [
  // Aldrens Geschenk am Anfang (#115): hat Lio immer schon, fällt also nie
  { s: 'weapon', n: 'Glutklinge', f: 'amulet', m: { dmg: 1.2 } },
  { s: 'weapon', n: 'Aldrens Klinge', f: 'c0_night', m: { dmg: 1.8, life: 1.2, regen: 1.5 } },
  { s: 'amulet', n: 'Miras Muschel', f: 'c0_night', m: { luck: 2, tool: 1.5, life: 1.2 } },
  { s: 'ring', n: 'Bricks Kompass', f: 'st_end', m: { spd: 1.5, rng: 1.5, luck: 1 } },
  { s: 'body', n: 'Krohs Bärenfell', f: 'st_kroh', m: { def: 2.5, life: 1.5, regen: 1 } },
  { s: 'ring', n: 'Pytheras Auge', f: 'an_pyth', m: { crit: 1.6, tool: 1.5 } },
  { s: 'body', n: 'Vargas Sturmmantel', f: 'sea_varga', m: { def: 2.5, life: 1.2, rng: 1.5 } },
  { s: 'weapon', n: 'Hannas Hammer', f: 'steam_hid', m: { dmg: 1.6, crit: 1.2, tool: 1.2 } },
  { s: 'amulet', n: 'Eddas Spule', f: 'el_arr', m: { regen: 2, tool: 1.5, life: 1 } },
];

/** Grundeigenschaft je Art: Waffen machen Schaden, Rüstteile schützen. */
const IMPLICIT = {
  weapon: ['dmg', 1.4],
  // die Rüstung trägt jetzt allein, was früher Kopf, Hände, Gürtel und Füße schützten
  body: ['def', 3.5],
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
  const out = r < 0.04 ? 4 : r < 0.12 ? 2 : r < 0.45 ? 1 : 0;
  return Math.max(min, out);
}

let uid = 0;
export const nextUid = (S = game.S) => {
  const used = new Set();
  if (S) {
    for (const o of [S.eq, S.alt, S.relics])
      for (const it of Object.values(o || {})) if (it) used.add(it.u);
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
  let r = o.r ?? rollRarity(rnd, o.boost || 0, o.min || 0);
  // Einzelstücke: nur von Figuren, die Lio schon kennt, und jedes nur einmal (#114)
  const S = game.S;
  const uniq = r === 4 && UNIQUES.filter((u) => !S || (S.flags[u.f] && !ownsUnique(u.n, S)));
  const fit = uniq && uniq.filter((u) => !o.kind || u.s === o.kind);
  if (r === 4 && !fit.length) r = 2;
  if (r === 4) {
    const u = pick(fit, rnd);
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

/** Was das Zerlegen einbringt: Funken, ab „selten“ auch Gluterz. */
export const salvageValue = (it) => ({
  sparks: Math.round((2 + it.lv) * [1, 2, 4, 6, 8][it.r]),
  ore: it.r >= 2 ? 1 : 0,
});

/** Wert eines Teils für den Vergleich: Summe der Eigenschaften, je Grundwert gewichtet. */
export const score = (it) =>
  it ? Object.entries(it.m).reduce((n, [k, v]) => n + v / MODS[k].base, 0) : -1;

function credit(it, S, sign = 1) {
  const v = salvageValue(it);
  S.sparks = Math.max(0, Math.min(9999, S.sparks + sign * v.sparks));
  S.ore = Math.max(0, Math.min(99, S.ore + sign * v.ore));
  return v;
}

/** Einzelstück (Seltenheit 4)? Die werden nie eingeschmolzen, sie kommen ins Andenken-Regal (#114). */
const isRelic = (it) => !!it && it.r === 4;

/** Besitzt Lio das Einzelstück schon (angelegt oder im Regal)? */
const ownsUnique = (n, S) =>
  !!S && (!!S.relics?.[n] || Object.values(S.eq).some((it) => isRelic(it) && it.n === n));

/** Abgelegtes Teil verstauen: Einzelstücke ins Regal, sonst in den Ersatz; der frühere Ersatz wird zu Funken. */
function stash(it, S) {
  if (!it) return { sparks: 0, ore: 0 };
  if (isRelic(it)) {
    S.relics[it.n] = it;
    return { sparks: 0, ore: 0 };
  }
  const old = S.alt[it.s];
  S.alt[it.s] = it;
  return old ? credit(old, S) : { sparks: 0, ore: 0 };
}

/** Trägt Lio in diesem Platz bewusst das schwächere Teil? Dann drängt sich kein Fund auf. */
export const pinned = (slot, S = game.S) =>
  !!S.eq[slot] && !!S.alt[slot] && score(S.alt[slot]) > score(S.eq[slot]);

/**
 * Fund verarbeiten (#100, #113): Besseres wird angelegt, das alte Teil bleibt als Ersatz liegen. Schwächeres
 * wird Ersatz, wenn es besser ist als der bisherige, sonst zu Funken. Einzelstücke gehen nie verloren.
 * @returns {{put:boolean, where:'eq'|'alt'|'relic'|'melt', it:object, old:object|null, v:{sparks:number, ore:number}}}
 */
export function takeLoot(it, S = game.S) {
  const slot = it.s,
    old = S.eq[slot] || null,
    none = { sparks: 0, ore: 0 };
  if (isRelic(it) && ownsUnique(it.n, S))
    return { put: false, where: 'melt', it, old, v: credit(it, S) };
  if (!pinned(slot, S) && score(it) > score(old)) {
    S.eq[slot] = it;
    return { put: true, where: 'eq', it, old, v: stash(old, S) };
  }
  if (isRelic(it)) {
    S.relics[it.n] = it;
    return { put: false, where: 'relic', it, old, v: none };
  }
  if (score(it) > score(S.alt[slot])) return { put: false, where: 'alt', it, old, v: stash(it, S) };
  return { put: false, where: 'melt', it, old, v: credit(it, S) };
}

/** Angelegtes Teil und Ersatz tauschen (Menü, jederzeit). */
export function swapAlt(slot, S = game.S) {
  const it = S.alt[slot],
    cur = S.eq[slot];
  if (!it) return false;
  S.alt[slot] = null;
  S.eq[slot] = it;
  stash(cur, S);
  return true;
}

/** Einzelstück aus dem Regal anlegen; das bisherige Teil wird Ersatz. */
export function wearRelic(n, S = game.S) {
  const it = S.relics[n];
  if (!it) return false;
  delete S.relics[n];
  const cur = S.eq[it.s];
  S.eq[it.s] = it;
  stash(cur, S);
  return true;
}

/** Einzelstücke wachsen mit Lios Stufe (bei jedem Aufstieg und beim Laden). */
export function growUniques(S = game.S) {
  for (const it of [...Object.values(S.eq), ...Object.values(S.relics || {})]) {
    const u = isRelic(it) && UNIQUES.find((x) => x.n === it.n);
    if (!u || it.lv >= S.lv) continue;
    it.lv = S.lv;
    for (const [k, f] of Object.entries(u.m))
      it.m[k] = Math.max(it.m[k] || 0, modValue(k, it.lv, f));
  }
}

/** Aldrens Glutklinge: angelegt, wenn die Hand leer ist, sonst ins Andenken-Regal (#115). */
export function giveGlutklinge(S = game.S) {
  if (ownsUnique('Glutklinge', S)) return;
  const it = {
    u: nextUid(S),
    s: 'weapon',
    b: BASES.weapon[0],
    n: 'Glutklinge',
    lv: S.lv,
    r: 4,
    m: { dmg: modValue('dmg', S.lv, 1.2) },
  };
  if (S.eq.weapon) S.relics.Glutklinge = it;
  else S.eq.weapon = it;
}

/** Kurzer Text zu einem Fund für Meldungen. */
export function lootText(r) {
  const f = r.v.sparks ? ` (+${r.v.sparks} Funken${r.v.ore ? ', +1 Erz' : ''})` : '';
  const to = { eq: ' angelegt', alt: ' → Ersatz', relic: ' → Andenken', melt: ' → Funken' }[
    r.where
  ];
  return r.it.n + to + f;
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

/** Grundwert → [Eigenschaft, Faktor] (Stärke +1 war +3 % Schwertschaden usw.). */
const OLD_MODS = { str: ['dmg', 3], dex: ['rng', 3], vit: ['life', 4], spi: ['tool', 3] };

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
    const v = x.m[k];
    if (!Number.isInteger(v) || v <= 0 || v > 2000) continue;
    // Grundwerte bis Version 10 werden zu den Eigenschaften, die sie verstärkten
    const o = OLD_MODS[k];
    if (o) m[o[0]] = (m[o[0]] || 0) + v * o[1];
    else if (Object.hasOwn(MODS, k)) m[k] = (m[k] || 0) + v;
  }
  return { u: x.u, s: x.s, b: x.b, n: x.n, lv: x.lv, r: x.r, m };
}
