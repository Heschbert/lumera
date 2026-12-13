/** Pixel-Art der vier Bosse. */
import { defineSprite } from '../sprites.js';
import { withRows } from './util.js';

const GOLEM_PAL = {
  r: '#7a8a70',
  R: '#4e5a48',
  d: '#343c30',
  L: '#a8b49a',
  m: '#5fbf4a',
  M: '#3a8a2e',
  n: '#9ae070',
  y: '#ffe24a',
  Y: '#ff9a2a',
};
const GOLEM = [
  '..........mmmmnm..........',
  '........mmnmmmmmmM........',
  '.......mnmrrrrrrmmM.......',
  '......mmrLLrrrrrrRMm......',
  '......mrLrrrrrrrrrRM......',
  '......rLrryyrrryyrRR......',
  '......rrrryYrrryYrRR......',
  '......rrrrrrrrrrrrRR......',
  '......RrrrRRRRRRrrRd......',
  '..mmm.RRrrrrrrrrrRRd.mmm..',
  '.mnmmmrrrrrrrrrrrrrrmmmMm.',
  'mnrLrrrrLrrrmmmrrrrrrrrRMm',
  'mrLrrrRrLrrrmnmMrrrrRrrrRm',
  'rLrrrRRrrrrrrmMrrrrrRRrrRR',
  'rrrrRRdrrrrrrrrrrrrrdRRrRR',
  'rrrrRd.RrrrrrrrrrrrRd.RrRR',
  'RrrRRd.RrrrrrrrrrrrRd.RRRd',
  'RRRRd..RRrrrrrrrrrRRd..RRd',
  '.RRd...RRRRRRRRRRRRRd..dd.',
  '.......rrrrRd..rrrrRd.....',
  '.......rrrRRd..rrrRRd.....',
  '......RRRRRdd.RRRRRdd.....',
];
const GOLEM_B = withRows(GOLEM, 18, [
  '.RRd...RRRRRRRRRRRRRd..dd.',
  '......rrrrRd....rrrrRd....',
  '......rrrRRd....rrrRRd....',
  '.....RRRRRdd...RRRRRdd....',
]);

const WYRM_PAL = {
  a: '#d8945a',
  A: '#9a5a2a',
  l: '#f4c48a',
  b: '#c4844a',
  m: '#2a0a0a',
  t: '#ffffff',
  y: '#ffe24a',
  s: '#7a4a1e',
};
const WYRM = [
  '.......aaaaaaaa.......',
  '.....aallaaaaaaAA.....',
  '....alla.aaaa.aaAA....',
  '...aala.yy..yy.aaAA...',
  '...aaaa.yy..yy.aaaA...',
  '..aaaaaaaaaaaaaaaaAA..',
  '..aaaaaaaaaaaaaaaaaA..',
  '..aatmmmmmmmmmmmmtaA..',
  '..aamtmmmmmmmmmmtmaA..',
  '..aammmmmmmmmmmmmmaA..',
  '..aamtmmmmmmmmmmtmaA..',
  '..aatmmmmmmmmmmmmtaA..',
  '...aaaaaaaaaaaaaaaA...',
  '...bAbbbbbbbbbbbbAb...',
  '...abbAAbbbbbbAAbba...',
  '...aaaaaaaaaaaaaaaA...',
  '...bbbbbbbbbbbbbbbb...',
  '...aaaaaaaaaaaaaaaA...',
  '...bbbAAbbbbbbAAbbb...',
  '...aaaaaaaaaaaaaaaA...',
  '...bbbbbbbbbbbbbbbb...',
  '...aaaaaaaaaaaaaaaA...',
];

