/**
 * Pausemenü mit Reitern: Reise (Überblick), Karte, Aufgaben, Ausrüstung,
 * Talente, Optionen. Alles DOM über el(), also ohne HTML-Strings; die Karte ist
 * ein eigenes Canvas aus ui/mapview.js.
 */
import { setVolumes } from '../audio/audio.js';
import { ITEM_NAMES, store } from '../core/save.js';
import { APP_VERSION } from '../core/config.js';
import { BUTTON_SIZES, DIFFICULTIES, saveSettings, settings } from '../core/settings.js';
import { game } from '../core/state.js';
import { TRADE_ITEMS } from '../game/story.js';
import {
  ARMOR_DEF,
  ATTRS,
  TALENTS,
  areaLevel,
  dodgeChance,
  learnTalent,
  nextUpgrade,
  power,
  spendPoint,
  xpNext,
} from '../game/progress.js';
import { goHome } from '../game/flow.js';
import { restartRoom } from '../game/rooms.js';
import { CHAPTERS, QUESTS, mainProgress, questStatus } from '../game/quests.js';
import { PLACE, fmtTime } from '../render/hud.js';
import { hasSprite, spriteCanvas } from '../render/sprites.js';
import { devPanel } from './devpanel.js';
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

const TABS = [
  ['char', 'Charakter'],
  ['journey', 'Reise'],
  ['map', 'Karte'],
  ['quests', 'Aufgaben'],
  ['gear', 'Ausrüstung'],
  ['talents', 'Talente'],
  ['options', 'Optionen'],
];

