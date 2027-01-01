# Arbeitsplan (Stand 26.12.2026)

Jede Sitzung liest **nur diese Datei** und arbeitet den nächsten offenen Block ab.
Issues: „[Bug] …“ zuerst, dann „[Änderung] …“ nach Stufe (1 Spielstopper, 2 Übersicht, 3 runder, 4 BEIZ).
Label `gameplay`: Vorschläge der Spielspaß-Sitzung; Label `entscheidung`: vorher den Nutzer fragen.

## Sparsam arbeiten (Token)

- Ein Block = ein Code-Bereich = eine Version. Kontext nur einmal laden, dann alle Issues des Blocks.
- Pro Block: `grep`/`sed -n` gezielt, Fix, `node tools/play.mjs` (mit `--save` aus dem Issue), am Ende
  **ein** `tools/release.sh`. Zwischendurch nur `npm run check` (Lint + Unit, wenige Sekunden).
- Issues am Blockende gesammelt schließen (kurze Kommentare mit Version und Commit).
- Screenshots nur bei neuer Grafik, Pixeldichte 1.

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

## Erledigt (Kurzfassung, Einzelheiten in `git log`)

A Spielstopper v1.33 · B Übersicht v1.34 · D BEIZ v1.35 · C Spielgefühl v1.36–1.37 · F Übungshof,
Waffenplatz, Dorf v1.38–1.41 · G Meldungen v1.42 · E Doggo, Menü, Logo v1.43–1.44 · H Dialog/Funde/Minispiele
v1.45–1.47 · I Start, Menüs, Spielwelt v1.48–1.50 · J Meldungen v1.51 · K Endgegner und Doggo-Pflege v1.52.
Hochformat nur Drehhinweis, Meldebildschirm nur per Drehen verlassen v2.5.4 (erledigt).
#95 volles Leben nach jedem Tod, Todesszene (`render/death.js`) v2.5.5 (erledigt).
Doggo-Rauchtest robust (wartet auf Ereignisse, Schleime bleiben bei Lio), Strukturprüfung (erledigt).
Strukturumbau: Zeichnen/DOM aus game/ und entities/ nach render/, ui/, input/, Schichttest erweitert v2.5.6 (erledigt).
Spielstart ~17 → 9 Seiten, Ankünfte Dampf 8 → 5 und Antike 6 → 3, Nachbarräume im Dungeon abgedunkelt statt schwarz,
Statusfeld auf niedrigen Bildschirmen kleiner (DJ-Pult bei 750×342 frei) v2.5.7 (erledigt).
Leistung ältere Smartphones: `play.mjs --cpu N` und Schritt `perf:<ms>`; Lichtebene in Viertelauflösung
(Dungeon bei CPU ÷4: 37 → 55 fps, ÷6: 19 → 37 fps; Lumera und Oberwelt 55–60 fps auf ip, se, pixel, galaxy) v2.5.8 (erledigt).
Block „Nichts verdeckt das Spiel“: #96 Dialogkamera hebt Sprecher über die Box, #97 Nachtszene schwenkt zum
Fremden (Text „am Weg zum Leuchtturm“ statt Klippen), #99 Richtungspfeil weicht den Knöpfen aus, #101 Tipps
kurz und erst nach dem Kampf, #98 Meldefenster mit Art (Fehler/Änderung + Stufe), öffnet die Vorlage vorausgefüllt v2.5.9 (erledigt).
#100 Menü einfacher (Variante B, vom Nutzer gewählt): drei Reiter (Held · Reise · Optionen), vier Ausrüstungsplätze
ohne Rucksack (Besseres wird angelegt, sonst Funken, „Zurücktauschen“), keine Grundwerte, Flammensegen statt
Talentbaum (8 Flammen × 2 Segen, Orakel kehrt einen um), Doggo ohne Ausrüstung, Sonnenbrille als Andenken,
Spielstand v11 mit Umstellung v2.6.0 (erledigt).
Block „Melden und Feinschliff“: Fehler melden wieder mit Text im Link (Vorlagen entfernt, sie leerten die Meldung
am iPhone), Titel aus dem ersten Satz; #102 Fall ohne Anzeigen; #103 Aufgabenbänder durchscheinend, Nebenaufgaben
grün mit Haken, Hauptgeschichte gold mit Stern; #104 Doggo sitzt in der BEIZ am Eingang; #105 Läden bleiben nach dem
Kauf offen, voller Vorrat kostet nichts v2.6.1 (erledigt).

## Block S – Story „Wer ist Mira?“ (ab v2.7, Konzept: `docs/STORY-KONZEPT.md`, vom Nutzer beschlossen)

Reihenfolge: S0 → S1–S4 (gehen zusammen live) → S5. Daneben zuerst die Review-Fehler #112–#114.

- **S0 #106 Orte zeigen, wovon geredet wird:** Küste von Lumera v2.7.0 (erledigt): Meer, Strand, Boot, Klippe mit Leiter,
  Bank/Grab, graue Flecken. Kap Weißwind und Nebelgrotte v2.8.0 (erledigt): Kai, Schiffe,
  Wracks, Nebelwand, Lagune mit Flaggschiff. Rußheim (Fabrikhof, Hochofen, Schlote)
  und Lumen City (Neonnacht, Turm, grauer Straßenzug) v2.9.0 (erledigt). Textabgleich aller Kapitel v3.2.0 (erledigt): Tempelberg
  mit Orakelflamme, Weg zum Kraftwerk, Theos Hütte, Glas über dem Gewächshaus, Ausblick in jeder Zeit.
