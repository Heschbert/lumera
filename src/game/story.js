/**
 * Kapitel 2 und Nebenaufgaben: Linsen, Tamos Verrat, die Tauschkette,
 * die verirrten Kinder, Branns Kopfgeld und die Leuchtfeuer-Säulen.
 *
 * Fortschritt steht nur im Spielstand (S.flags, S.trade, S.kills, S.beacons,
 * S.lenses); Sichtbarkeit und Ort der Bewohner werden daraus abgeleitet.
 */
import { moment } from '../render/fx.js';
import { npcShown } from '../world/epochs.js';
import { collectBossLoot } from './rooms.js';
import { sfx } from '../audio/audio.js';
import { TS } from '../core/config.js';
import { store } from '../core/save.js';
import { game } from '../core/state.js';
import { burst } from '../entities/combat.js';
import { pick } from './house.js';
import { enterWorld, showBanner, transition } from './flow.js';
import { giveItem } from './items.js';
import { ask, say } from '../ui/dialog.js';

// ---------- Bewohner: sichtbar? wo? ----------

const KIDS = { lina: [43.5, 61.5], bo: [47.5, 61.5], tiki: [49.5, 62.5] };

/** Passt Sichtbarkeit und Ort der Bewohner an den Spielstand an. */
export function syncNpcs(w = game.over) {
  if (!w || !w.npcs) return;
  const f = game.S.flags;
  for (const n of w.npcs) {
    if (n.home === undefined) n.home = [n.x, n.y];
    n.hidden = false;
    if (n.id === 'tamo' && f.tamoGone) n.hidden = true;
    if (KIDS[n.id]) {
      const [x, y] = f['kid_' + n.id] || !f.kidsAsked ? KIDS[n.id] : n.home;
      n.x = x;
      n.y = y;
    }
  }
}

/** Bewohner, die gerade in der Welt stehen. */
export const visibleNpcs = (w = game.world) => w.npcs.filter((n) => npcShown(n, game.S));

// ---------- Tauschkette ----------

/** Gegenstand, den Lio bei Tauschschritt i trägt. */
export const TRADE_ITEMS = [
  '',
  'Silberfisch',
  'Wollschal',
  'Moorlicht',
  'Sternkarte',
  'Wolkenfeder',
];

/** Wer bei welchem Schritt tauscht und was er dazu sagt. */
const TRADE = {
  oke: {
    at: 0,
    lines: [
      'Oke|Heute beißen sie! Hier, nimm diesen Silberfisch.',
      'Oke|Frida oben im Eisgebirge kocht die beste Fischsuppe von Lumera. Sie wird sich freuen.',
    ],
  },
  frida: {
    at: 1,
    lines: [
      'Frida|Ein Silberfisch von Oke? Was für ein Schatz!',
      'Frida|Nimm dafür diesen Wollschal. Die alte Morra im Moor friert sicher in ihrer feuchten Hütte.',
    ],
  },
  morra: {
    at: 2,
    lines: [
      'Morra|Ein Schal … warm wie ein Sommertag. Du bist ein gutes Kind.',
      'Morra|Hier, ein Moorlicht in einem Glas. Quill in der Ruinenstadt sammelt so etwas.',
    ],
  },
  quill: {
    at: 3,
    lines: [
      'Quill|Ein echtes Moorlicht! Damit kann ich endlich die alten Sternkarten lesen.',
      'Quill|Nimm diese Kopie. Nel auf der Wolkenhöhe sucht schon lange nach ihr.',
    ],
  },
  nel: {
    at: 4,
    lines: [
      'Nel|Die Sternkarte! Jetzt finde ich den Weg zurück zu den Sturmvögeln.',
      'Nel|Nimm eine ihrer Federn. Bring sie der Frau am Leuchtturm – sie wird wissen, was sie bedeutet.',
    ],
  },
};

function tryTrade(n) {
  const t = TRADE[n.id];
  if (!t || game.S.trade !== t.at) return false;
  if (n.id === 'oke' && !game.S.items.fins) return false;
  say(t.lines, () => {
    game.S.trade++;
    sfx.chest();
    game.P.hold = { it: 'trade', t: 1.4 };
    say([`|Du erhältst: ${TRADE_ITEMS[game.S.trade]}!`], () => store());
  });
  return true;
}

