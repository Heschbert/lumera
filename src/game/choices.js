/**
 * Entscheidungen und Tagebuch. Jede wichtige Wahl wird festgehalten, verschiebt
 * die Waage zwischen Licht und Schatten und bekommt später ihr „Was daraus wurde“.
 * Figuren merken sich, wie Lio mit ihnen gesprochen hat.
 *
 * Spielstand: S.story = {
 *   light, shadow,                       // Waage (je 0…99)
 *   ch: { id: option },                  // getroffene Wahl je Entscheidung
 *   mem: { npc: { tone: anzahl } },      // Erinnerung der Figuren an Lios Ton
 *   log: [{ id, ep, t, k, tone, out }]   // Tagebuch: Epoche, Text, Wahl, Ton, Folge
 * }
 */
import { game } from '../core/state.js';

/** Antworttöne mit Zeichen für die Auswahlknöpfe. */
export const TONES = {
  ehrlich: { sym: '◆', name: 'ehrlich' },
  mit: { sym: '♥', name: 'mitfühlend' },
  hart: { sym: '✖', name: 'hart' },
  still: { sym: '…', name: 'schweigend' },
};

export const MAX_LOG = 200;

/** Seiten aus Elias Morrs Tagebuch, eine pro Welt (Flagge `page_N`); Seite 8 liegt in Lumera. */
export const PAGES = [
  'Tag 1. Nova hat heute zum ersten Mal den Reaktor gesehen. Sie sagt, er sieht aus wie ein gefangener Stern. Ich habe ihr nicht gesagt, wie recht sie hat. – E. M.',
  'Tag 40. Nova schläft nicht mehr in ihrem Zimmer. Sie liegt unter dem Kontrollpult und sagt, sie will hören, wenn der Stern aufwacht. Ich lasse sie. – E. M.',
  'Tag 112. Der Rat will den Start verschieben. Ich habe die Messwerte geglättet. Nur ein bisschen. Nova hat am Starttag Geburtstag, und ich habe es ihr versprochen. – E. M.',
  'Tag 140. Nova fragt, warum ich nachts nicht schlafe. Ich sage, der Stern singt. Sie sagt, sie hört ihn auch. Das macht mir Angst. – E. M.',
  'Tag 151. Nova hat heute meinen Namen vergessen. Nur für eine Minute. Sie hat mich angesehen wie einen Fremden. Dann hat sie gelacht und gesagt, es war ein Witz. Es war keiner. – E. M.',
  'Tag 160. Ein Mann mit Sonnenbrille stand heute vor dem Labor. Er hat gesagt: „Sie werden es tun, Elias. Und ein Junge wird es wieder geradebiegen.“ Dann war er weg. Niemand sonst hat ihn gesehen. – E. M.',
  'Tag 199. Morgen ist der Start. Nova hat mir ein Bild gemalt: der Reaktor als Sonne, und wir zwei davor. Ich habe es über das Pult gehängt. Was soll schon schiefgehen. – E. M.',
  'Ohne Datum. In der Leere gibt es keine Tage. Heute stand ich auf Klippen über einem Dorf mit einem Leuchtturm. Ein Mädchen hat Muscheln gesammelt, so wie Nova früher Sterne. Ich habe ihr das Licht genommen. Ich weiß nicht mehr, warum. – E.',
];
const CAP = 99;

/** Die sechs Schattenträger vor Morrhan: gerettet (`saved`) oder zerschlagen (`dead`). */
const BEARERS = [
  ['kroh_saved', 'kroh_dead'],
  ['pyth_saved', 'pyth_dead'],
  ['varga_alive', 'varga_dead'],
  ['stahl_freed', 'stahl_dead'],
  ['edda_saved', 'edda_dead'],
  ['sven_saved', 'sven_dead'],
];

/** Wie viele Schattenträger hat Lio gerettet, wie viele Kerne zerschlagen? */
export function bearers(S = game.S) {
  const f = S.flags;
  return {
    saved: BEARERS.filter(([s]) => f[s]).length,
    broken: BEARERS.filter(([, d]) => f[d]).length,
  };
}

/** Hat Lio alle Seiten aus Elias' Tagebuch? */
export const allPages = (S = game.S) => PAGES.every((_, i) => S.flags['page_' + (i + 1)]);

/**
 * Welche Enden stehen offen? (Story-Bibel, „Die drei Enden“)
 * dunkel: fünf oder mehr Kerne zerschlagen und den Schatten vernichtet;
 * bestes: ganze Prophezeiung, alle Tagebuchseiten, Schatten nicht vernichtet, fünf gerettet;
 * normal: immer.
 */
export function endings(S = game.S) {
  const f = S.flags,
    b = bearers(S);
  return {
    dark: !f.no_dark_end && !!f.shade_dead && b.broken >= 5,
    best: !!f.an_proph && allPages(S) && !f.shade_dead && b.saved >= 5,
    normal: true,
  };
}

