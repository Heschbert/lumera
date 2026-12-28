/** Pixel-Art der normalen Gegner. Farbvarianten pro Region über Paletten-Tausch. */
import { defineSprite } from '../sprites.js';
import { withRows, withTail } from './util.js';

const SLIME_PAL = {
  g: '#5ad06a',
  G: '#2a8a44',
  d: '#1d5e34',
  l: '#a8f0a0',
  w: '#ffffff',
  e: '#10201a',
};
/** Farbvarianten für Schleime je Region. */
export const SLIME_SWAPS = {
  moss: null,
  dune: { g: '#f0b048', G: '#b8742a', d: '#7a4a1a', l: '#ffe2a0' },
  tide: { g: '#58b8f0', G: '#2a74b8', d: '#1a4a7a', l: '#b8e8ff' },
  ash: { g: '#b070e0', G: '#6e3aa8', d: '#40206a', l: '#e2c0ff' },
  frost: { g: '#d8f0ff', G: '#8ac0e0', d: '#4a7aa0', l: '#ffffff' },
  sky: { g: '#f0b0e0', G: '#b070b0', d: '#6a3a7a', l: '#ffe0f8' },
  bog: { g: '#8aa040', G: '#5a6a28', d: '#2e3a14', l: '#c8d890' },
  ruin: { g: '#c0a080', G: '#8a6a4a', d: '#4a3a2a', l: '#f0dcc0' },
  stone: { g: '#9a8a5a', G: '#6a5a3a', d: '#3a3020', l: '#d0c090' },
  mammoth: { g: '#9a8a5a', G: '#6a5a3a', d: '#3a3020', l: '#d0c090' },
  anti: { g: '#a0b050', G: '#6a7a30', d: '#3a4418', l: '#d8e090' },
  labyr: { g: '#a0b050', G: '#6a7a30', d: '#3a4418', l: '#d8e090' },
  sea: { g: '#40c0b0', G: '#208a80', d: '#104a48', l: '#a0f0e0' },
  nebel: { g: '#40c0b0', G: '#208a80', d: '#104a48', l: '#a0f0e0' },
  steam: { g: '#8a9a50', G: '#5a6a30', d: '#2e3818', l: '#c8d890' },
  mine: { g: '#8a9a50', G: '#5a6a30', d: '#2e3818', l: '#c8d890' },
  elec: { g: '#6ac8ff', G: '#2a7ad0', d: '#163a6a', l: '#d0f0ff' },
  plant: { g: '#6ac8ff', G: '#2a7ad0', d: '#163a6a', l: '#d0f0ff' },
  city: { g: '#a0e060', G: '#5aa030', d: '#2a5a18', l: '#e0ffc0' },
  tv: { g: '#a0e060', G: '#5aa030', d: '#2a5a18', l: '#e0ffc0' },
  space: { g: '#b070e0', G: '#7040a8', d: '#381a60', l: '#e8c8ff' },
  reactor: { g: '#b070e0', G: '#7040a8', d: '#381a60', l: '#e8c8ff' },
};

const SLIME = [
  '.....gggg.....',
  '...gglwggg....',
  '..glwwlgggg...',
  '.glllgggggGg..',
  '.glggggggggGg.',
  'ggggeggggeggGg',
  'gggeewgggewgGg',
  'ggggeggggeggGG',
  'GgggggggggggGG',
  'GGgggggggggGGd',
  '.dGGGGGGGGGGd.',
  '..dddddddddd..',
];
const SLIME_SQUASH = [
  '..............',
  '..............',
  '.....ggggg....',
  '...gglwwgggg..',
  '.gglwllgggggG.',
  'ggllgeggggegGg',
  'gggeewgggewgGG',
  'ggggeggggeggGG',
  'GgggggggggggGG',
  'GGgggggggggGGd',
  'dGGGGGGGGGGGGd',
  '.dddddddddddd.',
];

const BAT_PAL = { b: '#3a2a52', B: '#6a54a0', w: '#5a3a7a', W: '#8a64c0', r: '#ff3a4a' };
const BAT_UP = [
  'w..............w',
  'ww............ww',
  'wWw...b..b...wWw',
  '.wWw..bbbb..wWw.',
  '..wWwbrbbrbwWw..',
  '...wwbbBBbbww...',
  '.....bbbbbb.....',
  '......b..b......',
];
const BAT_DOWN = [
  '................',
  '................',
  '......b..b......',
  '......bbbb......',
  '..wwwbrbbrbwww..',
  '.wWWwbbBBbbwWWw.',
  'wWw.wbbbbbbw.wWw',
  'w....w....w....w',
];

