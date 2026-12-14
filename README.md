# Lumera – Die acht Flammen

Ein Action-Adventure mit Draufsicht für das Smartphone (und den Desktop-Browser).
Als Lio, Lehrling des Leuchtturmwärters von Lumera, verlierst du in einer Nacht alles: Die Leere
löscht das Leuchtfeuer, Meister Aldren stirbt, deine Schwester Mira wird grau. Das Amulett der Glut
reißt dich an den Anfang der Zeit – und du folgst der Spur der Leere durch acht Epochen.

**Spielen:** https://heschbert.github.io/lumera/

> Tipp fürs iPhone: Seite in Safari öffnen → *Teilen* → *Zum Home-Bildschirm*.
> Dann startet das Spiel wie eine App im Vollbild und im Querformat.

## Inhalt

- Große Oberwelt (150 × 112 Kacheln): Dorf, Wald, Wüste, See, Aschenturm – und in Kapitel 2
  Eisgebirge, Moor, Ruinenstadt und Wolkenhöhe
- 8 Dungeons und 5 Höhlen mit Schlüsseln, großen Schlüsseln, rissigen Wänden, Augen-Schaltern,
  Schiebeblöcken, Druckplatten, Kristallschaltern, Fackelrätseln, Abgründen und dunklen Räumen
- 8 Bosse und ein Zwischengegner, rund 40 Geheimnisse (Herzteile, Splitter, Erz)
- Werkzeuge, die neue Gebiete öffnen: Bomben → Wellenflossen → Glutbogen → Enterhaken →
  Sturmlaterne → Kraftreif → Wendeflügel
- Geschichte in zwei Kapiteln mit Wendung, Nebenaufgaben (Tauschkette, verirrte Kinder, Kopfgeld)
- Leuchtfeuer-Säulen zum Schnellreisen, Tag und Nacht, Eis, auf dem man rutscht
- Kampfsystem mit 3er-Kombo, Rundumschlag (A halten) und Ausweichrolle
- Pixel-Art-Figuren mit Animation, Gegnerfarben je Region
- Leichtes Rollenspiel ohne Level: Schmiedin Hadra (Gluterz → bessere Klinge und Rüstung),
  Talente aus Lichtsplittern, Herzteile
- Pausemenü mit Reise-Überblick (Kapitel, aktuelles Ziel, Sammelstand), zoombarer Karte,
  Aufgaben, Ausrüstung, Talenten und Optionen
- Ostflügel: In sieben Dungeons liegt der große Schlüssel für den Boss in einem neuen Flügel
  mit Rätsel- und Kampfraum
- Runensteine: Vor jeder Linsen-Halle müssen drei Runensteine der Gegend leuchten (mit A)
- Zielanzeige oben links: das aktuelle Ziel der Hauptgeschichte, antippen öffnet den Überblick
  (Lautstärke, Tastengröße, Schwierigkeit)
- Laden, Geheimnisse, drei Speicherplätze (lokal im Browser)

## Steuerung

| Aktion | Touch | Tastatur |
|---|---|---|
| Bewegen | Linke Bildschirmhälfte (Joystick) | Pfeiltasten / WASD |
| Schwert, sprechen, Truhe öffnen | A | Leertaste / J / Enter |
| Rundumschlag | A halten und loslassen | Leertaste halten |
| Ausweichrolle | Rolle | Shift / C |
| Gegenstand benutzen | B | X / K |
| Werkzeugleiste öffnen | ⇄ | Tab |
| Werkzeug direkt wählen | Symbol in der Leiste antippen | 1 – 5 |
| Nächstes Werkzeug | – | Q / L |
| Menü / Pause | Menü (oder Zielanzeige antippen) | M / Esc |
| Karte zoomen | zwei Finger, Doppeltipp, +/− | Mausrad, +/− |

Schiebeblöcke bewegen sich, wenn man kurz dagegen läuft (schräg reicht) oder davor A drückt.
Steckt ein Block fest, setzt das Verlassen des Raums alle Blöcke zurück. Mit dem Kraftreif hebt A einen
schweren Stein an, A wirft ihn. Die B-Taste zeigt das gewählte Werkzeug samt Vorrat; ⇄ öffnet eine Leiste mit
allen Werkzeugen (das Spiel pausiert, solange sie offen ist).
An einer Leuchtfeuer-Säule entzündet A die Säule bzw. öffnet die Schnellreise.

