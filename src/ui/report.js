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
function reportBody(text, save, k = kind, st = stufe) {
  const S = game.S;
  const errs = recentErrors();
  const lines = recentLines();
  const tools = S ? Object.keys(S.items).filter((k) => S.items[k]) : [];
  const comp = S && S.comp ? S.comp : {};
  const cname = (id) => (COMPANIONS[id] ? COMPANIONS[id].name : id);
  const out = [
    '### Beschreibung',
    text.trim() || '(keine Beschreibung)',
    ...(k === 'change' ? ['', `**Stufe:** ${STUFEN[st - 1]}`] : []),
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

/** Art der Meldung (#98): Fehler oder Änderung mit Stufe; bestimmt Titel und Labels. */
const KINDS = {
  bug: { name: 'Fehler', tag: '[Bug] ', labels: 'bug' },
  change: { name: 'Änderung', tag: '[Änderung] ', labels: 'enhancement' },
};
/** Stufen für Änderungen (CONTRIBUTING.md). */
const STUFEN = ['1 Spielstopper', '2 Übersicht', '3 gehobener/runder', '4 BEIZ'];
let kind = 'bug';
let stufe = 2;

/**
 * Adresse für ein neues Issue: Titel, Labels und der ganze Bericht im Text (`body`). Bewusst ohne
 * Issue-Vorlage: mit Vorlagen zeigt GitHub am iPhone erst eine Auswahl, danach kommt der Text leer an
 * (#104, #105 aus v2.5.9). Das Repository hat darum keine Vorlagen mehr.
 */
export function issueUrl(title, body, k = kind, st = stufe) {
  const labels = KINDS[k].labels + (k === 'change' ? ',stufe-' + st : '');
  return (
    `https://github.com/${REPO}/issues/new?title=${encodeURIComponent(title)}` +
    `&labels=${encodeURIComponent(labels)}&body=${encodeURIComponent(body)}`
  );
}

/** Titel aus dem ersten Satz der Beschreibung, an einer Wortgrenze gekürzt (höchstens 60 Zeichen). */
export function issueTitle(text, k = kind) {
  const first = text
    .trim()
    .split(/\n|(?<=[.!?])\s/)[0]
    .trim();
  let t = first.length > 60 ? first.slice(0, 60).replace(/\s+\S*$/, '') + ' …' : first;
  if (!t) t = KINDS[k].name + ' im Spiel';
  return KINDS[k].tag + t;
}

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
  box.placeholder =
    kind === 'bug' ? 'Was ist passiert, was hast du erwartet?' : 'Was soll anders werden?';
  box.addEventListener('input', () => (draft = box.value));
  const title = () => issueTitle(draft);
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
    if (matchMedia('(orientation: portrait)').matches)
      note += ' Zum Weiterspielen das Gerät quer drehen.';
    window.open(url, '_blank', 'noopener');
    draft = '';
    h.refresh();
  };
  return [
    el(
      'div',
      { class: 'rhead' },
      h.back ? el('button', { class: 'sec', onclick: h.back }, '← Zurück') : null,
      el('h3', {}, 'Fehler melden'),
      // Version gut sichtbar im Meldefenster statt dauernd im Spiel (#77)
      el('span', { class: 'rver' }, `Version ${APP_VERSION}`),
    ),
    // Art der Meldung (#98); bei Änderung dazu die Stufe
    el(
      'div',
      { class: 'seg report-kind' },
      ...Object.entries(KINDS).map(([k, K]) =>
        el(
          'button',
          { class: kind === k ? 'on' : '', onclick: () => ((kind = k), h.refresh()) },
          K.name,
        ),
      ),
    ),
    kind === 'change'
      ? el(
          'div',
          { class: 'seg report-kind' },
          ...STUFEN.map((t, i) =>
            el(
              'button',
              { class: stufe === i + 1 ? 'on' : '', onclick: () => ((stufe = i + 1), h.refresh()) },
              t,
            ),
          ),
        )
      : null,
    // nur noch Senden; „Bericht kopieren“ brauchte niemand (#75)
    el(
      'div',
      { class: 'seg report-btns' },
      el('button', { class: 'on', onclick: send }, 'An GitHub senden'),
    ),
    note ? el('p', { class: 'hint' }, note) : null,
    box,
  ];
}
