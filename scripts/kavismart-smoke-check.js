#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const checks = [
  'index.html','supabase-config.js','SUBDOMAIN-DEPLOYMENT.md',
  'apps/studio/index.html','apps/studio/account.html',
  'apps/market/index.html','apps/market/account.html',
  'AUTOMATION/COMMAND_CENTER.md','PRODUCTION-AUDIT.md',
  'products.html','store-v4.css','store-v4.js','order-success.html','terms.html','privacy.html','refund-policy.html',
  'functions/api/checkout.js','functions/api/stripe-webhook.js','functions/download.js',
  'supabase/migrations/202611250001_digital_orders.sql','DIGITAL-STORE-SETUP.md'
];
let failures=0;
const homepage=fs.existsSync('index.html')?fs.readFileSync('index.html','utf8'):'';
for(const [label,ok] of [
  ['homepage has responsive viewport',/name="viewport"/i.test(homepage)],
  ['homepage has canonical URL',/rel="canonical"[^>]*https:\/\/kavismart\.com\//i.test(homepage)],
  ['homepage links privacy policy',/href="\/privacy\.html"/i.test(homepage)],
  ['homepage links terms',/href="\/terms\.html"/i.test(homepage)],
  ['homepage has accessible navigation controls',/aria-expanded="false"/i.test(homepage)&&/aria-controls="links"/i.test(homepage)]
]){console.log((ok?'PASS':'FAIL')+' '+label);if(!ok)failures++;}
const market=fs.existsSync('apps/market/index.html')?fs.readFileSync('apps/market/index.html','utf8'):'';
for(const [label,ok] of [
  ['Marketplace has mobile navigation trigger',/id="marketMenu"[^>]*aria-expanded="false"[^>]*aria-controls="marketNav"/i.test(market)],
  ['Marketplace navigation has controlled mobile panel',/id="marketNav"[^>]*aria-label="Main navigation"/i.test(market)],
  ['Marketplace mobile menu has open-state CSS',/\.nav\.open\s*\{\s*display:flex/i.test(market)],
  ['Marketplace menu supports Escape dismissal',/e\.key==='Escape'[\\s\\S]{0,180}setMenu\(false\)/.test(market)]
]){console.log((ok?'PASS':'FAIL')+' '+label);if(!ok)failures++;}
const studio=fs.existsSync('apps/studio/index.html')?fs.readFileSync('apps/studio/index.html','utf8'):'';
for(const [label,ok] of [
  ['Studio mobile menu has accessible controls',/id="hamb"[^>]*aria-expanded="false"[^>]*aria-controls="sidebar"/i.test(studio)],
  ['Studio collapsed navigation labels remain accessible',/b\.setAttribute\('aria-label',label\)[\\s\\S]{0,120}b\.setAttribute\('title',label\)/.test(studio)],
  ['Studio mobile drawer has dismiss backdrop',/id="sideBackdrop"/.test(studio)&&/sideBackdrop\.onclick=\(\)=>setSidebar\(false\)/.test(studio)],
  ['Studio mobile drawer supports Escape dismissal',/e\.key==='Escape'[\\s\\S]{0,180}setSidebar\(false\)/.test(studio)]
]){console.log((ok?'PASS':'FAIL')+' '+label);if(!ok)failures++;}
const privacy=fs.existsSync('privacy.html')?fs.readFileSync('privacy.html','utf8'):'';
for(const [label,ok] of [
  ['privacy page has title',/<title>Privacy Policy \| KavisMart<\/title>/i.test(privacy)],
  ['privacy page provides contact address',/admin@kavismart\.com/i.test(privacy)],
  ['privacy page links back to homepage',/href="\/">/i.test(privacy)]
]){console.log((ok?'PASS':'FAIL')+' '+label);if(!ok)failures++;}
for(const item of checks){const exists=fs.existsSync(path.resolve(process.cwd(),item));console.log((exists?'PASS':'FAIL')+' '+item);if(!exists)failures++;}
const config=fs.existsSync('supabase-config.js')?fs.readFileSync('supabase-config.js','utf8'):'';
if(config){const suspicious=/service[_-]?role|secret[_-]?key|sk-[A-Za-z0-9]{20,}/i.test(config);console.log((suspicious?'FAIL':'PASS')+' browser configuration secret-pattern scan');if(suspicious)failures++;console.log((/url:\s*"https:\/\//.test(config)?'PASS':'WARN')+' Supabase URL configured');console.log((/anonKey:\s*"sb_publishable_|anonKey:\s*"eyJ/.test(config)?'PASS':'WARN')+' publishable/anon key pattern');}
for (const file of ['functions/api/checkout.js','functions/api/stripe-webhook.js','functions/download.js','store-v4.js']) {
  const source=fs.readFileSync(file,'utf8');
  const result=spawnSync(process.execPath,['--input-type=module','--check'],{input:source,encoding:'utf8'});
  const ok=result.status===0;
  console.log((ok?'PASS':'FAIL')+' JavaScript syntax '+file);
  if(!ok){console.error(result.stderr||result.stdout);failures++;}
}
console.log('\nStatic smoke check only: does not verify live Stripe, Resend, Supabase, R2, RLS or browser behavior.');
process.exitCode=failures?1:0;
