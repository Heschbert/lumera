/**
 * Umgebungssprüche (#85): Bewohner in der Nähe sagen ab und zu etwas, als Sprechblase, ohne dass
 * das Spiel anhält. Je Epoche ein paar Sätze, die die Welt lebendig machen und Hinweise streuen.
 * Figuren der Geschichte (mit eigenem Gespräch, siehe `QUIET_IDS`) und Wegkreuzungen bleiben still.
 */
import { sfx } from '../audio/audio.js';
import { game } from '../core/state.js';
import { bark } from '../render/barks.js';
import { PAIRS, SOLO } from './chatter.js';
import { dlg } from '../ui/dialog.js';
import { npcShown } from '../world/epochs.js';

export const AMBIENT = {
  over: [
    'Hast du die grauen Flecken im Meer gesehen?',
    'Hadra schmiedet heute wieder bis in die Nacht.',
    'Mein Huhn legt seit Tagen keine Eier. Seltsam.',
    'Der Leuchtturm brennt. Dann ist alles gut.',
  ],
  overGrey: [
    'Wie hieß noch … mein Nachbar?',
    'Seit jener Nacht ist alles so blass.',
    'Ysolde hält das Licht. Gut so.',
    'Es kommt Farbe zurück. Ein bisschen.',
  ],
  stone: [
    'Seit Morrhan hier war, haben alle Angst.',
    'Pass im Osten auf die großen Katzen auf!',
    'Kroh redet mit keinem mehr, seit sein Sohn tot ist.',
    'Wenn du verletzt bist, geh zu Ula.',
  ],
  anti: [
    'Das Orakel spricht nur noch vom Untergang.',
    'Fünf Drachmen auf die Gladiatorin!',
    'Im Archiv riecht es nach Staub und Geheimnissen.',
    'Der Tempelberg grollt seit Tagen.',
  ],
  sea: [
    'Keiner fährt mehr raus. Der Nebel verschluckt jedes Schiff.',
    'Marens Koch kann Karten lesen. Sagt er.',
    'Mein Bruder ist auf Vargas Schiff. Es kam nie zurück.',
    'Bei den Wracks spukt es.',
  ],
  steam: [
    'Wieder einer in der Fabrik verschwunden.',
    'Der Baron zahlt gut. Aber keiner kommt zurück.',
    'Pass auf die Wachen auf, Junge.',
    'Hier wird man nie sauber. Überall Ruß.',
  ],
  elec: [
    'Nie wieder dunkel! Ist das nicht wunderbar?',
    'Ich hab vergessen, wie meine Straße heißt.',
    'Unter den Lampen werde ich so vergesslich.',
    'Die Funkerin Ida hört Stimmen im Radio.',
  ],
  city: [
    'Hast du das Video gesehen?',
    'Die Straße da drüben ist ganz grau. War sie das immer?',
    'Akku leer. Schon wieder.',
    'Die Drohnen sind heute überall.',
  ],
  space: [
    'Morgen startet der Reaktor. Endlich.',
    'Nova hat wieder vom Jungen mit dem Licht geträumt.',
    'Die Erde sieht von hier so klein aus.',
    'Sauerstoff: 98 Prozent. Alles gut.',
  ],
};

/**
 * Nach dem Kapitelende (Review-Vorschlag 15) wissen die Leute, was geschehen ist. Ein Eintrag ist ein Satz oder
 * [Flagge, Satz]: Der zweite fällt nur, wenn die Flagge gesetzt ist.
 */
