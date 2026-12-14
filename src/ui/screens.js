/** Vollbild-Bildschirme: Titel, Prolog, Ende und Titel-Hintergrund. */
import { audio, playSong } from '../audio/audio.js';
import { APP_VERSION, TS } from '../core/config.js';
import { SLOTS, clearSave, load, newSave, slotInfo, store } from '../core/save.js';
import { game } from '../core/state.js';
import { newPlayer } from '../entities/player.js';
import { enterWorld, epochWorld, showBanner } from '../game/flow.js';
import { applyRunes } from '../game/runes.js';
import { resetGoal } from './goal.js';
import { showTouch } from '../input/input.js';
import { buildLayer, drawLayer } from '../render/chunks.js';
import { fmtTime } from '../render/hud.js';
import { SC, VH, VW, cv, cx, readLayout } from '../render/view.js';
import { say } from './dialog.js';
import { el } from './dom.js';
import { genOver } from '../world/overworld.js';
import { applySaved } from '../world/world.js';
import { EPOCHS } from '../world/epochs.js';
import { COMPANIONS } from '../game/companions.js';

const scr = document.getElementById('screen');

/** Zeigt einen Vollbild-Bildschirm (Titel, Prolog, Ende …) mit den übergebenen Elementen. */
export function screen(...nodes) {
  scr.classList.remove('title');
  scr.replaceChildren(...nodes.filter((n) => n instanceof Node));
  scr.classList.remove('hide');
  showTouch(false);
}

export function hideScreen() {
  scr.classList.add('hide');
  showTouch(true);
  setTimeout(readLayout, 30);
}

/** „zuletzt gespielt“ als kurzer, verständlicher Text. */
function whenText(ms) {
  if (!ms) return '';
  const d = new Date(ms),
    now = new Date();
  const time = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 864e5);
  if (diff === 0) return `heute, ${time} Uhr`;
  if (diff === 1) return `gestern, ${time} Uhr`;
  return d.toLocaleDateString('de-DE');
}

/** Wo Lio gerade ist: Epoche oder Lumera. */
function placeText(info) {
  const ep = EPOCHS[info.ep] || EPOCHS.over;
  return info.ep === 'over' || !EPOCHS[info.ep] ? 'Lumera' : ep.name;
}

/** Stufe und Begleiter: „Stufe 7 · mit Fenn“. */
function detailText(info) {
  const c = COMPANIONS[info.comp];
  return `Stufe ${info.lv}` + (c ? ` · mit ${c.name}` : '');
}

/** Kurzform für „Weiterspielen“. */
const whereText = (info) => `${placeText(info)} · ${detailText(info)}`;

/** Spielstand starten: laden oder neu beginnen. */
function playSlot(n) {
  audio();
  game.slot = n;
  const info = slotInfo(n);
  if (info) {
    game.S = load(n);
    startGame(true);
  } else {
    game.S = newSave();
    startIntro();
  }
}

export function title() {
  game.state = 'title';
  const infos = [];
  for (let n = 1; n <= SLOTS; n++) infos.push(slotInfo(n));
  // Zuletzt gespielter Stand für „Weiterspielen“
  let last = 0;
  infos.forEach((info, i) => {
    if (info && (!last || (info.saved || 0) > (infos[last - 1].saved || 0))) last = i + 1;
  });
  const rows = infos.map((info, i) => {
    const n = i + 1;
    let armed = false;
    const del =
      info &&
      el(
        'button',
        {
          class: 'sec del',
          onclick: (ev) => {
            ev.stopPropagation();
            if (!armed) {
              armed = true;
              del.textContent = 'Wirklich löschen?';
              del.classList.add('armed');
              return;
            }
            clearSave(n);
            title();
          },
        },
        'Löschen',
      );
    return el(
      'div',
      { class: 'slotrow' },
      el(
        'button',
        { id: 'slot' + n, class: 'slot' + (info ? '' : ' sec empty'), onclick: () => playSlot(n) },
        el('span', { class: 'num' }, String(n)),
        el(
          'span',
          { class: 'st' },
          ...(info
            ? [
                el('b', {}, placeText(info)),
                el('small', {}, detailText(info) + ` · Spielzeit ${fmtTime(info.time)}`),
                info.saved ? el('small', {}, `Zuletzt gespielt ${whenText(info.saved)}`) : null,
              ]
            : [el('b', {}, '+ Neues Spiel'), el('small', {}, 'Freier Spielstand')]),
        ),
      ),
      del || el('span', { class: 'spacer' }),
    );
  });
  screen(
    el(
      'div',
      { class: 'titleL' },
      el('h1', {}, 'LUMERA'),
      el('h2', {}, 'Die drei Leuchtfeuer'),
      last
        ? el(
            'button',
            { id: 'resume', onclick: () => playSlot(last) },
            '▶ Weiterspielen',
            el('small', {}, `Spielstand ${last} · ${whereText(infos[last - 1])}`),
          )
        : null,
      el('button', { id: 'help', class: 'sec mini', onclick: () => helpScreen() }, '? Hilfe'),
    ),
    el('p', { id: 'ver', class: 'ver' }, `Version ${APP_VERSION}`),
    el('div', { class: 'titleR slots' }, el('h3', {}, 'Spielstände'), ...rows),
  );
  scr.classList.add('title');
}

