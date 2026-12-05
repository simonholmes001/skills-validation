import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

function execute(command,args){
 return execFileSync(command,args,{encoding:'utf8'}).trim();
}

// Release jobs are serialized. Re-read remote main at each publication boundary.
export function publishRelease(sha,plan,notesPath,run=execute){
 if(!plan.release)return false;
 if(!/^[a-f0-9]{40}$/.test(sha)||!/^v\d+\.\d+\.\d+$/.test(plan.tag))throw Error('Invalid release identity.');
 const current=()=>run('git',['ls-remote','--exit-code','origin','refs/heads/main']).split(/\s/)[0]===sha;
 if(!current())return false;
 if(!plan.tagExists){
  run('git',['config','user.name','github-actions[bot]']);
  run('git',['config','user.email','41898282+github-actions[bot]@users.noreply.github.com']);
  run('git',['tag','-a',plan.tag,'-m',plan.tag,sha]);
  if(!current()){run('git',['tag','-d',plan.tag]);return false;}
  run('git',['push','origin',`refs/tags/${plan.tag}`]);
 }
 let published=false;
 try {run('gh',['release','view',plan.tag]);published=true;}catch { /* Creation below fails visibly on API errors. */ }
 if(published)return true;
 if(!current()){
  if(!plan.tagExists){
   run('git',['push','origin',`:refs/tags/${plan.tag}`]);
   run('git',['tag','-d',plan.tag]);
  }
  return false;
 }
 run('gh',['release','create',plan.tag,'--verify-tag','--title',`Skills Validation ${plan.tag}`,'--notes-file',notesPath]);
 return true;
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const plan=JSON.parse(readFileSync(process.argv[3],'utf8'));
 const notesPath=process.argv[3]+'.notes.md';
 writeFileSync(notesPath,plan.notes??'');
 console.log(publishRelease(process.argv[2],plan,notesPath)?'Release published or already exists.':'No release: no pending changes or stale validation.');
}
