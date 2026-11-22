#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const checks = [
  'index.html','supabase-config.js','SUBDOMAIN-DEPLOYMENT.md',
  'apps/studio/index.html','apps/studio/account.html',
  'apps/market/index.html','apps/market/account.html',
  'AUTOMATION/COMMAND_CENTER.md','PRODUCTION-AUDIT.md'
];
let failures=0;
for(const item of checks){const exists=fs.existsSync(path.resolve(process.cwd(),item));console.log((exists?'PASS':'FAIL')+' '+item);if(!exists)failures++;}
const config=fs.existsSync('supabase-config.js')?fs.readFileSync('supabase-config.js','utf8'):'';
if(config){
  // Ignore comments so explanatory safety notes do not trigger the scan.
  const activeConfig=config.split(/\r?\n/).filter(line=>!line.trim().startsWith('//')).join('\n');
  const suspicious=/service[_-]?role\s*[:=]|secret[_-]?key\s*[:=]|\bsk-[A-Za-z0-9]{20,}\b/i.test(activeConfig);
  console.log((suspicious?'FAIL':'PASS')+' browser configuration secret-pattern scan');
  if(suspicious)failures++;
  console.log((/url:\s*"https:\/\//.test(activeConfig)?'PASS':'WARN')+' Supabase URL configured');
  console.log((/anonKey:\s*"sb_publishable_|anonKey:\s*"eyJ/.test(activeConfig)?'PASS':'WARN')+' publishable/anon key pattern');
}
console.log('\nStatic smoke check only: does not verify live services, RLS or browser behavior.');
process.exitCode=failures?1:0;
