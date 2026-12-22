# Gameplay-Review 3 (v3.6.0, 22.12.2026)

**Achtung: verrät die ganze Geschichte.** Block A ist seit v3.7.0 umgesetzt, Block B seit v3.8.0, Block C seit v3.9.0 und v3.10.0. Damit ist das Review abgearbeitet.

## Gesamturteil

Lumera hat eine Geschichte, die deutlich besser ist als ihre Bühne. Der rote Faden um Mira trägt, die Texte sind knapp
und treffen, und der Preis der Rettungen ist eine starke Idee. Aber **die wichtigsten Augenblicke werden vorgelesen
statt gezeigt**: Bei Bricks Tod steht Lio allein in einem leeren Raum.

Spielerisch hat jede Zeit jetzt ein eigenes Werkzeug. Darunter liegt überall derselbe Bauplan, und die Bosse der sieben
Zeiten kämpfen mit den Mustern der Bosse aus Lumera. Der stärkste Aufhänger, die Nacht der Leere, kommt erst nach drei
gewöhnlichen Tempeln.

**Empfehlung:** kein neuer Inhalt. Zuerst zeigen, was schon geschrieben ist, dann den Anfang straffen, dann die
Rätsel reparieren.

## Wie geprüft wurde

| Art                                                                  | Umfang                                                                                            |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Zu Fuß gespielt (iPhone 13 quer, echte Spielversion ohne Testhilfen) | Start, Aldren, Weg zum Moostempel, dessen Räume bis zum Boss, Tod, Begegnung mit dem Fremden      |
| Direkt hineingesprungen und angesehen                                | Leiter, Nacht, Ankunft in allen sieben Zeiten, 28 Rätselräume der sieben Epochen-Dungeons         |
| Direkt hineingesprungen auf Android (Galaxy S9+)                     | Nova, Finale mit normalem Ende, sinkendes Schiff, fünf Szenen nach Bossen, Bricks Tod, BEIZ, Menü |
| Gemessen                                                             | rund 25 Bosskämpfe mit dem Bot, Zustände der Rätsel, erwartete Stufe je Dungeon, Textmenge        |
| Nur im Code gelesen                                                  | bestes und dunkles Ende, Epilog, Segen, Preise der BEIZ                                           |

Nicht geprüft: Dünengewölbe und Gezeitenschrein von Hand, Lösen der Rätsel von Hand, Klang, echtes Gerät, Bildrate.
Den Schiebeblock-Flügel im Moostempel und den Sieg über den Moosgolem habe ich übersprungen.

## Die besten Momente

1. **Die Leiter und die Nacht der Leere.** Mira zählt auf, was sie nie vergessen will, und genau das steht danach auf dem Spiel.
2. **„Retten kostet Mira: Aldrens Stimme.“** Eine Zeile vor der Wahl, und sie tut weh. Das ist die eigene Idee dieses Spiels.
3. **Das sinkende Flaggschiff.** Die beste gespielte Szene: Wasser kommt sichtbar, drei Männer rufen, man muss sich entscheiden.
4. **„Sie dreht sich um. Es ist Mira.“** Der Wendepunkt sitzt, und die Stille danach ist richtig.
5. **Zeche und Kraftwerk.** Man sieht sofort, was zusammengehört: Band, Lore, Ofen; Kabel, Lücke, Tor.

## Die größten Probleme, nach Wirkung

### 1. Die wichtigsten Szenen spielen in leeren Räumen

Beobachtet und im Code bestätigt: In den Szenen nach dem Boss erscheinen **Kroh, Pythera, Stahl, Edda, Sven, Kira und
Brick nicht im Bild**. Der Text sagt „Brick steht im Türrahmen. Er nimmt die Sonnenbrille ab“, zu sehen ist Lio allein.
Dasselbe gilt für fünf der sechs Entscheidungen über Leben und Tod. (Varga ist die sechste und spielt woanders.)

Das verletzt die eigene Regel „Kein Satz ohne Bild“ genau dort, wo sie am meisten zählt. Die Technik dafür gibt es schon:
Arena, Schiff und Finale stellen ihre Figuren auf.

