/**
 * Kapitel 6 „Neonnacht“ in Lumen City: Die Läuferin Kira zieht Lio vor einer
 * Drohne in Sicherheit und kommt mit. Glitch löscht Menschen aus Fotos und
 * Erinnerungen. Im Museum ist Lios ganze Reise ausgestellt, und Brick verrät,
 * wer er wirklich ist. Im Fernsehturm entscheidet Lio über Sven Kahl, und
 * Brick opfert sich. Dazu Kemals Imbiss, Mias Selfie und das Terminal.
 */
import { shop, small } from './shop.js';
import { playScene, sfx } from '../audio/audio.js';
import { beat, fadeActor, stopGlide } from './beat.js';
import { store } from '../core/save.js';
import { choose, consequence } from './choices.js';
import { game } from '../core/state.js';
import { setTile } from '../render/chunks.js';
import { ask, say } from '../ui/dialog.js';
import { openMinigame } from '../ui/minigames.js';
import { cityAt } from '../world/city.js';
import { FO } from '../world/tiles.js';
import { pick } from './house.js';
import { gossip, news } from './gossip.js';
import { heal, stat } from './progress.js';
import { ally, joinCompanion } from './companions.js';
import { diaryPage } from './diary.js';
import { payPrice, priceHint } from './memory.js';
import { MORRHAN, stage, bossStage, askIf } from './stage.js';
import { doorFx } from './rooms.js';
import { RH, RW, TS } from '../core/config.js';
import { burst, floatTxt, hurtPlayer } from '../entities/combat.js';

const LINES = {
  tom: [
    'Tom|Taxi gefällig? Geht gerade nicht. Das Navi schickt mich dauernd in den Fluss. Wir haben gar keinen Fluss.',
    'Tom|Die Ampeln blinken heute alle gleichzeitig. Rot, Grün, Gelb, Pink. Pink gab es früher nicht.',
    'Tom|Früher fuhr man Kutsche, dann Straßenbahn, jetzt Auto. Bald fliegen wir, sagt meine Tochter.',
  ],
  erna: [
    'Erna|Ich bin Erna, 84 Jahre. Mein Enkel hat mir ein Telefon geschenkt, das alles kann. Außer still sein.',
    'Erna|Früher hatte die ganze Straße ein Telefon. Beim Fernmeldeamt. Da musste man noch nett sein zum Fräulein.',
    'Erna|Junger Mann, Sie sehen aus wie aus einem alten Märchenbuch. Das ist ein Kompliment.',
  ],
  brick: [
    'Brick|Endlich! Hochhäuser, Neonlicht, Handys! Ich bin fast zu Hause. Nur der Club fehlt noch.',
    'Brick|Mein Telefon hat hier sogar Empfang. Einen Balken. Den nehme ich.',
    'Brick|Der Imbiss hat bis drei Uhr nachts offen. Ich sage ja: fast wie zu Hause.',
    'Brick|Die Leute hier starren alle auf kleine Bildschirme. Ich trage Sonnenbrille, damit ich nicht auch anfange.',
  ],
};

/** Gespräche der Moderne. Liefert true, wenn hier geantwortet wurde. */
export function talkCity(n) {
  const f = game.S.flags;
  if (n.id === 'lina') return (talkLina(), true);
  if (n.id === 'brick') return (talkBrick(), true);
  if (n.id === 'kemal') return (talkKemal(), true);
  if (n.id === 'mia') return (talkMia(), true);
  if (f.brick_dead && GLASSES[n.id] && wearsGlasses()) return (say([GLASSES[n.id]]), true);
  if (LINES[n.id]) return gossip(n.id, LINES[n.id]);
  return false;
}

