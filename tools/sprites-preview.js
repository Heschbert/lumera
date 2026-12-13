/** Zeichnet alle registrierten Sprites als Übersicht (Entwickler-Werkzeug). */
import { defineArt } from '../src/render/art/index.js';
import { spriteCanvas, spriteNames } from '../src/render/sprites.js';

defineArt();
const params = new URLSearchParams(location.search);
const filter = params.get('f') || '';
const Z = Number(params.get('z')) || 6;
const names = spriteNames().filter((n) => n.includes(filter));
const c = document.getElementById('c');
const W = Math.min(1600, innerWidth - 32);
// Zeilen auslegen
let x = 0;
let y = 0;
let rowH = 0;
const pos = names.map((n) => {
  const s = spriteCanvas(n);
  const w = s.width * Z + 16;
  const h = s.height * Z + 30;
  if (x + w > W) {
    x = 0;
    y += rowH;
    rowH = 0;
  }
  const p = { n, s, x, y };
  x += w;
  rowH = Math.max(rowH, h);
  return p;
});
c.width = W;
c.height = y + rowH + 4;
const g = c.getContext('2d');
g.imageSmoothingEnabled = false;
g.font = '12px system-ui';
for (const p of pos) {
  g.fillStyle = '#3b8a4a';
  g.fillRect(p.x + 4, p.y + 4, p.s.width * Z + 8, p.s.height * Z + 8);
  g.drawImage(p.s, p.x + 8, p.y + 8, p.s.width * Z, p.s.height * Z);
  g.fillStyle = '#eee';
  g.fillText(p.n, p.x + 6, p.y + p.s.height * Z + 26);
}
