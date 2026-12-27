/**
 * Gemeinsame Bühne der BEIZ-Spiele: Clubwand mit Neon, Dielen, die echten Figuren groß im Bild, Knöpfe im
 * Raster und Funkenregen. `clubScene` nimmt dieselben Angaben wie `openScene` und dazu
 * `wall(px)` für eigene Kulisse (einmal gezeichnet) und `buttons()` für tippbare Flächen.
 */
import { tone } from '../../audio/audio.js';
import { worn } from '../../game/prizes.js';
import { NPC_BODY, npcSwap } from '../../render/art/people.js';
import { PRIZE_LOOK } from '../../render/hero.js';
import { spriteCanvas } from '../../render/sprites.js';
import { roomFolk } from '../../world/interiors.js';
import { H, W, openScene } from './scene.js';

export const PINK = '#ff4ad0',
  CYAN = '#4ae0ff',
  GOLD = '#ffd77a',
  GREEN = '#5fcf86',
  RED = '#e05a52';

// Kulisse reicht über das Raster hinaus, damit auch breite Handys keinen Rand sehen
const PAD = 60;
export const FLOOR = 66;

/** Ziegelwand, Neonröhre und Dielen, einmal in Rastergröße gezeichnet. */
function backdrop(wall) {
  const c = document.createElement('canvas');
  c.width = W + 2 * PAD;
  c.height = H + 2 * PAD;
  const g = c.getContext('2d');
  const px = (x, y, w, h, col) => {
    g.fillStyle = col;
    g.fillRect(Math.round(x) + PAD, Math.round(y) + PAD, Math.round(w), Math.round(h));
  };
  px(-PAD, -PAD, c.width, c.height, '#130d24');
  for (let y = -PAD, r = 0; y < FLOOR; y += 5, r++)
    for (let x = -PAD - (r % 2) * 6; x < W + PAD; x += 12)
      px(x, y, 11, 4, ['#1e1636', '#211839', '#1b1430'][Math.abs(x * 7 + r * 13) % 3]);
  px(-PAD, FLOOR - 3, c.width, 3, '#3a2a6a');
  px(-PAD, FLOOR - 3, c.width, 1, '#5a3aa0');
  px(-PAD, FLOOR, c.width, H + PAD - FLOOR, '#1a1020');
  for (let y = FLOOR, h = 3; y < H + PAD; y += h++) {
    px(-PAD, y, c.width, 1, '#0e0814');
    for (let x = -PAD + ((h * 17) % 30); x < W + PAD; x += 34) px(x, y, 1, h, '#0e0814');
  }
  wall?.(px);
  return c;
}

/** Eine Figur in `k`-facher Größe; (x, y) sind die Füße. */
function figure(sc, img, x, y, k, squash = 0) {
  const { g, s } = sc,
    h = img.height * k * (1 - squash),
    w = img.width * k * (1 + squash);
  sc.px(x - 5 * k, y - 1, 10 * k, 2, 'rgba(0,0,0,.4)');
  g.imageSmoothingEnabled = false;
  g.drawImage(
    img,
    Math.round(sc.ox + (x - w / 2) * s),
    Math.round(sc.oy + (y + k - h) * s),
    Math.round(w * s),
    Math.round(h * s),
  );
}