/** Trägt Lio Bricks Sonnenbrille? */
const wearsGlasses = (S = game.S) => !!S.flags.glassesOn;
/** Was Figuren zu Bricks Sonnenbrille sagen. */
const GLASSES = {
  tom: 'Tom|Coole Brille. Der Große, der hier immer rumstand, hatte genau so eine.',
  erna: 'Erna|Eine Sonnenbrille um Mitternacht? Der große Türsteher hatte auch so eine. So ein netter Mann.',
  jonas:
    'Jonas|Die Brille! Die bau ich in mein Spiel ein. Wer sie trägt, kann nie mehr verloren gehen.',
  ben: 'Ben|Die Brille steht dir. Aber sie ist dir zu groß. Du wächst da noch rein, Junge.',
};

/** Ankunft mitten in der Nacht: Kira zieht Lio vor einer Drohne in Sicherheit. */
export function cityArrive() {
  const f = game.S.flags;
  if (f.ci_arr) return;
  game.shake = 0.3;
  say(
    [
      '|Du bist in einer modernen Großstadt. Es ist Nacht. Eine ganze Straße ist grau, aber niemand bemerkt es. Alle schauen auf ihre Handys.',
      '|Eine Drohne sucht mit rotem Licht nach dir. Jemand zieht dich hinter eine Bushaltestelle.',
      'Kira|Runter! Die Drohnen gehören Glitch. Das ist ein Computerprogramm, das Menschen löscht. Erst aus Fotos und Akten, dann erinnert sich keiner mehr an sie.',
      'Kira|Ich bin Kira. Glitch hat meine beste Freundin gelöscht. Ich weiß nicht mal mehr, wie sie hieß. Wenn du Glitch aufhalten willst, komme ich mit.',
    ],
    () => {
      f.ci_arr = 1;
      joinCompanion('kira');
      store();
      say([
        'Kira|Komm erst mit ins Stadtmuseum an der Hauptstraße. Da hängen Bilder von dir. Uralte Bilder!',
      ]);
    },
  );
}

/** Bricks Geheimnis – und danach seine letzten Worte in Lumen City. */
function talkBrick() {
  const S = game.S,
    f = S.flags;
  if (!f.ci_museum || f.ci_brick) {
    if (f.ci_brick)
      return say([
        'Brick|' +
          pick('brick_true', [
            'Schau nicht so. Ich bin immer noch Brick. Nur ein bisschen älter.',
            'Das große Feuer brennt oben im Fernsehturm. Dort wartet auch Glitch. Kira kennt den Weg.',
            'Zweitausendfünfhundert Jahre bin ich alt. Und ich habe immer noch keinen Club eröffnet. Peinlich, oder?',
          ]),
      ]);
    return gossip('brick', LINES.brick);
  }
  f.ci_brick = 1;
  game.S.items.holo = true;
  game.S.sel = 'holo';
  store();
  say([
    'Brick|Ja, der Mann auf dem Bild bin ich. Früher hieß ich Bricius. Ich habe die Wärter gegründet, die auf die großen Feuer aufpassen. Das ist zweitausendfünfhundert Jahre her.',
    'Brick|In mir steckt ein Splitter vom Feuer aus Aurelia. Deshalb sterbe ich nicht. Das Orakel hat mir damals gesagt: Ein Junge wird die Feuer retten. Das bist du.',
    'Brick|Also habe ich auf dich gewartet und dir geholfen, ohne dir etwas zu sagen. Das tut mir leid. Aber ich hab dich wirklich gern.',
    'Brick|Das große Feuer dieser Zeit brennt oben im Fernsehturm. Geh mit Kira vor, ich komme nach. Und nimm das hier: Es macht ein Abbild von dir, das die Kameras täuscht.',
  ]);
}