export const newStory = () => ({ light: 0, shadow: 0, ch: {}, mem: {}, log: [] });

/**
 * Trifft eine Entscheidung. Zweimal dieselbe Entscheidung zählt nur einmal.
 * @param {string} id eindeutiger Name der Entscheidung
 * @param {number} k gewählte Option
 * @param {{t:string, k:string, tone?:string, light?:number, shadow?:number, npc?:string}} o
 *   t: was geschah (Tagebuchzeile), k: was Lio gewählt hat
 * @returns {boolean} ob die Entscheidung neu war
 */
export function choose(id, k, o, S = game.S) {
  const st = S.story;
  if (id in st.ch) return false;
  st.ch[id] = k;
  st.light = Math.min(CAP, st.light + (o.light || 0));
  st.shadow = Math.min(CAP, st.shadow + (o.shadow || 0));
  if (o.npc && o.tone) remember(o.npc, o.tone, S);
  st.log.push({ id, ep: S.ep, t: o.t, k: o.k, tone: o.tone || '', out: '' });
  if (st.log.length > MAX_LOG) st.log.shift();
  return true;
}

/** Was hat Lio bei Entscheidung `id` gewählt? (undefined = noch nicht entschieden) */
export const chosen = (id, S = game.S) => S.story.ch[id];

/** Trägt nach, was aus einer Entscheidung geworden ist. */
export function consequence(id, text, S = game.S) {
  const e = S.story.log.find((x) => x.id === id);
  if (e) e.out = text;
}

/** Eine Figur merkt sich den Ton, in dem Lio mit ihr gesprochen hat. */
export function remember(npc, tone, S = game.S) {
  if (!TONES[tone]) return;
  const m = (S.story.mem[npc] ||= {});
  m[tone] = Math.min(CAP, (m[tone] || 0) + 1);
}

/** Welcher Ton überwiegt bei einer Figur? (leer, wenn sie Lio noch nicht kennt) */
export function moodOf(npc, S = game.S) {
  const m = S.story.mem[npc];
  if (!m) return '';
  let best = '',
    n = 0;
  for (const t in m) if (m[t] > n) ((best = t), (n = m[t]));
  return best;
}

/** Zustand der Waage: Licht und Schatten, Neigung von -1 (Schatten) bis 1 (Licht). */
export function balance(S = game.S) {
  const { light, shadow } = S.story;
  const sum = light + shadow;
  const tilt = sum ? (light - shadow) / sum : 0;
  const lean = Math.abs(tilt) < 0.2 || sum < 2 ? 'gleich' : tilt > 0 ? 'licht' : 'schatten';
  return { light, shadow, tilt, lean };
}

/** Licht: mehr Leben (+1 % je Punkt, höchstens 15 %). */
export const lightLife = (S = game.S) => Math.min(0.15, (S.story?.light || 0) * 0.01);
/** Licht: Händler geben Nachlass (+2 % je Punkt, höchstens 20 %). */
export const lightRebate = (S = game.S) => Math.min(0.2, (S.story?.light || 0) * 0.02);
/** Schatten: mehr Schaden (+2 % je Punkt, höchstens 30 %). */
export const shadowDmg = (S = game.S) => Math.min(0.3, (S.story?.shadow || 0) * 0.02);

/** Preis nach Lichtnachlass (mindestens 1 Funke, wenn der Grundpreis über 0 liegt). */
export function price(c, S = game.S) {
  if (c <= 0) return c;
  return Math.max(1, Math.round(c * (1 - lightRebate(S))));
}

const int = (v, lo, hi, d) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d);
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const KEY = /^[a-z0-9_]{1,40}$/;

/** Bereinigt S.story aus einem geladenen Spielstand. */
export function sanitizeStory(x) {
  const out = newStory();
  if (!isObj(x)) return out;
  out.light = int(x.light, 0, CAP, 0);
  out.shadow = int(x.shadow, 0, CAP, 0);
  if (isObj(x.ch))
    for (const [id, k] of Object.entries(x.ch))
      if (KEY.test(id) && Number.isInteger(k) && k >= 0 && k < 10) out.ch[id] = k;
  if (isObj(x.mem))
    for (const [npc, m] of Object.entries(x.mem)) {
      if (!KEY.test(npc) || !isObj(m)) continue;
      const t = {};
      for (const tone in TONES) if (m[tone]) t[tone] = int(m[tone], 0, CAP, 0);
      out.mem[npc] = t;
    }
  if (Array.isArray(x.log))
    for (const e of x.log.slice(-MAX_LOG)) {
      if (!isObj(e) || !KEY.test(e.id) || !(e.id in out.ch)) continue;
      out.log.push({
        id: e.id,
        ep: KEY.test(e.ep) ? e.ep : 'over',
        t: str(e.t, 300),
        k: str(e.k, 120),
        tone: TONES[e.tone] ? e.tone : '',
        out: str(e.out, 300),
      });
    }
  return out;
}