## Lokal starten

Das Spiel ist eine statische Webseite ohne Build-Schritt. Weil es aus ES-Modulen besteht,
muss es über einen lokalen Webserver laufen (Doppelklick auf `index.html` reicht nicht):

```bash
python3 -m http.server 8000
```

Dann http://localhost:8000 öffnen.

Mit `?debug` in der Adresse steht in der Browser-Konsole `window.__dbg` zur Verfügung
(Spielstand, Spieler, Dungeon direkt betreten, `tp(x, y)`), und mit **E** öffnet sich ein
kleiner Karten-Editor (Kachel mit `[`/`]` wählen, klicken setzt, **P** exportiert als JSON).

## Entwickeln

Für Prüfungen und Tests wird Node.js 22 gebraucht (für das Spiel selbst nicht):

```bash
npm install
```

```bash
npm run lint
```

```bash
npm test
```

```bash
npm run test:browser
```

- `npm run lint` – ESLint (inkl. Sicherheitsregeln) und Prettier-Formatprüfung; `npm run format` formatiert.
- `npm test` – Unit-Tests: Spielstand-Prüfung, Weltgenerierung, Erreichbarkeit aller Gebiete und Lösbarkeit aller Dungeons.
- `npm run test:browser` – startet das Spiel in Chromium und spielt die Kernabläufe durch.

Alle drei laufen bei jedem Push und Pull Request automatisch (GitHub Actions).
Aufbau und Regeln für Änderungen: [ARCHITECTURE.md](ARCHITECTURE.md) und [CONTRIBUTING.md](CONTRIBUTING.md).

## Aufbau (Kurzfassung)

```
index.html          Markup, Content-Security-Policy, lädt styles/ und src/main.js
styles/main.css     Gestaltung der Bedienelemente und Bildschirme
src/main.js         Einstieg und Hauptschleife
src/core/           Konfiguration, Spielzustand, Spielstand, Zufall
src/world/          Kacheln, Oberwelt, Regionen, Dungeons (Daten + Aufbau)
src/entities/       Held, Gegner, Kampf, Bewegung
src/game/           Spielablauf: Update, Räume, Werkzeuge/Rätsel, Gegenstände, Gespräche, Story
src/render/         Zeichnen: Kacheln, Chunks, Figuren, Szene, HUD
src/audio/          Klang (Web Audio)
src/input/          Tastatur, Joystick, Tasten
src/ui/             Dialoge, Bildschirme, Menü, sicherer DOM-Baukasten
src/debug/          Karten-Editor (nur mit ?debug)
tests/              Unit-Tests und Browser-Test
```

Alle Grafiken, Musik und Soundeffekte entstehen zur Laufzeit per Code.

## Datenschutz & Sicherheit

- Keine Server-Komponente, keine Anmeldung, kein Tracking, keine externen Anfragen.
- Der Spielstand bleibt ausschließlich im Browser des Geräts.
- Schriften werden selbst gehostet (keine Verbindung zu Google Fonts).
- Strenge Content-Security-Policy: nur Skripte, Styles und Schriften von der eigenen Adresse, kein Inline-Code.
- Texte kommen nie als HTML ins Dokument (`el()`/`textContent`; ESLint verbietet `innerHTML`).
- Gespeicherte Spielstände werden beim Laden vollständig geprüft (Typen, Wertebereiche, kein Prototype-Pollution).

## Bekannte Grenzen / Ideen

- Die Spiellogik (`src/game/update.js`) und einige Zeichenroutinen sind noch recht lang; sie lassen sich schrittweise weiter zerlegen.
- Noch nicht auf echten Geräten automatisiert getestet (nur Chromium).
- Die Bosse aus Kapitel 2 haben eigene Angriffe, nutzen aber die Figuren der ersten Bosse
  in neuen Farben.
- Angeln gibt es noch nicht.

## Lizenz

Code: [MIT](LICENSE).
Schriften: Nunito und Pixelify Sans stehen unter der SIL Open Font License 1.1.

Lumera ist ein eigenständiges Spiel. Name, Figuren, Welt, Geschichte, Grafik und Musik sind Eigenentwicklungen.
