#!/usr/bin/env bash
set -euo pipefail
pattern='^(feature|feat|fix|chore|docs|refactor|test|ci)/[a-z0-9][a-z0-9_-]*(/[a-z0-9][a-z0-9_-]*)?$'
if [[ "${BRANCH:-}" =~ $pattern ]]; then
  echo 'Branch name matches the required pattern.'
else
  echo 'Branch must use an approved type and lowercase description.' >&2
  exit 1
fi
