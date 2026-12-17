/**
 * Erzeugt das App-Logo (icon-512.png, icon-180.png): node tools/logo.mjs
 *
 * Motiv wie im Intro (src/ui/intro.js): eine große Flamme in der Mitte, darum ein
 * goldener Ring mit den acht Flammen der Epochen, auf tiefem Nachtblau. Bewusst eine
 * klare Form, damit das Logo auch klein auf dem Home-Bildschirm wirkt.
 */
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const FLAMES = [
  '#ffd77a',
  '#ff8a3a',
  '#b48aff',
  '#5ad0ff',
  '#ff5a3a',
  '#ffe04a',
  '#ff4ab0',
  '#bfe8ff',
];

const b = await chromium.launch();
const p = await b.newPage();

async function render(N, file) {
  const url = await p.evaluate(
    ({ N, FLAMES }) => {
      const c = document.createElement('canvas');
      c.width = c.height = N;
      const g = c.getContext('2d');
      const k = N / 512;
      // Hintergrund: Nacht mit warmem Schimmer in der Mitte
      const bg = g.createRadialGradient(N / 2, N * 0.52, 0, N / 2, N * 0.52, N * 0.75);
      bg.addColorStop(0, '#2a1d4a');
      bg.addColorStop(0.55, '#120f2a');
      bg.addColorStop(1, '#05060c');
      g.fillStyle = bg;
      g.fillRect(0, 0, N, N);
      // Sterne (fester Zufall)
      let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 70; i++) {
        const x = rnd() * N,
          y = rnd() * N,
          d = Math.hypot(x - N / 2, y - N / 2);
        if (d < N * 0.36) continue;
        g.fillStyle = `rgba(255,240,210,${0.25 + rnd() * 0.5})`;
        const s = (rnd() < 0.15 ? 3 : 2) * k;
        g.fillRect(x, y, s, s);
      }
      const flame = (x, y, s, col) => {
        g.save();
        g.translate(x, y);
        const halo = g.createRadialGradient(0, -s * 0.7, 0, 0, -s * 0.7, s * 3);
        halo.addColorStop(0, col + '88');
        halo.addColorStop(1, col + '00');
        g.fillStyle = halo;
        g.fillRect(-s * 3, -s * 3.7, s * 6, s * 6);
        const layer = (w, h, fill) => {
          g.fillStyle = fill;
          g.beginPath();
          g.moveTo(0, -h);
          g.bezierCurveTo(w * 0.9, -h * 0.55, w * 1.05, -h * 0.1, w * 0.55, 0);
          g.quadraticCurveTo(0, h * 0.18, -w * 0.55, 0);
          g.bezierCurveTo(-w * 1.05, -h * 0.1, -w * 0.9, -h * 0.55, 0, -h);
          g.fill();
        };
        const grad = g.createLinearGradient(0, -s * 2.3, 0, 0);
        grad.addColorStop(0, col);
        grad.addColorStop(1, '#ff7a1a');
        layer(s * 1.0, s * 2.3, col === '#ffb84a' ? grad : col);
        layer(s * 0.66, s * 1.6, '#fff1b8');
        layer(s * 0.32, s * 0.85, '#ffffff');
        g.restore();
      };
      const cx = N / 2,
        cy = N * 0.5,
        R = N * 0.36;
      // Goldener Ring
      g.save();
      g.shadowColor = '#ffb84a';
      g.shadowBlur = 18 * k;
      g.strokeStyle = '#e8c66a';
      g.lineWidth = 7 * k;
      g.beginPath();
      g.arc(cx, cy, R, 0, Math.PI * 2);
      g.stroke();
      g.restore();
      g.strokeStyle = 'rgba(255,240,200,.35)';
      g.lineWidth = 2 * k;
      g.beginPath();
      g.arc(cx, cy, R - 9 * k, 0, Math.PI * 2);
      g.stroke();
      // Acht Flammen der Epochen auf dem Ring
      FLAMES.forEach((col, i) => {
        const a = -Math.PI / 2 + (i / 8) * Math.PI * 2;
        const x = cx + Math.cos(a) * R,
          y = cy + Math.sin(a) * R;
        g.fillStyle = '#05060c';
        g.beginPath();
        g.arc(x, y, 24 * k, 0, Math.PI * 2);
        g.fill();
        flame(x, y + 16 * k, 16 * k, col);
      });
      // Große Flamme in der Mitte
      flame(cx, cy + 82 * k, 80 * k, '#ffb84a');
      return c.toDataURL('image/png');
    },
    { N, FLAMES },
  );
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
  console.log('geschrieben', file);
}

await render(512, 'icon-512.png');
await render(180, 'icon-180.png');
await b.close();
