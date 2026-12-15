/**
 * Testmodus (in den Optionen: fünfmal auf die Versionszeile tippen).
 * Zum Ausprobieren und zum Retten festgefahrener Spielstände: Schlüssel,
 * Werkzeuge, Vorräte, Türen öffnen, Dungeon zurücksetzen, Reisen in jede Epoche,
 * Schnellreise und
 * Spielstand sichern/einspielen.
 */
import { ITEM_NAMES, sanitizeSave, slotKey, store } from '../core/save.js';
import { saveSettings, settings } from '../core/settings.js';
import { game } from '../core/state.js';
import { enterWorld, travel } from '../game/flow.js';
import { EPOCHS } from '../world/epochs.js';
import { genDungeonFull } from '../game/rooms.js';
import { addLife, areaLevel, gainXp, xpNext } from '../game/progress.js';
import { addToBag, potMax, rollItem } from '../game/loot.js';
import { COMP_IDS, addBond, joinCompanion } from '../game/companions.js';
import { setTile } from '../render/chunks.js';
import { PLACE } from '../render/hud.js';
import { BKD, CR, FO, GT, LK, QD } from '../world/tiles.js';
import { el } from './dom.js';
import { unpackSave } from '../core/pack.js';

let note = '';
let armed = '';
let saveText = '';

/**
 * @param {{refresh:()=>void, report:()=>void, close:()=>void, toTitle:()=>void}} h
 */