function talkLina() {
  const S = game.S,
    f = S.flags;
  if (!f.ci_arr) return say(['Lina|Nicht so laut. Die Drohnen hören mit.']);
  if (!f.ci_brick)
    return say([
      'Lina|' +
        pick('lina_glitch', [
          'Ich bin Lina von den Stadtwerken. Glitch hat gestern alle meine Kollegen gelöscht. Nur ich erinnere mich noch an sie.',
          'Sven Kahl hat Glitch programmiert. Er sitzt seit Tagen im Fernsehturm, und niemand kommt an ihn heran.',
          'Im Stadtmuseum an der Hauptstraße gibt es eine Ausstellung über einen Jungen, der aussieht wie du. Geh mal hin.',
        ]),
    ]);
  if (!f.city_code)
    return say([
      'Lina|' +
        pick('lina_code', [
          'Das Terminal steht am Bauzaun im Norden. Ein Punkt heißt: richtige Ziffer an der richtigen Stelle. Ein Kreis: richtige Ziffer, aber falsche Stelle.',
          'Tipp: Fang mit 1 2 3 an. Dann weißt du, wie viele davon im Code sind.',
        ]),
    ]);
  if (!S.done.tv)
    return say([
      'Lina|Der Weg ist frei! Der Fernsehturm steht im Norden. Glitch ist dort oben, und das große Feuer auch.',
    ]);
  if (!f.city_end) return cityFinale();
  say([
    'Lina|' +
      pick('lina_end', [
        'Die Leute schauen wieder hoch von ihren Handys. Zum ersten Mal seit Jahren.',
        f.sven_saved
          ? 'Sven arbeitet jetzt bei uns. Glitch hilft ihm. Es sortiert Fotos und findet Vermisste.'
          : 'Svens Schwester war gestern hier und hat nach ihm gefragt. Ich wusste nicht, was ich sagen soll.',
        'Brick hat mir mal einen Kaffee ausgegeben und gesagt, er ist zweitausend Jahre alt. Ich dachte, das ist ein Witz.',
      ]),
  ]);
}

/** Lio benutzt das Terminal am Bauzaun. */
export function cityTerminal() {
  const f = game.S.flags;
  if (f.city_code)
    return say([
      '|Auf dem Bildschirm steht: „ZUGANG GEWÄHRT. Schönen Tag noch!“ Darunter ein Smiley.',
    ]);
  if (!f.ci_brick)
    return say([
      '|Ein Terminal mit Tastenfeld: „CODE EINGEBEN“. Kira hält dich zurück. „Noch nicht. Erst will ich wissen, wer dieser Brick wirklich ist.“',
    ]);
  if (!game.S.cleared['city:kameras:pz'])
    return say([
      'Kira|Halt! Drei Kameras zeigen genau hierher. Schalte sie erst aus. Die Schränke dafür stehen auf dem Platz westlich der Videowand. Nimm dein Abbild.',
    ]);
  ask(
    'Terminal',
    'Das Terminal will einen Code. Er hat drei Ziffern von 1 bis 6. Knacken?',
    ['Code knacken', 'Später'],
    (k) => {
      if (k === 0) openMinigame('code', codeDone);
    },
  );
}

/** Code geknackt: der Bauzaun fährt zur Seite. */
function codeDone() {
  const S = game.S;
  S.flags.city_code = 1;
  sfx.flame();
  game.shake = 0.2;
  store();
  say([
    '|Der Bauzaun bleibt zu! Aber neben dir geht ein Rollladen hoch: der Eingang zur gesperrten U-Bahn.',
    'Kira|Glitch will uns da unten haben. Egal. Die U-Bahn fährt direkt zum Fernsehturm.',
  ]);
}

/**
 * Morrhans Angebot vor dem Fernsehturm (Story S2): das Amulett gegen Mira. Wer annimmt, dem schlägt Brick es
 * aus der Hand – und wird getroffen (`ci_deal`). Fest bleibt sein Tod in jedem Fall.
 */