// ---------- Gespräche ----------

/** Gespräche aus Kapitel 2. Liefert true, wenn das Gespräch hier geführt wurde. */
export function talkStory(n) {
  const S = game.S;
  if (tryTrade(n)) return true;
  if (KIDS[n.id]) return talkKid(n);
  switch (n.id) {
    case 'frida':
      say(
        S.done.frost
          ? ['Frida|Seit die Frostfeste schweigt, singt der Wind wieder. Danke, Lio.']
          : [
              'Frida|Ein Besucher! Selten verirrt sich jemand ins Eisgebirge.',
              'Frida|Die Frostfeste im Norden ist voller Abgründe. Ohne einen Haken kommst du dort nicht weit – aber vielleicht findest du drinnen einen.',
            ],
      );
      return true;
    case 'morra':
      say(
        S.done.bog
          ? ['Morra|Das Moor atmet freier, seit der Grund ruht. Hehe.']
          : [
              'Morra|Der Moorgrund ist dunkel wie eine Neumondnacht.',
              'Morra|Wer dort ein Licht findet, sieht auch die erloschenen Fackeln – und was sich dahinter verbirgt.',
            ],
      );
      return true;
    case 'quill':
      say(
        S.done.ruin
          ? ['Quill|Der Rostkönig ist gefallen! Ich muss das sofort aufschreiben.']
          : [
              'Quill|Die Ruinenhalle war einst die Bibliothek der Leuchtturmwärter.',
              'Quill|Man sagt, ein Reif liegt dort, der seinem Träger die Kraft eines Bären verleiht. Schwere Steine wären dann kein Hindernis mehr.',
            ],
      );
      return true;
    case 'nel':
      say(
        S.done.sky
          ? ['Nel|Der Sturm hat sich gelegt. Von hier oben sieht man ganz Lumera leuchten.']
          : [
              'Nel|Willkommen auf der Wolkenhöhe. Die Himmelsstiege führt zum Sturmwurm.',
              'Nel|Drinnen schweben Kristalle über dem Nichts. Etwas, das fliegt und zurückkehrt, würde sie erreichen.',
            ],
      );
      return true;
  }
  return false;
}

function talkKid(n) {
  const f = game.S.flags,
    key = 'kid_' + n.id;
  // Bis Pim um Hilfe bittet, sind die drei noch zu Hause (#130)
  if (!f.kidsAsked && !f[key]) {
    say([`${n.name}|Pim sagt, die Flammen leuchten schöner als Sterne. Ich will das sehen!`]);
    return true;
  }
  if (f[key]) {
    say([`${n.name}|Zu Hause ist es am schönsten! Danke, Lio.`]);
    return true;
  }
  f[key] = 1;
  syncNpcs();
  store();
  sfx.secret();
  burst(n.home[0] * TS, n.home[1] * TS, '#ffe9a8', 16, 60);
  say([
    `${n.name}|Lio! Ich hab mich verlaufen … Ich wollte nur das Leuchten sehen.`,
    `${n.name}|Ich lauf sofort nach Hause, versprochen!`,
  ]);
  return true;
}

