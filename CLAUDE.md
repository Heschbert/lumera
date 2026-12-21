# Lumera – Arbeitsanleitung für Claude

Browserspiel „Lumera – Die acht Flammen“: statische ES-Module, Canvas 2D, kein Build, strenge CSP.
Live: https://heschbert.github.io/lumera/ (Debug: `?debug`). Antworten an den Nutzer immer auf Deutsch.

## Regeln
- Eigenes Spiel: keine Namen, Figuren oder Grafiken aus Zelda, Pokémon oder anderen Spielen.
- Ton düster, echte Verluste.
- Ausnahme BEIZ (Lios Club in Lumera): bewusstes Kontrastprogramm, dort ist vorerst alles erlaubt –
  Drogen, Glücksspiel, Rotlicht, derber Ton. Sexuelles nur angedeutet, nie explizit.
  Vor dem richtigen Release wird das Spiel auf U18-Inhalte geprüft.
- Der Nutzer spielt am iPhone: Browserprüfungen zuerst auf emuliertem iPhone (quer, Tippen).
- Keine Modellnamen in Commits oder Code.

## Sparsam arbeiten
- Zuerst `docs/PLAN.md` lesen: dort steht der nächste Block mit Issues und Ansatz.
- Erst `docs/ARCHITECTURE.md` per `grep` nach dem passenden Abschnitt durchsuchen, nicht ganz lesen.
- Story: nur das betroffene Kapitel lesen, `docs/bibel/kapitel-N.md` (Index: `docs/bibel/README.md`).
- Gezielt lesen (`grep -n`, kleine `sed -n`-Bereiche), keine großen Ausgaben, keine ganzen Karten.
- Prüfen mit `node tools/play.mjs` statt eigener Playwright-Skripte. Screenshots nur bei neuer
  Grafik, mit `--shot` (Pixeldichte 1).
- Release immer mit `tools/release.sh`, Tests nicht zusätzlich von Hand wiederholen.

## Befehle
- Unit-Tests: `npm test` · Browser-Rauchtest: `npm run test:browser` · Lint: `npm run lint`
- iPhone-Lauf: `node tools/play.mjs --dev ip|se --flags '{"st_end":1}' --world stone --do 'talk:ula choose:tone-mit' --watch 'st_*' [--lines] [--shot name]`
- Release: Nachricht in eine Datei schreiben (mit den Attributionszeilen der Sitzung), dann
  `tools/release.sh 1.28.0 /pfad/nachricht.txt` (Version `-` = unverändert, `--fast` ohne Browsertests).
  Gibt Commit, CI-Ergebnis und die geänderten Spieldateien aus.
- Artifact (claude.ai) aktualisieren: nur wenn der Nutzer es will; `publish_files` mit den Dateien
  aus der `files`-Zeile von `release.sh`.
- Fehlerberichte des Nutzers (das Label `bug` fehlt oft, daher nach dem Titel filtern):
  `gh api 'repos/Heschbert/lumera/issues?state=open' --jq '.[]|select(.title|startswith("[Bug]"))|"#\(.number) \(.title)"'`.
  Spielstand darin (`lumera-save:1:…`) in eine Datei schreiben und mit `node tools/play.mjs --save datei`
  laden (Achtung: der Testmodus gibt alle Werkzeuge, für Werkzeug-Fehler per `eval` wegnehmen).
- Änderungswünsche stehen als Issues mit Titel „[Änderung] …“ (Label `enhancement`), Bugs als „[Bug] …“.
  Im Text steht die Stufe: 1 Spielstopper, 2 Übersicht, 3 gehobener/runder, 4 BEIZ – in dieser Reihenfolge abarbeiten.
  Erledigte Issues mit Hinweis auf Version und Commit schließen.

## Muster für ein Kapitel (siehe auch docs/ARCHITECTURE.md, „Epochen“)
- Welt: `src/world/<epoche>.js` (Orte als Konstanten, NPCs mit `after`/`until`-Flaggen, Truhen).
- Ablauf: `src/game/<epoche>.js`; Ankunft über `travel()` in `game/flow.js`, Boss-Nachszene in `gotEpochFire`.
- Entscheidungen: `choose(id, k, {t, k, tone, light, shadow, npc})` + `consequence`; Tagebuch: `diaryPage(n, …)` (`game/diary.js`),
  Texte in `PAGES` (`game/choices.js`).
- Aufgaben: `game/quests.js`; alte Spielstände: Migration in `core/save.js`.
- Tests: Schritt in `tests/browser/smoke.mjs` nach dem vorigen Kapitel, Unit-Test in `tests/unit/`.
- Doku: Abschnitt in `docs/ARCHITECTURE.md`, Version in `package.json` und `src/core/config.js` (macht `release.sh`).