/** Hilfe: Steuerung und die wichtigsten Kniffe, eigener Bildschirm. */
export function helpScreen(back = title) {
  const row = (a, b, c) => el('tr', {}, el('td', {}, a), el('td', {}, b), el('td', {}, c));
  screen(
    el('h2', { class: 'chapter' }, 'Hilfe'),
    el(
      'div',
      { class: 'help' },
      el(
        'table',
        {},
        el('tr', {}, el('th', {}, 'Was'), el('th', {}, 'Touch'), el('th', {}, 'Tastatur')),
        row('Laufen', 'linke Bildschirmhälfte', 'Pfeile / WASD'),
        row('Schwert, sprechen, öffnen', 'A', 'Leertaste'),
        row('Rundumschlag', 'A halten, loslassen', 'Leertaste halten'),
        row('Ausweichrolle', 'Rolle', 'Shift'),
        row('Werkzeug benutzen', 'B', 'X'),
        row('Werkzeug wählen', '⇄ und antippen', 'Tab, 1–5, Q'),
        row('Menü und Karte', 'Menü', 'M / Esc'),
      ),
      el(
        'ul',
        {},
        el(
          'li',
          {},
          'Blöcke schiebst du, indem du dagegen läufst oder davor A drückst. Steckt einer fest, verlass kurz den Raum.',
        ),
        el(
          'li',
          {},
          'Die rote Kugel oben links ist dein Leben. Herzen von Gegnern, Essen und Ysolde heilen dich. Lebenskristalle und Ausdauer erhöhen das Maximum.',
        ),
        el(
          'li',
          {},
          'Heiltränke fallen von Gegnern. Trinken mit dem roten Knopf oder Taste H. Mit Gürtel trägst du 8 statt 4.',
        ),
        el(
          'li',
          {},
          'Gegner lassen Ausrüstung fallen: weiß ist normal, blau magisch, gelb selten, orange einzigartig. Anlegen, vergleichen und zerlegen im Menü → Inventar.',
        ),
        el(
          'li',
          {},
          'Begleiter kämpfen mit dir, fallen nur kurz aus und werden mit der Zeit vertrauter. Wer mitkommt, wählst du im Menü → Begleiter.',
        ),
        el('li', {}, 'Mit der Rolle bist du kurz unverwundbar – auch gegen Bossangriffe.'),
        el(
          'li',
          {},
          'Steckst du fest, erscheinen nach einer Weile Tipps. Abschalten: Menü → Optionen.',
        ),
        el('li', {}, 'Lumera hat ein paar kleine Geheimnisse. Halt die Augen offen …'),
      ),
    ),
    el('button', { id: 'helpBack', onclick: () => back() }, 'Zurück'),
  );
  scr.classList.remove('title');
}

function startIntro() {
  const pages = [
    'Vor langer Zeit hüteten drei Leuchtfeuer das Land Lumera: die Moosflamme, die Sandflamme und die Gezeitenflamme.',
    'Solange sie brannten, blieb der Schatten jenseits der Berge. Die Felder blühten, die Flüsse sangen.',
    'Doch in einer mondlosen Nacht stieg der Verlöscher aus dem Aschenturm. Er raubte die Flammen und versiegelte sie in drei alten Heiligtümern.',
    'Seitdem verblassen die Farben der Welt, jeden Tag ein wenig mehr.',
    'Du bist Lio, Lehrling der Leuchtturmwärterin Ysolde. Heute Nacht hat dich das letzte Glimmen des Leuchtturms geweckt …',
  ];
  let i = 0;
  const show = () => {
    screen(
      el('h2', { class: 'chapter' }, i === 0 ? 'Prolog' : '\u00a0'),
      el('p', { class: 'story' }, pages[i]),
      el(
        'button',
        {
          id: 'nx',
          onclick: () => {
            i++;
            if (i < pages.length) show();
            else startGame(false);
          },
        },
        i < pages.length - 1 ? 'Weiter' : 'Aufbrechen',
      ),
    );
  };
  show();
}

