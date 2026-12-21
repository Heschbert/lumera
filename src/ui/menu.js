/**
 * Pausemenü mit Reitern in einer Seitenleiste: Held, Inventar, Talente, Begleiter,
 * Aufgaben, Tagebuch, Karte, Reise, Optionen; darunter Weiterspielen und Hauptmenü. Alles DOM über el(), also ohne HTML-Strings; die Karte ist
 * ein eigenes Canvas aus ui/mapview.js.
 */
import { digsFound } from '../game/dig.js';
import { ECAVES } from '../world/epochcaves.js';
import { setVolumes } from '../audio/audio.js';
import { ITEM_NAMES, store } from '../core/save.js';
import { APP_VERSION } from '../core/config.js';
import { BUTTON_SIZES, DIFFICULTIES, diff, saveSettings, settings } from '../core/settings.js';
import { game } from '../core/state.js';
import { TRADE_ITEMS } from '../game/story.js';
import {
  ATTRS,
  BRANCHES,
  TALENTS,
  areaLevel,
  attrOf,
  defense,
  dodgeChance,
  learnTalent,
  knownSkills,
  maxLight,
  rank,
  skillCost,
  talentBlock,
  talentFree,
  talentTotal,
  nextUpgrade,
  power,
  refreshStats,
  spendPoint,
  xpNext,
} from '../game/progress.js';
import { goHome } from '../game/flow.js';
import {
  BAG_SIZE,
  KIND_NAME,
  MODS,
  RARITY,
  SLOTS,
  compare,
  equip,
  gear,
  potMax,
  salvage,
  salvageValue,
  slotFor,
  unequip,
} from '../game/loot.js';
import { itemIcon } from './itemicon.js';
import {
  BOND_AT,
  BOND_MAX,
  COMPANIONS,
  COMP_IDS,
  COMP_SLOTS,
  SPECIAL_AT,
  bondLevel,
  canSwitch,
  compEquip,
  compStats,
  compUnequip,
  ALLY_NAMES,
  ally,
  setActive,
  setHeart,
  talkLine,
  careState,
  feedComp,
} from '../game/companions.js';
import { restartRoom } from '../game/rooms.js';
import {
  CHAPTERS,
  QUESTS,
  chapterTally,
  mainProgress,
  questStatus,
  storyShare,
} from '../game/quests.js';
import { PLACE, fmtTime } from '../render/hud.js';
import { hasSprite, spriteCanvas } from '../render/sprites.js';
import { devPanel } from './devpanel.js';
import { reportPanel } from './report.js';
import { DEBUG } from '../core/debug.js';
import { PAGES, TONES, balance, lightLife, lightRebate, shadowDmg } from '../game/choices.js';
import { EPOCHS } from '../world/epochs.js';
import { el } from './dom.js';
import { focusOnGoal, goalSpot, mapView } from './mapview.js';
import { hideHint } from './toast.js';

export const ITEM_LABEL = {
  sword: 'Schwert',
  bombs: 'Bomben',
  fins: 'Wellenflossen',
  bow: 'Glutbogen',
  hook: 'Enterhaken',
  lantern: 'Sturmlaterne',
  glove: 'Kraftreif',
  boomerang: 'Wendeflügel',
};
const SWORD_NAME = ['', 'Lehrlingsklinge', 'Lichtklinge', 'Leuchtfeuerklinge'];
const ARMOR_NAME = ['Reisekleidung', 'Lederwams', 'Schuppenpanzer'];

/** Reiter in der Seitenleiste, nach Wichtigkeit geordnet. */
const TABS = [
  ['char', 'Held'],
  ['gear', 'Inventar'],
  ['talents', 'Talente'],
  ['quests', 'Aufgaben'],
  ['diary', 'Tagebuch'],
  ['options', 'Optionen'],
];

/**
 * Unterreiter: jeder Reiter zeigt höchstens eine Bildschirmseite, Mehr steckt in diesen Knöpfen.
 * `when` blendet einen Unterreiter aus, solange es dort nichts gibt.
 */
const SUBS = {
  char: [
    ['over', 'Übersicht'],
    ['attr', 'Werte'],
    ['doggo', 'Doggo', () => game.S.comp.have.doggo],
  ],
  gear: [
    ['eq', 'Ausrüstung'],
    ['bag', 'Rucksack'],
    ['supp', 'Vorräte'],
  ],
  quests: [
    ['now', 'Jetzt'],
    ['story', 'Geschichte'],
    ['list', 'Aufgaben'],
    ['map', 'Karte'],
  ],
  diary: [
    ['choices', 'Entscheidungen'],
    ['pages', 'Fremde Seiten', () => PAGES.some((_, i) => game.S.flags['page_' + (i + 1)])],
  ],
  options: [
    ['game', 'Spiel'],
    ['sound', 'Ton & Tasten'],
    ['dev', 'Test', () => settings.dev || DEBUG],
  ],
};
const sub = { char: 'over', gear: 'eq', quests: 'now', diary: 'choices', options: 'game' };

/** Leiste der Unterreiter oben im Feld. */
function subBar(tab) {
  const list = SUBS[tab].filter(([, , when]) => !when || when());
  if (!list.some(([id]) => id === sub[tab])) sub[tab] = list[0][0];
  return el(
    'div',
    { class: 'seg subs' },
    ...list.map(([id, name]) => {
      const b = el(
        'button',
        {
          class: id === sub[tab] ? 'on' : '',
          onclick: () => {
            if (id === 'map') return show('map');
            sub[tab] = id;
            show(tab);
          },
        },
        name,
      );
      b.dataset.sub = id;
      return b;
    }),
  );
}

let root = null;
let panel = null;
let tabBar = null;
let homeBtn = null,
  noSaveBtn = null;
const heldBadge = el('span', { class: 'badge-n hide' });
const talBadge = el('span', { class: 'badge-n hide' });
let current = 'char';
let mapBack = 'quests';
let onClose = () => {};
let onTitle = () => {};

