# Arbeitsplan (Stand 20.12.2026)

Grundlage: offene Issues #23–#49. Jede Sitzung liest **nur diese Datei** und arbeitet den
nächsten offenen Block ab. Labels auf GitHub: `stufe-1` … `stufe-4`, `entscheidung` (vorher den Nutzer fragen).

## Sparsam arbeiten (Token)
- Ein Block = ein Code-Bereich = eine Version. Kontext nur einmal laden, dann alle Issues des Blocks.
- Pro Block: `grep`/`sed -n` gezielt, Fix, `node tools/play.mjs` (mit `--save` aus dem Issue), am Ende
  **ein** `tools/release.sh`. Zwischendurch keine vollen Testläufe.
- Issues am Blockende gesammelt schließen (ein Skript, kurze Kommentare).
- Screenshots nur bei neuer Grafik, Pixeldichte 1, mehrere Bilder zu einem zusammenfügen.
- Doppelte Issues zusammenführen (siehe unten), nicht doppelt untersuchen.

## Block A – Spielstopper (stufe-1) – ERLEDIGT in v1.33.1
| Issue | Thema | Ansatz |
|---|---|---|
| #37 | Frostfeste: Haken kommt auf dem Rückweg nicht über den schwarzen Streifen | `hookEdges`/Hakenlogik in `game/tools.js` (HOOK_OVER), Spielstand aus Issue |
| #35, #47 | Ruinenhalle: kleiner Schlüssel fehlt (doppelt) | Schlüsselbilanz je Dungeon als Unit-Test (Schlüssel ≥ Schlosstüren, auch Ostflügel) |
| #46 | Talentpunkte plötzlich weg | Spielstand prüfen: `sanitizeSave` (talents/shards-Grenzen), Pimon/Pythera-Reset, Migration v7 |
| #49 | Ysolde schickt nach dem Aschenturm wieder zum Aschenturm | Dialogbedingung (`done.ash`) in `game/prologue.js`/`story.js` |
| #45, #42, #28 | Bild verrutscht nach oben/rechts schwarz (nach Dialog, Menü, Kinobalken) – eine Ursache | iOS: `visualViewport`/Scrollen von `body` nach Tastatur oder Menü; `scrollTo(0,0)` + `resize()` bei `visibilitychange`, Menü-Schließen und Dialogende; `#menu`/`#dlg` auf `position:fixed` prüfen |

## Block B – Übersicht und Komfort (stufe-2) – ERLEDIGT in v1.34.0
| Issue | Thema | Ansatz |
|---|---|---|
| #30, #26 | Gegenstandstexte nur beim ersten Mal, Bogen-Hinweis kürzer | `giveItem`: Erklärzeile nur beim ersten Fund (`S.seen`) |
| #32 | „Drei Lichter“ oben verdecken Risse in Wänden | Raumpunkte oben (HUD) entfernen oder an den Rand |
| #34 | Grafikreste des alten Schmiede-Ofens | alte Esse-Kacheln/Schatten an 59–61, 64–66 entfernen |
| #48, #25 | Fehler melden: Knöpfe oben, kein Text, hochkant automatisch öffnen | `ui/report.js`; Hochformat im Entwicklermodus → Bericht |
| #38 | Bild an Fehlermeldung | Antwort: auf GitHub ins Issue ziehen; im Spiel nicht nötig (Ort+Spielstand reichen) |
| #44 | Pfeil für gewählte Aufgabe | Aufgabe im Menü antippen → Ziel für den Pfeil (`goalSpot` mit gewählter Aufgabe), Rätsel ohne Pfeil |
| #39 | Hinweise auf Nebenaufgaben (Kraftreif, Haken über schwarze Flüsse) | Tipp in `hints.js`, wenn Lio an solchen Hindernissen steht |
| #40 | Offline spielen, Anleitung | README-Abschnitt; Service Worker cached schon – prüfen, ob alle Dateien vorgeladen werden |

## Block C – Spielgefühl (stufe-3)
| Issue | Thema | Ansatz |
|---|---|---|
| #29, #31 | Boss-Vorstellung (kurze Filmsequenz) und lebhaftere Szenen | `render/fx.js`: Boss-Intro (Kinobalken, Name groß, Kamera), Figuren-Animationen bei Dialogen |
| #41 | Tutorial / How-to | kurzes interaktives Lernen im Prolog (Kombo, Rundumschlag, Rolle, Heben, Menü) |
| #23 | Schieberätsel zu gleich | neue Rätselvarianten je Dungeon, Lösbarkeitstest in `tests/unit/puzzles.test.js` |

## Block D – BEIZ (stufe-4) – erledigt (v1.35.0)
| Issue | Thema | Ansatz |
|---|---|---|
| #24 | Sid und Zora raus, Don Gebo auf Sids Platz, Dance-Battle nur mit Mark, Minispiele besser | `world/interiors.js`, `game/house.js`, `ui/minigames.js` |
| #36 | Trips länger; Easter Egg: wer im Rausch durch den Zeitstrudel geht, bleibt drauf bis zum Gegenmittel bei Don Gebo | `startTrip` dauerhaft (`S.flags.trip`), Gegenmittel im Gebo-Menü |

## Erst mit dem Nutzer entscheiden (Label `entscheidung`)
- **#33 Begleiter:** nur noch der Hund „Doggo“ (statt Fenn) und keine sieben Begleiter mehr? Greift tief in die
  Geschichte (Talia, Maren, Kessel, Ida, Kira, Robbi). Vorschlag: Doggo als fester Begleiter, die anderen werden
  Figuren ohne Mitlaufen.
- **#27 Menü-Kategorien:** gemeinsam festlegen, welche Reiter bleiben (Vorschlag: Held, Inventar, Talente,
  Aufgaben+Karte, Tagebuch, Optionen) und pro Reiter höchstens eine Bildschirmseite.
- **#43 App-Logo:** gemeinsame Sitzung; vorher 2–3 Richtungen als Bilder vorlegen.
- **#41 Tutorial:** Umfang (eigener Abschnitt im Prolog oder Hinweise beim ersten Mal?).

## Reihenfolge
A → B → (Entscheidungen klären) → D → C. D vor C, weil klein und klar; C ist am größten.
