import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../workflows/'+name,import.meta.url),'utf8');
test('branch pushes validate before a PR without duplicating CI Required',()=>{
  const branch=read('branch-ci.yaml');
  assert.match(branch,/name: Branch Validation/);assert.match(branch,/sh scripts\/test.sh/);
  assert.doesNotMatch(branch,/pull_request:|name: CI Required/);
  for(const type of ['feature','feat','fix','chore','docs','refactor','test','ci'])assert.ok(branch.includes('"'+type+'/**"'));
  assert.match(read('ci.yaml'),/branches: \[main\]/);
});
test('release waits for CI and security and guards planning and publication',()=>{
  const release=read('release.yml');
  assert.match(release,/workflows: \[CI, Security Audit\]/);
  assert.match(release,/run: node .github\/scripts\/release-eligibility.mjs/);
  assert.equal((release.match(/if: steps.validation.outputs.ready == 'true'/g)||[]).length,2);
});
test('security scans and SARIF gate are inside the required job',()=>{
  const security=read('security-audit.yaml');
  const gate=security.slice(security.indexOf('  required:'));
  for(const command of ['trusted-audit.mjs secrets','trusted-audit.mjs workflows','trusted-audit.mjs dependencies','node trusted/.github/scripts/check-security-results.mjs','node trusted/.github/scripts/require-jobs.mjs'])assert.ok(gate.includes(command),command);
  assert.match(gate,/needs: \[codeql\]/);
});
test('release planning has no persisted Git credentials; publication configures authentication',()=>{
 const release=read('release.yml');
 const boundary=release.indexOf('      - name: Tag the validated commit');
 assert.match(release.slice(0,boundary),/persist-credentials: false/);
 assert.doesNotMatch(release.slice(0,boundary),/gh auth setup-git/);
 assert.match(release.slice(boundary),/gh auth setup-git --hostname github.com/);
});

test('PR security workflow and implementation come from trusted base',()=>{
 const security=read('security-audit.yaml');
 assert.match(security,/pull_request_target:/);
 assert.doesNotMatch(security,/  pull_request:/);
 assert.match(security,/ref: \$\{\{ github.event.pull_request.base.sha \|\| github.sha \}\}/);
 assert.match(security,/path: trusted/);
 assert.doesNotMatch(security,/run:.*candidate\//);
 assert.match(security,/build-mode: none/);
});