const AFTER = {
  stone: [
    'Das Feuer ist wieder da! Danke, Lio!',
    ['kroh_saved', 'Kroh passt jetzt auf das Feuer auf.'],
    ['kroh_dead', 'Krohs Speer steht noch am Fels. Er fehlt uns.'],
    'Li malt dich gerade an die Wand. Mit großer Nase.',
    'In der Höhle ist es wieder sicher.',
  ],
  anti: [
    'Die Flamme auf dem Berg ist wieder golden. Hast du gesehen?',
    ['pyth_saved', 'Pythera ist fort. Sie hat zum ersten Mal gelächelt.'],
    ['pyth_dead', 'Wir haben ein neues Orakel. Es rät meistens.'],
    ['ally_talia', 'Talia ist frei! Die Arena ist seitdem langweilig.'],
    'Der Rat streitet wieder über Oliven. Endlich.',
  ],
  sea: [
    'Der Nebel bleibt. Aber wir fahren wieder.',
    'Bei den Wracks singt jemand. Es klingt nicht mehr böse.',
    ['sea_s_tjark', 'Der kleine Tjark isst für drei. Grumo weint vor Glück.'],
    ['varga_alive', 'Die Admiralin steht jeden Morgen am Steg. Mit ihrem Sohn.'],
    ['varga_dead', 'Auf dem Kai liegt ein Admiralshut. Keiner räumt ihn weg.'],
    ['sea_lost', 'Ohne die Sturmlaterne zählen wir die Schiffe jetzt einzeln.'],
  ],
  steam: [
    'Hörst du das? Nichts. Die Fabrik steht still.',
    ['stahl_freed', 'Mein Bruder ist zurück. Er hatte Blech auf den Schultern.'],
    ['stahl_dead', 'Der Baron ist tot. Und die Automaten gehen noch immer zur Schicht.'],
    'Gestern habe ich die Sonne gesehen. Kurz.',
    'Die Bahn fährt wieder. Mit Verspätung, aber sie fährt.',
  ],
  elec: [
    'Mir ist der Name meiner Straße wieder eingefallen!',
    ['edda_saved', 'Frau Volt baut jetzt Lampen, die nichts fressen. Nur Strom.'],
    ['edda_dead', 'Es ist oft dunkel. Aber wir wissen wieder, wer wir sind.'],
    'Kerzen haben auch etwas für sich.',
    ['el_bro', 'Der alte Theo hat eine Schwester! Wer hätte das gedacht.'],
  ],
  city: [
    'Die graue Straße hat wieder Farbe. Ich hab gar nicht gemerkt, dass sie weg war.',
    ['sven_saved', 'Dieser Sven hat sich im Fernsehen entschuldigt. Live.'],
    ['sven_dead', 'Der Sender zeigt nur noch Testbild. Ist fast besser.'],
    'Der Mann mit der Sonnenbrille fehlt. Er hatte immer einen Spruch.',
    'Handy aus. Himmel an. Verrückt.',
  ],
  space: [
    'Der Reaktor läuft ruhig. Niemand schläft mehr schlecht.',
    ['end_best', 'Nova hat heute den Knopf gedrückt. Ihr Vater stand daneben.'],
    ['mira_gone', 'Im Atrium liegen sieben Mondsteine. Nova sagt, die sind für ihre Schwester.'],
    'Die Erde sieht von hier so nah aus.',
    'Sauerstoff: 98 Prozent. Alles gut. Wirklich.',
  ],
};
const DONE = {
  stone: 'st_end',
  anti: 'ant_end',
  sea: 'sea_end',
  steam: 'steam_end',
  elec: 'elec_end',
  city: 'city_end',
  space: 'space_end',
};
/** Lumera nach dem Finale: im besten Ende, im normalen und im dunklen. */
const HOME = {
  best: [
    'Alle Farben sind wieder da. Sogar das hässliche Grün von Branns Zaun.',
    'Am Strand sitzt jemand und summt. Ein schönes Lied.',
    'Ich habe gut geschlafen. Zum ersten Mal seit … ach, egal.',
    'Der Leuchtturm brennt, als wäre nie etwas gewesen.',
  ],
  good: [
    'Die Farben kommen zurück. Straße um Straße.',
    'Ysolde stellt jeden Abend zwei Tassen hin. Eine bleibt voll.',
    'Du siehst müde aus, Lio. Setz dich doch.',
    'Der Nebel überm Meer ist heute dünner.',
  ],
  dark: ['Kenne ich dich?', 'Geh weiter, Fremder.', 'Seit du da bist, ist mir kalt.', '…'],
};

/** Welche Sprüche fallen in dieser Welt gerade? */
export function ambientLines(id, S) {
  const f = S.flags;
  if (id === 'over') {
    if (f.space_end) return HOME[f.end_dark ? 'dark' : f.end_best ? 'best' : 'good'];
    return f.c0_night ? AMBIENT.overGrey : AMBIENT.over;
  }
  if (!f[DONE[id]]) return AMBIENT[id];
  return AFTER[id].filter((l) => typeof l === 'string' || f[l[0]]).map((l) => (l.pop ? l[1] : l));
}

