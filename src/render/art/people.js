/** Pixel-Art der Bewohner. Kleidung und Haar kommen per Paletten-Tausch aus den NPC-Daten. */
import { defineSprite } from '../sprites.js';

/** Hellt (f > 0) oder dunkelt (f < 0) eine #rrggbb-Farbe ab. */
export function tint(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f));
  const r = ch((n >> 16) & 255);
  const g = ch((n >> 8) & 255);
  const b = ch(n & 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

const PAL = {
  h: '#6b3d1c',
  H: '#9a6a3a',
  k: '#40240e',
  s: '#f0c49c',
  S: '#cf9a74',
  e: '#1d2a3a',
  c: '#8a5a32',
  C: '#5e3a1e',
  l: '#b07a4a',
  b: '#3a2818',
  f: '#2a1c12',
  y: '#ffd24a',
};

const VILLAGER = [
  '................',
  '.....hhhhhh.....',
  '....hHHhhhhk....',
  '...hHhhhhhhhk...',
  '...hhhhhhhhhk...',
  '...hhssssssshk..',
  '...hsesssessk...',
  '...hSssssssSk...',
  '....SssssssS....',
  '....cccccccc....',
  '...cllccccccC...',
  '..sclcccccccCs..',
  '..sclcccccccCs..',
  '...cbbbbybbbC...',
  '...clcccccccC...',
  '...cccccccccC...',
  '...CCCCCCCCCC...',
  '....bbb..bbb....',
  '....fff..fff....',
];
const LONGHAIR = [
  '................',
  '.....hhhhhh.....',
  '....hHHhhhhk....',
  '...hHhhhhhhhk...',
  '...hhhhhhhhhk...',
  '...hhssssssshk..',
  '..hhsesssesshk..',
  '..hhSssssssShk..',
  '..hhkSsssssSkk..',
  '..hhcccccccckk..',
  '..hcllcccccCCk..',
  '..sclcccccccCs..',
  '..sclcccccccCs..',
  '...cbbbbybbbC...',
  '...clcccccccC...',
  '...cccccccccCC..',
  '..cccccccccccC..',
  '..CCCCCCCCCCCC..',
  '....ff....ff....',
];
const ELDER = [
  '................',
  '.....hhhhhh.....',
  '....hHHhhhhk....',
  '...hHhhhhhhhk...',
  '...hhssssssshk..',
  '...hsesssessk...',
  '...hSssssssSk...',
  '...hHhhhhhhhk...',
  '....hHhhhhhk....',
  '....cchhhhcc....',
  '...cllchhccC....',
  '..sclccchcccCs..',
  '..sclcccccccCs..',
  '...cbbbbybbbC...',
  '...clcccccccC...',
  '...cccccccccCC..',
  '..cccccccccccC..',
  '..CCCCCCCCCCCC..',
  '....ff....ff....',
];

/** Welche Vorlage jeder Bewohner nutzt. */
export const NPC_BODY = {
  ysolde: 'npc_long',
  brann: 'npc_elder',
  mavi: 'npc_long',
  pim: 'npc_plain',
  oke: 'npc_elder',
  sefa: 'npc_long',
  tamo: 'npc_elder',
  hadra: 'npc_plain',
};

/** Paletten-Tausch aus Kleider- und Haarfarbe eines Bewohners. */
export function npcSwap(n) {
  return {
    c: n.col,
    C: tint(n.col, -0.35),
    l: tint(n.col, 0.3),
    h: n.hair,
    H: tint(n.hair, 0.3),
    k: tint(n.hair, -0.35),
  };
}

export function definePeople() {
  defineSprite('npc_plain', VILLAGER, PAL);
  defineSprite('npc_long', LONGHAIR, PAL);
  defineSprite('npc_elder', ELDER, PAL);
}
