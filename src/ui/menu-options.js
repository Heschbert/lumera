/** Menüseite „Optionen“: Spiel, Anzeige, Ton, Melden, Testmodus und Beenden. */
import { setVolumes } from '../audio/audio.js';
import { APP_VERSION } from '../core/config.js';
import { DEBUG } from '../core/debug.js';
import { store } from '../core/save.js';
import { BUTTON_SIZES, DIFFICULTIES, diff, saveSettings, settings } from '../core/settings.js';
import { devPanel } from './devpanel.js';
import { el } from './dom.js';
import { button, buttons, note, refresh, split, text, title } from './menu-kit.js';
import { hideHint } from './toast.js';

/** Wendet Einstellungen auf Ton und Oberfläche an. */
export function applySettings() {
  setVolumes(settings.music, settings.sfx);
  document.body.dataset.btn = settings.btn;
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
        button(
          name,
          () => {
            onPick(k);
            saveSettings();
            refresh();
          },
          k === value ? 'on' : '',
        ),
      ),
    ),
  );
}

/** Schalter An/Aus für eine Einstellung. */
const toggle = (label, key, after = () => {}) =>
  choice(label, { on: 'An', off: 'Aus' }, settings[key] ? 'on' : 'off', (k) => {
    settings[key] = k === 'on';
    after();
  });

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

let versionTaps = 0;
/** Versionszeile; fünfmal antippen schaltet den Testmodus ein. */
const versionLine = () =>
  el(
    'p',
    {
      class: 'note',
      onclick: () => {
        if (settings.dev || ++versionTaps < 5) return;
        versionTaps = 0;
        settings.dev = true;
        saveSettings();
        refresh();
      },
    },
    `Lumera Version ${APP_VERSION}`,
  );

/** @param {{show:(tab:string)=>void, resume:()=>void, leave:()=>void}} h */
export function optionsPage(h) {
  const dev = settings.dev || DEBUG;
  return [
    split('options', [
      {
        id: 'game',
        name: 'Spiel',
        body: () => [
          title('Spiel'),
          choice(
            'Schwierigkeit',
            Object.fromEntries(Object.entries(DIFFICULTIES).map(([k, d]) => [k, d.name])),
            settings.diff,
            (k) => {
              settings.diff = k;
              store(); // gehört zum Spielstand (#145)
            },
          ),
          note(diff().desc),
          toggle('Zeitdruck', 'timed'),
          toggle('Hinweise', 'hints', () => settings.hints || hideHint()),
          versionLine(),
        ],
      },
      {
        id: 'view',
        name: 'Anzeige',
        body: () => [
          title('Anzeige'),
          toggle('Zielpfeil', 'arrow'),
          toggle('Zielanzeige', 'goal'),
          choice('Tasten', BUTTON_SIZES, settings.btn, (k) => {
            settings.btn = k;
            applySettings();
          }),
        ],
      },
      {
        id: 'sound',
        name: 'Ton',
        body: () => [title('Ton'), slider('Musik', 'music'), slider('Effekte', 'sfx')],
      },
      dev && {
        id: 'send',
        name: 'Melden',
        body: () => [
          title('Melden'),
          text('Fehler gefunden oder eine Idee, was besser werden soll?'),
          buttons(el('button', { id: 'reportBtn', onclick: () => h.show('report') }, 'Schreiben')),
        ],
      },
      dev && {
        id: 'dev',
        name: 'Testmodus',
        body: () =>
          devPanel({
            refresh,
            report: () => h.show('report'),
            close: h.resume,
            toTitle: h.leave,
          }),
      },
      {
        id: 'quit',
        name: 'Spiel beenden',
        body: () => [
          title('Spiel beenden'),
          buttons(
            button('Speichern und beenden', () => {
              store();
              h.leave();
            }),
            // Zurück ohne Speichern (#78): es bleibt der zuletzt gespeicherte Stand
            button('Ohne Speichern beenden', h.leave, 'sec'),
          ),
          note('Ohne Speichern gilt der Stand vom letzten Speichern.'),
        ],
      },
    ]),
  ];
}
