# Mitmachen

1. Branch von `main` anlegen (`main` ist die Live-Version auf GitHub Pages).
2. `npm install`, dann lokal mit `npm start` spielen (http://localhost:8000).
3. Vor dem Commit:

   ```bash
   npm run format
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

4. Pull Request öffnen – die gleichen Prüfungen laufen dort automatisch.

## Regeln

- **Keine Laufzeit-Abhängigkeiten** und keine externen Anfragen (Datenschutz, CSP).
- **Kein HTML aus Strings:** UI mit `el()` aus `src/ui/dom.js` bauen.
- **Geteilter Zustand nur in `game` / `view`**, nie importierten Variablen zuweisen.
- **Kachel-IDs nicht umnummerieren**, Spielstand-Format nur mit Version + Migration ändern.
- **Zahlen mit Bedeutung** in `src/core/config.js` oder als benannte Konstante, nicht verstreut.
- Neue Inhalte (Räume, Wege) mit `npm test` gegenprüfen: Die Tests stellen sicher,
  dass alles erreichbar und jeder Dungeon lösbar bleibt.
- Commits und Kommentare dürfen deutsch sein; Code-Bezeichner bleiben kurz und englisch.
