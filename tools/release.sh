#!/usr/bin/env bash
# Release in einem Schritt, mit knapper Ausgabe (nur Fehler und Ergebnis).
#   tools/release.sh <version|-> <commit-nachricht-datei> [--fast]
# Version "-" lässt die Version stehen. --fast überspringt die Browsertests.
# Ablauf: formatieren, Lint, Unit-Tests, Browsertests, Version, Commit, Push, CI.
# Am Ende: neuer Commit, CI-Ergebnis und die geänderten Spieldateien (für das Artifact).
set -uo pipefail
cd "$(dirname "$0")/.."
VER=${1:?Version oder -}; MSG=${2:?Nachrichtendatei}; FAST=${3:-}
LOG=$(mktemp)
fail() { echo "FEHLER: $1"; tail -n 40 "$LOG"; exit 1; }
run() { "$@" >"$LOG" 2>&1 || return 1; }

[ "$(git branch --show-current)" = main ] || { echo "FEHLER: nicht auf main (git checkout main)"; exit 1; }
git fetch -q origin main && git merge -q --ff-only origin/main || { echo "FEHLER: main weicht von origin/main ab"; exit 1; }
PREV=$(git rev-parse HEAD)
run npm run format || fail "prettier"
run npm run lint || fail "lint"
timeout 90 node --test tests/unit/*.test.js >"$LOG" 2>&1 || { grep -E "not ok|Error|expected|actual" "$LOG" | head -30; fail "Unit-Tests"; }
echo "unit  $(grep -E '^# pass' "$LOG")"
if [ "$FAST" != "--fast" ]; then
  timeout 240 node tests/browser/smoke.mjs >"$LOG" 2>&1 || { grep -A3 "^FAIL" "$LOG" | head -30; fail "Browsertests"; }
  echo "smoke $(grep -c '^ok' "$LOG") ok, $(tail -n 1 "$LOG")"
fi
if [ "$VER" != "-" ]; then
  OLD=$(node -p "require('./package.json').version")
  sed -i "s/\"version\": \"$OLD\"/\"version\": \"$VER\"/" package.json
  sed -i "s/APP_VERSION = '$OLD'/APP_VERSION = '$VER'/" src/core/config.js
fi
git add -A
git -c user.name=Heschbert -c user.email=Heschbert@users.noreply.github.com commit -q -F "$MSG" || fail "commit"
PUSHED=""
for i in 1 2 3 4; do git push -q origin main && PUSHED=1 && break; sleep $((i * 2)); done
[ -n "$PUSHED" ] || fail "push"
SHA=$(git rev-parse HEAD)
echo "commit ${SHA:0:7}"
R=""
for _ in $(seq 1 60); do
  R=$(gh run list --repo Heschbert/lumera --limit 5 --json headSha,name,status,conclusion \
    -q ".[]|select(.headSha==\"$SHA\" and .name==\"CI\")|.status+\" \"+.conclusion")
  [[ "$R" == completed* ]] && break
  sleep 5
done
echo "ci    ${R:-unbekannt}"
echo "files $(git diff --name-only "$PREV" HEAD -- src styles index.html | tr '\n' ' ')"
