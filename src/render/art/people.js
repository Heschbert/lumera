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
  aldren: 'npc_elder',
  theo: 'npc_elder',
  kurator: 'npc_elder',
  elias: 'npc_plain',
  mira: 'npc_long',
  talia0: 'npc_long',
  kira: 'npc_long',
  marena: 'npc_long',
  varga: 'npc_long',
  nerea: 'npc_long',
  pythera: 'npc_long',
  mirag: 'npc_long',
  morrhan: 'npc_elder',
  brann: 'npc_elder',
  mavi: 'npc_long',
  pim: 'npc_plain',
  oke: 'npc_elder',
  sefa: 'npc_long',
  tamo: 'npc_elder',
  hadra: 'npc_plain',
  ida: 'npc_long',
  mara: 'npc_long',
  greta: 'npc_long',
  vera: 'npc_long',
  fenja: 'npc_long',
  lienne: 'npc_long',
  kasimir: 'npc_plain',
  bodo: 'npc_elder',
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

/** Mika, die Dorfkatze (sitzend, Schwanz in zwei Stellungen). */
const CAT = [
  '..o...o.....',
  '.ooo.ooo....',
  '.owwowwo....',
  '.oogoogo....',
  '.oowwwoo....',
  '..oonoo...o.',
  '..oooooo..o.',
  '.oOoooOoo.o.',
  '.oOoooOooo..',
  '.owwoowwo...',
];
const CAT_B = CAT.map((r, i) =>
  i === 5 ? '..oonoo.....' : i === 6 ? '..oooooo....' : i === 7 ? '.oOoooOoooo.' : r,
);
const CAT_PAL = { o: '#e8954a', O: '#b8662a', w: '#fff3e0', g: '#5fbf55', n: '#e07a8a' };

/** Der Buschgeist: ein kleines Blättchen mit Augen. */
const SPRITE_BUSH = [
  '....LL....',
  '...LllL...',
  '..LlllLL..',
  '.LlwlwllL.',
  '.LlelellL.',
  '.LllllllL.',
  '..LllllL..',
  '...L..L...',
];
const BUSH_PAL = { L: '#2f8a3a', l: '#6fd06a', w: '#ffffff', e: '#1d2a3a' };

/** Doggo als Welpe in der Falle (seitlich, nach rechts, zwei Laufbilder). */
const WOLF = [
  '...........G.G..',
  '...........ggg..',
  'G.........ggegg.',
  'gG.......gggwwgn',
  '.gggggggggggww..',
  '..gggggggggg....',
  '..gwwwwwwwgg....',
  '..gg.gg..gg.gg..',
  '..gg.g....g..g..',
  '..G..G....G..G..',
];
const WOLF_B = WOLF.map((r, i) =>
  i === 8 ? '...g..g...g.g...' : i === 9 ? '...G..G...G.G...' : r,
);
const WOLF_PAL = { g: '#b07a44', G: '#7a4f2a', w: '#ecd0a2', e: '#1a1a20', n: '#1a1210' };

export function definePeople() {
  defineSprite('wolf_0', WOLF, WOLF_PAL);
  defineSprite('wolf_1', WOLF_B, WOLF_PAL);
  defineSprite('cat_0', CAT, CAT_PAL);
  defineSprite('cat_1', CAT_B, CAT_PAL);
  defineSprite('bushspirit', SPRITE_BUSH, BUSH_PAL);
  defineSprite('npc_plain', VILLAGER, PAL);
  defineSprite('npc_long', LONGHAIR, PAL);
  defineSprite('npc_elder', ELDER, PAL);
}
