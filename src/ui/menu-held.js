/** Menüseite „Ausrüstung“: Lio, was er trägt, seine Werkzeuge und Doggo. */
import { ITEM_NAMES, store } from '../core/save.js';
import { game } from '../core/state.js';
import { TRADE_ITEMS } from '../game/story.js';
import { itemInfo } from '../game/items.js';
import {
  ARMOR_DEF,
  areaLevel,
  defense,
  maxLight,
  nextUpgrade,
  power,
  refreshStats,
  xpNext,
} from '../game/progress.js';
import {
  MODS,
  RARITY,
  SLOTS,
  compare,
  gear,
  pinned,
  potMax,
  swapAlt,
  wearRelic,
} from '../game/loot.js';
import {
  ALLY_NAMES,
  BOND_AT,
  BOND_MAX,
  COMPANIONS,
  SPECIAL_AT,
  ally,
  bondLevel,
  canSwitch,
  careState,
  feedComp,
  setActive,
  talkLine,
} from '../game/companions.js';
import { digsFound } from '../game/dig.js';
import { el } from './dom.js';
import { itemIcon } from './itemicon.js';
import { ITEM_LABEL } from './labels.js';
import { bar, button, buttons, icon, note, refresh, split, stat, text, title } from './menu-kit.js';

/** Hadras Arbeit am angelegten Teil (#115): Schliff der Waffe, Verstärkung der Rüstung, je bis Stufe 2. */
const smithLv = (slot) =>
  slot === 'weapon' ? game.S.swordLv - 1 : slot === 'body' ? game.S.armor : 0;

/** Werkzeuge, die immer wirken und nicht auf B gehören. */
const PASSIVE = ['sword', 'fins', 'glove'];

const pct = (f) => Math.round(f * 100) + ' %';

function lioBody() {
  const S = game.S,
    g = gear(),
    L = areaLevel(),
    next = xpNext(S.lv);
  const extras = [
    g.crit && `Krit ${g.crit} %`,
    g.spd && `Tempo +${g.spd} %`,
    g.ls && `Lebensraub ${g.ls} %`,
    g.regen && `Erholung +${g.regen}/5 s`,
    g.luck && `Beute +${g.luck} %`,
  ].filter(Boolean);
  const up = (kind) => {
    const u = nextUpgrade(kind);
    return u && `${u.name}: ${u.ore} Erz, ${u.sparks} Funken`;
  };
  const smith = [up('sword'), up('armor')].filter(Boolean);
  return [
    title('Lio', `Stufe ${S.lv}` + (L > S.lv + 2 ? ` · Gefahr hier: Stufe ${L}!` : '')),
    bar(S.lv < 50 ? S.xp / next : 1),
    el(
      'div',
      { class: 'stats2' },
      stat('Leben', `${Math.ceil(S.hp)} / ${S.max}`),
      stat('Licht', String(maxLight())),
      stat('Schwert', pct(power('sword'))),
      stat('Pfeile', pct(power('arrow'))),
      stat('Abwehr', String(defense())),
      stat('Heiltränke', `${S.pots} / ${potMax()}`),
      stat('Funken', String(S.sparks)),
      stat('Gluterz', String(S.ore)),
    ),
    extras.length ? note(extras.join(' · ')) : null,
    S.flags.metHadra && smith.length ? note('Schmiedin Hadra – ' + smith.join(' · ')) : null,
  ];
}

/** Eigenschaften eines Teils in einer Zeile. */
const mods = (it) =>
  el(
    'p',
    { class: 'mods' },
    ...Object.entries(it.m).map(([k, v]) => el('span', {}, MODS[k].txt(v))),
  );

/** Anderes Teil für den Platz mit Vergleich und Knopf „Anlegen“ (#113, #114). */
function swapCard(it, cur, label, wear) {
  const d = compare(it, cur);
  return el(
    'div',
    { class: 'swapc' },
    el(
      'div',
      {},
      el('b', { class: 'r' + it.r }, it.n),
      el(
        'p',
        { class: 'mods' },
        el('span', {}, label),
        ...d.map(([k, v]) =>
          el(
            'span',
            { class: v > 0 ? 'up' : 'down' },
            (v > 0 ? '▲ ' : '▼ ') + MODS[k].txt(Math.abs(v)).replace(/^\+/, ''),
          ),
        ),
      ),
    ),
    button('Anlegen', () => {
      wear();
      refreshStats();
      store();
      refresh();
    }),
  );
}

function slotBody(slot, label) {
  const S = game.S,
    it = S.eq[slot],
    alt = S.alt[slot],
    plus = smithLv(slot);
  const relics = Object.values(S.relics).filter((x) => x.s === slot);
  if (!it && !alt && !relics.length)
    return [
      title(label),
      text('Noch nichts gefunden. Truhen und besiegte Gegner geben Ausrüstung.'),
    ];
  return [
    it &&
      el(
        'h3',
        { class: 'r' + it.r },
        it.n + (plus ? ` +${plus}` : ''),
        el('small', {}, `${label} · ${RARITY[it.r].name}`),
      ),
    it && mods(it),
    plus && slot === 'body' ? note(`Hadras Verstärkung: +${ARMOR_DEF[S.armor]} Abwehr`) : null,
    alt && swapCard(alt, it, 'Ersatz', () => swapAlt(slot)),
    ...relics.map((x) => swapCard(x, it, 'Andenken', () => wearRelic(x.n))),
    !alt && !relics.length ? note('Bessere Funde legst du von selbst an.') : null,
    pinned(slot) ? note('Von dir gewählt: Neue Funde landen nur noch im Ersatz.') : null,
  ];
}

