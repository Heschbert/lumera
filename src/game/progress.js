/**
 * Fortschritt: Stufen und Erfahrung, vier Grundwerte, Ausrüstung beim Schmied
 * und Talente aus Lichtsplittern. Alle davon abhängigen Spielwerte werden hier berechnet –
 * der restliche Code fragt nur `stat.*` ab statt Zahlen fest einzubauen.
 */
import { game } from '../core/state.js';
import { DIFFICULTIES, settings } from '../core/settings.js';
import { gear } from './loot.js';
import { lightLife, shadowDmg } from './choices.js';

/** Talente: Kosten in Lichtsplittern. */
export const TALENTS = [
  {
    id: 'swiftRoll',
    name: 'Flinke Rolle',
    desc: 'Die Rolle ist schneller wieder bereit.',
    cost: 1,
  },
  {
    id: 'magnet',
    name: 'Funkenmagnet',
    desc: 'Funken und Herzen fliegen dir von weiter her zu.',
    cost: 1,
  },
  {
    id: 'quickSpin',
    name: 'Wirbelwind',
    desc: 'Der Rundumschlag lädt deutlich schneller.',
    cost: 2,
  },
  {
    id: 'finisher',
    name: 'Schlussstreich',
    desc: 'Der dritte Kombo-Schlag trifft deutlich härter.',
    cost: 2,
  },
  {
    id: 'bombBag',
    name: 'Große Bombentasche',
    desc: 'Du kannst 50 statt 30 Bomben tragen.',
    cost: 1,
  },
  { id: 'quiver', name: 'Großer Köcher', desc: 'Du kannst 99 statt 60 Pfeile tragen.', cost: 1 },
  {
    id: 'heartBloom',
    name: 'Herzblüte',
    desc: 'Aufgesammelte Herzen heilen doppelt so viel Leben.',
    cost: 2,
  },
  { id: 'luck', name: 'Glückskind', desc: 'Besiegte Gegner lassen öfter etwas fallen.', cost: 1 },
];

/** Schmied-Stufen: was die nächste Stufe kostet. */
export const SMITH = {
  sword: [
    null,
    null,
    { ore: 2, sparks: 60, name: 'Lichtklinge', desc: 'Jeder Schwerthieb macht mehr Schaden.' },
    {
      ore: 4,
      sparks: 150,
      name: 'Leuchtfeuerklinge',
      desc: 'Noch mehr Schaden und größere Reichweite.',
    },
  ],
  armor: [
    null,
    {
      ore: 2,
      sparks: 80,
      name: 'Lederwams',
      desc: 'Abwehr 12: Treffer kosten etwa ein Fünftel weniger Leben.',
    },
    {
      ore: 4,
      sparks: 160,
      name: 'Schuppenpanzer',
      desc: 'Abwehr 30: Treffer kosten fast die Hälfte weniger Leben.',
    },
  ],
};

const has = (id) => !!game.S?.talents[id];

export const stat = {
  rollCooldown: () => (has('swiftRoll') ? 0.3 : 0.5),
  spinCharge: () => (has('quickSpin') ? 0.38 : 0.55),
  magnet: () => (has('magnet') ? 56 : 28),
  maxBombs: () => (has('bombBag') ? 50 : 30),
  maxArrows: () => (has('quiver') ? 99 : 60),
  /** Anteil des maximalen Lebens, den ein aufgesammeltes Herz heilt. */
  heartHeal: () => (has('heartBloom') ? 0.4 : 0.2),
  dropBonus: () => (has('luck') ? 0.25 : 0),
  /** Zusätzlicher Schwertschaden durch Schmiedestufe. */
  swordBonus: () => (game.S ? game.S.swordLv - 1 : 0),
  /** Reichweiten-Faktor des Schwerts. */
  swordReach: () => (game.S?.swordLv >= 3 ? 1.15 : 1),
  finisher: () => has('finisher'),
};

/** Rüstungswert je Schmiedestufe. Er senkt jeden Treffer um Abwehr / (Abwehr + 50). */
export const ARMOR_DEF = [0, 12, 30];

/** Ausweichchance aus Geschick (höchstens 20 %). */
export const dodgeChance = (S = game.S) =>
  Math.min(0.2, Math.max(0, (attrOf('dex', S) - 10) * 0.004));

/** Grundwert samt Boni der Ausrüstung. */
export const attrOf = (id, S = game.S) => S.attr[id] + gear(S)[id];

