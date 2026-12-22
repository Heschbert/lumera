/**
 * Die Vitrine in der BEIZ (#119): Preise, die es nur hier gibt. Bezahlt wird mit Bierdeckeln (`S.marks`), die
 * man bei Muntis Quiz, Wettrauchen, Boxsack und Dance-Battle gewinnt. Gekauft: Flagge `bz_<id>`,
 * getragen: `bzon_<id>`. Reine Zier, keine Werte.
 */
import { sfx } from '../audio/audio.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { ask, say } from '../ui/dialog.js';

/** `w`: wer es trägt (lio, doggo) oder `track` für DJ Muntis Pult; `t`: Satz beim Kauf. */
export const PRIZES = [
  { id: 'neon', w: 'lio', n: 'Neonjacke', c: 4, t: '|Sie leuchtet. Auch da, wo sie nicht soll.' },
  {
    id: 'trikot',
    w: 'lio',
    n: 'Blau-weißes Trikot',
    c: 6,
    t: 'Dr. Munti|Das hab ich 94 getragen. Gewaschen hab ich es auch. Einmal.',
  },
  {
    id: 'gold',
    w: 'lio',
    n: 'Goldener Anzug',
    c: 10,
    t: 'Mark Travolta|DER ANZUG! Der gehört MIR! … Egal, dir steht er besser. NEIN! Doch.',
  },
  {
    id: 'shades',
    w: 'doggo',
    n: 'Doggos Sonnenbrille',
    c: 3,
    t: '|Doggo schaut dich an. Du siehst dich zweimal, und beide Male wirkst du uncool.',
  },
  {
    id: 'schal',
    w: 'doggo',
    n: 'Doggos Fanschal',
    c: 4,
    t: 'Dr. Munti|Der erste Hund mit Geschmack.',
  },
  {
    id: 'kette',
    w: 'doggo',
    n: 'Doggos Goldkette',
    c: 6,
    t: 'Don Gebo|Äjä. Jetzt schuldet er mir auch was. Steht ihm aber.',
  },
  {
    id: 'club3',
    w: 'track',
    n: 'Track „Sperrstunde“',
    c: 4,
    t: 'Dr. Munti|Den spiel ich sonst nur, wenn die Polizei schon da ist.',
  },
  {
    id: 'club4',
    w: 'track',
    n: 'Track „Dale, Mark“',
    c: 4,
    t: 'Mark Travolta|REGGAETOOOON! Ich hab beim Text geholfen! Er besteht aus DALE!',
  },
];
const TABS = [
  ['lio', 'Für mich'],
  ['doggo', 'Für Doggo'],
  ['track', 'Musik'],
];

const has = (id, S = game.S) => !!S.flags['bz_' + id];

/** Getragener Preis für `w` ('lio' | 'doggo'), oder ''. */
export const worn = (w, S = game.S) =>
  PRIZES.find((p) => p.w === w && S.flags['bzon_' + p.id])?.id || '';

/** Freigekaufte Tracks für das DJ-Pult. */
export const ownedTracks = (S = game.S) =>
  PRIZES.filter((p) => p.w === 'track' && has(p.id, S)).map((p) => p.id);

/** Bierdeckel gutschreiben. */
export function addMarks(n, S = game.S) {
  S.marks = Math.min(999, (S.marks || 0) + n);
}

/** Preis `id` anziehen oder ausziehen; je Träger nur einer. */
export function wear(id, S = game.S) {
  const p = PRIZES.find((x) => x.id === id);
  if (!p || p.w === 'track' || !has(id, S)) return false;
  const on = !S.flags['bzon_' + id];
  for (const x of PRIZES) if (x.w === p.w) delete S.flags['bzon_' + x.id];
  if (on) S.flags['bzon_' + id] = 1;
  return on;
}

/** @returns {string|null} Fehlertext oder null */
export function buyPrize(id, S = game.S) {
  const p = PRIZES.find((x) => x.id === id);
  if (!p || has(id, S)) return 'Das hast du schon.';
  if ((S.marks || 0) < p.c) return `Das kostet ${p.c} Bierdeckel. Du hast ${S.marks || 0}.`;
  S.marks -= p.c;
  S.flags['bz_' + id] = 1;
  if (p.w !== 'track') wear(id, S);
  return null;
}

/** Vitrine antippen: erst die Abteilung, dann das Stück. */
export function prizeShelf() {
  const S = game.S,
    tabs = TABS.filter(([w]) => w !== 'doggo' || S.comp.have.doggo);
  ask(
    'Vitrine',
    `Hinter dem Glas liegt, was man mit Funken nicht kaufen kann. Du hast ${S.marks || 0} Bierdeckel.`,
    [...tabs.map((t) => t[1]), 'Weiter'],
    (k) => tabs[k] && section(tabs[k][0]),
  );
}

function section(w) {
  const S = game.S,
    list = PRIZES.filter((p) => p.w === w);
  ask(
    'Vitrine',
    `${S.marks || 0} Bierdeckel.` + (w === 'track' ? ' Neue Tracks legt Dr. Munti auf.' : ''),
    [
      ...list.map((p) =>
        !has(p.id)
          ? `${p.n} – ${p.c}`
          : w === 'track'
            ? `${p.n} – gehört dir`
            : `${p.n} – ${S.flags['bzon_' + p.id] ? 'ablegen' : 'anlegen'}`,
      ),
      'Zurück',
    ],
    (k) => {
      const p = list[k];
      if (!p) return prizeShelf();
      if (has(p.id)) {
        if (w !== 'track') {
          wear(p.id);
          sfx.place();
          store();
        }
        return section(w);
      }
      const err = buyPrize(p.id);
      if (err) return say(['Rocco|' + err]);
      sfx.secret();
      store();
      say([p.t]);
    },
  );
}