/** Pixel-Symbol als kleines DOM-Canvas. */
function icon(name, z = 3) {
  const c = document.createElement('canvas');
  if (!hasSprite(name)) return c;
  const s = spriteCanvas(name);
  c.width = s.width * z;
  c.height = s.height * z;
  c.className = 'icon';
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(s, 0, 0, c.width, c.height);
  return c;
}

/** Zähler für den Sammelstand: [geschafft, gesamt]. */
function tallies() {
  const S = game.S,
    o = game.over;
  const count = (arr, f) => [arr.filter(f).length, arr.length];
  const isSide = (q) => !q.main && !q.ep;
  const side = questStatus(S).filter(isSide);
  const caves = o.ent.filter((e) => e.cave);
  const visitedWorld = (id) => Object.keys(S.visited).some((k) => k.startsWith(id + ':'));
  return {
    dungeons: count(Object.keys(PLACE), (d) => S.done[d]),
    side: [side.filter((q) => q.finished).length, QUESTS.filter(isSide).length],
    beacons: count(o.beacons || [], (b) => S.beacons[b.id]),
    chests: count(o.chests || [], (c) => S.opened[c.id]),
    // Höhlen in Lumera und je eine in den Epochen (#91)
    caves: [
      caves.filter((c) => visitedWorld(c.d)).length +
        Object.keys(ECAVES).filter((ep) => visitedWorld('k_' + ep)).length,
      caves.length + Object.keys(ECAVES).length,
    ],
    // Geheimnisse: Katze, Buschgeist, Sternschnuppe und Doggos ausgegrabene Schätze (#92)
    secrets: [
      [S.pets > 0, S.flags.bushspirit, S.flags.wish].filter(Boolean).length + digsFound(S),
      3 + 26,
    ],
  };
}

function bar(frac) {
  const fill = el('div', { class: 'fill' });
  fill.style.width = Math.round(frac * 100) + '%';
  return el('div', { class: 'bar' }, fill);
}

function journeyPanel() {
  const S = game.S;
  const mp = mainProgress(S);
  const t = tallies();
  const frac = ([a, b]) => (b ? a / b : 1);
  const story = storyShare(S);
  const tally = chapterTally(S);
  const total =
    (story + frac(t.side) + frac(t.beacons) + frac(t.chests) + frac(t.caves) + frac(t.secrets)) / 6;
  const now = mp.cur
    ? el(
        'div',
        { class: 'nowbox' },
        el('small', {}, `Kapitel ${mp.ch} von ${CHAPTERS.length - 1} · ${CHAPTERS[mp.ch]}`),
        el('b', {}, '★ ' + mp.cur.text),
        el(
          'button',
          {
            id: 'exploreBtn',
            class: 'sec',
            onclick: () => {
              settings.arrow = !settings.arrow;
              saveSettings();
              show('quests');
            },
          },
          settings.arrow ? 'Frei erkunden (Pfeil aus)' : 'Zielpfeil wieder zeigen',
        ),
        goalSpot()
          ? el(
              'button',
              {
                id: 'goalMapBtn',
                onclick: () => {
                  focusOnGoal();
                  show('map');
                },
              },
              'Auf der Karte zeigen',
            )
          : null,
      )
    : el(
        'div',
        { class: 'nowbox' },
        el('b', {}, '★ Lumera leuchtet wieder. Die Geschichte ist geschafft!'),
        el('small', {}, 'Du kannst weiter frei erkunden und alles sammeln.'),
      );
  const home =
    game.world && game.over && !game.boss
      ? el(
          'button',
          {
            class: 'homebtn',
            onclick: () => {
              if (goHome()) onClose();
            },
          },
          '⌂ Heimreise ins Dorf',
        )
      : null;
  const stuck =
    game.world && game.world.def && game.room && !game.boss
      ? el(
          'div',
          { class: 'nowbox' },
          el('small', {}, 'Festgesteckt? Steine falsch geschoben oder kein Weg mehr raus?'),
          el(
            'button',
            {
              onclick: () => {
                if (restartRoom()) onClose();
              },
            },
            'Raum neu starten',
          ),
        )
      : null;
  const chapters = CHAPTERS.map((name, i) => {
    const steps = mp.steps.filter((st) => st.ch === i);
    const [cdone, ctotal] = tally[i];
    const state = i < mp.ch ? 'done' : i === mp.ch ? 'cur' : 'lock';
    return el(
      'div',
      { class: 'chap ' + state },
      el(
        'div',
        { class: 'chead' },
        el(
          'span',
          {},
          (state === 'done' ? '✓ ' : state === 'cur' ? '▶ ' : '🔒 ') +
            `Kapitel ${i}: ${state === 'lock' ? '???' : name}`,
        ),
        el('span', { class: 'cnt' }, `${cdone}/${ctotal}`),
      ),
      state === 'cur'
        ? el(
            'ol',
            {},
            ...steps.map((st) =>
              el(
                'li',
                { class: st.done ? 'ok' : st === mp.cur ? 'now' : 'later' },
                st.done || st === mp.cur ? st.short : '…',
              ),
            ),
          )
        : null,
    );
  });
  const row = (label, [a, b], extra = '') =>
    el('div', { class: 'stat' }, el('span', {}, label), el('b', {}, `${a} / ${b}${extra}`));
  const part = sub.quests;
  if (part === 'story')
    return [
      el(
        'div',
        { class: 'progress' },
        el('span', {}, `Geschichte ${Math.round(story * 100)} %`),
        bar(story),
      ),
      el('div', { class: 'chaps' }, ...chapters),
    ];
  if (part === 'list') return questList();
  return [
    now,
    home,
    stuck,
    el(
      'div',
      { class: 'grid2' },
      el('div', { class: 'stat' }, el('span', {}, 'Sammelstand'), el('b', {}, pct(total))),
      row('Dungeons', t.dungeons),
      row('Nebenaufgaben', t.side),
      row('Leuchtfeuer', t.beacons),
      row('Truhen', t.chests),
      row('Höhlen', t.caves),
      row('Geheimnisse', t.secrets),
      el('div', { class: 'stat' }, el('span', {}, 'Spielzeit'), el('b', {}, fmtTime(S.time))),
    ),
  ];
}

