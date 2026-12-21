# Gameplay-Review (Stand v1.52.1, 21.12.2026)

Ziel: Lumera spannender, abenteuerlicher und flüssiger machen. Grundlage: Läufe auf dem emulierten
iPhone 13 quer (`tools/play.mjs` und eigene Playwright-Läufe), ein einfacher Kampf-Bot, Auszählungen
im Code. Die Issues mit dem Label `gameplay` tragen die umsetzbaren Vorschläge; `entscheidung`
heißt: Geschichte oder Grundregeln ändern sich, der Nutzer entscheidet.

## Was schon gut ist
- **Treffer-Feedback** ist solide: kurzer Trefferstopp (`game.hs`), Rückstoß, Aufblitzen, Funken, Schadenszahlen, Wackeln.
- **Übungshof** ist kurz, geführt, überspringbar und erzählerisch eingebettet.
- **Menüs** sind nach #27 aufgeräumt: sechs Reiter, jede Seite passt auf den Bildschirm.
- **Texte** sind gut geschrieben, mit Bildern und Humor. Die Geschichte trägt; das Problem ist, *wie* sie erzählt wird (siehe 1).
- **Minispiele** als Wischszenen passen gut zum Touchscreen.

## Befunde, nach Wirkung sortiert

### 1. Die Geschichte wird vorgelesen, nicht gespielt (Wirkung sehr hoch)
Messung über alle `say([...])`-Blöcke in `src/game/`: 303 Blöcke, 595 Textseiten, aber nur 14
echte Entscheidungen (`choose`) und 59 Auswahlfragen. 34 Blöcke haben 5 oder mehr Seiten am Stück,
elf davon 8–13 Seiten. Verkettete Szenen sind noch länger:

| Szene | Seiten | Interaktion |
|---|---|---|
| Nacht der Leere (`prologue.js` 222 ff.) | 27 | eine Wahl, deren Ergebnis wieder nur Text ist |
| Bricks Opfer (`modern.js` 304) | 13 | keine – „Komm mit!“ ruft Lio, ohne dass der Spieler es wählt |
| Ankunft Industrie | 13 | keine |
| Ankunft Moderne, Antike, Elektrizität, Zukunft | 8–9 | keine |

Die stärksten Momente – Aldrens Tod, Bricks Opfer, Eddas Hebel, Verhaftung in der Antike –
passieren, während der Spieler nur tippt. Das ist der größte Spannungskiller.
**Vorschlag:** Schlüsselszenen als kurze spielbare Momente (Flucht laufen, Mira erreichen,
Tür halten, Hebel selbst ziehen), Wahl unter Zeitdruck, Text auf höchstens 3–4 Seiten am Stück.
Nebenbei-Kommentare als Sprechblasen im Spiel, ohne anzuhalten.

### 2. Kämpfe fordern nicht (Wirkung sehr hoch)
Ein Bot, der nur auf den nächsten Gegner zuläuft und A drückt (kein Ausweichen, keine Tränke,
nur Stufe und Grundwerte), hat auf **Normal** alles gewonnen:

| Kampf | Stufe | Dauer | Leben danach |
|---|---|---|---|
| Moostempel, 3 Schleime / Ritter + Schleim | 1 | 3–4 s | voll, kein Treffer |
| Moosgolem (erster Boss) | 1 | 7 s | voll (Herzen vom Boss) |
| Schattenbär (Steinzeit) | 10 | 12 s | voll |
| Bronzekoloss (Antike) | 14 | 14 s | voll |
| Umbra (Endgegner) | 28 | 20 s | voll |

Gründe: Bosse werfen alle drei Treffer ein Herz ab (`combat.js` ~173), Gegner werden vom Rückstoß
aus jedem Ausholen gerissen (`e.st = 'idle'`), Bosse haben keine Schwachstelle und brauchen kein Werkzeug.
**Vorschlag:** Balance-Durchgang mit dem Bot als Messlatte (Normal: Bot ohne Ausweichen soll Bosse
*verlieren*), Boss-Herzen nur auf „Entspannt“, Ausholen nicht mehr durch jeden Treffer abbrechen,
Elite-Gegner.

### 3. Bosse sind Prügeleien, Werkzeuge bleiben ungenutzt (Wirkung hoch)
Alle 15 Bosse werden mit dem Schwert besiegt. Das stärkste Abenteuer-Muster – das Werkzeug des
Dungeons ist der Schlüssel zum Boss – fehlt. **Vorschlag:** je Boss eine Schwachstelle, die das
Werkzeug des Dungeons oder der Epoche öffnet (Pfeil ins Auge, Bombe in den Rachen, Haken reißt
die Rüstung ab, Laterne vertreibt den Schatten), danach Schwertfenster.

