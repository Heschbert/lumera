/** Vollbild-Bildschirme: Titel, Prolog, Ende und Titel-Hintergrund. */
import { audio, playSong } from '../audio/audio.js';
import { DEBUG, debugKit } from '../core/debug.js';
import { TS } from '../core/config.js';
import {
  SLOTS,
  cleanName,
  clearSave,
  exportText,
  freeSlot,
  importText,
  load,
  newSave,
  slotInfo,
  store,
  writeSlot,
} from '../core/save.js';
import { DIFFICULTIES, saveSettings, settings } from '../core/settings.js';
import { balance } from '../game/choices.js';
import { CHAPTERS, mainProgress } from '../game/quests.js';
import { hasSprite, spriteCanvas } from '../render/sprites.js';
import { game } from '../core/state.js';
import { clampCam } from '../game/camera.js';
import { placeBefore } from './jump.js';
import { newPlayer } from '../entities/player.js';
import { enterWorld, epochWorld, showBanner } from '../game/flow.js';
import { landSpot } from '../world/path.js';
import { resetGoal } from './goal.js';
import { playOpening } from './opening.js';
import { showHint } from './toast.js';
import { showTouch } from '../input/input.js';
import { buildLayer, drawLayer } from '../render/chunks.js';
import { fmtTime } from '../render/hud.js';
import { SC, VH, VW, cv, cx, readLayout } from '../render/view.js';
import { say } from './dialog.js';
import { el } from './dom.js';
import { genOver } from '../world/overworld.js';
import { offlineBadge } from './offline.js';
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

/** Letzte Worte auf der Tafel, je nachdem, wer Lio gefällt hat. */
const FALL_LINES = {
  boss: 'Es war stärker. Diesmal.',
  normal: 'Der Boden ist kalt. Die Dunkelheit wartet nicht.',
};

/** Beginn der Todesszene (#102): Tasten, Ziel und Tipp verschwinden, nur das Bild bleibt. */
export function fallStart() {
  showTouch(false);
  document.body.classList.add('falling');
}

/** Tafel „Gefallen…“ nach der Todesszene (game/death.js). */
/** `blessing`: Ein Segen ist noch nicht gewählt; die Tafel erinnert daran, ohne etwas zu öffnen. */
export function fallScreen(boss, onUp, blessing = false) {
  screen(
    el('h1', { class: 'big fall' }, 'Gefallen…'),
    el('p', { class: 'fall' }, FALL_LINES[boss ? 'boss' : 'normal']),
    el('p', { class: 'fall' }, 'Das Licht in dir glimmt noch. Steh wieder auf, Lio.'),
    blessing && el('p', { class: 'fall wait' }, 'Ein Segen wartet noch auf dich: Menü → Kräfte.'),
    el('button', { id: 'cont', class: 'fall', onclick: onUp }, 'Weiter'),
  );
}