/** Reiter Aufgaben: Jetzt (Ziel und Sammelstand), Geschichte, alle Aufgaben, Karte. */
function questsPanel() {
  return [subBar('quests'), ...journeyPanel()];
}

function questList() {
  // Offene zuerst, erledigte danach
  const qs = [...questStatus(game.S)].sort((a, b) => a.finished - b.finished);
  return qs.map((q) => {
    const st = q.finished ? null : q.steps[q.current];
    // Jede Aufgabe antippen: Hauptaufgabe = Standard (goldener Pfeil), Nebenaufgabe = blauer Pfeil
    const side = !q.main && !q.ep;
    const pinned = side && game.pin === q.id && st && st.at;
    const active = !q.finished && (side ? pinned : !game.pin);
    const note = q.finished
      ? null
      : !side
        ? active
          ? 'Aktiv: goldener Zielpfeil.'
          : 'Tippen: wieder zur Hauptaufgabe (goldener Pfeil)'
        : pinned
          ? 'Aktiv: blauer Zielpfeil. Tippen für die Hauptaufgabe.'
          : st && st.at
            ? 'Tippen: blauer Zielpfeil hierher'
            : 'Hier gibt es keinen Pfeil – das musst du selbst herausfinden.';
    return el(
      'section',
      {
        class:
          'quest' +
          (q.finished ? ' done' : '') +
          (active ? ' pinned' : '') +
          (pinned ? ' side' : ''),
        onclick: q.finished
          ? null
          : () => {
              game.pin = side && !pinned && st.at ? q.id : null;
              show('quests');
            },
      },
      el(
        'h3',
        {},
        (q.main ? '★ ' : pinned ? '➤ ' : '') + q.title + (q.finished ? ' – erledigt' : ''),
      ),
      el(
        'ol',
        {},
        ...q.steps
          .filter((s, i) => i <= q.current || q.finished)
          .map((s) => el('li', { class: s.done ? 'ok' : 'now' }, s.text)),
      ),
      note ? el('small', { class: 'qnote' }, note) : null,
    );
  });
}

/** Prozent-Text für einen Schadensfaktor. */
const pct = (f) => Math.round(f * 100) + ' %';

/** Wie viel Lio gerade verteilen kann (Zahl für das Abzeichen am Reiter). */
const spendable = (S = game.S) => S.pts;

/** Kasten oben im Reiter Held: was steht zum Ausgeben bereit? */
function budgetBox() {
  const S = game.S;
  const tp = talentFree(S);
  const chip = (on, big, label, small, go) =>
    el(
      'div',
      { class: 'chip' + (on ? ' on' : ''), onclick: go },
      el('b', {}, big),
      el('span', {}, label),
      el('small', {}, small),
    );
  return el(
    'div',
    { class: 'budget' },
    chip(
      S.pts > 0,
      String(S.pts),
      S.pts === 1 ? 'Punkt frei' : 'Punkte frei',
      S.pts > 0 ? 'Tippen: bei den Werten verteilen' : 'Nächste Stufe: 5 neue',
      () => {
        sub.char = 'attr';
        show('char');
      },
    ),
    chip(
      tp > 0,
      String(tp),
      tp === 1 ? 'Talentpunkt' : 'Talentpunkte',
      tp > 0 ? 'Tippen: zu den Talenten' : 'Nächste Stufe: 1 neuer',
      () => show('talents'),
    ),
  );
}

const LEAN_TEXT = {
  gleich: 'Die Waage steht ruhig. Noch hat dich nichts in eine Richtung gezogen.',
  licht: 'Die Waage neigt sich zum Licht. Menschen vertrauen dir schneller.',
  schatten: 'Die Waage neigt sich zum Schatten. Man macht dir Platz – aus Angst.',
};

/** Waage zwischen Licht und Schatten; `small` für die Kurzfassung im Reiter Held. */
function scaleBox(small) {
  const b = balance();
  const knob = el('i', { class: 'knob' });
  // Links Licht, rechts Schatten; erst ab 10 Punkten Ausschlag bis an den Rand
  const swing = (b.light - b.shadow) / Math.max(10, b.light + b.shadow);
  knob.style.left = `${Math.round(50 - swing * 46)}%`;
  const fx = [];
  if (b.light)
    fx.push(
      `+${Math.round(lightLife() * 100)} % Leben, ${Math.round(lightRebate() * 100)} % Nachlass`,
    );
  if (b.shadow) fx.push(`+${Math.round(shadowDmg() * 100)} % Schaden`);
  return el(
    'div',
    { class: 'scale' + (small ? ' small' : '') + ' ' + b.lean },
    el(
      'div',
      { class: 'ends' },
      el('span', { class: 'l' }, `☀ Licht ${b.light}`),
      el('span', { class: 's' }, `Schatten ${b.shadow} ☾`),
    ),
    el('div', { class: 'beam' }, knob),
    el('small', {}, small ? fx.join(' · ') || 'Noch keine Wirkung' : LEAN_TEXT[b.lean]),
  );
}

/**
 * Tagebuch (#66), kompakt: oben die Waage in Kurzform, darunter Unterreiter. Entscheidungen
 * nach Zeiten gruppiert und einklappbar (die jüngste Zeit offen), je Zeile Ton, Antwort und
 * Ausgang; die Frage dazu klappt bei Bedarf auf. Fremde Seiten ebenso einklappbar.
 */