const HYDRA_PAL = {
  t: '#3f9aba',
  T: '#21607a',
  l: '#8ad8ee',
  r: '#ff4a5a',
  w: '#ffffff',
  f: '#e0f4ff',
};
const HYDRA_HEAD = [
  '...tttttt...',
  '..tllttttT..',
  '.tltttttttT.',
  'ttrwtttwrttT',
  'ttrrtttrrttT',
  'tttttttttttT',
  '.tfffffffffT',
  '.TfTfTfTfTT.',
  '..TTTTTTTT..',
];
const HYDRA_BODY = [
  '..........tttttttttttttttttt..........',
  '......ttttlllttttttttttttttttttTT.....',
  '...tttlllltttttttttttttttttttttttTT...',
  '.ttlltttttttttTTTTttttttttTTTTtttttT..',
  'tltttttttttTTTttttttttttttttTTTttttTT.',
  'tttttttTTTtttttttttttttttttttttTTttTTT',
  'TttttTTttttttttttttttttttttttttttTTTTT',
  '.TTTTTTTTttttttttttttttttttttttTTTTTT.',
  '...TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT...',
];

const DIMMER_PAL = {
  c: '#1a1222',
  C: '#2e2240',
  p: '#4a3070',
  m: '#e8e0f0',
  M: '#a89cc0',
  e: '#b06aff',
  y: '#ffd24a',
  Y: '#b88a1a',
};
const DIMMER = [
  '..........y..y..y.........',
  '.........yYyyYyyYy........',
  '.........YyyyyyyyY........',
  '........cccccccccccc......',
  '.......cCCCCCCCCCCCCc.....',
  '......cCcmmmmmmmmmCCc.....',
  '......cCmmmmmmmmmmMCc.....',
  '......cCmmemmmmemmMCc.....',
  '......cCmeemmmmeemMCc.....',
  '......cCmmmmmmmmmmMCc.....',
  '......cCcMmmmmmmMMcCc.....',
  '.....ccCCcMMMMMMccCCcc....',
  '....cCCCCCcccccccCCCCCc...',
  '...cCpCCCCCCCCCCCCCCpCCc..',
  '..cCpCCCCCCCCCCCCCCCCpCc..',
  '..cpCCCCCCCyCCCCCCCCCCpc..',
  '..cCCCCCCCCCCCCCCCCCCCCc..',
  '.mmCCCCCCCCCCCCCCCCCCCCmm.',
  '.mmCCCCCCCCCCCCCCCCCCCCmm.',
  '..cCCCCCCCCCCCCCCCCCCCCc..',
  '..cCCpCCCCCCCCCCCCCCpCCc..',
  '..cCCCCCCCCCCCCCCCCCCCCc..',
  '..ccCCCCCCCCCCCCCCCCCCcc..',
  '...cc.cCC.cCCc.cCC.c.cc...',
  '....c..cc..cc...cc..c.....',
];
const DIMMER_B = withRows(DIMMER, 22, [
  '..ccCCCCCCCCCCCCCCCCCCcc..',
  '..cc.ccCC.cCCc.cCCc.cc....',
  '...c...cc...c...cc...c....',
]);

