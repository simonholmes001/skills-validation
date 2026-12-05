import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,copyFileSync,writeFileSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
const root=resolve('.');
function probe(code){
  const dir=mkdtempSync(join(root,'.artifacts/tmp/scanner-'));
  try{
    mkdirSync(join(dir,'scripts'));mkdirSync(join(dir,'.artifacts/tools'),{recursive:true});
    copyFileSync(join(root,'scripts/security.sh'),join(dir,'scripts/security.sh'));
    writeFileSync(join(dir,'.artifacts/tools/gitleaks-107a41827bb6698dbbff756b2300537774a1d84c'),`#!/bin/sh\ncase "$*" in *leak-fixture*) exit ${code};; *) exit 0;; esac\n`,{mode:0o755});
    return spawnSync('sh',['scripts/security.sh','secrets'],{cwd:dir,encoding:'utf8'});
  }finally{rmSync(dir,{recursive:true,force:true});}
}
test('scanner self-test accepts the leak-detection status only',()=>{
  assert.equal(probe(1).status,0);
  for(const code of [0,2,127])assert.notEqual(probe(code).status,0,`scanner status ${code} must fail`);
});
