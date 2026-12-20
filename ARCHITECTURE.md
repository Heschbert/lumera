# Architektur

Lumera ist eine statische Web-App ohne Build-Schritt: Der Browser lädt `index.html`,
die Styles aus `styles/main.css` und das Spiel als native ES-Module ab `src/main.js`.
Keine Laufzeit-Abhängigkeiten, keine Bild- oder Audiodateien – alles wird per Code erzeugt.

## Schichten

```
main.js ──► ui/screens ──► game/* ──► entities/* ──► world/*  ──► core/*
              │              │            │
              └──► render/* ◄┴────────────┘          audio/, input/ (von allen nutzbar)
```

| Ordner | Verantwortung | Darf DOM/Canvas nutzen? |
|---|---|---|
| `core/` | Konfiguration, gemeinsamer Zustand, Spielstand, Zufall | nein |
| `world/` | Kachel-IDs, Oberwelt- und Dungeon-Erzeugung, Farbpaletten | nein |
| `entities/` | Held, Gegner, Kampf, Bewegung/Kollision | nein (nur über `render/`) |
| `game/` | Spielablauf: Update-Schleife, Räume, Gegenstände, Gespräche, Weltwechsel | nein |
| `render/` | Alles, was zeichnet: Kacheln, Chunks, Figuren, Szene, HUD, Canvas-Setup | ja |
| `audio/` | Soundeffekte und Musik (Web Audio) | – |
| `input/` | Tastatur, Touch-Joystick, Bildschirmtasten | ja |
| `ui/` | Dialogfenster, Vollbild-Bildschirme, DOM-Baukasten `el()` | ja |

`core/` und `world/` sind bewusst frei von DOM und Canvas (nur `save.js` nutzt – abgesichert – `localStorage`). Deshalb laufen die Unit-Tests
(`tests/unit/`) direkt in Node.js.

## Zustand

Es gibt genau zwei veränderliche, geteilte Zustandsobjekte:

- **`game`** (`src/core/state.js`) – alles, was den laufenden Spielablauf beschreibt:
  Spielstand `S`, Held `P`, aktuelle Welt `world`, Oberwelt `over`, Raum `room`,
  Listen für Gegner (`ents`), Geschosse (`shots`), Partikel (`parts`), Aufsammelbares (`pick`),
  Bomben, Kamera, Überblendung usw.
- **`view`** (`src/render/view.js`) – Darstellungswerte, die mehrere Module ändern
  (Auflösungsgrenze `dprCap`, Vignetten-Cache, Bildrate).

Werte, die nur ein Modul schreibt, bleiben dort als `export let` (z. B. `SC`, `VW`, `VH`
in `view.js`); andere Module lesen sie über die Live-Bindung von ES-Modulen.
**Regel:** Ein Modul weist niemals einer importierten Variable zu. Geteilte
veränderliche Daten gehören in `game` oder `view`.

## Ablauf eines Bildes

`main.js → frame()`:

1. Zeitschritt berechnen (max. 50 ms), Bildrate messen, ggf. Auflösung senken.
2. `game/update.js → update(dt)`: Eingabe → Held → Angriffe → Trigger (Eingänge,
   Ausgänge) → Gegner (`updEnemy`) → Raumlogik (`roomTick`) → Geschosse → Bomben →
   Aufsammeln → Partikel → Kamera.
3. `render/scene.js → render()`: vorgerenderte Kachel-Ebenen, Figuren nach Y sortiert,
   Licht, Vignette, Effekte, dann `render/hud.js`.
4. Musik-Takt (`audio/audio.js → musicTick`).

## Welt und Kacheln

- Eine Welt (`world/world.js → mkWorld`) hat zwei `Uint8Array`s: `t` (Kacheln/Objekte)
  und `g` (Boden), Breite `w`, Höhe `h`.
- Kachel-IDs stehen dokumentiert in `world/tiles.js`. **IDs nie umnummerieren** –
  sie stecken in gespeicherten Spielständen (`S.tiles`).
- Die Oberwelt (150 × 112 Kacheln) wird deterministisch aus festem Seed erzeugt.
  `world/overworld.js` baut den Ursprungsteil (100 × 76, seit v1 unverändert),
  `world/regions.js` die vier Regionen aus Kapitel 2, Leuchtfeuer-Säulen, Höhlen,
  Geheimnisse und neue Bewohner – mit eigenem Zufallsgenerator, damit der alte Teil
  Kachel für Kachel gleich bleibt.
- Ostflügel (`world/wings.js`): sieben Dungeons bekommen eine vierte Raumspalte mit Rätselraum
  und Kampfraum, in dem der große Schlüssel liegt; `addWings()` hängt sie an `DUN` an.
  `tests/unit/puzzles.test.js` löst jedes Schieberätsel (bis drei Blöcke) per Suche.
- Dungeons und Höhlen sind Daten (`DUN` in `world/dungeons.js`): Raster aus Räumen,
  Türen als `'a>b:typ'` bzw. `'a>b:typ:werkzeug'` (Werkzeug nur für den Test, z. B. ein
  Abgrund im Raum braucht den Enterhaken). Türtypen: `o` offen, `l` Schlüssel, `b` Bombe,
  `e` Auge (Pfeil), `q` Rätseltür, `k` großer Schlüssel, `s` Schattensiegel (vier Linsen).
- Räume können eine Karte haben (`m`: 9 Zeilen à 13 Zeichen, Zeichen in `ROOM_CHARS`) und
  ein Rätsel (`pz: 'plates' | 'torches' | 'crystal'`, Belohnung `pzChest`, nötiges Werkzeug
  `pzNeed`). `game/tools.js` prüft Rätsel, öffnet `q`-Türen und speichert den Erfolg als
  `S.cleared['<welt>:<raum>:pz']`. Schiebeblöcke werden **nicht** gespeichert und beim
  Betreten eines ungelösten Raums zurückgesetzt (keine Sackgassen).
