#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const checks=[
 ['homepage', 'index.html'],
 ['upgrade stylesheet', 'assets/website-upgrade-v2.css'],
 ['upgrade script', 'assets/website-upgrade-v2.js'],
 ['PWA manifest', 'manifest.webmanifest'],
 ['service worker', 'sw.js'],
 ['headers', '_headers'],
 ['Studio entry', 'apps/studio/index.html'],
 ['Marketplace entry', 'apps/market/index.html'],
 ['dashboard hardening stylesheet', 'assets/dashboard-upgrade-v2.css'],
 ['smoke test', 'scripts/kavismart-smoke-check.js']
];
let fail=0;
for(const [label,file] of checks){const ok=fs.existsSync(path.join(process.cwd(),file));console.log((ok?'PASS':'FAIL')+' '+label+' ('+file+')');if(!ok)fail++;}
const html=fs.existsSync('index.html')?fs.readFileSync('index.html','utf8'):'';
for(const [label,file] of [['Studio hardening linked','apps/studio/index.html'],['Marketplace hardening linked','apps/market/index.html']]){const source=fs.existsSync(file)?fs.readFileSync(file,'utf8'):'';const ok=/dashboard-upgrade-v2\.css/.test(source);console.log((ok?'PASS':'FAIL')+' '+label);if(!ok)fail++;}
for(const [label,pattern] of [
 ['upgrade stylesheet linked',/website-upgrade-v2\.css/],
 ['upgrade script linked',/website-upgrade-v2\.js/],
 ['main content target exists',/<main[^>]*id=["']main["']/i],
 ['navigation button has controls',/aria-controls=["']links["']/i]
]){const ok=pattern.test(html);console.log((ok?'PASS':'FAIL')+' '+label);if(!ok)fail++;}
console.log('\nStatic source checks only; no live browser, backend, payment, or RLS test performed.');
process.exitCode=fail?1:0;
