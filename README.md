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
- Laden, versteckte Herzcontainer, Karte, automatischer Spielstand (lokal im Browser)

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

Das Spiel ist eine statische Webseite ohne Build-Schritt und ohne Abhängigkeiten.

```bash
python3 -m http.server 8000
```

Dann http://localhost:8000 öffnen. (Direktes Öffnen der `index.html` per Doppelklick
funktioniert ebenfalls, nur das App-Manifest wird dann nicht geladen.)

Mit `?debug` in der Adresse steht in der Browser-Konsole `window.__dbg` zur Verfügung
(Spielstand, Spieler, Dungeon direkt betreten).

## Aufbau

| Datei | Zweck |
|---|---|
| `index.html` | Das komplette Spiel: Weltgenerierung, Rendering (Canvas 2D), Kampf, Gegner-KI, Dialoge, Ton (Web Audio) |
| `manifest.webmanifest`, `icon-*.png` | Installation als App auf dem Home-Bildschirm |
| `fonts/` | Selbst gehostete Schriften (Nunito, Pixelify Sans) |

Alle Grafiken werden zur Laufzeit per Code gezeichnet, es gibt keine Bilddateien für die Spielwelt.
Die Musik und Soundeffekte entstehen ebenfalls per Code (Web Audio API).

Wichtige Bausteine in `index.html`:

- **Welt:** `genOver()` erzeugt die Oberwelt, `DUN` beschreibt die Dungeons als Raumraster, `genDungeon()` baut sie.
- **Rendering:** Die statische Welt wird einmalig in Kachel-Canvases (`chunkDraw`, 16×16 Tiles) vorgezeichnet; pro Frame werden nur sichtbare Kacheln, Figuren und Effekte gezeichnet.
- **Spiellogik:** `update()` (Spieler, Kampf, Projektile, Trigger), `updEnemy()` (Gegner und Bosse), `roomTick()` (Raumtüren, Belohnungen).
- **Speichern:** `localStorage`-Schlüssel `lumera-v1`.

## Datenschutz & Sicherheit

- Keine Server-Komponente, keine Anmeldung, kein Tracking, keine externen Anfragen.
- Der Spielstand bleibt ausschließlich im Browser des Geräts.
- Schriften werden selbst gehostet (keine Verbindung zu Google Fonts).

## Bekannte Grenzen / Ideen

- Der Code liegt in einer Datei und ist stellenweise sehr kompakt geschrieben; eine Aufteilung in Module ist geplant.
- Keine automatisierten Tests.

## Lizenz

Code: [MIT](LICENSE).
Schriften: Nunito und Pixelify Sans stehen unter der SIL Open Font License 1.1.

Lumera ist ein eigenständiges Spiel. Name, Figuren, Welt, Geschichte, Grafik und Musik sind Eigenentwicklungen.