export function morrhanOffer() {
  const S = game.S,
    f = S.flags,
    [x, y] = cityAt(30.5, 13.6);
  const girl = {
    id: 'miraV',
    name: 'Mira',
    col: '#c8566a',
    hair: '#8a4a22',
    kid: 1,
    x: x + 2.1,
    y: y - 0.9,
  };
  stage(
    {
      x,
      y,
      night: 0.55,
      stay: 1,
      song: 'dread',
      cast: [{ ...MORRHAN, x, y: y - 1.3 }, girl],
    },
    (end) => {
      const mira = game.world.npcs.find((n) => n.id === 'miraV');
      say(
        [
          '|Vor dem Turm wartet Morrhan. Neben ihm steht Mira! Sie ist nicht mehr grau.',
          'Mira|Lio! Da bist du ja! Ich weiß wieder alles!',
          'Morrhan|Gib mir das Amulett mit den Feuern. Dann bleibt deine Schwester gesund. Du musst nicht weiterkämpfen.',
          '|Er sieht Mira an, und seine Hand zittert.',
        ],
        () =>
          ask(
            'Morrhan',
            'Gib mir das Amulett, Junge, und du hast sie zurück.',
            [
              { t: '„Nein.“', tone: 'hart' },
              { t: '„Was passiert dann mit den anderen?“', tone: 'still' },
              { t: 'Ihm das Amulett geben', tone: 'mit' },
            ],
            (k) => {
              f.ci_offer = 1;
              if (k === 2) f.ci_deal = 1;
              choose('ci_offer', k, {
                t: 'Vor dem Fernsehturm bot Morrhan dir einen Tausch an: das Amulett gegen Mira, gesund und mit allen Erinnerungen.',
                k: [
                  'Du hast abgelehnt.',
                  'Du hast gefragt, was mit allen anderen passiert.',
                  'Du wolltest ihm das Amulett geben.',
                ][k],
                tone: ['hart', 'still', 'mit'][k],
                npc: 'morrhan',
              });
              consequence(
                'ci_offer',
                k === 2
                  ? 'Brick hat dich aufgehalten und wurde von Morrhan getroffen. „Nur ein Kratzer“, hat er gesagt.'
                  : 'Die gesunde Mira war nur ein Trugbild von Morrhan. Sie ist verschwunden.',
              );
              store();
              const grey = () => {
                if (mira) ((mira.id = 'miraF'), (mira.col = '#8c8c92'), (mira.hair = '#b4b4b8'));
                burst(girl.x * TS, girl.y * TS, '#9a9aa4', 30, 40, 1.4, 2.5, -20);
                sfx.door();
              };
              const answer = [
                ['Morrhan|Nein? Ich hätte sofort Ja gesagt. Für meine Tochter.'],
                [
                  'Morrhan|Alle anderen vergessen alles. Für immer.',
                  'Morrhan|Meine Tochter Nova war neun, als ich sie verlor. Für sie würde ich das jederzeit tun. Du nicht für deine Schwester?',
                ],
                [
                  '|Du hältst ihm das Amulett hin.',
                  'Brick|LIO! NEIN! Ohne das Amulett vergessen alle alles!',
                  '|Brick schlägt dir das Amulett aus der Hand, bevor Morrhan es nehmen kann. Morrhan trifft ihn in die Seite.',
                ],
              ][k];
              say(answer, () => {
                grey();
                beat(1.3, () =>
                  say(['Mira|Lio …? Wie heiße ich noch …'], () => {
                    if (mira) fadeActor(mira, 0, 1.2);
                    burst(girl.x * TS, girl.y * TS, '#9a9aa4', 40, 60, 1.4, 2.5, -20);
                    beat(1.4, () =>
                      say(
                        [
                          '|Mira löst sich in Staub auf. Sie war nur ein Trugbild. Die echte Mira ist noch in Lumera. Auch Morrhan verschwindet.',
                          k === 2
                            ? 'Brick|Nur ein Kratzer. Sag Kira nichts. Und jetzt hoch mit dir, Kleiner. Das Feuer wartet.'
                            : 'Kira|War das deine Schwester? … Komm. Oben brennt das Feuer. Damit hilfst du ihr wirklich.',
                        ],
                        () => end(),
                      ),
                    );
                  }),
                );
              });
            },
          ),
      );
    },
  );
}

