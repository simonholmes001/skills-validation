// Execute trusted tools against proposed files as data. Never load proposed JS,
// npm configuration/lifecycle hooks, MSBuild targets or scanner configuration.
import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,writeFileSync,lstatSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const trusted=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
function execute(command,args,options={}){execFileSync(command,args,{stdio:'inherit',...options});}
function regular(file){if(!lstatSync(file).isFile())throw Error('Audit input must be a regular file: '+file);}
export function auditDependencies(root,temp,run=execute){
 root=path.resolve(root);temp=path.resolve(temp);
 if(existsSync(path.join(root,'backend')))throw Error('Trusted backend lock-data auditing must be configured before adding backend/. MSBuild is never run here.');
 for(const name of ['','frontend']){
  const dir=path.join(root,name),lock=path.join(dir,'package-lock.json');
  if(existsSync(path.join(dir,'package.json'))&&!existsSync(lock))throw Error('Missing package-lock.json: '+dir);
  if(!existsSync(lock))continue;
  regular(lock);
  const data=JSON.parse(readFileSync(lock,'utf8'));
  if(![2,3].includes(data.lockfileVersion)||!data.packages)throw Error('Unsupported npm lock format');
  const dest=path.join(temp,name||'root');mkdirSync(dest,{recursive:true});
  writeFileSync(path.join(dest,'package-lock.json'),JSON.stringify(data));
  writeFileSync(path.join(dest,'package.json'),JSON.stringify({name:'audit-fixture',version:'1.0.0',dependencies:data.packages['']?.dependencies??{},devDependencies:data.packages['']?.devDependencies??{}}));
  run('npm',['audit','--audit-level=high','--ignore-scripts','--registry=https://registry.npmjs.org'],{cwd:dest});
 }
}
export function audit(mode,root,temp,run=execute){
 root=path.resolve(root);temp=path.resolve(temp);mkdirSync(temp,{recursive:true});
 if(mode==='dependencies')return auditDependencies(root,temp,run);
 if(mode==='workflows')return run(process.execPath,[path.join(trusted,'.github/scripts/check-workflow-security.mjs'),path.join(root,'.github/workflows')],{cwd:trusted});
 if(mode!=='secrets')throw Error('Unknown audit mode');
 // Build and self-test only from the trusted checkout. Ignore proposed policy overrides.
 run('sh',[path.join(trusted,'scripts/security.sh'),'secrets'],{cwd:trusted});
 const config=path.join(temp,'gitleaks.toml'),ignore=path.join(temp,'empty.ignore');
 writeFileSync(config,'[extend]\nuseDefault = true\n');writeFileSync(ignore,'');
 run(path.join(trusted,'.artifacts/tools/gitleaks-107a41827bb6698dbbff756b2300537774a1d84c'),['git','--no-banner','--redact','--ignore-gitleaks-allow','--gitleaks-ignore-path',ignore,'--config',config,root],{cwd:trusted});
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) audit(process.argv[2],process.argv[3],process.argv[4]);