/** Figuren mit eigener Rolle in der Geschichte: sprechen nicht nebenbei. */
const QUIET = /^(x_|aldren|mira|mirag|mirah|hood|nova|morrhan|ysolde|brick|cat|bushspirit)/;
/** Abstand in Kacheln und Pause zwischen zwei Sprüchen. */
const RANGE = 8,
  GAP = [11, 19];

/** Gilt ein Eintrag gerade? Liefert den Satz oder null (Bedingungen siehe chatter.js). */
function valid(l, f) {
  if (typeof l === 'string') return l;
  const [k, tx] = l;
  return (k[0] === '!' ? !f[k.slice(1)] : f[k]) ? tx : null;
}

/** Eigene Sprüche einer Figur; nach dem Ende von Lumeras Geschichte zählt nur noch die Lage. */
export function soloLines(id, who, S) {
  const mine = (SOLO[id]?.[who] || []).map((l) => valid(l, S.flags)).filter(Boolean);
  return id === 'over' && S.flags.end_dark ? [] : mine;
}

let wait = 5;
/** Zuletzt Gesagtes (bis zu 40 Sätze): Nichts wiederholt sich, solange es noch Neues gibt. */
const said = [];
/** Laufender Wortwechsel: noch offene Zeilen [Figur, Satz]. */
let talk = [];

function fresh(list) {
  const open = list.filter((l) => !said.includes(l));
  const all = open.length ? open : list;
  const l = all[Math.floor(Math.random() * all.length)];
  said.push(l);
  if (said.length > 40) said.shift();
  return l;
}

const secs = (tx) => Math.min(4.6, 1.8 + tx.length * 0.045);

/** Zwei Nachbarn in der Nähe, die etwas miteinander zu bereden haben? Startet den Wortwechsel. */
function chat(id, near) {
  const by = (who) => near.find((n) => n.id === who);
  const list = (PAIRS[id] || []).filter((p) => {
    const a = by(p[0]),
      b = by(p[2]);
    return a && b && Math.hypot(a.x - b.x, a.y - b.y) < 11 && !said.includes(p);
  });
  if (!list.length) return false;
  const p = fresh(list);
  for (let i = 0; i < p.length; i += 2) talk.push([by(p[i]), p[i + 1]]);
  return true;
}

/** Angesprochen, aber nichts zu besprechen (#137): ein kurzer Satz als Blase, das Spiel läuft weiter. */
export function quip(n) {
  const lines = soloLines(game.world.id, n.id, game.S);
  if (!lines.length) return false;
  const tx = fresh(lines);
  sfx.talk();
  bark(n, tx, secs(tx));
  talk = [];
  wait = GAP[0];
  return true;
}

/** Jedes Bild: ab und zu sagt jemand in der Nähe etwas. */
export function ambientTick(dt) {
  const w = game.world,
    S = game.S;
  if (!w || !w.ow || !S || game.state !== 'play' || dlg || game.night || game.arena || game.shade)
    return void (talk = []);
  wait -= dt;
  if (wait > 0) return;
  if (talk.length) {
    const [n, tx] = talk.shift();
    if (!w.npcs.includes(n)) return void (talk = []);
    bark(n, tx, secs(tx) + 0.5);
    wait = talk.length ? secs(tx) - 0.4 : GAP[1];
    return;
  }
  wait = GAP[0] + Math.random() * (GAP[1] - GAP[0]);
  const lines = ambientLines(w.id, S);
  if (!lines) return;
  const P = game.P;
  const near = (w.npcs || []).filter(
    (n) =>
      !QUIET.test(n.id) &&
      !n.comp &&
      !n.hidden &&
      npcShown(n, S) &&
      Math.hypot(n.x * 16 - P.x, n.y * 16 - P.y) < RANGE * 16,
  );
  if (!near.length) return;
  if (Math.random() < 0.45 && !(w.id === 'over' && S.flags.end_dark) && chat(w.id, near))
    return void (wait = 0);
  const n = near[Math.floor(Math.random() * near.length)],
    mine = soloLines(w.id, n.id, S);
  // meist spricht die Figur für sich, sonst über die Lage der Stadt
  const tx = fresh(mine.length && Math.random() < 0.72 ? mine : lines);
  bark(n, tx, secs(tx));
}
