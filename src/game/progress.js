/**
 * Fortschritt: Stufen und Erfahrung, Ausrüstung beim Schmied und Flammensegen
 * (feste Talentränge, `BLESSINGS`). Alle davon abhängigen Spielwerte werden hier berechnet –
 * der restliche Code fragt nur `stat.*` ab statt Zahlen fest einzubauen.
 */
import { game } from '../core/state.js';
import { DIFFICULTIES, settings } from '../core/settings.js';
import { gear, growUniques } from './loot.js';
import { lightLife, shadowDmg } from './choices.js';

/**
 * Wirkungstabelle der Talente: Ränge kommen nur noch aus den Flammensegen (`BLESSINGS`).
 * `br`, `row`, `lv` und `req` stammen aus dem früheren Baum und dienen nur noch der Ordnung.
 * Fähigkeiten (`skill`) liegen auf der blauen Lichtkugel und kosten Licht.
 */
export const TALENTS = [
  // Klinge
  {
    id: 'edge',
    br: 'blade',
    row: 0,
    max: 6,
    lv: 1,
    name: 'Scharfe Klinge',
    desc: (r) => `Schwertschaden +${5 * r} %.`,
  },
  {
    id: 'swiftRoll',
    br: 'blade',
    row: 0,
    max: 3,
    lv: 1,
    name: 'Flinke Rolle',
    desc: (r) => `Die Rolle ist nach ${rollCd(r)} s wieder bereit.`,
  },
  {
    id: 'quickSpin',
    br: 'blade',
    row: 1,
    max: 3,
    lv: 4,
    req: 'edge',
    name: 'Wirbelwind',
    desc: (r) => `Der Rundumschlag lädt in ${spinT(r)} s.`,
  },
  {
    id: 'guard',
    br: 'blade',
    row: 1,
    max: 5,
    lv: 4,
    req: 'swiftRoll',
    name: 'Eiserne Haut',
    desc: (r) => `Abwehr +${4 * r}.`,
  },
  {
    id: 'finisher',
    br: 'blade',
    row: 2,
    max: 3,
    lv: 8,
    req: 'quickSpin',
    name: 'Schlussstreich',
    desc: (r) => `Der dritte Kombo-Schlag trifft mit Stärke ${3 + r} statt 3.`,
  },
  {
    // #93: sichtbare Wirkung statt Prozent
    id: 'pull',
    br: 'blade',
    row: 2,
    max: 1,
    lv: 8,
    req: 'guard',
    name: 'Sog',
    desc: () => 'Der Rundumschlag zieht Gegner im Umkreis zu dir heran.',
  },
  {
    id: 'storm',
    br: 'blade',
    row: 3,
    max: 5,
    lv: 14,
    req: 'finisher',
    name: 'Klingensturm',
    desc: (r) => `Der Rundumschlag macht ${20 * r} % mehr Schaden.`,
  },
  // Jäger
  {
    id: 'aim',
    br: 'hunt',
    row: 0,
    max: 5,
    lv: 1,
    name: 'Ruhige Hand',
    desc: (r) => `Pfeil- und Wurfschaden +${5 * r} %.`,
  },
  {
    id: 'magnet',
    br: 'hunt',
    row: 0,
    max: 2,
    lv: 1,
    name: 'Funkenmagnet',
    desc: (r) => `Funken und Herzen fliegen dir aus ${28 + 14 * r} statt 28 Schritt zu.`,
  },
  {
    id: 'quiver',
    br: 'hunt',
    row: 1,
    max: 3,
    lv: 4,
    req: 'aim',
    name: 'Großer Köcher',
    desc: (r) => `Du trägst bis zu ${QUIVER[r]} Pfeile.`,
  },
  {
    id: 'bombBag',
    br: 'hunt',
    row: 1,
    max: 3,
    lv: 4,
    req: 'magnet',
    name: 'Große Bombentasche',
    desc: (r) => `Du trägst bis zu ${BOMBS[r]} Bomben.`,
  },
  {
    id: 'luck',
    br: 'hunt',
    row: 2,
    max: 3,
    lv: 8,
    req: 'quiver',
    name: 'Glückskind',
    desc: (r) => `Gegner lassen ${LUCK[r] * 100} % öfter etwas fallen.`,
  },
  {
    id: 'tinker',
    br: 'hunt',
    row: 2,
    max: 5,
    lv: 8,
    req: 'bombBag',
    name: 'Werkmeister',
    desc: (r) => `Bomben, Haken und Wendeflügel +${5 * r} % Schaden.`,
  },
  {
    id: 'instinct',
    br: 'hunt',
    row: 3,
    max: 3,
    lv: 14,
    req: 'luck',
    name: 'Jagdinstinkt',
    desc: (r) => `+${3 * r} % kritische Treffer.`,
  },
  {
    // #93: Pfeile durchschlagen
    id: 'pierce',
    br: 'hunt',
    row: 3,
    max: 2,
    lv: 12,
    req: 'tinker',
    name: 'Durchschlag',
    desc: (r) => `Pfeile fliegen durch bis zu ${r + 1} Gegner.`,
  },
  // Lichtträger
  {
    id: 'bolt',
    br: 'light',
    row: 0,
    max: 5,
    lv: 1,
    skill: 1,
    name: 'Lichtschlag',
    desc: (r) =>
      `Fähigkeit: Ein Lichtring um dich trifft alle Gegner mit Stärke ${boltDmg(r)}. Kostet ${SKILL_COST.bolt} Licht.`,
  },
  {
    id: 'well',
    br: 'light',
    row: 0,
    max: 5,
    lv: 1,
    name: 'Lichtquell',
    desc: (r) => `+${4 * r} Licht, es füllt sich ${15 * r} % schneller nach.`,
  },
  {
    id: 'heartBloom',
    br: 'light',
    row: 1,
    max: 2,
    lv: 4,
    req: 'bolt',
    name: 'Herzblüte',
    desc: (r) => `Herzen heilen ${HEART[r] * 100} % statt 20 % deines Lebens.`,
  },
  {
    id: 'mend',
    br: 'light',
    row: 1,
    max: 5,
    lv: 4,
    req: 'well',
    skill: 1,
    name: 'Heilung',
    desc: (r) => `Fähigkeit: Heilt ${10 + 5 * r} % deines Lebens. Kostet ${SKILL_COST.mend} Licht.`,
  },
  {
    id: 'lantern',
    br: 'light',
    row: 2,
    max: 3,
    lv: 8,
    req: 'mend',
    skill: 1,
    name: 'Lichtkreis',
    desc: (r) =>
      `Fähigkeit: Ein Lichtkreis für ${4 + 2 * r} s. Gegner darin erstarren ${1 + 0.5 * r} s. Kostet ${SKILL_COST.lantern} Licht.`,
  },
  {
    // #93: der Lichtschlag springt über
    id: 'chain',
    br: 'light',
    row: 2,
    max: 3,
    lv: 8,
    req: 'heartBloom',
    name: 'Kettenlicht',
    desc: (r) => `Der Lichtschlag springt auf ${r} Gegner außerhalb des Rings über.`,
  },
  {
    id: 'sunheart',
    br: 'light',
    row: 3,
    max: 3,
    lv: 14,
    req: 'lantern',
    name: 'Sonnenherz',
    desc: (r) => `Fähigkeiten kosten ${10 * r} % weniger Licht.`,
  },
  // Sichtbare Wirkungen (#118), umgesetzt in game/gifts.js
  ...[
    ['wave', 'blade', 'Sandklinge', 'Der dritte Kombo-Schlag wirft eine Klinge aus Sand.'],
    ['gale', 'blade', 'Klingenkranz', 'Der Rundumschlag wirft vier Klingen.'],
    ['ward', 'blade', 'Schutzlicht', 'Fängt alle 12 Sekunden einen Treffer ab.'],
    ['tidal', 'blade', 'Flutring', 'Wirst du getroffen, stößt eine Welle alle Gegner zurück.'],
    ['dust', 'hunt', 'Staubwolke', 'Gegner in der Wolke hinter deiner Rolle erstarren.'],
    ['arc', 'hunt', 'Überschlag', 'Kritische Treffer springen als Blitz auf den nächsten Gegner.'],
    ['bigBomb', 'hunt', 'Donnerbombe', 'Bomben reißen einen größeren Krater.'],
    ['burn', 'light', 'Brennglas', 'Von Klinge und Pfeil Getroffene brennen 3 Sekunden.'],
    ['rise', 'light', 'Linsenlicht', 'Fällst du, richtet dich das Licht auf (alle 4 Minuten).'],
  ].map(([id, br, name, d]) => ({ id, br, row: 4, max: 1, lv: 1, name, desc: () => d })),
];

