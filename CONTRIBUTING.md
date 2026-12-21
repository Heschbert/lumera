# Mitmachen

## Ablauf mit Issues

| Titel / Label | Wer | Inhalt |
|---|---|---|
| `[Bug] …` | Spieler, meist über *Fehler melden* im Spiel (`?debug`) | Beschreibung, Ort, Version, Spielstand `lumera-save:1:…` |
| `[Änderung] …` (`enhancement`) | Nutzer | Wunsch mit **Stufe** im Text: 1 Spielstopper · 2 Übersicht · 3 gehobener/runder · 4 BEIZ |
| `gameplay` | Spielspaß-Sitzung | Vorschläge zu Spielfluss und Handling, erst nach Freigabe umsetzen |
| `entscheidung` | – | braucht vor der Umsetzung eine Entscheidung des Nutzers |

Reihenfolge: **`[Bug]` vor allem anderen**, dann `[Änderung]` nach Stufe 1 → 4.
Zusammengehörige Issues werden in [`docs/PLAN.md`](docs/PLAN.md) zu einem Block gebündelt; ein Block = eine Version.
Erledigte Issues werden mit Version und Commit geschlossen (z. B. „Erledigt in v1.54.0 (646bead)“).

Einen Spielstand aus einem Bericht nachspielen:

```bash
node tools/play.mjs --save spielstand.txt --do 'wait:500' --lines
```

## Änderungen

1. Von `main` ausgehen (`main` ist die Live-Version auf GitHub Pages).
2. `npm install`, lokal spielen mit `npm start` (http://localhost:8000, mit `?debug` für den Testmodus).
3. Zwischendurch `npm run check` (Lint + Unit-Tests, ~15 s), gezielt prüfen mit `node tools/play.mjs`.
4. Vor dem Push alles: `npm run format`, `npm run check`, `npm run test:browser` – oder in einem Schritt
   `tools/release.sh <version> <nachrichtendatei>` (formatiert, prüft, setzt die Version, committet, pusht, wartet auf CI).
5. Die CI prüft jeden Push und Pull Request: Lint + Unit-Tests und der Rauchtest auf emuliertem iPhone und Android laufen parallel.

## Regeln

- **Eigenes Spiel:** keine Namen, Figuren oder Grafiken aus anderen Spielen.
- **Keine Laufzeit-Abhängigkeiten** und keine externen Anfragen (Datenschutz, CSP).
- **Kein HTML aus Strings:** UI mit `el()` aus `src/ui/dom.js` bauen.
- **Geteilter Zustand nur in `game` / `view`**, nie importierten Variablen zuweisen.
- **Kachel-IDs nicht umnummerieren**, Spielstand-Format nur mit Version, Migration (`core/save.js`) und Test.
- **Zahlen mit Bedeutung** in `src/core/config.js` oder als benannte Konstante, nicht verstreut.
- **Epochen einheitlich:** `src/world/<id>.js` (Karte) und `src/game/<id>.js` (Ablauf) mit der Epochen-Id.
- Neue Inhalte mit `npm test` gegenprüfen: Die Tests stellen sicher, dass alles erreichbar,
  jedes Rätsel lösbar und jede Aufgabe abschließbar bleibt.
- Neue Abläufe bekommen einen Schritt im Rauchtest (`tests/browser/groups/*.mjs`, passende Gruppe, eigenständig).
- Commits und Kommentare auf Deutsch; Code-Bezeichner kurz und englisch.
