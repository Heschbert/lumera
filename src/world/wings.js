/**
 * Ostflügel: Jeder Dungeon außer dem Aschenturm bekommt eine zusätzliche Spalte
 * (x = 3) mit einem Rätselraum und einem Kampfraum, in dem der große Schlüssel
 * liegt. Die Bosstür braucht dafür den großen Schlüssel; wo der bisher lag,
 * gibt es jetzt einen kleinen Schlüssel, der die Tür zum Flügel öffnet.
 *
 * `patch` ändert bestehende Einträge: `doors` ersetzt Türen (alt → neu),
 * `items` tauscht den Inhalt eines Raums (chest/clear/pzChest).
 */
export const WINGS = {
  moss: {
    doors: ['2,1>3,1:l', '3,1>3,0:q'],
    patch: { doors: { '1,1>1,0:l': '1,1>1,0:k' } },
    rooms: {
      '3,1': {
        e: ['slime', 'bat'],
        pz: 'plates',
        m: [
          '.............',
          '.............',
          '..B.......B..',
          '.....S.S.....',
          '.............',
          '.S.........S.',
          '...._...._...',
          '.............',
          '.............',
        ],
      },
      '3,0': { e: ['knight', 'slime', 'slime'], clear: 'bkey', shut: 1, l: 'pillars' },
    },
  },
  dune: {
    doors: ['2,1>3,1:l', '3,1>3,0:q'],
    patch: { doors: { '1,1>1,0:l': '1,1>1,0:k' } },
    rooms: {
      '3,1': {
        e: ['scorp'],
        pz: 'plates',
        m: [
          '.............',
          '...._...._...',
          '.............',
          'OOOOOOOOOOOOO',
          '.............',
          '...B.....B...',
          '......B......',
          '.............',
          '.............',
        ],
      },
      '3,0': { e: ['knight', 'scorp', 'archer'], clear: 'bkey', shut: 1, l: 'statues' },
    },
  },
  tide: {
    doors: ['2,2>3,2:o', '3,2>3,1:q'],
    patch: { doors: { '1,1>1,0:e': '1,1>1,0:k' } },
    rooms: {
      '3,2': {
        e: ['bat', 'bat'],
        pz: 'crystal',
        pzNeed: 'bow',
        m: [
          '.............',
          '..OOO...OOO..',
          '..OCO...OCO..',
          '..OOO...OOO..',
          '.............',
          '.............',
          '....OOOOO....',
          '....OOCOO....',
          '....OOOOO....',
        ],
      },
      '3,1': { e: ['knight', 'archer', 'archer'], clear: 'bkey', shut: 1, l: 'pillars' },
    },
  },
  frost: {
    doors: ['2,1>3,1:l', '3,1>3,0:q'],
    patch: { items: { '0,0': 'key' } },
    rooms: {
      '3,1': {
        e: ['bat', 'archer'],
        pz: 'crystal',
        pzNeed: 'hook|bow',
        m: [
          '.............',
          '.OOO.....OOO.',
          '.OCO.....OCO.',
          '.OOO.....OOO.',
          '.............',
          '.............',
          '...S.OOO.S...',
          '.....OCO.....',
          '.....OOO.....',
        ],
      },
      '3,0': { e: ['knight', 'knight', 'slime'], clear: 'bkey', shut: 1, l: 'pillars' },
    },
  },
  bog: {
    doors: ['2,1>3,1:l', '3,1>3,0:q'],
    patch: { items: { '0,0': 'key' } },
    rooms: {
      '3,1': {
        e: ['wisp', 'wisp'],
        pz: 'torches',
        pzNeed: 'lantern',
        dark: 1,
        m: [
          '.............',
          '.t.........t.',
          '.............',
          '....OOOOO....',
          '....O...O....',
          '....OOOOO....',
          '.............',
          '.t.........t.',
          '.............',
        ],
      },
      '3,0': { e: ['knight', 'scorp', 'wisp'], clear: 'bkey', shut: 1, l: 'pillars' },
    },
  },
  ruin: {
    doors: ['2,1>3,1:l', '3,1>3,0:q'],
    patch: { items: { '0,0': 'key' } },
    rooms: {
      '3,1': {
        e: ['archer'],
        pz: 'plates',
        pzChest: 'hp',
        m: [
          '.............',
          '..._.....R...',
          '.....B.......',
          '..RRR...RRR..',
          '.............',
          '..B.......B..',
          '..RRR...RRR..',
          '.............',
          '...._..._....',
        ],
      },
      '3,0': { e: ['warden'], clear: 'bkey', shut: 1, l: 'pillars' },
    },
  },
  sky: {
    doors: ['2,1>3,1:l', '3,1>3,0:q'],
    patch: { items: { '2,1': 'key' } },
    rooms: {
      '3,1': {
        e: ['wisp', 'archer'],
        pz: 'crystal',
        pzNeed: 'boomerang|bow|hook',
        m: [
          '.............',
          '.S.........S.',
          '...OOO.OOO...',
          '...OCO.OCO...',
          '...OOO.OOO...',
          '.............',
          '.OOO.....OOO.',
          '.OCO.....OCO.',
          '.OOO.....OOO.',
        ],
      },
      '3,0': { e: ['knight', 'archer', 'wisp', 'bat'], clear: 'bkey', shut: 1, l: 'statues' },
    },
  },
};

/** Hängt die Flügel an die Dungeon-Daten an (einmal beim Laden des Moduls). */
export function addWings(DUN) {
  for (const id in WINGS) {
    const d = DUN[id],
      wg = WINGS[id];
    d.gw = Math.max(d.gw, 4);
    for (const [from, to] of Object.entries(wg.patch.doors || {})) {
      const i = d.doors.indexOf(from);
      if (i < 0) throw new Error(`Flügel ${id}: Tür ${from} fehlt`);
      d.doors[i] = to;
    }
    for (const [k, it] of Object.entries(wg.patch.items || {})) {
      const r = d.rooms[k];
      const f = ['chest', 'clear', 'pzChest'].find((n) => r[n] === 'bkey');
      if (!f) throw new Error(`Flügel ${id}: Raum ${k} hat keinen großen Schlüssel`);
      r[f] = it;
    }
    Object.assign(d.rooms, wg.rooms);
    d.doors.push(...wg.doors);
  }
}
