/**
 * Kleiner, sicherer DOM-Baukasten.
 * Texte landen immer über textContent im Dokument – nie als HTML. Damit kann
 * kein Text (auch kein späterer, z. B. aus einem Spielstand) Code einschleusen.
 */

/**
 * @param {string} tag
 * @param {{class?: string, id?: string, data?: Record<string, string>, onclick?: (ev: Event) => void}} [props]
 * @param {...(Node|string|null|false)} children
 */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  if (props.class) node.className = props.class;
  if (props.id) node.id = props.id;
  if (props.data) Object.assign(node.dataset, props.data);
  if (props.onclick) node.addEventListener('click', props.onclick);
  for (const c of children) {
    if (c === null || c === false || c === undefined) continue;
    node.append(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return node;
}

/** Zeilenumbruch als Kind-Element für el(). */
export const br = () => document.createElement('br');