- **S1 #107, S2 #108, S3 #109, S4 #110** v3.0.0 (erledigt): Miras Preis, Morrhans Auftritte, Atrium, Flammenfalle, Enden, Hinweise.
- **S5 #111** v3.1.0 (erledigt): Seefahrt „Zu spät“: Morrhan löscht die Sturmlaterne, Flucht vom sinkenden Flaggschiff,
  drei Männer zu retten, Tafel der Vermissten, Mastspitzen im Nebel. Damit ist die Story um Mira vollständig.
- Review 2 (`docs/GAMEPLAY-REVIEW-2.md`): #112 Zielansage, #113 Ersatz je Platz, #114 Andenken-Regal v2.8.1 (erledigt);
  #115 Hadras Schliff, #116 Zahlen und Leuchtfeuer, #117/#118 Flammensegen, #119 Einsätze und Vitrine, #120 Quiz
  v3.2.0 (erledigt). Vorschläge 8 und 9 als Probe in Volthafen (Volt-Magnet, Strom umlenken, Stahltor) v3.3.0 (erledigt); und
  in Rußheim (Dampfstoß, Förderbänder, Kesselhaus) v3.4.0 (erledigt), alle übrigen Zeiten v3.5.0 (erledigt): Glutfackel,
  Bronzespiegel, Sturmhorn, Hologramm, Schwebegurt. Vorschläge 12 (Hallen der Linsen wachsen mit Lio, Ysolde nennt den
  Zeitpunkt), 15 (Sprüche nach dem Kapitelende, `AFTER` in `game/ambient.js`) und 17 (Eröffnungsabend) v3.6.0 (erledigt).
  Damit ist Review 2 abgearbeitet.

## Review 3 (`docs/GAMEPLAY-REVIEW-3.md`)

- **Block A „Zeigen statt sagen“ v3.7.0 (erledigt):** Vorschläge 1, 2, 3, 5; dazu vom Nutzer: Segen unterbrechen das Spiel nie mehr,
  gewählt wird im Menü.
- **Block B „Schneller Anfang“ v3.8.0 (erledigt):** 4 (Nacht nach dem Moostempel, Düne und Gezeiten im ergrauten Lumera),
  6 (Gebietsstufen und Bosse neu), 8 (fünf Kristallrätsel, zwei Rätselflügel, zwölf Runensteine gestrichen).
- **Block C „Kämpfe und Rätsel“** (vom Nutzer beauftragt), in drei Versionen:
  - v3.9.0 (erledigt): 7 (Morrhans eigener Kampf) und 10 (je Epochen-Boss ein eigener Angriff).
  - v3.10.0 (erledigt): 9 (neun Rätselräume von Hand) und 11 (Volthafen bei Nacht). Damit ist Review 3 abgearbeitet.

## Rückmeldungen des Nutzers (ab v3.10)

- Vorspann „nicht würdig“ → v3.11.0 (erledigt): Vorspann in der Spielwelt mit nahtlosem Übergang statt zweier Texttafeln.
- Töne „sehr nervig“ → v3.12.0 (erledigt): alle Klänge und Stücke neu, dumpf und ruhig, mit Pausen (`audio/songs.js`). Nur gemessen, nicht
  angehört: das Urteil des Nutzers steht aus.
- #121 Fledermäuse hängen in Büschen fest → v3.12.0 (erledigt): Fliegende Gegner überfliegen Büsche, Bäume und Steine (`FLY_OVER`).
- Bossmusik spannender, Kampfeffekte prägnanter, Musik je Szene, weniger Hektik → v3.13.0 (erledigt): drei Bossstücke mit dichterer
  Fassung unter halbem Leben, eigene Stücke für Boot, Schnee, Zuhause, Bedrohung, Trauer und Flucht; Szenen mit Atempausen, Wegen statt
  Sprüngen und langsamen Blenden (`game/beat.js`). Klang nur gemessen, nicht angehört.
- #122 Meer bis zum linken Rand, #123 nach dem Kapitel direkt in die nächste Epoche, #124 Ziel wird blass, #125 Kamera und Szenen,
  #126 Sprechblasen → v3.14.0 (erledigt): `game/camera.js`, `world/path.js`, `game/chatter.js`; Ankunft und Arena in Aurelia neu.
- #127 vielfältigere Gespräche → v3.15.0 (erledigt): rund 130 neue Themen für 45 Figuren, viele mit Antworten (`game/gossip*.js`).
- #128 Rätsel fordernder und mit Kick → v3.16.0 (erledigt): zehn neue Raumkarten (Tempelberg, Nebelgrotte, Fernsehturm, Reaktor),
  Meisterstern für kurze Lösungen, Teilziele, erwachende Gegner, Lösungsmoment. Bärenhöhle: nur erwachende Gegner, keine Sterne.