const rollCd = (r) => [0.5, 0.43, 0.37, 0.3][r];
const spinT = (r) => [0.55, 0.49, 0.44, 0.38][r];
const QUIVER = [60, 73, 86, 99];
const BOMBS = [30, 37, 44, 50];
const LUCK = [0, 0.1, 0.18, 0.25];
const HEART = [0.2, 0.3, 0.4];
const boltDmg = (r) => (2 + 0.6 * (r - 1)).toFixed(1).replace('.', ',');

/** Licht-Kosten der Fähigkeiten (vor Sonnenherz). */
export const SKILL_COST = { bolt: 6, mend: 10, lantern: 8 };

/** Schmied-Stufen: was die nächste Stufe kostet. */
export const SMITH = {
  sword: [
    null,
    null,
    {
      ore: 2,
      sparks: 60,
      name: 'Erster Schliff',
      desc: 'Jeder Hieb macht mehr Schaden. Der Schliff bleibt, auch wenn du die Waffe wechselst.',
    },
    {
      ore: 4,
      sparks: 150,
      name: 'Meisterschliff',
      desc: 'Noch mehr Schaden und größere Reichweite, mit jeder Klinge.',
    },
  ],
  armor: [
    null,
    {
      ore: 2,
      sparks: 80,
      name: 'Verstärktes Futter',
      desc: 'Hält in jeder Rüstung, die du trägst. Abwehr 12: Treffer kosten etwa ein Fünftel weniger Leben.',
    },
    {
      ore: 4,
      sparks: 160,
      name: 'Stahlbeschlag',
      desc: 'Hält in jeder Rüstung, die du trägst. Abwehr 30: Treffer kosten fast die Hälfte weniger Leben.',
    },
  ],
};