/** Nach Glitch: Sven Kahl und sein Kern, dann Bricks Opfer. */
export function svenScene(done) {
  const S = game.S,
    f = S.flags;
  const kira = ally('kira');
  const opts = [{ t: 'Stein zerschlagen: Sven stirbt, du wirst stärker', tone: 'hart' }];
  if (kira) opts.push({ t: 'Mit Kira Glitch umprogrammieren', tone: 'mit' });
  bossStage(
    [{ id: 'sven', x: 1, pose: 'kneel', core: 1 }, ...(kira ? [{ id: 'kira', x: -3 }] : [])],
    (act) => {
      say(
        [
          '|Glitch ist besiegt. Hinter den Bildschirmen sitzt Sven Kahl, der Glitch programmiert hat. In seiner Brust steckt ein schwarzer Stein von Morrhan.',
          'Sven|Wegen meines Programms hat meine Schwester ihre Arbeit verloren. Sie ist weggezogen und redet nicht mehr mit mir.',
          'Sven|Morrhan hat gesagt: Lösch die Erinnerungen, dann tut es nicht mehr weh. Also lösche ich alles. Auch mich.',
          '|Solange der Stein in ihm steckt, macht Glitch weiter.',
        ],
        () =>
          askIf(
            'Wie hältst du Sven und Glitch auf?' + (kira ? priceHint('sven') : ''),
            opts,
            (k) => {
              f.ci_sven = 1;
              choose('ci_sven', k, {
                t: 'Sven Kahl fühlte sich schuldig. Mit Morrhans schwarzem Stein löschte sein Programm Glitch die Menschen aus der Erinnerung.',
                k:
                  k === 0
                    ? 'Du hast den schwarzen Stein zerschlagen.'
                    : 'Du hast mit Kira Glitch umprogrammiert.',
                tone: k === 0 ? 'hart' : 'mit',
                shadow: k === 0 ? 2 : 0,
                light: k === 1 ? 3 : 0,
                npc: 'sven',
              });
              if (k === 0) {
                f.sven_dead = 1;
                consequence('ci_sven', 'Sven ist tot, und Glitch wurde mit ihm gelöscht.');
              } else {
                f.sven_saved = 1;
                consequence(
                  'ci_sven',
                  'Sven lebt. Glitch sucht jetzt nach Vermissten, statt Menschen zu löschen.',
                );
              }
              store();
              act('sven', {
                core: 0,
                pose: k === 0 ? 'lie' : '',
                ...(k === 0 && { y: 0.2, alpha: 0.6 }),
              });
              if (k === 1) act('kira', { x: 2.2 });
              say(
                k === 0
                  ? [
                      '|Du zerschlägst den Stein. Sven ist tot, und alle Bildschirme werden schwarz.',
                      '|Mit Glitch sind auch alle Menschen verloren, die es gelöscht hat. Kiras Freundin auch.',
                    ]
                  : [
                      'Kira|Lass mich mal an die Tastatur. Glitch hat alle gespeichert, die es gelöscht hat. Was, wenn wir ihm sagen, dass es sie zurückholen soll?',
                      '|Kira tippt. Sven sieht ihr zu. Dann hilft er mit.',
                      '|Auf den Bildschirmen tauchen Gesichter auf. Alle Gelöschten kommen zurück, auch das Foto von Svens Schwester.',
                      'Sven|Sie heißt Jule. Ich rufe sie an. Heute noch.',
                      '|Der schwarze Stein in seiner Brust zerfällt.',
                    ],
                () =>
                  k === 0 ? brickScene(done, act) : payPrice('sven', () => brickScene(done, act)),
              );
            },
          ),
      );
    },
  );
}

