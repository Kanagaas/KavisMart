#!/usr/bin/env node
// KavisMart source-level audit. No network calls, no writes, no credentials required.
const fs = require('node:fs');
const path = require('node:path');
const root = process.cwd();
const targets = [
  'index.html','supabase-config.js','account.html','marketplace.html','studio.html',
  'apps/studio/index.html','apps/studio/account.html','apps/studio/cloud-save-helper.js',
  'apps/market/index.html','apps/market/account.html','scripts/kavismart-smoke-check.js',
  'supabase/migrations/202611210001_backend_v1.sql',
  'supabase/migrations/20261121_projects_rls_hardening.sql'
];
let failed=0, warnings=0;
function report(kind,msg){console.log(kind+' '+msg);if(kind==='FAIL')failed++;if(kind==='WARN')warnings++;}
for(const f of targets) report(fs.existsSync(path.join(root,f))?'PASS':'WARN','file '+f+(fs.existsSync(path.join(root,f))?'':' missing/unavailable'));
const scanFiles=[];
function walk(dir){if(!fs.existsSync(dir))return;for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory()){if(!['.git','node_modules'].includes(e.name))walk(p);}else if(/\.(html|js|ts|json|sql)$/.test(e.name))scanFiles.push(p);}}
walk(root);
const suspiciousSecret=/\b(service_role|secret[_-]?key)\b|sk-[A-Za-z0-9]{20,}|rk_live_[A-Za-z0-9]{20,}|whsec_[A-Za-z0-9]{20,}/i;
for(const f of scanFiles){const s=fs.readFileSync(f,'utf8');if(suspiciousSecret.test(s))report('WARN','secret-pattern scan '+path.relative(root,f));}
const cfg=fs.existsSync('supabase-config.js')?fs.readFileSync('supabase-config.js','utf8'):'';
if(cfg && /sb_publishable_|anonKey\s*:\s*["'][^"']+["']/.test(cfg))report('PASS','browser key pattern looks publishable/anon (manual confirmation still required)');
if(cfg && suspiciousSecret.test(cfg))report('FAIL','secret-like pattern found in browser config');
const studio=fs.existsSync('apps/studio/index.html')?fs.readFileSync('apps/studio/index.html','utf8'):'';
if(studio){report(/textContent\s*=/.test(studio)?'PASS':'WARN','Studio textContent usage detected');report(/innerHTML\s*=/.test(studio)?'WARN':'PASS','Studio innerHTML assignments review');report(/localStorage/.test(studio)?'PASS':'WARN','Studio local persistence references');}
console.log('\nStatic audit summary: '+failed+' fail(s), '+warnings+' warning(s).');
console.log('Static scan only. No browser, database, auth, payment or live deployment testing.');
process.exitCode=failed?1:0;
