/**
 * Erzeugt das App-Logo (assets/icon-512.png, assets/icon-180.png): node tools/logo.mjs
 *
 * Motiv: eine einzelne Pixel-Flamme auf Nachtblau, 48×48 Raster, ohne Glühen und Sterne.
 * Jeder Rasterpunkt wird ganzzahlig vergrößert (512 = 10 × 48 + Rand, 180 = 3 × 48 + Rand),
 * damit alle Pixel gleich groß und scharf bleiben.
 */
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const BG = '#0b0d14';
const PAL = {
  a: '#ffc14d', // Spitze
  b: '#e8a33c', // Übergang
  c: '#ff9a2e', // Flamme
  d: '#fff3d0', // Kern
  e: '#f0641e', // Glut unten
};
// Zeilen 8–38 des 48er Rasters, Spalten 15–33 (Rest ist Hintergrund)
const TOP = 8,
  LEFT = 15;
const ROWS = [
  '.........a.........',
  '........aa.........',
  '........aaa........',
  '........bbb........',
  '........bbbb.......',
  '........ccccc......',
  '.......cccccc......',
  '.......ccccccc.....',
  '.......cccccccc....',
  '....c..cccccccc....',
  '...cc..ccccccccc...',
  '..ccc..cccccccccc..',
  '..cccc..ccccccccc..',
  '.ccccc..cdccccccc..',
  '.cccccc.cddccccccc.',
  'cccccccccdddcccccc.',
  'cccccccccdddcccccc.',
  'ccccccddcddddccccc.',
  'ccccccddcddddccccc.',
  'cccccdddcdddddcccc.',
  'ccccddddddddddcccc.',
  'eeeeddddddddddeeee.',
  'eeeeddddddddddeeee.',
  'eeeeddddddddddeeee.',
  '.eeeddddddddddeee..',
  '.eeeddddddddddeee..',
  '.eeeeddddddddeee...',
  '..eeeeddddddeeee...',
  '...eeeeeddeeeee....',
  '....eeeeeeeeee.....',
  '......eeeeee.......',
];

const b = await chromium.launch();
const p = await b.newPage();

async function render(N, file) {
  const url = await p.evaluate(
    ({ N, BG, PAL, ROWS, TOP, LEFT }) => {
      const c = document.createElement('canvas');
      c.width = c.height = N;
      const g = c.getContext('2d');
      const k = Math.floor(N / 48),
        o = (N - 48 * k) / 2;
      g.fillStyle = BG;
      g.fillRect(0, 0, N, N);
      ROWS.forEach((row, y) =>
        [...row].forEach((ch, x) => {
          if (ch === '.') return;
          g.fillStyle = PAL[ch];
          g.fillRect(o + (LEFT + x) * k, o + (TOP + y) * k, k, k);
        }),
      );
      return c.toDataURL('image/png');
    },
    { N, BG, PAL, ROWS, TOP, LEFT },
  );
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
  console.log('geschrieben', file);
}

await render(512, 'assets/icon-512.png');
await render(180, 'assets/icon-180.png');
await b.close();