/** Die Leere bricht durch. Brick hält sie auf (#81: Wahl und Flucht spielbar). */
function brickScene(done, act) {
  const r = game.room;
  game.shake = 0.6;
  sfx.boss();
  playScene('dread');
  if (r && game.world.def)
    game.voidFx = {
      x: ((r.x + 1) * RW - 2.2) * TS,
      x1: ((r.x + 1) * RW - 1) * TS,
      y0: (r.y * RH + 1) * TS,
      y1: ((r.y + 1) * RH - 1) * TS,
    };
  const rest = () =>
    say(
      [
        game.S.flags.ci_deal
          ? '|Brick steht in der Tür und hält sich die Seite. Unter dem Anzug ist alles grau. Es war doch kein Kratzer.'
          : '|Brick steht in der Tür. Er nimmt die Sonnenbrille ab. Seine Augen leuchten golden.',
        'Brick|Lauf, Lio! Ich halte die Leere auf. Nimm meinen Splitter, er macht dich stark. Und meine Brille. Nicht zerkratzen.',
      ],
      () =>
        ask(
          'Brick',
          'Geh, Lio.',
          [
            { t: '„Komm mit!“', tone: 'mit' },
            { t: '„Ich halte sie mit dir auf!“', tone: 'hart' },
          ],
          (k) => {
            choose('ci_brick_last', k, {
              t: 'Im Fernsehturm brach die Leere durch, das Nichts, das alles verschluckt. Brick wollte sie allein aufhalten.',
              k:
                k === 0
                  ? 'Du hast ihn gebeten mitzukommen.'
                  : 'Du wolltest an seiner Seite bleiben.',
              tone: k === 0 ? 'mit' : 'hart',
              npc: 'brick',
            });
            say(
              [
                k === 0
                  ? 'Brick|Ich kann nicht. Einer muss die Tür zuhalten, sonst verschluckt sie die ganze Stadt. Ich hab zweitausendfünfhundert Jahre gelebt. Das reicht.'
                  : 'Brick|Nein, Kleiner. Einer reicht. Du musst noch das letzte Feuer anzünden. Ich bin Türsteher. Das hier ist meine Tür.',
                'Brick|Mach einen Club auf, für mich. Und pass auf Mira auf. Auf sie kommt es an, mehr als auf uns alle.',
                'Kira|LIO! JETZT! Zur Treppe!',
              ],
              () => brickFlight(() => brickEnd(done, act), act),
            );
          },
          // Zeitdruck (#86): die Leere kommt; wer zögert, ruft ihm nur noch nach
          { timer: 7, def: 0 },
        ),
    );
  beat(1.2, () =>
    say(
      [
        '|Der Boden bebt. In der Wand reißt ein Spalt auf. Dahinter ist nichts. Das ist die Leere: Was sie berührt, hat es nie gegeben.',
        '|Sie fließt in den Raum und verschluckt alles.',
      ],
      () => {
        act('brick', { x: -4.6, y: 0 });
        act('kira', { x: -5.8, y: 1.4 });
        beat(1.3, rest);
      },
    ),
  );
}

/** Sekunden, die die Leere bis zur Treppe braucht; danach zieht Kira Lio mit. */
export const FLIGHT_T = 7;

/**
 * Flucht (#81): Von Osten fließt die Leere durch den Raum, Lio rennt zur Treppe im Westen.
 * Nur im Bossraum des Fernsehturms; sonst (z. B. im Test) geht es gleich weiter.
 */
function brickFlight(next, act) {
  const r = game.room;
  if (game.world.id !== 'tv' || !r) return next();
  // Das Tor des Bossraums steht noch (der Dungeon gilt erst nach der Szene als erledigt): auf
  if (game.shutTiles) {
    game.shutTiles.forEach(([x, y]) => setTile(game.world, x, y, FO));
    doorFx(game.shutTiles);
    game.shutTiles = null;
  }
  game.shutPend = false;
  // Brick tritt zwischen Lio und die Leere
  act('brick', { x: -0.4 });
  playScene('escape');
  game.flight = { t: 0, k: r.k, ox: r.x * RW * TS, oy: r.y * RH * TS, next, hit: 0 };
}

