#!/usr/bin/env bash
set -euo pipefail
pattern='^(feat|fix|chore|docs|refactor|test|ci|perf|build|revert)(\([a-z0-9_/-]+\))?(!)?: .+$'
title="${PR_TITLE:-}"
if [[ "$title" =~ $pattern && ${#title} -le 100 && "$title" != *$'\n'* ]]; then
  echo 'PR title matches Conventional Commits and is at most 100 characters.'
else
  echo 'PR title must be a Conventional Commit on one line, at most 100 characters.' >&2
  exit 1
fi