function diaryPanel() {
  const st = game.S.story;
  const out = [scaleBox(true), subBar('diary')];
  if (sub.diary === 'pages') {
    PAGES.forEach((t, i) => {
      if (!game.S.flags['page_' + (i + 1)]) return;
      out.push(
        el(
          'details',
          { class: 'dentry page' },
          el('summary', {}, `Seite ${i + 1}: „${t.split(' ').slice(0, 7).join(' ')} …“`),
          el('p', {}, '„' + t + '“'),
        ),
      );
    });
    return out;
  }
  if (!st.log.length) {
    out.push(
      el(
        'p',
        { class: 'hint' },
        'Noch nichts entschieden. Wenn du wählen musst, schreibt Lio es hier auf – und später auch, was daraus wurde.',
      ),
    );
    return out;
  }
  const groups = [];
  for (const e of st.log) {
    let g = groups.find((x) => x.ep === e.ep);
    if (!g) groups.push((g = { ep: e.ep, list: [] }));
    g.list.push(e);
  }
  groups.reverse().forEach((g, gi) => {
    const box = el(
      'details',
      { class: 'dgroup' },
      el('summary', {}, `${EPOCHS[g.ep]?.name || 'Unterwegs'} · ${g.list.length}`),
      ...g.list.map((e) => {
        const tone = TONES[e.tone];
        return el(
          'details',
          { class: 'dentry' + (e.tone ? ' tone-' + e.tone : '') },
          el(
            'summary',
            {},
            el('b', {}, (tone ? tone.sym + ' ' : '') + e.k),
            el('span', { class: e.out ? 'out' : 'out open' }, e.out ? '→ ' + e.out : '→ offen'),
          ),
          el('p', {}, e.t),
        );
      }),
    );
    if (gi === 0) box.open = true;
    out.push(box);
  });
  return out;
}

/** Charakter: Stufe, Erfahrung, Grundwerte zum Verteilen und was sie bewirken. */
function charPanel() {
  const S = game.S;
  const row = (label, value) =>
    el('div', { class: 'stat' }, el('span', {}, label), el('b', {}, value));
  const next = xpNext(S.lv);
  const g = gear();
  const attrs = ATTRS.map((a) =>
    el(
      'div',
      { class: 'talent' },
      el(
        'div',
        {},
        el('b', {}, `${a.name}: ${attrOf(a.id)}` + (g[a.id] ? ` (+${g[a.id]})` : '')),
        el('p', {}, a.desc),
      ),
      S.pts > 0
        ? el(
            'button',
            {
              onclick: () => {
                if (spendPoint(a.id)) {
                  store();
                  show('char');
                }
              },
            },
            '+1',
          )
        : el('span', { class: 'badge' }, String(S.attr[a.id])),
    ),
  );
  const L = areaLevel();
  if (sub.char === 'doggo') return [subBar('char'), ...compPanel()];
  if (sub.char === 'attr')
    return [
      subBar('char'),
      el(
        'p',
        { class: 'hint' },
        S.pts > 0
          ? `Du hast ${S.pts} freie ${S.pts === 1 ? 'Punkt' : 'Punkte'}. Tippe auf +1, um sie zu verteilen.`
          : 'Mit jeder Stufe bekommst du 5 Punkte zum Verteilen.',
      ),
      el('div', { class: 'grid2 attrs' }, ...attrs),
      el(
        'div',
        { class: 'grid2' },
        row('Schwertschaden', pct(power('sword'))),
        row('Pfeile und Würfe', pct(power('arrow'))),
        row('Bomben, Haken', pct(power('bomb'))),
        row('Abwehr', String(defense())),
        row('Ausweichen', pct(dodgeChance())),
        row('Licht', String(maxLight())),
        g.crit ? row('Kritische Treffer', g.crit + ' %') : null,
        g.ls ? row('Lebensraub', g.ls + ' %') : null,
        g.spd ? row('Lauftempo', '+' + g.spd + ' %') : null,
        g.luck ? row('Bessere Beute', '+' + g.luck + ' %') : null,
        g.regen ? row('Erholung', `+${g.regen} Leben / 5 s`) : null,
      ),
    ];
  return [
    subBar('char'),
    budgetBox(),
    S.lv < 50 ? bar(S.xp / next) : bar(1),
    el(
      'p',
      { class: 'hint' },
      `Lio · Stufe ${S.lv} · ` +
        (S.lv < 50 ? `Erfahrung ${S.xp} / ${next}` : 'Höchste Stufe erreicht'),
    ),
    row('Leben', `${Math.ceil(S.hp)} / ${S.max}`),
    row('Gefahr hier', `Gebietsstufe ${L}` + (L > S.lv + 2 ? ' – vorsichtig!' : '')),
    scaleBox(true),
  ];
}

/** Ausgewähltes Teil im Inventar: { from: 'eq'|'inv', key: Platz oder Nummer }. */
let picked = null;

/** Eigenschaften eines Teils als Zeilen. */
function modLines(it) {
  return Object.entries(it.m).map(([k, v]) => el('div', { class: 'mod' }, MODS[k].txt(v)));
}

/** Zeilen „besser/schlechter“ gegenüber dem angelegten Teil. */
function compareLines(it, other) {
  if (!other) return [el('p', { class: 'hint' }, 'Der Platz ist frei.')];
  const diff = compare(it, other);
  if (!diff.length) return [el('p', { class: 'hint' }, 'Gleich stark wie das angelegte Teil.')];
  return diff.map(([k, d]) =>
    el(
      'div',
      { class: d > 0 ? 'mod up' : 'mod down' },
      (d > 0 ? '▲ ' : '▼ ') + MODS[k].txt(Math.abs(d)).replace(/^\+/, ''),
    ),
  );
}

/** Kasten mit Name, Werten, Vergleich und Knöpfen zum gewählten Teil. */
function itemDetail() {
  const S = game.S;
  if (!picked) return el('p', { class: 'hint idetail' }, 'Tippe auf ein Teil, um es anzusehen.');
  const it = picked.from === 'eq' ? S.eq[picked.key] : S.inv.find((x) => x.u === picked.key);
  if (!it) {
    picked = null;
    return itemDetail();
  }
  const name = el('b', { class: 'iname r' + it.r }, it.n);
  const head = el(
    'div',
    {},
    name,
    el('p', { class: 'hint' }, `${RARITY[it.r].name} · ${KIND_NAME[it.s]} · Stufe ${it.lv}`),
  );
  const act = (label, f) =>
    el(
      'button',
      {
        onclick: () => {
          f();
          refreshStats();
          store();
          show('gear');
        },
      },
      label,
    );
  const parts = [head, ...modLines(it)];
  if (picked.from === 'inv') {
    parts.push(el('h4', {}, 'Im Vergleich'), ...compareLines(it, S.eq[slotFor(it)]));
    const v = salvageValue(it);
    parts.push(
      el(
        'div',
        { class: 'iact' },
        act('Anlegen', () => {
          equip(it.u);
          picked = { from: 'eq', key: Object.keys(S.eq).find((k) => S.eq[k]?.u === it.u) };
        }),
        act(`Zerlegen (+${v.sparks} Funken${v.ore ? `, +${v.ore} Erz` : ''})`, () => {
          salvage(it.u);
          picked = null;
        }),
      ),
    );
  } else {
    const full = S.inv.length >= BAG_SIZE;
    parts.push(
      el(
        'div',
        { class: 'iact' },
        full
          ? el('p', { class: 'hint' }, 'Der Rucksack ist voll.')
          : act('Ablegen', () => {
              unequip(picked.key);
              picked = { from: 'inv', key: it.u };
            }),
      ),
    );
  }
  return el('div', { class: 'idetail' }, ...parts);
}