/** Rang eines Talents (0 = nicht gelernt). */
export const rank = (id, S = game.S) => (S && S.talents[id]) || 0;

export const stat = {
  rollCooldown: () => rollCd(rank('swiftRoll')),
  spinCharge: () => spinT(rank('quickSpin')),
  magnet: () => 28 + 14 * rank('magnet'),
  maxBombs: () => BOMBS[rank('bombBag')],
  maxArrows: () => QUIVER[rank('quiver')],
  /** Anteil des maximalen Lebens, den ein aufgesammeltes Herz heilt. */
  heartHeal: () => HEART[rank('heartBloom')],
  dropBonus: () => LUCK[rank('luck')],
  /** Zusätzlicher Schwertschaden durch Schmiedestufe. */
  swordBonus: () => (game.S ? game.S.swordLv - 1 : 0),
  /** Reichweiten-Faktor des Schwerts. */
  swordReach: () => (game.S?.swordLv >= 3 ? 1.15 : 1),
  /** Stärke des dritten Kombo-Schlags. */
  finisher: () => 3 + rank('finisher'),
  /** Reichweite einer Bombe in Pixeln. */
  bombR: () => (rank('bigBomb') ? 42 : 28),
  /** Schadensfaktor des Rundumschlags. */
  spinMul: () => 1 + 0.2 * rank('storm'),
  /** Kritische Treffer in Prozent aus Talenten. */
  crit: () => 3 * rank('instinct'),
  /** Abwehr aus Talenten. */
  guard: () => 4 * rank('guard'),
};

// ---------- Flammensegen (#100) ----------

/**
 * Flammensegen statt Talentbaum: Nach jeder befreiten Flamme der Geschichte wählt Lio einen von
 * zwei Segen. Ein Segen setzt feste Ränge bekannter Talente (`TALENTS` bleibt die Wirkungstabelle);
 * gleiche Talente aus zwei Segen addieren sich (bis `max`). Zehn Wahlen im ganzen Spiel: drei
 * Leuchtfeuer, die vier Linsen und die Flammen der anderen Zeiten (außer dem Reaktor am Schluss).
 * Artikel und Genitiv: `withThe`, `ofThe`.
 */
