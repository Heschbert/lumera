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

## Block C – Spielgefühl (stufe-3) – ERLEDIGT in v1.36.0 (#29, #31) und v1.37.0 (#41, #23)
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

## Entscheidungen (vom Nutzer, 20.12.2026)
- **#33 Begleiter:** Nur noch der Hund „Doggo“ (ersetzt Fenn, Steinzeit) läuft mit. Talia, Maren, Kessel, Ida,
  Kira und Robbi bleiben Figuren der Geschichte, laufen aber nicht mehr mit. Handling von Doggo hochwertig.
- **#27 Menü:** Reiter Held, Inventar, Talente, Aufgaben mit Karte, Tagebuch, Optionen; pro Reiter höchstens
  eine Bildschirmseite, klar strukturiert.
- **#43 Logo:** 2–3 Richtungen als Bilder vorlegen, Nutzer wählt, dann gemeinsam verfeinern.
  Erster Versuch (v1.44) abgelehnt, Thema vertagt.
- **Doggo stirbt nie** (v1.44.1): im normalen Ende geht immer Mira in den Riss.
- **#41 Tutorial:** kurzer, überspringbarer Übungsabschnitt im Prolog, schlüssig in die Geschichte eingebettet,
  kurze Dialoge, Spannung bleibt. Eigene Übungsumgebung, die bewusst anders aussieht als die Spielwelt
  (reduziert, Fokus nur auf Handling: Kombo, Rundumschlag, Rolle, Heben/Werfen, Werkzeug, Menü).

## Block E – Umbauten nach Entscheidung (mit stärkerem Modell, nach C oder zusammen mit C)
| Issue | Thema |
|---|---|
| #33 | ERLEDIGT in v1.43.0: nur noch Doggo, mit Posen, Bellen, Streicheln; Spielstand v9 |
| #27 | ERLEDIGT in v1.44.0: sechs Reiter mit Unterreitern, jede Seite passt auf einen Bildschirm |
| #43 | erledigt in 1.44.2: schlichte Pixel-Flamme (Entwurf B48), `tools/logo.mjs` |

## Block F – Nachschärfen und Waffenübungsplatz (Nutzerwunsch 20.12.2026)
- ERLEDIGT in v1.38.0: Boss-Untertitel mit der Bibel abgeglichen; Vorstellung bei jedem Versuch,
  dreistufig nach Bedeutung (`BOSS_TIER`); Übungshof schöner (Sandhof) und geführt, danach freies Üben.
- ERLEDIGT in v1.39.0: Intro nicht überspringbar, Namensschilder, deutlicher Missionsstern.
- ERLEDIGT in v1.40.0: Waffenübungsplatz mit allen Werkzeugen (geliehen) und Arena (nur Besiegtes).
- ERLEDIGT in v1.41.0: Dorf in Vierteln neu geordnet, Heilerin Wenna, Archiv mit Oswin,
  Waffenplatz-Tor statt Aldren-Menü, Namensschilder ohne „A“; Spielstand v8 (Dorf-Kacheln zurückgesetzt).

## Block G – neue Meldungen – ERLEDIGT in v1.42.0
| Issue | Was | Ansatz |
|---|---|---|
| #51 | Bug: Aufgaben im Menü zeigen „0 von 0“, Nebenaufgaben aktualisieren erst nach Neustart | Zählung in `ui/menu.js` / `game/quests.js` prüfen, Menü beim Öffnen neu berechnen |
| #50 | Abgeschlossene Mission auch sichtbar melden, nicht nur im Dialog | Einblendung (Banner/Licht) beim Abschluss in `game/quests.js` + `render/fx.js` |
| #52 | Zustände sichtbar machen: Gift, Treffer, Pulsieren am Bildschirmrand | Randvignette je Zustand in `render/fx.js`/`hud.js`, ggf. Gift als Zustand |
Reihenfolge: #51 (Bug) → #50 → #52. Danach Block E (#33, #27, #43).

## Block H – Meldungen vom 20.12.2026 – ERLEDIGT in v1.45.0
| Issue | Was | Lösung |
|---|---|---|
| #53 | Intro und Bossvorstellung fehlen am iPhone | liefen bei „Bewegung reduzieren“ nicht; jetzt immer (`ui/intro.js`, `game/rooms.js`) |
| #54 | Aldren erklärt die Steuerung, obwohl man nicht üben will | Erklärzeilen nach „Ich weiß, wie es geht“ gestrichen (`game/prologue.js`) |
| #55 | Antworten im Dialog unübersichtlich | Raster mit zwei Spalten, Tonfarbe am Rand; „Später“, „Nein danke“ usw. als Umrissknopf unten rechts (`ui/dialog.js`) |
| #56 | Fundtexte bei jedem Fund | nur beim ersten Fund Dialog, danach kleine Einblendung ohne Bestätigen (`game/items.js`, `hud.js`) |
| #57 | Missionsstern zu groß | Stern und Schein kleiner (`render/hud.js`) |
| #58 | Minispiele: Rundenende nicht erkennbar | Stempel „Vorbei!“ und kurze Sperre des Nochmal-Knopfs (`ui/minigames.js`) |
| #58 | Minispiele spannender (Entscheidung: Wischgesten im Spielbild) | v1.46.0 Feuer bohren, v1.47.0 alle übrigen Geschicklichkeitsspiele als Wischszene (`ui/games/`) |

