# Architektur

Lumera ist eine statische Web-App ohne Build-Schritt: Der Browser lädt `index.html`,
die Styles aus `styles/main.css` und das Spiel als native ES-Module ab `src/main.js`.
Keine Laufzeit-Abhängigkeiten, keine Bild- oder Audiodateien – alles wird per Code erzeugt.
In der Wurzel liegt nur, was dort liegen muss (`index.html`, `sw.js` für den Geltungsbereich, Manifest,
`.nojekyll`, ESLint-Einstellung); Icons und Schriften in `assets/`, Doku in `docs/`.
Epochen folgen einem Muster: `world/<id>.js` (Karte, Orte, Bewohner) und `game/<id>.js` (Ankunft, Gespräche,
Entscheidungen) mit id = stone, anti, sea, steam, elec, city, space; Lumera: `world/overworld.js`,
`world/regions.js`, `game/prologue.js`, `game/story.js`.

## Schichten

```
main.js ──► ui/screens ──► game/* ──► entities/* ──► world/*  ──► core/*
              │              │            │
              └──► render/* ◄┴────────────┘          audio/, input/ (von allen nutzbar)
```

| Ordner      | Verantwortung                                                            | Darf DOM/Canvas nutzen?   |
| ----------- | ------------------------------------------------------------------------ | ------------------------- |
| `core/`     | Konfiguration, gemeinsamer Zustand, Spielstand, Zufall                   | nein                      |
| `world/`    | Kachel-IDs, Oberwelt- und Dungeon-Erzeugung, Farbpaletten                | nein                      |
| `entities/` | Held, Gegner, Kampf, Bewegung/Kollision                                  | nein (nur über `render/`) |
| `game/`     | Spielablauf: Update-Schleife, Räume, Gegenstände, Gespräche, Weltwechsel | nein                      |
| `render/`   | Alles, was zeichnet: Kacheln, Chunks, Figuren, Szene, HUD, Canvas-Setup  | ja                        |
| `audio/`    | Soundeffekte und Musik (Web Audio)                                       | –                         |
| `input/`    | Tastatur, Touch-Joystick, Bildschirmtasten                               | ja                        |
| `ui/`       | Dialogfenster, Vollbild-Bildschirme, DOM-Baukasten `el()`                | ja                        |

`core/` und `world/` sind bewusst frei von DOM und Canvas (nur `save.js` nutzt – abgesichert – `localStorage`). Deshalb laufen die Unit-Tests
(`tests/unit/`) direkt in Node.js. `tests/unit/layers.test.js` wacht darüber: `world/` importiert nur `world/`
und `core/`; `core/` nur `core/`, mit einer Ausnahme: `core/save.js` prüft Teile des Spielstands mit den
DOM-freien Funktionen aus `game/progress.js`, `game/loot.js`, `game/companions.js` und `game/choices.js`.
Seit v2.5.6 prüft der Test außerdem, dass `game/` und `entities/` weder zeichnen (`cx`/`cv`) noch das DOM
anfassen (`document`, `window`, `el()`): Zeichnungen liegen in `render/` (z. B. `yard.js` für Übungshof und
Waffenplatz, `questcard.js`, `secrets.js`, `bossfx.js`, `death.js`), Tafeln und Knöpfe in `ui/` (`fallScreen` in
`screens.js`, `actionButtons` in `itembar.js`), `isPortrait()` in `input/`. Die Spielmodule geben dafür nur
Zustand heraus (`TUT_YARD`, `ARMS_YARD`, `secretFx()`, `SHOW`, `WAVE_R`). Lios Fall steuert `game/death.js`.
`entities/` und `game/` greifen gegenseitig aufeinander zu (Treffer lösen Beute, Erfahrung, Bossende aus);
Module mit DOM testet Node über `tests/unit/helpers/dom-stub.js`.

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
- Ostflügel (`world/wings.js`): Moostempel und die vier Hallen der Linsen (seit v3.8 nicht mehr Düne und Gezeiten) bekommen eine vierte Raumspalte mit Rätselraum
  und Kampfraum, in dem der große Schlüssel liegt; `addWings()` hängt sie an `DUN` an.
  `tests/unit/puzzles*.test.js` löst jedes Schieberätsel (bis vier Blöcke) per Suche.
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
  muss `solvePlates` (`tests/unit/helpers/sokoban.js`) bestehen; die Truhe `$` zählt dabei als Hindernis.
  `puzzleTip` in `game/hints.js` ergänzt Hinweise zu Abgründen und überzähligen Blöcken.

- Von Hand entworfen (v3.10): die je drei Rätselräume in Bärenhöhle, Tempelberg und Sternenreaktor. Symmetrisch, erst leicht, dann
  schwerer; im Reaktor führt kein Zug in eine Sackgasse (Test in `kits.test.js`). Neue Räume bitte ebenso prüfen.
- Epochen-Dungeons (seit v3.3–v3.5): Jeder ist in `world/dungeons.js` eigens gebaut und hat ein **Zeitwerkzeug** (liegt in der
  Truhe des ersten Kampfraums), eine eigene Rätselregel, einen Lernraum und drei schwerere Räume. Weiter geht es durch
  Rätseltüren (`q`) oder ein Stahltor (`h`, `main`); Abkürzungen `z` öffnen sich von hinten.
  | Dungeon                                                                                                                            | Werkzeug (`items`)   | Regel                                            | Dateien          |
  | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------ | ---------------- |
  | mammoth                                                                                                                            | `fire` Glutfackel    | brennt `GLUT` Felder weit, Schalen, Eis, Zugluft | `world/kits.js`  |
  | labyr                                                                                                                              | `beam` Bronzespiegel | Lio lenkt Sonnenstrahlen, dreht Spiegel          | `world/kits.js`  |
  | nebel                                                                                                                              | `horn` Sturmhorn     | alle Boote fahren zugleich bis zum Hindernis     | `world/kits.js`  |
  | mine                                                                                                                               | `jet` Dampfstoß      | Loren, Förderbänder, Schaufelräder               | `world/band.js`  |
  | plant                                                                                                                              | `magnet` Volt-Magnet | Eisen leitet Strom                               | `world/strom.js` |
  | tv                                                                                                                                 | `holo` Hologramm     | Abbild hält Platten, Tausch der Plätze           | `world/kits.js`  |
  | reactor                                                                                                                            | `grav` Schwebegurt   | schwebt geradeaus bis zum Hindernis              | `world/kits.js`  |
  | Die fünf Baukästen in `world/kits.js` sind reine Zustandsmaschinen (`init`, `solid`, `act`, `step`, `won`, `done`). `game/kits.js` |
  | schließt sie an Kacheln (`KSO`/`KFL`), Lio und Gegner an, `render/kits.js` zeichnet sie, `charsOf(def)` liefert die Zeichen einer  |
  | Raumkarte. Neue Karte: Zeichen setzen, Zahl der Züge in `tests/unit/kits.test.js` eintragen; der Löser                             |
  | (`tests/unit/helpers/kits.js`) beweist sie. Außerhalb ihrer Dungeons sind alle Werkzeuge Kampf- und Hilfswerkzeuge.                |
  | Rauchtest-Gruppe „Zeitwerkzeuge“ spielt alle Rätsel mit den Wegen der Löser durch.                                                 |
- Zeche von Rußheim (v3.4, Zeitwerkzeug „Dampfstoß“, `items.jet`): eigener Aufbau in `DUN.mine` (Kesselhaus in der Mitte). Räume mit
  `pz: 'band'`: Bänder (`> < ^ v` fest, `1–4` rot, `5–8` blau) tragen Glutloren (`K`) in Öfen (`F`, nehmen nur vom Band); Dampf
  treibt Loren drei Felder weit und kehrt mit den Rädern `r`/`b` die Bänder ihrer Farbe um; `O` wirft die Lore an ihren Platz
  zurück; `H` ist ein Stampfer. Regeln in `world/band.js` (`jet`, `beltDir`), Ablauf in `game/steamjet.js` (`game.band`, bei jedem
  Betreten neu, nichts davon gespeichert), Bild in `render/band.js`, Löser `tests/unit/helpers/band.js`. Bänder tragen auch Lio,
  Gegner und Beute. Der Automat hat `WEAK: ['steam']` (Dampf oder angeblasene Lore).
- Stahltore: Texte, Zähler und Einführung je Dungeon in `game/gate.js` (`GATES`), Lampen `gateLamps` in `render/strom.js`.
  Umgebaute Dungeons brauchen in `core/save.js` einen Schritt mit `rebuilt(s, id, keep)`.
- Volt-Kraftwerk (v3.3, Probe für „ein Zeitwerkzeug je Epoche“): eigener Aufbau in `DUN.plant`. Räume mit
  `pz: 'strom'`: Eisen (`EIS`) und Kabel (`KAB`, Bodenschicht) leiten; gelöst, wenn alle Relais (`E`) Strom haben und Eddas Lampen
  (`N`) dunkel sind. Lichtbögen (`A` → `ARC`) sperren, solange ein Kabel daneben Strom führt, und bleiben nach der Lösung aus.
  Regeln ohne Zustand in `world/strom.js` (`flow`, `magnetMove`), Ablauf in `game/magnet.js` (`useMagnet`, `slideTick`, `refresh`),
  Bild in `render/strom.js`. Türtyp `h`: Stahltor (`KTOR`), offen, sobald alle Räume in `main` gelöst sind (`solveRoom`).
  Gelöste Blockstellungen werden gespeichert, ungelöste Räume beim Betreten zurückgesetzt. Der Löser
  `tests/unit/helpers/strom.js` beweist jede Karte (Zahl der Züge in `strom.test.js`): neue Karten zuerst dort prüfen.
  Der Dynamo hat `WEAK: ['magnet']`: Strahl oder abgestoßener Eisenblock (Schaden 4, zerspringt, kommt nach 5 s wieder).
- Höhlen der Epochen (#91, v2.3, `world/epochcaves.js`): `addEpochCaves(DUN)` legt `k_<epoche>` an (ein Raum, eigenes
  Schieberätsel `PUZ`, Preis Herzstück oder Lichtsplitter). `placeEpochCave(w)` (in `epochWorld`) setzt den Eingang
  (`CV` im Felsrahmen) auf den am weitesten vom Strudel entfernten offenen 5×5-Platz, den eine Breitensuche vom
  Strudel erreicht (Tore und Büsche zählen als passierbar). Sammelstand: Höhlen zählen Lumera + Epochen, Geheimnisse
  zusätzlich Doggos 26 Grabstellen.

### Küste von Lumera (#106, v2.7)