/** Zusätze für Bewohner aus dem Dorf. Liefert true, wenn hier geantwortet wurde. */
export function talkVillageExtra(n) {
  const S = game.S,
    f = S.flags;
  if (n.id === 'pim') {
    const found = Object.keys(KIDS).filter((k) => f['kid_' + k]).length;
    if (!f.kidsAsked && S.done.moss) {
      f.kidsAsked = 1;
      syncNpcs();
      store();
      say([
        'Pim|Lio, hilf mir! Lotti, Bo und Tiki wollten das Licht der Flammen sehen und sind nicht zurückgekommen.',
        'Pim|Lotti ist zu den Bergen im Osten, Bo ins Moor und Tiki in die alte Stadt im Süden. Bitte such sie!',
      ]);
      return true;
    }
    if (f.kidsAsked && !f.kidsDone) {
      if (found < 3) {
        say([
          `Pim|Hast du sie gefunden? (${found}/3) Lotti im Osten, Bo im Moor, Tiki in den Ruinen.`,
        ]);
        return true;
      }
      f.kidsDone = 1;
      say(['Pim|Alle wieder da! Du bist der Beste. Hier – das hab ich am Strand gefunden.'], () =>
        giveItem('hp'),
      );
      return true;
    }
    return false;
  }
  if (n.id === 'brann' && S.items.sword && S.done.moss) {
    if (!f.bounty) {
      f.bounty = 1;
      store();
      say([
        'Brann|Seit die Flammen fehlen, wimmelt es draußen von Ungeheuern. Ich setze ein Kopfgeld aus.',
        'Brann|Besiege 30 von ihnen, dann reden wir. Und wenn du je einen Rostritter in der Ruinenstadt triffst – der ist mir besonders viel wert.',
      ]);
      return true;
    }
    const rewards = [
      ['b1', S.kills >= 30, 'ore', 'Brann|30 Ungeheuer! Hier, Gluterz für Hadras Esse.'],
      [
        'b2',
        f.wardenDown,
        'shard',
        'Brann|Der Rostritter ist besiegt? Unglaublich! Nimm diesen Splitter.',
      ],
      [
        'b3',
        S.kills >= 80,
        'hp',
        'Brann|80! Lumera ist sicherer dank dir. Das hier hab ich lange aufbewahrt.',
      ],
    ];
    for (const [k, ok, it, line] of rewards) {
      if (!f[k] && ok) {
        f[k] = 1;
        say([line], () => giveItem(it));
        return true;
      }
    }
    if (!f.b3 && Math.random() < 0.5) {
      say([`Brann|Kopfgeld: ${S.kills} Ungeheuer besiegt. Weiter so!`]);
      return true;
    }
    return false;
  }
  if (n.id === 'ysolde' && S.trade === 5) {
    S.trade = 6;
    say(
      [
        'Ysolde|Eine Feder der Sturmvögel … Die hat Aldo früher immer am Leuchtturm gesammelt.',
        'Ysolde|Aldo? Er war Wärter hier, lange vor dir. Nimm das. Er hätte gewollt, dass du es bekommst.',
      ],
      () => giveItem('hp'),
    );
    return true;
  }
  if (n.id === 'tamo' && f.sealSeen && !f.tamoGone) {
    say(
      [
        'Tamo|Du hast das Siegel gesehen. Ich war Aldos Lehrling – des letzten Wärters, den ihr heute den Verlöscher nennt.',
        'Tamo|Ich habe dich zum Tor geschickt, damit er dich prüfen kann. Und das Siegel habe ich gesetzt.',
        'Tamo|Vier Linsen brechen es. Sie liegen dort, wo das alte Licht hingeweht wurde: Eis, Moor, Ruinen und Wolken.',
        'Tamo|Ob du sie findest, liegt nicht mehr bei mir. Leb wohl, Lio.',
      ],
      () => {
        f.tamoGone = 1;
        burst(n.x * TS, n.y * TS, '#8a6aff', 24, 80);
        sfx.secret();
        syncNpcs();
        store();
      },
    );
    return true;
  }
  return false;
}