/** Ein Feld mit Symbol; leer zeigt es die Art blass. */
function cell(it, sel, onclick, kind, label) {
  const c = el(
    'div',
    { class: 'cell' + (it ? ' r' + it.r : '') + (sel ? ' sel' : ''), onclick },
    itemIcon(it, 2, kind),
  );
  if (label && !it) c.append(el('span', {}, label));
  return c;
}

/** Inventar: Puppe mit zehn Plätzen, Rucksack, Werkzeuge und Vorräte. */
function gearPanel() {
  const S = game.S;
  const pick = (from, key) => () => {
    picked = picked && picked.from === from && picked.key === key ? null : { from, key };
    show('gear');
  };
  const doll = el(
    'div',
    { class: 'doll' },
    ...SLOTS.map(([slot, label, kind]) => {
      const c = cell(
        S.eq[slot],
        picked?.from === 'eq' && picked.key === slot,
        pick('eq', slot),
        kind,
        label,
      );
      c.classList.add('s-' + slot);
      return c;
    }),
  );
  const bag = el(
    'div',
    { class: 'bag' },
    ...Array.from({ length: BAG_SIZE }, (_, i) => {
      const it = S.inv[i];
      return it
        ? cell(it, picked?.from === 'inv' && picked.key === it.u, pick('inv', it.u))
        : el('div', { class: 'cell empty' });
    }),
  );
  const tools = ITEM_NAMES.filter((n) => S.items[n]).map((n) =>
    el('div', { class: 'item' }, icon('icon_' + n, 2), el('span', {}, ITEM_LABEL[n])),
  );
  const row = (label, value) =>
    el('div', { class: 'stat' }, el('span', {}, label), el('b', {}, value));
  const up = (kind) => {
    const u = nextUpgrade(kind);
    return u ? `bei Hadra ${u.name} (${u.ore} Erz, ${u.sparks} Funken)` : 'Höchste Stufe';
  };
  if (sub.gear === 'bag')
    return [
      subBar('gear'),
      el(
        'div',
        { class: 'invtop' },
        el(
          'div',
          { class: 'bagwrap' },
          el('small', { class: 'hint' }, `Rucksack ${S.inv.length}/${BAG_SIZE}`),
          bag,
        ),
        itemDetail(),
      ),
    ];
  if (sub.gear === 'supp')
    return [
      subBar('gear'),
      el(
        'div',
        { class: 'items tools' },
        ...(tools.length ? tools : [el('p', {}, 'Noch keine Werkzeuge gefunden.')]),
      ),
      el(
        'div',
        { class: 'grid2' },
        row('Heiltränke (H)', `${S.pots} / ${potMax()}`),
        row('Bomben', String(S.bombs)),
        row('Pfeile', String(S.arrows)),
        row('Funken', String(S.sparks)),
        row('Gluterz', String(S.ore)),
        row('Lichtsplitter', String(S.shards)),
        row('Linsen', `${S.lenses}/4`),
        S.trade > 0 && S.trade < TRADE_ITEMS.length
          ? row('Tauschgegenstand', TRADE_ITEMS[S.trade])
          : null,
        row('Schwert', SWORD_NAME[S.swordLv]),
        row('Rüstung', ARMOR_NAME[S.armor]),
      ),
      el('p', { class: 'hint' }, `Schwert: ${up('sword')} · Rüstung: ${up('armor')}`),
    ];
  return [subBar('gear'), el('div', { class: 'invtop' }, doll, itemDetail())];
}

/** Ausgewählter Ausrüstungsplatz eines Begleiters: { id, slot } oder null. */
let compPick = null;
/** Zuletzt gesagte Zeile im Begleiter-Reiter. */
let compSaid = null;

