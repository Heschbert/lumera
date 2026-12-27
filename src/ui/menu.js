/**
 * Pausemenü (#100, #135): eine Leiste links, eine Seite rechts, keine Unterreiter. Es öffnet immer mit der
 * Karte. Alle anderen Seiten sind gleich gebaut (`split` in menu-kit.js): links antippen, rechts steht,
 * was es ist. Alles DOM über el(), also ohne HTML-Strings; die Karte ist ein eigenes Canvas (mapview.js).
 */
import { game } from '../core/state.js';
import { waitingBlessings } from '../game/blessing.js';
import { goHome } from '../game/flow.js';
import { restartRoom } from '../game/rooms.js';
import { el } from './dom.js';
import { mapView } from './mapview.js';
import { diaryPage } from './menu-diary.js';
import { heldPage } from './menu-held.js';
import { chosen, icon, onRedraw } from './menu-kit.js';
import { applySettings, optionsPage } from './menu-options.js';
import { powersPage } from './menu-powers.js';
import { questsPage } from './menu-quests.js';
import { reportPanel } from './report.js';

export { applySettings };

/** Reihenfolge in Paaren: Wohin? (Karte, Aufgaben) · Wer bin ich? (Ausrüstung, Kräfte) · Rückblick und Technik. */
const TABS = [
  ['map', 'Karte'],
  ['quests', 'Aufgaben'],
  ['held', 'Ausrüstung'],
  ['powers', 'Kräfte'],
  ['diary', 'Tagebuch'],
  ['options', 'Optionen'],
];

let root = null,
  panel = null,
  tabBar = null,
  current = 'map',
  onClose = () => {},
  onTitle = () => {};
const newBless = el('i', { class: 'dot hide' });

const leave = () => {
  close();
  onTitle();
};

function mapPage() {
  const w = game.world;
  return [
    mapView({
      home:
        w && game.over && !game.boss
          ? () => {
              if (goHome()) onClose();
            }
          : null,
      // Festgesteckt? Steine falsch geschoben oder kein Weg mehr hinaus
      room:
        w && w.def && game.room && !game.boss
          ? () => {
              if (restartRoom()) onClose();
            }
          : null,
    }),
  ];
}

const PAGES = {
  map: mapPage,
  quests: () => questsPage(show),
  held: heldPage,
  powers: powersPage,
  diary: diaryPage,
  options: () => optionsPage({ show, resume: () => onClose(), leave }),
  report: () => reportPanel({ refresh: () => show('report'), back: () => show('options') }),
};

function show(tab) {
  const same = current === tab && panel.firstChild;
  // Beim Neuzeichnen bleibt die Auswahl links, wo sie war
  const at = same ? panel.querySelector('.pick')?.scrollTop : 0;
  // Melden geht auch im Hochformat (mehr Platz zum Tippen): ohne Leiste und Drehhinweis
  root.classList.toggle('reporting', tab === 'report');
  document.body.classList.toggle('reporting', tab === 'report');
  current = tab;
  for (const b of tabBar.children) b.classList.toggle('on', b.dataset.tab === tab);
  newBless.classList.toggle('hide', !waitingBlessings().length);
  panel.className = 'panel p-' + tab;
  panel.replaceChildren(...PAGES[tab](!same).filter(Boolean));
  if (at) panel.querySelector('.pick').scrollTop = at;
  // Tastatur gleich öffnen (iOS erlaubt das nur direkt im Tipp-Ereignis, also hier synchron)
  if (tab === 'report') document.getElementById('reportText')?.focus();
}

/**
 * @param {{onClose:()=>void, onTitle:()=>void}} h
 */
export function initMenu(h) {
  onClose = h.onClose;
  onTitle = h.onTitle;
  onRedraw(() => show(current));
  tabBar = el(
    'div',
    { class: 'tabs' },
    ...TABS.map(([id, name]) =>
      el(
        'button',
        { data: { tab: id }, onclick: () => show(id) },
        icon('tab_' + id),
        el('span', {}, name),
        id === 'powers' ? newBless : null,
      ),
    ),
    el('div', { class: 'gap' }),
    el('button', { class: 'close', onclick: () => onClose() }, '▶ Weiter'),
  );
  panel = el('div', { class: 'panel' });
  root = el('div', { id: 'menu', class: 'hide' }, tabBar, panel);
  document.body.append(root);
}

/** Ist gerade der Meldebildschirm offen? */
export const isReporting = () =>
  root.classList.contains('reporting') && !root.classList.contains('hide');

/** Öffnet das Menü, ohne Angabe immer mit der Karte. `pick`: Eintrag auf der Seite. */
export function openMenu(tab = 'map', pick) {
  if (pick) chosen[tab] = pick;
  root.classList.remove('hide');
  document.body.classList.add('inmenu');
  show(tab);
}

export function close() {
  document.body.classList.remove('reporting');
  root.classList.add('hide');
  document.body.classList.remove('inmenu');
  panel.replaceChildren();
}
