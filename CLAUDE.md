# Lumera – Arbeitsanleitung für Claude

Browserspiel „Lumera – Die acht Flammen“: statische ES-Module, Canvas 2D, kein Build, strenge CSP.
Live: https://heschbert.github.io/lumera/ (Debug: `?debug`). Antworten an den Nutzer immer auf Deutsch.

## Regeln

- Eigenes Spiel: keine Namen, Figuren oder Grafiken aus Zelda, Pokémon oder anderen Spielen.
- Ton düster, echte Verluste.
- Ausnahme BEIZ (Lios Club in Lumera): bewusstes Kontrastprogramm, dort ist vorerst alles erlaubt –
  Drogen, Glücksspiel, Rotlicht, derber Ton. Sexuelles nur angedeutet, nie explizit.
  Sie ist nur ein kleines Easter Egg für ein paar Freunde und wird zur Veröffentlichung entfernt (das dauert noch,
  erst auf Ansage des Nutzers). Deshalb: in Reviews nicht bewerten, nicht ausbauen, nichts Wichtiges daran hängen.
  Vor dem richtigen Release wird das Spiel auf U18-Inhalte geprüft.
- Das Spiel muss auf allen gängigen Smartphones laufen (der Nutzer spielt am iPhone): Browserprüfungen auf
  emuliertem iPhone zuerst, dazu Android (Pixel 7, Galaxy S9+), immer quer und mit Tippen.
- Keine Modellnamen in Commits oder Code.

## Ablauf pro Block (Checkliste)

1. `git checkout main && git pull` (Sitzungen starten teils mit abgekoppeltem HEAD; `release.sh` bricht dann ab).
2. Issues holen: `[Bug]` zuerst, dann `[Verbesserung]` (ältere heißen `[Änderung]`) (siehe Befehle); Block in `docs/PLAN.md` eintragen.
3. Gezielt lesen: `docs/PLAN.md`, dann `grep -n` in `docs/ARCHITECTURE.md` und im Code (keine ganzen Dateien/Karten);
   Story nur das Kapitel `docs/bibel/kapitel-N.md`.
4. Ändern, zwischendurch nur `npm run check` (Lint + Unit, ~15 s) und `node tools/play.mjs` für den betroffenen Ablauf.
5. Einmal `tools/release.sh <version> <nachricht>`: formatiert, prüft alles (Rauchtest ~4 min), Version, Commit, Push,
   wartet auf CI. Tests nicht zusätzlich von Hand wiederholen.
6. Issues mit Version und Commit schließen, Block in `docs/PLAN.md` als erledigt markieren.

Review 3 (`docs/GAMEPLAY-REVIEW-3.md`) ist abgearbeitet (v3.7–v3.10). Als Nächstes zählt, was der Nutzer beim Spielen meldet.
Regel vom Nutzer: Segen, Talente und Ähnliches unterbrechen das Spiel nie von selbst.

## Befehle

- `npm run check` = Lint + Unit-Tests · `npm run test:browser [-- Gruppe [Schritt]]` Rauchtest (12 Gruppen, anderthalb je Rechenkern nebeneinander,
  quer mit Touch: iPhone 13, Grundlagen zusätzlich auf Pixel 7; Gruppe z. B. `Kapitel`, `Zeitwerkzeuge`, `Spielszenen` oder `Android`) · `npm run format`
- Gerätelauf: `node tools/play.mjs --dev ip|se|pixel|galaxy|hoch --flags '{"st_end":1}' --world stone --do 'talk:ula choose:tone-mit' --watch 'st_*' [--lines] [--shot name]`
  (Screenshots nur bei neuer Grafik, Pixeldichte 1). Gemeinsame Browser-Hilfen: `tools/lib/browser.mjs`.
- Ganze Geschichte durchspielen (nach Änderungen an Karten, Aufgaben oder Kapiteln, im Hintergrund, ~4 min): `node tools/story.mjs --pick first|last --verbose`.
  Mit `--audit` meldet es Dialogseiten, deren Sprecher nicht im Bild steht (nach neuen Szenen laufen lassen).
- Spielgefühl eines Kapitels messen (Wege, Kämpfe, Lesezeit, Bilder): Skill `testspieler`, `node tools/tester.mjs --ch 1 --runs 3`.
- Sprungliste des Testmodus (`assets/stands.json`) nach Änderungen an Aufgaben neu erzeugen: `node tools/story.mjs --stands assets/stands.json`.
- Release: Nachricht in eine Datei schreiben (mit den Attributionszeilen der Sitzung), dann
  `tools/release.sh 1.53.0 /pfad/nachricht.txt` (Version `-` = unverändert, `--fast` ohne Browsertests; CI prüft trotzdem alles).
  Gibt Commit, CI-Ergebnis und die geänderten Spieldateien aus.
- Artifact (claude.ai) aktualisieren: nur wenn der Nutzer es will; `publish_files` mit den Dateien
  aus der `files`-Zeile von `release.sh`.
- Fehlerberichte des Nutzers (das Label `bug` fehlt oft, daher nach dem Titel filtern):
  `gh api 'repos/Heschbert/lumera/issues?state=open' --jq '.[]|select(.title|startswith("[Bug]"))|"#\(.number) \(.title)"'`.
  Spielstand darin (`lumera-save:1:…`) in eine Datei schreiben und mit `node tools/play.mjs --save datei`
  laden (Achtung: der Testmodus gibt alle Werkzeuge, für Werkzeug-Fehler per `eval` wegnehmen).
- Issues: „[Bug] …“, „[Verbesserung] …“ (Label `enhancement`, keine Stufen mehr), `gameplay` (Vorschläge der Spielspaß-Sitzung). Ablauf: `CONTRIBUTING.md`.

## Muster für ein Kapitel (siehe auch docs/ARCHITECTURE.md, „Epochen“)

- Welt: `src/world/<id>.js` mit Epochen-Id (stone, anti, sea, steam, elec, city, space; Orte als Konstanten, NPCs mit `after`/`until`-Flaggen, Truhen).
- Ablauf: `src/game/<id>.js`; Ankunft über `travel()` in `game/flow.js`, Boss-Nachszene in `gotEpochFire`.
- Entscheidungen: `choose(id, k, {t, k, tone, light, shadow, npc})` + `consequence`; Tagebuch: `diaryPage(n, …)` (`game/diary.js`),
  Texte in `PAGES` (`game/choices.js`).
- Aufgaben: `game/quests.js` (Id = Epochen-Id); alte Spielstände: Migration in `core/save.js` + Test in `tests/unit/save.test.js`.
- Tests: Schritt in `tests/browser/groups/` (chapters-early: Kapitel 0–4, chapters-late: 5–7; eigenständig: Flaggen
  selbst setzen), Unit-Test in `tests/unit/` (DOM-Module mit `import './helpers/dom-stub.js'`).
- Doku: Abschnitt in `docs/ARCHITECTURE.md`, Version in `package.json` und `src/core/config.js` (macht `release.sh`).