export const BLESSINGS = [
  {
    at: 'moss',
    flame: 'Moosfeuer',
    opts: [
      {
        n: 'Flinke Rolle',
        d: 'Die Rolle ist fast doppelt so schnell wieder bereit.',
        t: { swiftRoll: 3 },
      },
      { n: 'Herzblüte', d: 'Herzen heilen 40 % statt 20 % deines Lebens.', t: { heartBloom: 2 } },
    ],
  },
  {
    at: 'dune',
    flame: 'Sandfeuer',
    opts: [
      {
        n: 'Scharfe Klinge',
        d: 'Schwertschaden +20 %, und jeder dritte Schlag wirft eine Klinge aus Sand.',
        t: { edge: 4, wave: 1 },
      },
      {
        n: 'Staubwolke',
        d: 'Deine Rolle hinterlässt eine Wolke. Gegner darin erstarren.',
        t: { dust: 1 },
      },
    ],
  },
  {
    at: 'tide',
    flame: 'Gezeitenfeuer',
    opts: [
      {
        n: 'Flutring',
        d: 'Wirst du getroffen, stößt eine Welle alle Gegner von dir weg.',
        t: { tidal: 1 },
      },
      {
        n: 'Adlerauge',
        d: 'Pfeile und Würfe +25 %, Pfeile durchbohren einen Gegner.',
        t: { aim: 5, pierce: 1 },
      },
    ],
  },
  {
    at: 'lens',
    flame: 'Linsenlicht',
    opts: [
      {
        n: 'Zweites Licht',
        d: 'Fällst du, hebt dich das Licht einmal auf. Danach braucht es vier Minuten.',
        t: { rise: 1 },
      },
      {
        n: 'Brennglas',
        d: 'Wen deine Klinge oder dein Pfeil trifft, der brennt drei Sekunden.',
        t: { burn: 1 },
      },
    ],
  },
  {
    at: 'mammoth',
    flame: 'Urfeuer',
    opts: [
      {
        n: 'Lichtschlag',
        d: 'Fähigkeit: Ein Lichtring trifft alle Gegner um dich.',
        t: { bolt: 3 },
      },
      { n: 'Heilung', d: 'Fähigkeit: Heilt ein Viertel deines Lebens.', t: { mend: 3 } },
    ],
  },
  {
    at: 'labyr',
    flame: 'Orakelflamme',
    opts: [
      {
        n: 'Wirbelwind',
        d: 'Der Rundumschlag lädt schneller und trifft 40 % härter.',
        t: { quickSpin: 3, storm: 2 },
      },
      {
        n: 'Werkmeister',
        d: 'Bomben krachen weiter, du trägst mehr davon. Haken und Wendeflügel +20 %.',
        t: { tinker: 4, bombBag: 3, bigBomb: 1 },
      },
    ],
  },
  {
    at: 'nebel',
    flame: 'Sturmlaterne',
    opts: [
      {
        n: 'Schutzlicht',
        d: 'Ein Lichtkranz fängt alle 12 Sekunden einen Treffer ab. Abwehr +16.',
        t: { guard: 4, ward: 1 },
      },
      {
        n: 'Jagdinstinkt',
        d: '+9 % kritische Treffer, und sie springen als Blitz auf den Nächsten über.',
        t: { instinct: 3, arc: 1 },
      },
    ],
  },
  {
    at: 'mine',
    flame: 'Glutherz',
    opts: [
      {
        n: 'Lichtkreis',
        d: 'Fähigkeit: Ein Licht, das Dunkelheit und Schatten vertreibt.',
        t: { lantern: 3 },
      },
      {
        n: 'Sammler',
        d: 'Funken fliegen dir zu, mehr Beute, mehr Pfeile tragen.',
        t: { magnet: 2, luck: 3, quiver: 3 },
      },
    ],
  },
  {
    at: 'plant',
    flame: 'Funkenflamme',
    opts: [
      {
        n: 'Schlussstreich',
        d: 'Der dritte Kombo-Schlag trifft doppelt, der Rundumschlag zieht Gegner heran.',
        t: { finisher: 3, pull: 1 },
      },
      {
        n: 'Kettenlicht',
        d: 'Lichtschlag (falls noch nicht da) und er springt auf drei weitere Gegner.',
        t: { bolt: 2, chain: 3 },
      },
    ],
  },
  {
    at: 'tv',
    flame: 'Neonflamme',
    opts: [
      {
        n: 'Sonnenherz',
        d: 'Mehr Licht, es fließt schneller nach, Fähigkeiten kosten 30 % weniger.',
        t: { sunheart: 3, well: 3 },
      },
      {
        n: 'Klingensturm',
        d: 'Der Rundumschlag wirft vier Klingen und trifft 60 % härter. Schwertschaden +10 %.',
        t: { edge: 2, storm: 3, gale: 1 },
      },
    ],
  },
];