/** Karte eines Begleiters mit Werten, Bindung, Fähigkeiten und Ausrüstung. */
function compCard(id) {
  const S = game.S;
  const d = COMPANIONS[id];
  const c = S.comp.have[id];
  const active = S.comp.act === id;
  const heart = S.comp.heart === id;
  const st = compStats(id);
  const bl = bondLevel(c.bond);
  const nextAt = BOND_AT[Math.min(BOND_MAX, bl + 1)];
  const redo = () => {
    store();
    show('char');
  };
  const btn = (label, f, on = true) =>
    on
      ? el(
          'button',
          {
            onclick: () => {
              f();
              redo();
            },
          },
          label,
        )
      : null;
  const sw = canSwitch();
  const slots = COMP_SLOTS.map(([slot, label, kinds]) => {
    const it = c.eq[slot];
    const sel = compPick && compPick.id === id && compPick.slot === slot;
    return cell(
      it,
      sel,
      () => {
        compPick = sel ? null : { id, slot };
        show('char');
      },
      kinds[0],
      label,
    );
  });
  let picker = null;
  if (compPick && compPick.id === id) {
    const [slot, label, kinds] = COMP_SLOTS.find((x) => x[0] === compPick.slot);
    const fit = S.inv.filter((x) => kinds.includes(x.s));
    const cur = c.eq[slot];
    picker = el(
      'div',
      { class: 'idetail' },
      cur ? el('b', { class: 'iname r' + cur.r }, cur.n) : el('b', {}, `${label}: frei`),
      ...(cur ? modLines(cur) : []),
      cur ? btn('Ablegen', () => compUnequip(id, slot), S.inv.length < BAG_SIZE) : null,
      el('h4', {}, fit.length ? 'Aus dem Rucksack anlegen:' : 'Nichts Passendes im Rucksack.'),
      el(
        'div',
        { class: 'bag' },
        ...fit.map((it) =>
          cell(it, false, () => {
            compEquip(id, slot, it.u);
            redo();
          }),
        ),
      ),
    );
  }
  return el(
    'div',
    { class: 'comp' + (active ? ' on' : '') },
    el(
      'div',
      { class: 'chead' },
      el('b', {}, (heart ? '♥ ' : '') + d.name),
      el('span', { class: 'hint' }, ` ${d.role} aus der ${d.epName} · Stufe ${S.lv}`),
    ),
    el(
      'div',
      { class: 'stat' },
      el(
        'span',
        {},
        `Bindung ${'♥'.repeat(bl)}${'♡'.repeat(BOND_MAX - bl)}` +
          (bl < BOND_MAX ? ` (${Math.floor(c.bond)} / ${nextAt})` : ' – tief verbunden'),
      ),
      el('b', {}, `Leben ${st.max} · Schaden ${Math.round(st.dmg * 10)} · Abwehr ${st.def}`),
    ),
    bar(bl < BOND_MAX ? (c.bond - BOND_AT[bl]) / (nextAt - BOND_AT[bl]) : 1),
    // Pflege (#68)
    el(
      'div',
      { class: 'stat' },
      el('span', {}, `Satt ${Math.round(c.food ?? 80)} %`),
      el('b', {}, `Laune ${Math.round(c.mood ?? 80)} %`),
    ),
    el('div', { class: 'care' }, bar((c.food ?? 80) / 100), bar((c.mood ?? 80) / 100)),
    el(
      'p',
      { class: 'hint' + (careState(id) === 'sad' ? ' warn' : '') },
      {
        happy: 'Satt und froh: beißt fester und wittert Truhen.',
        ok: 'Es geht ihm gut. Satt und froh beißt er fester.',
        sad: 'Vernachlässigt: träge und wittert nichts. Füttern oder streicheln!',
      }[careState(id)] + ' Im Dorf füttern ihn die Leute.',
    ),
    el('div', { class: 'mod' }, 'Kampf: ' + d.fight),
    el('div', { class: 'mod' }, 'Unterwegs: ' + d.outside),
    el(
      'div',
      { class: bl >= SPECIAL_AT ? 'mod up' : 'mod locked' },
      (bl >= SPECIAL_AT ? 'Spezial: ' : `Ab Bindung ${SPECIAL_AT}: `) + d.special,
    ),
    compSaid && compSaid.id === id
      ? el(
          'p',
          { class: 'said' },
          compSaid.line.replace(/^[^|]*\|/, '„') + (compSaid.line.includes('|') ? '“' : ''),
        )
      : null,
    el(
      'div',
      { class: 'crow' },
      el('div', { class: 'cslots' }, ...slots),
      el(
        'div',
        { class: 'iact' },
        active
          ? btn('Im Dorf lassen', () => setActive(''), sw)
          : btn('Mitnehmen', () => setActive(id), sw),
        btn('Kraulen', () => {
          const r = talkLine(id);
          compSaid = { id, line: r.line };
        }),
        btn(`Füttern (${S.comp.treats || 0})`, () => {
          const err = feedComp(id);
          compSaid = {
            id,
            line: err || 'Doggo schlingt das Leckerli hinunter und leckt sich die Schnauze.',
          };
        }),
        heart
          ? btn('Kein Herzensgefährte', () => setHeart(''))
          : btn('♥ Herzensgefährte', () => setHeart(id)),
      ),
    ),
    picker,
  );
}

/** Begleiter: Doggo und die Weggefährten der Geschichte. */
function compPanel() {
  const S = game.S;
  const have = COMP_IDS.filter((id) => S.comp.have[id]);
  const allies = Object.entries(ALLY_NAMES).filter(([id]) => ally(id) || S.flags['gone_' + id]);
  return [
    canSwitch()
      ? null
      : el('p', { class: 'hint warn' }, 'In Verliesen und Bosskämpfen bleibt er, wo er ist.'),
    ...(have.length
      ? have.map(compCard)
      : [el('p', {}, 'Noch niemand. Vielleicht braucht in der Steinzeit jemand deine Hilfe …')]),
    // Spürhund (#92): wie viele vergrabene Schätze Doggo schon gefunden hat (5 in Lumera, je 3 in 7 Epochen)
    have.length
      ? el(
          'div',
          { class: 'stat' },
          el('span', {}, 'Ausgegraben'),
          el('b', {}, `${digsFound(S)} von 26`),
        )
      : null,
    allies.length ? el('h3', {}, 'Weggefährten') : null,
    ...allies.map(([id, name]) =>
      el(
        'div',
        { class: 'stat' },
        el('span', {}, name),
        el('b', {}, S.flags['gone_' + id] ? 'ist gegangen' : 'steht dir bei'),
      ),
    ),
  ];
}

/** Gewählter Zweig und gewähltes Talent im Reiter Talente. */
let talBranch = 'blade';
let talPick = null;

/**
 * Reiter Talente: drei Zweige zum Umschalten, darin der Baum als Raster
 * (Zeile = Stufe im Baum). Antippen zeigt oben Beschreibung und Lernen-Knopf.
 */