- #129 Aufgaben vor den Toren langweilig (Kisten, Karten, Listen) → v3.17.0 (erledigt): 13 Denkrätsel ohne Kampf an Fundorten und bei
  Kleon, Hanna, Ida und Robbi, mit Tipps und Belohnung. Offen: Moderne behält das Code-Terminal, Theos Hinweise bleiben Gespräche.
- #132 Gespräch mit Emil führte zum anderen Automaten, #131/#133 Melden-Fenster (Fehler rot, Verbesserung orange, keine Stufen),
  #134 Version im Intro, Antippen auch hochkant → v3.17.1 (erledigt). Alle Figuren aller Welten auf denselben Fehler geprüft (Ula verschwand mitten im Satz).
- #135 Pausenmenü neu → v3.18.0 (erledigt): Karte zuerst, sechs Seiten ohne Unterseiten, links antippen, rechts Beschreibung, eine Schrift.
- #130 Aufträge vor Fundorten → v3.18.0 (erledigt): Feuerstein, Kartenteile und die Liste gehen erst nach dem Auftrag; Theo erst, wenn Edda
  von ihm erzählt; Mondlandung erst nach Juri; Kinder erst nach Pim. Jede Nebenaufgabe nennt „von wem“ und „warum“. „Die Flammensegen“ gestrichen.
- #136 Geschichte und Lösbarkeit → v3.19.0 (erledigt): `tools/story.mjs` spielt die Hauptgeschichte von Anfang bis Abspann, je einmal mit den ersten
  und den letzten Antworten; kein Stopper. Behoben: Pfeil nach Kapitel 3 zeigte auf eine leere Stelle, Lok-Pfeil auf den Wachmann.
- #137 mehr Platz, weniger Gerede → v3.19.0 (erledigt): alle sieben Zeiten rund 1,7- bis 2-mal so groß, eigener Schnitt, Truhen, Strudel und Eingänge
  nie an derselben Stelle (Test); Nebenfiguren antworten mit einer Sprechblase. Lumera selbst blieb unverändert.
- Arena in Aurelia → v3.20.0 (erledigt): Amphitheater mit Rängen, Publikum, Loge, Bogenfassade und Fallgitter (`world/arena.js`,
  `render/arena.js`). Behoben: Die Siegesszene spielte seit v3.19.0 an der falschen Stelle.
- Umspannwerk → v3.21.0 (erledigt): Schalthaus mit Uhr, Stahlmasten mit Lichtbogen, Hof mit Erdungsring, Tor unter Strom
  (`world/substation.js`, `render/substation.js`). Der dunkle Lio und Ida stehen jetzt sichtbar im Bild.

## Erledigt: Orte, die groß angekündigt werden und mager aussahen (Bestandsaufnahme 26.12.2026)

Regel vom Nutzer: Was im Gespräch groß klingt, muss auch groß aussehen.
Erledigt v3.22.0: Stadtmuseum als begehbare Halle mit Führung; Aurelia mit Heiligtum, Tempelarchiv, Bronzetor und sichtbarem Volk.
Erledigt v3.23.0: Eddas Eröffnungsfeier (dunkle Stadt, Festbühne, Gäste, Lichtwelle), Armenviertel, Armenfriedhof mit vierzig Kreuzen.
Erledigt v3.24.0: Mondstation (Atrium mit Erde aus Licht, begehbare Kommandobrücke, Startanlage), Schiffsfriedhof mit Steg.

## Kritik v3.24.0 (26.12.2026, Note 6,5): Plan in vier Schritten

Leitgedanke: kein neuer Inhalt, bis das Vorhandene wirkt. Nach jedem Schritt spielt der Nutzer und entscheidet.
Nicht anfassen: Miras Geschichte, Preis des Rettens, Fackel- und Spiegelrätsel, Arena, Menü.

1. **Schnelle Korrekturen – ERLEDIGT in v3.25.0:** Hütten der Steinzeit und Gezeitenschrein (doppelte Bauwerksnamen,
   Test in `epochs.test.js`), Nacht der Leere ohne Dorf und Hühner, Zuruf unten im Bild, Meldungen nacheinander,
   Hinweis auf wartende Segen beim Fallen, Übungshof mit vier Stationen, Endgegner treffen mit rund 10 % des Lebens.
2. **Zeigen, was der Text sagt – ERLEDIGT in v3.26.0:** Kulissen in allen sieben Bossräumen, die auf die Geschichte
   reagieren (`render/lairs.js`), Moosforst mit Farbwelle und grauem Fleck, großes Urfeuer mit jubelndem Stamm.
3. **Musterkapitel Seefahrt – ERLEDIGT in v3.27, Urteil des Nutzers (27.12.2026): „gefällt mir sehr gut“, so für alle Welten,
   „aber qualitativ und optisch geht das besser, mit mehr Spannung und Rätseln“.**
   Überfahrt am Ruder der „Morgenstern“ (Nebel, Klippen, Geisterschiffe, Schiffbrüchige), Duell mit Varga vor der
   Entscheidung, Floß im Schiffsfriedhof statt des Tauwerk-Rätsels, Nebelgänger, Flutkammer in der Nebelgrotte. Texte des
   Kapitels gekürzt. Anteil von Dialog und Szenen, mit demselben Testspieler gemessen: 68 % → 55 % (mit Flutkammer 51 %;
   übrige Dungeonräume und Denkrätsel zählt die Messung nicht mit). v3.27.1: auf See nur Steuer und Horn, Kombo reißt nicht mehr ab. Technik: `docs/ARCHITECTURE.md`, „Seefahrt als Spielszenen“.
