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
if(config){const suspicious=/service[_-]?role|secret[_-]?key|sk-[A-Za-z0-9]{20,}/i.test(config);console.log((suspicious?'FAIL':'PASS')+' browser configuration secret-pattern scan');if(suspicious)failures++;console.log((/url:\s*"https:\/\//.test(config)?'PASS':'WARN')+' Supabase URL configured');console.log((/anonKey:\s*"sb_publishable_|anonKey:\s*"eyJ/.test(config)?'PASS':'WARN')+' publishable/anon key pattern');}
console.log('\nStatic smoke check only: does not verify live services, RLS or browser behavior.');
process.exitCode=failures?1:0;