/** Flammen und Feuer im Neutrum; alle übrigen Namen sind weiblich. */
const NEUTER = ['Moosfeuer', 'Sandfeuer', 'Gezeitenfeuer', 'Urfeuer', 'Glutherz', 'Linsenlicht'];
/** „das Urfeuer“, „die Orakelflamme“. */
export const withThe = (n) => (NEUTER.includes(n) ? 'das ' : 'die ') + n;
/** „des Urfeuers“, „der Orakelflamme“. */
export const ofThe = (n) => {
  if (!NEUTER.includes(n)) return 'der ' + n;
  return (
    'des ' + (n === 'Glutherz' ? 'Glutherzens' : n === 'Linsenlicht' ? 'Linsenlichts' : n + 's')
  );
};

/** Segen zur Flamme `at`, oder undefined. */
export const blessingAt = (at) => BLESSINGS.find((b) => b.at === at);

/** Talentränge aus den gewählten Segen. */
export function blessedTalents(bless) {
  const out = {};
  for (const b of BLESSINGS) {
    const o = b.opts[bless[b.at]];
    if (o)
      for (const [k, r] of Object.entries(o.t)) {
        const max = TALENTS.find((t) => t.id === k)?.max || r;
        out[k] = Math.min(max, (out[k] || 0) + r);
      }
  }
  return out;
}

/** Ist die Flamme `at` befreit (bzw. sind alle vier Linsen gefunden)? */
export const blessReady = (at, S = game.S) => (at === 'lens' ? S.lenses >= 4 : !!S.done[at]);

/** Flammen, deren Segen noch nicht gewählt ist (z. B. nach dem Laden eines alten Spielstands). */
export const openBlessings = (S = game.S) =>
  BLESSINGS.filter((b) => blessReady(b.at, S) && S.bless[b.at] === undefined);

/** Segen `k` (0 oder 1) der Flamme `at` wählen; ersetzt eine frühere Wahl. */
export function chooseBlessing(at, k, S = game.S) {
  const b = blessingAt(at);
  if (!b || !b.opts[k]) return false;
  S.bless[at] = k;
  S.talents = blessedTalents(S.bless);
  // Die erste Fähigkeit kommt gleich auf die Lichtkugel; eine verlorene fällt herunter
  const skills = TALENTS.filter((t) => t.skill && S.talents[t.id]).map((t) => t.id);
  if (!skills.includes(S.skill)) S.skill = skills[0] || null;
  refreshStats(S);
  return true;
}

/** Funken für das Umwählen eines Segens beim Orakel. */
export const reblessCost = (S = game.S) => 40 + 20 * Object.keys(S.bless).length;

// ---------- Licht (blaue Kugel) ----------

/** Höchstes Licht: wächst mit Stufe, Geist und Lichtquell. */
export const maxLight = (S = game.S) =>
  Math.round(20 + 1.5 * (S.lv - 1) + 2 * S.shards + 4 * rank('well', S));

/** Licht, das je Sekunde nachfließt. */
export const lightRegen = (S = game.S) => maxLight(S) * 0.035 * (1 + 0.15 * rank('well', S));

/** Was eine Fähigkeit gerade kostet. */
export const skillCost = (id, S = game.S) =>
  Math.max(1, Math.round(SKILL_COST[id] * (1 - 0.1 * rank('sunheart', S))));

/** Gelernte Fähigkeiten in Baumreihenfolge. */
export const knownSkills = (S = game.S) => TALENTS.filter((t) => t.skill && rank(t.id, S));

/** Stärke des Lichtschlags. */
export const boltPower = (S = game.S) => 2 + 0.6 * (rank('bolt', S) - 1);