export function hideScreen() {
  scr.classList.add('hide');
  document.body.classList.remove('falling');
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

/** Stufe, Schwierigkeit und Begleiter: „Stufe 7 · Normal · mit Doggo“. */
function detailText(info) {
  const c = COMPANIONS[info.comp];
  const d = DIFFICULTIES[info.S.diff || settings.diff].name;
  return `Stufe ${info.lv} · ${d}` + (c ? ` · mit ${c.name}` : '');
}

/** Kurzform für „Weiterspielen“. */
const whereText = (info) => `${placeText(info)} · ${detailText(info)}`;

/** Testmodus: nach dem Neustart gleich in den Stand, vor das Ziel (`ui/jump.js`). */
export function startJump({ slot, at }) {
  document.body.classList.remove('introrun'); // sonst räumt das Intro diese Decke weg
  game.slot = slot;
  game.S = load(slot);
  useDiff();
  startGame(true);
  placeBefore(at);
  clampCam(true);
}

/** Spielstand starten: laden oder neu beginnen. */
function playSlot(n) {
  audio();
  game.slot = n;
  const info = slotInfo(n);
  if (info) {
    game.S = load(n);
    useDiff();
    if (DEBUG) debugKit(game.S);
    startGame(true);
  } else diffScreen();
}

/** Die Schwierigkeit des Spielstands gilt für das Spiel; im Menü lässt sie sich jederzeit ändern. */
function useDiff() {
  if (!game.S.diff || game.S.diff === settings.diff) return;
  settings.diff = game.S.diff;
  saveSettings();
}

/** Neues Spiel: zuerst die Schwierigkeit wählen (#145). */
function diffScreen() {
  screen(
    el('h2', { class: 'chapter' }, 'Wie schwer soll es werden?'),
    el(
      'div',
      { class: 'diffs' },
      ...Object.entries(DIFFICULTIES).map(([k, d]) =>
        el(
          'button',
          {
            id: 'diff-' + k,
            class: k === 'normal' ? '' : 'sec',
            onclick: () => {
              game.S = newSave();
              game.S.diff = k;
              useDiff();
              if (DEBUG) debugKit(game.S);
              startGame(false);
            },
          },
          el('b', {}, d.name),
          el('small', {}, d.desc),
        ),
      ),
    ),
    el('p', { class: 'hint' }, 'Im Spiel jederzeit änderbar: Menü → Optionen → Spiel.'),
    el('button', { id: 'diffBack', class: 'sec mini', onclick: () => title() }, '← Zurück'),
  );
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
    return el(
      'div',
      { class: 'slotrow' },
      el(
        'button',
        { id: 'slot' + n, class: 'slot' + (info ? '' : ' sec empty'), onclick: () => playSlot(n) },
        info ? heroPic(info.S) : el('span', { class: 'num' }, String(n)),
        el(
          'span',
          { class: 'st' },
          ...(info
            ? [
                el('b', {}, `${profName(info, n)} · ${placeText(info)}`),
                el(
                  'small',
                  {},
                  detailText(info) +
                    ` · ${progressPct(info.S)} % · Spielzeit ${fmtTime(info.time)}`,
                ),
                el(
                  'small',
                  { class: 'srow' },
                  scaleBar(info.S),
                  info.saved ? `Gespeichert ${whenText(info.saved)}` : '',
                ),
              ]
            : [el('b', {}, '+ Neues Spiel'), el('small', {}, `Freier Platz ${n}`)]),
        ),
      ),
      info
        ? el('button', { id: 'prof' + n, class: 'sec more', onclick: () => profileScreen(n) }, '⋯')
        : null,
    );
  });
  const msg = el('p', { class: 'hint fmsg' }, '');
  const file = fileInput(async (text) => {
    const S = await importText(text);
    const n = freeSlot();
    if (!S) msg.textContent = 'Diese Datei ist kein Lumera-Spielstand.';
    else if (!n) msg.textContent = 'Alle drei Plätze sind belegt. Lösche zuerst einen.';
    else if (!writeSlot(n, S)) msg.textContent = 'Speichern ist hier nicht möglich.';
    else title();
  });
  screen(
    el(
      'div',
      { class: 'titleL' },
      el('h1', {}, 'LUMERA'),
      el('h2', {}, 'Die acht Flammen'),
      last
        ? el(
            'button',
            { id: 'resume', onclick: () => playSlot(last) },
            '▶ Weiterspielen',
            el('small', {}, `Spielstand ${last} · ${whereText(infos[last - 1])}`),
          )
        : null,
      // Kleine Knöpfe unter „Weiterspielen“ (#71): Hilfe und Spielstand aus Datei
      el(
        'div',
        { class: 'tbtns' },
        el('button', { id: 'help', class: 'sec mini', onclick: () => helpScreen() }, '? Hilfe'),
        el(
          'button',
          { id: 'loadFile', class: 'sec mini', onclick: () => file.click() },
          'Datei laden',
        ),
        file,
      ),
      msg,
    ),
    el('p', { id: 'ver', class: 'ver' }, offlineBadge()),
    el('div', { class: 'titleR slots' }, el('h3', {}, 'Spielstände'), ...rows),
  );
  scr.classList.add('title');
}

/** Name des Profils oder „Profil n“. */
const profName = (info, n) => info.name || `Profil ${n}`;