Kleiner, aber gleich: Nova „kniet und legt Mondsteine in eine Reihe“, zu sehen ist ein stehendes Mädchen ohne Steine.
Morrhan „liegt am Boden“ und steht. Ula beugt sich „im Raureif“ über Lio, auf einer grünen Sommerwiese mit Blumen.

### 2. Das Ende verpufft

- Beim normalen Ende fragt das Spiel „Wie endet es?“ und zeigt **einen einzigen Knopf**.
- Danach steht Lio in einem leeren Raum und läuft zu Sola zurück. Erst dort kommt der Epilog, als reiner Text **auf dem
  Mond**: „Der Strand ist leer.“ Erst danach reist er nach Lumera. (Ablauf im Code gelesen.)
- Der stärkste Satz („Sie war am Strand. Sie hat Muscheln gesammelt.“) gehört nur zum besten Ende. Es verlangt fünf von
  sechs Rettungen, alle acht Tagebuchseiten, die ganze Prophezeiung und den verschonten Schatten. Vermutlich sieht ihn beim
  ersten Durchgang kaum jemand.
- „Du hast keine Waffe mehr, nur noch die Wahrheit“, aber direkt davor kämpft Lio normal mit dem Schwert.
- Die drei Antworten vor dem Kampf führen alle in denselben Kampf.

### 3. Der Aufhänger kommt zu spät

Vor der Nacht liegen drei Heiligtümer mit zusammen rund 60 Gegnern und drei Bossen. Nach dem ersten gibt es noch die gute
Begegnung mit dem Fremden, danach passiert bis zur Nacht erzählerisch fast nichts. Geschätzt sind das 30 bis 45 Minuten,
bis Mira grau wird. Der Übungshof mit sieben Stationen kommt noch davor.

Der Bauplan der drei Heiligtümer ist gleich: Schlüssel, Bombenwand, Rätselflügel, Wächteramulett, Boss.

### 4. Rätsel, die man unbemerkt unlösbar macht

Alle erreichbaren Zustände durchgerechnet, der erste Fall zusätzlich im Spiel nachgestellt:

| Raum                               | Anteil der Zustände ohne Ausweg                 |
| ---------------------------------- | ----------------------------------------------- |
| Nebelgrotte, 2. Rätsel             | 69 % (schon ein erster Stoß nach Norden genügt) |
| Nebelgrotte, 3. Rätsel             | 62 %                                            |
| Sternenreaktor, 1. bis 3. Rätsel   | 17 %, 20 %, 36 %                                |
| Fernsehturm, Nebelgrotte 1. Rätsel | 0 %                                             |

Besonders gemein: Beim Stoß nach Norden legt ein Boot sauber am Steg an. Es sieht nach Erfolg aus und ist das Ende.
Hinaus hilft nur, den Raum zu verlassen oder „Raum neu starten“ im Menü. Der Tipp zum Rätsel sagt das nicht.

Dazu ist der **Sternenreaktor schlecht lesbar**: dunkelblauer Boden, dunkelblaue Wand und schwarzer Abgrund. Bärenhöhle,
Tempelberg und Reaktor wirken wie zufällig verstreut.

### 5. Sieben Zeiten, fünf Kampfmuster

- Alle Bosse der sieben Zeiten nutzen Grundmuster von Bossen aus Lumera, mit kleinen Zutaten: Bär und Dynamo den
  Frostkoloss, der Automat den Moosgolem, Krake und Glitch die Gezeitenhydra, Umbra den Sturmwurm.
- **Morrhan selbst kämpft wie der Bronzekoloss und der Rostritter**: Ausfallschritt mit Steinkranz. Der wichtigste Gegner
  des Spiels hat keinen eigenen Angriff. Bei der Begegnung am Waldpfad hat er mit dem Staubfächer schon einen.
- Auch die kleinen Gegner jeder Zeit sind Umkleidungen von Schleim, Fledermaus, Ritter, Skorpion und Schütze.
- Je Epochen-Dungeon gibt es nur 10 bis 13 Gegner, im Moostempel 23.

### 6. Der erste Boss ist womöglich zu hart

