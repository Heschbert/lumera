/** Pixel-Art des Helden Lio: drei Ansichten mit je drei Laufbildern. */
import { defineSprite } from '../sprites.js';
import { withTail } from './util.js';

export const HERO_PAL = {
  h: '#8a5426', // Haar
  H: '#b8783e', // Haar hell
  k: '#5e3518', // Haar dunkel
  s: '#f6cda6', // Haut
  S: '#dca07c', // Haut Schatten
  e: '#1d2a3a', // Augen
  w: '#ffffff', // Lichtpunkt Auge
  o: '#ff7a2c', // Schal
  O: '#c8501a', // Schal dunkel
  t: '#22bfae', // Umhang
  T: '#11807a', // Umhang dunkel
  u: '#7ef0de', // Umhang hell
  b: '#6b3d1c', // Gürtel
  y: '#ffd24a', // Schnalle / Laterne
  p: '#3a3550', // Hose
  f: '#4a2a18', // Stiefel
};

const DOWN = [
  '................',
  '.....hhhhhh.....',
  '....hHHhhhhk....',
  '...hHhhhhhhhk...',
  '...hhhhhhhhhk...',
  '...hhsshhsshk...',
  '...hssssssssk...',
  '...hsewsswesh...',
  '...hSssssssSh...',
  '....SssssssS....',
  '....oooooooo....',
  '...tOooooooOt...',
  '..ttuttttttTTt..',
  '..stuttttttTTs..',
  '..sTbbbbybbbTs..',
  '...tuttttttTT...',
  '...TTttttttTT...',
  '....ppp..ppp....',
  '....fff..fff....',
  '....fff..fff....',
];

const UP = [
  '................',
  '.....hhhhhh.....',
  '....hhhhhhhk....',
  '...hhHhhhhhhk...',
  '...hHhhhhhhhk...',
  '...hhhhhhhhhk...',
  '...hhhhhhhhhk...',
  '...khhhhhhhhk...',
  '...kkhhhhhhkk...',
  '....SkkkkkkS....',
  '....oooooooo....',
  '...ttooooooTt...',
  '..tuttttOtTTTt..',
  '..stuttOOtTTTs..',
  '..sTbbbbbbbbTs..',
  '...tutttOttTT...',
  '...TTttttttTT...',
  '....ppp..ppp....',
  '....fff..fff....',
  '....fff..fff....',
];

const SIDE = [
  '................',
  '......hhhhh.....',
  '.....hHHhhhh....',
  '....hHhhhhhhh...',
  '....hhhhhhhhh...',
  '....khhhhhsss...',
  '....khhhhssws...',
  '....kkhhhsses...',
  '.....kkhSsssss..',
  '......kSsssS....',
  '.....oooooo.....',
  '...OOottttyt....',
  '..O..utttttt....',
  '.....uttttTs....',
  '.....bbbbyyb....',
  '.....ttttTT.....',
  '.....TTttTT.....',
  '......pp.pp.....',
  '......ff.ff.....',
  '......ff.fff....',
];

const STEP_A = ['....ppp..ppp....', '....fff..ppp....', '.........fff....'];
const STEP_B = ['....ppp..ppp....', '....ppp..fff....', '....fff.........'];
const SIDE_A = ['.....ppp.pp.....', '....ff...ff.....', '....ff....ff....'];
const SIDE_B = ['......pp.ppp....', '......ff..fff...', '.....ff.........'];

export function defineHero() {
  const def = (n, r) => defineSprite(n, r, HERO_PAL);
  def('hero_down_0', DOWN);
  def('hero_down_1', withTail(DOWN, STEP_A));
  def('hero_down_2', withTail(DOWN, STEP_B));
  def('hero_up_0', UP);
  def('hero_up_1', withTail(UP, STEP_A));
  def('hero_up_2', withTail(UP, STEP_B));
  def('hero_side_0', SIDE);
  def('hero_side_1', withTail(SIDE, SIDE_A));
  def('hero_side_2', withTail(SIDE, SIDE_B));
}