4. **Übertragen – ERLEDIGT in v3.29 bis v3.35, ein Kapitel je Version. Urteil des Nutzers steht aus.** Maßstab über der Seefahrt:
   - **Spannung:** jede Spielszene hat eine Bedrohung, die man kommen sieht und hört, einen Wendepunkt und einen möglichen Verlust.
   - **Rätsel:** je Kapitel mindestens zwei neue in der Welt oder im großen Raum, mit dem Zeitwerkzeug, ohne Sackgasse, Regel sichtbar.
   - **Bild:** eigene Kulisse mit Vorder- und Hintergrund, Licht und Wetter, Bewegung in der Umgebung; kein leerer Boden.
   - Je Kapitel: große Spielszene, Rätsel in der Welt, Gegner mit eigener Regel, großer Raum, der sich verändert, Texte kürzen,
     Textmenge messen (`story.mjs --audit` zählt die Zeichen), `--audit` ohne Fund, iPhone, Pixel 7 und Galaxy S9+.

   | Kapitel        | Spielszene                                                                            | Rätsel in der Welt                            | Gegner                                                 | Raum, der sich verändert                                    | Stand                    |
   | -------------- | ------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------- | ------------------------ |
   | 1 Steinzeit    | Nachts mit dem Urfeuer durch den Schneesturm: Fackel am Leben halten, Augen im Dunkel | Feuerkette: Schalen in Windschatten entzünden | Rudel, das nur das Licht fürchtet                      | Eishöhle, die unter dem Feuer schmilzt und neue Wege öffnet | v3.29                    |
   | 2 Antike       | Flucht durch die Katakomben unter der Arena                                           | Sonnenspiegel auf der Agora                   | Schildträger, nur von hinten oder geblendet zu treffen | Tempelsaal, dessen Wände sich mit dem Sonnenstand drehen    | v3.30                    |
   | 3 Seefahrt     | Überfahrt, Duell                                                                      | Floß                                          | Nebelgänger                                            | Flutkammer                                                  | v3.27, Feinschliff v3.35 |
   | 4 Industrie    | Fahrt auf der Lore durch den brennenden Stollen                                       | Druckrohre in der Stadt                       | Kesselwächter, der Dampf braucht                       | Presswerk, das den Raum umbaut                              | v3.31                    |
   | 5 Elektrizität | Über die Dächer, während die Stadt stückweise dunkel wird                             | Schaltkreis im Armenviertel                   | Schatten, der nur im Dunkeln da ist                    | Generatorhalle mit wandernden Lichtinseln                   | v3.32                    |
   | 6 Moderne      | Verfolgung durch Drohnen in der U-Bahn                                                | Kameras mit dem Hologramm täuschen            | Kopie, die Lios Schritte nachmacht                     | Sendesaal, der sich in Bildstörungen verschiebt             | v3.33                    |
   | 7 Zukunft      | Außenbordgang ohne Schwerkraft                                                        | Energiezellen in der Schwebe                  | Splitter, der von Licht angezogen wird                 | Reaktor, dessen Schwerkraft kippt                           | v3.34                    |

## Mittelalter aufwerten – ERLEDIGT in v3.36.0, Urteil des Nutzers steht aus

Der Anfang war der älteste Teil. Vorgaben: nicht länger, kein „drei Leute retten“, ruhig und nachvollziehbar.

- Waldpfad als Spielszene: Ein Reh führt, der Wald verliert die Farbe, Graulinge kommen nur näher, solange Lio wegsieht. Das Reh kann verloren gehen.
- Moostempel: acht statt elf Räume, 10 statt 23 Gegner, Herzkammer mit Farben zum Tragen, Grauling als Gegner.
- Nacht der Leere: Lio flieht mit Mira an der Hand durchs Dorf, sie vergisst im Laufen. Das Ende bleibt gleich.

## Bronzekoloss gefährlicher – ERLEDIGT in v3.38.3

- Verfolgung in den Katakomben: Er bleibt sechs bis sieben Felder hinter Lio (vorher im Schnitt dreizehn). Ohne Spiegel holt er ihn an
  der Winde ein, mit dem letzten Lichtschacht reicht die Zeit. Tempo je Schwierigkeit. Talia sagt, wie der Spiegel hilft.

## #143 Vorspann – ERLEDIGT in v3.38.2

- Alle Sätze neu, gleiche Länge (vom Nutzer freigegeben). Winterszene neu: Blitz wird zu Schnee, dasselbe Boot eingeschneit,
  Mira erscheint im unberührten Schnee (`SNOW_GIRL`), Flocken steigen über ihr auf, Spuren nur hinter Aldren und Lio.

## Dächer fairer – ERLEDIGT in v3.38.1

- Die Dunkelheit steht still, bis die erste Gondel geholt ist (vorher Rückschlag nach etwa 9 Sekunden beim Suchen des Hakens).