### 4. Alle Dungeons haben denselben Grundriss (Wirkung hoch)
Alle 15 Dungeons: 3×3 Räume, Start unten Mitte (`1,2`), Boss oben Mitte (`1,0`). Fast jeder Raum
ist „Gegner besiegen, Truhe öffnen“. Von 20 Rätseln sind 14 Druckplatten (`plates`), 4 Kristalle,
2 Fackeln. **Vorschlag:** unterschiedliche Grundrisse (L-Form, zwei Ebenen, Rundgang mit Abkürzung),
Dungeon-Karte und großer Schlüssel als Truhenfund, neue Rätseltypen, die Werkzeuge verlangen.

### 5. Epochen wirken gleich und klein (Wirkung mittel)
Die Ankunftsorte von Seefahrt, Elektrizität und Moderne sehen fast gleich aus: Wiese, Pflasterweg
nach Norden, grau-violette Mauer, runde Büsche. Die Moderne („Neonnacht“) ist eine grüne Wiese.
Je Epoche nur 2–3 Truhen, keine Höhlen, keine Geheimnisse (Lumera: 23 Truhen, 5 Höhlen, 3 Geheimnisse).
**Vorschlag:** Bodenkacheln und Ränder je Epoche, je Epoche eine Höhle und 2–3 Geheimnisse.

### 6. Belohnung und Fortschritt (Wirkung mittel)
Talentbaum: 3 aktive Fähigkeiten, der Rest sind Prozentwerte, die man im Spiel nicht spürt.
Der erste Boss hebt von Stufe 1 auf 3. **Vorschlag:** je Zweig eine Fähigkeit, die das Spiel sichtbar
ändert (Pfeile durchschlagen, Rolle hinterlässt Glut, Rundumschlag zieht Gegner an).

### 7. Doggo ist Begleiter, aber kaum Werkzeug (Wirkung mittel)
Doggo wittert Truhen und beißt mit. **Vorschlag:** „Such!“ als Spielelement – Fährten zu
Geheimnissen, Graben an Stellen, Rätsel, die nur mit Doggo gehen (Schalter in engen Gängen).

### 8. Prolog-Tempo (Wirkung mittel, Entscheidung)
Der Haken der Geschichte (Leere, Aldrens Tod) kommt erst nach drei Dungeons. Die Bibel sieht den
Fremden auf den Klippen vor; im Spiel steht er nur stumm herum. **Vorschlag:** nach dem Moostempel
eine kurze, spielbare Begegnung mit Morrhan (er nimmt etwas mit, Lio kann nichts tun), oder ein
Vorgriff auf die Nacht ganz am Anfang.

## Kleinere Beobachtungen (ohne eigenes Issue, alle erledigt in v2.5.7)
- Dungeonräume (15×11) füllen auf breiten iPhones nur die Mitte; links und rechts viel Schwarz.
- Statusfeld oben links ist groß (Leben, Stufe, drei Vorräte) und deckt Spielfläche ab.
- Beim Ankommen in einer Epoche ~3 s Reise plus 8–13 Dialogseiten, bevor man laufen darf.

## Inspiration (nur Mechanik, keine Inhalte übernommen)
- Klassische Action-Adventures: Werkzeug als Schlüssel (Dungeon und Boss), Dungeon-Karte/Kompass,
  Abkürzungen, die sich von innen öffnen, sichtbare, aber noch unerreichbare Truhen als Versprechen.
- Sammel-Rollenspiele: Bindung durch Gemeinsames (Doggo lernt Tricks), Fortschritt, der man
  *sieht* (neue Fähigkeit öffnet neue Wege), kleine Belohnungen in kurzen Abständen.
- Lumeras Eigenes bleibt im Mittelpunkt: Licht gegen Leere, echte Verluste, Entscheidungen.

## Issues (Label `gameplay`, Reihenfolge = Vorschlag zur Umsetzung)
| # | Thema | Wirkung | Aufwand | Entscheidung |
|---|---|---|---|---|
| #82 | Kämpfe zu leicht, Balance mit Bot-Messlatte | sehr hoch | M | |
| #84 | Dialog-Diät: höchstens 4 Seiten am Stück | sehr hoch | M | |
| #81 | Schlüsselszenen spielbar statt vorgelesen | sehr hoch | L | |
| #83 | Bosse: Werkzeug als Schlüssel zur Schwachstelle | hoch | L | |
| #85 | Sprechblasen im Spiel | hoch | M | |
| #86 | Wahl unter Zeitdruck | mittel | S–M | |
| #88 | Dungeon-Grundrisse, Karte, großer Schlüssel | hoch | L | |
| #89 | Rätsel, die Werkzeuge verlangen | hoch | M–L | |
| #90 | Eigener Boden und Rand je Epoche | mittel | M | |
| #91 | Höhle und Geheimnisse je Epoche | mittel | M | |
| #92 | Doggo als Spürhund | mittel | M | |
| #93 | Talente, die man spürt | mittel | M | |
| #87 | Mehr Entscheidungen mit sichtbaren Folgen | hoch | L | ja |
| #94 | Prolog: den Haken früher setzen | mittel | M | ja |