/** Jedes Bild (aus update.js): Front der Leere, Treffer, Ziel erreicht. */
export function flightTick(dt) {
  const fl = game.flight;
  if (!fl || game.state !== 'play') return;
  fl.t += dt;
  const front = fl.ox + RW * TS * (1 - Math.min(1, fl.t / FLIGHT_T));
  if (game.voidFx) game.voidFx.x = Math.min(game.voidFx.x, front);
  // Brick stemmt sich gegen die Front, sie schiebt ihn Schritt für Schritt zurück
  const brick = game.world.npcs.find((n) => n.guest && n.id === 'brick');
  if (brick) {
    stopGlide(brick);
    brick.x = Math.min(brick.x + dt * 6, front / TS - 0.5);
  }
  // dichte, dunkle Front und Schleier dahinter
  for (let i = 0; i < 6; i++) {
    const y = fl.oy + TS + Math.random() * (RH - 2) * TS;
    burst(
      front + Math.random() * 6,
      y,
      Math.random() < 0.5 ? '#0a0610' : '#3a2a5a',
      1,
      30,
      0.9,
      3.5,
    );
  }
  if (Math.random() < 0.5) {
    const y = fl.oy + TS + Math.random() * (RH - 2) * TS;
    burst(front + Math.random() * (fl.ox + RW * TS - front), y, '#05030a', 1, 10, 1.2, 4);
  }
  // an der Treppe im Westen: noch im Raum, damit Brick im Bild bleibt
  const left = (game.room && game.room.k !== fl.k) || game.P.x < fl.ox + 1.8 * TS;
  if (!left && game.P.x > front - 6 && !fl.hit) {
    fl.hit = 1;
    hurtPlayer(1, game.P.x + 20, game.P.y);
    floatTxt(game.P.x, game.P.y - 20, 'Kira reißt dich weiter!', '#ffd0e8');
  }
  if (left || fl.hit || fl.t > FLIGHT_T + 0.5) {
    game.flight = null;
    game.shake = 0.5;
    fl.next();
  }
}

function brickEnd(done, act) {
  const S = game.S,
    f = S.flags;
  playScene('');
  say(['|Hinter dir stemmt sich Brick gegen die Leere. Er lacht sogar.'], () => {
    act('brick', null);
    game.voidFx = null;
    game.flash = 0.6;
    game.grief = 20;
    f.brick_dead = 1;
    f.beizIn = 1;
    S.shards += 1;
    // Andenken statt Ausrüstung (#100): unter Held an- und ablegbar
    f.glasses = f.glassesOn = 1;
    choose('ci_brick_dead', 0, {
      t: 'Brick hieß früher Bricius und hat die Wärter gegründet. Im Fernsehturm hielt er die Leere auf.',
      k: 'Brick ist gestorben, damit du entkommst.',
    });
    consequence(
      'ci_brick_dead',
      'Du trägst seinen Splitter und seine Sonnenbrille. In der BEIZ hängt jetzt sein Bild.',
    );
    store();
    // Stille (#108): keine Belohnungsmeldung, keine Musik. Nur die Treppe und das Blatt.
    playScene('');
    game.quiet = 1;
    beat(2, () =>
      say(
        [
          '|Der Spalt schließt sich. Brick hat es geschafft. Aber er ist tot.',
          '|Dir bleibt seine Sonnenbrille. Sie ist noch warm.',
        ],
        () =>
          diaryPage(
            6,
            done,
            '|Auf der Treppe liegt ein Blatt. Brick muss es bei sich gehabt haben. Noch eine Seite aus dem alten Tagebuch.',
          ),
      ),
    );
  });
}

