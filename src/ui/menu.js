/**
 * Pausemenü mit Reitern: Karte, Aufgaben, Ausrüstung, Talente, Optionen.
 * Die Karte selbst zeichnet render/hud.js auf das Canvas; die anderen Reiter
 * sind DOM (über el(), also ohne HTML-Strings).
 */
import { setVolumes } from '../audio/audio.js';
import { ITEM_NAMES, store } from '../core/save.js';
import { BUTTON_SIZES, DIFFICULTIES, saveSettings, settings } from '../core/settings.js';
import { game } from '../core/state.js';
import { TRADE_ITEMS } from '../game/story.js';
import { TALENTS, learnTalent, nextUpgrade } from '../game/progress.js';
import { questStatus } from '../game/quests.js';
import { hasSprite, spriteCanvas } from '../render/sprites.js';
import { el } from './dom.js';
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
  ['map', 'Karte'],
  ['quests', 'Aufgaben'],
  ['gear', 'Ausrüstung'],
  ['talents', 'Talente'],
  ['options', 'Optionen'],
];

let root = null;
let panel = null;
let tabBar = null;
let current = 'map';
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
    row('Herzen', `${S.max / 2}  (Herzteile ${S.hpieces}/4)`),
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
  ];
}

/** Wendet Einstellungen auf Ton und Oberfläche an. */
export function applySettings() {
  setVolumes(settings.music, settings.sfx);
  document.body.dataset.btn = settings.btn;
}

function show(tab) {
  current = tab;
  for (const b of tabBar.children) b.classList.toggle('on', b.dataset.tab === tab);
  panel.classList.toggle('clear', tab === 'map');
  const build = {
    map: () => [],
    quests: questsPanel,
    gear: gearPanel,
    talents: talentsPanel,
    options: optionsPanel,
  }[tab];
  panel.replaceChildren(...build());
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
  show(tab);
}

export function close() {
  root.classList.add('hide');
}

export const menuOpen = () => root && !root.classList.contains('hide');