const KNIGHT_PAL = {
  a: '#9aa6c4',
  A: '#5a6684',
  L: '#e6ecf8',
  v: '#141020',
  r: '#d23c2a',
  R: '#8a2016',
  b: '#5a3a24',
  y: '#ffd24a',
  f: '#2a2a3a',
  S: '#3a4a7a',
  Z: '#6a7ab0',
};
/** Rüstungsfarben je Region (Ritter). */
export const KNIGHT_SWAPS = {
  moss: null,
  dune: { a: '#c8a070', A: '#8a6440', L: '#f4dcb0', r: '#2a8a8a', R: '#16585a' },
  tide: { a: '#8ab8c8', A: '#4a7a8a', L: '#d8f0f8', r: '#e0b040', R: '#9a7018' },
  ash: { a: '#6a6070', A: '#3a3440', L: '#a89cb0', r: '#ff5a2a', R: '#a02a10' },
  frost: { a: '#c8e0f0', A: '#7aa0c0', L: '#ffffff', r: '#3a7ad0', R: '#1a4a90' },
  sky: { a: '#e8d8a0', A: '#b0985a', L: '#fff8d8', r: '#b070e0', R: '#6a3aa0' },
  bog: { a: '#6a7a4a', A: '#3e4a2a', L: '#a0b078', r: '#d0a030', R: '#8a6a18' },
  ruin: { a: '#a0603a', A: '#6a3a1e', L: '#d89a6a', r: '#4a4a4a', R: '#2a2a2a' },
  steam: { a: '#c8963a', A: '#8a5e20', L: '#f0d080', r: '#5a5a64', R: '#34343c' },
  mine: { a: '#c8963a', A: '#8a5e20', L: '#f0d080', r: '#5a5a64', R: '#34343c' },
  elec: { a: '#9aa0b0', A: '#5a6070', L: '#e0e4f0', r: '#ffc030', R: '#b07a10' },
  plant: { a: '#9aa0b0', A: '#5a6070', L: '#e0e4f0', r: '#ffc030', R: '#b07a10' },
  city: { a: '#e8ecf4', A: '#9aa0ac', L: '#ffffff', r: '#ff40c0', R: '#a02080' },
  tv: { a: '#e8ecf4', A: '#9aa0ac', L: '#ffffff', r: '#ff40c0', R: '#a02080' },
  space: { a: '#f0f4fa', A: '#9aa4b8', L: '#ffffff', r: '#40e0ff', R: '#1a80a0' },
  reactor: { a: '#f0f4fa', A: '#9aa4b8', L: '#ffffff', r: '#40e0ff', R: '#1a80a0' },
};
const KNIGHT_DOWN = [
  '.......rr.......',
  '......rRRr......',
  '.....aaaaaa.....',
  '....aLLaaaaA....',
  '...aLaaaaaaaA...',
  '...aaaaaaaaaA...',
  '...aAvvvvvvAA...',
  '...aaavaavaaA...',
  '....AaaaaaaA....',
  '...rrAAAAAArr...',
  '.SSRaLaaaaaaRr..',
  'SZZSaLaaaaaaaA..',
  'SZySaaaaaaaaaA..',
  'SZZSbbbbybbbAA..',
  '.SS.aaaaaaaaa...',
  '...AaaaaaaaaA...',
  '....aaa..aaa....',
  '....AAA..AAA....',
  '....fff..fff....',
];
const KNIGHT_UP = [
  '.......rr.......',
  '......rRRr......',
  '.....aaaaaa.....',
  '....aLaaaaaA....',
  '...aLaaaaaaaA...',
  '...aaaaaaaaaA...',
  '...aaaaaaaaaA...',
  '...aaaaaaaaaA...',
  '....AAAAAAAA....',
  '...rrRRRRRRrr...',
  '..rRrrrrrrrRrA..',
  '..ArrrrrrrrrRA..',
  '..ArrrrrrrrRRA..',
  '..AARRRRRRRRAA..',
  '....rrrrrrRR....',
  '...ARRRRRRRRA...',
  '....aaa..aaa....',
  '....AAA..AAA....',
  '....fff..fff....',
];
const KNIGHT_SIDE = [
  '......rr........',
  '.....rRRr.......',
  '.....aaaaaa.....',
  '....aLLaaaaA....',
  '...aLaaaaaaaA...',
  '...aaaaaaaaaA...',
  '...aaaaaaavvv...',
  '...Aaaaaaaaav...',
  '....AAaaaaaA....',
  '....rAAAAAA.....',
  '...rRaaaaLaZ....',
  '..rRRaaaaLZZZ...',
  '..rRRaaaaaZyZ...',
  '..rRRbbbbbZZZ...',
  '...RRaaaaaaZ....',
  '.....AaaaaA.....',
  '.....aa..aa.....',
  '.....AA..AA.....',
  '.....ff..fff....',
];
const K_STEP_A = ['....aaa..aaa....', '....AAA..aaa....', '.........fff....'];
const K_STEP_B = ['....aaa..aaa....', '....aaa..AAA....', '....fff.........'];
const K_SIDE_A = ['....aa...aa.....', '....AA...AA.....', '...ff.....fff...'];
const K_SIDE_B = ['......aa.aa.....', '......AA.AA.....', '......fffff.....'];