function startGame(cont) {
  hideScreen();
  game.home = genOver();
  applySaved(game.home);
  applyRunes(game.home);
  buildLayer(game.home);
  game.epw = {};
  game.over = game.home;
  if (cont && game.S.ep !== 'over') game.over = epochWorld(game.S.ep);
  else game.S.ep = 'over';
  game.miniC = null;
  resetGoal();
  game.P = newPlayer(0, 0);
  game.state = 'play';
  const p = cont && game.S.pos ? game.S.pos : game.over.start;
  enterWorld(game.over, p.x, p.y, 0);
  if (!cont)
    setTimeout(
      () =>
        say([
          '|Der Leuchtturm über dir ist dunkel. Ysolde wartet gleich neben dir.',
          '|Bewege dich mit dem Joystick links. Drücke A, um mit Ysolde zu sprechen.',
        ]),
      600,
    );
  else showBanner('Willkommen zurück');
}

export function ending() {
  game.state = 'end';
  playSong('vil');
  say(
    [
      '|Der Verlöscher sinkt zu Boden. Die Schatten fallen von ihm ab – zurück bleibt ein alter Mann in einem verblichenen Wärtermantel.',
      'Aldo|Das Licht … ich wollte nie wieder, dass jemand im Dunkeln steht, weil ich versagt habe. Also nahm ich es allen.',
      'Aldo|Du hast es zurückgebracht, Lio. Besser, als ich es je konnte.',
      '|Aus dem Staub steigen die Lichter der Flammen und Linsen auf – grün, golden, blau und strahlend weiß.',
      '|Sie ziehen über das ganze Land, bis zum alten Leuchtturm im Westen, und entzünden ihn neu.',
      'Ysolde|Lio … du hast es geschafft. Sieh nur, wie hell Lumera wieder leuchtet.',
      'Ysolde|Der Leuchtturm braucht einen neuen Wächter. Ich kenne niemanden, der besser dafür geeignet wäre.',
    ],
    () => {
      game.S.flames = 3;
      store();
      const S = game.S;
      screen(
        el('h1', {}, 'Ende'),
        el('h2', {}, 'Lumera leuchtet wieder'),
        el(
          'p',
          {},
          `Spielzeit: ${fmtTime(S.time)} · Gefallen: ${S.deaths}× · Stufe ${S.lv} · Leben ${S.max} · Funken: ${S.sparks}`,
        ),
        el('p', { class: 'small' }, 'Danke fürs Spielen!'),
        el(
          'button',
          {
            id: 'again',
            onclick: () => {
              clearSave();
              title();
            },
          },
          'Zum Titel',
        ),
      );
    },
  );
}

let titleT = 0;

export function renderTitle(dt) {
  titleT += dt;
  if (!game.home) {
    game.home = genOver();
    buildLayer(game.home);
  }
  game.over = game.home;
  game.world = game.over;
  game.cam.x = 40 * TS + Math.sin(titleT * 0.05) * 30 * TS;
  game.cam.y = 40 * TS + Math.cos(titleT * 0.04) * 15 * TS;
  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.fillStyle = '#000';
  cx.fillRect(0, 0, cv.width, cv.height);
  cx.setTransform(SC, 0, 0, SC, -game.cam.x * SC, -game.cam.y * SC);
  drawLayer(game.over, game.cam.x, game.cam.y, game.cam.x + VW, game.cam.y + VH);
  cx.setTransform(1, 0, 0, 1, 0, 0);
  const g = cx.createLinearGradient(0, 0, 0, cv.height);
  g.addColorStop(0, 'rgba(10,8,30,.75)');
  g.addColorStop(1, 'rgba(10,8,30,.55)');
  cx.fillStyle = g;
  cx.fillRect(0, 0, cv.width, cv.height);
}