// Steinzeit: Mammut Grollzahn (Seitenansicht nach rechts)
const MAMMOTH_PAL = {
  b: '#7a4a2a',
  B: '#4e2e18',
  l: '#a8703e',
  t: '#f4ecd8',
  T: '#cfc4a8',
  e: '#140c08',
  w: '#ffffff',
  p: '#d89070',
};
const MAMMOTH = [
  '..........BBBBBBBB..............',
  '.......BBBbbbbbbbbBBB...........',
  '.....BBbbbbllbbbbbbbbBB...BBBB..',
  '....Bbbbbllllbbbbbbbbbbb.BbbbbB.',
  '...Bbbbbllbbbbbbbbbbbbbbbbbllbbb',
  '..Bbbbbbbbbbbbbbbbbbbbbbbbllbbbb',
  '..Bbbbbbbbbbbbbbbbbbbbbbbbbbbebb',
  '.Bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  '.BbbbbbbbbbbbbbbbbbbbbbbBbbbbbbb',
  'BBbbbbbbbbbbbbbbbbbbbbbbBbbbtbbb',
  'BbbbbbbbbbbbbbbbbbbbbbbbbBbttbbb',
  'BbbbbbbbbbbbbbbbbbbbbbbbbBttbbbB',
  'BbBbbbbbbbbbbbbbbbbbbbbbbttbb.bB',
  '.BbBbbbbbbbbbbbbbbbbbbbbtt.bb.bB',
  '.BbbBbbbbbbbbbbbbbbbbbBtt..bb.B.',
  '..BbbbbbbbbbbbbbbbbbbbbTt..bb...',
  '..BBbbbBBbbbbbbbbbBbbbBTtt.bbb..',
  '...BbbbB.BbbbBBbbbBbbbB.Ttt.Bbb.',
  '...BbbbB.BbbbB.BbbbB.bbB..ttt.bb',
  '...BbbbB.BbbbB.BbbbB.bbbB...tt.p',
  '...BbbbB.BbbbB.BbbbB.Bbbb......p',
  '...BBBBB.BBBBB.BBBBB.BBBB.......',
];
const MAMMOTH_B = [
  '..........BBBBBBBB..............',
  '.......BBBbbbbbbbbBBB...........',
  '.....BBbbbbllbbbbbbbbBB...BBBB..',
  '....Bbbbbllllbbbbbbbbbbb.BbbbbB.',
  '...Bbbbbllbbbbbbbbbbbbbbbbbllbbb',
  '..Bbbbbbbbbbbbbbbbbbbbbbbbllbbbb',
  '..Bbbbbbbbbbbbbbbbbbbbbbbbbbbebb',
  '.Bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  '.BbbbbbbbbbbbbbbbbbbbbbbBbbbbbbb',
  'BBbbbbbbbbbbbbbbbbbbbbbbBbbbtbbb',
  'BbbbbbbbbbbbbbbbbbbbbbbbbBbttbbb',
  'BbbbbbbbbbbbbbbbbbbbbbbbbBttbbbB',
  'BbBbbbbbbbbbbbbbbbbbbbbbbttbb.bB',
  '.BbBbbbbbbbbbbbbbbbbbbbbtt.bb.bB',
  '.BbbBbbbbbbbbbbbbbbbbbBtt..bb.B.',
  '..BbbbbbbbbbbbbbbbbbbbbTt..bb...',
  '..BBbbbBBbbbbbbbbbBbbbBTtt.bbb..',
  '..BbbbB..BbbbBBbbbbBbbB.Ttt.Bbb.',
  '.BbbbB....BbbbB.BbbbBbbB..ttt.bb',
  '.BbbbB....BbbbB..BbbbBbbB...tt.p',
  'BbbbB......BbbbB.BbbbBbbbB.....p',
  'BBBBB......BBBBB.BBBBBBBBB......',
];

export function defineBosses() {
  defineSprite('golem_0', GOLEM, GOLEM_PAL);
  defineSprite('golem_1', GOLEM_B, GOLEM_PAL);
  defineSprite('wyrm', WYRM, WYRM_PAL, { ay: 20 });
  defineSprite('hydra_head', HYDRA_HEAD, HYDRA_PAL, { ay: 5 });
  defineSprite('hydra_body', HYDRA_BODY, HYDRA_PAL, { ay: 5 });
  defineSprite('dimmer_0', DIMMER, DIMMER_PAL, { ay: 18 });
  defineSprite('dimmer_1', DIMMER_B, DIMMER_PAL, { ay: 18 });
  defineSprite('mammoth_0', MAMMOTH, MAMMOTH_PAL, { ay: 20 });
  defineSprite('mammoth_1', MAMMOTH_B, MAMMOTH_PAL, { ay: 20 });
}

/** Farbvarianten der Bosse aus Kapitel 2 (gleiche Formen, neue Farben). */
export const BOSS_SWAPS = {
  frostgolem: {
    r: '#9ab8d0',
    R: '#5a7a98',
    d: '#34485c',
    L: '#d8ecf8',
    m: '#bfe6ff',
    M: '#7ab0d8',
    n: '#ffffff',
    y: '#7fe0ff',
    Y: '#3aa0e0',
  },
  moorhydra: { t: '#6a8a3a', T: '#3a5220', l: '#b0d070', r: '#ffd24a', f: '#e8f0c0' },
  stormwyrm: {
    a: '#8a78c8',
    A: '#4e3e8a',
    l: '#c8bcf4',
    b: '#7060b0',
    s: '#2e2058',
    y: '#7fe0ff',
  },
};
