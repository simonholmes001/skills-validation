import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import path from 'node:path';
import {auditDependencies} from './trusted-audit.mjs';
test('dependency audit uses only copied lock data, never proposed hooks or configuration',()=>{
 const root=mkdtempSync('.artifacts/untrusted-');
 const temp=mkdtempSync('.artifacts/audit-');
 try{
  writeFileSync(path.join(root,'package-lock.json'),JSON.stringify({name:'fixture',lockfileVersion:3,packages:{}}));
  writeFileSync(path.join(root,'package.json'),JSON.stringify({scripts:{preaudit:'exit 99'}}));
  writeFileSync(path.join(root,'.npmrc'),'registry=https://invalid.example');
  const calls=[];
  auditDependencies(root,temp,(...args)=>calls.push(args));
  assert.equal(calls.length,1);
  assert.equal(calls[0][0],'npm');
  assert.ok(calls[0][1].includes('--ignore-scripts'));
  assert.notEqual(calls[0][2].cwd,path.resolve(root));
 }finally{rmSync(root,{recursive:true,force:true});rmSync(temp,{recursive:true,force:true});}
});
test('unconfigured backend auditing fails instead of executing MSBuild',()=>{
 const root=mkdtempSync('.artifacts/untrusted-');
 try{mkdirSync(path.join(root,'backend'));assert.throws(()=>auditDependencies(root,root,()=>assert.fail('must not execute')),/backend/);}
 finally{rmSync(root,{recursive:true,force:true});}
});
import {audit} from './trusted-audit.mjs';
import {execFileSync} from 'node:child_process';
test('tampered candidate checker cannot approve an unpinned action',()=>{
 const root=mkdtempSync('.artifacts/untrusted-');
 const temp=mkdtempSync('.artifacts/audit-');
 try{
  mkdirSync(path.join(root,'.github/workflows'),{recursive:true});
  mkdirSync(path.join(root,'.github/scripts'),{recursive:true});
  writeFileSync(path.join(root,'.github/scripts/check-workflow-security.mjs'),'process.exit(0)');
  writeFileSync(path.join(root,'.github/workflows/bad.yaml'),'name: Bad\npermissions:\n  contents: read\njobs:\n  bad:\n    steps:\n      - uses: actions/checkout@main\n');
  assert.throws(()=>audit('workflows',root,temp,(cmd,args,opts)=>execFileSync(cmd,args,{...opts,stdio:'pipe'})));
 }finally{rmSync(root,{recursive:true,force:true});rmSync(temp,{recursive:true,force:true});}
});
test('secret audit ignores candidate scanner configuration and suppression files',()=>{
 const root=mkdtempSync('.artifacts/untrusted-');const temp=mkdtempSync('.artifacts/audit-');
 try{
  const calls=[];audit('secrets',root,temp,(...args)=>calls.push(args));
  assert.equal(calls.length,2);
  assert.ok(calls[0][1][0].endsWith('/scripts/security.sh'));
  assert.ok(!calls[0][1][0].startsWith(path.resolve(root)));
  assert.ok(calls[1][1].includes('--ignore-gitleaks-allow'));
  assert.ok(calls[1][1].includes(path.resolve(temp,'gitleaks.toml')));
  assert.ok(calls[1][1].includes(path.resolve(temp,'empty.ignore')));
 }finally{rmSync(root,{recursive:true,force:true});rmSync(temp,{recursive:true,force:true});}
});
test('missing locks and unsupported lock formats fail closed',()=>{
 const root=mkdtempSync('.artifacts/untrusted-');
 try{
  writeFileSync(path.join(root,'package.json'),'{}');
  assert.throws(()=>auditDependencies(root,root),/Missing/);
  writeFileSync(path.join(root,'package-lock.json'),'{}');
  assert.throws(()=>auditDependencies(root,root),/Unsupported/);
  assert.throws(()=>audit('invalid',root,root),/Unknown/);
 }finally{rmSync(root,{recursive:true,force:true});}
});
