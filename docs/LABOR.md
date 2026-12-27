# Lumera-Labor: neue Features und Skills ausprobieren

Übergabe für den Labor-Chat (Wunsch des Nutzers vom 27.12.2026): neue Features ausprobieren, das Spiel weiterentwickeln und dabei
Skills testen, eigene für diese Art von Spiel und allgemein nützliche.

## Erste Antwort im Labor-Chat

Kurz, auf Deutsch, ohne Code-Kenntnisse verständlich: wie das Labor funktioniert, welche Skills wirklich geladen sind (Skill-Liste,
`ListSkills`, `SearchPlugins` prüfen) und wozu sie Lumera nützen, drei bis vier Ideen für den ersten Versuch mit Empfehlung.
Noch nichts ändern, dann auf die Wahl des Nutzers warten.

## Regeln

- Eigener Branch `claude/labor`, vor jedem Versuch `main` dazuholen. Der andere Chat veröffentlicht direkt auf `main`.
- `tools/release.sh` stellt sofort live. Im Labor nur, wenn der Nutzer einen Versuch ausdrücklich ins Spiel übernehmen will.
- Für einen Branch gibt es keine Adresse zum Spielen am iPhone: Bilder schicken oder, wenn der Nutzer es will, ein privates Artifact.
- Neue Texte und größere Szenen zuerst zeigen, nach dem Ja einbauen. Bilder vorher selbst ansehen.
- Ein Versuch nach dem anderen, sparsam mit Token und Wartezeit. Am Ende jedes Versuchs: behalten, ändern oder verwerfen?

## Skills (Stand der Suche: 27.12.2026)

- Eine fertige Skill für Action-Abenteuer oder Pixelgrafik war nicht zu finden, `.claude/skills` gibt es noch nicht.
- Nützlich und vorhanden: `skill-creator` (eigene Skills bauen und prüfen), `simplify`, `code-review`, `run`, `deep-research`.
- Im Plugin-Katalog, vom Nutzer selbst zu installieren: „frontend-design“ (Menüs, Oberfläche), „Design“ (Kritik an Entwürfen, kurze Texte,
  Barrierefreiheit), „Game Trend Skills“ (Ideen sammeln und bewerten; Community-Autor, ungeprüft, eher für Trend-Handyspiele).

Vorschläge für eigene Lumera-Skills, die Regeln und Werkzeuge des Projekts kennen:

1. **Kampf und Verfolgung abstimmen:** simulierte Läufe messen Abstand, Dauer und Rückschläge, dann erst Werte ändern (so entstand v3.38.3).
2. **Raum oder Rätsel entwerfen:** Regel ohne Vorwissen klar, Weg im Unit-Test nachgewiesen.
3. **Szene inszenieren:** Bild, Übergang, Ton und Satz zusammen denken (Beispiel: Winterszene in v3.38.2).
4. **Texte im Ton von Lumera:** andeuten statt feststellen, kurz, düster.
5. **Testspieler:** spielt mit `tools/play.mjs` und berichtet, wo es hakt.

## Versuche

- 27.12.2026 **Testspieler** (Skill `testspieler`, `tools/tester.mjs`): vom Nutzer behalten, spielt Kapitel 0 und 1; 2–7 brauchen noch ihre Szenen.
- 27.12.2026 **Vorführung im Flugzeug**: Start ohne Netz und bei stummem WLAN (`sw.js`, `ui/offline.js`), Lis Zeichen als Felsbilder,
  Symbole in der Menüleiste, BEIZ-Spiele neu. Behalten, live in v3.39.0.
- 27.12.2026 **Letzter Abend an der Hand** (`game/evening.js`): Lesestrecke nach dem Moostempel von gut 3 auf knapp 2 Min. gekürzt, die
  Szene an der Leiter ist spielbar. Der Testspieler kann jetzt Abend, Nacht und Flucht. Behalten, live in v3.40.0.
- 27.12.2026 **Erste Endgegner** (Moosgolem, Schattenbär): länger, klarer angekündigt, faire Lücken, nach Stürzen etwas leichter. Wartet auf
  das Urteil des Nutzers.
