#!/usr/bin/env node
// Static repository smoke check; no live service tests.
const fs = require('node:fs');
const path = require('node:path');
const checks = [
  'index.html','supabase-config.js','SUBDOMAIN-DEPLOYMENT.md',
  'apps/studio/index.html','apps/studio/account.html','apps/studio/supabase-config.js',
  'apps/market/index.html','apps/market/account.html','apps/market/supabase-config.js',
  'PRODUCTION-AUDIT.md','PRODUCTION-VERIFICATION-CHECKLIST.md'
];
let failures=0, warnings=0;
function check(ok,label){console.log((ok?'PASS':'FAIL')+' '+label);if(!ok)failures++}
for(const item of checks) check(fs.existsSync(path.resolve(process.cwd(),item)),item);
function read(p){return fs.existsSync(p)?fs.readFileSync(p,'utf8'):''}
const rootCfg=read('supabase-config.js');
for(const p of ['apps/studio/supabase-config.js','apps/market/supabase-config.js']){
  check(rootCfg===read(p),'Supabase config mirror matches root: '+p);
}
const suspicious=/service[_-]?role|secret[_-]?key|sk-[A-Za-z0-9]{20,}/i.test(rootCfg);
check(!suspicious,'browser configuration secret-pattern scan');
check(/url:\s*"https:\/\//.test(rootCfg),'Supabase URL configured');
check(/anonKey:\s*"sb_publishable_|anonKey:\s*"eyJ/.test(rootCfg),'publishable/anon key pattern');
const headers=read('_headers');
check(headers.includes('X-Content-Type-Options: nosniff'),'security header X-Content-Type-Options');
check(headers.includes('Referrer-Policy:'),'Referrer policy present');
const workflow=read('.github/workflows/kavismart-smoke-check.yml');
check(workflow.includes('node scripts/kavismart-smoke-check.js'),'CI invokes smoke check');
if(!fs.existsSync('supabase/migrations/20261121_projects_rls_hardening.sql')){console.log('WARN project hardening migration missing');warnings++}
console.log('\nStatic smoke check only: no live services, SQL policy behavior, browser, payment or deployment verification.');
console.log('Failures: '+failures+' Warnings: '+warnings);
process.exitCode=failures?1:0;
