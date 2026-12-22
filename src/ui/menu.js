/**
 * Pausemenü mit drei Reitern in einer Seitenleiste (#100): Held (Übersicht, Segen, Taschen, Doggo),
 * Reise (Jetzt, Geschichte, Aufgaben, Tagebuch, Karte) und Optionen; darunter Weiterspielen und Hauptmenü. Alles DOM über el(), also ohne HTML-Strings; die Karte ist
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
  ARMOR_DEF,
  BLESSINGS,
  areaLevel,
  blessReady,
  defense,
  knownSkills,
  maxLight,
  skillCost,
  nextUpgrade,
  power,
  refreshStats,
  xpNext,
} from '../game/progress.js';
import { goHome } from '../game/flow.js';
import {
  KIND_NAME,
  MODS,
  RARITY,
  SLOTS,
  compare,
  gear,
  potMax,
  pinned,
  swapAlt,
  wearRelic,
} from '../game/loot.js';
import { MEMORIES, isLost } from '../game/memory.js';
import { itemIcon } from './itemicon.js';
import {
  BOND_AT,
  BOND_MAX,
  COMPANIONS,
  COMP_IDS,
  SPECIAL_AT,
  bondLevel,
  canSwitch,
  compStats,
  ALLY_NAMES,
  ally,
  setActive,
  setHeart,
  talkLine,
  careState,
  feedComp,
} from '../game/companions.js';
import { takeBlessing, waitingBlessings } from '../game/blessing.js';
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
  magnet: 'Volt-Magnet',
  jet: 'Dampfstoß',
  fire: 'Glutfackel',
  beam: 'Bronzespiegel',
  horn: 'Sturmhorn',
  holo: 'Hologramm',
  grav: 'Schwebegurt',
};
/** Hadras Arbeit am angelegten Teil (#115): Schliff der Waffe, Verstärkung der Rüstung, je bis Stufe 2. */
const smithLv = (slot) =>
  slot === 'weapon' ? game.S.swordLv - 1 : slot === 'body' ? game.S.armor : 0;

/** Reiter in der Seitenleiste, nach Wichtigkeit geordnet. */
const TABS = [
  ['char', 'Held'],
  ['quests', 'Reise'],
  ['options', 'Optionen'],
];

/**
 * Unterreiter: jeder Reiter zeigt höchstens eine Bildschirmseite, Mehr steckt in diesen Knöpfen.
 * `when` blendet einen Unterreiter aus, solange es dort nichts gibt.
 */
const SUBS = {
  char: [
    ['over', 'Übersicht'],
    ['bless', 'Segen'],
    ['bag', 'Taschen'],
    ['doggo', 'Doggo', () => game.S.comp.have.doggo],
  ],
  quests: [
    ['now', 'Jetzt'],
    ['story', 'Geschichte'],
    ['list', 'Aufgaben'],
    ['diary', 'Tagebuch'],
    ['map', 'Karte'],
  ],
  diary: [
    ['choices', 'Entscheidungen'],
    ['pages', 'Fremde Seiten', () => PAGES.some((_, i) => game.S.flags['page_' + (i + 1)])],
    ['mira', 'Mira', () => game.S.flags.c0_night],
  ],
  options: [
    ['game', 'Spiel'],
    ['sound', 'Ton & Tasten'],
    ['dev', 'Test', () => settings.dev || DEBUG],
  ],
};
const sub = { char: 'over', quests: 'now', diary: 'choices', options: 'game' };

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
        id === 'bless' && waitingBlessings().length ? el('span', { class: 'badge-n' }, '!') : null,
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
  if (sub.quests === 'diary') return [subBar('quests'), ...diaryPanel()];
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