Der Bot weicht aus und nutzt Bomben oder Pfeile, trägt aber keine Ausrüstung und keine Tränke. Laut Vorgabe soll er so
gewinnen. Gemessen auf „Normal“:

| Boss                                             | Siege                                        |
| ------------------------------------------------ | -------------------------------------------- |
| Moosgolem                                        | 2 von 7, Niederlagen nach 14 bis 17 Sekunden |
| Sandwurm                                         | 0 von 4                                      |
| Gezeitenhydra                                    | 2 von 3                                      |
| Bär, Koloss, Krake (2×), Automat, Dynamo, Glitch | 0 von 7, Boss noch bei 43 bis 85 %           |

Ohne Ausweichen starb ein einfacher Spielablauf am Moosgolem nach 6 Sekunden. Während dieser Messung liefen weitere Testbrowser mit; allein nachgemessen gewann der Bot 2 von 4 gegen den Moosgolem und 0 von 1 gegen den Sandwurm, die späteren Bosse sind nicht nachgemessen. Das ist ein Warnsignal, kein Beweis: Der Bot
spielt schlechter als ein Mensch. Es passt aber zum Stufensprung: Wer nur die Dungeons spielt, kommt mit Stufe 7 aus Lumera,
die Bärenhöhle hat Gebietsstufe 11.

### 7. Die Anzeige stört die Trauer

In der Nacht der Leere leuchtet über Aldren der goldene Zielstern mit „Zurück zu Aldren“, während der Staub kommt. Der
Zuruf „Zu Mira! Oder auf ihn los!“ liegt unlesbar auf den Figuren. Kurz nach Aldrens Tod steht groß „Kapitel
abgeschlossen“ im Bild, und neben dem Strudel wartet Brick mit Sprüchen. Vor Bricks Tod blieb die Anzeige ebenfalls stehen.

### 8. Volthafen fällt ab

Seefahrt, Industrie und Moderne sind sofort erkennbar. In Volthafen spricht der Text von Musik in den Straßen und
aufflammenden Laternen; das erste Bild ist eine leere Wiese am hellen Tag mit drei Häusern.

## Antworten auf die Leitfragen

1. **Weiterspielen nach zehn Minuten?** Eher ja, wegen Stimmung, Steuerung und dem Fremden. Einen dringenden Grund gibt es
   erst nach der Nacht.
2. **Bester Moment?** Die Nacht der Leere, geschätzt nach 30 bis 45 Minuten. Der Wendepunkt kommt erst in der letzten Zeit.
3. **Erste Kritik eines neuen Spielers?** „Warum sehe ich die Leute nicht?“, „Der Tempel ist wie der davor“, „Bin ich im
   Rätsel festgefahren?“
4. **Wo wiederholt es sich, wo hetzt es, wo steht es?** Wiederholung: Bauplan der Dungeons und Bosse. Hetze: Szenen nach dem
   Boss und das Ende. Stillstand: zweites und drittes Heiligtum.
5. **Was streichen?** Siehe unten.

## Zur Schwächenliste des Erbauers

| Nr.                           | Urteil                                                                                                                      |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| 1 Errechnete Karten           | Stimmt für Bärenhöhle, Tempelberg, Reaktor. Schlimmer als „zufällig“ sind die Sackgassen (Punkt 4), die in der Liste fehlen |
| 2 Sprung vom Lernraum         | Stimmt: 1 Zug, dann 4 bis 6                                                                                                 |
| 3 Zwölf Werkzeuge             | Stimmt, stört aber weniger als gedacht                                                                                      |
| 4 Fünf Bosse                  | Untertrieben: Auch Automat, Dynamo und Morrhan haben alte Muster                                                            |
| 5 Zielen mit dem Joystick     | Nicht prüfbar ohne echtes Gerät                                                                                             |
| 6 Lumera ist der älteste Teil | Halb richtig: Ort und Texte sind stark, das Problem ist die Länge vor der Nacht                                             |
| 7 Menge                       | Stimmt: rund 17 000 Wörter allein in den Gesprächen, 20 Aufgaben                                                            |
| 8 Balance                     | Stimmt, und die eigene Messlatte wird derzeit nicht erreicht                                                                |
| 9, 10 Leistung, U18           | Weiter offen                                                                                                                |

