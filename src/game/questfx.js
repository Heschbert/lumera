/**
 * Sichtbarer Abschluss von Aufgaben (#50): beobachtet den Aufgabenstand und
 * zeigt ein Band „Aufgabe erfüllt“ bzw. „Ziel erreicht“, sobald sich etwas
 * schließt. Wartet, bis kein Dialog mehr offen ist, damit man es auch sieht.
 */
import { sfx } from '../audio/audio.js';
import { game } from '../core/state.js';
import { introOn, moment } from '../render/fx.js';
import { solemn } from './solemn.js';
import { CHAPTERS, mainProgress, questStatus } from './quests.js';

export const SHOW = 3.4,
  SHOW_SIDE = 2.4;
let seenS = null,
  snap = null,
  mainKey = '',
  tick = 0;
const queue = [];

function snapshot(S) {
  const m = {};
  for (const q of questStatus(S)) m[q.id] = { f: q.finished, t: q.title, main: q.main, ep: q.ep };
  return m;
}

const stepKey = (mp) => mp.ch + ':' + mp.done;

/** Pro Bild aufrufen; prüft zweimal je Sekunde. */
export function questWatch(dt) {
  const S = game.S;
  if (!S || game.state !== 'play' || game.tut || game.arms) return;
  // Kein Band in schweren Szenen und nach Aldrens Tod erst, wenn Ula Lio aufgehoben hat
  if (seenS === S && (solemn() || (S.ep === 'stone' && S.flags.c0_night && !S.flags.st_ula)))
    return;
  if (seenS !== S) {
    // neuer oder geladener Spielstand: nur den Stand merken, nichts melden
    seenS = S;
    snap = snapshot(S);
    mainKey = stepKey(mainProgress(S));
    queue.length = 0;
    game.questCard = null;
  }
  tick -= dt;
  if (tick <= 0) {
    tick = 0.5;
    const now = snapshot(S);
    let chapterDone = false;
    for (const [id, q] of Object.entries(now)) {
      const before = snap[id];
      // Neue Nebenaufgabe: kurz sagen, dass es jetzt etwas zu tun gibt (#130)
      if (!before && !q.f && !q.main && !q.ep)
        queue.push({ kind: 'side', head: 'Neue Nebenaufgabe', t: q.t, big: false });
      if (!q.f || !before || before.f) continue;
      // Art der Meldung (#61): Nebenaufgabe dezent, Kapitel groß
      const chapter = !!(q.ep || q.main);
      if (chapter) chapterDone = true;
      queue.push({
        kind: chapter ? 'chapter' : 'side',
        head: chapter ? 'Hauptgeschichte · Kapitel abgeschlossen' : 'Nebenaufgabe erfüllt',
        t: q.t,
        big: chapter,
      });
    }
    snap = now;
    const mp = mainProgress(S);
    // letztes Kapitel geschafft: die ganze Geschichte ist abgeschlossen
    if (chapterDone && mp.ch >= CHAPTERS.length) {
      const last = queue.filter((n) => n.kind === 'chapter').pop();
      if (last) Object.assign(last, { kind: 'game', head: 'Geschichte abgeschlossen' });
    }
    const key = stepKey(mp);
    if (key !== mainKey) {
      const [ch, done] = mainKey.split(':').map(Number);
      // ein Hauptschritt mehr im selben Kapitel (Kapitelende meldet schon die Aufgabe)
      if (!chapterDone && mp.ch === ch && mp.done > done) {
        const last = mp.steps[mp.done - 1];
        queue.push({
          kind: 'step',
          head: 'Hauptgeschichte · Ziel erreicht',
          t: last ? last.short : CHAPTERS[mp.ch] || '',
          big: false,
        });
      }
      mainKey = key;
    }
  }
  const c = game.questCard;
  if (c) {
    c.life -= dt;
    if (c.life <= 0) game.questCard = null;
  } else if (queue.length && !game.dlg && !introOn()) {
    const n = queue.shift();
    game.questCard = {
      ...n,
      life: n.kind === 'side' ? SHOW_SIDE : SHOW,
      show: n.kind === 'side' ? SHOW_SIDE : SHOW,
    };
    if (n.big) {
      sfx.quest();
      moment('light');
      moment('level');
    } else sfx.step();
  }
}