/** Zusätzliche Hinweise von Ysolde in Kapitel 2. */
export function ysoldeHint() {
  const S = game.S;
  if (S.flags.c0_night && !(S.done.dune && S.done.tide))
    return pick('ysolde_fires', [
      'Der Strudel hat Vorrang, Lio. Aber wenn du einmal Luft hast: Im Dünengewölbe und im Gezeitenschrein sind die Leuchtfeuer aus. Jedes, das wieder brennt, gibt Lumera Farbe zurück.',
      'Die Leute im Dorf vergessen Dinge. Kleine Dinge. Erst den Namen ihres Hundes, dann den der Nachbarn.',
      'Mira hat heute aufs Meer gezeigt. Einfach so. Das hat sie lange nicht getan.',
    ]);
  if (!S.flags.gate) return null;
  // Der Turm ist bezwungen: kein Auftrag mehr (#49), nur noch Rückblick
  if (S.done.ash)
    return 'Der Turm im Norden ist still geworden, und das Leuchtfeuer brennt. Das haben wir dir zu verdanken, Lio.';
  if (S.lenses >= 4)
    return 'Vier Linsen! Geh zum Aschenturm, Lio. Das Siegel wird brechen – und dann bring Aldo nach Hause.';
  if (S.flags.sealSeen)
    return `Ein Schattensiegel? Die vier Linsen des alten Leuchtturms könnten es brechen. Du hast ${S.lenses} von 4. Jede liegt in einer alten Halle. Das Eisgebirge erreichst du über den See im Nordosten, das Moor mit einem Haken.`;
  // Zeitpunkt (Review-Vorschlag 12): nichts davon drängt
  if (S.flags.c0_night)
    return 'Der Aschenturm im Norden läuft dir nicht davon, Lio. Was dort haust, wächst nur mit dir. Geh erst durch den Strudel, und wenn du zwischen zwei Reisen Luft brauchst: Die alten Hallen warten.';
  return null;
}

// ---------- Linsen ----------

const LENS_MEMORY = [
  'In der Linse flackert ein Bild: Ein junger Wärter poliert die Linsen des Leuchtturms. Sein Name ist Aldo.',
  'Ein zweites Bild: Sturm. Ein Schiff zerschellt an den Klippen – das Licht war erloschen, Aldo war eingeschlafen.',
  'Ein drittes Bild: Das Dorf wendet sich von Aldo ab. Er schwört, dass nie wieder jemand von einem Licht abhängen soll.',
  'Das letzte Bild: Aldo allein im Aschenturm, umgeben von Schatten. Aus dem Wärter wurde der Verlöscher.',
];

/** Linse aufgehoben: Dungeon gilt als geschafft, Erinnerung zeigen, zurück zur Oberwelt. */
export function gotLens() {
  const id = game.world.id;
  moment('flame');
  game.S.done[id] = true;
  const loot = collectBossLoot();
  game.S.hp = game.S.max;
  giveItem('lens', () => {
    const n = game.S.lenses;
    const lines = [...loot, '|' + LENS_MEMORY[Math.min(3, n - 1)]];
    if (n >= 4)
      lines.push(
        '|Alle vier Linsen! Das Schattensiegel im Aschenturm wird ihnen nicht standhalten.',
      );
    say(lines, () =>
      transition(() => {
        const en = game.over.ent.find((e) => e.d === id);
        enterWorld(game.over, en.x + 0.5, en.y + 1.6, 0);
        if (n >= 4) showBanner('Vier Linsen');
        store();
      }),
    );
  });
  store();
}

// ---------- Leuchtfeuer-Säulen ----------

/** A an einer Säule: entzünden oder reisen. */
export function useBeacon(tx, ty) {
  const w = game.over;
  if (game.world !== w || !w.beacons) return false;
  const b = w.beacons.find((b) => b.x === tx && b.y === ty);
  if (!b) return false;
  const S = game.S;
  if (!S.beacons[b.id]) {
    S.beacons[b.id] = 1;
    store();
    sfx.flame();
    burst((tx + 0.5) * TS, ty * TS, '#7fe0ff', 30, 90);
    say([
      `|Die Leuchtfeuer-Säule „${b.name}“ brennt wieder!`,
      '|An jeder brennenden Säule kannst du zu einer anderen reisen.',
    ]);
    return true;
  }
  const lit = w.beacons.filter((o) => S.beacons[o.id] && o !== b);
  if (!lit.length) {
    say(['|Die Säule brennt. Entzünde weitere, um zwischen ihnen zu reisen.']);
    return true;
  }
  ask('Leuchtfeuer', 'Wohin möchtest du reisen?', [...lit.map((o) => o.name), 'Bleiben'], (k) => {
    const to = lit[k];
    if (!to) return;
    transition(() => {
      enterWorld(w, to.x + 0.5, to.y + 1.5, 0);
      S.pos = { x: to.x + 0.5, y: to.y + 1.5 };
      store();
    });
  });
  return true;
}
