# Lumera – Die drei Leuchtfeuer

Ein Action-Adventure mit Draufsicht für das Smartphone (und den Desktop-Browser).
Als Lio erkundest du die Welt Lumera, löst Dungeons mit Schlüsseln, Bomben und Pfeilen
und bringst die drei gestohlenen Leuchtfeuer zurück.

**Spielen:** https://heschbert.github.io/lumera/

> Tipp fürs iPhone: Seite in Safari öffnen → *Teilen* → *Zum Home-Bildschirm*.
> Dann startet das Spiel wie eine App im Vollbild und im Querformat.

## Inhalt

- Offene Oberwelt mit Dorf, Wald, Wüste, See und dem Aschenturm
- 4 Dungeons mit Schlüsseln, rissigen Wänden, Augen-Schaltern und Räumen, die sich erst nach dem Sieg öffnen
- 4 Bosse: Moosgolem, Sandwurm Ruhn, Gezeitenhydra, Der Verlöscher
- Gegenstände, die neue Gebiete öffnen: Bomben → Wellenflossen → Glutbogen
- Kampfsystem mit 3er-Kombo, Rundumschlag (A halten) und Ausweichrolle
- Pixel-Art-Figuren mit Animation, Gegnerfarben je Region
- Leichtes Rollenspiel ohne Level: Schmiedin Hadra (Gluterz → bessere Klinge und Rüstung),
  Talente aus Lichtsplittern, Herzteile
- Pausemenü mit Karte, Aufgaben, Ausrüstung, Talenten und Optionen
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
| Gegenstand wechseln | ⇄ | Q / L |
| Karte / Pause | Karte | M / Esc |

## Lokal starten

Das Spiel ist eine statische Webseite ohne Build-Schritt. Weil es aus ES-Modulen besteht,
muss es über einen lokalen Webserver laufen (Doppelklick auf `index.html` reicht nicht):

```bash
python3 -m http.server 8000
```

Dann http://localhost:8000 öffnen.

Mit `?debug` in der Adresse steht in der Browser-Konsole `window.__dbg` zur Verfügung
(Spielstand, Spieler, Dungeon direkt betreten).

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
src/world/          Kacheln, Oberwelt, Dungeons (Daten + Aufbau)
src/entities/       Held, Gegner, Kampf, Bewegung
src/game/           Spielablauf: Update, Räume, Gegenstände, Gespräche
src/render/         Zeichnen: Kacheln, Chunks, Figuren, Szene, HUD
src/audio/          Klang (Web Audio)
src/input/          Tastatur, Joystick, Tasten
src/ui/             Dialoge, Bildschirme, sicherer DOM-Baukasten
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

## Lizenz

Code: [MIT](LICENSE).
Schriften: Nunito und Pixelify Sans stehen unter der SIL Open Font License 1.1.

Lumera ist ein eigenständiges Spiel. Name, Figuren, Welt, Geschichte, Grafik und Musik sind Eigenentwicklungen.
