/** Kleiner Hinweis-Kasten oben in der Mitte, der von selbst wieder verschwindet. */
import { el } from './dom.js';

const box = el('div', { id: 'hint', class: 'hide' });
const txt = el('span', {});
box.append(el('b', {}, 'Tipp'), txt);
document.body.append(box);
box.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  box.classList.add('hide');
});

let timer = 0;

/** Zeigt einen Tipp kurz an, je nach Länge 4–8 Sekunden (antippen schließt ihn). */
export function showHint(text, secs = Math.min(8, 3 + text.length / 14)) {
  txt.textContent = text;
  box.classList.remove('hide');
  clearTimeout(timer);
  timer = setTimeout(() => box.classList.add('hide'), secs * 1000);
}

export function hideHint() {
  box.classList.add('hide');
}
