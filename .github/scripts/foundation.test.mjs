import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('five required checks are explicit',()=>assert.deepEqual(JSON.parse(read('required-checks.json')),['Branch Name','PR Title (Conventional Commits)','CI Required','Security Audit Required','Codex Review']));
test('review uses trusted base and fails closed',()=>{const s=read('workflows/codex-pr-review.yaml');assert.match(s,/base.sha/);assert.doesNotMatch(s,/skipping Codex review|detect-openai/);});
test('CI and hook share a staged validation entry point with coverage',()=>{const s=read('../scripts/test.sh');assert.match(s,/--test-coverage-lines=80/);assert.match(s,/checkout-index/);assert.match(read('../.githooks/pre-commit'),/exec sh scripts\/test.sh --staged/);assert.match(read('workflows/ci.yaml'),/sh scripts\/test.sh/);});