/** Fortschritt der Hauptgeschichte in Prozent (Kapitel 0 bis 7). */
function progressPct(S) {
  const m = mainProgress(S);
  const part = m.cur && m.total ? m.done / m.total : 0;
  return Math.min(100, Math.round((100 * (m.ch + part)) / CHAPTERS.length));
}

/** Kleines Bild von Lio für die Profilkarte (ab Stufe 25 mit goldenem Rahmen). */
function heroPic(S) {
  const c = document.createElement('canvas');
  c.className = 'hero';
  const name = 'hero_down_0';
  if (!hasSprite(name)) return c;
  const sp = spriteCanvas(name);
  c.width = sp.width * 3;
  c.height = sp.height * 3;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(sp, 0, 0, c.width, c.height);
  // Höhere Stufen bekommen einen goldenen Rand im Bild (Stufe 25+)
  if (S.lv >= 25) c.classList.add('gold');
  return c;
}

/** Licht/Schatten-Waage als schmaler Balken. */
function scaleBar(S) {
  const b = balance(S);
  const bar = el('span', { class: 'scale ' + b.lean });
  const dot = el('i', {});
  // Mitte = ausgeglichen; links Schatten, rechts Licht
  dot.style.left = `${Math.round(50 + b.tilt * 45)}%`;
  bar.append(dot);
  return bar;
}

/** Unsichtbares Datei-Feld; ruft `onText` mit dem Inhalt der gewählten Datei auf. */
function fileInput(onText) {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.json,.txt,application/json,text/plain';
  inp.className = 'hide';
  inp.addEventListener('change', async () => {
    const f = inp.files && inp.files[0];
    inp.value = '';
    if (!f || f.size > 400_000) return onText('');
    onText(await f.text());
  });
  return inp;
}