const ARCHER_PAL = {
  c: '#3f7a3a',
  C: '#24502a',
  l: '#6aa85a',
  s: '#e8c0a0',
  S: '#c4967a',
  e: '#ff5a4a',
  b: '#c4733a',
  B: '#8a4a20',
  q: '#ddd6c8',
  t: '#5a3a24',
  f: '#2a2018',
};
/** Umhangfarben je Region (Bogenschützen). */
export const ARCHER_SWAPS = {
  moss: null,
  dune: { c: '#b87a3a', C: '#7a4a1e', l: '#e0a860' },
  tide: { c: '#3a6aa0', C: '#20406a', l: '#6a9ad0' },
  ash: { c: '#5a3a6a', C: '#341e40', l: '#8a64a0' },
  frost: { c: '#e0f0ff', C: '#8ab0d0', l: '#ffffff' },
  sky: { c: '#c0a0e0', C: '#7a5aa0', l: '#e8d8ff' },
  bog: { c: '#4a6a3a', C: '#2a4020', l: '#7a9a60' },
  ruin: { c: '#8a5a3a', C: '#5a3a20', l: '#b88a60' },
  sea: { c: '#b83a3a', C: '#7a2020', l: '#f0f0f0' },
  mist: { c: '#5c6472', C: '#363c48', l: '#a8b0be' },
};

const WISP_PAL = { w: '#e8fff8', c: '#7fe0d0', C: '#2a9a90', e: '#1a1224', g: '#bffff0' };
const WISP = [
  '....gggg....',
  '..ggwwwwgg..',
  '.gwwccccwwg.',
  '.gwceccecwg.',
  'gwccccccccwg',
  'gwccCCCCccwg',
  '.gwcCccCcwg.',
  '..gcc..ccg..',
  '...c....c...',
  '..c......c..',
];
const WISP_B = [
  '....gggg....',
  '..ggwwwwgg..',
  '.gwwccccwwg.',
  '.gwceccecwg.',
  'gwccccccccwg',
  'gwccCCCCccwg',
  '.gwcCccCcwg.',
  '..gcc..ccg..',
  '..c......c..',
  '...c....c...',
];
const ARCHER_DOWN = [
  '................',
  '......cccc......',
  '.....clcccC.....',
  '....clccccCC....',
  '....cCCCCCCC....',
  '....CsSssSsC....',
  '....CsesseSC....',
  '....CCssssCC....',
  '...cCCCCCCCCc...',
  '..bcclccccCCcb..',
  '.b.cclcccccCc.b.',
  '.b.sccccccccs.b.',
  '.b.CtttttttCC.b.',
  '..bcclcccccCcb..',
  '...ccccccccCC...',
  '...CCcccccCCC...',
  '....ttt..ttt....',
  '....fff..fff....',
];
const ARCHER_UP = [
  '................',
  '......cccc......',
  '.....clcccC.....',
  '....clccccCC....',
  '....ccccccCC....',
  '....ccccccCC....',
  '....CccccccC....',
  '....CCccccCC....',
  '...cCCbBBbCCc...',
  '..cclbqqqbCCc...',
  '..cclBqqqBcCc...',
  '..sclcBqBcCCs...',
  '..CCtttttttCC...',
  '...cclccccCc....',
  '...ccccccccCC...',
  '...CCcccccCCC...',
  '....ttt..ttt....',
  '....fff..fff....',
];
const ARCHER_SIDE = [
  '................',
  '......cccc......',
  '.....clcccC.....',
  '....clcccccC....',
  '....cccccCCC....',
  '....ccccSsss....',
  '....cccCSses....',
  '....CCCCssss....',
  '....cCCCCCC.b...',
  '...cclccccsb....',
  '...cclcccc.qb...',
  '...cclcccc.q.b..',
  '...CCtttttsqb...',
  '...cclcccc.b....',
  '....ccccccb.....',
  '....CCccCC......',
  '.....tt.tt......',
  '.....ff.fff.....',
];
const A_STEP_A = ['....ttt..ttt....', '....fff..ttt....'];
const A_STEP_B = ['....ttt..ttt....', '....ttt..fff....'];

