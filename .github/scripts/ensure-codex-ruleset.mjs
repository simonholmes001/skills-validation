#!/usr/bin/env node
import fs from 'node:fs';
const token=process.env.REPO_ADMIN_TOKEN;
const repo=process.env.GITHUB_REPOSITORY;
if(!token||!/^[-\w.]+\/[-\w.]+$/.test(repo||''))throw Error('Set REPO_ADMIN_TOKEN (repository Administration: write) and GITHUB_REPOSITORY.');
const name='Skills Validation required checks';
const checks=JSON.parse(fs.readFileSync('.github/required-checks.json','utf8'));
if(!Array.isArray(checks)||!checks.length||checks.some(c=>typeof c!=='string'||!c)||new Set(checks).size!==checks.length)throw Error('.github/required-checks.json must list unique, non-empty check names.');
async function request(path,method='GET',body){
 const response=await fetch(`https://api.github.com/repos/${repo}${path}`,{method,redirect:'error',signal:AbortSignal.timeout(30000),headers:{Authorization:`Bearer ${token}`,Accept:'application/vnd.github+json','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
 if(!response.ok)throw Error(`Ruleset request failed: HTTP ${response.status}`);
 return response.json();
}
let existing;
for(let page=1; ; page++){
 const entries=await request('/rulesets?per_page=100&page='+page);
 if(!Array.isArray(entries))throw Error('Invalid ruleset list.');
 existing=entries.find(r=>r.name===name);
 if(existing||entries.length<100)break;
}
const detail=existing?await request(`/rulesets/${existing.id}`):null;
if(detail?.bypass_actors?.length)throw Error('Existing bypass actors require owner review; no changes made.');
// Preserve unrelated rules and existing restrictions; add no bypass actors.
const rules=(detail?.rules||[]).filter(r=>r.type!=='required_status_checks');
const previous=detail?.rules?.find(r=>r.type==='required_status_checks')?.parameters?.required_status_checks||[];
// The configured list is authoritative: renamed or retired checks stop being required.
// Existing entries keep their settings (such as an integration binding).
const existingContexts=new Map(previous.map(c=>[c.context,c]));
const contexts=checks.map(context=>existingContexts.get(context)??{context});
rules.push({type:'required_status_checks',parameters:{required_status_checks:contexts,strict_required_status_checks_policy:true}});
for(const type of ['deletion','non_fast_forward'])if(!rules.some(r=>r.type===type))rules.push({type});
// Changes reach main only through a PR. Zero approvals: the sole maintainer merges his own PRs.
if(!rules.some(r=>r.type==='pull_request'))rules.push({type:'pull_request',parameters:{required_approving_review_count:0,dismiss_stale_reviews_on_push:false,require_code_owner_review:false,require_last_push_approval:false,required_review_thread_resolution:false}});
const payload={name,target:'branch',enforcement:'active',conditions:{ref_name:{include:['refs/heads/main'],exclude:[]}},bypass_actors:detail?.bypass_actors||[],rules};
const saved=await request(existing?`/rulesets/${existing.id}`:'/rulesets',existing?'PUT':'POST',payload);
const id=existing?.id ?? saved.id;
if(!Number.isSafeInteger(id)||id<=0)throw Error('Ruleset response has no valid ID.');
const actual=await request(`/rulesets/${id}`);
const actualChecks=actual.rules?.find(rule=>rule.type==='required_status_checks')?.parameters;
const verifiedContexts=(actualChecks?.required_status_checks??[]).map(check=>check.context).sort();
const scopes=actual.conditions?.ref_name;
if(actual.enforcement!=='active'||actual.target!=='branch'||actual.bypass_actors?.length
   ||JSON.stringify(scopes?.include)!==JSON.stringify(['refs/heads/main'])||scopes?.exclude?.length
   ||actualChecks?.strict_required_status_checks_policy!==true
   ||JSON.stringify(verifiedContexts)!==JSON.stringify([...checks].sort())
   ||!['pull_request','deletion','non_fast_forward'].every(type=>actual.rules?.some(rule=>rule.type===type)))
  throw Error('Saved ruleset did not confirm the intended main protection.');
console.log('Required checks configured and read back for main.');