## Block I – Meldungen vom 21.12.2026
**I1 Start und Hochformat – ERLEDIGT in v1.48.0**
| Issue | Was | Ansatz |
|---|---|---|
| #70 | Start-Animation muss bestätigt werden | am Ende „Antippen zum Starten“, erst dann Titel (`ui/intro.js`) |
| #60 | Hochformat-Hinweis stört die Start-Animation | Hinweis erst nach dem Intro |
| #63 | Hochformat-Hinweis neutral formulieren | „Gerät drehen“ statt Handy-Text |
| #64 | Testmodus: im Hochformat Fehlermeldefenster statt Hinweis | im Debug Hochformat → Meldeformular |
| #59 | Testmodus: Version sichtbar | kleine Versionsmarke im Debug |

**I2 Menüs – ERLEDIGT in v1.49.0**
| #71 | Hauptmenü und Spielstände neu ordnen, nichts am Rand | Titelbildschirm (`ui/screens.js`) |
| #62 | Talente: Klick verschiebt, Scrollen nötig | Talentseite ohne Springen, Erklärung neben dem Baum |
| #66 | Tagebuch kompakter | Liste mit Kapiteln, Einträge aufklappbar |
| #61 | Abschlussmeldung nach Art unterscheiden, Nebenaufgabe dezent | `questfx.js`: Stufen Neben / Haupt / Kapitel / Spiel |

**I3 Spielwelt – ERLEDIGT in v1.50.0** (offen: Doggo als Tamagotchi, Entscheidung)
| #67 | Zielpfeil zuckt und verschwindet abrupt | sanft ausblenden, Übergang zum Stern (`hud.js`) |
| #69 | Zeitstrudel: versehentlich in falsche Zeit | Auswahl kurz gesperrt, keine Auswahl durch Weiterlaufen |
| #65 | Gegner greifen im Gespräch an, stecken im Busch, sterben am Zaun | Gegner im Dialog pausieren, Kollision prüfen |
| #68 | Hund zu groß, abgehackt, zu nah, zu aggressiv | kleiner, weicher, mehr Abstand, seltener kämpfen; Tamagotchi = Entscheidung |

## Block J – Meldungen vom 20.12.2026 (spät) – ERLEDIGT in v1.51.0
| Issue | Was | Ansatz |
|---|---|---|
| #72 | Rußheim 35,28: an der Laterne kein Durchkommen | Karte prüfen, Laterne versetzen |
| #74 | Start: Flammen unordentlich, im Hochformat blitzt erst das Menü auf, mehr Hochglanz | Flammenkreis gleichmäßig, Drehhinweis vor dem Menü, Start aufwerten |
| #75 | Fehlerprotokoll im Meldefenster überflüssig | entfernen |
| #76 | Fundschriftzug durchsichtiger | kleines Band dezenter |
| #77 | Version nicht dauernd im Spiel, aber sichtbar im Meldefenster | Marke weg, Version im Meldefenster oben |
| #78 | Ins Hauptmenü ohne Speichern | zweite Wahl mit Rückfrage |
#73 und #68 in Block K umgesetzt.

## Block K – Endgegner und Doggo – ERLEDIGT in v1.52.0
| Issue | Was | Lösung |
|---|---|---|
| #80 | Bossraum verlassen möglich | Lio beim Betreten ganz in den Raum, Tor schließt nach der Vorstellung (alle 15 Bosse) |
| #73 | Endgegner zu klein und harmlos | gemeinsamer Kern `entities/bosscore.js`: größer, zäher (nach Bedeutung), zweite Phase mit Tempo und Schockwelle |
| #68 | Doggo als leichtes Tamagotchi | Sattheit/Laune, Leckerli, Wirkung auf Kampf und Spürnase, Erholung im Dorf |

## Nächste Sitzung
Alle Blöcke A–H sind erledigt (#58 komplett mit v1.47.0). Neuer Chat: neue Issues holen
(`[Bug]` zuerst, dann `[Änderung]` nach Stufe), als Block H hier eintragen und abarbeiten.

## Reihenfolge
A → B → D → C → E (C und E mit stärkerem Modell; Entscheidungen sind geklärt). D vor C, weil klein und klar; C ist am größten.
