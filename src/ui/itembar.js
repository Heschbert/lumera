/**
 * Werkzeugauswahl: Die B-Taste zeigt das gewählte Werkzeug samt Vorrat,
 * die ⇄-Taste öffnet eine Leiste mit allen Werkzeugen zum direkten Antippen.
 * Solange die Leiste offen ist, steht das Spiel still.
 */
import { sfx } from '../audio/audio.js';
import { USABLE } from '../core/save.js';
import { game } from '../core/state.js';
import { hasSprite, spriteCanvas } from '../render/sprites.js';
import { el } from './dom.js';
import { ITEM_LABEL } from './labels.js';
import { waitingBlessings } from '../game/blessing.js';
import { solemn } from '../game/solemn.js';
import { maxLight, skillCost } from '../game/progress.js';

/** Vorrat eines Werkzeugs (oder null, wenn es keinen gibt). */
function ammo(n) {
  if (n === 'bombs') return game.S.bombs;
  if (n === 'bow') return game.S.arrows;
  return null;
}

/** Pixel-Symbol in ein (wiederverwendbares) Canvas zeichnen. */
function paintIcon(c, name, z) {
  const g = c.getContext('2d');
  if (!hasSprite(name)) {
    c.width = c.height = 1;
    return;
  }
  const s = spriteCanvas(name);
  c.width = s.width * z;
  c.height = s.height * z;
  g.imageSmoothingEnabled = false;
  g.drawImage(s, 0, 0, c.width, c.height);
}

const bB = document.getElementById('bB');
const bS = document.getElementById('bS');
const bIcon = el('canvas', { class: 'bicon' });
const bAmmo = el('span', { class: 'ammo' });
const bKey = el('span', { class: 'key' }, 'B');
bB.textContent = '';
bB.append(bIcon, bAmmo, bKey);

const back = el('div', { id: 'wheelBack', class: 'hide' });
const bar = el('div', { id: 'wheel', class: 'hide' });
const title = el('div', { class: 'wt' });
const slots = el('div', { class: 'slots' });
bar.append(title, slots);
document.body.append(back, bar);

back.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  closeWheel();
});

const bM = document.getElementById('bM');
let newsShown = false;
let shown = '';

/** B-Taste und ⇄-Taste an den Spielstand anpassen (billig, nur bei Änderung). */
export function refreshItemUI() {
  if (!game.S) return;
  // Punkt am Menüknopf: Ein Segen wartet (nie ein Fenster mitten im Spiel)
  const news = waitingBlessings().length > 0 && !solemn();
  if (news !== newsShown) bM.classList.toggle('news', (newsShown = news));
  const owned = USABLE.filter((n) => game.S.items[n]);
  const sel = game.S.items[game.S.sel] ? game.S.sel : '';
  const a = sel ? ammo(sel) : null;
  const key = sel + '|' + a + '|' + owned.length;
  if (key === shown) return;
  shown = key;
  paintIcon(bIcon, sel ? 'icon_' + sel : '', 3);
  bAmmo.textContent = a === null ? '' : String(a);
  bAmmo.classList.toggle('empty', a === 0);
  bB.classList.toggle('noitem', !sel);
  bS.classList.toggle('dim', owned.length < 2);
}

export const wheelOpen = () => !bar.classList.contains('hide');

export function openWheel() {
  const owned = USABLE.filter((n) => game.S.items[n]);
  if (!owned.length) return;
  slots.textContent = '';
  for (const n of owned) {
    const c = el('canvas', { class: 'icon' });
    paintIcon(c, 'icon_' + n, 3);
    const a = ammo(n);
    const b = el(
      'button',
      { class: 'slot' + (n === game.S.sel ? ' on' : '') },
      c,
      a === null ? null : el('span', { class: 'ammo' + (a === 0 ? ' empty' : '') }, String(a)),
      el('small', {}, ITEM_LABEL[n]),
    );
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      selectItem(n);
      closeWheel();
    });
    slots.append(b);
  }
  title.textContent = 'Werkzeug wählen';
  back.classList.remove('hide');
  bar.classList.remove('hide');
  game.wheel = true;
  sfx.place();
}

export function closeWheel() {
  back.classList.add('hide');
  bar.classList.add('hide');
  game.wheel = false;
}

/** Werkzeug direkt wählen (Leiste oder Zifferntaste). */
export function selectItem(n) {
  if (!game.S.items[n] || !USABLE.includes(n)) return;
  if (game.S.sel !== n) sfx.place();
  game.S.sel = n;
  refreshItemUI();
}

let potShown = -1;
const bH = document.getElementById('bH');
/** Trankzahl auf dem Knopf aktuell halten. */
function potButton() {
  if (!bH || potShown === game.S.pots) return;
  potShown = game.S.pots;
  bH.lastChild.textContent = String(potShown);
  bH.classList.toggle('dim', potShown === 0);
}

let lightShown = '';
const bL = document.getElementById('bL');
/** Blaue Lichtkugel: Füllstand und Name der Fähigkeit auf dem Knopf. */
function lightButton() {
  if (!bL) return;
  const S = game.S;
  const f = S.skill ? Math.max(0, Math.min(1, S.lp / maxLight(S))) : 0;
  const key = (S.skill || '') + Math.round(f * 40) + (S.lp >= skillCost(S.skill || 'bolt'));
  if (key === lightShown) return;
  lightShown = key;
  bL.classList.toggle('off', !S.skill);
  bL.classList.toggle('dim', !!S.skill && S.lp < skillCost(S.skill));
  bL.style.setProperty('--f', String(f));
  bL.lastChild.textContent = SKILL_LABEL[S.skill] || '';
}
const SKILL_LABEL = { bolt: 'Schlag', mend: 'Heilen', lantern: 'Lichtkreis' };

/** Trank- und Lichtknopf aktuell halten (jedes Bild aus game/update.js). */
export function actionButtons() {
  potButton();
  lightButton();
}