- Schieberätsel-Varianten (#23): jede Karte nur einmal (Unit-Test), Muster u. a. Abgrund als
  Brücke (Mammuthöhle), Gänge, Statuenwald, Schacht, Wasserbecken, Köderblock, Ring. Jede Karte
  muss `solvePlates` (`tests/unit/sokoban.js`) bestehen; die Truhe `$` zählt dabei als Hindernis.
  `puzzleTip` in `game/hints.js` ergänzt Hinweise zu Abgründen und überzähligen Blöcken.

## Rendering

- Statische Welt wird in Chunks (16×16 Kacheln, `render/chunks.js`) vorgezeichnet –
  erst, wenn ein Chunk ins Bild kommt. Höchstens `MAX_CHUNKS` liegen gleichzeitig im
  Speicher; der am längsten unbenutzte wird wiederverwendet. Pro Bild werden nur
  sichtbare Chunks kopiert.
- Licht: `render/tools.js → darkness()` liefert Dunkelheit und Lichtradius (Tag/Nacht auf
  der Oberwelt, dunkle Räume, Höhlen, Laterne). Fackeln, Säulen und Kristalle sind Lichtquellen.
- Kachel ändern immer über `setTile(world, x, y, id, persist)`: aktualisiert Daten,
  zeichnet den betroffenen Chunk-Ausschnitt neu und speichert die Änderung bei
  `persist` im Spielstand.
- Bäume sind zwischengespeicherte Sprites (`render/scene.js → buildTrees`).
- **Figuren sind Pixel-Art** (`render/sprites.js`, Daten in `render/art/`): Ein Sprite ist ein
  Zeichen-Raster mit Palette. Umriss, Spiegelung (links = gespiegelte Seitenansicht),
  Treffer-Blitz und Farbvarianten (Paletten-Tausch, z. B. Gegner je Region) werden
  automatisch erzeugt und zwischengespeichert. Namensschema für Figuren mit Blickrichtung:
  `name_down|up|side_0|1|2` (0 = Stand, 1/2 = Laufbilder), siehe `facingSprite()`.
- Vorschau aller Sprites: `tools/sprites.html` (lokal über den Webserver öffnen,
  `?f=knight&z=8` filtert und vergrößert).

## Effekte, Intro, Logo

- `render/fx.js`: große Momente über `moment(art, x, y)` – `gate` (Tor/Tür geht auf, über
  `doorFx(tiles)` in `game/rooms.js`), `boss` (Zeitlupe über `timeScale()` in `main.js`, Blitz,
  Strahlen, Wellen), `flame` (Flamme/Linse), `light`/`shadow`/`still` (Antwort mit Ton in
  `ui/dialog.js`), `level`. Kinobalken bei Gesprächen ab drei Seiten (`fxTick` in `main.js`).
  `drawFxWorld` zeichnet in der Welt, `drawFxScreen` über dem Bild (`render/scene.js`).
- Boss-Vorstellung (#29): `presentBoss(e)` in `game/rooms.js` (aus `updRoom`, `startMorrhan`,
  `startFight`) ruft `bossIntro(e, name, sub, done, tier)` bei jedem Betreten des Bossraums.
  Untertitel (abgeglichen mit `docs/bibel`) in `BOSS_SUB`, Stufe in `BOSS_TIER` (`entities/enemies.js`):
  1 Wächter (3 s, Name gleitet ein), 2 Epochenbosse und Story-Gegner (4 s, Brüllen, Strahlen, Name
  schlägt ein), 3 Umbra und Morrhan (5,4 s, Dunkel mit Blitzen und glühenden Augen, Name wird
  Buchstabe für Buchstabe getippt). Werte in `TIERS` (`render/fx.js`). `introView()` vergrößert das
  fertige Bild zum Boss hin (`render/scene.js`, setzt `setIntroPt`), HUD aus. `introOn()` hält
  `update` an; die Vorstellung läuft immer ganz durch (kein Überspringen, Nutzerwunsch).
- Bosskampf (#31): bei halber Lebenskraft `e.p2` und `moment('phase')` (Innehalten, roter Puls,
  „Zorn erwacht!“), danach roter Schein unter dem Boss (`rageGlow`). Boss-Leiste mit Nachlauf
  (`boss.lag`), Marke bei der Hälfte und Zittern bei Treffern (`game.bossHitAt`). Bodengefahren
  zeigen in der Warnzeit einen roten Zielring (`drawHazard`).
- Gespräche (#31): `speaking(n)`/`pageState()` in `ui/dialog.js`. Wer spricht, steht im warmen Licht,
  wippt beim Tippen, hüpft bei „!“ und lehnt sich zu Lio (`drawNPC`); Lio dreht sich zum Sprecher.
- Übungshof (#41, `game/tutorial.js`): Aldren bietet nach der Klinge eine kurze Übung an
  (nur neue Spielstände, ablehnbar). Eigene Welt `tut`: Sandhof der Wärter (`w.yard` →
  `yardSand`/`palisade`/`yardStone` in `render/tileart.js`), Requisiten `PROPS` (u. a. `hay`, `target`,
  `banner`, `torch`, `well` in `INTERIOR`), Morgenlicht, Staub und Fackelschein in `drawTutWorld`.
  Geführt über Phasen `game.tut.ph`: `hello` → je Station `walk` (Aldren geht hin) → `task`
  (Ansage, Zähler `need`, Versuch = steigende Flanke von `hit`) → `praise` (Lob, 1,8 s Pause) →
  `end` → `free` (freies Üben; Stein und Bomben kommen nach). Stationen in `STEPS`; Strohpuppen
  (`dummy` in `ED`). Kraftreif und Bomben nur geliehen; `store()` speichert nicht, solange `game.tut`
  läuft. Aldren ansprechen: abbrechen bzw. im freien Üben gehen. Flaggen `tut_done`, `tut_skip`.
- Waffenübungsplatz (`game/arms.js`, Welt `arms`, bei jedem Betreten neu): Zugang über das Tor
  des Waffenplatzes im Dorf (Tür 26,56 → `HOUSE_DOORS` 'arms', `enterHouse` braucht das Schwert). `enterArms` leiht alle `ITEM_NAMES`,
  `leaveArms` gibt den alten Stand zurück; `store()` speichert nicht, solange `game.arms` läuft.
  Stationen je Werkzeug als Kacheln (`STATIONS`), Zerstörtes wächst nach 6 s nach (`armsTick`,
  `w.orig`). Arena = Raumzelle 2,0 (`game.room` mit `def: {}`, `roomCam`), Tor (29/30, 5) schließt.
  Wählbar nur Besiegtes: Bosse aus `S.cleared` (`beatenBosses`), einfache Gegner aus `S.beat`
  (`killEnemy` merkt Art → Gebietsstufe). Arenagegner tragen `arena`: `killEnemy` → `arenaKill`
  (kein Lohn), Niederlage → `armsDefeat` aus `hurtPlayer` (kein echter Tod).
- Dorf (v1.41.0, `world/overworld.js`): Viertel statt Streulage – Wohnzeile oben (Brann 37,52,
  Pim 43,52), Dorfplatz mit Brunnen und Tafel in der Mitte, Markt rechts (Mavi 56,56, Gretas Stand),
  Handwerk unten (Wenna 41,63, Schmiede 54,64, Archiv 51,68), BEIZ unten links, Waffenplatz im
  Westen (Palisade 23..29, 52..56). Pflasterwege (`CB`) nur auf freien Kacheln, die Straße führt
  unter dem Leuchtturm vorbei. Neue Figuren: Wenna (`talkWenna`, verbinden umsonst, Heiltrank),
  Oswin (`talkOswin`, Archivsätze nach Fortschritt) in `game/house.js`. Spielstand v8 verwirft
  alte Kachel-Änderungen im Dorfbereich (`VILLAGE_OLD` in `core/save.js`).
- Namensschilder über Figuren (`npcPrompt` in `render/actors.js`); Ziel der Hauptgeschichte ist
  eine Figur → `game.goalNpc`, großer Stern, Strahl und Ringe (`drawGoalArrow` in `render/hud.js`).
- `ui/intro.js`: Intro beim Öffnen (Funke, acht Flammen, Name; Antippen überspringt; entfällt bei
  „Bewegung reduzieren“ und in Tests). `playIntro(done, force)`.
- App-Logo: `node tools/logo.mjs` schreibt `icon-512.png` und `icon-180.png`: Pixel-Flamme im 48er Raster (im Skript), ganzzahlig vergrößert.
- Schwierigkeit: `DIFFICULTIES` in `core/settings.js` (Schaden, Lebenskraft und Tempo der Gegner,
  Herzen, Leben nach dem Fallen, Erfahrung), abgefragt über `diff()`.

## BEIZ

- Raum in `world/interiors.js` (`beiz`, 18 × 11): oben links nur Deko (Lebensanzeige), Tanzfläche in
  der Mitte, Kartentisch, Boxsack und Bar frei sichtbar. Innenräume rücken nach links, weg vom
  Tastenblock (`clampCam` in `game/flow.js`). Neonschilder aus Pixelbuchstaben (`neonText` in
  `render/tileart.js`), innen `in_neon` (nach `brick_club`: BRICKS).
- `game/beiz.js`: Dr. Munti (DJ, Allgemeinwissen-Quiz `QUIZ`), Don Gebo (Wettrauchen `smoke`, Ware
  mit Rausch über `startTrip` in `render/fx.js`: blow schnell, wiese langsam, molly Farben),
  Mark Travolta (`run`, Dance-Battle, Tempo zieht an, Combo), Body (Boxsack `punch`), Bar (`barDrink`: ab drei Drinks der
  Mix). `clubTick` bewegt Mark und lässt Don Gebo qualmen. Minispiele in `ui/minigames.js`.
- Sid und Zora gibt es nicht mehr: Don Gebo steht auf Sids Platz; Sids Schmuggelware (Schmugglerkarte, Glücksmünze) gibt es nicht mehr. Trips dauern 75–90 s. Easter Egg: wer im Rausch `travel()` nutzt, bekommt die Flagge
  `trip_<art>` (blow/wiese/molly/mix); `fxTick` in `render/fx.js` stellt den Rausch daraus nach dem Laden
  wieder her. Das Gegenmittel bei Don Gebo (`gegenmittel`) löscht Flaggen und Rausch. Keine Migration nötig
  (Flaggen sind 0/1, ältere Spielstände haben sie einfach nicht).
- Ton: bewusst derb, siehe CLAUDE.md (vor dem Release auf U18 prüfen).

## Fortschritt, Aufgaben, Einstellungen

- `game/loot.js`: Ausrüstung und Beute im Stil von Diablo. Zehn Plätze (`SLOTS`, in
  `S.eq`), Rucksack mit 40 Feldern (`S.inv`), fünf Seltenheiten (`RARITY`), Eigenschaften
  (`MODS`, mit Obergrenzen) und Grundnamen je Epoche. `rollItem` würfelt ein Teil, `gear`
  summiert die angelegten Teile, `equip`/`unequip`/`salvage` verändern den Spielstand,
  `sanitizeItem` prüft Teile aus dem Speicher. Heiltränke liegen in `S.pots` (`potMax`).
  Gegner lassen Beute in `entities/combat.js` (`dropLoot`) fallen; das Menü zeigt sie im
  Reiter Inventar, Symbole kommen aus `ui/itemicon.js`.
- `game/companions.js` (#33, v1.43.0): Nur Doggo läuft mit (`COMPANIONS.doggo`). Spielstand
  `S.comp` (`have.doggo`, `act`, `heart`), Werte (`compStats`), Bindung (`addBond`, `bondLevel`,
  Spezial ab Stufe 3, `petDoggo` alle 30 s), Halsband und Weste (`COMP_SLOTS`), Kraulen (`talkLine`).
  Gefährten der Geschichte (Talia, Maren, Kessel, Ida, Kira, Robbi) laufen nicht mit:
  `joinCompanion`/`leaveCompanion` setzen dafür `ally_<id>`/`gone_<id>`, abgefragt mit `ally(id)`.
  `entities/companion.js` steuert Doggo (`game.comp.pose`: stand/sit/sniff/lie; folgt schräg
  hinten, setzt sich nach 1,2 s, legt sich nach 9 s, bellt vor dem Biss, wittert Truhen,
  `petCompanion` über A in `entities/player.js`). `render/companion.js` zeichnet ihn je Pose.
  Doggo findet Lio in der Steinzeit (`fennpup` in `world/stone.js`). Spielstand v9 macht aus
  `fenn` `doggo`, aus den übrigen Begleitern Flaggen und legt deren Ausrüstung in den Rucksack.
- `game/choices.js`: Entscheidungen und Tagebuch. `S.story` hält die Waage (`light`,
  `shadow`), die getroffene Wahl je Entscheidung (`ch`), wie Figuren Lios Ton in Erinnerung
  haben (`mem`) und das Tagebuch (`log`). `choose(id, k, {t, k, tone, light, shadow, npc})`
  hält eine Wahl einmalig fest, `consequence(id, text)` trägt nach, was daraus wurde.
  Licht gibt mehr Leben (`lightLife`, in `maxLife`) und Nachlass bei Händlern (`price`),
  Schatten mehr Schaden (`shadowDmg`, in `power`). Auswahlknöpfe mit Ton: `ask()` in
  `ui/dialog.js` nimmt Optionen als `{ t, tone }` (`ehrlich`, `mit`, `hart`, `still`).
  Das Menü zeigt alles im Reiter Tagebuch, die Waage auch im Reiter Held.
- `game/progress.js`: Stufen und Erfahrung (`gainXp`, `xpNext`, bis Stufe 50), vier
  Grundwerte (`S.attr`: Stärke, Geschick, Ausdauer, Geist; 5 Punkte je Stufe), Leben in
  Punkten (`maxLife`, `refreshStats`, `heal`, `addLife`; `S.max` ist abgeleitet),
  Gebietsstufen (`areaLevel`) für Gegnerstärke und Erfahrung, Schaden nach
  Gebietsstufe/Abwehr/Ausweichen (`damageTaken`) und Heldenschaden (`power`). Dazu Schmied-Stufen
  (Gluterz + Funken) und der Talentbaum: `BRANCHES` (Klinge, Jäger, Lichtträger) und `TALENTS` mit
  Rängen (`S.talents[id]`, `max`), Zeile `row`, Voraussetzung `req` und Mindeststufe `lv`.
  Talentpunkte werden abgeleitet (`talentTotal` = Stufe − 1 + gefundene Lichtsplitter `S.shards`,
  `talentFree`, `talentBlock`, `learnTalent`); Zurücksetzen gegen Funken (`resetTalents`) bei Pythera
  bzw. nach `an_sealed` bei Pimon (`oracleReset` in `game/antiquity.js`). Fähigkeiten (`skill: 1`)
  liegen auf der blauen Lichtkugel (`S.skill`) und kosten Licht (`S.lp`, `maxLight`, `lightRegen`,
  `skillCost`). Gewirkt wird in `game/skills.js` (`castSkill`: Lichtschlag, Heilung, Laterne;
  `lightTick`), Knopf `#bL` bzw. Taste F; die Laterne vergrößert den Lichtkreis (`darkness` in
  `render/tools.js`). Menü-Reiter „Talente“ (`talentsPanel` in `ui/menu.js`). Spielstand v7 gibt
  früher für Talente ausgegebene Splitter zurück. Spielwerte wie Rollen-Abklingzeit,
  Aufsammel-Radius oder Vorratsgrenzen kommen **nur** über `stat.*` – nie fest im Code.
- `game/prologue.js`: Kapitel 0 in Lumera. Gespräche mit Aldren, Mira (bunt und grau) und
  Ysolde, die Zwischensequenz „Die Nacht der Leere“ (`nightOfVoid`: Dunkelheit über
  `game.night`, Entscheidung mit Ton, Aldren fällt, Mira wird grau, `travel('stone')`).
  Bewohner erscheinen und verschwinden über `after`/`until`-Flaggen (`npcShown` in
  `world/epochs.js`); `greyLevel` macht Lumera nach der Nacht grau, jede gerettete Epochen-Flamme
  bringt Farbe zurück. Die Steinzeit öffnet sich mit `flags.c0_night`.
- Kapitel 1 „Das erste Feuer“ in `game/stoneage.js`: Ankunft (`stoneArrive`), Ula heilt,
  bis `st_lang` reden die Leute unverständlich (`GARBLE`), Lis Zeichenrätsel (`signPuzzle`),
  drei Materialien (`FLINTS` mit `it`: Feuerstein, Zunder, Trockenholz), Urfeuer, Sabotage
  (`st_sab`, `fireBurns` in `world/epochs.js`), Schattenbär (Boss-Id bleibt `mammoth`) und danach
  `krohScene`: Wahl `st_kroh` (hart: `kroh_dead`; mit: `kroh_saved` + `st_drain`, ein Viertel
  weniger Leben bis `st_end`). Danach die erste Tagebuchseite (`PAGES` in `game/choices.js`).
- Kapitel 2 „Die Stimme des Orakels“ in `game/antiquity.js` (Polis Aurelia): `antArrive` (Verhaftung,
  `an_spy`), Arena mit drei Wellen (`startArena`/`arenaTick`, Gegner tragen `e.arena`), Rat und Talias
  Freiheit (`an_council`, `joinCompanion('talia')`), Orakel (`an_oracle`), Archiv mit dem Bild des
  Ordensgründers (`an_sealed` öffnet das Bronzetor; mit `kroh_saved` liegt dahinter Krohs Versteck),
  Bronzekoloss im Tempelberg (Verlies `labyr`), danach `pytheraScene` (Wahl `an_pyth`; Zuhören gibt
  `an_proph`, den zweiten Teil der Prophezeiung) und bei Thea `an_truth` (Wahrheit: `talia_hurt`,
  Talia hat dauerhaft 20 % weniger Leben). Tagebuchseiten kommen über `diaryPage` aus `game/stoneage.js`.
- Kapitel 3 „Die Sturmlaterne“ in `game/seafaring.js` (Kap Weißwind): `seaArrive`, Maren (`sea_met`),
  drei Kartenteile als Truhen (`MAP_PARTS` in `world/sea.js`, `mapParts` in `game/quests.js`), Brick
  liest die Karte (`sea_map` öffnet den Schlagbaum). Vor der Nebelgrotte hält `update.js` Lio auf, bis
  `talkVarga` entschieden ist (`sea_varga`: Wahrheit → `varga_alive`, Schweigen → `varga_dead` und
  später `jonte_gone`). Nach dem Schattenkraken `krakenScene` (Seite 3), bei Maren `seaFinale`: Maren
  kommt mit; war Talia verletzt und Nerea nicht frei (`sea_sister`), geht Talia für immer
  (`leaveCompanion` setzt `gone_<id>`, `joinCompanion` lehnt danach ab).
- Kapitel 4 „Das Glutherz“ in `game/industry.js` (Rußheim): `steamArrive` (Wachmann, Hanna versteckt
  Lio, `steam_hid`, Kessel kommt mit), drei Zeugen (`WITNESS`, `steam_w_<id>` → `steam_wit`, erster Teil
  der Schatten-Mission), danach Lok und Eisentor wie bisher. Nebenaufgabe „Liste der Vierzig“: drei
  Truhen `FORTY` in `world/steam.js`, Zähler `fortyFound` in `game/quests.js`. Nur mit allen drei
  Blättern bietet `stahlScene` das Vorlesen an (`stahl_freed`: Automaten werden Menschen; sonst
  `stahl_dead`). Hannas Vater Emil bleibt in jedem Fall ein Automat.
- Kapitel 5 „Funkenflug“ in `game/twenties.js` (Volthafen): `elecArrive` (Eröffnungsfeier von Edda
  Volt, die Lampen fressen Erinnerungen), Ida am Funkturm (`el_ida`, schließt sich als Weggefährtin an).
  `shadeTick` (aus `update.js`) startet im Umspannwerk (`SUBSTATION` in `world/elec.js`) Gespräch und
  Kampf gegen den dunklen Lio (Gegnertyp `shade`, Leben und Schaden wachsen mit Lio, gezeichnet mit
  Lios Sprite und `SHADE_LOOK`). Danach: vernichten (`shade_dead`, 5 Attributpunkte), gehen lassen
  (`morrhan_weak`) oder umarmen (nur bei höchstens zwei zerschlagenen Kernen, `coresBroken`;
  `no_dark_end`, Schatten-Waage auf 0). `el_shade` öffnet die Schranke. `eddaScene` nach dem Dynamo:
  zerschlagen (`edda_dead`) oder Idas Signal (`edda_saved`, Lampen leuchten danach weiter).
  Nebenaufgaben: Eddas Bruder Theo (Hinweise `el_h1`–`el_h3`, `broHints`, `el_bro`), Friedas
  Klappenschrank (jetzt Hinweis statt Schranke) und Kessels Elektromotor (`kessel_motor`, ×1,2).
- Kapitel 6 „Neonnacht“ in `game/modern.js` (Lumen City): `cityArrive` (Kira rettet Lio vor einer
  Drohne und kommt mit), Kurator vor dem Stadtmuseum (`MUSEUM`, Ausstellung je nach früheren
  Entscheidungen, `ci_museum`), Bricks Geheimnis (`ci_brick`: er ist Bricius), danach Terminal und
  Fernsehturm. `svenScene` nach Glitch: zerschlagen (`sven_dead`) oder mit Kira umschreiben
  (`sven_saved`), dann `brickScene`: Brick stirbt (`brick_dead`, fester Verlust). Er fehlt danach in
  allen Welten (`npcShown`), die BEIZ steht offen (`beizIn`), und Lio bekommt Bricks Splitter und
  „Bricks Sonnenbrille“ (Kopfteil ohne Werte, in `render/hero.js` sichtbar, Figuren reagieren
  darauf). Nebenaufgabe „Bricks Club“: Bodo in der BEIZ (`brick_club`).
- Kapitel 7 „Die Sternenflamme“ (Finale) in `game/future.js` (Mondstation, am Tag vor dem Unfall):
  `spaceArrive` (Landung im Gewächshaus `GREENHOUSE`, Sola), Elias Morr (`sp_elias`), Nova gibt
  Tagebuchseite 7, Robbi kommt mit (`sp_robbi`, mit Glitchs Persönlichkeit bei `sven_saved`),
  `convinceSola` mit den Tagebuchseiten öffnet die Schleuse (`sp_sola`; die Mondlandung ist jetzt
  Nebenaufgabe). Im Reaktor nach Umbra: `morrhanFight` und `morrhanTick` (Gegnertyp `morrhan`, zwei
  Phasen, mit `morrhan_weak` eine). Danach `endingChoice`: welche Enden offen sind, sagt
  `endings()` in `game/choices.js` (dunkel, normal, bestes; `bearers()` zählt gerettete und
  zerschlagene Schattenträger). Normales Ende: der Herzbegleiter geht in den Reaktor
  (`leaveCompanion`), ohne ihn Mira (`mira_gone`). Bei Sola: `epilogue`, dann zurück nach Lumera.
- Miras Muschelkette: eine Truhe mit `it: 'shell'` pro Epoche (IDs `SHELLS` in `game/quests.js`,
  `shellsFound()`). Die graue Mira (`talkMiraGrey` in `game/prologue.js`) nimmt neue Muscheln
  (`mira_shells`), bei sieben ist die Kette fertig (`mira_chain`). Sie gibt nach der ersten Flamme auch
  Tagebuchseite 8 (Lumera). Mit Kette erinnert sie sich im besten Ende an ihren Namen; ist sie im
  normalen Ende in den Riss gegangen, kehrt sie zurück (`mira_back`).
- `game/quests.js`: Aufgaben als Daten. Status wird aus dem Spielstand abgeleitet
  (kein eigener Quest-Zustand). Neue Aufgabe = neuer Eintrag in `QUESTS`.
- `core/settings.js`: Lautstärken, Tastengröße, Schwierigkeit, Zielanzeige (`goal`) und Zielpfeil
  (`arrow`; aus = „Frei erkunden“, die Zielanzeige wird blass); eigener Speicher-Schlüssel,
  gilt für alle Speicherplätze, wird wie der Spielstand geprüft.
- `ui/menu.js`: Pausemenü mit sechs Reitern in einer Seitenleiste; darunter Weiterspielen und
  Hauptmenü (zweimal tippen: speichert und kehrt zum Titel zurück). Seit v1.44.0 (#27) hat jeder
  Reiter Unterreiter (`SUBS`, Zustand in `sub`, Leiste `subBar(tab)`, CSS `.subs`), damit jede Seite
  auf einen iPhone-Bildschirm quer passt: Held (Übersicht · Werte · Doggo, sobald er dabei ist),
  Inventar (Ausrüstung · Rucksack · Vorräte), Talente, Aufgaben (Jetzt · Geschichte · Aufgaben ·
  Karte), Tagebuch, Optionen (Spiel · Ton & Tasten · Test im Entwicklermodus).
  `openMenu(tab, part)`/`show(tab, part)` springen direkt auf einen Unterreiter; alte Namen
  `journey` und `comp` werden umgeleitet. Die Karte öffnet
  bildschirmfüllend (`#menu.mapfull`, ✕ zurück zum vorigen Reiter, ▶ weiterspielen).
  „Fehler melden“ steht im Entwicklermodus unter Optionen · Test und geht auch im Hochformat
  (`body.reporting` blendet den Drehhinweis aus).
  Solange es offen ist, trägt `body` die Klasse `inmenu` und die Touch-Tasten sind ausgeblendet.
- `game/runes.js`: Runensteine vor den Linsen-Hallen. Orte in `world/regions.js` (`RUNES`),
  Zustand nur in Flags (`rune_<d>_<x>_<y>`, `runes_<d>`); `applyRunes()` setzt die Kacheln
  beim Laden. Wer eine Halle schon betreten hat, findet das Siegel offen.
- `ui/mapview.js`: zoombare Karte als eigenes Canvas im Menü (ziehen, zwei Finger, Mausrad,
  Doppeltipp, +/−). Das Ziel der Hauptgeschichte ist ein Stern.
- `ui/goal.js`: Zielanzeige unter der Lebenskugel. Die Hauptschritte in `game/quests.js` haben dafür
  `short` (Kurztext), `ch` (Kapitel aus `CHAPTERS`) und `at` (Dungeon-Id oder Feld [x,y]);
  `mainProgress(S)` liefert den aktuellen Stand.
- `game/hints.js` + `ui/toast.js`: Tipps, wenn man in einem Rätselraum, Bosskampf oder
  bei der Hauptaufgabe feststeckt (Optionen → Hinweise). Nichts davon wird gespeichert.
- `game/secrets.js`: kleine Geheimnisse (Dorfkatze Mika, Buschgeist nach 100 Büschen,
  Sternschnuppe bei Nacht, Einschlafen im Stillstand, Dezember-Schnee). Zähler `bushes`
  und `pets` stehen im Spielstand.
- `ui/itembar.js`: Werkzeug auf der B-Taste (Symbol + Vorrat) und die Werkzeugleiste
  hinter ⇄; solange sie offen ist (`game.wheel`), läuft `update()` nicht weiter.
- Bosse aus Kapitel 2 (`entities/enemies.js`, `BOSS_AI`): Frostkoloss (`frost`),
  Moorhydra (`bog`), Sturmwurm (`storm`). Bodengefahren sind Schüsse mit `warn`
  (harmlose Warnphase, dann kurz aktiv) bzw. `area` (Giftlache); `e.hide` macht einen
  Gegner unverwundbar und ohne Berührungsschaden (abgetaucht, in den Wolken).
- `game/tools.js`: Enterhaken, Laterne, Kraftreif, Wendeflügel, Schiebeblöcke und Rätsel.
- `game/story.js`: Kapitel 2 (Linsen, Tamo), Tauschkette, verirrte Kinder, Kopfgeld,
  Leuchtfeuer-Schnellreise. Sichtbarkeit und Ort der Bewohner werden aus dem Spielstand
  abgeleitet (`syncNpcs`, `visibleNpcs`).

## Epochen und Zeitstrudel

- `world/epochs.js` listet die Epochen (`EPOCHS`: Name, Ort, Generator). Lumera ist das
  Mittelalter (`over`), dazu kommen die Steinzeit (`stone`, `world/stone.js`), die Antike
  (`anti`, `world/antike.js`), die Seefahrt (`sea`, `world/sea.js`), die Industrie
  (`steam`, `world/steam.js`), die Elektrizität (`elec`, `world/elec.js`), die Moderne
  (`city`, `world/city.js`) und die Zukunft (`space`, `world/space.js`), alle 60 × 46. `epochOpen()` sagt, wann eine Epoche offen ist.
- `game.home` ist immer Lumera, `game.over` die Oberwelt der aktuellen Epoche, `game.epw`
  der Zwischenspeicher der übrigen. Oberwelten tragen `ow: true`, `safe` (sicherer Bereich
  ohne Gegner), `home` (Ziel der Heimreise), `vortex` und optional `song`. Allgemeine
  Prüfungen nutzen `w.ow`, Lumera-Eigenes weiter `w.id === 'over'`.
- Der Zeitstrudel ist die Kachel `VOR` (59). Betreten → `useVortex()` in `game/flow.js`,
  Reise → `travel(id)`. Die aktuelle Epoche steht im Spielstand als `S.ep`.
- Kartenspeicher: `visKey(w)` (`'o:'` für Lumera, `'o_<id>:'` für andere Epochen).
- Epochen-Dungeons tragen `epoch` in `DUN`; ihr Boss ruft `gotEpochFire()` statt `gotFlame()`.
- Gespräche je Epoche: `game/stoneage.js` (Steinzeit), `game/antiquity.js` (Antike),
  `game/seafaring.js` (Seefahrt), `game/industry.js` (Industrie), `game/twenties.js` (Elektrizität), `game/modern.js` (Moderne), `game/future.js` (Zukunft). Quests mit
  `ep`-Feld in `game/quests.js`; `prev` nennt die Epoche, in der der Pfeil schon zur nächsten
  zeigt, sobald deren Aufgabe erledigt ist. Minispiele `fire`, `disc`, `stars`, `valve`, `switch`, `code` und `lander` (Mondlandung, Schub halten) in `ui/minigames.js`.
  Seit v1.47.0 sind alle Geschicklichkeitsspiele Wischszenen in `ui/games/` (#58); `openMinigame` verteilt nur noch.
  Automat und Höher/Tiefer (BEIZ) bleiben Fenster mit Knöpfen.
  - Gerüst `ui/games/scene.js` (`openScene`): Leinwand `#drill` über dem abgedunkelten Spiel, Raster 160×90,
    ganzzahlig vergrößert; `px`, `text`, `glow`, `sprite`, Gesten (`down/move/up/tap/swipe`, `sc.held`),
    Tasten (`key(e, down)`), `#drillQuit`. Rundenende: `sc.win(text)` (Stempel, Melodie, schließen, `onWin`)
    und `sc.lose(text, again)` (Stempel, Eingabe gesperrt, dann nächster Versuch) – Dauertippen startet nie neu.
  - Spiele: `fire` reiben, `disc` Kreise ziehen und loslassen, `stars` Kurs nachwischen, `valve` Hebel runterwischen,
    `switch` Stöpsel in die Buchse ziehen, `code` Rädchen wischen, `lander` Finger halten = Schub,
    `smoke` halten und im grünen Band loslassen, `punch` im goldenen Moment schnell zum Sack wischen,
    `dance` im Takt in Pfeilrichtung wischen. Regeln und Belohnungen wie zuvor.
- Benutzbare Bauwerke: `w.acts` ordnet Kacheln (`'x,y'`) einer Handlung zu, die
  `useProp()` in `game/house.js` ausführt (Urfeuer `fire`, Druckventil der Lok `valve`, Zugangsterminal `code`).
- Kacheln mit Epochen-Variante zeichnet `drawObj(w, …)` je nach `w.id` (z. B. `PALI`:
  Holzpalisade in der Steinzeit, Bronzetor in der Antike, Schlagbaum in der Seefahrt, Eisentor in der Industrie, Schranke in der Elektrizität, Bauzaun in der Moderne, Luftschleuse in der Zukunft). Das Gleis
  `RL` (63) liegt quer oder längs, je nach Nachbarkacheln, ebenso die Straße `RD` (64) mit Mittelstreifen; dazu Mondstaub `MN` (65) und Metallplatten `MT` (66). Epochen-Kleidung der Bewohner
  zeichnet `drawNPC()` in `render/actors.js` je nach `game.world.id`. Bauwerke der Epochen stehen in
  `render/tileart.js` (`STONE`, `ANTI`, `SEA`, `STEAM`, `ELEC`, `CITY`, `SPACE`); ihre Namen dürfen nicht mit Lumeras kollidieren.

## Debug-Version und Fehlerberichte

- `?debug` in der Adresse (`core/debug.js`, `DEBUG`): Testmodus in den Optionen ist an, der Held
  bekommt beim Laden alle Werkzeuge außer der Klinge (die übergibt Aldren; danach auch sie) und volle
  Bomben und Pfeile (`debugKit`), und `window.__dbg` steht bereit.
- Reiter „Fehler melden“ (`ui/report.js`, sichtbar mit `?debug` oder im Testmodus): Der Spieler
  beschreibt den Fehler, dazu kommen Version, Ort (Welt, Kachel, Raum), Ziel, Held, Werkzeuge,
  Begleiter, Gerät, die letzten Laufzeitfehler und Dialogzeilen (`core/log.js`) und der gepackte
  Spielstand (`core/pack.js`: `lumera-save:1:` + deflate-raw + Base64). „An GitHub senden“ öffnet ein
  vorausgefülltes Issue mit dem Label `bug` in `REPO` (`core/config.js`); ist der Link zu lang, kommt
  der Spielstand in die Zwischenablage. Der Spielstand wird schon beim Öffnen des Reiters gepackt,
  damit der Tipp auf „Senden“ synchron bleibt (sonst blockt iOS das neue Fenster).
- Berichte lesen: `gh api 'repos/Heschbert/lumera/issues?labels=bug'`. Den Spielstand aus einem
  Bericht spielt der Testmodus unter „Einfügen & laden“ wieder ein.
- `input/input.js` ignoriert Tasten, solange ein Textfeld den Fokus hat (`typing`).

## Spielstand

`core/save.js`: drei Speicherplätze (`lumera-v1`, `lumera-v1-s2`, `lumera-v1-s3`), Feld `v` = Formatversion (aktuell 7; v2 → v3 rechnet gespeicherte Oberwelt-Kacheln auf die neue Breite um, v3 → v4 die der sieben Dungeons mit Ostflügel, v5 → v6 Herzen zu Leben, v6 → v7 Talentbaum).
Profile: `S.name` (`cleanName`), `slotInfo` liefert den geprüften Stand mit, `writeSlot`/`freeSlot` zum Kopieren,
`exportText`/`importText` für Dateien (JSON oder gepackter Stand aus einem Fehlerbericht). Im Titel
(`ui/screens.js`) zeigt jede Karte Bild, Name, Epoche, Stufe, Fortschritt (`progressPct`), Waage und Spielzeit;
„⋯“ öffnet `profileScreen` (Umbenennen, Kopieren, Als Datei sichern über Teilen/Download, Löschen),
„Spielstand aus Datei laden“ legt eine Datei in den ersten freien Platz.
`load()` liest **immer** über `sanitizeSave()`: Typen, Wertebereiche und erlaubte
Schlüssel werden geprüft, alles andere verworfen. Formatänderungen:
`SAVE_VERSION` erhöhen und `migrate()` ergänzen, Test in `tests/unit/save.test.js` dazu.

## Sicherheit

- Content-Security-Policy in `index.html`: nur eigene Skripte/Styles/Schriften,
  kein Inline-Code, keine Fremd-Verbindungen.
- Text kommt nur per `el()`/`textContent` ins DOM; ESLint verbietet `innerHTML` u. ä.
- Kein `eval`, keine Netzwerk-Anfragen, keine Abhängigkeiten zur Laufzeit.
- Debug-Zugang `window.__dbg` und Karten-Editor (`debug/editor.js`, Taste E) nur mit `?debug`.

## Häufige Erweiterungen

| Vorhaben | Wo |
|---|---|
| Neuer Gegner | Werte in `ED` (`entities/enemies.js`), Verhalten als `case` in `updEnemy`, Pixel-Art in `render/art/enemies.js`, Zeichnen in `drawEnemy` (`render/actors.js`) |
| Neue Kachel | freie ID in `world/tiles.js` (+ ggf. `SOLID`), Grafik in `render/tileart.js` |
| Neuer Dungeon-Raum | Eintrag in `DUN` (`world/dungeons.js`); `npm test` prüft Lösbarkeit |
| Neuer Gegenstand | Text in `ITEM` (`game/items.js`), Nutzung in `entities/player.js → useItem`, Symbol in `render/hero.js → drawItemIcon` |
| Neuer Dialog | `talk()` in `game/npcs.js`, Kapitel-2-Gespräche in `game/story.js` |
| Neues Rätsel | Raumkarte `m` + `pz` in `DUN`; neue Rätselart in `puzzleSolved()` (`game/tools.js`) |
| Neue Region / Geheimnis | `world/regions.js`; `npm test` prüft Erreichbarkeit mit und ohne Werkzeug |
| Neue Aufgabe | Eintrag in `QUESTS` (`game/quests.js`) |
| Neues Musikstück | `SONGS` in `audio/audio.js` |

## Rückmeldungen im Bild (v1.42.0)
- Aufgabenabschluss (#50, `game/questfx.js`): `questWatch` vergleicht zweimal je Sekunde den
  Aufgabenstand mit dem letzten Abbild (neuer Spielstand → nur merken). Fertige Nebenaufgabe →
  Band „Aufgabe erfüllt“, fertige Epochen-/Hauptaufgabe → „Kapitel abgeschlossen“, weiterer
  Hauptschritt → kleines „Ziel erreicht“. Warteschlange, erst ohne Dialog und Intro; `drawQuestCard` in `hud.js`.
- Kapitelzählung im Menü (#51): `chapterTally`/`storyShare` in `game/quests.js` zählen jedes
  Kapitel aus seiner Aufgabe (fertige Epochen über `EPOCH_DONE` voll), nie mehr 0/0.
- Zustände am Rand (#52, `drawStatusEdge` in `hud.js`): roter Blitz bei Treffern (`game.hurtFx`),
  Herzschlag unter 25 % Leben, Gift dunkel-grün. Gift: `hurtPlayer(dmg, fx, fy, poison)`, Quellen
  `POISON` (Skorpion, Ratte, Moorhydra) und Pfeile der Bogenschützen im Moorgrund; `poisonTick`
  in `update.js` zieht 3 % je Sekunde, nie unter 1 Leben. Heiltrank, Wenna, Bett und Tod heilen es.


## Dialog und Fundmeldungen (v1.45.0)
- Antworten (#55, `ui/dialog.js`): Raster mit zwei Spalten, Tonfarbe als linker Rand. Antworten,
  die nichts tun (`EXIT`: „Später“, „Noch nicht“, „Nein danke“ …), bekommen `.exit` und stehen
  per CSS (`order`, `grid-column:2`) immer unten rechts; die DOM-Reihenfolge (Index für `cb`) bleibt.
- Funde (#56, `giveItem`): erster Fund mit Dialog und Erklärung, danach nur `showBanner(text, true)`
  (kleines Band oben mit dunklem Grund) und `done()` sofort.
- Bossvorstellung und Start-Intro laufen auch bei „Bewegung reduzieren“ (#53); nur Tests überspringen das Intro.

## Start und Testmodus (v1.48.0)
- Start-Animation (#70, `ui/intro.js`): Zeitleiste hält bei `HOLD` (Ende der Animation) an, die Flammen
  flackern weiter, „Antippen zum Starten“ blinkt. Tippen vorher springt ans Ende, Tippen danach (oder
  Enter/Leertaste) blendet zum Titel über. Während des Intros trägt `body` die Klasse `introrun`, der
  Drehhinweis `#rot` ist dann aus (#60); sein Text ist geräteneutral (#63).
- Testmodus (`?debug` oder Einstellung „Test“): Version steht im Meldefenster (`.rver`, #77; keine Marke im Spiel);
  im Hochformat öffnet „Fehler melden“ auch im Gespräch oder Menü, einmal je Drehung (#64, `update.js`);
  `body.reporting` blendet Dialog und Drehhinweis aus.

## Menüs (v1.49.0)
- Hauptmenü (#71, `title()` in `ui/screens.js`): Raster mit zwei Spalten und festem Rand (`max(28px, Notch + 18px)`);
  links Logo, „Weiterspielen“, darunter Hilfe und „Datei laden“ (`.tbtns`); rechts Spielstände als Karten,
  ⋯ hängt an der Karte, leere Plätze gestrichelt. Zielanzeige und Testversion sind auf dem Titel aus.
- Talente (#62): `.tgrid` mit Baum links und festem Kasten rechts (`.tside`, sticky); `reTal()` zeichnet neu
  und behält die Scrollposition.
- Tagebuch (#66): Waage kurz, Unterreiter „Entscheidungen“/„Fremde Seiten“ (`SUBS.diary`), Entscheidungen
  als `<details>` je Zeit (jüngste offen) und je Eintrag (Frage klappt auf).
- Abschlussbänder (#61, `questfx.js`): `kind` side (klein, silberblau, 2,4 s, ohne Licht), step (Ziel erreicht),
  chapter (groß, Licht), game (Geschichte abgeschlossen, wenn `mainProgress(S).ch` am Ende ist).

## Spielwelt-Feinschliff (v1.50.0)
- Zielpfeil (#67, `drawGoalArrow`): kein hartes Umschalten mehr; `inside` (0–1) misst, wie weit das Ziel im
  Bild liegt. Der Pfeil gleitet damit vom Rand zum Ziel, blendet aus und geht in den Stern über.
- Antworten (#69, `ui/dialog.js`): frisch erschienene Antworten sind `ARM_MS` (0,45 s) gesperrt und blenden ein,
  damit Weitertippen oder der Daumen am Steuerkreuz nicht ungewollt wählt (im automatischen Test aus).
- Kampf (#65): Mit lebendem Gegner in 56 px oder in der Arena startet A kein Gespräch (`interact`).
  Das Schwert trifft nicht durch Mauern/Zäune (`wallBetween`, Büsche und Schilf zählen nicht).
  `unstick(e)` setzt kleine Gegner aus festen Kacheln auf die nächste freie Kachel (nicht Bosse/Flieger).
- Doggo (#68): 0,76-fach gezeichnet, Position ungerundet, Tempo gleitet (`c.v`), folgt in 26 px Abstand,
  greift nur Gegner bis 72 px um Lio an, bellt länger vor dem Biss, Biss alle 1,1 s.

## Block J (v1.51.0)
- Start (#74): acht Flammen auf echtem Kreis (`R = min(0,22·H, 0,2·W)`) mit Goldlinie, Sternenhimmel, Glutfunken,
  Goldverlauf im Schriftzug, Vignette. Beim Tippen zum Starten wird `introrun` sofort entfernt: im Hochformat
  blendet das Intro direkt in den Drehhinweis über.
- Meldefenster: nur „An GitHub senden“ (#75), Version oben rechts (#77).
- Pausemenü (#78): erster Tipp auf „Hauptmenü“ zeigt „Speichern & beenden“ und „Ohne Speichern beenden“ (`noSaveBtn`).
- Fundmeldung (#76): kleines Band mit 72 % Deckkraft und durchscheinendem Grund.
- Rußheim (#72): Gaslaterne von (36,29) nach (37,30), sonst Sackgasse zwischen Lok, Schild und Marktstand.
- Nachtrag v1.51.1 (#79): Intro-Leinwand und Drehhinweis volle Bildschirmhöhe (`100lvh`, Maße aus `clientWidth/Height`),
  große Flamme mittig im Kreis (Fußpunkt `cy + s`), keine Glutspur und keine Goldlinie mehr; Kreis `R = min(0,22·H, 0,3·W)`.

## Endgegner und Doggo-Pflege (v1.52.0)
- Bossraum (#80, `updRoom`): beim Betreten setzt das Spiel Lio 2,2 Kacheln in den Raum; das Tor schließt so
  direkt nach der Vorstellung, an der Schwelle stehen bleiben geht nicht mehr.
- Boss-Kern (#73, `entities/bosscore.js`): `bossBuff` in `mkEnemy` (Zeichnung ×1,5, Trefferzone ×1,4,
  Leben ×1,55/×1,8/×2,05 nach `BOSS_TIER`). Zweite Phase hängt an `e.p2` (combat.js): `bossTime` lässt die KI
  30 % schneller laufen, `bossTick` erhöht den Schaden und löst die Schockwelle aus (Ring 0,9 s Vorwarnung,
  dann Treffer im Umkreis außer bei Rolle). `drawBossFx` zeichnet die Vorwarnung.
- Doggo-Pflege (#68, `game/companions.js`): `food`/`mood` je Begleiter, `S.comp.treats`; `careTick` (sinkt
  unterwegs in 30/25 min, steigt im Dorf), `feedComp`, `treatDrop` (12 % je Sieg), `careState` happy/ok/sad.
  happy: Biss ×1,25; sad: 70 % Tempo, bleibt zurück, keine Spürnase, meldet „Hunger …“. Streicheln +15 Laune,
  Kraulen im Menü +10. Menü: Balken und „Füttern (n)“. Ältere Stände starten mit 80/80 und 3 Leckerli.
- Nachtrag v1.52.1 (#79): Intro ohne aufsteigenden Funken und ohne Funkenregen, die Flamme wächst in der Mitte.
  Höhe von Intro und Drehhinweis aus `--fullh` (`syncFullHeight` in `render/view.js`): als installierte Web-App im
  Hochformat `screen.height`, weil iOS dort eine zu kleine Fensterhöhe meldet.
