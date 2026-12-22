/**
 * Zeitkristall-Räume der Epochen-Dungeons (#89). Seit v3.5 hat jeder dieser Dungeons einen eigenen Aufbau mit
 * Zeitwerkzeug in dungeons.js; die ruhigen Kristallräume sind geblieben.
 */

/**
 * Zeitkristalle (#89): Kristalle auf Inseln hinter Abgründen erlöschen nach `timed` Sekunden wieder;
 * nur wer alle schnell nacheinander mit Pfeil oder Wendeflügel trifft, löst das Rätsel (game/tools.js).
 */
export const TIMED = (m, l) => ({
  chest: 's50',
  l,
  pz: 'crystal',
  timed: 5,
  pzNeed: 'bow|boomerang',
  pzChest: 'shard',
  m,
});
export const CRY_MAPS = {
  V1: [
    '.............',
    '.OOO.....OOO.',
    '.OCO.....OCO.',
    '.OOO.....OOO.',
    '.............',
    '.OOO.....OOO.',
    '.OCO..%..OCO.',
    '.OOO.....OOO.',
    '.............',
  ],
  V2: [
    '.............',
    '.OOO.....OOO.',
    '.OCO.....OCO.',
    '.OOO.....OOO.',
    '.............',
    '..%..........',
    '...OOO.OOO...',
    '...OCO.OCO...',
    '...OOO.OOO...',
  ],
  V3: [
    '.............',
    'OOO.......OOO',
    'OCO.......OCO',
    'OOO.......OOO',
    '.............',
    '.............',
    '.....%.......',
    '.OOO.....OOO.',
    '.OCO.....OCO.',
  ],
  V4: [
    '...OOO.OOO...',
    '...OCO.OCO...',
    '...OOO.OOO...',
    '.............',
    '.............',
    '.OOO.....OOO.',
    '.OCO..%..OCO.',
    '.OOO.....OOO.',
    '.............',
  ],
  V5: [
    '.............',
    '.OOO.........',
    '.OCO.........',
    '.OOO.....OOO.',
    '.........OCO.',
    '..%......OOO.',
    '.............',
    '....OOO......',
    '....OCO......',
  ],
};