export function clubScene(o) {
  const bg = backdrop(o.wall),
    bits = [];
  let pressed = null;
  const list = () => (o.buttons ? o.buttons().filter((b) => !b.off) : []);
  const at = (x, y) => list().find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  const sc = openScene({
    dim: 1,
    ...o,
    down(x, y) {
      pressed = at(x, y)?.id ?? null;
      if (pressed === null) o.down?.(x, y);
    },
    tap(x, y) {
      const b = at(x, y);
      if (b && b.id === pressed) {
        tone(520, 0.05, 'triangle', 0.04);
        b.act();
      } else if (pressed === null) o.tap?.(x, y);
    },
    up(x, y) {
      o.up?.(x, y);
    },
    flick: o.flick && ((...a) => pressed === null && o.flick(...a)),
    tick(dt) {
      for (let i = bits.length - 1; i >= 0; i--) {
        const p = bits[i];
        p.t += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        if (p.t > p.life) bits.splice(i, 1);
      }
      o.tick?.(dt, sc);
    },
    draw() {
      const { g, s } = sc;
      g.imageSmoothingEnabled = false;
      g.drawImage(bg, sc.ox - PAD * s, sc.oy - PAD * s, bg.width * s, bg.height * s);
      // Neonröhre über die ganze Wand, sie flackert ab und zu
      const lit = Math.sin(sc.t * 1.7) + Math.sin(sc.t * 23) > -1.7;
      sc.px(-PAD, 20, W + 2 * PAD, 1, lit ? PINK : '#7a2a6a');
      sc.px(-PAD, 22, W + 2 * PAD, 1, CYAN);
      sc.glow(20, 21, 34, '255,74,208', lit ? 0.22 : 0.08);
      sc.glow(140, 21, 34, '74,224,255', 0.2);
      o.draw(sc);
      for (const p of bits) sc.px(p.x, p.y, p.r, p.r, p.c);
      for (const b of list()) {
        const down = sc.held && pressed === b.id ? 1 : 0;
        const col = b.col || '#241a44';
        sc.px(b.x, b.y + 1, b.w, b.h, 'rgba(0,0,0,.5)');
        sc.px(b.x, b.y + down, b.w, b.h, b.edge || CYAN);
        sc.px(b.x + 1, b.y + 1 + down, b.w - 2, b.h - 2, col);
        sc.px(b.x + 1, b.y + 1 + down, b.w - 2, 1, 'rgba(255,255,255,.18)');
        sc.text(
          b.label,
          b.x + b.w / 2,
          b.y + b.h / 2 + 1.7 + down,
          b.size || 5,
          b.ink || '#fff6d8',
          'center',
          b.w - 6,
        );
      }
      // Bodenleiste, damit die Ansage immer lesbar bleibt
      sc.px(-PAD, 81, W + 2 * PAD, H + PAD - 81, 'rgba(10,6,20,.72)');
    },
  });

  /** Figur der BEIZ. `opt`: k Größe, hop Sprunghöhe, flip gespiegelt, squash gestaucht. */
  sc.who = (id, x, y, { k = 2, hop = 0, flip = false, squash = 0 } = {}) => {
    const n = roomFolk('beiz', id);
    const img = spriteCanvas(NPC_BODY[id] || 'npc_plain', { flip, swap: npcSwap(n), swapKey: id });
    figure(sc, img, x, y - hop, k, squash);
  };
  /** Lio, auf Wunsch mit Blickrichtung `down`/`side` und Laufbild `f`. */
  sc.lio = (x, y, { k = 2, hop = 0, flip = false, squash = 0, view = 'side', f = 0 } = {}) => {
    const wear = worn('lio');
    const img = spriteCanvas(`hero_${view}_${f}`, {
      flip,
      swap: PRIZE_LOOK[wear],
      swapKey: wear,
    });
    figure(sc, img, x, y - hop, k, squash);
  };
  /** Funken- oder Splitterregen. */
  sc.burst = (x, y, n, cols, power = 60) => {
    for (let i = 0; i < n; i++)
      bits.push({
        x,
        y,
        vx: (Math.random() - 0.5) * power * 1.6,
        vy: -Math.random() * power,
        r: Math.random() < 0.3 ? 2 : 1,
        c: cols[i % cols.length],
        t: 0,
        life: 0.5 + Math.random() * 0.8,
      });
  };
  /** Leuchtschild mit Rahmen. */
  sc.sign = (t, x, y, w, col = PINK) => {
    sc.px(x - w / 2, y, w, 11, col);
    sc.px(x - w / 2 + 1, y + 1, w - 2, 9, '#0e0a1c');
    sc.text(t, x, y + 7.5, 6, col, 'center', w - 6);
  };
  return sc;
}