## #142 Drehen und Intro, #141 Wächtertore – ERLEDIGT in v3.38.0

- #142: Intro prüft Breite und Höhe (vorher nur Breite: „zwei Hälften“), Meldefenster passt quer, hoch und über der Tastatur. Intro dezent
  feiner: geschwungene Flammen, Ring, Licht über dem Namen, die acht ziehen beim Start in die große.
- #141: Vor jedem Endgegner dasselbe Wächtertor mit Mulde fürs Wächteramulett (`render/bossgate.js`); vier Haupträume bringen je ein Viertel.
  Dünengewölbe: Amulett statt Schlüssel. Ausnahme: das Schattensiegel im Aschenturm.

## Waldpfad runder, Sprungliste im Testmodus – ERLEDIGT in v3.37.0

Nutzer: Kampf- und Bewegungsübung am Anfang ist richtig, muss aber flüssiger und schöner sein. Außerdem gezielt zu Aufgaben springen.

- Waldpfad als eine durchgehende Bewegung: folgen, rollen, zuschlagen, umdrehen, beides zugleich, Lichtung. Keine Dialogfenster unterwegs.
- v3.37.1: Der Weg führt von rechts unten nach links oben, so wie man draußen zum Tempel läuft (Hinweis des Nutzers).
- v3.37.2: Herzkammer erklärt sich selbst (Nutzer: „Ich verstehe es nicht“): Zeile unten sagt, was Lio trägt und was als Nächstes fehlt; A ohne Wirkung nennt den Grund.
- Neues Bild: geschwungener Weg, Baumreihen, Lichtstrahlen, neues Reh, neue Graulinge; ein zersprungener Grauling gibt die Farbe zurück.
- Testmodus: vor jede Aufgabe springen, in jeden Dungeonraum springen, zurück zum eigenen Spielstand.

## Korrekturen aus dem Review v3.35.1 – ERLEDIGT in v3.35.2 und v3.35.3

- v3.35.2: Halt nach einem Rückschlag nie in der Mauer (Käfige der Katakomben), Schnee und Böen über der Dunkelheit.
- v3.35.3: „Zu weit weg“ verbraucht den Lichtschacht nicht mehr; U-Bahn: Text passt zur Zahl der neuen Gesichter.

## Denkrätsel verständlicher und Text gleich Bild – ERLEDIGT in v3.28.0

- Alle zwölf Denkrätsel: „So geht’s“ (erklärt beim ersten Mal von selbst), „Von vorn“, auf „Entspannt“ Tipps sofort (`diff().tip`).
  Kompassschloss und Speicherringe zeigen, welcher Ring welchen mitzieht. Steinkreis: gedrückt halten zeigt, was mitkippt.
- #138–#140: Leuchtfeuer sichtbar, alle vier in der Nacht im Bild, Ula neben Lio. Gefährten, die sprechen, treten neben Lio
  (`game/guests.js`). Prüfung für die Zukunft: `node tools/story.mjs --audit [--from stand] [--to kapitel]`.

## Block L – Qualität und Wartbarkeit (ab v1.53, kein neuer Inhalt, Verhalten bleibt gleich)

Bestandsaufnahme (v1.52.1): 120 Module / 36 500 Zeilen in `src/`; Unit-Tests 65 s, davon 64 s ein
Schieberätsel-Löser (5 Räume); Browser-Rauchtest 3 min 40 s, 42 Schritte nacheinander in einer Seite,
ohne Touch-Emulation; ~40 überflüssige Exporte, 8 tote Funktionen; Epochen-Dateien uneinheitlich benannt
(`world/antike.js` ↔ `game/antiquity.js`, `world/elec.js` ↔ `game/twenties.js` …); Wurzel voll
(Icons, Schriften, ARCHITECTURE.md, .prettierrc); ARCHITECTURE.md mit Versions-Anhängen statt Themen.

**L1 Struktur – ERLEDIGT in v1.53.0**

- ERLEDIGT: Epochen einheitlich nach Id: `world/<id>.js` und `game/<id>.js` für stone, anti, sea, steam, elec, city, space.
- ERLEDIGT: Wurzel: `icon-*.png` und `fonts/` nach `assets/`, `ARCHITECTURE.md` nach `docs/`, Prettier-Einstellung in
  `package.json`; Pfade in index.html, manifest, sw.js, CSS, Tools anpassen. Bleiben in der Wurzel (technisch nötig):
  index.html, sw.js (Geltungsbereich), manifest, .nojekyll, eslint.config.js.
- ERLEDIGT: 7 tote Funktionen/Konstanten entfernt, 67 unnötige `export` gestrichen; `diaryPage` aus der
  Steinzeit-Datei nach `game/diary.js`.

**L2 Tests und L3 Ablauf – ERLEDIGT in v1.54.0** (zusammen, weil Rauchtest, CI und release.sh ineinandergreifen)

- Unit-Tests 65 s → 11 s: Schieberätsel-Löser mit toten Feldern und kompakten Schlüsseln; der bisher „von Hand
  geprüfte“ 4-Block-Raum (ruin 0,1) wird jetzt auch gelöst, in eigener Datei parallel (`puzzles-big.test.js`).