**Es fehlten:** leere Szenen, Ende ohne Bild und Wahl, Sackgassen, Lesbarkeit des Reaktors, später Aufhänger.

## Was gestrichen werden sollte

- **Die fünf Kristallräume** in den Epochen-Dungeons: fünfmal dieselbe Bonusaufgabe ohne das neue Werkzeug.
- **Der Rätselflügel mit Wächteramulett** in Dünengewölbe und Gezeitenschrein. Im Moostempel reicht er einmal.
- **Die zwölf Runensteine** vor den vier Hallen der Linsen: reines Ablaufen.
- **Fragen mit nur einer Antwort.** Als Handlung erzählen oder sagen, was für die zweite Antwort gefehlt hat.
- **Neuer Inhalt für die BEIZ**, bis die Hauptgeschichte steht. Sie ist gut, wie sie ist.

## Vorschläge

Stufe wie in den Issues (1 Spielstopper, 2 Übersicht, 3 runder). Aufwand: S klein, M mittel, L groß.

| Rang   | Vorschlag                                                                                                                                                                                        | Stufe | Aufwand |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- | ------- |
| **1**  | **Figuren ins Bild:** Kroh, Pythera, Stahl, Edda, Sven, Kira und Brick stehen, knien und fallen sichtbar; Brick hält die Tür, während Lio flieht. Nova kniet vor sieben Steinen, Morrhan liegt   | 3     | M       |
| **2**  | **Sackgassen entschärfen:** sichtbarer Knopf „Raum neu starten“ in jedem Rätselraum und ein Hinweis, sobald nichts mehr geht. Boden im Reaktor deutlich heller als der Abgrund                   | 1     | S       |
| **3**  | **Ende zeigen:** nach der Entscheidung direkt nach Lumera, Epilog am Strand mit den Figuren, Rückweg zu Sola entfällt; keine Frage mit einem Knopf                                               | 3     | M       |
| **4**  | **Nacht vorziehen:** nach dem Moostempel und dem Fremden kommt sofort die Leiter. Düne und Gezeiten werden Orte im ergrauten Lumera, zu denen man zurückkehrt. Stufen der ersten Zeiten anpassen | 3     | M–L     |
| **5**  | **Stille in den schweren Szenen:** keine Zielanzeige, kein Banner; Brick spricht in der Steinzeit zuerst leise                                                                                   | 2     | S       |
| **6**  | **Erste Bosse und Stufensprung** neu einstellen, bis der Bot die eigene Vorgabe erfüllt                                                                                                          | 2     | S–M     |
| **7**  | **Morrhan bekommt einen eigenen Kampf:** Staubfächer vom Waldpfad, gestohlene Flammen, erloschener Boden. Schwert und Text widersprechen sich nicht mehr                                         | 3     | M       |
| **8**  | **Streichen** wie oben                                                                                                                                                                           | 2     | S–M     |
| **9**  | **Rätsel von Hand:** Bärenhöhle, Tempelberg und Reaktor neu entwerfen, je ein leichter Raum nach dem Lernraum                                                                                    | 3     | L       |
| **10** | **Je Boss ein neuer Angriff,** der zu seiner Zeit und dem Werkzeug passt; zuerst Krake und Glitch                                                                                                | 3     | L       |
| **11** | **Volthafen als Stadt bei Nacht:** Straße, Laternen, die nacheinander angehen, Musikanten                                                                                                        | 3     | M       |

### Empfohlene Reihenfolge

1. **Block A „Zeigen statt sagen“:** 1, 2, 3, 5
2. **Block B „Schneller Anfang“:** 4, 6, 8
3. **Block C „Kämpfe und Rätsel“:** 7, 9, 10, 11

Block A verändert am meisten für den geringsten Aufwand, weil die Szenen schon geschrieben sind.

## Zu entscheiden

1. Block A so umsetzen?
2. Darf die Nacht schon nach dem Moostempel kommen (Vorschlag 4)? Das ändert den Ablauf von Kapitel 0 am stärksten.
3. Dürfen Kristallräume, Rätselflügel und Runensteine weg (Vorschlag 8)?
