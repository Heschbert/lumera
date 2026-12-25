/**
 * Händler (#105): Nach einem Kauf bleibt das Angebot offen („Noch etwas?“) statt das Gespräch zu
 * beenden; wer schon genug trägt, zahlt nichts. Waren: `{ t, c, fn, full }` (Text, Preis vor Nachlass,
 * Wirkung, „schon voll?“). Andere Einträge `{ t, act }` beenden den Laden und tun etwas anderes.
 */
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { floatTxt } from '../entities/combat.js';
import { ask, say } from '../ui/dialog.js';
import { price } from './choices.js';
import { chatty, gossip } from './gossip.js';

/** Eintrag „Plaudern“ für die Händler mit Festpreisen; fehlt, wenn die Figur nichts zu erzählen hat. */
export const small = (id) => chatty(id) && { t: 'Plaudern', act: () => gossip(id) };

/**
 * @param {string} who Name des Händlers
 * @param {string} hello Begrüßung beim ersten Öffnen
 * @param {Array<{t:string,c?:number,fn?:()=>void,full?:()=>boolean,got?:string,act?:()=>void}>} items
 * @param {{poor:string, full?:string}} lines Antworten bei zu wenig Funken bzw. vollem Vorrat
 */
export function shop(who, hello, items, lines, again = false) {
  const S = game.S;
  const reopen = () => shop(who, hello, items, lines, true);
  ask(
    who,
    again ? `Noch etwas? Du hast ${S.sparks} Funken.` : hello,
    items.map((i) => (i.c != null ? `${i.t} – ${price(i.c)}` : i.t)),
    (k) => {
      const i = items[k];
      if (i.act) return i.act();
      if (i.full && i.full())
        return say([`${who}|${lines.full || 'Mehr kannst du gerade nicht tragen.'}`], reopen);
      if (S.sparks < price(i.c)) return say([`${who}|${lines.poor}`], reopen);
      S.sparks -= price(i.c);
      i.fn();
      sfx.pick();
      store();
      if (game.P) floatTxt(game.P.x, game.P.y - 18, i.got || i.t, '#ffe9a8');
      reopen();
    },
  );
}