/** Was Mira noch weiß (Story S1): sechs Erinnerungen; verlorene verblassen, Muscheln halten fest. */
function miraPanel() {
  const S = game.S,
    f = S.flags;
  const rows = MEMORIES.map((m) => {
    const lost = isLost(m, S),
      shell = !!S.opened[m.shell];
    return el(
      'div',
      { class: 'memrow' + (lost ? ' lost' : '') },
      el('b', {}, lost ? '…' : m.name),
      el(
        'small',
        {},
        lost ? 'fort. Ihre Muschel holt es zurück.' : shell ? 'von einer Muschel gehalten' : '',
      ),
    );
  });
  return [
    el('p', { class: 'hint' }, 'Was Mira noch weiß. So hat sie es dir an der Leiter aufgezählt.'),
    el('div', { class: 'memlist' }, ...rows),
    f.mem_known &&
      el(
        'p',
        { class: 'hint' },
        'Wer gerettet wird, kostet sie eine Erinnerung. Eine Muschel aus derselben Zeit hält sie fest.',
      ),
  ].filter(Boolean);
}

/**
 * Tagebuch (#66), kompakt: oben die Waage in Kurzform, darunter Unterreiter. Entscheidungen
 * nach Zeiten gruppiert und einklappbar (die jüngste Zeit offen), je Zeile Ton, Antwort und
 * Ausgang; die Frage dazu klappt bei Bedarf auf. Fremde Seiten ebenso einklappbar.
 */
