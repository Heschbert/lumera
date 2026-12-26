/**
 * Bausteine des Pausemenüs (#135). Jede Seite ist gleich gebaut: links antippen, rechts steht, was es ist.
 * Überall dieselbe Schrift in drei Größen (Titel, Text, Notiz) – siehe styles/menu.css.
 */
import { el } from './dom.js';
import { hasSprite, spriteCanvas } from '../render/sprites.js';

/** Gewählter Eintrag je Seite; bleibt zwischen zwei Öffnungen. */
export const chosen = {};

let redraw = () => {};
/** Das Menü meldet hier an, wie es die offene Seite neu zeichnet. */
export const onRedraw = (f) => (redraw = f);
/** Offene Seite neu zeichnen (nach einem Knopfdruck). */
export const refresh = () => redraw();

/**
 * @typedef {{id:string, group?:string, name:string, note?:string, icon?:Node, cls?:string, badge?:boolean,
 *   when?:any, body:()=>(Node|null|false|undefined)[]}} Entry
 * `icon`: kleines Feld statt Zeile. `when`: falsch blendet den Eintrag aus.
 */

/**
 * Zweigeteilte Seite: Auswahl links, Beschreibung rechts.
 * @param {string} page @param {(Entry|null|false|undefined)[]} list
 */
export function split(page, list) {
  const all = list.filter((e) => e && (!('when' in e) || e.when));
  const cur = all.find((e) => e.id === chosen[page]) || all[0];
  const left = el('div', { class: 'pick' });
  let group = null,
    box = left;
  for (const e of all) {
    if (e.group !== undefined && e.group !== group) {
      group = e.group;
      if (group) left.append(el('small', { class: 'group' }, group));
    }
    if (e.icon) {
      if (!box.classList.contains('cells') || box.dataset.group !== group) {
        box = el('div', { class: 'cells' });
        box.dataset.group = group || '';
        left.append(box);
      }
    } else box = left;
    const b = el(
      'button',
      {
        class: (e.icon ? 'cell ' : 'row ') + (e.cls || '') + (e === cur ? ' sel' : ''),
        data: { id: e.id },
        onclick: () => {
          chosen[page] = e.id;
          refresh();
        },
      },
      ...(e.icon ? [e.icon] : [el('span', {}, e.name), e.note ? el('small', {}, e.note) : null]),
      e.badge ? el('i', { class: 'dot' }) : null,
    );
    if (e.icon) b.setAttribute('aria-label', e.name);
    box.append(b);
  }
  const right = el('div', { class: 'detail' }, ...cur.body().filter(Boolean));
  right.dataset.for = cur.id;
  return el('div', { class: 'split' }, left, right);
}

export const title = (t, note) => el('h3', {}, t, note ? el('small', {}, note) : null);
export const text = (t, cls = '') => el('p', { class: cls }, t);
export const note = (t) => el('p', { class: 'note' }, t);
export const stat = (label, value) =>
  el('div', { class: 'stat' }, el('span', {}, label), el('b', {}, value));
export const button = (label, onclick, cls = '') => el('button', { class: cls, onclick }, label);
export const buttons = (...b) => el('div', { class: 'acts' }, ...b);

export function bar(frac) {
  const fill = el('div', { class: 'fill' });
  fill.style.width = Math.round(Math.max(0, Math.min(1, frac)) * 100) + '%';
  return el('div', { class: 'bar' }, fill);
}

/** Knopf mit Rückfrage: erst beim zweiten Tippen geschieht etwas. */
export function sure(label, ask, fn, cls = 'sec') {
  const b = button(
    label,
    () => {
      if (b.classList.contains('armed')) return fn();
      b.classList.add('armed');
      b.textContent = ask;
    },
    cls,
  );
  return b;
}

/** Pixel-Symbol als kleines DOM-Canvas. */
export function icon(name, z = 2) {
  const c = document.createElement('canvas');
  if (!hasSprite(name)) return c;
  const s = spriteCanvas(name);
  c.width = s.width * z;
  c.height = s.height * z;
  c.className = 'icon';
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(s, 0, 0, c.width, c.height);
  return c;
}
