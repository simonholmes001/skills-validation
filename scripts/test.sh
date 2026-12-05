#!/bin/sh
set -eu
if [ "${1:-}" = "--staged" ]; then
  repo="$(git rev-parse --show-toplevel)"
  mkdir -p "$repo/.artifacts"
  snapshot="$(mktemp -d "$repo/.artifacts/staged.XXXXXX")"
  trap 'rm -rf "$snapshot"' EXIT INT TERM
  before="$(git write-tree)"
  git checkout-index --all --prefix="$snapshot/"
  status=0
  (for name in $(git rev-parse --local-env-vars); do unset "$name"; done
   sh "$snapshot/scripts/test.sh") || status=$?
  if [ "$status" -eq 0 ] && [ "$(git write-tree)" != "$before" ]; then
    echo 'Index changed during validation' >&2
    status=1
  fi
  exit "$status"
fi
cd "$(dirname "$0")/.."
for name in $(git rev-parse --local-env-vars); do unset "$name"; done
# Replace each guard with its tested component validation when scaffolding it.
for component in backend frontend functions firmware ios; do
  if [ -d "$component" ]; then
    echo "No validation is configured for $component; add its tests and coverage gate before committing it." >&2
    exit 1
  fi
done
mkdir -p .artifacts/tmp
TMPDIR="$(pwd)/.artifacts/tmp"
export TMPDIR
set -- .github/scripts/*.test.mjs
[ -e "$1" ] || { echo 'No repository tests' >&2; exit 1; }
log="$TMPDIR/node-tests.log"
status=0
node --test --test-reporter=spec --test-reporter-destination=stdout --test-reporter=./scripts/test-count-reporter.mjs --test-reporter-destination=stdout --experimental-test-coverage --test-coverage-lines=80 "$@" > "$log" 2>&1 || status=$?
cat "$log"
[ "$status" -eq 0 ] || exit "$status"
grep -q '^Executed tests: [1-9]' "$log" || { echo 'Zero tests discovered' >&2; exit 1; }
for script in .github/scripts/*.test.sh; do
 [ -f "$script" ] || continue
 bash "$script"
done
