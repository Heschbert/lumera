/* global document, Buffer, URL */
/** Erzeugt das App-Logo (icon-512.png, icon-180.png) als Pixelgrafik: node tools/logo.mjs */
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'fs';
const b = await chromium.launch();
const p = await b.newPage();
async function render(N, scale, file) {
  const url = await p.evaluate(
    ({ N, scale }) => {
      const c = document.createElement('canvas');
      c.width = c.height = N;
      const g = c.getContext('2d');
      const im = g.createImageData(N, N);
      const hex = (h) => [
        parseInt(h.slice(1, 3), 16),
        parseInt(h.slice(3, 5), 16),
        parseInt(h.slice(5, 7), 16),
      ];
      let seed = 11;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const noise = Array.from({ length: N * N }, rnd);
      const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
      const grey = (c) => {
        const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
        return [l * 0.9 + 18, l * 0.9 + 18, l * 0.9 + 24];
      };
      const LX = 0.5,
        LY = 0.285; // Laterne
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const u = (x + 0.5) / N,
            v = (y + 0.5) / N,
            n = noise[y * N + x];
          // Himmel: gestufter Verlauf mit Dither
          const sky = ['#090a20', '#0f1030', '#17163e', '#21194a', '#2d1d52'];
          let col = hex(sky[Math.max(0, Math.min(4, Math.floor(v * 5.2 + (n - 0.5) * 0.8)))]);
          if (n > 0.993 && v < 0.6) col = hex(n > 0.995 ? '#fff6d0' : '#9aa0d8'); // Sterne
          // Lichtkegel nach rechts oben
          const dx = u - LX,
            dy = v - LY,
            ang = Math.atan2(dy, dx),
            dist = Math.hypot(dx, dy);
          const beam = (a0, w) => Math.max(0, 1 - Math.abs(ang - a0) / w);
          const bR = beam(-0.38, 0.3) * (dx > 0 ? 1 : 0);
          if (bR > 0 && dist > 0.05) {
            const t = Math.min(1, bR * 1.3) * Math.max(0, 1 - dist * 0.75);
            const lv = Math.floor(t * 4 + (n - 0.5) * 0.7);
            if (lv >= 1) col = mix(col, hex('#ffd77a'), Math.min(0.8, lv * 0.24));
          }
          // Zeitstrudel: drei weiche violette Spiralarme um die Laterne
          if (dist > 0.13 && dist < 0.36 && v < 0.72) {
            const P = (2 * Math.PI) / 3;
            const sp = (((ang - Math.log(dist) * 2.4) % P) + P) % P;
            const d = Math.min(sp, P - sp);
            const fade = Math.sin(((dist - 0.13) / 0.23) * Math.PI); // an beiden Enden ausblenden
            const k = ((0.5 - d) / 0.5) * fade;
            const lv = Math.floor(k * 3 + (n - 0.5) * 0.8);
            if (lv >= 1) col = mix(col, hex(lv >= 2 ? '#b0a0ff' : '#5a4cc0'), lv >= 2 ? 0.8 : 0.55);
          }
          // Meer unten rechts
          const seaTop = 0.74;
          if (v > seaTop) {
            col = hex(v > 0.88 ? '#0c1830' : '#12234a');
            if (Math.sin(u * 60 + v * 30) > 0.92 && n > 0.4) col = hex('#2c4a86');
            // Spiegelung des Lichts
            if (
              u > 0.58 &&
              Math.abs(Math.sin(v * 90)) > 0.6 &&
              n > 0.55 &&
              u < 0.58 + (1 - v) * 1.4
            )
              col = hex('#e8b84a');
          }
          // Klippe
          const cliffTop =
            0.71 +
            Math.sin(u * 9) * 0.015 +
            (u > 0.66 ? (u - 0.66) * 1.2 : 0) +
            (u < 0.24 ? (0.24 - u) * 0.5 : 0);
          if (v > cliffTop && u < 0.84 - (v - 0.7) * 0.3) {
            col = hex(v < cliffTop + 0.025 ? '#3a2e4e' : n > 0.8 ? '#2a2038' : '#1d1629');
          }
          // Turm: Trapez mit Streifen
          const tTop = 0.37,
            tBot = 0.76;
          if (v >= tTop && v <= tBot) {
            const t = (v - tTop) / (tBot - tTop);
            const hw = 0.075 + t * 0.05;
            if (Math.abs(u - 0.5) <= hw) {
              const band = Math.floor(t * 4.999) % 2;
              let c = hex(band ? '#b8423a' : '#ece4d2');
              const side = (u - 0.5) / hw;
              if (side > 0.45) c = mix(c, [20, 14, 40], 0.45);
              else if (side < -0.6) c = mix(c, [255, 240, 200], 0.15);
              if (Math.abs(u - 0.5) > hw - 1.2 / N) c = hex('#1a1226');
              // Tür und Fenster
              if (v > 0.66 && Math.abs(u - 0.5) < 0.022) c = hex('#2a1a12');
              if (Math.abs(v - 0.52) < 0.018 && Math.abs(u - 0.5) < 0.014) c = hex('#ffd77a');
              col = c;
            }
          }
          // Galerie
          if (v > 0.345 && v < 0.375 && Math.abs(u - 0.5) < 0.115)
            col = hex(v < 0.355 ? '#5a4a6a' : '#2a2036');
          // Laternenraum mit Flamme
          if (v > 0.215 && v <= 0.345 && Math.abs(u - 0.5) < 0.08) {
            col = hex('#3a2a18');
            const fx = (u - 0.5) / 0.068,
              fy = (v - 0.335) / 0.11; // Flammentropfen
            const fr = Math.hypot(fx * (1 + fy * 0.9), fy);
            if (fy < 0 && fr < 1)
              col = hex(fr < 0.35 ? '#fffbe8' : fr < 0.6 ? '#ffe27a' : '#ff9a2a');
            if (Math.abs(Math.abs(u - 0.5) - 0.036) < 0.7 / N) col = mix(col, hex('#2a1a10'), 0.6); // Streben
          }
          // Dach
          if (v > 0.15 && v <= 0.215) {
            const hw = ((v - 0.15) / 0.065) * 0.1;
            if (Math.abs(u - 0.5) < hw) col = hex(u > 0.5 ? '#2a1d3c' : '#4a3560');
          }
          if (v > 0.125 && v <= 0.15 && Math.abs(u - 0.5) < 0.012) col = hex('#ffd77a');
          // Die Leere: grauer Staub von links unten, nimmt allem die Farbe
          const w = (-(u - 0.5) + (v - 0.5)) / 1.414; // Richtung links unten
          const cn = noise[Math.floor(y / 3) * 3 * N + Math.floor(x / 3) * 3];
          const edge =
            0.4 + Math.sin(Math.atan2(v - 0.5, u - 0.5) * 7 + 1.3) * 0.03 + (cn - 0.5) * 0.06;
          if (w > edge - 0.05) col = grey(col);
          if (w > edge + 0.02 && (w > edge + 0.06 || n > 0.45))
            col = hex(n > 0.7 ? '#5d5d68' : n > 0.3 ? '#45454f' : '#383842');
          else if (w > edge - 0.09 && w < edge && n > 0.9) col = hex('#8a8a96'); // Staubkörner
          const i = (y * N + x) * 4;
          im.data[i] = col[0];
          im.data[i + 1] = col[1];
          im.data[i + 2] = col[2];
          im.data[i + 3] = 255;
        }
      g.putImageData(im, 0, 0);
      const o = document.createElement('canvas');
      o.width = o.height = N * scale;
      const og = o.getContext('2d');
      og.imageSmoothingEnabled = false;
      og.drawImage(c, 0, 0, N * scale, N * scale);
      return o.toDataURL('image/png');
    },
    { N, scale },
  );
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
}
await render(64, 8, new URL('../icon-512.png', import.meta.url).pathname);
await render(60, 3, new URL('../icon-180.png', import.meta.url).pathname);
await b.close();
