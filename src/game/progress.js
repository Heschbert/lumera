/**
 * Fortschritt: Stufen und Erfahrung, vier Grundwerte, Ausrüstung beim Schmied
 * und Talente aus Lichtsplittern. Alle davon abhängigen Spielwerte werden hier berechnet –
 * der restliche Code fragt nur `stat.*` ab statt Zahlen fest einzubauen.
 */
import { game } from '../core/state.js';
import { DIFFICULTIES, settings } from '../core/settings.js';
import { gear } from './loot.js';
import { lightLife, shadowDmg } from './choices.js';

/**
 * Talentbaum in drei Zweigen. Jeder Rang kostet einen Talentpunkt; Punkte gibt es
 * einen je Stufenaufstieg und einen je Lichtsplitter. `req` ist das Talent darüber
 * im Baum (mindestens Rang 1), `lv` die nötige Stufe, `row` die Zeile im Zweig.
 * Fähigkeiten (`skill`) liegen auf der blauen Lichtkugel und kosten Licht.
 */
export const BRANCHES = [
  { id: 'blade', name: 'Klinge', desc: 'Nahkampf, Rolle und Abwehr' },
  { id: 'hunt', name: 'Jäger', desc: 'Bogen, Bomben und Werkzeuge' },
  { id: 'light', name: 'Lichtträger', desc: 'Licht-Magie und Heilung' },
];

export const TALENTS = [
  // Klinge
  {
    id: 'edge',
    br: 'blade',
    row: 0,
    max: 5,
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
    max: 3,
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
    name: 'Laterne',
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
  /** Schadensfaktor des Rundumschlags. */
  spinMul: () => 1 + 0.2 * rank('storm'),
  /** Kritische Treffer in Prozent aus Talenten. */
  crit: () => 3 * rank('instinct'),
  /** Abwehr aus Talenten. */
  guard: () => 4 * rank('guard'),
};

// ---------- Talentpunkte ----------

/** Alle bisher erhaltenen Talentpunkte: einer je Stufenaufstieg, einer je Lichtsplitter. */
export const talentTotal = (S = game.S) => S.lv - 1 + S.shards;
/** Ausgegebene Talentpunkte. */
export const talentSpent = (S = game.S) => TALENTS.reduce((n, t) => n + (S.talents[t.id] || 0), 0);
/** Noch freie Talentpunkte. */
export const talentFree = (S = game.S) => Math.max(0, talentTotal(S) - talentSpent(S));

/**
 * Warum ein Talent gerade nicht steigen kann, oder null.
 * @returns {string|null}
 */
export function talentBlock(id, S = game.S) {
  const t = TALENTS.find((x) => x.id === id);
  if (!t) return 'Unbekanntes Talent.';
  const r = rank(id, S);
  if (r >= t.max) return 'Schon voll ausgebaut.';
  if (S.lv < t.lv) return `Erst ab Stufe ${t.lv}.`;
  if (t.req && !rank(t.req, S))
    return `Braucht zuerst „${TALENTS.find((x) => x.id === t.req).name}“.`;
  if (talentFree(S) <= 0) return 'Kein Talentpunkt frei. Mit jeder Stufe gibt es einen.';
  return null;
}

/** Talent um einen Rang steigern. @returns {string|null} Fehlertext oder null bei Erfolg */
export function learnTalent(id, S = game.S) {
  const err = talentBlock(id, S);
  if (err) return err;
  S.talents[id] = rank(id, S) + 1;
  const t = TALENTS.find((x) => x.id === id);
  // Die erste gelernte Fähigkeit kommt gleich auf die Lichtkugel
  if (t.skill && !S.skill) S.skill = id;
  refreshStats(S);
  return null;
}

/** Funken für das Neuverteilen beim Orakel: 10 je ausgegebenem Punkt, mindestens 20. */
export const resetCost = (S = game.S) => Math.max(20, 10 * talentSpent(S));

/** Alle Talente zurücksetzen (die Punkte bleiben). @returns {string|null} */
export function resetTalents(S = game.S) {
  if (!talentSpent(S)) return 'Du hast noch keine Talente gelernt.';
  const c = resetCost(S);
  if (S.sparks < c) return `Dafür brauchst du ${c} Funken.`;
  S.sparks -= c;
  S.talentBak = { talents: { ...S.talents }, skill: S.skill };
  S.talents = {};
  S.skill = null;
  refreshStats(S);
  return null;
}

/** Gibt es eine Verteilung, die das Orakel wiederherstellen kann? */
export const hasTalentBackup = (S = game.S) =>
  !talentSpent(S) && !!S.talentBak && Object.keys(S.talentBak.talents).length > 0;

/** Letztes Neuordnen rückgängig machen (kostenlos, solange noch nichts neu verteilt wurde). */
export function restoreTalents(S = game.S) {
  if (!hasTalentBackup(S)) return 'Es gibt nichts wiederherzustellen.';
  S.talents = { ...S.talentBak.talents };
  S.skill = S.talentBak.skill;
  S.talentBak = { talents: {}, skill: null };
  refreshStats(S);
  return null;
}

// ---------- Licht (blaue Kugel) ----------

/** Höchstes Licht: wächst mit Stufe, Geist und Lichtquell. */
export const maxLight = (S = game.S) =>
  Math.round(20 + (S.lv - 1) + 2 * Math.max(0, attrOf('spi', S) - 10) + 4 * rank('well', S));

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

/** Ausweichchance aus Geschick (höchstens 20 %). */
export const dodgeChance = (S = game.S) =>
  Math.min(0.2, Math.max(0, (attrOf('dex', S) - 10) * 0.004));

/** Grundwert samt Boni der Ausrüstung. */
export const attrOf = (id, S = game.S) => S.attr[id] + gear(S)[id];

/** Gesamte Abwehr aus Schmied-Rüstung und Ausrüstung. */
export const defense = (S = game.S) =>
  (ARMOR_DEF[S.armor] || 0) + gear(S).def + 4 * rank('guard', S);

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
  const t = (id) => 0.05 * rank(id, S);
  if (src === 'sword') return lvm * a('str') * (1 + g.dmg / 100 + t('edge'));
  if (src === 'arrow' || src === 'rock') return lvm * a('dex') * (1 + g.rng / 100 + t('aim'));
  if (src === 'light') return lvm * a('spi');
  return lvm * a('spi') * (1 + g.tool / 100 + t('tinker'));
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
