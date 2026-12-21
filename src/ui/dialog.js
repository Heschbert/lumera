/** Dialogfenster: Texte seitenweise anzeigen, Auswahlfragen. */
import { moment } from '../render/fx.js';
import { hum, sfx } from '../audio/audio.js';
import { TONES } from '../game/choices.js';
import { logLine } from '../core/log.js';
import { settings } from '../core/settings.js';

const dEl = document.getElementById('dlg'),
  dWho = dEl.querySelector('.who'),
  dTx = dEl.querySelector('.tx'),
  dCh = dEl.querySelector('.ch'),
  dMore = dEl.querySelector('.more');

export let dlg = null;

// in automatischen Tests ohne Sperre (sie klicken sofort)
const ARM_MS = navigator.webdriver ? 0 : 450;
let armedAt = 0;

/** Antworten, die nichts tun oder das Gespräch verlassen: eigener Stil, unten rechts (#55). */
const EXIT =
  /^(Später|Noch nicht|Lieber nicht|Nein|Nein danke|Nee danke|Schon gut|Abbrechen|Nichts)$/;

export function say(pages, done) {
  dlg = {
    pages: pages.map((p) => {
      const i = p.indexOf('|');
      return i < 0 ? { who: '', tx: p } : { who: p.slice(0, i), tx: p.slice(i + 1) };
    }),
    i: 0,
    n: 0,
    done,
  };
  showPage();
}

/**
 * Frage mit Antworten. `o.timer` (Sekunden) und `o.def` (Index): Wahl unter Zeitdruck (#86) – ein
 * schrumpfender Balken; läuft er ab, gilt `def`. Abschaltbar in den Optionen (`settings.timed`).
 */
export function ask(who, tx, opts, cb, o = {}) {
  dlg = { pages: [{ who, tx }], i: 0, n: 0, opts, cb, timer: o.timer, def: o.def ?? 0 };
  showPage();
}

function showPage() {
  const p = dlg.pages[dlg.i];
  logLine((p.who ? p.who + ': ' : '') + p.tx);
  dEl.style.display = 'block';
  document.body.classList.add('talk');
  dWho.textContent = p.who;
  dWho.style.display = p.who ? 'block' : 'none';
  dTx.textContent = '';
  dCh.replaceChildren();
  dMore.style.display = 'none';
  dlg.n = 0;
  dlg.t = 0;
  // Noten im Text erklingen: „♪ ♪ ♪ ♪“ das ganze Lied, „– – ♪ ♪“ nur die letzten beiden Töne
  const notes = p.tx.match(/[♪–](?: [♪–]){3}/);
  if (notes) {
    const m = notes[0].split(' ');
    hum(m.filter((c) => c === '♪').length, 0.05, m.indexOf('♪'));
  }
}

/**
 * Spricht diese Figur gerade (#31)? Vergleicht den Sprechernamen der Seite mit dem
 * Namen der Figur; „Sola“ passt auch zu „Kommandantin Sola“.
 */
export function speaking(n) {
  const who = dlg && dlg.pages[dlg.i] && dlg.pages[dlg.i].who;
  if (!who || !n || !n.name) return false;
  return who === n.name || n.name.split(' ').includes(who) || who.split(' ').includes(n.name);
}

/** Zustand der laufenden Seite für Animationen: Alter, tippt noch, Ausruf. */
export function pageState() {
  if (!dlg) return null;
  const p = dlg.pages[dlg.i];
  return { t: dlg.t || 0, typing: dlg.n < p.tx.length, loud: /[!]/.test(p.tx) };
}

/** Antwort `k` wählen (Knopf oder abgelaufener Zeitdruck). */
function answer(k) {
  const o = dlg.opts[k],
    cb = dlg.cb,
    tone = typeof o === 'object' && TONES[o.tone];
  closeDlg();
  // Antwort mit Ton: sichtbare Wirkung (Licht golden, hart violett, still kühl)
  if (tone) moment(o.tone === 'hart' ? 'shadow' : o.tone === 'still' ? 'still' : 'light');
  cb(k);
}

export function dlgTick(dt) {
  if (!dlg) return;
  if (dlg.left != null) {
    dlg.left -= dt;
    const bar = dCh.querySelector('.timer i');
    if (bar) bar.style.width = Math.max(0, (dlg.left / dlg.timer) * 100) + '%';
    if (dlg.left <= 0) return answer(dlg.def);
  }
  const p = dlg.pages[dlg.i];
  dlg.t = (dlg.t || 0) + dt;
  if (dlg.n < p.tx.length) {
    const prev = Math.floor(dlg.n);
    dlg.n = Math.min(p.tx.length, dlg.n + dt * 55);
    if (Math.floor(dlg.n) !== prev && prev % 3 === 0) sfx.talk();
    dTx.textContent = p.tx.slice(0, Math.floor(dlg.n));
    if (dlg.n >= p.tx.length) pageEnd();
  }
}

function pageEnd() {
  dTx.textContent = dlg.pages[dlg.i].tx;
  if (dlg.opts && dlg.i === dlg.pages.length - 1) {
    if (!dCh.childElementCount) {
      dlg.opts.forEach((o, k) => {
        // Option als Text oder als { t, tone } mit Zeichen für den Antwortton
        const b = document.createElement('button');
        const tone = typeof o === 'object' && TONES[o.tone];
        if (tone) {
          const i = document.createElement('i');
          i.textContent = tone.sym;
          i.title = tone.name;
          b.append(i, ' ' + o.t);
          b.classList.add('tone-' + o.tone);
        } else b.textContent = typeof o === 'object' ? o.t : o;
        if (!tone && EXIT.test(b.textContent.trim())) b.classList.add('exit');
        b.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          e.preventDefault();
          // Frisch erschienene Antworten kurz sperren (#69): schnelles Weitertippen oder der
          // Daumen auf dem Steuerkreuz wählt sonst ungewollt (z. B. eine Zeit im Zeitstrudel).
          if (performance.now() < armedAt) return;
          answer(k);
        });
        dCh.appendChild(b);
      });
      dCh.classList.toggle('one', dlg.opts.length === 1);
      if (dlg.timer && settings.timed) {
        const bar = document.createElement('div');
        bar.className = 'timer';
        bar.append(document.createElement('i'));
        dCh.appendChild(bar);
        dlg.left = dlg.timer;
      }
      armedAt = performance.now() + ARM_MS;
      dCh.classList.remove('arm');
      void dCh.offsetWidth;
      dCh.classList.add('arm');
    }
  } else dMore.style.display = 'block';
}

export function dlgAdvance() {
  if (!dlg) return;
  const p = dlg.pages[dlg.i];
  if (dlg.n < p.tx.length) {
    dlg.n = p.tx.length;
    pageEnd();
    return;
  }
  if (dlg.opts && dlg.i === dlg.pages.length - 1) return;
  dlg.i++;
  if (dlg.i >= dlg.pages.length) {
    const d = dlg.done;
    closeDlg();
    d && d();
  } else showPage();
}

function closeDlg() {
  dlg = null;
  dEl.style.display = 'none';
  document.body.classList.remove('talk');
}

dEl.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  dlgAdvance();
});