function talentsPanel() {
  const S = game.S;
  const free = talentFree(S);
  const t = TALENTS.find((x) => x.id === talPick && x.br === talBranch) || null;
  const seg = el(
    'div',
    { class: 'seg tbr' },
    ...BRANCHES.map((b) => {
      const n = TALENTS.filter((x) => x.br === b.id).reduce((m, x) => m + rank(x.id), 0);
      return el(
        'button',
        {
          class: b.id === talBranch ? 'on' : '',
          onclick: () => {
            talBranch = b.id;
            talPick = null;
            reTal();
          },
        },
        b.name,
        el('small', { class: 'tn' }, ` · ${n}`),
      );
    }),
  );
  const info = t ? talentInfo(t) : el('p', { class: 'hint' }, branchHint());
  const rows = [0, 1, 2, 3].map((row) =>
    el(
      'div',
      { class: 'trow' },
      ...TALENTS.filter((x) => x.br === talBranch && x.row === row).map((x) => {
        const r = rank(x.id);
        const blocked = talentBlock(x.id);
        const open = !blocked || r > 0 || /Talentpunkt/.test(blocked);
        return el(
          'button',
          {
            class:
              'tnode' +
              (r ? ' have' : '') +
              (open ? '' : ' locked') +
              (x.skill ? ' skill' : '') +
              (x.id === talPick ? ' sel' : '') +
              (!blocked ? ' can' : ''),
            data: { t: x.id },
            onclick: () => {
              talPick = x.id;
              reTal();
            },
          },
          el('b', {}, x.name),
          el(
            'small',
            {},
            `${r} / ${x.max}` + (!blocked ? '  +' : x.req && !open ? ` · ab Stufe ${x.lv}` : ''),
          ),
        );
      }),
    ),
  );
  // Zwei Spalten (#62): links Zweige und Baum, rechts ein fester Kasten mit Punkten,
  // Beschreibung und „Lernen“ – ein Klick ändert nur den Kasten, nichts springt.
  return [
    el(
      'div',
      { class: 'tgrid' },
      el('div', { class: 'tmain' }, seg, el('div', { class: 'tree' }, ...rows), skillsBox()),
      el(
        'div',
        { class: 'tside' },
        el(
          'p',
          { class: 'tfree' },
          el('b', {}, String(free)),
          ` von ${talentTotal(S)} Punkten frei`,
        ),
        info,
        el('p', { class: 'hint' }, 'Einen Punkt gibt es je Stufe und je Lichtsplitter.'),
      ),
    ),
  ];
}

/** Talentseite neu zeichnen, ohne dass die Scrollposition springt (#62). */
function reTal() {
  const y = panel.scrollTop;
  show('talents');
  panel.scrollTop = y;
}

const branchHint = () =>
  ({
    blade: 'Klinge: Schwert, Rundumschlag, Rolle und Abwehr. Tippe ein Talent an.',
    hunt: 'Jäger: Bogen, Bomben, Haken und Beute. Tippe ein Talent an.',
    light:
      'Lichtträger: Fähigkeiten für die blaue Lichtkugel unten rechts. Sie kosten Licht, das langsam nachfließt.',
  })[talBranch];

/** Kasten mit Beschreibung des gewählten Talents und dem Lernen-Knopf. */
function talentInfo(t) {
  const r = rank(t.id);
  const err = talentBlock(t.id);
  const msg = el('p', { class: 'hint' }, err || '');
  return el(
    'div',
    { class: 'tinfo' },
    el('b', {}, `${t.name} · Rang ${r} / ${t.max}`),
    r ? el('p', {}, 'Jetzt: ' + t.desc(r)) : null,
    r < t.max ? el('p', {}, (r ? 'Nächster Rang: ' : '') + t.desc(r + 1)) : null,
    err && r < t.max ? msg : null,
    el(
      'div',
      { class: 'row' },
      r < t.max
        ? el(
            'button',
            {
              class: err ? 'dim' : '',
              data: { learn: t.id },
              onclick: () => {
                const e = learnTalent(t.id);
                if (e) msg.textContent = e;
                else {
                  store();
                  reTal();
                }
              },
            },
            r ? 'Rang +1' : 'Lernen',
          )
        : null,
      t.skill && r && game.S.skill !== t.id
        ? el(
            'button',
            {
              onclick: () => {
                game.S.skill = t.id;
                store();
                reTal();
              },
            },
            'Auf die Lichtkugel',
          )
        : null,
      t.skill && r && game.S.skill === t.id
        ? el('span', { class: 'badge' }, 'auf der Lichtkugel')
        : null,
    ),
  );
}

/** Gelernte Fähigkeiten und was auf der Lichtkugel liegt. */
function skillsBox() {
  const ks = knownSkills();
  if (!ks.length) return null;
  return el(
    'div',
    {},
    el('h3', {}, 'Lichtkugel'),
    el(
      'p',
      { class: 'hint' },
      'Tippe die blaue Kugel unten rechts (Tastatur: F), um die gewählte Fähigkeit zu wirken.',
    ),
    ...ks.map((k) =>
      el(
        'div',
        { class: 'talent' + (game.S.skill === k.id ? ' have' : '') },
        el(
          'div',
          {},
          el('b', {}, k.name),
          el('p', {}, `${skillCost(k.id)} Licht · Rang ${rank(k.id)}`),
        ),
        game.S.skill === k.id
          ? el('span', { class: 'badge' }, 'gewählt')
          : el(
              'button',
              {
                onclick: () => {
                  game.S.skill = k.id;
                  store();
                  reTal();
                },
              },
              'Wählen',
            ),
      ),
    ),
  );
}

function choice(label, options, value, onPick) {
  return el(
    'div',
    { class: 'opt' },
    el('span', {}, label),
    el(
      'div',
      { class: 'seg' },
      ...Object.entries(options).map(([k, name]) =>
        el(
          'button',
          {
            class: k === value ? 'on' : '',
            onclick: () => {
              onPick(k);
              saveSettings();
              show('options');
            },
          },
          name,
        ),
      ),
    ),
  );
}

function slider(label, key) {
  const input = document.createElement('input');
  input.type = 'range';
  input.min = '0';
  input.max = '10';
  input.value = String(Math.round(settings[key] * 10));
  input.addEventListener('input', () => {
    settings[key] = Number(input.value) / 10;
    applySettings();
    saveSettings();
  });
  return el('label', { class: 'opt' }, el('span', {}, label), input);
}