let root = null;
let panel = null;
let tabBar = null;
let current = 'char';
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
  const side = questStatus(S).filter((q) => !q.main);
  const caves = o.ent.filter((e) => e.cave);
  const visitedWorld = (id) => Object.keys(S.visited).some((k) => k.startsWith(id + ':'));
  return {
    dungeons: count(Object.keys(PLACE), (d) => S.done[d]),
    side: [side.filter((q) => q.finished).length, QUESTS.length - 1],
    beacons: count(o.beacons || [], (b) => S.beacons[b.id]),
    chests: count(o.chests || [], (c) => S.opened[c.id]),
    caves: count(caves, (c) => visitedWorld(c.d)),
    secrets: [[S.pets > 0, S.flags.bushspirit, S.flags.wish].filter(Boolean).length, 3],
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
  const total =
    (mp.done / mp.total +
      frac(t.side) +
      frac(t.beacons) +
      frac(t.chests) +
      frac(t.caves) +
      frac(t.secrets)) /
    6;
  const now = mp.cur
    ? el(
        'div',
        { class: 'nowbox' },
        el('small', {}, `Kapitel ${mp.ch + 1} von ${CHAPTERS.length} · ${CHAPTERS[mp.ch]}`),
        el('b', {}, '★ ' + mp.cur.text),
        goalSpot()
          ? el(
              'button',
              {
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
            `Kapitel ${i + 1}: ${state === 'lock' ? '???' : name}`,
        ),
        el('span', { class: 'cnt' }, `${steps.filter((st) => st.done).length}/${steps.length}`),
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
  return [
    now,
    home,
    stuck,
    el(
      'div',
      { class: 'progress' },
      el('span', {}, `Geschichte ${Math.round((mp.done / mp.total) * 100)} %`),
      bar(mp.done / mp.total),
    ),
    el(
      'div',
      { class: 'cols' },
      el('div', {}, el('h3', {}, 'Hauptgeschichte'), ...chapters),
      el(
        'div',
        {},
        el('h3', {}, `Sammelstand ${Math.round(total * 100)} %`),
        row('Dungeons', t.dungeons),
        row('Nebenaufgaben', t.side),
        row('Leuchtfeuer der Reisenden', t.beacons),
        row('Truhen in der Welt', t.chests),
        row('Höhlen', t.caves),
        row('Geheimnisse', t.secrets),
        el('div', { class: 'stat' }, el('span', {}, 'Spielzeit'), el('b', {}, fmtTime(S.time))),
      ),
    ),
    el(
      'p',
      { class: 'about' },
      'Lumera ist frei begehbar. Die Hauptgeschichte (★) führt dich durch drei Kapitel – ihr aktuelles Ziel steht oben links im Bild und ist auf der Karte als Stern markiert. Nebenaufgaben, Truhen, Höhlen und Geheimnisse sind freiwillig, machen dich aber stärker.',
    ),
  ];
}

function questsPanel() {
  const qs = questStatus(game.S);
  return qs.map((q) =>
    el(
      'section',
      { class: 'quest' + (q.finished ? ' done' : '') },
      el('h3', {}, (q.main ? '★ ' : '') + q.title + (q.finished ? ' – erledigt' : '')),
      el(
        'ol',
        {},
        ...q.steps
          .filter((st, i) => i <= q.current || q.finished)
          .map((st) => el('li', { class: st.done ? 'ok' : 'now' }, st.text)),
      ),
    ),
  );
}

/** Prozent-Text für einen Schadensfaktor. */
const pct = (f) => Math.round(f * 100) + ' %';

/** Charakter: Stufe, Erfahrung, Grundwerte zum Verteilen und was sie bewirken. */
function charPanel() {
  const S = game.S;
  const row = (label, value) =>
    el('div', { class: 'stat' }, el('span', {}, label), el('b', {}, value));
  const next = xpNext(S.lv);
  const attrs = ATTRS.map((a) =>
    el(
      'div',
      { class: 'talent' },
      el('div', {}, el('b', {}, `${a.name}: ${S.attr[a.id]}`), el('p', {}, a.desc)),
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
  return [
    el('h3', {}, `Lio · Stufe ${S.lv}`),
    S.lv < 50 ? bar(S.xp / next) : bar(1),
    el(
      'p',
      { class: 'hint' },
      S.lv < 50 ? `Erfahrung ${S.xp} / ${next}` : 'Höchste Stufe erreicht',
    ),
    row('Leben', `${Math.ceil(S.hp)} / ${S.max}`),
    el('h3', {}, 'Grundwerte'),
    el(
      'p',
      { class: 'hint' },
      S.pts > 0
        ? `Du hast ${S.pts} freie ${S.pts === 1 ? 'Punkt' : 'Punkte'}. Tippe auf +1, um sie zu verteilen.`
        : 'Mit jeder Stufe bekommst du 5 Punkte zum Verteilen.',
    ),
    ...attrs,
    el('h3', {}, 'Kampfwerte'),
    row('Schwertschaden', pct(power('sword'))),
    row('Pfeile und Würfe', pct(power('arrow'))),
    row('Bomben, Haken, Wendeflügel', pct(power('bomb'))),
    row('Abwehr', String(ARMOR_DEF[S.armor] || 0)),
    row('Ausweichen', pct(dodgeChance())),
    row('Gefahr hier', `Gebietsstufe ${L}` + (L > S.lv + 2 ? ' – vorsichtig!' : '')),
  ];
}

function gearPanel() {
  const S = game.S;
  const items = ITEM_NAMES.filter((n) => S.items[n]).map((n) =>
    el('div', { class: 'item' }, icon('icon_' + n), el('span', {}, ITEM_LABEL[n])),
  );
  const row = (label, value) =>
    el('div', { class: 'stat' }, el('span', {}, label), el('b', {}, value));
  const up = (kind) => {
    const u = nextUpgrade(kind);
    return u
      ? `Nächste Stufe bei Hadra: ${u.name} (${u.ore} Erz, ${u.sparks} Funken)`
      : 'Höchste Stufe';
  };
  return [
    el('h3', {}, 'Gegenstände'),
    el(
      'div',
      { class: 'items' },
      ...(items.length ? items : [el('p', {}, 'Noch nichts gefunden.')]),
    ),
    el('h3', {}, 'Ausrüstung'),
    row('Schwert', SWORD_NAME[S.swordLv]),
    el('p', { class: 'hint' }, up('sword')),
    row('Rüstung', ARMOR_NAME[S.armor]),
    el('p', { class: 'hint' }, up('armor')),
    el('h3', {}, 'Vorräte'),
    row('Leben', `${Math.ceil(S.hp)} / ${S.max}`),
    row('Funken', String(S.sparks)),
    row('Gluterz', String(S.ore)),
    row('Lichtsplitter', String(S.shards)),
    row('Linsen', `${S.lenses}/4`),
    ...(S.trade > 0 && S.trade < TRADE_ITEMS.length
      ? [row('Tauschgegenstand', TRADE_ITEMS[S.trade])]
      : []),
  ];
}

function talentsPanel() {
  const S = game.S;
  const msg = el('p', { class: 'hint' }, `Du hast ${S.shards} Lichtsplitter.`);
  const list = TALENTS.map((t) => {
    const have = !!S.talents[t.id];
    return el(
      'div',
      { class: 'talent' + (have ? ' have' : '') },
      el('div', {}, el('b', {}, t.name), el('p', {}, t.desc)),
      have
        ? el('span', { class: 'badge' }, 'gelernt')
        : el(
            'button',
            {
              onclick: () => {
                const err = learnTalent(t.id);
                if (err) msg.textContent = err;
                else {
                  store();
                  show('talents');
                }
              },
            },
            `Lernen · ${t.cost} ✦`,
          ),
    );
  });
  return [msg, ...list];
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
  return [
    slider('Musik', 'music'),
    slider('Effekte', 'sfx'),
    choice('Tastengröße', BUTTON_SIZES, settings.btn, (k) => {
      settings.btn = k;
      applySettings();
    }),
    choice(
      'Schwierigkeit',
      Object.fromEntries(Object.entries(DIFFICULTIES).map(([k, d]) => [k, d.name])),
      settings.diff,
      (k) => (settings.diff = k),
    ),
    choice('Hinweise', { on: 'An', off: 'Aus' }, settings.hints ? 'on' : 'off', (k) => {
      settings.hints = k === 'on';
      if (!settings.hints) hideHint();
    }),
    choice('Zielanzeige', { on: 'An', off: 'Aus' }, settings.goal ? 'on' : 'off', (k) => {
      settings.goal = k === 'on';
    }),
    el(
      'div',
      { class: 'opt' },
      el('span', {}, `Speicherplatz ${game.slot}`),
      el(
        'button',
        {
          onclick: () => {
            store();
            close();
            onTitle();
          },
        },
        'Speichern & zum Titel',
      ),
    ),
    versionLine(),
    ...(settings.dev
      ? devPanel({
          refresh: () => show('options'),
          close: () => onClose(),
          toTitle: () => {
            close();
            onTitle();
          },
        })
      : []),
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

function show(tab) {
  current = tab;
  for (const b of tabBar.children) b.classList.toggle('on', b.dataset.tab === tab);
  panel.classList.toggle('mapmode', tab === 'map');
  const build = {
    char: charPanel,
    journey: journeyPanel,
    map: () => [mapView()],
    quests: questsPanel,
    gear: gearPanel,
    talents: talentsPanel,
    options: optionsPanel,
  }[tab];
  panel.replaceChildren(...build().filter(Boolean));
}

/**
 * @param {{onClose:()=>void, onTitle:()=>void}} h
 */
export function initMenu(h) {
  onClose = h.onClose;
  onTitle = h.onTitle;
  tabBar = el(
    'div',
    { class: 'tabs' },
    ...TABS.map(([id, name]) => {
      const b = el('button', { onclick: () => show(id) }, name);
      b.dataset.tab = id;
      return b;
    }),
    el('button', { class: 'close', onclick: () => onClose() }, 'Weiter ▶'),
  );
  panel = el('div', { class: 'panel' });
  root = el('div', { id: 'menu', class: 'hide' }, tabBar, panel);
  document.body.append(root);
}

export function openMenu(tab = current) {
  root.classList.remove('hide');
  document.body.classList.add('inmenu');
  show(tab);
}

export function close() {
  root.classList.add('hide');
  document.body.classList.remove('inmenu');
  panel.replaceChildren();
}

export const menuOpen = () => root && !root.classList.contains('hide');