export function devPanel(h) {
  const S = game.S,
    w = game.world,
    inDun = !!(w && w.def);
  const act = (label, fn, enabled = true) => {
    const b = el(
      'button',
      {
        onclick: () => {
          const msg = fn();
          if (msg !== false) {
            note = msg || label + ' ✓';
            store();
          }
          h.refresh();
        },
      },
      label,
    );
    b.disabled = !enabled;
    return b;
  };
  const row = (title, ...btns) =>
    el('div', { class: 'opt dev' }, el('span', {}, title), el('div', { class: 'seg' }, ...btns));

  const dunName = inDun ? PLACE[w.id] || w.id : '';
  const k = game.room && game.room.k;

  const box = el('textarea', { class: 'devsave' });
  box.rows = 3;
  box.spellcheck = false;
  box.value = saveText;
  box.addEventListener('input', () => (saveText = box.value));
  box.placeholder =
    'Hier einen gesicherten Spielstand (oder „lumera-save:…“ aus einem Fehlerbericht) einfügen …';

  return [
    el('h3', {}, 'Testmodus'),
    note ? el('p', { class: 'hint' }, note) : null,
    row(
      inDun ? `Dungeon: ${dunName}` : 'Dungeon (nur drinnen)',
      act('+1 Schlüssel', () => void (S.keys[w.id] = (S.keys[w.id] || 0) + 1), inDun),
      act('Wächteramulett', () => void (S.bkeys[w.id] = 1), inDun),
      act(
        'Türen hier öffnen',
        () => {
          let n = 0;
          for (const d of w.doors) {
            if (d.a !== k && d.b !== k) continue;
            const t = w.t[d.tiles[0][1] * w.w + d.tiles[0][0]];
            if (![LK, BKD, QD, GT, CR].includes(t)) continue;
            d.tiles.forEach(([x, y]) => setTile(w, x, y, FO, true));
            n++;
          }
          game.shutTiles = null;
          return n ? `${n} Tür(en) geöffnet` : 'Keine verschlossene Tür in diesem Raum';
        },
        inDun && !!k,
      ),
    ),
    row(
      'Dungeon zurücksetzen',
      act(
        armed === 'reset' ? 'Wirklich? Nochmal tippen' : 'Zurücksetzen',
        () => {
          if (S.done[w.id]) return 'Dieser Dungeon ist schon abgeschlossen.';
          if (armed !== 'reset') {
            armed = 'reset';
            return 'Truhen, Türen und Schlüssel dieses Dungeons werden zurückgesetzt. Gefundene Werkzeuge bleiben.';
          }
          armed = '';
          const id = w.id,
            pre = id + ':';
          for (const m of [S.opened, S.cleared])
            for (const key of Object.keys(m)) if (key.startsWith(pre)) delete m[key];
          delete S.tiles[id];
          delete S.keys[id];
          delete S.bkeys[id];
          const nw = genDungeonFull(id);
          enterWorld(nw, nw.start.x, nw.start.y, 1);
          store();
          h.close();
          return false;
        },
        inDun,
      ),
    ),
    row(
      'Fehlerbericht',
      act('Fehler melden', () => {
        h.report();
        return false;
      }),
    ),
    row(
      'Ausrüstung',
      act('Alle Werkzeuge', () => ITEM_NAMES.forEach((n) => (S.items[n] = true))),
      act('Leben voll', () => void (S.hp = S.max)),
      act('+10 Leben', () => addLife(10)),
      act('Stufe +1', () => gainXp(xpNext(S.lv) - S.xp)),
    ),
    row(
      'Beute',
      act('6 Teile', () => {
        for (let i = 0; i < 6; i++) addToBag(rollItem(Math.max(1, areaLevel()), { boost: 0.5 }));
      }),
      act('Einzigartig', () => addToBag(rollItem(Math.max(1, areaLevel()), { r: 4 }))),
      act('Tränke voll', () => void (S.pots = potMax())),
    ),
    row(
      'Begleiter',
      act('Alle aufnehmen', () => COMP_IDS.forEach((id) => joinCompanion(id))),
      act('Bindung +50', () => S.comp.act && addBond(S.comp.act, 50)),
    ),
    row(
      'Vorräte',
      act('Bomben & Pfeile', () => {
        S.bombs = 30;
        S.arrows = 60;
      }),
      act('+500 Funken', () => void (S.sparks = Math.min(9999, S.sparks + 500))),
      act('+5 Erz & Splitter', () => {
        S.ore = Math.min(99, S.ore + 5);
        S.shards = Math.min(99, S.shards + 5);
      }),
    ),
    el(
      'div',
      { class: 'opt dev' },
      el('span', {}, 'In eine Epoche reisen'),
      el(
        'div',
        { class: 'seg wrap' },
        ...Object.entries(EPOCHS).map(([id, ep]) =>
          act(
            ep.name,
            () => {
              h.close();
              travel(id);
              return false;
            },
            !(game.over && game.over.id === id && game.world === game.over),
          ),
        ),
      ),
    ),
    el(
      'div',
      { class: 'opt dev' },
      el('span', {}, 'Schnellreise zum Eingang'),
      el(
        'div',
        { class: 'seg wrap' },
        ...Object.entries(PLACE).map(([id, name]) => {
          const e = game.over && game.over.ent.find((n) => n.d === id && !n.cave);
          return act(
            name,
            () => {
              enterWorld(game.over, e.x + 0.5, e.y + 1.6, 0);
              h.close();
              return false;
            },
            !!e,
          );
        }),
      ),
    ),
    el(
      'div',
      { class: 'opt dev' },
      el('span', {}, 'Spielstand sichern'),
      el(
        'div',
        { class: 'seg' },
        act('Kopieren', () => {
          store();
          const txt = JSON.stringify(S);
          saveText = txt;
          if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
          return 'Spielstand kopiert. Bewahre den Text z. B. in einer Notiz auf.';
        }),
        el(
          'button',
          {
            onclick: async () => {
              let s = null;
              try {
                // auch der gepackte Spielstand aus einem Fehlerbericht
                const raw = (await unpackSave(box.value)) || JSON.parse(box.value);
                s = sanitizeSave(raw);
              } catch {
                s = null;
              }
              if (!s) {
                note = 'Das ist kein gültiger Lumera-Spielstand.';
                h.refresh();
                return;
              }
              localStorage.setItem(slotKey(game.slot || 1), JSON.stringify(s));
              note = '';
              saveText = '';
              h.toTitle();
            },
          },
          'Einfügen & laden',
        ),
      ),
    ),
    box,
    row(
      'Testmodus',
      act('Ausschalten', () => {
        settings.dev = false;
        saveSettings();
        note = '';
      }),
    ),
  ];
}
