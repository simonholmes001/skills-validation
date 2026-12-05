import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const REQUIRED = JSON.parse(readFileSync(path.join(ROOT, '.github/required-checks.json'), 'utf8'));

test('exactly the five standard required checks are configured', () => {
  assert.deepEqual([...REQUIRED].sort(), [
    'Branch Name', 'CI Required', 'Codex Review', 'PR Title (Conventional Commits)', 'Security Audit Required',
  ]);
});

function run(existing, env = { REPO_ADMIN_TOKEN: 'fake', GITHUB_REPOSITORY: 'test/test' }, tamper=false, secondPage=false) {
  const temp = mkdtempSync(path.join(os.tmpdir(), 'switchboard-ruleset-'));
  try {
    const loader = path.join(temp, 'fake.mjs');
    writeFileSync(loader, `
      const existing = ${JSON.stringify(existing)};
      let stored=existing;
      globalThis.fetch = async (url, options = {}) => {
        if(options.redirect !== 'error') throw Error('Authenticated redirects must be rejected');
        if (options.method && options.method !== 'GET') {
          console.log('SAVED=' + options.method + ' ' + options.body);
          stored=JSON.parse(options.body);return Response.json({id:7});
        }
        if (${secondPage} && url.includes('?') && !url.includes('page=2')) return Response.json(Array.from({length:100},(_,id)=>({id:id+100,name:'Other '+id})));
        if (url.includes('?')) return Response.json(existing ? [{ id: 7, name: 'Skills Validation required checks' }] : []);
        return Response.json(${tamper} ? {...stored,enforcement:'disabled'} : stored);
      };
    `);
    const result = spawnSync(process.execPath, ['--import', loader, '.github/scripts/ensure-codex-ruleset.mjs'],
      { cwd: ROOT, encoding: 'utf8', env: { PATH: process.env.PATH, ...env } });
    const saved = result.stdout.split('\n').find((line) => line.startsWith('SAVED='));
    const [method, ...body] = saved ? saved.slice(6).split(' ') : [];
    return { status: result.status, stderr: result.stderr, method, payload: saved ? JSON.parse(body.join(' ')) : null };
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

test('creation requires every configured check on main with strict policy and no bypass', () => {
  const { status, stderr, method, payload } = run(null);
  assert.equal(status, 0, stderr);
  assert.equal(method, 'POST');
  assert.deepEqual(payload.conditions.ref_name.include, ['refs/heads/main']);
  assert.equal(payload.enforcement, 'active');
  assert.deepEqual(payload.bypass_actors, []);
  const checks = payload.rules.find((rule) => rule.type === 'required_status_checks').parameters;
  assert.deepEqual(checks.required_status_checks.map((c) => c.context), REQUIRED);
  assert.equal(checks.strict_required_status_checks_policy, true);
  for (const type of ['deletion', 'non_fast_forward']) assert.ok(payload.rules.some((rule) => rule.type === type), type);
  const pr = payload.rules.find((rule) => rule.type === 'pull_request');
  assert.equal(pr?.parameters.required_approving_review_count, 0, 'sole maintainer merges own PRs; changes still need a PR');
});

test('update keeps unrelated rules and replaces retired checks', () => {
  const { status, stderr, method, payload } = run({
    bypass_actors: [],
    rules: [
      { type: 'pull_request', parameters: { required_approving_review_count: 0 } },
      { type: 'required_status_checks', parameters: { required_status_checks: [{ context: 'Retired Check' }] } },
    ],
  });
  assert.equal(status, 0, stderr);
  assert.equal(method, 'PUT');
  assert.ok(payload.rules.some((rule) => rule.type === 'pull_request'));
  const contexts = payload.rules.find((rule) => rule.type === 'required_status_checks').parameters.required_status_checks;
  assert.deepEqual(contexts.map((c) => c.context), REQUIRED);
});

test('a missing admin token fails before any request', () => {
  const { status, method } = run(null, { GITHUB_REPOSITORY: 'test/test' });
  assert.notEqual(status, 0);
  assert.equal(method, undefined);
});

test('existing bypass actors require owner review instead of silent preservation',()=>{
  const result=run({bypass_actors:[{actor_type:'RepositoryRole',actor_id:5,bypass_mode:'always'}],rules:[]});
  assert.notEqual(result.status,0);
  assert.equal(result.method,undefined);
});

test('ruleset readback must confirm active enforcement',()=>{const r=run(null,undefined,true);assert.notEqual(r.status,0);});

test('existing ruleset on page two is updated instead of duplicated',()=>{
 const result=run({bypass_actors:[],rules:[]},undefined,false,true);
 assert.equal(result.status,0,result.stderr);
 assert.equal(result.method,'PUT');
});
