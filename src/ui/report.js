/**
 * Fehler melden (Reiter im Menü der Debug-Version und im Testmodus).
 * Der Spieler beschreibt den Fehler; dazu sammelt das Spiel Version, Gerät, Ort,
 * Ziel, Werkzeuge, letzte Fehler und Dialoge und den gepackten Spielstand.
 * „An GitHub senden“ öffnet ein vorausgefülltes Issue im Repository – erst dort
 * schickt der Spieler es ab. Nichts wird ohne sein Zutun übertragen.
 */
import { APP_VERSION, REPO, TS } from '../core/config.js';
import { game } from '../core/state.js';
import { settings } from '../core/settings.js';
import { recentErrors, recentLines } from '../core/log.js';
import { COMPANIONS } from '../game/companions.js';
import { mainProgress } from '../game/quests.js';
import { PLACE } from '../render/hud.js';
import { EPOCHS } from '../world/epochs.js';
import { el } from './dom.js';
import { packSave } from '../core/pack.js';

/** GitHub nimmt lange Adressen nicht an; darüber kommt der Spielstand in die Zwischenablage. */
const MAX_URL = 7800;

let draft = '';
let note = '';
let packed = '';
let packing = null;

/** Ort als Text: Welt, Kachel, Raum. */
function whereText() {
  const w = game.world,
    P = game.P;
  if (!w) return 'Titelbild';
  const name = PLACE[w.id] || (EPOCHS[w.id] && EPOCHS[w.id].place) || w.id;
  const tile = P ? `${Math.floor(P.x / TS)},${Math.floor(P.y / TS)}` : '?';
  const room = game.room && game.room.k ? ` · Raum ${game.room.k}` : '';
  return `${name} (\`${w.id}\`${w.inside ? ', drinnen' : ''}) · Kachel ${tile}${room}`;
}

function goalText(S) {
  try {
    const m = mainProgress(S);
    if (!m.cur) return 'Hauptgeschichte abgeschlossen';
    const sh = typeof m.cur.short === 'function' ? m.cur.short(S) : m.cur.short;
    return `Kapitel ${m.ch}: ${sh || m.cur.text}`;
  } catch (e) {
    return 'unbekannt (' + e.message + ')';
  }
}

function deviceText() {
  const s = window.screen || {};
  const app = window.matchMedia && matchMedia('(display-mode: standalone)').matches;
  return [
    navigator.userAgent,
    `Bildschirm ${s.width}×${s.height} @${window.devicePixelRatio || 1}x · Fenster ${innerWidth}×${innerHeight}`,
    `Als App: ${app || navigator.standalone ? 'ja' : 'nein'} · Touch: ${'ontouchstart' in window ? 'ja' : 'nein'}`,
  ].join('\n');
}

/** Der ganze Bericht als Markdown. `save` ist der gepackte Spielstand oder ein Hinweis. */
export function reportBody(text, save) {
  const S = game.S;
  const errs = recentErrors();
  const lines = recentLines();
  const tools = S ? Object.keys(S.items).filter((k) => S.items[k]) : [];
  const comp = S && S.comp ? S.comp : {};
  const cname = (id) => (COMPANIONS[id] ? COMPANIONS[id].name : id);
  const out = [
    '### Beschreibung',
    text.trim() || '(keine Beschreibung)',
    '',
    '### Spiel',
    `- **Version:** ${APP_VERSION} · ${new Date().toISOString()}`,
    `- **Ort:** ${whereText()}`,
  ];
  if (S)
    out.push(
      `- **Ziel:** ${goalText(S)}`,
      `- **Held:** Stufe ${S.lv} · Leben ${Math.round(S.hp)}/${S.max} · ${S.sparks} Funken · Speicherplatz ${game.slot || '?'}`,
      `- **Werkzeuge:** ${tools.join(', ') || 'keine'} · Bomben ${S.bombs} · Pfeile ${S.arrows}`,
      `- **Begleiter:** ${comp.act ? cname(comp.act) : 'keiner'}${comp.heart ? ' · Herz: ' + cname(comp.heart) : ''}`,
      `- **Abgeschlossen:** ${Object.keys(S.done).join(', ') || 'nichts'}`,
    );
  out.push(
    `- **Einstellungen:** Schwierigkeit ${settings.diff || '?'} · Tasten ${settings.btn || '?'}`,
    '',
    '### Gerät',
    '```',
    deviceText(),
    '```',
  );
  if (errs.length)
    out.push(
      '',
      `### Fehler im Spiel (${errs.length})`,
      '```',
      ...errs.map((e) => `[${e.t}] ${e.msg}`),
      '```',
    );
  if (lines.length) out.push('', '### Letzte Dialoge', ...lines.map((l) => '> ' + l + '  '));
  out.push(
    '',
    '<details><summary>Spielstand (im Testmodus unter „Einfügen & laden“ einspielbar)</summary>',
    '',
    '```',
    save,
    '```',
    '</details>',
  );
  return out.join('\n');
}