const SCORP_PAL = { c: '#c4502a', C: '#8a2a16', l: '#f08a5a', y: '#ffd24a', e: '#111111' };
const SCORP = [
  '.......CcC......',
  '......Cc.cC.....',
  '.....Cc...yy....',
  '.....Cc...yy....',
  '......Cc........',
  '.cc....cC....cc.',
  'clcc..CccC..cclc',
  'cc.cCccllccCc.cc',
  '.c..ccclcccc..c.',
  '.c.CcceccecC..c.',
  '...cccccccccc...',
  '.C.CcllccllcC.C.',
  'C..CCccccccCC..C',
  '...C.CCccCC.C...',
  '..C...C..C...C..',
  '................',
];
const SCORP_B = withRows(SCORP, 11, [
  'C..CcllccllcC..C',
  '.C.CCccccccCC.C.',
  '..C.CCccccCC.C..',
  '...C..C..C..C...',
]);

// Steinzeit: Säbelzahnkatze (Seitenansicht nach rechts)
const SABER_PAL = {
  o: '#e0a040',
  O: '#a86a20',
  s: '#5a3a1a',
  w: '#ffffff',
  e: '#1a1010',
  b: '#f4dcae',
  n: '#3a2020',
};
const SABER = [
  '..............O.O.',
  '.............ooooo',
  '.O..........ooeoon',
  'O.ooooooooooooooob',
  '.oosoosoosoooooww.',
  'ooosoosoosoooow...',
  'oooooooooooooOw...',
  '.obbbbbbbbbbOO....',
  '..oO.oO...oO.oO...',
  '..oO.oO...oO.oO...',
  '..OO.OO...OO.OO...',
];
const SABER_B = [
  '..............O.O.',
  '.............ooooo',
  '.O..........ooeoon',
  'O.ooooooooooooooob',
  '.oosoosoosoooooww.',
  'ooosoosoosoooow...',
  'oooooooooooooOw...',
  '.obbbbbbbbbbOO....',
  '...oO.oO.oO.oO....',
  '..oO...oOO...oO...',
  '.OO.....OO....OO..',
];

// Dieselbe Katze im Schlaf und mit gehobenem Kopf (Katzenrevier)
const CAT_SLEEP = [
  '...........O.O....',
  '....ooooooooooo...',
  '..oooosoosooooooo.',
  '.oosoosoosoooOOooo',
  'ooosoosoosooooooon',
  'OoobbbbbbboOooowb.',
  '.OOooooooooOoooOO.',
];
const CAT_UP = [
  '..............O.O.',
  '.............ooooo',
  '............ooeoon',
  '....oooooooooooooo',
  '..oooosoosoooooww.',
  '.oosoosoosooooow..',
  'ooosoosoosoooOw...',
  'OoobbbbbbboOooo...',
  '.OOooooooooOoooOO.',
];

// Antike: Wildschwein (Seitenansicht nach rechts)
const BOAR_PAL = {
  h: '#2a1a10',
  d: '#4a2e1e',
  b: '#6e4a32',
  l: '#9a7a5a',
  t: '#f4ecd8',
  e: '#140c08',
  s: '#c08070',
};
const BOAR = [
  '....hhhhhhh.......',
  '..hhbbbbbbbhh..dd.',
  '.hbbbbbbbbbbbbbbd.',
  'hbbbbbbbbbbbbbebbb',
  '.bbbbbbbbbbbbbbbss',
  'dbbbbbbbbbbbbbbtsd',
  'dbbllllllllllbbt..',
  '.dbllllllllllbd...',
  '..dd.dd...dd.dd...',
  '..dd.dd...dd.dd...',
  '..hh.hh...hh.hh...',
];
const BOAR_B = [
  '....hhhhhhh.......',
  '..hhbbbbbbbhh..dd.',
  '.hbbbbbbbbbbbbbbd.',
  'hbbbbbbbbbbbbbebbb',
  '.bbbbbbbbbbbbbbbss',
  'dbbbbbbbbbbbbbbtsd',
  'dbbllllllllllbbt..',
  '.dbllllllllllbd...',
  '...dd.dd.dd.dd....',
  '..dd...ddd...dd...',
  '.hh.....hh....hh..',
];