/** Rüstungswert je Schmiedestufe. Er senkt jeden Treffer um Abwehr / (Abwehr + 50). */
export const ARMOR_DEF = [0, 12, 30];

/** Ausweichchance: wächst langsam mit der Stufe (höchstens 10 %). */
export const dodgeChance = (S = game.S) => Math.min(0.1, (S.lv - 1) * 0.002);

/** Gesamte Abwehr aus Schmied-Rüstung und Ausrüstung. */
export const defense = (S = game.S) =>
  (ARMOR_DEF[S.armor] || 0) + gear(S).def + 4 * rank('guard', S);

/**
 * Schaden eines Treffers in Lebenspunkten. `dmg` ist die Grundstärke des
 * Angreifers (1–3); sie wächst mit der Gebietsstufe und sinkt durch Abwehr.
 */
/**
 * Endgegner treffen mindestens mit diesem Anteil des Lebens je Schadenspunkt (Berührung 1,6 Punkte: gut ein Zehntel).
 * Sonst wüchse Lios Leben schneller als ihr Schaden: Umbra kostete je Treffer nur 5 %, der Moosgolem 14 %.
 */
export const BOSS_BITE = 0.075;

/** @param {boolean} [boss] Kampf gegen einen Endgegner */
export function damageTaken(dmg, roll = Math.random(), boss = false) {
  const S = game.S;
  if (dmg <= 0) return 0;
  if (roll < dodgeChance(S)) return 0;
  const L = areaLevel();
  let pts = dmg * 6 * (1 + (L - 1) * 0.1);
  if (boss) pts = Math.max(pts, dmg * BOSS_BITE * S.max);
  pts *= DIFFICULTIES[settings.diff].dmg;
  // Abwehr wirkt relativ zur Gebietsstufe: in späten Zeiten braucht man mehr davon
  const def = defense(S);
  pts *= 1 - def / (def + 50 + 10 * L);
  return Math.max(1, Math.round(pts));
}

/** Nächste Schmiedestufe für 'sword' oder 'armor', oder null. */
export function nextUpgrade(kind) {
  const lv = kind === 'sword' ? game.S.swordLv : game.S.armor;
  return SMITH[kind][lv + 1] || null;
}

/** Schmiedestufe kaufen. @returns {string|null} Fehlertext oder null */
export function buyUpgrade(kind) {
  const up = nextUpgrade(kind);
  if (!up) return 'Besser geht es nicht.';
  if (game.S.ore < up.ore || game.S.sparks < up.sparks)
    return `Dafür brauche ich ${up.ore} Erz und ${up.sparks} Funken.`;
  game.S.ore -= up.ore;
  game.S.sparks -= up.sparks;
  if (kind === 'sword') game.S.swordLv++;
  else game.S.armor++;
  return null;
}

// ---------- Stufen und Grundwerte ----------

export const MAX_LV = 50;

export const xpNext = (lv) => Math.round(25 * lv ** 1.5 + 25);

/**
 * Stufe der Gebiete: Gegner werden mit ihr stärker und geben mehr Erfahrung. Seit die Nacht der Leere schon nach dem
 * Moostempel kommt (Review 3), folgt sie dem, was Lio allein durch die Hauptgeschichte erreicht.
 */
export const AREA_LV = {
  over: 2,
  moss: 1,
  dune: 2,
  tide: 3,
  ash: 4,
  frost: 5,
  bog: 6,
  ruin: 7,
  sky: 8,
  stone: 3,
  mammoth: 4,
  anti: 6,
  labyr: 7,
  sea: 8,
  nebel: 9,
  steam: 11,
  mine: 12,
  elec: 13,
  plant: 14,
  city: 15,
  tv: 16,
  space: 18,
  reactor: 19,
};

/**
 * Bis zu dieser Stufe wächst ein Gebiet mit Lio (eine unter seiner): Wer viel nebenher macht, findet trotzdem einen
 * Kampf und brauchbare Beute. Ohne Eintrag bleibt das Gebiet bei `AREA_LV`.
 */
const AREA_MAX = {
  dune: 28,
  tide: 28,
  frost: 28,
  bog: 28,
  ruin: 28,
  sky: 28,
  ash: 28,
  stone: 9,
  mammoth: 11,
  anti: 12,
  labyr: 14,
  sea: 15,
  nebel: 17,
  steam: 18,
  mine: 20,
  elec: 21,
  plant: 23,
  city: 24,
  tv: 26,
  space: 27,
  reactor: 29,
};