- Neue Tests: `combat.test.js` (Treffer, Schonzeit, Rolle, Gift, Bosswerte, zweite Phase, Sieg),
  `quests.test.js` (Ids, Zielorte gültig, jede Aufgabe abschließbar, Epochen-Kette), Migration v8→v9,
  Fackel- und Kristallrätsel erreichbar. Spielstand- und Aufgabentests aus `progress.test.js` in ihre Themendateien.
  `tests/unit/helpers/dom-stub.js` macht DOM-Module (Kampf, Räume) in Node testbar.
- Rauchtest 222 s → ~90 s: vier unabhängige Gruppen parallel, je ein emuliertes iPhone 13 (quer, Touch,
  Web-App 844×390), Tippen statt Klicken, neuer Schritt Joystick per Touch; gemeinsame `drain`/`talk`-Hilfen
  statt neun Kopien; Gruppenauswahl `npm run test:browser -- Kapitel`.
- `tools/lib/browser.mjs`: Server und iPhone-Kontext für Rauchtest und `play.mjs` (vorher doppelt).
- CI: zwei parallele Jobs (Lint+Unit, Browser), Chromium-Cache, alte Läufe werden abgebrochen.
- `release.sh`: bricht ab, wenn nicht auf `main` oder hinter `origin/main`; erkennt fehlgeschlagenen Push
  (vorher meldete es Erfolg). `npm run check` für zwischendurch. CLAUDE.md als Checkliste.
- (erledigt in v2.5.7) DJ-Pult der BEIZ lag in Safari mit Leisten (750×342) unter der Lebensanzeige.

**L4 Doku – ERLEDIGT in v1.55.0**

- README: Spielerteil aktualisiert (Doggo statt sieben Begleiter, „Fehler melden“), Entwicklerteil mit Befehlen
  und Ordnertabelle. CONTRIBUTING: Ablauf mit Issues, Labels und Stufen; Issue-Vorlagen für Bug und Änderung.
- `docs/ARCHITECTURE.md`: Versions-Anhänge (v1.42–v1.52) in Themenabschnitte (Kampf und Bosse, Doggo,
  Rückmeldungen, Dialog, Start und Menüs, Tests und Werkzeuge); langer Fortschrittsabschnitt in drei geteilt.
- Netlify: Der Nutzer hat entschieden, dass das Projekt „lumera-leuchtfeuer“ wegkommt (er löscht es selbst);
  `netlify.toml` und der `.netlify/`-Eintrag in `.gitignore` sind in v1.58.1 entfernt. Live nur noch GitHub Pages.

**L5 Android – ERLEDIGT in v1.56.0** (Vorgabe des Nutzers: alle gängigen Smartphones)

- `tools/lib/browser.mjs`: Geräte ip, se, pixel (Pixel 7), galaxy (Galaxy S9+), `phonePage`; `play.mjs --dev pixel|galaxy`.
- Rauchtest: Gruppe „Grundlagen“ zusätzlich auf Pixel 7 (Web-App 915×412), Laufzeit unverändert ~90 s.
- Entscheidung: nicht alle Gruppen doppelt (Laufzeit); Android-Abweichungen zeigen sich in Start, Steuerung,
  Menü, Werkzeugen und Dungeons. Galaxy S9+ (658×320, kleinster Bildschirm) per `play.mjs` prüfbar.

**L6 Rauchtest aufgeteilt – ERLEDIGT in v1.57.0**

- `tests/browser/smoke.mjs` (1 440 Zeilen) ist nur noch der Läufer (126 Zeilen); Schritte in `tests/browser/groups/`
  basics, chapters-early, chapters-late, systems. Weniger Konflikte, wenn zwei Sitzungen Schritte ergänzen.

**L7 Schichtgrenzen – ERLEDIGT in v1.58.0**

- Bestand: `world/` sauber; `core/save.js` nutzt vier DOM-freie Prüffunktionen aus `game/` (gewollt);
  `entities/` ↔ `game/` eng verflochten (Kampf → Beute, Erfahrung, Bossende).
- Entscheidung: nichts umbauen (Kampfcode gehört gerade der Gameplay-Sitzung), sondern den Ist-Zustand als Regel
  festhalten: `tests/unit/layers.test.js`, Abschnitt „Schichten“ in der Architektur angepasst.

**Danach:** Block L abgeschlossen. Nächste Sitzungen: `[Bug]`-Issues, dann `gameplay`-Vorschläge nach Freigabe.

## Block M – Gameplay (Meilenstein 2.0.0, Grundlage `docs/GAMEPLAY-REVIEW.md`)

Reihenfolge: #82 → #83 → #87/#94 → #88/#81 → #90; kleinere (#84, #85, #86, #89, #91, #92, #93) dazwischen.
#94: Variante 1 (spielbare Begegnung mit Morrhan nach dem Moostempel). 2.0.0 erst, wenn der Meilenstein fertig ist.
Prüfen je Block auf iPhone (`--dev ip`) und Android (`--dev pixel`).