const issueUrl = (title, body) =>
  `https://github.com/${REPO}/issues/new?labels=bug&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;

/** Spielstand im Voraus packen, damit der Tipp auf „Senden“ synchron bleibt (iOS blockt sonst das neue Fenster). */
function prepare() {
  if (packing || !game.S) return;
  packing = packSave(game.S).then(
    (p) => (packed = p),
    () => (packed = ''),
  );
}

/**
 * @param {{refresh:()=>void}} h
 */
export function reportPanel(h) {
  packed = '';
  packing = null;
  prepare();
  const box = el('textarea', { class: 'devsave report', id: 'reportText' });
  box.rows = 8;
  // Deutsch für Autokorrektur und Vorschläge (welche Tastatur erscheint, legt das Handy fest)
  box.lang = 'de';
  box.spellcheck = true;
  box.setAttribute('autocapitalize', 'sentences');
  box.value = draft;
  box.placeholder = 'Was ist passiert, was hast du erwartet?';
  box.addEventListener('input', () => (draft = box.value));
  const title = () => '[Bug] ' + (draft.trim().split('\n')[0].slice(0, 70) || 'Fehler im Spiel');
  const copy = (txt) => {
    if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
  };
  const send = () => {
    if (!draft.trim()) {
      note = 'Bitte beschreib kurz, was passiert ist.';
      return h.refresh();
    }
    const save = packed || '(Spielstand noch nicht bereit)';
    let url = issueUrl(title(), reportBody(draft, save));
    if (url.length > MAX_URL) {
      // Zu lang für die Adresse: Spielstand in die Zwischenablage, im Issue einfügen
      copy(save);
      url = issueUrl(
        title(),
        reportBody(draft, '(Spielstand ist in deiner Zwischenablage – bitte hier einfügen)'),
      );
      note =
        'Der Spielstand ist zu groß für den Link und liegt jetzt in deiner Zwischenablage. Füge ihn im Issue unter „Spielstand“ ein.';
    } else note = 'GitHub ist offen. Prüf den Text und tipp dort auf „Submit new issue“.';
    window.open(url, '_blank', 'noopener');
    draft = '';
    h.refresh();
  };
  const copyAll = () => {
    copy(`${title()}\n\n${reportBody(draft, packed || '(Spielstand noch nicht bereit)')}`);
    note = 'Bericht kopiert. Du kannst ihn überall einfügen, z. B. im Chat.';
    h.refresh();
  };
  return [
    el(
      'div',
      { class: 'rhead' },
      h.back ? el('button', { class: 'sec', onclick: h.back }, '← Zurück') : null,
      el('h3', {}, 'Fehler melden'),
    ),
    el(
      'p',
      { class: 'hint' },
      'Ort und Spielstand kommen automatisch dazu. Das Issue ist öffentlich.',
    ),
    note ? el('p', { class: 'hint' }, note) : null,
    box,
    el(
      'div',
      { class: 'seg report-btns' },
      el('button', { class: 'on', onclick: send }, 'An GitHub senden'),
      el('button', { onclick: copyAll }, 'Bericht kopieren'),
    ),
  ];
}