- Regel „Kein Satz ohne Bild“: Nennt ein Text einen Ort, ist er zu sehen; sonst bauen oder Satz streichen.
- `coast()` in `world/overworld.js`: Meer westlich des Dorfes bis an den linken Kartenrand (#122, Migration v17) (`SEA`, Uferlinie `SHORE` je Zeile), zwei Felder Klippe
  (`KL`, fest) unter dem Leuchtturm, begehbare Leiter (`LTR`, x 27). Der Weg ins Moor (x 2–14) bleibt trocken.
  Läuft nach dem Kartenrand, damit das Riff vor dem Moor stehen bleibt. `w.sea` ist der Meeresbereich.
- `world/arena.js` + `render/arena.js`: Amphitheater von Aurelia. Maße (`ARENA`), Türen (`DOORS`) und Grundriss in `world`; Bau einmal
  vorgezeichnet, Publikum (`game.crowd` 0–1), Wimpel, Feuerschalen, Torbau und Fallgitter (`world.bars`, `gateTick`) live.
- `world/substation.js` + `render/substation.js`: Umspannwerk (`YARD`, `MASTS`), Uhr, Lichtbogen, Tor (`world.arcs`, `arcGate` in
  `game/elec.js`). `render/sheet.js`: vorgezeichnete Bilder für große Bauwerke.
- **Begehbare Räume in den Epochen:** `w.rooms = {'tx,ty': 'raum'}` macht eine Kachel zur Tür (hineinlaufen oder A → `enterHouse`). Raum in
  `ROOMS` (`world/interiors.js`): `ex` Ausgangsspalte, `song`, `goal(S)` Ziel im Raum (Pfeil, Stern), Einträge mit leerem Namen sperren nur.
  `game.stageFocus.head` hält in Szenen die Bildoberkante fest (Bilder an der Wand bleiben über der Dialogbox sichtbar).
- `world|game|render/museum.js`: Stadtmuseum (Fassade `FRONT`, Halle `HALL`, sieben Stücke `PIECES`, Führung `tour`).
- `world|game|render/aurelia.js`: Heiligtum der Pythera (Gesichte `game.vision`), Tempelarchiv (Raum `scrolls`, Tuch `game.unveil`),
  Bronzetor (`game.gateT`), Volk auf der Agora (`CROWD`, `hop` = Jubel/Wut), Wurf und Flucht (`game.thrown`, `disperse`).
- `world|game|render/volthafen.js`: Festbühne (`TRIBUNE`), Gäste, Feier (`feastTick` startet sie auf dem Platz; `game.voltAt` Beginn der
  Lichtwelle, `Infinity` = Hebel noch oben; `game.lever`, `game.sip`), Armenviertel. `world/graveyard.js`: Armenfriedhof von Rußheim.
- `world|game|render/lumen.js`: Mondstation: Atrium (`ATRIUM`, Erde als Hologramm), Kommandobrücke (`BRIDGE`, Raum `bruecke`),
  Startanlage (`PAD`), Landeplatz. `bridgeScene` ist die Szene mit Morrhan auf dem Monitor; `game.bridge` = {alarm, cam: 'mor'|'open', t0}.
- `world|render/wrecks.js`: Schiffsfriedhof (`WRECKS`, Steg `PLANKS`, treibendes Floß `RAFT`, siehe „Seefahrt als Spielszenen“); `COVE` = dort weicht die Nebelwand zurück.
- `render/coast.js`: Klippe, Leiter, Boot, Aldrens Bank (nach `c0_night` sein Grab), Wassertiefe (`isSea`), dazu
  bewegt (`coastFx` aus `scene.js`): Brandung, Muscheln, Möwen (nur vor der Nacht oder im besten Ende) und graue Flecken
  (2 plus je Heiligtum einer, nach der Nacht sechs, mit `void_gone` keine). Texte an Boot und Bank über `w.acts` →
  `useProp`. Seerosen wachsen nicht mehr im Meer. Test: `tests/unit/coast.test.js`.
- Kap Weißwind (v2.8): Der Zeitstrudel liegt auf dem Kai (43,34), `w.crossAt` hält die Wegkreuzungen in der Südstadt.
  `render/ships.js`: `SHIPS` (Galeere mit Nerea, Fischerboot, Wracks, Flaggschiff) und `fogFx` (Nebelwand ab `w.fog[0].x0`,
  Lagunennebel `w.fog[1]`, Sturmlaterne am Bug grau → golden; nach `done.nebel` dünner, nach `sea_end` fort). Unter Schiffen ist
  die Bodenschicht `WA`, sonst entstehen Uferkanten. `seaArrive` schwenkt erst mit `camFocus` aufs Meer.

- Rußheim und Lumen City (v2.9): `render/metro.js` mit `drawMetro` (Schlote, Hochofen, Walzhalle, Bänder, Kreuze, Zeitungen,
  Neonhäuser), `metroGround` (Bänder, Glut grau → rot, grauer Straßenzug `w.grey` bis `done.tv`) und `metroFx` (Rauch und Ruß
  nur bis `done.mine`, Neon). Rußboden ist `AS` mit eigener Farbe. Lumen City ist immer Nacht (`darkBase`). Der Fernsehturm
  steht bei y 8 (Eingang 30,11), damit die Spitze auf die Karte passt.
- Volthafen (v3.10): Pflaster statt Wiese, immer Nacht (`ALWAYS_NIGHT` in `render/tools.js`). `render/voltnight.js`: Laternen gehen bei der
  Ankunft als Welle vom Strudel aus an (`game.voltAt`), Fenster, Lichterketten; steht das Kraftwerk still, brennen nur Kerzen, bis Edda
  (gerettet, nach Kapitelende) neue Lampen baut (`voltOn`). Straßenmusik: Figuren mit `plays`.
- Vorspann (v3.11, `game/opening.js`, Bild `render/opening.js`, Bedienung `ui/opening.js`): Ein neues Spiel beginnt mit sechs Einstellungen in
  der echten Welt (`SHOTS`: Boot im Sturm, Mädchen im Schnee, Leuchtturm, graue Flecken, Titel, Morgen). `game.state` ist 'cine',
  `openingTick` läuft statt `update`. Die letzte Einstellung (`live`) gleitet bis zur Spielkamera. Tippen: nächste Einstellung, `#nx`: Ende.
- `game/vistas.js`: Ausblicke. Beim ersten Betreten schwenkt die Kamera (`camFocus`) auf den großen Ort jeder Zeit (Höhle,
  Tempelberg, Flaggschiff, Hochofen, Kraftwerk, Fernsehturm, Reaktor), dazu ein Satz; Flagge `v_<id>`.

## Rendering

- Statische Welt wird in Chunks (16×16 Kacheln, `render/chunks.js`) vorgezeichnet –
  erst, wenn ein Chunk ins Bild kommt. Höchstens `MAX_CHUNKS` liegen gleichzeitig im
  Speicher; der am längsten unbenutzte wird wiederverwendet. Pro Bild werden nur
  sichtbare Chunks kopiert.
- Kamera (`game/camera.js`, #96, #97, #125): `camFocus` zielt auf die Mitte zwischen Lio und dem
  Sprecher und hebt das Bild, bis die unterste Figur über der Dialogbox steht (`DLG_FREE`); eine Szene kann
  mit `game.camFocus = {x, y}` (Pixel) ein eigenes Blickziel setzen, es endet mit dem Dialog.
  Steht Lio zu weit vom Sprecher weg, geht er selbst hin (`gather`, Weg aus `world/path.js`). Gespräche fährt die Kamera
  schnell an, Bühnen rückt sie näher heran (`setZoom` in `render/view.js`, `stageFocus.zoom`).
- Richtungspfeil (#99): `clearOfButtons` in `render/hud.js` rückt ihn zur Bildmitte, bis er neben allen
  sichtbaren `.btn` liegt.
- Tipps (#101, `game/hints.js`): kurz (Bosstipps wenige Wörter); außer Bosstipps warten sie, bis 1,5 s lang
  kein Gegner in der Nähe ist und Lio nicht getroffen wurde (`calm`). Anzeige 4–8 s je nach Länge.
- Licht: `render/tools.js → darkness()` liefert Dunkelheit und Lichtradius (Tag/Nacht auf
  der Oberwelt, dunkle Räume, Höhlen, Laterne). Fackeln, Säulen und Kristalle sind Lichtquellen.
  Die Lichtebene `lightC` hat Viertelauflösung (`LIGHT_DIV` in `render/view.js`) und wird weich hochskaliert
  (Leistung: Dungeon bei 4-fach gedrosselter CPU 37 → 55 fps).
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

- Aussehen je Epoche (#90, v1.63, `render/epochlook.js`): `LOOK[w.id]` gibt Rasenfarben und Halme (`drawGround` für
  G/DG/FL), Randfelsen (`RO` in `drawObj`) und Baumkronen (`buildTrees(look)` in `scene.js`, Cache je Epoche und Maßstab).
  Lumera und Dungeons haben keinen Eintrag und sehen aus wie zuvor.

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
- Kleine Dinge in Dungeon-Räumen (`render/decor.js`, #147): je Stil (`pal`) Wand- und Bodenstücke in `THEMES`, fest in die Bodenebene
  gemalt (`chunks.js`), nie an Türen, Truhen oder Rätselteilen; dort auch die hellen Schwellen offener Durchgänge (`doorway`).
  Kulissen der acht Lumera-Bossräume in `render/lairs-lumera.js`, Pinselstriche in `render/ink.js`.
- Kulissen der Bossräume (`render/lairs.js`): je Epochen-Dungeon `paint` (einmal vorgezeichnet) und `live` (folgt den
  Flaggen, z. B. `sven_dead`: Bildschirme schwarz, `edda_dead`/`edda_saved`: Stadtlichter gehen aus). Nur Zeichnung an der
  Nordwand und flach am Boden, keine Kollision. `bossStage` und `castFinale` setzen `stageFocus.head`, damit die Wand über
  den Figuren im Bild bleibt. Moosforst (`render/moss.js`): blass bis zum Sieg, dann Farbwelle (`game.mossWave`), grauer
  Fleck am Treffpunkt mit dem Fremden. Urfeuer: `game.fireAt` lässt es hochschlagen, `tribeToFire` holt den Stamm.
- Übungshof (#41, `game/tutorial.js`): Aldren bietet nach der Klinge eine kurze Übung an
  (nur neue Spielstände, ablehnbar). Eigene Welt `tut`: Sandhof der Wärter (`w.yard` →
  `yardSand`/`palisade`/`yardStone` in `render/tileart.js`), Requisiten `PROPS` (u. a. `hay`, `target`,
  `banner`, `torch`, `well` in `INTERIOR`), Morgenlicht, Staub und Fackelschein in `drawTutWorld`.
  Geführt über Phasen `game.tut.ph`: `hello` → je Station `walk` (Aldren geht hin) → `task`
  (Ansage, Zähler `need`, Versuch = steigende Flanke von `hit`) → `praise` (Lob, 1,8 s Pause) →
  `end` → `free` (freies Üben). Vier Stationen in `STEPS`: Laufen, Kombo, Rundumschlag, Rolle; Strohpuppen
  (`dummy` in `ED`). `store()` speichert nicht, solange `game.tut`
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
- App-Logo: `node tools/logo.mjs` schreibt `assets/icon-512.png` und `assets/icon-180.png`: Pixel-Flamme im 48er Raster (im Skript), ganzzahlig vergrößert.
- Schwierigkeit: `DIFFICULTIES` in `core/settings.js` (Schaden, Lebenskraft und Tempo der Gegner,
  Herzen, Erfahrung; nach dem Fallen immer volles Leben); Lios Fall spielt `render/death.js` (`game.death`, Dauer `DEATH_T`), danach die Tafel, abgefragt über `diff()`. Während des Falls (#102) zeichnet `render()` kein HUD und `fallStart` (`ui/screens.js`) blendet Tasten, Ziel, Tipp und Dialog aus (`body.falling`).

## BEIZ

- Raum in `world/interiors.js` (`beiz`, 18 × 11): oben links nur Deko (Lebensanzeige), Tanzfläche in
  der Mitte, Kartentisch, Boxsack und Bar frei sichtbar. Innenräume rücken nach links, weg vom
  Tastenblock (`clampCam` in `game/camera.js`). Neonschilder aus Pixelbuchstaben (`neonText` in
  `render/tileart.js`), innen `in_neon` (nach `brick_club`: BRICKS).
- `game/beiz.js`: Dr. Munti (DJ, Quiz `quizRound`: zwei Fragen KSC, zwei zur eigenen Reise `REISE`, eine aus `QUIZ`), Don Gebo (Wettrauchen `smoke`, Ware
  mit Rausch über `startTrip` in `render/fx.js`: blow schnell, wiese langsam, molly Farben),
  Mark Travolta (`run`, Dance-Battle, Tempo zieht an, Combo), Body (Boxsack `punch`), Bar (`barDrink`: ab drei Drinks der
  Mix). `clubTick` bewegt Mark und lässt Don Gebo qualmen. Minispiele in `ui/minigames.js`.
- `game/club.js` (v3.6): nach `brick_club` Umbau (`dressClub`: Teppich, Bild; mehr Licht in `drawClub`) und einmalig der
  Eröffnungsabend (`openingNight`, Flagge `club_open`) mit den überlebenden Gefährten (`GUESTS`).
- Einsätze (#119, v3.2): `bet` nimmt 10 Funken für Wettrauchen, Boxsack und Dance-Battle; Sieg bringt 20 Funken und zwei
  Bierdeckel (`S.marks`), nach einer Niederlage endet die Szene (`onLose`). Die Vitrine (`game/prizes.js`, Requisit `prizes`)
  tauscht Bierdeckel gegen Kleidung für Lio (`PRIZE_LOOK` in `render/hero.js`), Zierde für Doggo und zwei Tracks (`club3`, `club4`).
  Flaggen `bz_<id>` (gekauft) und `bzon_<id>` (getragen).
- Sid und Zora gibt es nicht mehr: Don Gebo steht auf Sids Platz; Sids Schmuggelware (Schmugglerkarte, Glücksmünze) gibt es nicht mehr. Trips dauern 75–90 s. Easter Egg: wer im Rausch `travel()` nutzt, bekommt die Flagge
  `trip_<art>` (blow/wiese/molly/mix); `fxTick` in `render/fx.js` stellt den Rausch daraus nach dem Laden
  wieder her. Das Gegenmittel bei Don Gebo (`gegenmittel`) löscht Flaggen und Rausch. Keine Migration nötig
  (Flaggen sind 0/1, ältere Spielstände haben sie einfach nicht).
- Ton: bewusst derb, siehe CLAUDE.md (vor dem Release auf U18 prüfen).

## Fortschritt, Ausrüstung, Entscheidungen

- `game/loot.js` (seit v2.6, #100): vier Plätze (`SLOTS`: Waffe, Rüstung, Amulett, Ring, in `S.eq`),
  kein Rucksack. Fünf Seltenheiten (`RARITY`), Eigenschaften (`MODS`, mit Obergrenzen), Grundnamen je
  Epoche, benannte Einzelstücke (`UNIQUES`). `rollItem` würfelt ein Teil, `gear` summiert die angelegten.
  Jeder Fund geht durch `takeLoot` (`where`: eq/alt/relic/melt): Ist er besser (`score`), wird er angelegt, das alte Teil
  bleibt je Platz als Ersatz (`S.alt`, #113) und nur der frühere Ersatz wird zu Funken (`salvageValue`). Schwächeres
  ersetzt höchstens einen schwächeren Ersatz. `swapAlt` tauscht jederzeit; trägt Lio bewusst das schwächere Teil
  (`pinned`), landen Funde nur noch im Ersatz. Einzelstücke (#114) kommen ins Andenken-Regal (`S.relics`, `wearRelic`) statt
  zu Funken, fallen erst, wenn Lio die Figur kennt (`UNIQUES[].f`), jedes nur einmal, und wachsen mit Lios Stufe
  (`growUniques`). Menü: Seite „Lio“ in `ui/menu-held.js`. `lootText` für Meldungen.
  `sanitizeItem` prüft Teile aus dem Speicher und rechnet alte Grundwerte um (`OLD_MODS`: Stärke → Schwertschaden
  usw.). Heiltränke in `S.pots` (`potMax` = 6). Gegner lassen Beute in `entities/combat.js` fallen; das
  Menü zeigt die Plätze unter Held → Übersicht, Symbole aus `ui/itemicon.js`. Bricks Sonnenbrille ist
  ein Andenken (`flags.glasses`, `glassesOn`), unter Held → Taschen auf- und absetzbar.
- `game/companions.js` (#33, v1.43.0): Nur Doggo läuft mit (`COMPANIONS.doggo`). Spielstand
  `S.comp` (`have.doggo`, `act`, `heart`), Werte (`compStats`), Bindung (`addBond`, `bondLevel`,
  Spezial ab Stufe 3, `petDoggo` alle 30 s), Kraulen (`talkLine`). Seit v2.6 ohne eigene Ausrüstung:
  `compStats` wächst mit Lios Stufe und der Bindungsstufe.
  Gefährten der Geschichte (Talia, Maren, Kessel, Ida, Kira, Robbi) laufen nicht mit:
  `joinCompanion`/`leaveCompanion` setzen dafür `ally_<id>`/`gone_<id>`, abgefragt mit `ally(id)`.
  `entities/companion.js` steuert Doggo (`game.comp.pose`: stand/sit/sniff/lie; folgt schräg
  hinten, setzt sich nach 1,2 s, legt sich nach 9 s, bellt vor dem Biss, wittert Truhen,
  `petCompanion` über A in `entities/player.js`). `render/companion.js` zeichnet ihn je Pose.
  In der BEIZ (#104) bleibt Doggo drinnen links neben dem Eingang sitzen (`updCompanion`, `world.inside === 'beiz'`).
  Doggo findet Lio in der Steinzeit (`fennpup` in `world/stone.js`). Spielstand v9 macht aus
  `fenn` `doggo`, aus den übrigen Begleitern Flaggen; v11 gibt deren Ausrüstung an Lio (bestes Teil je Platz).
- `game/choices.js`: Entscheidungen und Tagebuch. `S.story` hält die Waage (`light`,
  `shadow`), die getroffene Wahl je Entscheidung (`ch`), wie Figuren Lios Ton in Erinnerung
  haben (`mem`) und das Tagebuch (`log`). `choose(id, k, {t, k, tone, light, shadow, npc})`
  hält eine Wahl einmalig fest, `consequence(id, text)` trägt nach, was daraus wurde.
  Licht gibt mehr Leben (`lightLife`, in `maxLife`) und Nachlass bei Händlern (`price`; Läden laufen über
  `shop()` in `game/shop.js`: nach einem Kauf „Noch etwas?“, voller Vorrat kostet nichts, #105),
  Schatten mehr Schaden (`shadowDmg`, in `power`). Auswahlknöpfe mit Ton: `ask()` in
  `ui/dialog.js` nimmt Optionen als `{ t, tone }` (`ehrlich`, `mit`, `hart`, `still`).
  Das Menü zeigt alles unter Reise → Tagebuch, die Waage auch dort.
- `game/progress.js`: Stufen und Erfahrung (`gainXp`, `xpNext`, bis Stufe 50). Keine Grundwerte mehr
  (seit v2.6): Leben (`maxLife`: 40 + 9 je Stufe + 3 je Lichtsplitter + Boni) und Schaden (`power`: +9 % je
  Stufe) wachsen fest; Ausweichen 0,2 % je Stufe (höchstens 10 %); Licht 20 + 1,5 je Stufe + 2 je Splitter.
  `refreshStats`, `heal`, `addLife`; `S.max` ist abgeleitet. Gebietsstufen (`areaLevel`) für Gegnerstärke
  und Erfahrung, Schaden nach Gebietsstufe/Abwehr/Ausweichen (`damageTaken`). Dazu Schmied-Stufen
  (Gluterz + Funken).
- Schmied (#115, v3.2): `swordLv` und `armor` sind Hadras Schliff und Verstärkung und gelten für **jede** getragene
  Waffe oder Rüstung (Menü: „Gladius +1“). Aldrens Glutklinge ist ein Einzelstück (`giveGlutklinge`), geht also nie verloren.
- Flammensegen (#100, v2.6; #117, #118, v3.2): `BLESSINGS` in `game/progress.js` – zehn Wahlen: Moos-, Sand- und
  Gezeitenfeuer, die vier Linsen (`at: 'lens'`, `blessReady`) und sechs Flammen der anderen Zeiten, je zwei Segen. Ein Segen setzt feste Ränge aus
  `TALENTS` (die Tabelle bleibt die Wirkungsliste); `S.bless[at]` = 0 oder 1, `S.talents` wird daraus
  abgeleitet (`blessedTalents`, gleiche Talente addieren sich bis `max`). `chooseBlessing`, `openBlessings`.
  `game/blessing.js` (seit v3.7) fragt **nie von selbst**: Der Menüknopf trägt einen Punkt (`#bM.news`), gewählt wird im Menü unter
  Kräfte (`takeBlessing`), einmalig kommt ein Tipp. Der Neonsegen wartet, bis Lio die BEIZ betritt (`bless_tv`). Pythera bzw. nach `an_sealed` Pimon kehren gegen Funken
  einen der drei zuletzt gewählten Segen um (`oracleRebless` in `game/anti.js`, `reblessCost`).
  Sichtbare Wirkungen stehen in `game/gifts.js` (Sandklingen als `shots` mit `k: 'blade'`, Staubwolke, Flutring, Schutzlicht
  `P.ward`, Blitz, Brand `e.burn`, zweites Aufstehen `game.riseAt`); sie lösen keine Rätsel aus. Artikel: `withThe`, `ofThe`.
  Sprachregel (#116): In Lumera brennen drei **Leuchtfeuer**; die acht **Flammen** sind der Leuchtturm und sieben Zeiten.
  Aufgabe „Die Flammensegen“ (`bless` in `game/quests.js`). Fähigkeiten (`skill: 1`)
  liegen auf der blauen Lichtkugel (`S.skill`) und kosten Licht (`S.lp`, `maxLight`, `lightRegen`,
  `skillCost`). Gewirkt wird in `game/skills.js` (`castSkill`: Lichtschlag, Heilung, Lichtkreis = Id `lantern`;
  `lightTick`), Knopf `#bL` bzw. Taste F; er vergrößert den Lichtkreis (`darkness` in
  `render/tools.js`). Menü: Seite „Kräfte“ (`ui/menu-powers.js`). Spielwerte wie Rollen-Abklingzeit,
  Aufsammel-Radius oder Vorratsgrenzen kommen **nur** über `stat.*` – nie fest im Code.

## Geschichte: Kapitel 0–7 (Ablauf je Epoche)

- Spielbare Schlüsselszenen (#81, v1.62): Nacht der Leere (`prologue.js`): nach kurzen Textblöcken kriecht Staub sichtbar
  auf Mira zu (`game.nightAct`, `nightTick`): zu Mira laufen = Wahl 0, nach dem Fremden schlagen = 1, nach `NIGHT_DUST_T`
  (6,5 s) = 2 (erstarrt). Danach geht Lio selbst zu Aldren (`game.nightAldren`, spätestens nach 25 s). Bricks Opfer
  (`city.js`): Wahl `ci_brick_last` („Komm mit!“ / „Ich halte sie mit dir auf!“), dann Flucht vor der Leere im Bossraum
  des Fernsehturms (`brickFlight`/`flightTick`, Front von Osten in `FLIGHT_T` = 7 s; Tor wird geöffnet; außerhalb des
  Turms entfällt die Flucht). Beide Ticks laufen aus `update.js`; `talk()` ist währenddessen gesperrt.
- **„Wer ist Mira?“ (v3.0, #107–#110, Konzept `docs/STORY-KONZEPT.md`): Mira ist Nova.** Bausteine:
  - `game/memory.js`: `MEMORIES` (sechs Erinnerungen, je gerettetem Schattenträger eine, mit Muschel derselben Zeit). `payPrice(id, next)`
    nach jeder Rettung: Bild leuchtet auf und verlischt (`mem_<id>`), eine gefundene Muschel hält es oder holt es später zurück
    (`isLost`, `lostCount`). `priceHint` nennt den Preis vor der Wahl, sobald `mem_known` gesetzt ist. `miraNews` markiert Lumera im Strudel.
    Alte Spielstände ohne `mem_*` gelten als gehalten. Miras Sätze dazu in `talkMiraGrey`; Menü Reise → Tagebuch → Mira.
  - `render/memory.js`: Erinnerungsbilder (`game.memFx`), Abendlicht (`game.dusk`), Riss im Reaktor (`game.rift`).
  - `game/stage.js`: `stage(o, play)` blendet um, stellt Gäste auf, versteckt Bewohner, räumt mit `end()` auf.
  - Die vier Töne: `hum()` in `audio.js`; `♪ ♪ ♪ ♪` im Dialogtext lässt sie erklingen, `– – ♪ ♪` nur die letzten beiden.
  - Letzter Abend (`game/evening.js`, `game.evening`, aus `nightTick`): spielbar zwischen zwei Seiten von `ladderEvening`. Lio geht an
    Miras Hand zu `SPOTS`, dort Sprechblase statt Dialog. Mira ist dabei nicht fest (`physics.js`), ebenso in der Flucht.
  - Szenen: Leiter (`ladderEvening`), Morrhan in der Arena (`morrhanArena`, `an_mor`), nach dem Kraken (`tooLate`), Angebot vor
    dem Fernsehturm (`morrhanOffer`, `ci_offer`, angenommen: `ci_deal`), Stille nach Bricks Tod (`game.quiet`, Neonsegen erst in der BEIZ),
    Nova im Atrium (`novaTick`, `sp_nova`), Flammenfalle (`trapSprung`, `amu_taken`), Enden mit sichtbaren Figuren (`castFinale`).
  - „Zu spät“ (`game/sinking.js`, #111): nach dem Kraken Szene an Deck (`genDeck`, Welt `deck`), Morrhan löscht die Laterne
    (`sea_lost`), dann `game.sink`: `sinkTick` flutet das Deck von Westen in `SINK_T` Sekunden, drei Schläge befreien je einen aus
    `CREW` (`sea_s_<id>`). Lio stirbt dort nicht. Danach `gotEpochFire` mit eigenem Text, `applyEpochState` versenkt das
    Flaggschiff, Gerettete stehen am Kai, die Tafel (`missingBoard`) nennt die Toten. Alte Spielstände ohne `sea_lost` bleiben, wie sie sind.
  - `game.stageFocus` lenkt die Kamera auf Seiten ohne sichtbaren Sprecher.
  - `game/guests.js`: Spricht ein Gefährte, der nirgends in der Welt steht, tritt er bis zum Ende des Gesprächs neben Lio (`LOOK`).
  - Nach dem besten Ende steht Mira nur mit voller Kette am Strand (`mirah` in `npcShown`), sonst ist er leer.
- Wegkreuzungen (#87, v1.60, `game/crossroads.js`): je Epoche eine kurze Begegnung mit Wahl und sichtbarer Folge
  (`CROSS`: Figuren mit Wunschplatz relativ zum Zeitstrudel, `addCrossNpcs` in `epochWorld` sucht ein freies Feld;
  `talkCross` aus `npcs.js`). Jede Wahl setzt `choose(id, k)` und die Flagge `<id>_<k>`, an der Folge-Figuren hängen:
  Nuks Korn (`x_seed`) → Hain in der Antike, Riese im Stadtpark; Kämpfer (`x_deser`) → Nachfahre in Kap Weißwind;
  Seemannsgarn (`x_garn`, Pell lügt) → Belohnung oder Bettler; Streik (`x_streik`); Patent (`x_patent`) → Denkmal in
  Lumen City; Mia (`x_mia`); Floras Samen (`x_flora`). Die Archivarin auf dem Mond (`archiveLines`) erzählt alle Folgen.
- Der Fremde (#94, v1.59, `game/stranger.js`): Nach dem Moostempel startet `meetWatch` (jedes Bild in `update.js`)
  die Begegnung, sobald Lio auf dem Waldpfad südlich des Tempels ist (`MEET`, nicht direkt am Eingang).
  Morrhan ist ein Gegner mit `ghost` (handelt nicht selbst, `hitEnemy` → `ghostHit`: kein Schaden, Rauch);
  `meetTick` schiebt ihn heran und schickt alle 1,5 s einen Staubfächer. Nach 3 Hieben, 14 s oder unter 30 % Leben
  erkennt er das Amulett, Wahl `c0_meet` (ehrlich/still), Flagge `c0_meet`. Verlässt Lio die Oberwelt, bricht die
  Szene ab und kommt beim nächsten Mal wieder. Eine Staubwand (`BACK`) hält Lio vom Tempeleingang fern. Aldren reagiert einmal (`c0_told`), die Nacht erkennt Lio wieder.
- `game/prologue.js`: Kapitel 0 in Lumera. Gespräche mit Aldren, Mira (bunt und grau) und
  Ysolde, die Zwischensequenz „Die Nacht der Leere“ (`nightOfVoid`: Dunkelheit über
  `game.night`, Entscheidung mit Ton, Aldren fällt, Mira wird grau, `travel('stone')`).
  Bewohner erscheinen und verschwinden über `after`/`until`-Flaggen (`npcShown` in
  `world/epochs.js`); `greyLevel` macht Lumera nach der Nacht grau, jede gerettete Epochen-Flamme
  bringt Farbe zurück. Die Steinzeit öffnet sich mit `flags.c0_night`.
- Kapitel 1 „Das erste Feuer“ in `game/stone.js`: Ankunft (`stoneArrive`), Ula heilt,
  bis `st_lang` reden die Leute unverständlich (`GARBLE`), Lis Zeichenrätsel (`signPuzzle`),
  drei Materialien (`FLINTS` mit `it`: Feuerstein, Zunder, Trockenholz), Urfeuer, Sabotage
  (`st_sab`, `fireBurns` in `world/epochs.js`), Schattenbär (Boss-Id bleibt `mammoth`) und danach
  `krohScene`: Wahl `st_kroh` (hart: `kroh_dead`; mit: `kroh_saved` + `st_drain`, ein Viertel
  weniger Leben bis `st_end`). Danach die erste Tagebuchseite (`PAGES` in `game/choices.js`).
- Kapitel 2 „Die Stimme des Orakels“ in `game/anti.js` (Polis Aurelia): `antArrive` (Verhaftung,
  `an_spy`), Arena mit drei Wellen (`startArena`/`arenaTick`, Gegner tragen `e.arena`), Rat und Talias
  Freiheit (`an_council`, `joinCompanion('talia')`), Orakel (`an_oracle`), Archiv mit dem Bild des
  Ordensgründers (`an_sealed` öffnet das Bronzetor; mit `kroh_saved` liegt dahinter Krohs Versteck),
  Bronzekoloss im Tempelberg (Verlies `labyr`), danach `pytheraScene` (Wahl `an_pyth`; Zuhören gibt
  `an_proph`, den zweiten Teil der Prophezeiung) und bei Thea `an_truth` (Wahrheit: `talia_hurt`,
  Talia hat dauerhaft 20 % weniger Leben). Tagebuchseiten kommen über `diaryPage` aus `game/diary.js`.
- Kapitel 3 „Die Sturmlaterne“ in `game/sea.js` (Kap Weißwind): `seaArrive`, Maren (`sea_met`),
  drei Kartenteile als Truhen (`MAP_PARTS` in `world/sea.js`, `mapParts` in `game/quests.js`), Brick
  liest die Karte (`sea_map`), dann Überfahrt (`sea_sail` öffnet den Schlagbaum). Vor der Nebelgrotte hält
  `update.js` Lio auf, bis das Duell mit Varga entschieden ist (`game/varga.js`, `sea_varga`: Wahrheit → `varga_alive`,
  Zuschlagen → `varga_dead` und später `jonte_gone`). Nach dem Schattenkraken `krakenScene` (Seite 3), bei Maren `seaFinale`: Maren
  kommt mit; war Talia verletzt und Nerea nicht frei (`sea_sister`), geht Talia für immer
  (`leaveCompanion` setzt `gone_<id>`, `joinCompanion` lehnt danach ab).
- Seefahrt als Spielszenen (v3.27, Musterkapitel): Das Sturmhorn gibt Maren schon beim Anheuern (`giveItem('horn')`,
  Migration v19 reicht es nach). Tests: `tests/unit/seafaring.test.js`, Rauchtest „Seefahrt“.
  - Boote außerhalb der Rätselräume: `game/drift.js` (`setBoats`, `blowBoats`, `game.boats`) mit der Regel `KITS.horn`; Bild
    `render/drift.js`. Kein „Raum neu“-Knopf, deshalb darf keine Karte eine Sackgasse haben (Test `noDeadEnd`).
    `game.deep` = Rechteck, in das Lio nicht hineinschwimmen kann (`physics.js`).
  - Floß im Schiffsfriedhof (`RAFT` in `world/wrecks.js`): liegt es an, setzt es `cleared['sea:raft']`, und die Truhe `se:m2`
    (`hidden: 'raft'`) steht am Steg.
  - Überfahrt: Karte als Zeichenraster in `world/voyage.js` (`CHART`, ein Zeichen = 2 × 2 Felder, `CALLS` = Zurufe), Ablauf
    `game/voyage.js` (`game.sail`, `sailTick` ersetzt in `update.js` Lios Bewegung), Bild und Nebel `render/voyage.js`.
    Fünf Stöße, dann zurück zur letzten Boje. In der Strömung taucht der Kraken auf (`s.beast`, v3.35): Arme brodeln `ARM_WARN` Sekunden, das Horn vertreibt sie. Schiffbrüchige: `sea_fish`, `sea_fish_all`.
  - Duell: `game/varga.js` (Welt `deck` aus `genDuelDeck`, `game.duel`, `w.back` = wo Lio nach einem Fall steht), Verhalten
    `entities/varga.js` (Ausfall, Deckung, Breitseite `cannon`). Gewählt wird erst, wenn sie kniet.
  - Nebelgänger `mist` (`entities/mist.js`): im Nebel unverwundbar, offen nach seinem Ausfall oder vom Horn freigeblasen.
    `e.ward(e, src, fx, fy)` ist die allgemeine Abwehr je Gegner (`WARD` in `enemies.js`), `e.firm` = standfest,
    `e.soak` = Anteil des Schadens, der durchkommt (Varga: ganz nur, wenn sie offen steht).
  - Flutkammer (`world/tide.js`, `game/tide.js`, `game.tide.ph`: ebb, rise, flood, drain, dry): Raum über zwei Rasterfelder.
    Allgemein: erstes Feld `span: 2`, zweites `of: '<erstes>'`; `game.room.w` ist die Breite, Kamera, Rand und Gegnergrenzen folgen ihr.
- Bausteine für die Spielszenen aller Kapitel (ab v3.29):
  - Spielszene (`game/run.js`, `RUNS`, `game.run`): eigenes Modul je Szene mit `gen`, `init`, `begin`, `tick`, `reset`, `land`, `flag`, optional
    `drive` (Fahrzeug). Rückschlag `failRun` → letzter Halt (`halt`), Ende `endRun`. Beginn: `runGates` in `update.js`. Bild: `render/runs.js`.
  - Halle, die sich verändert (`world/halls.js` Regeln, `game/hall.js` Ablauf, `render/halls.js` Bild): 28 × 9 Felder über zwei Rasterräume. Jede
    Änderung wird `WARN` Sekunden angekündigt. Löser `tests/unit/helpers/halls.js` (`solveHall`): lösbar, ohne Sackgasse, Ausgang frei.
  - Rätselfeld draußen: `k.field(x, y, karte, boden, {k, id})` in `LANDS.<epoche>.paint`, dieselben Regeln wie im Dungeon (`game/kits.js`),
    gelöst = `cleared['<welt>:<k>:pz']` (`fieldDone(k)`).
  - Tests: Gruppe „Spielszenen“ (`tests/browser/groups/scenes.mjs`) spielt Szenen, Felder und Hallen mit den Wegen der Löser.
- Mittelalter als Spielszenen (v3.36, Waldpfad neu in v3.37): Vor dem Moosforst (`gate` in `game/wood.js`) beginnt der Waldpfad, die erste
  Übung (`c0_wood`). `world/wood.js`: `PTS` = geschwungener Weg, Ort = Strecke `s` (`onWay`, `nearWay`), darauf Schwaden `BANDS` und Ereignisse
  (`FIRST`, `SECOND`, `TURN`, `GLADE_S`). `script` in `game/wood.js` löst jedes einmal aus und setzt davor den Halt; Anweisungen stehen als
  Zuruf unten im Bild (`r.call`, `drawCall` in `render/hud.js`), nichts hält das Spiel an. `render/forest.js` zeichnet Boden und Wald einmal
  vor (`back`, `front`), `render/wood.js` das Bewegte; `fade` = Maske, die Farbe entzieht, mit Löchern um Lio, Reh und `r.pools`.
  Reh: `c0_deer` gerettet, `c0_deer_lost` steht grau am Weg (`deerAtTemple`).
  Grauling `grau` (`entities/grau.js`): bewegt sich nur, solange Lio wegsieht (`looksAt`), und ist nur angesehen zu treffen; `e.thru` geht
  durch Bäume, `e.prey` = Ziel statt Lio. Moostempel: acht statt elf Räume (Migration v26), Herzkammer `HALLS.moss`: Lio trägt die Farbe
  `st.c` ('y', 'b', 'by'), Wurzeln Y, B, G weichen genau ihr, das Herz H braucht Grün. Nacht der Leere: nach der Wahl die Flucht mit Mira
  (`game/nightrun.js`, `game.flee`, Staubwand `f.front`, `SLIPS` = wo sie loslässt, `nightDust` in `render/wood.js`); `c0_far` = bis zu den Felsen.
- Katzenrevier (`game/lair.js`, `world/lair.js`, `st_lair`): Fundort des Zunders (Truhe mit Feld `run` statt `rz` startet die Szene). Anschleichen
  im Takt `NAP` (Schlaf, Regen, Blick), `notice` = Auffallen, hohes Gras `GRASS` verbirgt und ist Halt. Mit dem Zunder wacht die Katze auf
  (`entities/cat.js`: ducken, springen, benommen am Fels). Flucht oder Kampf; `st_cat` = sie ist tot. Bild: `render/lair.js`.
- Steinzeit als Spielszenen (v3.29): Ula gibt die Glutfackel nach der Sabotage. Tor → Schneesturm (`game/storm.js`, `st_storm`: Glut, Böen,
  Windschatten, drei Feuer gegen das Rudel) → vier Schalen vor der Höhle (Feld `eis`, sperrt den Eingang) → Eishalle (`HALLS.mammoth`).
  Winterwolf `wolf` (`entities/wolf.js`): fürchtet Licht, greift aus dem Dunkel und von hinten an.
- Bärenhöhle (`render/bearcave.js`): Erde, Fels und je Raum ein Bild zu Krohs Geschichte, fest in die Bodenebene gemalt (`chunks.js`).
- Leere Arena bei Nacht (`game/lied.js`, `world/lied.js`, `render/lied.js`, `an_mor`): beginnt nach Theas Urteil von selbst (`gate`). Wer bei den
  dreien im Sand bleibt (`HOLD`), rettet sie; je Rettung ein Licht und ein Ton weniger (`r.notes`). Danach Morrhans Gespräch und die Wahl.
- Antike als Spielszenen (v3.30): nach dem Orakel sperren Wachen das Archiv (`enterHouse`), Weg über die Luke `HATCH` (`world/aurelia.js`).
  Katakomben (`world|game|render/cata.js`, `an_cata`): Wachen mit Lampenkegel (`r.eye` füllt sich, Nischen sind Halte), dann `breach`: Der Koloss
  (`r.boss`) folgt Lio durch Wände, Schacht + Spiegel (`use`) hält ihn `DAZZLE` Sekunden auf. Er holt mit `HASTE` auf `NECK` Pixel auf und ist dort mit `STOMP` langsamer als Lio; die Winde (`WIND_UP`) schafft man nur, wenn er vorher geblendet ist. Käfige → `an_cell_<n>`, Gerettete stehen an der Luke.
  Den Bronzespiegel gibt Talia dort (Migration v21). Sonnenplatz: Feld `sonne` sperrt `labyr` (`SEALED` in `update.js`). Tempelsaal
  `HALLS.labyr`: Sonnenstand 0–3 öffnet Wände A–D und trägt Brücken 0–3, drei Siegel betreten. Er zählt als vierter Hauptraum.
  Schildträger `hoplit` (`entities/hoplit.js`): von vorn unverwundbar, dreht sich langsam, `beam` senkt den Schild.
- Industrie als Spielszenen (v3.31): Hanna gibt den Dampfstoß nach den Zeugen (Migration v22). Hof vor der Zeche: Feld `rohre` mit dem Baukasten
  `pipes` (`world/kits.js`: `sides`, `flow`; `turnPipe(werkzeug)` in `game/kits.js`; `Z` muss, `X` darf nicht unter Druck stehen). Danach
  Lorenfahrt (`world|game|render/lore.js`, `steam_lore`): `drive` ersetzt Lios Bewegung, `TRACK` = Hindernisse je Gleis, `run.look` lässt
  die Kamera vorausschauen, Gerettete `steam_m_<n>`. Presswerk `HALLS.mine` mit Takt (`beat`/`next`), Räder verriegeln eine Presse.
  Kesselwächter `kessel`: unter Dampf unverwundbar, offen nach drei Stößen oder durch `steam` (Dampfstoß).
- Elektrizität als Spielszenen (v3.32): Ida gibt den Volt-Magneten am Funkturm (Migration v23). Feld `netz` im Armenviertel (`pipes` mit
  `look: 'wire'`, eine Sicherung `X` muss dunkel bleiben) schaltet das Umspannwerk frei (`shadeTick`). Nach dem Duell über die Dächer
  (`world|game|render/roofs.js`, `el_roofs`): `r.front` = Grenze der Dunkelheit (steht still bis zur ersten Gondel, `r.woke`), `r.fear` steigt darin, Reklamen halten `GLIMMER` Sekunden,
  Gondeln per `use`; wer von `LOST` nicht erreicht wird, ist vergessen (`el_r_<n>` = gerettet). Generatorhalle `HALLS.plant`: Lichtinseln auf
  `rails`, `carry` nimmt Lio mit (`h.ride`). Dämmerer `dusk`: nur in den Lichtkreisen `pools()` zu treffen.
- Moderne als Spielszenen (v3.33): Kira gibt das Hologramm nach dem Gespräch mit Brick (Migration v24). Feld `kameras` vor dem Terminal, der Code
  öffnet den Abgang `METRO` (`tubeDoor`), der Bauzaun geht erst mit `ci_metro` auf (`applyEpochState`). U-Bahn (`world|game|render/tube.js`):
  `r.drones` mit Suchlicht (`r.eye`), `train(r, i)` = Fahrplan, `r.holo` lockt und tauscht, ab `ALARM_X` schiebt sich `r.swarm` nach.
  Sendesaal `HALLS.tv`: `self` = Werkzeug am eigenen Platz, das Abbild hält zwei Felder ringsum fest (`held`). Das Tor zu Glitch ist jetzt eine
  `h`-Tür mit vier Haupträumen. Echo `echo`: läuft Lios Schritte mit 1,1 s Verzug nach, offen nur nach seinem eigenen Schlag oder durch `holo`.
- Zukunft als Spielszenen (v3.34): Sola gibt den Schwebegurt (Migration v25). Feld `zellen` vor dem Reaktor (Abgrund `O` ist `PIT`), danach
  außenbords (`world|game|render/eva.js`, `sp_eva`): `drive` mit Trägheit, `r.air`, Risse `RIFTS` ziehen, Kapseln `PODS` treiben auf ihren Riss
  zu (`sp_p_<n>` = gerettet), ab x 96 reißt das Sonnensegel ab. Reaktorkammer `HALLS.reactor`: `g` = Richtung der Schwerkraft, Kerne rutschen
  (`slide`), Lio rutscht mit (`carry`). Lichtsplitter `shard`: offen nur, wenn er im Flug gegen Stein prallt oder durch `grav`.
- Kapitel 4 „Das Glutherz“ in `game/steam.js` (Rußheim): `steamArrive` (Wachmann, Hanna versteckt
  Lio, `steam_hid`, Kessel kommt mit), drei Zeugen (`WITNESS`, `steam_w_<id>` → `steam_wit`, erster Teil
  der Schatten-Mission), danach Lok und Eisentor wie bisher. Nebenaufgabe „Liste der Vierzig“: drei
  Truhen `FORTY` in `world/steam.js`, Zähler `fortyFound` in `game/quests.js`. Nur mit allen drei
  Blättern bietet `stahlScene` das Vorlesen an (`stahl_freed`: Automaten werden Menschen; sonst
  `stahl_dead`). Hannas Vater Emil bleibt in jedem Fall ein Automat.
- Kapitel 5 „Funkenflug“ in `game/elec.js` (Volthafen): `elecArrive` (Eröffnungsfeier von Edda
  Volt, die Lampen fressen Erinnerungen), Ida am Funkturm (`el_ida`, schließt sich als Weggefährtin an).
  `shadeTick` (aus `update.js`) startet im Umspannwerk (`SUBSTATION` in `world/elec.js`) Gespräch und
  Kampf gegen den dunklen Lio (Gegnertyp `shade`, Leben und Schaden wachsen mit Lio, gezeichnet mit
  Lios Sprite und `SHADE_LOOK`). Danach: vernichten (`shade_dead`, +25 Leben), gehen lassen
  (`morrhan_weak`) oder umarmen (nur bei höchstens zwei zerschlagenen Kernen, `coresBroken`;
  `no_dark_end`, Schatten-Waage auf 0). `el_shade` öffnet die Schranke. `eddaScene` nach dem Dynamo:
  zerschlagen (`edda_dead`) oder Idas Signal (`edda_saved`, Lampen leuchten danach weiter).
  Nebenaufgaben: Eddas Bruder Theo (Hinweise `el_h1`–`el_h3`, `broHints`, `el_bro`), Friedas
  Klappenschrank (jetzt Hinweis statt Schranke) und Kessels Elektromotor (`kessel_motor`, ×1,2).
- Kapitel 6 „Neonnacht“ in `game/city.js` (Lumen City): `cityArrive` (Kira rettet Lio vor einer
  Drohne und kommt mit), Kurator vor dem Stadtmuseum (`MUSEUM`, Ausstellung je nach früheren
  Entscheidungen, `ci_museum`), Bricks Geheimnis (`ci_brick`: er ist Bricius), danach Terminal und
  Fernsehturm. `svenScene` nach Glitch: zerschlagen (`sven_dead`) oder mit Kira umschreiben
  (`sven_saved`), dann `brickScene`: Brick stirbt (`brick_dead`, fester Verlust). Er fehlt danach in
  allen Welten (`npcShown`), die BEIZ steht offen (`beizIn`), und Lio bekommt Bricks Splitter und
  „Bricks Sonnenbrille“ (Kopfteil ohne Werte, in `render/hero.js` sichtbar, Figuren reagieren
  darauf). Nebenaufgabe „Bricks Club“: Bodo in der BEIZ (`brick_club`).
- Kapitel 7 „Die Sternenflamme“ (Finale) in `game/space.js` (Mondstation, am Tag vor dem Unfall):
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

- Schneller Anfang (v3.8, Review 3 Block B): Die Nacht der Leere kommt nach dem **Moostempel** (`shrineDone` in `prologue.js`).
  Dünengewölbe und Gezeitenschrein sind danach die freigestellte Aufgabe „Das ergraute Lumera“ (`fires`): Jedes Leuchtfeuer nimmt
  Lumera etwas Grau (`greyLevel`), Mira merkt es. Erst mit beiden beginnt „Das Schattensiegel“. Gebietsstufen: `AREA_LV` ist die
  Untergrenze, bis `AREA_MAX` wächst ein Gebiet mit Lio (Stufe − 1). Runensteine und Zeitkristalle gibt es nicht mehr.
- Zeigen statt sagen (v3.7, Review 3 Block A):
  - `bossStage(cast, play)` in `game/stage.js` stellt nach einem Endgegner die Figuren in den Bossraum (`pose`: kneel, lie; `core`
    Schattenkern; `alpha`), `act(id, {…}|null)` ändert oder entfernt sie. Die Kamera hebt sie über die Dialogbox (`stageFocus`).
    `askIf` stellt eine Frage nur, wenn es etwas zu wählen gibt.
  - Bricks Tod: `game.voidFx` ist die Front der Leere (`drawVoid`), Brick stemmt sich in `flightTick` dagegen.
  - `epilogue()` (`game/space.js`) läuft direkt nach dem Ende in Lumera, je Ende eine eigene Bühne am Strand oder auf der Klippe.
  - `game/solemn.js`: Solange `solemn()` gilt, schweigen Zielanzeige, Zielstern und Aufgabenband (`game.grief` = Nachhall in Sekunden).
  - Steinzeit ohne Urfeuer: Raureif und Flocken in `render/scene.js`.

## Aufgaben, Menü, Karte und Hilfen

- `game/quests.js`: Aufgaben als Daten. Status wird aus dem Spielstand abgeleitet
  (kein eigener Quest-Zustand). Neue Aufgabe = neuer Eintrag in `QUESTS`.
- `core/settings.js`: Lautstärken, Tastengröße, Schwierigkeit, Zielanzeige (`goal`) und Zielpfeil
  (`arrow`; aus = „Frei erkunden“, die Zielanzeige wird blass); eigener Speicher-Schlüssel,
  gilt für alle Speicherplätze, wird wie der Spielstand geprüft.
- `ui/menu.js`: Pausemenü (#135, v3.18). Eine Reihe Reiter, eine Ebene: Karte · Aufgaben · Lio · Kräfte · Tagebuch ·
  Optionen, dazu „▶ Weiter“. `openMenu(tab = 'map', pick)` öffnet immer mit der Karte, `pick` wählt einen Eintrag vor.
  Jede Seite außer der Karte entsteht mit `split(page, entries)` aus `ui/menu-kit.js`: links antippen, rechts steht, was es
  ist. Seiten: `menu-quests`, `menu-held`, `menu-powers`, `menu-diary`, `menu-options`. Aussehen nur in `styles/menu.css`
  (eine Schrift, drei Größen `--t/--m/--s`); keine eigenen Größen je Seite. Namen der Werkzeuge in `ui/labels.js`.
  „Melden“ steht unter Optionen und geht auch im Hochformat (`body.reporting` blendet den Drehhinweis aus).
  Solange es offen ist, trägt `body` die Klasse `inmenu` und die Touch-Tasten sind ausgeblendet.
- `ui/mapview.js`: zoombare Karte als eigenes Canvas im Menü (ziehen, zwei Finger, Mausrad,
  Doppeltipp, +/−), darunter Kurzziel, „Raum neu starten“ und „Heimreise“ (mit Rückfrage). Das Ziel der Hauptgeschichte ist
  ein Stern.
- Aufträge und Fundorte (#130): Truhen/Fundorte mit `need: '<Flagge>'` sieht Lio, sie öffnen sich aber erst nach dem
  Auftrag (`chestWaits` in `world/epochs.js`, ein Satz dazu in `WAITS`, `game/riddles.js`). Jede Nebenaufgabe hat `from`
  (von wem) und `why` (wozu); beginnt eine, zeigt `questfx.js` kurz „Neue Nebenaufgabe“, ohne das Spiel anzuhalten.
- `ui/goal.js`: Zielanzeige unter der Lebenskugel. Die Hauptschritte in `game/quests.js` haben dafür
  `short` (Kurztext), `ch` (Kapitel aus `CHAPTERS`) und `at` (Dungeon-Id oder Feld [x,y]);
  `mainProgress(S)` liefert den aktuellen Stand. Ein neues Ziel leuchtet kurz auf und wird dann blass (#124).
- `game/hints.js` + `ui/toast.js`: Tipps, wenn man in einem Rätselraum, Bosskampf oder
  bei der Hauptaufgabe feststeckt (Optionen → Hinweise). Nichts davon wird gespeichert.
- `game/secrets.js`: kleine Geheimnisse (Dorfkatze Mika, Buschgeist nach 100 Büschen,
  Sternschnuppe bei Nacht, Einschlafen im Stillstand, Dezember-Schnee). Zähler `bushes`
  und `pets` stehen im Spielstand.
- `ui/roombtn.js` (v3.7): „Raum neu“ in Rätselräumen; leuchtet, wenn `solvable()` (`world/kits.js`, Boote und Schwebegurt) keinen Weg
  mehr findet (`game.kit.dead`).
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
  (`anti`, `world/anti.js`), die Seefahrt (`sea`, `world/sea.js`), die Industrie
  (`steam`, `world/steam.js`), die Elektrizität (`elec`, `world/elec.js`), die Moderne
  (`city`, `world/city.js`) und die Zukunft (`space`, `world/space.js`). `epochOpen()` sagt, wann eine Epoche offen ist.
- Größe und Schnitt (#137, v3.19): Jede Epoche zeichnet ihren Grundriss als `plan()` auf 60 × 46 (Konstanten `P_*`). `enlarge(plan, LANDS.<id>)`
  (`world/grow.js`, Angaben in `world/lands.js`) dehnt ihn an Schnittlinien, spiegelt ihn auf Wunsch (`flip`) und malt mit `paint(k)` neue
  Gegenden hinein. Bauwerke bleiben ganz, Figuren und Truhen daneben. Feste Orte außerhalb der Kartendatei immer über `stoneAt(x, y)`,
  `antiAt` usw. aus dem Grundriss umrechnen, nie als fertige Zahl. Ziel `at: 'vortex'` in `game/quests.js` = Strudel der jeweiligen Welt.
- `game.home` ist immer Lumera, `game.over` die Oberwelt der aktuellen Epoche, `game.epw`
  der Zwischenspeicher der übrigen. Oberwelten tragen `ow: true`, `safe` (sicherer Bereich
  ohne Gegner), `home` (Ziel der Heimreise), `vortex` und optional `song`. Allgemeine
  Prüfungen nutzen `w.ow`, Lumera-Eigenes weiter `w.id === 'over'`.
- Der Zeitstrudel ist die Kachel `VOR` (59). Betreten → `useVortex()` in `game/flow.js`,
  Reise → `travel(id)`. Nach einem Kapitelende führt er beim ersten Mal ohne Rückfrage in die nächste Epoche
  (`nextEpoch`, #123); Lumera bleibt über das Strudelmenü erreichbar. Die aktuelle Epoche steht im Spielstand als `S.ep`.
- Kartenspeicher: `visKey(w)` (`'o:'` für Lumera, `'o_<id>:'` für andere Epochen).
- Epochen-Dungeons tragen `epoch` in `DUN`; ihr Boss ruft `gotEpochFire()` statt `gotFlame()`.
- Gespräche je Epoche: `game/stone.js` (Steinzeit), `game/anti.js` (Antike),
  `game/sea.js` (Seefahrt), `game/steam.js` (Industrie), `game/elec.js` (Elektrizität), `game/city.js` (Moderne), `game/space.js` (Zukunft). Quests mit
  `ep`-Feld in `game/quests.js`; `prev` nennt die Epoche, in der der Pfeil schon zur nächsten
  zeigt, sobald deren Aufgabe erledigt ist. Minispiele `fire`, `disc`, `stars`, `valve`, `switch`, `code` und `lander` (Mondlandung, Schub halten) in `ui/minigames.js`.
  Seit v1.47.0 sind alle Geschicklichkeitsspiele Wischszenen in `ui/games/` (#58); `openMinigame` verteilt nur noch.
  - BEIZ-Spiele (`smoke`, `punch`, `dance`, `slots`, `cards`, `quiz`) stehen auf der Bühne `ui/games/club.js` (`clubScene`): Clubwand,
    `sc.who(id, …)` und `sc.lio(…)` zeichnen die echten Figuren groß (Lio in seiner Kleidung aus der Vitrine), `buttons()` sind tippbare
    Flächen, `sc.burst` Funkenregen. Alles Wichtige liegt zwischen x = 2 und 158 (iPhone SE zeigt nicht mehr). Das Quiz öffnet `openQuiz`.
  - `flick(dx, dy, tempo)` meldet einen Wisch sofort, `swipe` erst beim Loslassen: für alles im Takt `flick` nehmen.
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

- Wächtertor (`render/bossgate.js`, v3.38): ein Bild vor jedem Endgegner, unabhängig von der Türart (`k`, `h`, `q`, `e`); `bossGate(w)` findet
  Tür und Blickrichtung, `amuletParts` die Stücke (`def.main`). Alles Wichtige liegt in der vorderen Kachel, darüber endet das Bild.
- Testmodus, „Zu einer Aufgabe springen“ (`ui/jump.js`, v3.37): `assets/stands.json` hat je Aufgabe der Hauptgeschichte einen echten
  Spielstand. Neu erzeugen, wenn sich Aufgaben ändern: `node tools/story.mjs --stands assets/stands.json` (~4 min); `jump.test.js` prüft sie.
- `?debug` in der Adresse (`core/debug.js`, `DEBUG`): Testmodus in den Optionen ist an, der Held
  bekommt beim Laden alle Werkzeuge außer der Klinge (die übergibt Aldren; danach auch sie) und volle
  Bomben und Pfeile (`debugKit`), und `window.__dbg` steht bereit.
- Reiter „Fehler melden“ (`ui/report.js`, sichtbar mit `?debug` oder im Testmodus): Der Spieler
  beschreibt den Fehler, dazu kommen Version, Ort (Welt, Kachel, Raum), Ziel, Held, Werkzeuge,
  Begleiter, Gerät, die letzten Laufzeitfehler und Dialogzeilen (`core/log.js`) und der gepackte
  Spielstand (`core/pack.js`: `lumera-save:1:` + deflate-raw + Base64). Oben wählt man die Art: Fehler (rot)
  oder Verbesserung (orange, #98, #133). „An GitHub senden“ öffnet ein neues Issue mit dem ganzen
  Bericht im Text (`body`), Titel aus dem ersten Satz (`issueTitle`, `[Bug]`/`[Verbesserung]`) und Labels (`bug` bzw.
  `enhancement`) (`issueUrl`, Test `report.test.js`). Das Repository hat bewusst keine Issue-Vorlagen:
  Mit Vorlagen (v2.5.9) schaltete GitHub am iPhone eine Auswahl davor und der Text kam leer an (#104, #105). Ist der Link zu lang, kommt der Spielstand in die Zwischenablage. Der Spielstand wird schon beim Öffnen des Reiters gepackt,
  damit der Tipp auf „Senden“ synchron bleibt (sonst blockt iOS das neue Fenster).
- Berichte lesen: `gh api 'repos/Heschbert/lumera/issues?state=open'`. Den Spielstand aus einem
  Bericht spielt der Testmodus unter „Einfügen & laden“ wieder ein.
- `input/input.js` ignoriert Tasten, solange ein Textfeld den Fokus hat (`typing`).
- Im Testmodus steht die Version im Meldefenster (`.rver`), nicht im Spiel; im Hochformat öffnet „Fehler melden“
  auch im Gespräch oder Menü, einmal je Drehung (`update.js`); `body.reporting` blendet Dialog und Drehhinweis aus.
  Hochkant liegt `#rot` (z-index 40) über allem außer dem Intro; im Meldebildschirm fehlt hochkant „Zurück“,
  zurück ins Querformat schließt `update.js` das Menü und das Spiel läuft weiter.

## Spielstand

`core/save.js`: drei Speicherplätze (`lumera-v1`, `lumera-v1-s2`, `lumera-v1-s3`), Feld `v` = Formatversion (aktuell 16; v2 → v3 rechnet gespeicherte Oberwelt-Kacheln auf die neue Breite um, v3 → v4 die der sieben Dungeons mit Ostflügel, v5 → v6 Herzen zu Leben, v6 → v7 Talentbaum, v8 → v9 Doggo, v9 → v10 Epochen-Dungeons, v10 → v11 vier Plätze und Flammensegen (#100), v11 → v12 Adlerauge zum Gezeitenfeuer, Glutklinge (#115, #117), v12 → v13 Kraftwerk neu, v13 → v14 Zeche neu, v14 → v15 die übrigen fünf Epochen-Dungeons neu).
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

| Vorhaben                | Wo                                                                                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Neuer Gegner            | Werte in `ED` (`entities/enemies.js`), Verhalten als `case` in `updEnemy`, Pixel-Art in `render/art/enemies.js`, Zeichnen in `drawEnemy` (`render/actors.js`) |
| Neue Kachel             | freie ID in `world/tiles.js` (+ ggf. `SOLID`), Grafik in `render/tileart.js`                                                                                  |
| Neuer Dungeon-Raum      | Eintrag in `DUN` (`world/dungeons.js`); `npm test` prüft Lösbarkeit                                                                                           |
| Neuer Gegenstand        | Text in `ITEM` (`game/items.js`), Nutzung in `entities/player.js → useItem`, Symbol in `render/hero.js → drawItemIcon`                                        |
| Neuer Dialog            | `talk()` in `game/npcs.js`, Kapitel-2-Gespräche in `game/story.js`                                                                                            |
| Neues Rätsel            | Raumkarte `m` + `pz` in `DUN`; neue Rätselart in `puzzleSolved()` (`game/tools.js`)                                                                           |
| Neue Region / Geheimnis | `world/regions.js`; `npm test` prüft Erreichbarkeit mit und ohne Werkzeug                                                                                     |
| Neue Aufgabe            | Eintrag in `QUESTS` (`game/quests.js`)                                                                                                                        |
| Neues Musikstück        | `SONGS` in `audio/songs.js` (Aufbau steht im Dateikopf; `tests/unit/audio.test.js` prüft Längen, Lage, Pausen)                                                |

## Kampf und Bosse

- Treffer auf Lio: `hurtPlayer(dmg, fx, fy, poison)` (`entities/combat.js`), danach 1,1 s Schonzeit, Rolle weicht aus.
  Gift aus `POISON` (Skorpion, Ratte, Moorhydra) und Pfeilen im Moorgrund; `poisonTick` (`update.js`) zieht 3 %
  je Sekunde, nie unter 1 Leben; Heiltrank, Wenna, Bett und Tod heilen es.
- Mit lebendem Gegner in 56 px oder in der Arena startet A kein Gespräch (`interact`). Das Schwert trifft nicht durch
  Mauern/Zäune (`wallBetween`); `unstick(e)` setzt kleine Gegner aus festen Kacheln auf die nächste freie.
- Boss-Kern (`entities/bosscore.js`): `bossBuff` in `mkEnemy` (Zeichnung ×1,5, Trefferzone ×1,4, Leben
  ×1,15/×1,4/×1,8 nach `BOSS_TIER`, Schaden ×0,8). Ab halbem Leben `e.p2` (combat.js, „Zorn erwacht!“): `bossTime` macht die KI
  30 % schneller, `bossTick` erhöht den Schaden und löst die Schockwelle aus (Ring 0,9 s Vorwarnung, `drawBossFx`).
- Moosgolem und Schattenbär: langer Kampf mit schwächeren Treffern (`soft` in `ED`: Anteil des Schadens, benommen harmlos; `xp`: Erfahrung
  wie vor der Verlängerung). Golem: `SIGN.golem` (grauer Staub, Geschoss `dust`), ab halbem Leben zwei Sturmläufe, 2,3 s Lücke an der
  Wand; Bahn des Sturmlaufs in `drawBossFx`. Nach Stürzen am selben Boss `game.fell` → `bossBite`/`bossFalls` (alle Bosse, höchstens vier
  Stürze: je ein Achtel weniger Schaden, 6 % weniger Leben; nur bis zum Neuladen).
- Bossraum (`updRoom`): beim Betreten steht Lio 2,2 Kacheln im Raum, das Tor schließt nach der Vorstellung.
- Balance (#82, v1.57): Standfestigkeit in `hitEnemy` – wer ausholt (`wind`/`lunge`), lässt sich nur von starken
  Schlägen (`kb > 1`: Kombo-Ende, Rundumschlag) unterbrechen; Rückstoß höchstens alle `POISE_CD` (0,9 s).
  Herz alle drei Bosstreffer nur auf „Entspannt“; `bossHelp` legt auf Normal nur unter 30 % Leben alle 20 s
  ein Herz hin, auf „Heldenhaft“ nie. Messlatte: `tools/fight.mjs` (siehe Tests und Werkzeuge).
- Schwachstellen (#83, v1.58): `WEAK` in `bosscore.js` ordnet jedem Boss (außer Schattenhüter und Morrhan) Werkzeug-
  Quellen zu (`bomb`, `arrow`, `hook`, `boom`; Epochen-Bosse nur Bomben/Pfeile). `bossArmor` (aus `hitEnemy`): gepanzert
  trifft alles nur zu `ARMOR` (30 %, „Abgeprallt“), ein Werkzeugtreffer öffnet für `OPEN_T` (3 s, Taumel 0,9 s, `OPEN_MUL`),
  danach hält der Panzer `SHUT_T` (3 s) auch dem Werkzeug stand. Benommene Bosse (`st === 'stun'`) gelten als offen.
  `drawBossFx`: goldener Ring offen, Stahlschimmer gepanzert. `bossAmmo` (enemies.js) legt alle 6 s Pfeile/Bomben hin,
  wenn weniger als 3 da sind; `hints.js` nennt nach 4 abgeprallten Hieben das Werkzeug (`weakTip`).
- Eigene Angriffe (v3.9, `entities/bossmoves.js`, gezeichnet in `render/bossshots.js`): Je Epochen-Boss ein Zeichen seiner Zeit (`SIGN`,
  `signTick` läuft vor dem Grundmuster): Bär verschwindet im Dunkel (am Feuer geblendet), Koloss wirft einen Diskus, Krake schlägt mit
  Fangarmen (Sturmhorn fegt sie weg), Automat lässt Dampf ab, Dynamo schickt Strom in Bahnen, Glitch macht Kopien (`fake`),
  Umbra zieht mit einem schwarzen Loch. Morrhan hat eine eigene KI (`morrhanAI`). Bodengefahren: `area` (Kreis) oder `rect`, `tick`
  für besondere Geschosse. Test: `tests/unit/bossmoves.test.js`.
- Tests: `tests/unit/combat.test.js` (Treffer, Gift, Bosswerte, Phase, Sieg, Standfestigkeit, Boss-Herzen, Schwachstellen), Rauchtest „Neue Bosse“.

- Talente mit sichtbarer Wirkung (#93, v2.4): `pull` „Sog“ (Klinge, `spinAttack` zieht Gegner in 72 px heran),
  `pierce` „Durchschlag“ (Jäger, Pfeile fliegen durch bis zu Rang + 1 Gegner, `s.hits` in `update.js`), `chain`
  „Kettenlicht“ (Lichtträger, der Lichtschlag springt auf Rang Gegner in 90 px um Getroffene, 60 % Stärke).

## Doggo

- Einziger Begleiter (`game/companions.js`, Zeichnung `render/companion.js`, KI `entities/companion.js`):
  0,76-fach, folgt in 26 px Abstand, greift nur Gegner bis 72 px um Lio an, Biss alle 1,1 s. Doggo stirbt nie.
- Pflege: `food`/`mood` je Begleiter, `S.comp.treats`; `careTick` (sinkt unterwegs in 30/25 min, steigt im Dorf),
  `feedComp`, `treatDrop` (12 % je Sieg), `careState` happy (Biss ×1,25) / ok / sad (langsamer, keine Spürnase).
  Streicheln +15 Laune, Kraulen im Menü +10.

- Spürhund (#92, v2.2, `game/dig.js`): `digSpots(w)` legt je Oberwelt feste, frei zugängliche Grabstellen auf Wiesen
  fest (Lumera 5, Epochen je 3, zusammen 26). Doggo wittert eine Stelle in 8 Kacheln (`nearDig`, nicht wenn er traurig
  ist), läuft hin und scharrt; steht Lio daneben, gräbt er sie aus (`digUp`: Ausrüstung, Funken, Leckerli + Heiltrank,
  in Lumera auch ein Lichtsplitter). Gefunden: `S.opened['dig:<welt>:<i>']`; das Menü zeigt „Ausgegraben n von 26“.

## Rückmeldungen im Bild

- Aufgaben-Band: `cardTick` läuft in jedem Bild; in Gespräch, Spiel, Menü oder Szene räumt es sofort den Platz und kommt, wenn es
  noch keine 1,5 s zu sehen war, danach einmal still wieder (#148).
- Aufgabenabschluss (`game/questfx.js`): `questWatch` vergleicht zweimal je Sekunde mit dem letzten Abbild;
  Bänder nach Art (#103, durchscheinend): side (klein, grün, Haken im Kreis, „Nebenaufgabe erfüllt“), step
  („Hauptgeschichte · Ziel erreicht“, gold, Stern), chapter (groß, gold, Stern, Licht), game (Geschichte fertig).
  Warteschlange, erst ohne Dialog und Intro; gezeichnet von `drawQuestCard` in `render/questcard.js`.
- Kapitelzählung: `chapterTally`/`storyShare` (`game/quests.js`) zählen jedes Kapitel aus seiner Aufgabe,
  abgeschlossene Epochen über `EPOCH_ENDS` voll.
- Zustände am Rand (`drawStatusEdge`): roter Blitz bei Treffern (`game.hurtFx`), Herzschlag unter 25 % Leben, Gift grün.
- Zielpfeil (`drawGoalArrow`): `inside` (0–1) misst, wie weit das Ziel im Bild liegt; der Pfeil gleitet zum Ziel
  und geht in den Stern über.
- Funde (`giveItem`): erster Fund mit Dialog und Erklärung, danach nur ein kleines Band (`showBanner(text, true)`).

## Klang (v3.12, v3.13)

- Leitlinie: dumpf, weich, leise, mit Pausen. `audio/audio.js`: je Bus Tiefpass (`CUT`) und dunkler Hall (`WET`), dahinter ein Begrenzer;
  `square`/`sawtooth` werden durch weiche Wellen ersetzt, jeder Ton setzt weich ein. `GAP`: Mindestabstand gleicher Effekte.
- `audio/songs.js`: Stücke als Daten (Akkorde, Phrasen, `plan` mit Runden ohne Melodie); `stepOf` rechnet ein Achtel ohne Ton aus.
- Neue Effekte unter etwa 700 Hz halten; reine Tiefen (< 200 Hz) hört man am Handy nicht, darum etwas Mitten dazugeben.

- Musik hat drei Ebenen: `playSong` setzt den Ort, `playScene(k)` legt ein Szenenstück darüber (`''` = Stille, `null` = zurück
  zum Ort), im Kampf wählt `bossSong(tier)` `boss`, `boss2` oder `boss3`. Unter halbem Leben spielt die dichtere `hot`-Fassung.
- Kampfeffekte laufen über den eigenen, helleren Bus `fight`; `duck()` nimmt die Musik bei schweren Treffern kurz zurück.
  `sfx.hit({ kb, crit, boss, armor })` klingt je nach Treffer anders, `sfx.wind(boss)` kündigt den Schlag an.

## Szenenfluss (v3.13)

- `game/beat.js`: `beat(sek, fn)` reiht Atempausen aneinander, `glide` lässt Figuren gehen statt springen, `fadeActor` blendet
  sie ein und aus. `sceneOn()` hält solange das Spiel an; Knöpfe und Zielanzeige bleiben dann verborgen.
- `transition(cb, true)` blendet langsam mit kurzer Schwarzpause; Ortswechsel und Umbauten nur im Schwarzen.
- Regel: ein Ereignis nach dem anderen. Erst zeigen, kurz stehen lassen, dann reden. Kein Dialog direkt nach einem Ortswechsel.
- `drift(dt)` (`update.js`): Partikel, Schriftzüge und Trefferrand laufen auch in Gesprächen und Pausen aus.
- Tests: `drain` im Rauchtest wartet Pausen und Blenden ab.

## Dialog

- Antworten (`ui/dialog.js`): Raster mit zwei Spalten, Tonfarbe als linker Rand. Antworten ohne Wirkung (`EXIT`:
  „Später“, „Nein danke“ …) tragen `.exit` und stehen per CSS unten rechts; der DOM-Index für `cb` bleibt.
- Neue Antworten sind `ARM_MS` (0,45 s) gesperrt, damit Weitertippen nicht ungewollt wählt (im Test aus).

- Dialog-Diät (#84, v2.0): höchstens 4 Seiten am Stück; längere Szenen werden mit einem Effekt (Beben, Blitz) in
  Blöcke geteilt, Ankünfte sind kurz. `tests/unit/dialog.test.js` zählt die Seiten jedes `say([...])` in `src/game/`
  und schlägt ab 7 an (Wenn-dann-Alternativen zählen doppelt).
- Sprechblasen (#85, v2.1, `render/barks.js`): `bark(who, text, sec)` zeigt über einer Figur einen Satz, ohne
  Dialogfenster und ohne Pause; `placeBark` sucht einen Platz, an dem keine Figur verdeckt wird (#126).
  Sprüche in `game/chatter.js`: `SOLO` je Welt und Figur (mit Bedingungen `[flagge, text]`), `PAIRS` als Wortwechsel;
  `game/ambient.js` wählt alle 11–19 s jemanden in der Nähe und wiederholt erst, wenn alles gesagt ist.
- Plaudern (#127, v3.15): Texte in `game/gossip-a.js` (Lumera bis Seefahrt) und `gossip-b.js` (Industrie bis Zukunft): Seiten `p`,
  Bedingung `if` (`a !b done:c`), Antworten `q`. `gossip(id, LINES)` wählt Neues vor Altem, Aktuelles vor Zeitlosem; `S.talk` merkt
  sich Gesagtes. Figuren mit Hinweisen: `gossipTurn(id)` (abwechselnd Hinweis und Plauderei), Händler: Eintrag „Plaudern“ (`small`).
- Wer redet (#137, v3.19): Je Zeit haben nur wenige „Plaudertaschen“ Zeilen in `LINES`. Alle anderen erzählen über `news(id)` jedes ihrer
  Themen genau einmal, sobald es passt, und antworten sonst mit einer Sprechblase aus `SOLO` (`quip(n)` in `game/ambient.js`), ohne Pause.
  Neue Nebenfigur: nur `SOLO`-Sprüche schreiben, kein `LINES`.
- Rätsel mit Kick (#128, v3.16): Raumfeld `par` = kürzeste Lösung in Zügen (der Löser in `tests/unit/helpers/kits.js` beweist sie),
  Meisterstern bis `starAt(par)` Züge: 30 Funken, 1 Gluterz, für den letzten Stern im Dungeon 3; Flagge `mz_<dungeon>_<x>_<y>`.
  `wake` = Gegner, die ab der Hälfte der Teilziele (`marks`/`goals` in `world/kits.js`) erscheinen. `progress`, `finish` und
  `replayKit` (gelösten Raum für den Stern wiederholen, Tür bleibt offen) in `game/kits.js`, Bild: `moment()` in `render/fx.js`.
  `pick(key, liste)` wiederholt ebenfalls erst, wenn alles dran war.
- Denkrätsel vor den Toren (#129, v3.17): Regeln je Art in `world/riddles.js` (`KINDS`: init, act, won, tip; `solve` = Breitensuche),
  Aufgaben in `world/riddlebook.js`, Worte/Belohnung in `game/riddles.js` (`riddle(id, done)`, Flagge `rz_<id>`), Szene in
  `ui/games/riddle.js` (`VIEW` je Art, Tipps nach `diff().tip`, Zwischenstand je Sitzung, „Von vorn“, Regelkarte aus `rule`). Fundorte: Truhe mit Feld `rz`, Bild in
  `render/riddles.js`. Steinzeit stones/logjam (der Zunder liegt im Katzenrevier), Antike caskets (Kleon), Seefahrt compass/clam (das dritte Teil holt das Floß), Industrie night (Hanna),
  headline/graves/cipher, Strom morse (Ida), Zukunft memory (Robbi). Neues Rätsel: Eintrag im Buch, Worte, Bild; Tests prüfen es mit.
- Zeitdruck (#86, v2.1): `ask(who, tx, opts, cb, { timer, def })` zeigt einen schrumpfenden Balken; läuft er ab,
  gilt `def`. Eingesetzt bei Bricks letzten Worten, dem Fremden am Waldpfad und dem fliehenden Kämpfer – nie bei
  großen Entscheidungen. Abschaltbar: Optionen → Zeitdruck (`settings.timed`).

## Start, Titel und Menüs

- Start-Animation (`ui/intro.js`): hält bei `HOLD` an, „Antippen zum Starten“; Tippen vorher springt ans Ende.
  Acht Flammen auf einem Kreis ohne Lichthöfe, große Flamme mit kleinem Schein, Name ohne Schein (Safari zeichnete
  ihn als gelben Schweif). Läuft immer zuerst und ganz, auch im Hochformat: `body` trägt `introrun` schon im HTML,
  damit vor dem Intro (auch während die Skripte laden) weder `#rot` noch Tasten aufblitzen (alles außer `#intro`
  ist dann unsichtbar); hochkant geht es nach `HOLD` + `PORTRAIT_REST` ohne Antippen weiter in den Drehhinweis.
  Höhe aus `--fullh` (`syncFullHeight` in `render/view.js`): als Web-App im
  Hochformat `screen.height`, weil iOS dort eine zu kleine Fensterhöhe meldet. Läuft auch bei „Bewegung reduzieren“.
- Hauptmenü (`title()` in `ui/screens.js`): zwei Spalten mit festem Rand (`max(28px, Notch + 18px)`), links Logo und
  „Weiterspielen“, rechts Spielstände als Karten.
- Pausemenü: „Hauptmenü“ fragt nach „Speichern & beenden“ oder „Ohne Speichern beenden“ (`noSaveBtn`).
- Tagebuch: Unterreiter „Entscheidungen“/„Fremde Seiten“, Einträge als `<details>` je Zeit und Frage.

## Tests und Werkzeuge

- `npm run check`: ESLint + Prettier und die Unit-Tests (`tests/unit/*.test.js`, Node, ~11 s). Module mit DOM
  laden über `tests/unit/helpers/dom-stub.js`. Lösbarkeit: `helpers/sokoban.js` (Schieberätsel per Breitensuche
  mit toten Feldern), `helpers/plates.js`; 4-Block-Räume in `puzzles-big.test.js` (läuft parallel).
- `npm run test:browser`: `tests/browser/smoke.mjs`, eigenständige Gruppen (Grundlagen, Kapitel 0–4,
  Kapitel 5–7, Systeme und Menüs) parallel in je einem emulierten iPhone 13 (quer, Touch, Web-App 844×390);
  die Grundlagen laufen zusätzlich auf einem Pixel 7 (915×412). Geräte in `DEVICES` (`tools/lib/browser.mjs`).
  Jede Gruppe startet ein neues Spiel; Schritte setzen ihre Flaggen selbst. Schritte in `tests/browser/groups/`
  (basics, chapters-early, chapters-late, systems); `smoke.mjs` ist nur der Läufer mit `drain`, `talk`, `introDone`, `expect`.
- `tools/lib/browser.mjs`: statischer Server und Smartphone-Kontext (`phonePage`) für Rauchtest und `tools/play.mjs`.
- Ohne Netz: `sw.js` lädt beim ersten Besuch alles vor. Schweigt das Netz (Bord-WLAN), kommt nach 3,5 s alles aus dem Cache.
  `ui/offline.js` fragt nach, ob alles da ist, und zeigt es auf dem Startbildschirm (`#offline`).
- `tools/tester.mjs` + `tools/lib/player.js`: Testspieler. Rechnet das Spiel mit eigener Uhr schneller als Echtzeit, bedient es
  aber nur über Joystick und Tasten; Protokoll je Aufgabe. Auswertung: Skill `.claude/skills/testspieler`.
- Leistung älterer Smartphones: `node tools/play.mjs --cpu 4 --do 'dun:sky wait:1200 perf:3000'` drosselt die CPU
  (CDP) und misst die Bildrate (Mittel, 95 %-Wert, Anteil über 33 ms, Render-Auflösung `dprCap`).
- `tools/fight.mjs`: Kampf-Bot als Balance-Messlatte, `node tools/fight.mjs [--dodge] [--why] [--diff easy|normal|hard]
moss:1,0:1 mammoth:1,0:10 …` (Dungeon:Raum:Stufe; Werte je Stufe, ohne Ausrüstung und Tränke). Er hält Abstand
  nach Gegnergröße und schlägt; `--dodge` weicht Ausholen, Bodenfeldern, Geschossen und Schockwellen aus,
  `--tools` gibt Bogen, Bomben, Haken und Wendeflügel und zielt auf die Schwachstelle, `--why` protokolliert jeden Treffer. Ziel auf Normal: ohne Ausweichen gehen Bosse meist verloren.
- `tools/story.mjs`: spielt die ganze Hauptgeschichte nach den Zielen im Aufgabenbuch, ohne Flaggen zu setzen (`--pick first|last`,
  `--dump ordner`, `--from datei`, ~4 min). Orte müssen zu Fuß erreichbar sein; Kämpfe, Minispiele und Denkrätsel sind abgekürzt.
- `tools/release.sh`: formatieren, prüfen, Version setzen, Commit, Push, CI abwarten (nur auf `main`).
- CI (`.github/workflows/ci.yml`): Lint+Unit und Rauchtest als parallele Jobs.
