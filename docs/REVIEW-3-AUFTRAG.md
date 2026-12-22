# Auftrag: Gameplay-Review 3 (für eine neue Sitzung)

Stand v3.6.0. Seit Review 2 (`GAMEPLAY-REVIEW-2.md`, v2.6.1) ist fast alles daraus umgesetzt: neue Story um Mira, sichtbare
Orte, Segen mit Wirkung, BEIZ mit Einsätzen, sieben neu gebaute Epochen-Dungeons. **Der Nutzer hat davon noch nichts selbst
gespielt.** Dieses Review soll das ganze Spiel neu und kritisch hinterfragen, nicht die alten Punkte abhaken.

## Rahmen

- Regeln aus `CLAUDE.md` gelten (eigenes Spiel, düster, echte Verluste, BEIZ als Kontrast, iPhone quer zuerst).
- Erst prüfen und schreiben (`docs/GAMEPLAY-REVIEW-3.md`), dann mit dem Nutzer entscheiden, dann bauen.
- Urteile auf Beobachtung stützen: spielen (`tools/play.mjs`), Bilder ansehen, messen (`tools/fight.mjs`), Texte lesen.
  Was nur vermutet ist, als Vermutung kennzeichnen.

## Was neu und nie von Hand gespielt ist

| Bereich | Neu | Worauf achten |
| --- | --- | --- |
| Epochen-Dungeons | je ein Zeitwerkzeug und 4 Rätselräume (Tabelle in `ARCHITECTURE.md`) | Versteht man die Regel ohne Text? Zäh oder knifflig? |
| Story | Mira/Nova, Morrhans Auftritte, „Zu spät“, Enden | Trägt der rote Faden, sitzt der Wendepunkt, stimmt das Tempo? |
| Flammensegen | zehn Wahlen mit sichtbarer Wirkung | Gibt es eine klar beste Wahl? Merkt man den Unterschied? |
| BEIZ | Einsätze, Bierdeckel, Vitrine, Eröffnungsabend | Lohnt sich das Wiederkommen? |

## Bekannte Schwächen (ehrlich, vom Erbauer)

1. **Rätselkarten sind errechnet.** Viele der Karten in den fünf Dungeons aus `world/kits.js` hat ein Suchprogramm gefunden. Sie sind
   bewiesen lösbar, wirken aber teils zufällig statt gestaltet. Kandidaten für Handarbeit: Tempelberg 2,3 und 2,1, Reaktor.
2. **Der Sprung vom Lernraum zum ersten Rätsel** ist überall groß (1 Zug, dann 4 bis 6). Ein Raum dazwischen fehlt.
3. **Zwölf Werkzeuge** liegen in einer Leiste. Außerhalb ihres Dungeons werden die Zeitwerkzeuge fast nie gebraucht; keine
   spätere Zeit greift ein früheres wieder auf.
4. **Fünf Bosse** (Bär, Koloss, Krake, Glitch, Umbra) lassen sich weiter mit Bomben oder Pfeilen öffnen; ihre Angriffe sind
   die alten. Nur Automat und Dynamo verlangen das neue Werkzeug.
5. **Genaues Zielen mit dem Joystick:** Magnet, Dampf, Spiegel und Gurt brauchen eine von vier Blickrichtungen. Am echten
   Gerät ungeprüft.
6. **Lumera (Kapitel 0)** ist der erste Eindruck und spielmechanisch der älteste Teil: drei Heiligtümer ohne eigene Regel.
7. **Menge:** Text, Systeme und Nebenaufgaben sind viel. Was könnte weg?
8. **Balance** der neuen Räume und Segen ist nur mit einem Bot gemessen, der keine Ausrüstung trägt.
9. **Leistung** wurde nur gedrosselt im Container gemessen (stark schwankend), nicht auf einem echten älteren Handy.
10. **Vor einer echten Veröffentlichung:** Prüfung auf U18-Inhalte (BEIZ) steht aus.

## Leitfragen

1. Will man nach zehn Minuten weiterspielen? Warum, warum nicht?
2. Was ist der beste Moment im Spiel, und wie lange dauert es bis dahin?
3. Welche drei Dinge würde ein neuer Spieler als Erstes kritisieren?
4. Wo wiederholt sich das Spiel, wo hetzt es, wo steht es?
5. Was sollte gestrichen werden, damit der Rest stärker wirkt?

## Nützlich

- Sofort in jede Lage: `node tools/play.mjs --flags '{…}' --world … --do 'dun:mine tp:22,16 …' --shot name`; `eval:` für alles Übrige.
- Spielwege der Rätsel: `solveKit`, `solveBand`, `solveStrom` in `tests/unit/helpers/`.
- Rauchtest einzelner Gruppen: `npm run test:browser -- Zeitwerkzeuge`.
