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
- Die Oberwelt wird deterministisch aus festem Seed erzeugt (`world/overworld.js`).
  Dungeons sind Daten (`DUN` in `world/dungeons.js`): Raster aus Räumen, Türen als
  `'a>b:typ'` mit `o` offen, `l` Schlüssel, `b` Bombe, `e` Auge (Pfeil).

## Rendering

- Statische Welt wird einmalig in Chunks (16×16 Kacheln, `render/chunks.js`) vorgezeichnet.
  Pro Bild werden nur sichtbare Chunks kopiert.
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

## Fortschritt, Aufgaben, Einstellungen

- `game/progress.js`: Talente (Lichtsplitter), Schmied-Stufen (Gluterz + Funken),
  Herzteile und Schaden nach Rüstung/Schwierigkeit. Spielwerte wie Rollen-Abklingzeit,
  Aufsammel-Radius oder Vorratsgrenzen kommen **nur** über `stat.*` – nie fest im Code.
- `game/quests.js`: Aufgaben als Daten. Status wird aus dem Spielstand abgeleitet
  (kein eigener Quest-Zustand). Neue Aufgabe = neuer Eintrag in `QUESTS`.
- `core/settings.js`: Lautstärken, Tastengröße, Schwierigkeit; eigener Speicher-Schlüssel,
  gilt für alle Speicherplätze, wird wie der Spielstand geprüft.
- `ui/menu.js`: Pausemenü mit Reitern (Karte, Aufgaben, Ausrüstung, Talente, Optionen).

## Spielstand

`core/save.js`: drei Speicherplätze (`lumera-v1`, `lumera-v1-s2`, `lumera-v1-s3`), Feld `v` = Formatversion (aktuell 2).
`load()` liest **immer** über `sanitizeSave()`: Typen, Wertebereiche und erlaubte
Schlüssel werden geprüft, alles andere verworfen. Formatänderungen:
`SAVE_VERSION` erhöhen und `migrate()` ergänzen, Test in `tests/unit/save.test.js` dazu.

## Sicherheit

- Content-Security-Policy in `index.html`: nur eigene Skripte/Styles/Schriften,
  kein Inline-Code, keine Fremd-Verbindungen.
- Text kommt nur per `el()`/`textContent` ins DOM; ESLint verbietet `innerHTML` u. ä.
- Kein `eval`, keine Netzwerk-Anfragen, keine Abhängigkeiten zur Laufzeit.
- Debug-Zugang `window.__dbg` nur mit `?debug`.

## Häufige Erweiterungen

| Vorhaben | Wo |
|---|---|
| Neuer Gegner | Werte in `ED` (`entities/enemies.js`), Verhalten als `case` in `updEnemy`, Pixel-Art in `render/art/enemies.js`, Zeichnen in `drawEnemy` (`render/actors.js`) |
| Neue Kachel | freie ID in `world/tiles.js` (+ ggf. `SOLID`), Grafik in `render/tileart.js` |
| Neuer Dungeon-Raum | Eintrag in `DUN` (`world/dungeons.js`); `npm test` prüft Lösbarkeit |
| Neuer Gegenstand | Text in `ITEM` (`game/items.js`), Nutzung in `entities/player.js → useItem`, Symbol in `render/hero.js → drawItemIcon` |
| Neuer Dialog | `talk()` in `game/npcs.js` |
| Neues Musikstück | `SONGS` in `audio/audio.js` |