| Issue                   | Stand                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------ |
| #82 Kampfbalance        | ERLEDIGT in v1.57.0: Standfestigkeit, Boss-Herzen nur „Entspannt“, Bot `tools/fight.mjs`               |
| #83 Boss-Schwachstellen | ERLEDIGT in v1.58.0: Panzer, Werkzeug öffnet, Munitionsnachschub, Hinweis                              |
| #94 Prolog-Haken        | ERLEDIGT in v1.59.0: spielbare Begegnung mit Morrhan am Waldpfad (`game/stranger.js`)                  |
| #87 Entscheidungen      | ERLEDIGT in v1.60.0: sieben Wegkreuzungen mit Folgen über Epochen (`game/crossroads.js`)               |
| #88 Dungeon-Grundrisse  | ERLEDIGT in v1.61.0: eigene Grundrisse der Epochen-Dungeons, Abkürzungen, ruhige Räume, Spielstand v10 |
| #81 Szenen spielbar     | ERLEDIGT in v1.62.0: Nacht der Leere (Staub, Gang zu Aldren) und Bricks Opfer (Wahl, Flucht)           |
| #90 Epochen-Optik       | ERLEDIGT in v1.63.0: Rasen, Halme, Bäume und Randfelsen je Epoche (`render/epochlook.js`)              |
| #84 Dialog-Diät         | ERLEDIGT in v2.0.0: alle Textwände gekürzt, Ankünfte kurz, Test gegen neue Textwände                   |

**Meilenstein 2.0.0 erreicht** (v2.0.0).
| #85 Sprechblasen, #86 Zeitdruck | ERLEDIGT in v2.1.0: Umgebungssprüche als Blasen, Zeitbalken bei drei Wahlen, Optionen kompakt |

| #92 Doggo-Spürhund | ERLEDIGT in v2.2.0: 26 vergrabene Schätze, Doggo wittert und gräbt (`game/dig.js`) |

| #91 Erkundung | ERLEDIGT in v2.3.0: je Epoche eine Höhle mit eigenem Rätsel und Preis, Sammelstand erweitert |

| #93 Talente | ERLEDIGT in v2.4.0: Sog, Durchschlag, Kettenlicht; Talentseite auf dem SE lesbar |

| #89 Werkzeug-Rätsel | ERLEDIGT in v2.5.0: Zeitkristalle in fünf Epochen-Dungeons (nur mit Bogen/Wendeflügel lösbar) |

Alle Issues aus dem Gameplay-Review sind erledigt.

## Struktur steht

Seit v1.53.0 (21.12.2026) stehen Ordner und Dateinamen; weitere Umbauten (L2–L4) verschieben keine Spieldateien.

- Epochen: `src/world/<id>.js` (Karte) und `src/game/<id>.js` (Ablauf, Gespräche) mit
  id = stone, anti, sea, steam, elec, city, space; Lumera: `world/overworld.js` + `world/regions.js`,
  Ablauf `game/prologue.js` (Kapitel 0/1) und `game/story.js` (Kapitel 2).
- Tagebuchseiten: `game/diary.js`; Texte und Entscheidungen: `game/choices.js`.
- Statische Dateien: `assets/` (Icons, Schriften), `styles/`, Doku in `docs/` (auch `docs/ARCHITECTURE.md`).

## Block v3.39.0 (27.12.2026): Vorführung im Flugzeug

ERLEDIGT: Start ohne Netz und bei stummem WLAN mit Anzeige auf dem Startbildschirm, Lis Felsbilder, Symbole im Menü, BEIZ-Spiele auf
gemeinsamer Clubbühne. Offen aus dem Testspieler: lange Lesestrecke nach dem Moostempel, kurze Bosskämpfe in Kapitel 0 und 1,
Testspieler für Kapitel 2–7.

## Block Letzter Abend (27.12.2026): weniger Lesen nach dem Moostempel – ERLEDIGT in v3.40.0

- Der Abend an der Leiter ist spielbar: mit Mira an der Hand zu Leiter, Muscheln und Meer (`game/evening.js`).
- Begegnung am Waldpfad, Nacht, Flucht und Aldrens Abschied gekürzt; alle sechs Erinnerungen bleiben.

## Block Arena-Ausgang und Schwierigkeit (27.12.2026) – ERLEDIGT in v3.40.1

- #144: Aldren auf dem Übungsplatz ist aus jeder Richtung ansprechbar (Strohpuppen sperren Gespräche nicht mehr).
- #145: Schwierigkeit wird vor einem neuen Spiel gewählt, gehört zum Spielstand (`S.diff`) und steht auf der Titelseite.

## Block Erste Endgegner (27.12.2026): länger und fairer – ERLEDIGT in v3.41.0

- Moosgolem: neuer Angriff (Boden wird grau), sichtbare Bahn, doppelter Sturmlauf ab halbem Leben, lange Lücke an der Wand.
- Schattenbär: gut doppeltes Leben, löscht zur zweiten Hälfte das Licht, „Der Bär brüllt!“ statt Mammut.
- Testspieler Normal: Golem 11–18 → 22–50 s, Bär 11 → 26–36 s. „Heldenhaft“: vorher 3 von 4 Läufen am Golem festgehangen, jetzt keiner.
- Danach: Lesen nach dem Urfeuer kürzen, Generalprobe Kapitel 0 und 1.