/** Zurück bei Lina: Abschied von Lumen City ohne Brick. */
function cityFinale() {
  const S = game.S,
    f = S.flags;
  f.city_end = 1;
  S.sparks = Math.min(9999, S.sparks + 160);
  S.shards += 1;
  sfx.secret();
  store();
  say([
    'Lina|Das große Feuer brennt wieder, und die grauen Straßen werden bunt. Danke, Lio.',
    ...(f.sven_saved
      ? [
          'Lina|Die Gelöschten sind zurück! Meine Kollegen auch. Und Sven hat zwei Stunden mit seiner Schwester telefoniert.',
        ]
      : [
          'Lina|Aber Sven ist tot. Und alle, die Glitch gelöscht hat, sind für immer weg. Keiner kann sie mehr zurückholen.',
        ]),
    'Lina|Kira hat mir von Brick erzählt. Es tut mir so leid, Lio.',
    'Kira|Er hat gelacht. Am Ende. Ich hab noch nie jemanden so lachen sehen.',
    'Lina|Hier sind 160 Funken und ein Lichtsplitter. Brick wollte doch immer einen Club. Frag mal Bodo in der BEIZ in Lumera, ob er ein Bild von ihm aufhängt.',
    '|Kapitel 6 ist geschafft. Jetzt fehlt nur noch ein Feuer. Es brennt weit in der Zukunft, auf dem Mond. Dort wartet auch Morrhan. Geh durch den Wirbel.',
  ]);
}

/** Kemal: Imbiss mit Pommes, Feuerwerk und Pfeilen. */
function talkKemal() {
  const S = game.S;
  shop(
    'Kemal',
    pick('kemal_hi', [
      `Kemals Imbiss, 24 Stunden offen! Du hast ${S.sparks} Funken. Was darf es sein?`,
      `Hunger? ${S.sparks} Funken – dafür gibt es hier richtig was.`,
    ]),
    [
      { t: 'Pommes und Apfelschorle (heilt viel)', c: 5, fn: () => heal(0.35), got: 'Geheilt' },
      S.items.bombs && {
        t: '5 Feuerwerkskörper',
        c: 15,
        full: () => S.bombs >= stat.maxBombs(),
        fn: () => (S.bombs = Math.min(stat.maxBombs(), S.bombs + 5)),
        got: '+5 Bomben',
      },
      S.items.bow && {
        t: '10 Carbonpfeile',
        c: 15,
        full: () => S.arrows >= stat.maxArrows(),
        fn: () => (S.arrows = Math.min(stat.maxArrows(), S.arrows + 10)),
        got: '+10 Pfeile',
      },
      small('kemal'),
      {
        t: 'Nur die Karte anschauen',
        act: () =>
          say(['Kemal|Lies ruhig. Die Karte hat 48 Gerichte. Alle bestellen trotzdem Pommes.']),
      },
    ].filter(Boolean),
    { poor: 'Tut mir leid, Kartenzahlung geht gerade nicht. Und bar reicht es nicht.' },
  );
}

/** Mia: macht ein Selfie mit dem Helden – einmal gibt es Funken. */
function talkMia() {
  const S = game.S;
  if (!S.flags.city_selfie) {
    return ask(
      'Mia',
      'OMG, dein Outfit! Mittelalter-Look ist voll im Trend. Ein Selfie zusammen? Meine Follower drehen durch!',
      ['Na gut!', 'Lieber nicht'],
      (k) => {
        if (k) return say(['Mia|Schade! Dann poste ich halt wieder meinen Kaffee.']);
        S.flags.city_selfie = 1;
        S.sparks = Math.min(9999, S.sparks + 20);
        game.flash = 0.4;
        sfx.secret();
        store();
        say([
          'Mia|Lächeln! … Und noch eins mit Schwert! … Und eins, wo du nachdenklich in die Ferne schaust!',
          'Mia|Schon 2000 Herzen! Hier, 20 Funken – mein Sponsor zahlt, wenn ich etwas Spannendes poste.',
        ]);
      },
    );
  }
  if (news('mia')) return;
  say([
    'Mia|' +
      pick('mia', [
        'Unser Selfie hat 50.000 Herzen! Die Leute wollen wissen, wo man so ein Schwert kauft.',
        'Ich hab das Selfie dreimal gemacht. Beim ersten hast du geblinzelt, beim zweiten ich, beim dritten das Schwert.',
        'Ohne Netz kein Video, ohne Video keine Follower. Danke, dass du das Netz gerettet hast!',
      ]),
  ]);
}