/** Spielstand als Datei weitergeben: am iPhone über „Teilen“, sonst als Download. */
async function saveFile(S, n) {
  const name = `lumera-${(S.name || 'profil-' + n).replace(/[^\wäöüÄÖÜß-]+/g, '-')}.json`;
  const blob = new Blob([exportText(S)], { type: 'application/json' });
  try {
    const f = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      await navigator.share({ files: [f], title: 'Lumera-Spielstand' });
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/** Profil verwalten: umbenennen, kopieren, als Datei sichern, löschen. */
function profileScreen(n) {
  const S = load(n);
  if (!S) return title();
  const info = slotInfo(n);
  const msg = el('p', { class: 'hint' }, '');
  const nameIn = document.createElement('input');
  nameIn.type = 'text';
  nameIn.maxLength = 20;
  nameIn.placeholder = `Profil ${n}`;
  nameIn.value = S.name;
  nameIn.id = 'profName';
  let armed = false;
  const del = el(
    'button',
    {
      id: 'profDel',
      class: 'sec del',
      onclick: () => {
        if (!armed) {
          armed = true;
          del.textContent = 'Wirklich löschen? Nochmal tippen';
          del.classList.add('armed');
          return;
        }
        clearSave(n);
        title();
      },
    },
    'Löschen',
  );
  screen(
    el(
      'div',
      { class: 'profile' },
      el(
        'div',
        { class: 'phead' },
        heroPic(S),
        el(
          'div',
          {},
          el('h3', {}, profName(info, n)),
          el('small', {}, `${placeText(info)} · ${detailText(info)} · ${progressPct(S)} %`),
          el(
            'small',
            {},
            `Spielzeit ${fmtTime(info.time)}` +
              (S.saved ? ` · gespeichert ${whenText(S.saved)}` : ''),
          ),
        ),
      ),
      el(
        'div',
        { class: 'prow' },
        nameIn,
        el(
          'button',
          {
            id: 'profRename',
            onclick: () => {
              S.name = cleanName(nameIn.value);
              writeSlot(n, S);
              profileScreen(n);
            },
          },
          'Umbenennen',
        ),
      ),
      el(
        'div',
        { class: 'prow' },
        el(
          'button',
          {
            id: 'profCopy',
            class: 'sec',
            onclick: () => {
              const to = freeSlot();
              if (!to) return (msg.textContent = 'Kein Platz frei zum Kopieren.');
              const c = { ...S, name: cleanName((S.name || `Profil ${n}`) + ' (Kopie)') };
              writeSlot(to, c);
              msg.textContent = `Kopiert nach Platz ${to}.`;
            },
          },
          'Kopieren',
        ),
        el(
          'button',
          { id: 'profFile', class: 'sec', onclick: () => saveFile(S, n) },
          'Als Datei sichern',
        ),
        del,
      ),
      msg,
      el('button', { id: 'profBack', onclick: () => title() }, '← Zurück'),
    ),
  );
}

/** Hilfe: Steuerung und die wichtigsten Kniffe, eigener Bildschirm. */
function helpScreen(back = title) {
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
          'Die rote Kugel oben links ist dein Leben. Herzen von Gegnern, Essen und eine Rast am Leuchtturm heilen dich. Lebenskristalle und Ausdauer erhöhen das Maximum.',
        ),
        el(
          'li',
          {},
          'Heiltränke fallen von Gegnern. Trinken mit dem roten Knopf oder Taste H. Mit Gürtel trägst du 8 statt 4.',
        ),
        el(
          'li',
          {},
          'Gegner lassen Ausrüstung fallen: weiß ist normal, blau magisch, gelb selten, orange einzigartig. Besseres legst du sofort an, das alte Teil bleibt als Ersatz (Menü → Ausrüstung). Einzigartige Stücke gehen nie verloren.',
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

function startGame(cont) {
  hideScreen();
  game.home = genOver();
  applySaved(game.home);
  buildLayer(game.home);
  game.epw = {};
  game.over = game.home;
  if (cont && game.S.ep !== 'over') game.over = epochWorld(game.S.ep);
  else game.S.ep = 'over';
  game.miniC = null;
  resetGoal();
  game.P = newPlayer(0, 0);
  game.state = 'play';
  game.beats = [];
  const p = cont && game.S.pos ? landSpot(game.over, game.S.pos) : game.over.start;
  enterWorld(game.over, p.x, p.y, 0);
  // Neues Spiel: der Vorspann in der Welt (game/opening.js) geht nahtlos in die Steuerung über
  if (!cont)
    playOpening(() =>
      say(['Mira|Lio, aufwachen! Aldren wartet da drüben auf dich. Er hat was für dich.'], () =>
        showHint('Joystick links: laufen. Vor Aldren auf A tippen: sprechen.'),
      ),
    );
  else {
    // Nach einer Pause weiß man gleich wieder, worum es gerade geht
    const m = mainProgress(game.S);
    if (m.cur) showHint(m.cur.text, 7);
    else showBanner('Willkommen zurück');
  }
}

/** Der Verlöscher ist besiegt (Nebenaufgabe „Das Schattensiegel“): kein Spielende mehr. */
export function ending() {
  playSong('vil');
  say(
    [
      '|Der Verlöscher sinkt zu Boden. Die Schatten fallen von ihm ab – zurück bleibt ein alter Mann in einem verblichenen Wärtermantel.',
      'Aldo|Das Licht … ich wollte nie wieder, dass jemand im Dunkeln steht, weil ich versagt habe. Also nahm ich es allen.',
      'Aldo|Ein Fremder in einem Kapuzenmantel hat mir gezeigt, wie. Er hat gesagt, die Dunkelheit sei gnädiger.',
      'Aldo|Du trägst Aldrens Amulett. Dann ist er … ja. Ich verstehe. Geh weiter, Junge. Hol sie dir alle zurück.',
      '|Aus dem Staub steigen die Lichter der Flammen und Linsen auf und ziehen hinüber zum Leuchtturm.',
      '|Für einen Moment flackert das Leuchtfeuer. Dann wird es wieder dunkel. Die Leere sitzt tiefer, als ein Siegel reicht.',
    ],
    () => {
      game.S.flames = 3;
      store();
      showBanner('Das Schattensiegel ist gebrochen');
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