## Block Räume mit Charakter (27.12.2026): #146, #147, Bomben – ERLEDIGT in v3.42.0

- #147: Kleine Dinge in allen Dungeon-Räumen, eigene Kulissen für die acht Endgegner in Lumera, offene Durchgänge gut sichtbar.
- #146: Nur noch die Version steht auf dem Startbildschirm, grün (läuft ohne Netz) oder rot.
- Moostempel: Bomben jetzt beim großen Schlüssel (vorher leicht zu übersehen); der Panzer-Tipp nennt nur Werkzeug, das Lio hat.
- iPhone mit Kerbe: In Hallen rückt das Bild am Rand weiter (`hallMid` in `game/camera.js`), Türen liegen nicht mehr unter Kerbe oder Knöpfen.
  Emuliertes iPhone als Web-App hat jetzt Kerbenränder (`tools/lib/browser.mjs`).

## Block Urfeuer und Generalprobe (27.12.2026) – ERLEDIGT in v3.42.1

- Lesen nach dem Urfeuer: zehn Seiten → sechs (`fireTalk`, `sabotage` in `game/stone.js`).
- Generalprobe Kapitel 0 (iPhone, Pixel 7) und 1 (iPhone, Galaxy S9+) als neuer Spieler ohne Sturz und ohne Hänger; Start, Dungeons und
  Spielstand ohne Netz geprüft.

## Block Aufgaben-Band (27.12.2026) – ERLEDIGT in v3.42.2

- #148 Die Meldung „Neue Nebenaufgabe“ blieb in Gesprächen und Spielen stehen, weil ihre Uhr nur beim Laufen lief → `cardTick`.
- #149 Brick bleibt Brick (Entscheidung des Nutzers); nur an der Tür der BEIZ 18 neue Sprüche mit schwäbischem Einschlag.

## Block Review v3.42.2 (27.12.2026, Note 7 von 10): kleine Punkte vor dem Flug – ERLEDIGT in v3.43.0

- Gesprochenes, Antworten, Tipps und Zurufe in Nunito statt Pixelschrift (B, G und 8 waren kaum zu unterscheiden). Namen von Orten,
  Knöpfe und Überschriften bleiben in der Pixelschrift.
- Funken und „Ohne Tipp gelöst“ nur noch als kurze Einblendung, „Für das Urfeuer: 1/3“ steht auf der Fundseite.
- Erster Tipp in den drei Denkrätseln der Steinzeit nach 15 s (`tipAt`), Herzkammer ohne Zeile über dem Wächtertor.
- Nicht übernommen: „Läuft auch ohne Netz“ ausschreiben (widerspricht #146).
- Nach dem Flug: ein Denkrätsel in Kapitel 1 durch eine Gefahr ersetzen, neue Begriffe im
  Moostempel strecken, leere Räume der Bärenhöhle füllen, Kollegen fragen, wo sie aufgehört haben.

## Block Katzenrevier (28.12.2026, Flug um zwei Tage verschoben) – ERLEDIGT in v3.44.0

- Der Zunder in Kapitel 1 liegt unter einer schlafenden Säbelzahnkatze (Anschleichen, Flucht oder Kampf) statt hinter dem Waage-Rätsel, das entfällt.

## Block Bärenhöhle (28.12.2026) – ERLEDIGT in v3.45.0

- Acht leere Räume haben Erde, Fels und ein eigenes Bild: Krohs Spur, Jagdbilder, seine Kerben, das Lager seines Sohnes, der Mann in Schwarz.

## Block Moostempel entzerrt (28.12.2026) – ERLEDIGT in v3.46.0

- Schlüssel, Lebenskristall, Lebenskraut, Gluterz und Lichtsplitter blenden nur noch ihre Wirkung ein; andere Funde sind eine Seite statt zwei.
- Kein Lichtsplitter mehr im Moostempel (dafür 50 Funken): Er kommt erst in der Steinzeit.

## Block Leere Arena (28.12.2026) – ERLEDIGT in v3.47.0

- Die Nacht mit Morrhan ist spielbar (`game/lied.js`): Drei zerfallen im Sand, jede Rettung kostet Miras Lied einen Ton. Theas Rede gekürzt.

## Block Schalen vor der Bärenhöhle (28.12.2026) – ERLEDIGT in v3.47.1

- Der Nutzer hing an der letzten Schale: Ein Stein ist weg (32 statt 53 Schritte), die Fackel brennt 14 statt 11 Felder weit.

## Block Klartext (29.12.2026): Geschichte verständlich – ERLEDIGT (Kapitel 0 bis 2 in v3.48.0, 3 bis 7 in v3.49.0)

- Rückmeldung der Testspieler: Geschichte und Gespräche unverständlich. Alle Texte der Hauptgeschichte in Kapitel 0 bis 2 neu, Regeln in `docs/bibel/README.md`.
- „Worum es geht“ und „Feuer n von 7“ im Menü, Ziel beim Weiterspielen, Mira nach jedem Feuer.
- Kapitel 3 bis 7 nach denselben Regeln: Ankunft, Gespräche, Entscheidungen mit Folge, Aufgaben, Museum, Finale und alle drei Enden. „Zeitstrudel“ heißt im Spiel jetzt „Wirbel“.
