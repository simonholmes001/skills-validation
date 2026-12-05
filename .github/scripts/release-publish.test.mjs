import test from 'node:test';
import assert from 'node:assert/strict';
import {publishRelease} from './release-publish.mjs';
const sha='a'.repeat(40);
function fixture(tips){
 const calls=[];
 const run=(command,args)=>{
  calls.push([command,...args]);
  if(args[0]==='ls-remote')return `${tips.shift()??sha}\trefs/heads/main`;
  if(command==='gh'&&args[1]==='view')throw Error('not published');
  return '';
 };
 return {calls,run};
}
const plan={release:true,tag:'v0.0.1',tagExists:false};
test('current validated main is tagged and published',()=>{
 const f=fixture([sha,sha]);
 assert.equal(publishRelease(sha,plan,'notes.md',f.run),true);
 assert.ok(f.calls.some(c=>c[0]==='gh'&&c[2]==='create'));
});
test('main advancing before tagging prevents any release mutation',()=>{
 const f=fixture(['b'.repeat(40)]);
 assert.equal(publishRelease(sha,plan,'notes.md',f.run),false);
 assert.equal(f.calls.length,1);
});
test('main advancing after tag push removes only the newly created tag and skips publication',()=>{
 const f=fixture([sha,sha,'b'.repeat(40)]);
 assert.equal(publishRelease(sha,plan,'notes.md',f.run),false);
 assert.ok(f.calls.some(c=>c.join(' ')==='git push origin :refs/tags/v0.0.1'));
 assert.ok(!f.calls.some(c=>c[0]==='gh'&&c[2]==='create'));
});
test('stale retry preserves a pre-existing tag',()=>{
 const f=fixture([sha,'b'.repeat(40)]);
 assert.equal(publishRelease(sha,{...plan,tagExists:true},'notes.md',f.run),false);
 assert.ok(!f.calls.some(c=>c.includes(':refs/tags/v0.0.1')));
});
test('no pending release does nothing',()=>{
 const f=fixture([]);
 assert.equal(publishRelease(sha,{release:false},'notes.md',f.run),false);
 assert.equal(f.calls.length,0);
});
test('remote lookup errors fail closed',()=>{
 assert.throws(()=>publishRelease(sha,plan,'notes.md',()=>{throw Error('network');}),/network/);
});

test('main advancing while preparing the tag prevents the push',()=>{
 const f=fixture([sha,'b'.repeat(40)]);
 assert.equal(publishRelease(sha,plan,'notes.md',f.run),false);
 assert.ok(f.calls.some(c=>c.join(' ')==='git tag -d v0.0.1'));
 assert.ok(!f.calls.some(c=>c[1]==='push'));
});
