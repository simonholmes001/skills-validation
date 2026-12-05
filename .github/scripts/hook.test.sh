#!/bin/bash
set -eu
root="$(cd "$(dirname "$0")/../.." && pwd)"
fixture="$(mktemp -d)"
trap 'rm -rf "$fixture"' EXIT
mkdir -p "$fixture/.github/scripts" "$fixture/scripts" "$fixture/.githooks"
cp "$root/scripts/test.sh" "$root/scripts/setup-hooks.sh" "$root/scripts/test-count-reporter.mjs" "$fixture/scripts/"
cp "$root/.githooks/pre-commit" "$fixture/.githooks/"
printf '.artifacts/\n.worktrees/\n' > "$fixture/.gitignore"
printf "import test from 'node:test'; test('ok',()=>{});\n" > "$fixture/.github/scripts/check.test.mjs"
git -C "$fixture" init -q -b fixture-base
git -C "$fixture" config user.name Fixture
git -C "$fixture" config user.email fixture@example.invalid
git -C "$fixture" config commit.gpgsign false
(cd "$fixture" && sh scripts/setup-hooks.sh && sh scripts/setup-hooks.sh) >/dev/null
git -C "$fixture" add .
git -C "$fixture" commit -qm 'test: passing fixture' >/dev/null
printf "import test from 'node:test'; test('broken',()=>{throw Error('broken staged test')});\n" > "$fixture/.github/scripts/check.test.mjs"
git -C "$fixture" add .github/scripts/check.test.mjs
printf "import test from 'node:test'; test('fixed',()=>{});\n" > "$fixture/.github/scripts/check.test.mjs"
if git -C "$fixture" commit -qm 'test: broken' >/dev/null 2>&1; then echo 'Unstaged fix masked staged defect'; exit 1; fi
git -C "$fixture" add .github/scripts/check.test.mjs
git -C "$fixture" commit -qm 'test: corrected' >/dev/null
printf '' > "$fixture/.github/scripts/check.test.mjs"
git -C "$fixture" add .github/scripts/check.test.mjs
if git -C "$fixture" commit -qm 'test: empty' >/dev/null 2>&1; then echo 'Zero tests passed'; exit 1; fi
printf "import test from 'node:test'; test('ok',()=>{});\n" > "$fixture/.github/scripts/check.test.mjs"
git -C "$fixture" add .github/scripts/check.test.mjs
# New components cannot silently bypass validation before their test gates exist.
mkdir -p "$fixture/backend"
printf 'placeholder\n' > "$fixture/backend/pending.txt"
git -C "$fixture" add backend
if git -C "$fixture" commit -qm 'test: unconfigured backend' >/dev/null 2>&1; then echo 'Unconfigured backend bypassed validation'; exit 1; fi
# No commit is needed to restore the prior staged snapshot.
git -C "$fixture" worktree add -q .worktrees/linked -b feature/linked
[ "$(git -C "$fixture/.worktrees/linked" config core.hooksPath)" = .githooks ]
printf "import test from 'node:test'; test('broken',()=>{throw Error('broken')});\n" > "$fixture/.worktrees/linked/.github/scripts/check.test.mjs"
git -C "$fixture/.worktrees/linked" add .github/scripts/check.test.mjs
if git -C "$fixture/.worktrees/linked" commit -qm 'test: broken worktree' >/dev/null 2>&1; then echo 'Worktree hook did not block'; exit 1; fi
echo 'Hook staged-snapshot, zero-tests and linked-worktree checks passed.'