/** Gesamte Abwehr aus Schmied-Rüstung und Ausrüstung. */
export const defense = (S = game.S) => (ARMOR_DEF[S.armor] || 0) + gear(S).def;

/**
 * Schaden eines Treffers in Lebenspunkten. `dmg` ist die Grundstärke des
 * Angreifers (1–3); sie wächst mit der Gebietsstufe und sinkt durch Abwehr.
 */
export function damageTaken(dmg, roll = Math.random()) {
  const S = game.S;
  if (dmg <= 0) return 0;
  if (roll < dodgeChance(S)) return 0;
  const L = areaLevel();
  let pts = dmg * 6 * (1 + (L - 1) * 0.1) * DIFFICULTIES[settings.diff].dmg;
  // Abwehr wirkt relativ zur Gebietsstufe: in späten Zeiten braucht man mehr davon
  const def = defense(S);
  pts *= 1 - def / (def + 50 + 10 * L);
  return Math.max(1, Math.round(pts));
}

/** Talent kaufen. @returns {string|null} Fehlertext oder null bei Erfolg */
export function learnTalent(id) {
  const t = TALENTS.find((x) => x.id === id);
  if (!t || has(id)) return 'Schon gelernt.';
  if (game.S.shards < t.cost) return `Dafür brauchst du ${t.cost} Lichtsplitter.`;
  game.S.shards -= t.cost;
  game.S.talents[id] = 1;
  return null;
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
/** Wertepunkte je Stufenaufstieg. */
export const PTS_PER_LV = 5;

/** Die vier Grundwerte. Startwert ist jeweils 10. */
export const ATTRS = [
  { id: 'str', name: 'Stärke', desc: 'Schwertschaden +3 % je Punkt über 10.' },
  { id: 'dex', name: 'Geschick', desc: 'Pfeil- und Wurfschaden +3 %, Ausweichen +0,4 % je Punkt.' },
  { id: 'vit', name: 'Ausdauer', desc: '+4 maximales Leben je Punkt über 10.' },
  {
    id: 'spi',
    name: 'Geist',
    desc: 'Schaden von Bomben, Haken und Wendeflügel +3 %, Heilung +3 %.',
  },
];

/** Erfahrung, die von Stufe `lv` zur nächsten nötig ist. */
export const xpNext = (lv) => Math.round(25 * lv ** 1.5 + 25);

/** Stufe der Gebiete: Gegner werden mit ihr stärker und geben mehr Erfahrung. */
const AREA_LV = {
  over: 2,
  moss: 1,
  dune: 2,
  tide: 3,
  ash: 4,
  frost: 5,
  bog: 6,
  ruin: 7,
  sky: 8,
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
  if (AREA_LV[w.id]) return AREA_LV[w.id];
  if (/^c_/.test(w.id)) return 4;
  return game.over && game.over !== w ? areaLevel(game.over) : 1;
}

/** Lebenskraft-Faktor der Gegner auf Stufe L. */
export const enemyHpMul = (L) => 1 + (L - 1) * 0.28;

/** Maximales Leben aus Stufe, Ausdauer und gefundenen Lebenskristallen. */
export function maxLife(S = game.S) {
  const g = gear(S);
  const base = 40 + 4 * (S.lv - 1) + 4 * (S.attr.vit + g.vit - 10) + S.lifeBonus + g.life;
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
  const amt = Math.round(S.max * frac * (1 + (attrOf('spi', S) - 10) * 0.03));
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
  const lvm = (1 + (S.lv - 1) * 0.05) * (1 + shadowDmg(S));
  const g = gear(S);
  const a = (id) => 1 + (S.attr[id] + g[id] - 10) * 0.03;
  if (src === 'sword') return lvm * a('str') * (1 + g.dmg / 100);
  if (src === 'arrow' || src === 'rock') return lvm * a('dex') * (1 + g.rng / 100);
  return lvm * a('spi') * (1 + g.tool / 100);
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
    S.pts += PTS_PER_LV;
    ups++;
  }
  if (S.lv >= MAX_LV) S.xp = 0;
  if (ups) {
    refreshStats(S);
    S.hp = S.max;
  }
  return ups;
}

/** Einen Wertepunkt verteilen. @returns {boolean} */
export function spendPoint(id, S = game.S) {
  if (S.pts <= 0 || !ATTRS.some((a) => a.id === id)) return false;
  S.pts--;
  S.attr[id]++;
  refreshStats(S);
  if (id === 'vit') S.hp = Math.min(S.max, S.hp + 4);
  return true;
}
