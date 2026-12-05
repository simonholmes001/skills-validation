import test from 'node:test';
import assert from 'node:assert/strict';
import {validationState,checkValidation} from './release-eligibility.mjs';
const sha='a'.repeat(40);
const pass={id:1,head_sha:sha,head_branch:'main',event:'push',status:'completed',conclusion:'success'};
test('release needs successful CI and security for the intended main push',()=>{
  assert.equal(validationState(sha,[[pass],[pass]]).ready,true);
  for(const overrides of [{status:'in_progress',conclusion:null},{conclusion:'failure'},{conclusion:'cancelled'},{event:'pull_request'},{head_branch:'feature/a'},{head_sha:'b'.repeat(40)}]){
    assert.equal(validationState(sha,[[pass],[{...pass,...overrides}]]).ready,false);
    assert.equal(validationState(sha,[[{...pass,...overrides}],[pass]]).ready,false);
  }
  assert.equal(validationState(sha,[[],[pass]]).ready,false);
  assert.equal(validationState(sha,[[pass],[]]).ready,false);
});
test('a newer incomplete run prevents an older success authorising a release',()=>{
  const pending={...pass,id:2,status:'queued',conclusion:null};
  for(const runs of [[pass,pending],[pending,pass]])assert.equal(validationState(sha,[runs,[pass]]).ready,false);
});
test('malformed validation data fails closed',()=>{
  for(const runs of [null,[],[[]],[[],[],[]],[null,[]]])assert.throws(()=>validationState(sha,runs));
  assert.throws(()=>validationState('bad',[[pass],[pass]]));
});
test('queries only the two trusted workflow endpoints with redirects rejected',async()=>{
  const calls=[];
  const state=await checkValidation('tinyrobotcompany/skills-validation',sha,'synthetic',async(url,options)=>{
    calls.push(url);assert.equal(options.redirect,'error');assert.equal(options.headers.Authorization,'Bearer synthetic');
    return Response.json({workflow_runs:[pass]});
  });
  assert.equal(state.ready,true);assert.equal(calls.length,2);
  assert.ok(calls.some(url=>url.includes('/ci.yaml/runs?')));
  assert.ok(calls.some(url=>url.includes('/security-audit.yaml/runs?')));
});
test('missing credentials, invalid repo, HTTP errors and malformed payloads fail closed',async()=>{
  const ok=async()=>Response.json({workflow_runs:[pass]});
  await assert.rejects(checkValidation('owner/repo',sha,'',ok));
  await assert.rejects(checkValidation('../repo',sha,'synthetic',ok));
  await assert.rejects(checkValidation('owner/repo','bad','synthetic',ok));
  await assert.rejects(checkValidation('owner/repo',sha,'synthetic',async()=>new Response('failure',{status:503})));
  await assert.rejects(checkValidation('owner/repo',sha,'synthetic',async()=>Response.json({})));
});