function optionsPanel() {
  const part = sub.options;
  const dev = settings.dev || DEBUG;
  if (part === 'dev' && dev)
    return [
      subBar('options'),
      el(
        'button',
        { id: 'reportBtn', class: 'sec', onclick: () => show('report') },
        'Fehler melden',
      ),
      ...devPanel({
        refresh: () => show('options'),
        report: () => show('report'),
        close: () => onClose(),
        toTitle: () => {
          close();
          onTitle();
        },
      }),
    ];
  if (part === 'sound')
    return [
      subBar('options'),
      slider('Musik', 'music'),
      slider('Effekte', 'sfx'),
      choice('Tastengröße', BUTTON_SIZES, settings.btn, (k) => {
        settings.btn = k;
        applySettings();
      }),
      versionLine(),
    ];
  return [
    subBar('options'),
    choice(
      'Schwierigkeit',
      Object.fromEntries(Object.entries(DIFFICULTIES).map(([k, d]) => [k, d.name])),
      settings.diff,
      (k) => (settings.diff = k),
    ),
    el('p', { class: 'hint' }, diff().desc),
    choice('Hinweise', { on: 'An', off: 'Aus' }, settings.hints ? 'on' : 'off', (k) => {
      settings.hints = k === 'on';
      if (!settings.hints) hideHint();
    }),
    choice('Zeitdruck', { on: 'An', off: 'Aus' }, settings.timed ? 'on' : 'off', (k) => {
      settings.timed = k === 'on';
    }),
    choice('Zielpfeil', { on: 'An', off: 'Frei erkunden' }, settings.arrow ? 'on' : 'off', (k) => {
      settings.arrow = k === 'on';
    }),
    choice('Zielanzeige', { on: 'An', off: 'Aus' }, settings.goal ? 'on' : 'off', (k) => {
      settings.goal = k === 'on';
    }),
  ];
}

let versionTaps = 0;
/** Versionszeile; fünfmal antippen schaltet den Testmodus ein. */
function versionLine() {
  return el(
    'p',
    {
      class: 'hint',
      onclick: () => {
        if (settings.dev || ++versionTaps < 5) return;
        versionTaps = 0;
        settings.dev = true;
        saveSettings();
        show('options');
      },
    },
    `Lumera Version ${APP_VERSION}`,
  );
}

/** Wendet Einstellungen auf Ton und Oberfläche an. */
export function applySettings() {
  setVolumes(settings.music, settings.sfx);
  document.body.dataset.btn = settings.btn;
}

function show(tab, part) {
  // Frühere Reiter: „Reise“ steckt in Aufgaben, „Begleiter“ unter Held
  if (tab === 'journey') tab = 'quests';
  if (tab === 'comp') [tab, part] = ['char', 'doggo'];
  if (part && sub[tab]) sub[tab] = part;
  // Die Karte öffnet bildschirmfüllend; „Verkleinern“ führt zurück zum vorigen Reiter
  if (tab === 'map' && current !== 'map') mapBack = current;
  root.classList.toggle('mapfull', tab === 'map');
  // Fehler melden geht auch im Hochformat (mehr Platz zum Tippen): ohne Seitenleiste und Drehhinweis
  root.classList.toggle('reporting', tab === 'report');
  document.body.classList.toggle('reporting', tab === 'report');
  current = tab;
  for (const b of tabBar.children) b.classList.toggle('on', b.dataset.tab === tab);
  // Abzeichen am Reiter Held: es gibt etwas zu verteilen
  const n = spendable();
  heldBadge.textContent = n > 0 ? String(game.S.pts || '!') : '';
  heldBadge.classList.toggle('hide', n <= 0);
  const tp = talentFree();
  talBadge.textContent = tp > 0 ? String(tp) : '';
  talBadge.classList.toggle('hide', tp <= 0);
  panel.classList.toggle('mapmode', tab === 'map');
  const build = {
    char: charPanel,
    diary: diaryPanel,
    map: () => [
      mapView({
        shrink: () => show(mapBack === 'map' ? 'quests' : mapBack),
        close: () => onClose(),
      }),
    ],
    quests: questsPanel,
    gear: gearPanel,
    talents: talentsPanel,
    options: optionsPanel,
    report: () => reportPanel({ refresh: () => show('report'), back: () => show('options') }),
  }[tab];
  panel.replaceChildren(...build().filter(Boolean));
  // Tastatur gleich öffnen (iOS erlaubt das nur direkt im Tipp-Ereignis, also hier synchron)
  if (tab === 'report') document.getElementById('reportText')?.focus();
}

/**
 * @param {{onClose:()=>void, onTitle:()=>void}} h
 */
export function initMenu(h) {
  onClose = h.onClose;
  onTitle = h.onTitle;
  // Zweimal tippen: erst nachfragen, dann speichern und zum Hauptmenü
  homeBtn = el(
    'button',
    {
      class: 'home',
      onclick: () => {
        if (!homeBtn.classList.contains('armed')) {
          homeBtn.classList.add('armed');
          homeBtn.textContent = 'Speichern & beenden';
          noSaveBtn.classList.remove('hide');
          return;
        }
        store();
        close();
        onTitle();
      },
    },
    '⌂ Hauptmenü',
  );
  // Zurück ohne Speichern (#78): es bleibt der zuletzt gespeicherte Stand
  noSaveBtn = el(
    'button',
    {
      class: 'home nosave hide',
      onclick: () => {
        close();
        onTitle();
      },
    },
    'Ohne Speichern beenden',
  );
  tabBar = el(
    'div',
    { class: 'tabs' },
    ...TABS.filter(([id]) => id !== 'report' || DEBUG || settings.dev).map(([id, name]) => {
      const b = el('button', { onclick: () => show(id) }, name);
      if (id === 'char') b.append(heldBadge);
      if (id === 'talents') b.append(talBadge);
      b.dataset.tab = id;
      return b;
    }),
    el('div', { class: 'gap' }),
    el('button', { class: 'close', onclick: () => onClose() }, '▶ Weiterspielen'),
    homeBtn,
    noSaveBtn,
  );
  panel = el('div', { class: 'panel' });
  root = el('div', { id: 'menu', class: 'hide' }, tabBar, panel);
  document.body.append(root);
}

export function openMenu(tab = current, part) {
  homeBtn.classList.remove('armed');
  homeBtn.textContent = '⌂ Hauptmenü';
  noSaveBtn.classList.add('hide');
  root.classList.remove('hide');
  document.body.classList.add('inmenu');
  show(tab, part);
}

export function close() {
  document.body.classList.remove('reporting');
  root.classList.add('hide');
  document.body.classList.remove('inmenu');
  panel.replaceChildren();
}
