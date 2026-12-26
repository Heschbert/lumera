/** Menüseite „Tagebuch“ (#66): Entscheidungen je Zeit, fremde Seiten, Miras Erinnerungen, die Waage. */
import { game } from '../core/state.js';
import { PAGES, TONES, balance, lightLife, lightRebate, shadowDmg } from '../game/choices.js';
import { MEMORIES, isLost } from '../game/memory.js';
import { EPOCHS } from '../world/epochs.js';
import { el } from './dom.js';
import { note, split, stat, text, title } from './menu-kit.js';

const LEAN_TEXT = {
  gleich: 'Die Waage steht ruhig. Noch hat dich nichts in eine Richtung gezogen.',
  licht: 'Die Waage neigt sich zum Licht. Menschen vertrauen dir schneller.',
  schatten: 'Die Waage neigt sich zum Schatten. Man macht dir Platz – aus Angst.',
};

/** Waage zwischen Licht und Schatten. */
function scaleBody() {
  const b = balance();
  const knob = el('i', { class: 'knob' });
  // Links Licht, rechts Schatten; erst ab 10 Punkten Ausschlag bis an den Rand
  const swing = (b.light - b.shadow) / Math.max(10, b.light + b.shadow);
  knob.style.left = `${Math.round(50 - swing * 46)}%`;
  return [
    title('Licht und Schatten'),
    el('div', { class: 'beam' }, knob),
    el(
      'div',
      { class: 'ends' },
      el('span', {}, `☀ Licht ${b.light}`),
      el('span', {}, `Schatten ${b.shadow} ☾`),
    ),
    text(LEAN_TEXT[b.lean]),
    b.light ? stat('Leben', `+${Math.round(lightLife() * 100)} %`) : null,
    b.light ? stat('Nachlass in Läden', `${Math.round(lightRebate() * 100)} %`) : null,
    b.shadow ? stat('Schaden', `+${Math.round(shadowDmg() * 100)} %`) : null,
  ];
}

/** Eine Entscheidung: Antwort und Ausgang; die Frage dazu klappt auf. */
const entry = (e) =>
  el(
    'details',
    { class: 'dentry' + (e.tone ? ' tone-' + e.tone : '') },
    el(
      'summary',
      {},
      el('b', {}, (TONES[e.tone] ? TONES[e.tone].sym + ' ' : '') + e.k),
      el('span', {}, e.out || 'Was daraus wird, ist noch offen.'),
    ),
    note(e.t),
  );

/** Was Mira noch weiß (Story S1): sechs Erinnerungen; verlorene verblassen, Muscheln halten fest. */
function miraBody() {
  const S = game.S;
  return [
    title('Was Mira noch weiß'),
    ...MEMORIES.map((m) =>
      isLost(m, S)
        ? stat('…', 'fort – ihre Muschel holt es zurück')
        : stat(m.name, S.opened[m.shell] ? 'von einer Muschel gehalten' : ''),
    ),
    S.flags.mem_known
      ? note(
          'Wer gerettet wird, kostet sie eine Erinnerung. Eine Muschel aus derselben Zeit hält sie fest.',
        )
      : null,
  ];
}

/** Elias’ Seiten (#109): Ohne alle lässt sich Morrhan am Ende nicht überzeugen. */
function pagesBody(have) {
  return [
    title('Fremde Seiten', `${have.length} von ${PAGES.length}`),
    have.length < PAGES.length
      ? note(
          'In jeder Zeit liegt eine Seite.' +
            (game.S.flags.page_8 ? '' : ' Auch zu Hause: Frag Mira.'),
        )
      : null,
    ...have.map((i) =>
      el(
        'details',
        { class: 'dentry' },
        el('summary', {}, `Seite ${i + 1}: „${PAGES[i].split(' ').slice(0, 7).join(' ')} …“`),
        text('„' + PAGES[i] + '“'),
      ),
    ),
  ];
}

export function diaryPage() {
  const S = game.S,
    groups = [];
  for (const e of S.story.log) {
    let g = groups.find((x) => x.ep === e.ep);
    if (!g) groups.push((g = { ep: e.ep, list: [] }));
    g.list.push(e);
  }
  const have = PAGES.map((_, i) => i).filter((i) => S.flags['page_' + (i + 1)]);
  return [
    split('diary', [
      ...groups.reverse().map((g) => ({
        id: 'ep_' + g.ep,
        group: 'Entscheidungen',
        name: EPOCHS[g.ep]?.name || 'Unterwegs',
        note: String(g.list.length),
        body: () => [title(EPOCHS[g.ep]?.name || 'Unterwegs'), ...g.list.map(entry)],
      })),
      !groups.length && {
        id: 'none',
        group: 'Entscheidungen',
        name: 'Noch keine',
        body: () => [
          title('Entscheidungen'),
          text('Musst du wählen, steht es danach hier – und später auch, was daraus wurde.'),
        ],
      },
      { id: 'scale', group: 'Mehr', name: 'Licht und Schatten', body: scaleBody },
      have.length && {
        id: 'pages',
        group: 'Mehr',
        name: 'Fremde Seiten',
        note: `${have.length} / ${PAGES.length}`,
        body: () => pagesBody(have),
      },
      S.flags.c0_night && { id: 'mira', group: 'Mehr', name: 'Mira', body: miraBody },
    ]),
  ];
}
