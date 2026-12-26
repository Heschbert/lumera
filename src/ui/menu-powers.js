/** Menüseite „Kräfte“: Fähigkeiten der Lichtkugel und die Segen der befreiten Flammen (#100, #118). */
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { takeBlessing, waitingBlessings } from '../game/blessing.js';
import { BLESSINGS, blessReady, knownSkills, rank, skillCost } from '../game/progress.js';
import { el } from './dom.js';
import { button, buttons, chosen, note, refresh, split, text, title } from './menu-kit.js';

const has = (b) => game.S.bless[b.at] !== undefined;

function flameBody(b) {
  if (has(b)) {
    const k = game.S.bless[b.at],
      o = b.opts[k];
    return [title(o.n, b.flame), text(o.d), note(`Nicht gewählt: ${b.opts[1 - k].n}`)];
  }
  if (!waitingBlessings().includes(b))
    return [title(b.flame), text('Dieser Segen wartet in der BEIZ, an Bricks Platz an der Tür.')];
  return [
    title(b.flame, 'Wähle einen Segen. Er bleibt.'),
    ...b.opts.map((o, k) =>
      el(
        'button',
        {
          class: 'takebless',
          onclick: () => {
            if (takeBlessing(b.at, k)) refresh();
          },
        },
        el('b', {}, o.n),
        el('span', {}, o.d),
      ),
    ),
  ];
}

/** @param {boolean} fresh gerade geöffnet (nicht nur neu gezeichnet) */
export function powersPage(fresh) {
  const S = game.S;
  const freed = BLESSINGS.filter((b) => blessReady(b.at));
  const waiting = waitingBlessings();
  const skills = knownSkills();
  // Wartet ein Segen, liegt er gleich offen da
  if (fresh && waiting.length) chosen.powers = waiting[0].at;
  if (!freed.length && !skills.length)
    return [
      el(
        'div',
        { class: 'detail alone' },
        title('Noch keine Kräfte'),
        text('Jedes Feuer, das du befreist, schenkt dir einen von zwei Segen. Du wählst ihn hier.'),
      ),
    ];
  return [
    split('powers', [
      ...skills.map((k) => ({
        id: 'skill_' + k.id,
        group: 'Lichtkugel (Taste unten rechts)',
        name: k.name,
        note: S.skill === k.id ? 'aktiv' : '',
        body: () => [
          title(k.name, `kostet ${skillCost(k.id)} Licht`),
          text(k.desc(rank(k.id))),
          buttons(
            S.skill === k.id
              ? note('Liegt auf der Lichtkugel.')
              : button('Auf die Lichtkugel legen', () => {
                  S.skill = k.id;
                  store();
                  refresh();
                }),
          ),
        ],
      })),
      ...freed.map((b) => ({
        id: b.at,
        group: 'Segen der Flammen',
        name: has(b) ? b.opts[S.bless[b.at]].n : b.flame,
        note: has(b) ? '' : 'wählen',
        cls: has(b) ? 'have' : '',
        badge: waiting.includes(b),
        body: () => flameBody(b),
      })),
    ]),
  ];
}
