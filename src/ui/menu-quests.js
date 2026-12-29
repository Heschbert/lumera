/** Menüseite „Aufgaben“: die Geschichte, offene Nebenaufgaben und der Sammelstand. */
import { saveSettings, settings } from '../core/settings.js';
import { game } from '../core/state.js';
import { digsFound } from '../game/dig.js';
import {
  CHAPTERS,
  QUESTS,
  firesLit,
  mainProgress,
  premise,
  questStatus,
  storyShare,
} from '../game/quests.js';
import { PLACE, fmtTime } from '../render/hud.js';
import { ECAVES } from '../world/epochcaves.js';
import { el } from './dom.js';
import { focusOnGoal, goalSpot } from './mapview.js';
import { bar, button, buttons, note, refresh, split, stat, text, title } from './menu-kit.js';

const isSide = (q) => !q.main && !q.ep;

/** Zähler für den Sammelstand: [geschafft, gesamt]. */
function tallies() {
  const S = game.S,
    o = game.over;
  const count = (arr, f) => [arr.filter(f).length, arr.length];
  const side = questStatus(S).filter(isSide);
  const caves = o.ent.filter((e) => e.cave);
  const visited = (id) => Object.keys(S.visited).some((k) => k.startsWith(id + ':'));
  return {
    Dungeons: count(Object.keys(PLACE), (d) => S.done[d]),
    Nebenaufgaben: [side.filter((q) => q.finished).length, QUESTS.filter(isSide).length],
    'Leuchtfeuer hier': count(o.beacons || [], (b) => S.beacons[b.id]),
    'Truhen hier': count(o.chests || [], (c) => S.opened[c.id]),
    // Höhlen in Lumera und je eine in den Epochen (#91)
    Höhlen: [
      caves.filter((c) => visited(c.d)).length +
        Object.keys(ECAVES).filter((ep) => visited('k_' + ep)).length,
      caves.length + Object.keys(ECAVES).length,
    ],
    // Katze, Buschgeist, Sternschnuppe und Doggos ausgegrabene Schätze (#92)
    Geheimnisse: [
      [S.pets > 0, S.flags.bushspirit, S.flags.wish].filter(Boolean).length + digsFound(S),
      3 + 26,
    ],
  };
}

/** @param {(tab:string)=>void} show */
function storyBody(mp, show) {
  if (!mp.cur)
    return [
      title('Geschafft'),
      text('Lumera leuchtet wieder. Du kannst weiter frei erkunden und alles sammeln.'),
    ];
  const steps = mp.steps.filter((s) => s.done || s === mp.cur);
  return [
    title('Worum es geht', game.S.flags.c0_night ? `Feuer ${firesLit()} von 7` : ''),
    text(premise()),
    title(CHAPTERS[mp.ch], `Kapitel ${mp.ch} von ${CHAPTERS.length - 1}`),
    text(mp.cur.text, 'big'),
    buttons(
      goalSpot()
        ? button('Auf der Karte zeigen', () => {
            game.pin = null;
            focusOnGoal();
            show('map');
          })
        : null,
      button(
        settings.arrow ? 'Zielpfeil aus' : 'Zielpfeil an',
        () => {
          settings.arrow = !settings.arrow;
          saveSettings();
          refresh();
        },
        'sec',
      ),
    ),
    steps.length > 1
      ? el(
          'ul',
          { class: 'steps' },
          ...steps.filter((s) => s.done).map((s) => el('li', {}, s.short)),
        )
      : null,
  ];
}

function sideBody(q, show) {
  const st = q.steps[q.current],
    on = game.pin === q.id;
  return [
    title(q.title, q.from ? `von: ${q.from}` : ''),
    text(st.text, 'big'),
    q.why ? text('Warum? ' + q.why) : null,
    st.at
      ? buttons(
          button('Auf der Karte zeigen', () => {
            game.pin = q.id;
            focusOnGoal();
            show('map');
          }),
          button(
            on ? 'Pfeil zur Geschichte' : 'Pfeil hierher',
            () => {
              game.pin = on ? null : q.id;
              refresh();
            },
            'sec',
          ),
        )
      : note('Kein Pfeil: Den Weg musst du selbst finden.'),
  ];
}

export function questsPage(show) {
  const S = game.S,
    mp = mainProgress(S),
    side = questStatus(S).filter(isSide),
    done = side.filter((q) => q.finished);
  return [
    split('quests', [
      {
        id: 'story',
        group: 'Geschichte',
        name: mp.cur ? CHAPTERS[mp.ch] : 'Geschafft',
        note: mp.cur ? `Kapitel ${mp.ch}` : '',
        body: () => storyBody(mp, show),
      },
      ...side
        .filter((q) => !q.finished)
        .map((q) => ({
          id: q.id,
          group: 'Nebenaufgaben',
          name: q.title,
          note: game.pin === q.id ? '➤' : '',
          body: () => sideBody(q, show),
        })),
      {
        id: 'tally',
        group: 'Fortschritt',
        name: 'Sammelstand',
        note: Math.round(storyShare(S) * 100) + ' %',
        body: () => [
          title('Sammelstand', `Spielzeit ${fmtTime(S.time)}`),
          bar(storyShare(S)),
          el(
            'div',
            { class: 'stats2' },
            ...Object.entries(tallies()).map(([k, [a, b]]) => stat(k, `${a} / ${b}`)),
          ),
        ],
      },
      {
        id: 'chapters',
        group: 'Fortschritt',
        name: 'Kapitel',
        note: `${Math.min(mp.ch, CHAPTERS.length)} / ${CHAPTERS.length}`,
        body: () => [
          title('Kapitel'),
          ...CHAPTERS.map((n, i) =>
            stat(i <= mp.ch ? n : '???', i < mp.ch ? '✓' : i === mp.ch ? 'jetzt' : ''),
          ),
          done.length ? title('Erledigte Nebenaufgaben') : null,
          ...done.map((q) => stat(q.title, '✓')),
        ],
      },
    ]),
  ];
}