function toolBody(n) {
  const S = game.S;
  const count = { bombs: S.bombs, bow: S.arrows }[n];
  return [
    title(ITEM_LABEL[n], count === undefined ? null : `${count} Stück`),
    text(itemInfo(n)),
    PASSIVE.includes(n)
      ? null
      : buttons(
          S.sel === n
            ? note('Liegt auf der Taste B.')
            : button('Auf Taste B legen', () => {
                S.sel = n;
                store();
                refresh();
              }),
        ),
  ];
}

/** Zuletzt gesagte Zeile von Doggo. */
let said = null;

/** Doggo: Bindung, Pflege (#68) und Fähigkeiten. */
function doggoBody() {
  const S = game.S,
    id = 'doggo',
    c = S.comp.have[id],
    bl = bondLevel(c.bond),
    active = S.comp.act === id;
  const act = (label, f) =>
    button(label, () => {
      f();
      store();
      refresh();
    });
  const meter = (label, v) => el('div', { class: 'meter' }, el('span', {}, label), bar(v));
  return [
    title('Doggo', '♥'.repeat(bl) + '♡'.repeat(BOND_MAX - bl)),
    meter('Bindung', bl < BOND_MAX ? (c.bond - BOND_AT[bl]) / (BOND_AT[bl + 1] - BOND_AT[bl]) : 1),
    meter('Satt', (c.food ?? 80) / 100),
    meter('Laune', (c.mood ?? 80) / 100),
    text(
      said ||
        {
          happy: 'Satt und froh: beißt fester und wittert Truhen.',
          ok: 'Es geht ihm gut. Er wittert Truhen und Verstecke.',
          sad: 'Vernachlässigt: träge und wittert nichts. Füttern oder kraulen!',
        }[careState(id)],
    ),
    note(
      (bl >= SPECIAL_AT ? '' : `Ab Bindung ${SPECIAL_AT}: `) +
        COMPANIONS[id].special +
        ` Ausgegraben: ${digsFound(S)} von 26.`,
    ),
    buttons(
      act(`Füttern (${S.comp.treats || 0})`, () => {
        said = feedComp(id) || 'Doggo schlingt das Leckerli hinunter und leckt sich die Schnauze.';
      }),
      act('Kraulen', () => {
        said = talkLine(id).line.replace(/^[^|]*\|/, '');
      }),
      canSwitch()
        ? act(active ? 'Im Dorf lassen' : 'Mitnehmen', () => setActive(active ? '' : id))
        : null,
    ),
  ];
}

export function heldPage() {
  const S = game.S;
  const allies = Object.entries(ALLY_NAMES).filter(([id]) => ally(id) || S.flags['gone_' + id]);
  const trade = S.trade > 0 && S.trade < TRADE_ITEMS.length && TRADE_ITEMS[S.trade];
  const things = [
    S.flags.glasses && 'Sonnenbrille',
    trade,
    S.lenses > 0 && `Linsen ${S.lenses}/4`,
  ].filter(Boolean);
  return [
    split('held', [
      { id: 'lio', group: 'Lio', name: `Werte und Vorräte`, body: lioBody },
      ...SLOTS.map(([slot, label, kind]) => ({
        id: slot,
        group: 'Angelegt',
        name: label,
        icon: itemIcon(S.eq[slot], 2, kind),
        cls: S.eq[slot] ? 'r' + S.eq[slot].r : 'empty',
        body: () => slotBody(slot, label),
      })),
      ...ITEM_NAMES.filter((n) => S.items[n]).map((n) => ({
        id: 'tool_' + n,
        group: 'Werkzeuge',
        name: ITEM_LABEL[n],
        icon: icon('icon_' + n),
        cls: S.sel === n ? 'onb' : '',
        body: () => toolBody(n),
      })),
      S.comp.have.doggo && {
        id: 'doggo',
        group: 'Begleiter',
        name: 'Doggo',
        note: careState('doggo') === 'sad' ? 'hungrig' : '',
        body: doggoBody,
      },
      allies.length && {
        id: 'allies',
        group: 'Begleiter',
        name: 'Weggefährten',
        note: String(allies.length),
        body: () => [
          title('Weggefährten'),
          ...allies.map(([id, name]) =>
            stat(name, S.flags['gone_' + id] ? 'ist gegangen' : 'steht dir bei'),
          ),
        ],
      },
      things.length && {
        id: 'things',
        group: 'Andenken',
        name: things.join(', '),
        body: () => [
          title('Andenken'),
          S.flags.glasses ? text('Bricks Sonnenbrille. Manche erkennen sie wieder.') : null,
          S.flags.glasses
            ? buttons(
                button(S.flags.glassesOn ? 'Absetzen' : 'Aufsetzen', () => {
                  S.flags.glassesOn = S.flags.glassesOn ? 0 : 1;
                  store();
                  refresh();
                }),
              )
            : null,
          trade ? stat('Zum Tauschen', trade) : null,
          S.lenses > 0 ? stat('Linsen des Leuchtturms', `${S.lenses} / 4`) : null,
        ],
      },
    ]),
  ];
}