/** Stufe des Gebiets, in dem Lio gerade ist (Höhlen und Häuser: wie ihre Oberwelt). */
export function areaLevel(w = game.world) {
  if (!w) return 1;
  if (AREA_LV[w.id])
    return Math.max(AREA_LV[w.id], Math.min(AREA_MAX[w.id] || 0, game.S ? game.S.lv - 1 : 0));
  if (/^c_/.test(w.id)) return 4;
  return game.over && game.over !== w ? areaLevel(game.over) : 1;
}

/** Lebenskraft-Faktor der Gegner auf Stufe L. */
export const enemyHpMul = (L) => 1 + (L - 1) * 0.28;

/** Maximales Leben aus Stufe, Ausdauer und gefundenen Lebenskristallen. */
export function maxLife(S = game.S) {
  const g = gear(S);
  // je Stufe +9 (früher 4 plus verteilte Ausdauer), je Lichtsplitter +3
  const base = 40 + 9 * (S.lv - 1) + 3 * S.shards + S.lifeBonus + g.life;
  // Kapitel 1: Wer Krohs Schattenkern mit Licht herauszieht, verliert bis zum Ende des Kapitels ein Viertel
  const drain = S.flags && S.flags.st_drain && !S.flags.st_end ? 0.75 : 1;
  return Math.round(base * (1 + lightLife(S)) * drain);
}

/** Rechnet abgeleitete Werte nach Änderungen an Stufe, Werten oder Boni neu. */
export function refreshStats(S = game.S) {
  S.max = maxLife(S);
  S.hp = Math.min(S.hp, S.max);
}

/** Heilt einen Anteil des maximalen Lebens (Geist verstärkt Heilung). */
export function heal(frac, S = game.S) {
  const amt = Math.round(S.max * frac);
  S.hp = Math.min(S.max, S.hp + Math.max(1, amt));
}

/** Erhöht das maximale Leben dauerhaft (Lebenskräuter und -kristalle). */
export function addLife(n, S = game.S) {
  S.lifeBonus = Math.min(500, S.lifeBonus + n);
  refreshStats(S);
  S.hp = S.max;
}

/** Schadensfaktor des Helden je nach Waffe. */
export function power(src, S = game.S) {
  // je Stufe +9 % (früher 5 % plus verteilte Grundwerte)
  const lvm = (1 + (S.lv - 1) * 0.09) * (1 + shadowDmg(S));
  const g = gear(S);
  const t = (id) => 0.05 * rank(id, S);
  if (src === 'sword') return lvm * (1 + g.dmg / 100 + t('edge'));
  if (src === 'arrow' || src === 'rock') return lvm * (1 + g.rng / 100 + t('aim'));
  if (src === 'light') return lvm;
  return lvm * (1 + g.tool / 100 + t('tinker'));
}

/** Erfahrung für einen besiegten Gegner mit Grund-Lebenskraft `base`. */
export function xpFor(base, boss, L = areaLevel(), lv = game.S.lv) {
  let xp = (base * 3 + 3) * (1 + (L - 1) * 0.3) * (boss ? 6 : 1);
  // Wer unter der Gebietsstufe ist, holt schneller auf; wer weit darüber ist, lernt wenig.
  const diff = L - lv;
  if (diff > 0) xp *= 1 + 0.2 * Math.min(diff, 5);
  else if (diff < -3) xp *= Math.max(0.2, 1 + 0.15 * (diff + 3));
  return Math.max(1, Math.round(xp));
}

/**
 * Erfahrung gutschreiben.
 * @returns {number} Anzahl Stufenaufstiege
 */
export function gainXp(n, S = game.S) {
  if (S.lv >= MAX_LV) return 0;
  S.xp += n;
  let ups = 0;
  while (S.lv < MAX_LV && S.xp >= xpNext(S.lv)) {
    S.xp -= xpNext(S.lv);
    S.lv++;
    ups++;
  }
  if (S.lv >= MAX_LV) S.xp = 0;
  if (ups) {
    growUniques(S);
    refreshStats(S);
    S.hp = S.max;
  }
  return ups;
}