// Seefahrt: Strandkrabbe
const CRAB_PAL = {
  c: '#e0503a',
  C: '#a02a1a',
  l: '#ff9a7a',
  e: '#1a1010',
  w: '#ffffff',
};
/** Ratte (Industrie). */
const RAT_PAL = {
  f: '#7a6a60',
  F: '#4a3e38',
  l: '#a89890',
  e: '#ff3020',
  n: '#e8a0a0',
  t: '#d89090',
  w: '#f0f0f0',
};
const RAT = [
  '..............',
  '.....ll.......',
  '....lffFF.....',
  '.nfefffffFF...',
  'nffffffffffF..',
  '.FfffffffffFtt',
  '..FFFFFFFFF..t',
  '..F.F...F.F..t',
  '..............',
];
const RAT_B = [
  '..............',
  '.....ll.......',
  '....lffFF.....',
  '.nfefffffFF...',
  'nffffffffffF..',
  '.FfffffffffFtt',
  '..FFFFFFFFF.t.',
  '.F...F.F...F..',
  '..............',
];

const CRAB = [
  '.CC........CC.',
  'CllC......CllC',
  'CccC.w..w.CccC',
  '.CC..e..e..CC.',
  '..CCcccccccC..',
  '.CccllllllccC.',
  '.CcccccccccccC',
  '..C.C.CC.C.C..',
  '.C..C....C..C.',
];
const CRAB_B = [
  '.CC........CC.',
  'CllC......CllC',
  'CccC.w..w.CccC',
  '.CC..e..e..CC.',
  '..CCcccccccC..',
  '.CccllllllccC.',
  '.CcccccccccccC',
  '.C.C..CC..C.C.',
  'C..C......C..C',
];

export function defineEnemies() {
  defineSprite('wisp_0', WISP, WISP_PAL);
  defineSprite('wisp_1', WISP_B, WISP_PAL);
  defineSprite('slime_0', SLIME, SLIME_PAL);
  defineSprite('slime_1', SLIME_SQUASH, SLIME_PAL);
  defineSprite('bat_0', BAT_UP, BAT_PAL, { ay: 6 });
  defineSprite('bat_1', BAT_DOWN, BAT_PAL, { ay: 6 });
  const k = (n, r) => defineSprite(n, r, KNIGHT_PAL);
  k('knight_down_0', KNIGHT_DOWN);
  k('knight_down_1', withTail(KNIGHT_DOWN, K_STEP_A));
  k('knight_down_2', withTail(KNIGHT_DOWN, K_STEP_B));
  k('knight_up_0', KNIGHT_UP);
  k('knight_up_1', withTail(KNIGHT_UP, K_STEP_A));
  k('knight_up_2', withTail(KNIGHT_UP, K_STEP_B));
  k('knight_side_0', KNIGHT_SIDE);
  k('knight_side_1', withTail(KNIGHT_SIDE, K_SIDE_A));
  k('knight_side_2', withTail(KNIGHT_SIDE, K_SIDE_B));
  const a = (n, r) => defineSprite(n, r, ARCHER_PAL);
  a('archer_down_0', ARCHER_DOWN);
  a('archer_down_1', withTail(ARCHER_DOWN, A_STEP_A));
  a('archer_down_2', withTail(ARCHER_DOWN, A_STEP_B));
  a('archer_up_0', ARCHER_UP);
  a('archer_up_1', withTail(ARCHER_UP, A_STEP_A));
  a('archer_up_2', withTail(ARCHER_UP, A_STEP_B));
  a('archer_side_0', ARCHER_SIDE);
  defineSprite('scorp_0', SCORP, SCORP_PAL, { ay: 13 });
  defineSprite('scorp_1', SCORP_B, SCORP_PAL, { ay: 13 });
  defineSprite('saber_0', SABER, SABER_PAL, { ay: 10 });
  defineSprite('saber_1', SABER_B, SABER_PAL, { ay: 10 });
  defineSprite('cat_sleep', CAT_SLEEP, SABER_PAL, { ay: 7 });
  defineSprite('cat_up', CAT_UP, SABER_PAL, { ay: 9 });
  defineSprite('boar_0', BOAR, BOAR_PAL, { ay: 10 });
  defineSprite('boar_1', BOAR_B, BOAR_PAL, { ay: 10 });
  defineSprite('crab_0', CRAB, CRAB_PAL, { ay: 8 });
  defineSprite('crab_1', CRAB_B, CRAB_PAL, { ay: 8 });
  defineSprite('rat_0', RAT, RAT_PAL, { ay: 8 });
  defineSprite('rat_1', RAT_B, RAT_PAL, { ay: 8 });
}
