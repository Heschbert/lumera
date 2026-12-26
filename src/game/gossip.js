/**
 * Plaudern (#127): Wählt für eine Figur das nächste Thema. Neues kommt vor Altem, was gerade passiert ist
 * vor Zeitlosem; wiederholt wird erst, wenn alles gesagt ist (`S.talk` merkt sich das je Figur).
 * Texte: game/gossip-a.js und game/gossip-b.js, dazu die einfachen Zeilen (`LINES`) der Epochen.
 */
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { ask, say } from '../ui/dialog.js';
import { EARLY } from './gossip-a.js';
import { LATE } from './gossip-b.js';

export const GOSSIP = { ...EARLY, ...LATE };

/** Bedingung „a !b done:c“ erfüllt? In Lumera endet die Trauer um die Nacht mit dem Ende der Geschichte. */
export function holds(cond, S) {
  return (cond || '')
    .split(' ')
    .filter(Boolean)
    .every((c) => {
      const no = c[0] === '!',
        k = no ? c.slice(1) : c;
      const on = k.startsWith('done:') ? S.done[k.slice(5)] : S.flags[k];
      return no ? !on : !!on && !(k === 'c0_night' && S.flags.space_end);
    });
}

/** Alle Themen einer Figur: erst die Gespräche, dann die einfachen Zeilen. */
export const topics = (ep, id, lines = []) => [
  ...(GOSSIP[ep]?.[id] || []),
  ...lines.map((l) => (typeof l === 'string' ? { p: [l] } : l)),
];

/**
 * Nächstes Thema (Nummer) oder -1. `seen` ist eine Bitmaske.
 * @returns {{i:number, seen:number}}
 */
export function nextTopic(list, first, seen, S, rnd = Math.random) {
  const open = list.map((t, i) => i).filter((i) => holds(list[i].if, S));
  if (!open.length) return { i: -1, seen };
  // Beim ersten Mal stellt sich die Figur vor
  if (!seen && first < list.length && open.includes(first)) return { i: first, seen: 1 << first };
  let fresh = open.filter((i) => !(seen & (1 << i)));
  if (!fresh.length) {
    const last = seen >>> 26;
    fresh = open.length > 1 ? open.filter((i) => i !== last) : open;
    seen = 0;
  }
  const news = fresh.filter((i) => list[i].if && !list[i].if.startsWith('!'));
  const from = news.length ? news : fresh;
  const i = from[Math.floor(rnd() * from.length)];
  return { i, seen: ((seen | (1 << i)) & 0x3ffffff) | (i << 26) };
}

const epoch = () => (GOSSIP[game.world.id] ? game.world.id : 'over');

/** Hat die Figur gerade etwas zu erzählen? */
export function chatty(id, lines) {
  const S = game.S;
  return !S.flags.end_dark && topics(epoch(), id, lines).some((t) => holds(t.if, S));
}

/** Die Figur erzählt etwas; auf Fragen kann Lio antworten. Liefert false, wenn sie nichts zu sagen hat. */
export function gossip(id, lines = []) {
  const S = game.S,
    ep = epoch(),
    key = ep + '_' + id,
    own = GOSSIP[ep]?.[id]?.length || 0,
    list = topics(ep, id, lines);
  const { i, seen } = nextTopic(list, lines.length ? own : 99, S.talk[key] || 0, S);
  if (i < 0) return false;
  S.talk[key] = seen;
  store();
  tell(list[i]);
  return true;
}

/** Ein Thema vortragen, mit Rückfrage an Lio, falls es eine hat. */
function tell({ p, q }) {
  if (!q) return void say(p);
  const [who, tx] = p[p.length - 1].split('|');
  const question = () =>
    ask(
      who,
      tx,
      q.map((o) => o[0]),
      (k) => say(q[k].slice(1)),
    );
  if (p.length > 1) say(p.slice(0, -1), question);
  else question();
}

/**
 * Wer keine Plaudertasche ist (#137), erzählt jedes Thema genau einmal, sobald seine Bedingung gilt.
 * Liefert false, wenn nichts Neues ansteht (dann genügt eine Sprechblase, siehe `quip`).
 */
export function news(id) {
  const S = game.S,
    key = epoch() + '_' + id,
    seen = S.talk[key] || 0,
    list = GOSSIP[epoch()]?.[id] || [];
  const i = list.findIndex((t, k) => !(seen & (1 << k)) && holds(t.if, S));
  if (i < 0) return false;
  S.talk[key] = seen | (1 << i);
  store();
  tell(list[i]);
  return true;
}

const turns = {};
/** Für Figuren mit Hinweisen: erst der Hinweis, beim nächsten Ansprechen eine Plauderei, dann wieder der Hinweis. */
export function gossipTurn(id) {
  const key = epoch() + '_' + id;
  turns[key] = !turns[key];
  return !turns[key] && chatty(id) && gossip(id);
}