function diaryPanel() {
  const st = game.S.story;
  // Unterreiter nur, wenn es fremde Seiten gibt (sonst stünde ein einzelner Knopf da)
  const pages = PAGES.some((_, i) => game.S.flags['page_' + (i + 1)]);
  const out = [scaleBox(true), pages || game.S.flags.c0_night ? subBar('diary') : null];
  if (!pages && sub.diary === 'pages') sub.diary = 'choices';
  if (sub.diary === 'mira') return [subBar('diary'), ...miraPanel()]; // ohne Waage, damit alles auf eine Seite passt
  if (sub.diary === 'pages') {
    // Zähler und Fährte (#109): Ohne alle Seiten lässt sich Morrhan am Ende nicht überzeugen
    const have = PAGES.filter((_, i) => game.S.flags['page_' + (i + 1)]).length;
    out.push(
      el(
        'p',
        { class: 'hint' },
        `Elias’ Tagebuch: ${have} von ${PAGES.length} Seiten.` +
          (have < PAGES.length
            ? game.S.flags.page_8
              ? ' In jeder Zeit liegt eine.'
              : ' In jeder Zeit liegt eine. Auch zu Hause: Frag Mira.'
            : ' Jetzt kennst du die ganze Geschichte.'),
      ),
    );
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
/** Gewählter Ausrüstungsplatz in der Übersicht. */
let picked = null;

const statRow = (label, value) =>
  el('div', { class: 'stat' }, el('span', {}, label), el('b', {}, value));

/** Eigenschaften eines Teils als Zeilen. */
function modLines(it) {
  return Object.entries(it.m).map(([k, v]) => el('div', { class: 'mod' }, MODS[k].txt(v)));
}

/** Was sich ändert, wenn Lio `it` statt `cur` trägt: grüne und rote Werte in einer Zeile. */
function diffLine(it, cur) {
  const d = compare(it, cur);
  return el(
    'p',
    { class: 'diff' },
    ...(d.length
      ? d.map(([k, v]) =>
          el(
            'span',
            { class: v > 0 ? 'mod up' : 'mod down' },
            (v > 0 ? '▲ ' : '▼ ') + MODS[k].txt(Math.abs(v)).replace(/^\+/, ''),
          ),
        )
      : [el('span', { class: 'mod' }, 'gleiche Werte')]),
  );
}

/** Anderes Teil für den Platz (Ersatz oder Andenken) mit Vergleich und Knopf „Anlegen“. */
function swapCard(it, cur, label, wear) {
  return el(
    'div',
    { class: 'swapc' },
    el(
      'div',
      { class: 'swaph' },
      el('span', {}, el('small', {}, label + ' '), el('b', { class: 'iname r' + it.r }, it.n)),
      el(
        'button',
        {
          onclick: () => {
            wear();
            refreshStats();
            store();
            show('char');
          },
        },
        'Anlegen',
      ),
    ),
    diffLine(it, cur),
  );
}

/** Kasten zum gewählten Platz: angelegtes Teil, Ersatz (#113) und passende Andenken (#114). */
function slotDetail() {
  const S = game.S;
  if (!picked)
    return el(
      'p',
      { class: 'hint idetail' },
      'Bessere Funde legst du sofort an, das alte Teil bleibt als Ersatz. Tippe auf einen Platz zum Tauschen.',
    );
  const it = S.eq[picked],
    alt = S.alt[picked];
  const label = SLOTS.find((x) => x[0] === picked)[1];
  const relics = Object.values(S.relics).filter((x) => x.s === picked);
  if (!it && !alt && !relics.length)
    return el('p', { class: 'hint idetail' }, `${label}: noch nichts gefunden.`);
  return el(
    'div',
    { class: 'idetail' },
    it &&
      el('b', { class: 'iname r' + it.r }, it.n + (smithLv(picked) ? ` +${smithLv(picked)}` : '')),
    it && el('p', { class: 'hint' }, `${RARITY[it.r].name} · ${KIND_NAME[it.s]} · Stufe ${it.lv}`),
    it && el('p', { class: 'diff' }, ...modLines(it)),
    smithLv(picked)
      ? el(
          'p',
          { class: 'hint' },
          picked === 'weapon'
            ? `Hadras Schliff +${smithLv(picked)}: bleibt bei jeder Waffe.`
            : `Hadras Verstärkung +${smithLv(picked)}: +${ARMOR_DEF[S.armor]} Abwehr in jeder Rüstung.`,
        )
      : null,
    alt && swapCard(alt, it, 'Ersatz', () => swapAlt(picked)),
    ...relics.map((x) => swapCard(x, it, 'Andenken', () => wearRelic(x.n))),
    pinned(picked) &&
      el('p', { class: 'hint' }, 'Von dir gewählt: Neue Funde landen nur noch im Ersatz.'),
  );
}

/** Reiter Held (#100): Werte, vier Ausrüstungsplätze, Segen, Taschen und Doggo. */
function charPanel() {
  const S = game.S;
  if (sub.char === 'doggo') return [subBar('char'), ...compPanel()];
  if (sub.char === 'bless') return [subBar('char'), ...blessPanel()];
  if (sub.char === 'bag') return [subBar('char'), ...bagPanel()];
  const next = xpNext(S.lv);
  const g = gear();
  const L = areaLevel();
  const extras = [
    g.crit && `Krit ${g.crit} %`,
    g.spd && `Tempo +${g.spd} %`,
    g.ls && `Lebensraub ${g.ls} %`,
    g.regen && `Erholung +${g.regen}/5 s`,
    g.luck && `Beute +${g.luck} %`,
  ].filter(Boolean);
  const stats = el(
    'div',
    { class: 'hstats' },
    S.lv < 50 ? bar(S.xp / next) : bar(1),
    el(
      'p',
      { class: 'hint' },
      `Lio · Stufe ${S.lv} · ` + (S.lv < 50 ? `Erfahrung ${S.xp} / ${next}` : 'Höchste Stufe'),
    ),
    statRow('Leben', `${Math.ceil(S.hp)} / ${S.max}`),
    // Schaden in Prozent des Grundwerts (#116: beschriftet)
    statRow('Schaden', `Klinge ${pct(power('sword'))} · Pfeil ${pct(power('arrow'))}`),
    statRow('Schutz', `Abwehr ${defense()} · Licht ${maxLight()}`),
    statRow('Gefahr hier', `Gebietsstufe ${L}` + (L > S.lv + 2 ? ' – vorsichtig!' : '')),
    // Boni der Ausrüstung in einer Zeile, damit die Seite auch auf kleinen Handys passt
    extras.length ? el('p', { class: 'hint' }, extras.join(' · ')) : null,
  );
  const doll = el(
    'div',
    { class: 'doll4' },
    ...SLOTS.map(([slot, label, kind]) =>
      cell(
        S.eq[slot],
        picked === slot,
        () => {
          picked = picked === slot ? null : slot;
          show('char');
        },
        kind,
        label,
      ),
    ),
  );
  return [
    subBar('char'),
    el('div', { class: 'invtop held' }, stats, el('div', {}, doll, slotDetail())),
  ];
}

/** Angetippte Flamme im Reiter Segen; beide Segen stehen dann unten. */
let blessPick = null;

/**
 * Segen der befreiten Flammen in zwei Spalten: je Flamme der gewählte Segen. Antippen zeigt seine
 * Wirkung und was Lio liegen ließ. Oben die Lichtkugel, falls es Fähigkeiten gibt.
 */
function blessPanel() {
  const S = game.S;
  const freed = BLESSINGS.filter((b) => blessReady(b.at));
  // Wartet ein Segen, liegt er gleich offen da
  const waiting = waitingBlessings();
  const pick = freed.find((b) => b.at === blessPick) || waiting[0];
  const has = (b) => S.bless[b.at] !== undefined;
  const cells = freed.map((b) =>
    el(
      'button',
      {
        class: 'bless' + (has(b) ? ' on' : '') + (pick === b ? ' sel' : ''),
        onclick: () => {
          blessPick = b.at;
          show('char');
        },
      },
      el('small', {}, b.flame),
      has(b) ? b.opts[S.bless[b.at]].n : 'jetzt wählen',
    ),
  );
  const line = (o, cls) => el('p', { class: 'hint ' + cls }, el('b', {}, o.n + ': '), o.d);
  // Die Leuchtfeuer von Lumera zählen extra: Die acht Flammen sind der Leuchtturm und sieben Zeiten (#116)
  const n = (ids) => ids.filter((id) => S.done[id]).length;
  const times = n(['mammoth', 'labyr', 'nebel', 'mine', 'plant', 'tv', 'reactor']);
  return [
    skillsBox(),
    el(
      'p',
      { class: 'hint' },
      `Leuchtfeuer in Lumera ${n(['moss', 'dune', 'tide'])} / 3` +
        (S.flags.c0_night
          ? ` · Flammen der anderen Zeiten ${times} / 7` +
            (S.flags.sea_lost && S.done.nebel ? ' (eine ist erloschen)' : '')
          : ''),
    ),
    freed.length
      ? el('div', { class: 'blessgrid' }, ...cells)
      : el('p', {}, 'Jedes Feuer, das du befreist, schenkt dir einen von zwei Segen.'),
    pick
      ? el(
          'div',
          { class: 'bdesc' },
          ...(has(pick)
            ? [line(pick.opts[S.bless[pick.at]], ''), line(pick.opts[1 - S.bless[pick.at]], 'off')]
            : waiting.includes(pick)
              ? pick.opts.map((o, k) =>
                  el(
                    'button',
                    {
                      class: 'takebless',
                      onclick: () => {
                        if (takeBlessing(pick.at, k)) show('char');
                      },
                    },
                    el('b', {}, o.n),
                    o.d,
                  ),
                )
              : [
                  el(
                    'p',
                    { class: 'hint' },
                    'Dieser Segen wartet in der BEIZ, an Bricks Platz an der Tür.',
                  ),
                ]),
        )
      : freed.length
        ? el('p', { class: 'hint bdesc' }, 'Tippe auf einen Segen für seine Wirkung.')
        : null,
  ];
}

/** Werkzeuge, Vorräte, Schmied und Andenken. */
function bagPanel() {
  const S = game.S;
  const tools = ITEM_NAMES.filter((n) => S.items[n]).map((n) =>
    el('div', { class: 'item' }, icon('icon_' + n, 2), el('span', {}, ITEM_LABEL[n])),
  );
  const up = (kind) => {
    const u = nextUpgrade(kind);
    return u ? `${u.name} (${u.ore} Erz, ${u.sparks} Funken)` : 'fertig';
  };
  return [
    el(
      'div',
      { class: 'items tools' },
      ...(tools.length ? tools : [el('p', {}, 'Noch keine Werkzeuge gefunden.')]),
    ),
    el(
      'div',
      { class: 'grid2' },
      statRow('Heiltränke', `${S.pots} / ${potMax()}`),
      statRow('Bomben · Pfeile', `${S.bombs} · ${S.arrows}`),
      statRow('Funken · Gluterz', `${S.sparks} · ${S.ore}`),
      statRow('Lichtsplitter', String(S.shards)),
      statRow('Linsen', `${S.lenses}/4`),
      S.trade > 0 && S.trade < TRADE_ITEMS.length
        ? statRow('Tauschgegenstand', TRADE_ITEMS[S.trade])
        : null,
      statRow('Hadras Schliff', `${smithLv('weapon')} / 2`),
      statRow('Hadras Verstärkung', `${smithLv('body')} / 2`),
    ),
    el('p', { class: 'hint' }, `Bei Hadra: ${up('sword')} · ${up('armor')}`),
    S.flags.glasses
      ? el(
          'div',
          { class: 'talent' },
          el(
            'div',
            {},
            el('b', {}, 'Bricks Sonnenbrille'),
            el('p', {}, 'Ein Andenken. Manche erkennen sie wieder.'),
          ),
          el(
            'button',
            {
              onclick: () => {
                S.flags.glassesOn = S.flags.glassesOn ? 0 : 1;
                store();
                show('char');
              },
            },
            S.flags.glassesOn ? 'Absetzen' : 'Aufsetzen',
          ),
        )
      : null,
  ];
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

function skillsBox() {
  const ks = knownSkills();
  if (!ks.length) return null;
  // eine Zeile: welche Fähigkeit auf der blauen Kugel liegt (Knopf unten rechts, Taste F)
  return el(
    'div',
    { class: 'blessrow skills' },
    el('small', {}, 'Lichtkugel'),
    ...ks.map((k) =>
      el(
        'button',
        {
          class: 'bless' + (game.S.skill === k.id ? ' on' : ''),
          onclick: () => {
            game.S.skill = k.id;
            store();
            show('char');
          },
        },
        `${k.name} · ${skillCost(k.id)} Licht`,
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
  // Frühere Reiter (bis v2.5): Inventar und Talente stecken unter Held, das Tagebuch unter Reise
  if (tab === 'gear') [tab, part] = ['char', 'over'];
  if (tab === 'talents') [tab, part] = ['char', 'bless'];
  if (tab === 'diary') [tab, part] = ['quests', 'diary'];
  if (part && sub[tab]) sub[tab] = part;
  // Die Karte öffnet bildschirmfüllend; „Verkleinern“ führt zurück zum vorigen Reiter
  if (tab === 'map' && current !== 'map') mapBack = current;
  root.classList.toggle('mapfull', tab === 'map');
  // Fehler melden geht auch im Hochformat (mehr Platz zum Tippen): ohne Seitenleiste und Drehhinweis
  root.classList.toggle('reporting', tab === 'report');
  document.body.classList.toggle('reporting', tab === 'report');
  current = tab;
  for (const b of tabBar.children) b.classList.toggle('on', b.dataset.tab === tab);
  // Abzeichen am Reiter Held: ein Segen wartet auf die Wahl
  const n = waitingBlessings().length;
  heldBadge.textContent = n > 0 ? '!' : '';
  heldBadge.classList.toggle('hide', n <= 0);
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
